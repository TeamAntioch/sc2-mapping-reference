"use client";

import { Gallery, Item } from "react-photoswipe-gallery";

import { GalleryTile } from "@/app/components/gallery-tile";
import { CAPTION_ELEMENTS, captionText } from "@/lib/caption";
import { fitPlaceholder } from "@/lib/fit-placeholder";
import { getMediumUrl, getThumbnailUrl } from "@/lib/get-thumbnail-url";
import { type MediaFolder, mediaUrl } from "@/lib/media";
import { GalleryEntry } from "@/lib/types";
import { CARD_DETAIL_MIN_WIDTH, THUMBNAIL_MAX_WIDTH } from "@/lib/use-tile-size";

/** The lightbox the picture tiles open in, with captions when any picture has a description. */
export const PictureLightbox: React.FC<
  React.PropsWithChildren<{ readonly captions: boolean }>
> = ({ captions, children }) => (
  <Gallery
    onBeforeOpen={fitPlaceholder}
    uiElements={captions ? CAPTION_ELEMENTS : undefined}
  >
    {children}
  </Gallery>
);

/** One gallery picture: its tile, opening the full picture in the lightbox. */
export const PictureItem: React.FC<{
  readonly entry: GalleryEntry;
  /** The media folder the gallery's pictures are in. */
  readonly slug: MediaFolder;
  /** The grid's column width, which picks the thumbnail's size. */
  readonly minWidth: number;
  readonly badge?: React.ReactNode;
}> = ({ entry, slug, minWidth, badge }) => {
  const tileUrl = mediaUrl(
    slug,
    minWidth > THUMBNAIL_MAX_WIDTH ? getMediumUrl(entry.url) : getThumbnailUrl(entry.url),
  );
  return (
    <Item
      original={mediaUrl(slug, entry.url)}
      thumbnail={tileUrl}
      width={entry.width}
      height={entry.height}
      cropped
      {...(entry.description && {
        alt: entry.name,
        caption: captionText(entry.name, entry.description),
      })}
    >
      {({ ref, open }) => (
        <GalleryTile
          ref={ref}
          onClick={open}
          src={tileUrl}
          name={entry.name}
          description={entry.description}
          compact={minWidth < CARD_DETAIL_MIN_WIDTH}
          badge={badge}
        />
      )}
    </Item>
  );
};
