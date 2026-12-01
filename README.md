 # Teams Room Digital Signage

Digital signage for Microsoft Teams Rooms.

## Overview

This repository contains the Teams Room Digital Signage project. Review the project files for implementation details and any setup-specific requirements.

## Getting started

1. Clone or download this repository.
2. Install the dependencies required by the project.
3. Open [src/config.ts](src/config.ts) and configure the blob container URL, then set up blob metadata and CORS as described below.
4. Run or deploy it using the instructions for its framework and hosting environment.

## Configuration

### Blob container

Open [src/config.ts](src/config.ts) and set `blob` to your public Azure Blob container URL, for example `https://youraccount.blob.core.windows.net/slides`. Use the container URL, not an individual blob URL or a listing URL with query parameters. The app removes trailing slashes and appends `?restype=container&comp=list&include=metadata`, including continuation markers when needed.

A service worker downloads the listing without caching it. The page parses the XML with `DOMParser` into `IimageSrc[]` and updates the carousel immediately, then every `reloadAfter` milliseconds (900000 / 15 minutes by default). This refresh runs while the page is open; service workers cannot guarantee timers after a page closes. Failed refreshes are logged to the browser console and retain the previous slides.

The site must run on HTTPS (or localhost). Enable anonymous access at the storage account level and set the container's anonymous access level to **Container (anonymous read access for containers and blobs)** so the app can list the container and read its slides. Only use this with content intended to be public.

### Slide metadata

In Azure Portal, open the container, select a blob, and edit its **Metadata** entries to control that slide. The keys below are configured in `metadata` in [src/config.ts](src/config.ts); their values are set separately on each blob.

Slide modes come from each blob's `Content-Type`: `image/*`, `video/mp4`, or `text/html`. Other content types are ignored. Files ending in `.js` are always ignored, regardless of content type or metadata; the extension check is case-insensitive. Blob names, including spaces and nested paths, are URL-encoded.

- `disabled`: omit it (or use `false` / `0`) to include a slide; an empty value, `true`, or `1` disables it (case-insensitive).
- `start` / `end`: optional date/time strings, preferably ISO 8601 with a timezone, controlling when a slide is shown.
- `title` / `body` / `link`: optional text fields mapped directly to the corresponding `IimageSrc` properties. Images with any of these fields use an overlay card; links also display a QR code.
- `style`: optional JSON object using React CSS property names, for example `{"objectFit":"contain","width":"100%","opacity":0.9}`. Values must be strings or finite numbers. Style alone does not enable an overlay card.
- `videotype`: optional video MIME type. Currently only `video/mp4` is supported; MP4 slides receive this value automatically when omitted. This does not override the blob's content type or slide mode.

Each entry in `config.metadata` maps an application property to its blob metadata key, so keys can be renamed there without changing the parser. Metadata keys are matched case-insensitively. The slide URL and mode remain derived from the blob name and content type.

For example, set a blob's `title` metadata to `Welcome`, `body` to `Scan for details`, and `link` to `https://example.com` to show an image with an overlay card and QR code. Set `disabled` to `true` to exclude it. Save the metadata changes; the next scheduled refresh picks them up.

### Blob service CORS

Public access alone does not let the browser read the listing from another origin. In Azure Portal, open the **storage account** (not the container), then **Resource sharing (CORS)** and select **Blob service**. Add and save a rule with:

| Setting | Value |
| --- | --- |
| Allowed origins | Your app's exact origin, such as `https://signage.example.com`; also add the development origin you use, such as `http://localhost:3000` or `http://127.0.0.1:4173` |
| Allowed methods | `GET` |
| Allowed headers | `*` |
| Exposed headers | Leave empty |
| Max age | `3600` seconds |

Origins include the scheme, hostname, and port, but no path or trailing slash. `localhost` and `127.0.0.1` are different origins. Prefer explicit origins rather than allowing all origins.

If the browser reports a missing `Access-Control-Allow-Origin` header, check that the rule is on **Blob service**, matches the app's origin exactly, and has been saved. Service workers cannot bypass CORS, and `fetch` with `mode: "no-cors"` cannot provide readable XML.

Do not commit credentials, secrets, or other sensitive values to source control.

## Contributing

Contributions are welcome. Include a clear description of the proposed change when submitting one.

## License

No license is currently specified. Add a license before redistributing this project.
