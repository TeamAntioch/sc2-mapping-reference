export type GalleryEntry = {
  name: string;
  url: string;
  /** The full-size picture's width in pixels, which the lightbox shapes itself by. */
  width: number;
  /** The full-size picture's height in pixels. */
  height: number;
  tags: string;
  /** What the picture shows. Shown on the tile and in the lightbox, and searched with the name. */
  description?: string;
};

/** A sample map to download, with the picture of it. */
export type MapEntry = {
  name: string;
  author?: string;
  /** The picture's file in the media's maps folder. */
  url: string;
  /** The map's file in the media's maps folder. */
  file: string;
  bytes: number;
  width: number;
  height: number;
  description?: string;
  /** A mod in the media's maps folder that the map needs to open. */
  mod?: string;
  modBytes?: number;
};
