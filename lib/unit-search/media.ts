// A unit look's media (scripts/import-units.mjs makes it): a folder a look, named by the look's key,
// the unit's id with a Skin's after a dot. A look drawn the
// same as another has no folder, and shows that one's. scripts/build-search-index.mjs imports this file as it is,
// so it imports nothing.

/** The stills, in the order they are shown. */
export const UNIT_VIEWS = ["front", "side", "back"] as const;
export type UnitView = (typeof UNIT_VIEWS)[number];

export const UNIT_CLIP = "clip.mp4";
export const UNIT_THUMBNAIL = "front_tn.jpg";

/** Every file a look has. */
export const UNIT_MEDIA_FILES: readonly string[] = [
  ...UNIT_VIEWS.map((view) => `${view}.jpg`),
  UNIT_THUMBNAIL,
  UNIT_CLIP,
];

/** A file of a look, on this site (mediaUrl("units", ...) in lib/media.ts, written out as this file imports nothing). */
export const unitMediaUrl = (look: string, file: string): string =>
  `/media/units/${encodeURIComponent(look)}/${file}`;
