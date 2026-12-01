self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "load-slides" || !event.ports[0]) return;

  const port = event.ports[0];
  event.waitUntil((async () => {
    try {
      const response = await fetch(event.data.url, {
        cache: "no-store",
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) {
        throw new Error(`Slide listing request failed: HTTP ${response.status}`);
      }
      port.postMessage({ xml: await response.text() });
    } catch (error) {
      port.postMessage({
        error: error instanceof Error ? error.message : String(error),
      });
    } finally {
      port.close();
    }
  })());
});
