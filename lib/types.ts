export type GalleryEntry = {
  name: string;
  url: string;
  /** The full-size picture's width in pixels, which the lightbox shapes itself by. */
  width: number;
  /** The full-size picture's height in pixels. */
  height: number;
  tags: string;
};
