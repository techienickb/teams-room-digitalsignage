/**
 * Configuration for the Teams Room Digital Signage application.
 * Enter the public blob URL for the slides below.
 * The metadata fields name the Azure blob metadata used to control the slides.
 */

const config = {
  blob: "https://someblob.blob.core.windows.net/slides",
  metadata: {
    start: "start", // metadata key for start time
    end: "end", // metadata key for end time
    title: "title",
    body: "body",
    link: "link",
    style: "style", // JSON object using React CSS property names
    videotype: "videotype", // optional video MIME type; currently video/mp4
    disabled: "disabled", // empty, true or 1 disables a slide
  },
  reloadAfter: 900000, //reload after 15 mins
};
export default config;
