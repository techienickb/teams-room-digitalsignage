export default interface IimageSrc {
  url: string;
  title?: string;
  body?: string;
  link?: string;
  style?: React.CSSProperties;
  mode: "iframe" | "image" | "image+card" | "video";
  videotype?: "video/mp4";
  end?: string;
  start?: string;
}
