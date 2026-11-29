const escape = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** A lightbox caption (PhotoSwipe sets it as HTML): the name, and the description if there is one. */
export const captionHtml = (name: string, description?: string) =>
  `<strong>${escape(name)}</strong>${description ? `<br>${escape(description)}` : ""}`;
