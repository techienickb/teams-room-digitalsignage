import config from "./config";
import type IimageSrc from "./IimageSrc";

function isMetadata(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSlideStyle(value: unknown): value is NonNullable<IimageSrc["style"]> {
  return isMetadata(value) && Object.values(value).every(
    (property) => typeof property === "string" ||
      (typeof property === "number" && Number.isFinite(property)),
  );
}

export function getListingUrl(marker?: string): string {
  const url = `${config.blob.replace(/\/+$/, "")}?restype=container&comp=list&include=metadata`;
  return marker ? `${url}&marker=${encodeURIComponent(marker)}` : url;
}

export function parseSlidesXml(xml: string): {
  slides: IimageSrc[];
  nextMarker: string;
} {
  const document = new DOMParser().parseFromString(xml, "application/xml");
  if (
    document.querySelector("parsererror") ||
    document.documentElement.localName !== "EnumerationResults" ||
    !document.querySelector("EnumerationResults > Blobs")
  ) {
    throw new Error("Invalid Azure blob listing XML");
  }

  const slides: IimageSrc[] = [];
  for (const blob of document.querySelectorAll("Blobs > Blob")) {
    const metadata = blob.querySelector("Metadata");
    const getMetadata = (key: string) =>
      Array.from(metadata?.children ?? [])
        .find((element) => element.localName.toLowerCase() === key.toLowerCase())
        ?.textContent?.trim();
    const disabled = getMetadata(config.metadata.disabled);
    if (disabled !== undefined && ["", "true", "1"].includes(disabled.toLowerCase())) {
      continue;
    }

    const contentType = blob.querySelector("Properties > Content-Type")
      ?.textContent?.split(";")[0].trim().toLowerCase();
    const mode = contentType?.startsWith("image/")
      ? "image"
      : contentType === "video/mp4"
        ? "video"
        : contentType === "text/html"
          ? "iframe"
          : undefined;
    if (!mode) continue;

    const name = blob.querySelector("Name")?.textContent;
    if (!name) throw new Error("Slide blob is missing its name");
    if (name.toLowerCase().endsWith(".js")) continue;
    const details: Pick<IimageSrc, "title" | "body" | "link" | "style"> = {};
    for (const key of ["title", "body", "link"] as const) {
      const value = getMetadata(config.metadata[key]);
      if (value === undefined) continue;
      details[key] = value;
    }
    const styleMetadata = getMetadata(config.metadata.style);
    const style: unknown = styleMetadata === undefined ? undefined : JSON.parse(styleMetadata);
    if (style !== undefined) {
      if (!isSlideStyle(style)) {
        throw new Error(`Invalid slide metadata for ${name}: style must be an object with string or finite number values`);
      }
      details.style = style;
    }
    const videotype = getMetadata(config.metadata.videotype);
    if (videotype !== undefined && videotype !== "video/mp4") {
      throw new Error(`Invalid slide metadata for ${name}: videotype must be video/mp4`);
    }
    const hasCard = details.title !== undefined || details.body !== undefined || details.link !== undefined;
    slides.push({
      url: `${config.blob.replace(/\/+$/, "")}/${name.split("/").map(encodeURIComponent).join("/")}`,
      mode: mode === "image" && hasCard ? "image+card" : mode,
      ...details,
      ...(mode === "video" ? { videotype: "video/mp4" } : {}),
      start: getMetadata(config.metadata.start),
      end: getMetadata(config.metadata.end),
    });
  }
  return {
    slides,
    nextMarker: document.querySelector("EnumerationResults > NextMarker")?.textContent?.trim() ?? "",
  };
}

function requestListing(worker: ServiceWorker, url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const finish = () => {
      window.clearTimeout(timeout);
      channel.port1.close();
      channel.port2.close();
    };
    const timeout = window.setTimeout(() => {
      finish();
      reject(new Error("Timed out downloading slide listing"));
    }, 35000);
    channel.port1.onmessage = (event: MessageEvent<{ xml?: string; error?: string }>) => {
      finish();
      if (typeof event.data.xml === "string") resolve(event.data.xml);
      else reject(new Error(event.data.error ?? "Invalid slide worker response"));
    };
    worker.postMessage({ type: "load-slides", url }, [channel.port2]);
  });
}

export function startSlideUpdates(onSlides: (slides: IimageSrc[]) => void): () => void {
  let stopped = false;
  let loading = false;
  const reload = async () => {
    if (loading) return;
    loading = true;
    try {
      if (!("serviceWorker" in navigator)) {
        throw new Error("Slide loading requires service workers (HTTPS or localhost)");
      }
      await navigator.serviceWorker.register(
        `${import.meta.env.BASE_URL}slides-service-worker.js`,
        { updateViaCache: "none" },
      );
      const registration = await navigator.serviceWorker.ready;
      const worker = registration.active;
      if (!worker) throw new Error("Slide service worker is not active");

      const slides: IimageSrc[] = [];
      const markers = new Set<string>();
      let marker = "";
      do {
        if (stopped) return;
        const page = parseSlidesXml(await requestListing(worker, getListingUrl(marker)));
        slides.push(...page.slides);
        marker = page.nextMarker;
        if (marker && markers.has(marker)) {
          throw new Error("Slide listing returned a repeated continuation marker");
        }
        markers.add(marker);
      } while (marker);
      if (!stopped) onSlides(slides);
    } catch (error) {
      console.error("Unable to refresh slides; retaining the previous slides.", error);
    } finally {
      loading = false;
    }
  };

  void reload();
  // Service workers can be suspended, so the open page owns the refresh timer.
  const interval = window.setInterval(() => void reload(), config.reloadAfter);
  return () => {
    stopped = true;
    window.clearInterval(interval);
  };
}
