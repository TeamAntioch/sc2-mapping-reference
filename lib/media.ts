// The site's media (pictures, clips, maps and mods) is in a public Vercel Blob store, served on
// this site at /media through a fallback rewrite in next.config.mjs (docs/media-cdn.md). Each
// folder is at the same path in the store as it was under public/.
//
// scripts/upload-media.mjs imports this file as it is (Node strips its types), so it uses no
// TypeScript beyond types, and imports nothing.

/** The media folders, as they are in the store, under /media, and in a local copy. */
export const MEDIA_FOLDERS = [
  "cliffs",
  "doodads",
  "effects",
  "hots-doodads",
  "hots-effects",
  "maps",
  "sets",
  "terrain",
  "tilesets",
  "units",
] as const;

export type MediaFolder = (typeof MEDIA_FOLDERS)[number];

/** Where the site serves the media: the rewrite to the store, or a local copy in public/media/. */
export const MEDIA_BASE = "/media";

/** A media folder's URL on this site. */
export const mediaFolderUrl = (folder: MediaFolder) => `${MEDIA_BASE}/${folder}`;

/** A media file's URL on this site, from its folder and its path in that folder. */
export const mediaUrl = (folder: MediaFolder, file: string) =>
  `${MEDIA_BASE}/${folder}/${file}`;
