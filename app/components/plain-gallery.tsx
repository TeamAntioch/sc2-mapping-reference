"use client";

import { useContext } from "react";

import { AdvancedSettings } from "@/app/components/advanced-settings";
import { PictureItem, PictureLightbox } from "@/app/components/gallery-pictures";
import {
  ItemFilter,
  ItemFilterContext,
  ItemFilterProvider,
} from "@/app/components/item-filter";
import { TileSizeSlider } from "@/app/components/tile-size-slider";
import { useFilteredItems } from "@/app/components/use-filtered-items";
import { useSearchEvents } from "@/app/components/use-search-events";
import { getEntryKey } from "@/lib/get-entry-key";
import { type MediaFolder } from "@/lib/media";
import { GalleryEntry } from "@/lib/types";
import { TILE_SIZE_STEPS, useTileSize } from "@/lib/use-tile-size";

type PlainGalleryProps = {
  items: GalleryEntry[];
  /** The media folder the gallery's pictures are in. */
  slug: MediaFolder;
  /** The toolbar's hint, in place of the one on commas. */
  hint?: React.ReactNode;
};

const Pictures: React.FC<PlainGalleryProps> = ({ items, slug }) => {
  const { filter } = useContext(ItemFilterContext);
  const shown = useFilteredItems(items, filter);
  useSearchEvents({
    ask: filter.trim(),
    settled: true,
    resultCount: shown.length,
  });
  const { step } = useTileSize();
  const { minWidth } = TILE_SIZE_STEPS[step];
  return (
    <section
      className="grid gap-2 px-2"
      style={{
        gridTemplateColumns: `repeat(auto-fill, minmax(${minWidth}px, 1fr))`,
      }}
    >
      <PictureLightbox captions={items.some((entry) => entry.description)}>
        {shown.map((entry) => (
          <PictureItem
            key={getEntryKey(entry)}
            entry={entry}
            slug={slug}
            minWidth={minWidth}
          />
        ))}
      </PictureLightbox>
    </section>
  );
};

/**
 * A Plain Gallery (GLOSSARY.md): pictures whose search box only matches their names and
 * descriptions, each opening in the lightbox.
 */
export const PlainGallery: React.FC<PlainGalleryProps> = (props) => (
  <section>
    <ItemFilterProvider>
      <ItemFilter
        hint={props.hint}
        controls={
          <AdvancedSettings>
            <TileSizeSlider />
          </AdvancedSettings>
        }
      />
      <Pictures {...props} />
    </ItemFilterProvider>
  </section>
);
