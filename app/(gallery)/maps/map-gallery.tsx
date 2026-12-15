"use client";

import { useContext, useMemo } from "react";
import { Gallery, Item } from "react-photoswipe-gallery";

import maps from "@/app/(gallery)/maps/map-list";
import { AdvancedSettings } from "@/app/components/advanced-settings";
import { GalleryTile } from "@/app/components/gallery-tile";
import {
  ItemFilter,
  ItemFilterContext,
  ItemFilterProvider,
} from "@/app/components/item-filter";
import { TileSizeSlider } from "@/app/components/tile-size-slider";
import { useFilteredItems } from "@/app/components/use-filtered-items";
import { useSearchEvents } from "@/app/components/use-search-events";
import { track } from "@/lib/analytics";
import { CAPTION_ELEMENTS, captionText } from "@/lib/caption";
import { fitPlaceholder } from "@/lib/fit-placeholder";
import { getMediumUrl, getThumbnailUrl } from "@/lib/get-thumbnail-url";
import { mediaUrl } from "@/lib/media";
import type { MapEntry } from "@/lib/types";
import {
  CARD_DETAIL_MIN_WIDTH,
  THUMBNAIL_MAX_WIDTH,
  TILE_SIZE_STEPS,
  useTileSize,
} from "@/lib/use-tile-size";

const HINT = (
  <>
    Maps to open in the Editor and learn from, most of them made for
    SC2Mapster&apos;s Weekly Terraining Exercises (WTE) and collected by
    Scbroodsc2. Search by name, author, exercise number or what a map shows;
    separate terms with commas. Please credit the author if you build on one.
  </>
);

const sizeText = (bytes: number) =>
  bytes < 1e6
    ? `${Math.max(1, Math.round(bytes / 1e3))} KB`
    : `${(bytes / 1e6).toFixed(1)} MB`;

const titleOf = (map: MapEntry) =>
  map.author ? `${map.name} by ${map.author}` : map.name;

const DownloadLink: React.FC<{
  file: string;
  bytes: number;
  text: string;
  label: string;
  /** Which download this is, for analytics. */
  event: "Download map" | "Download mod";
}> = ({ file, bytes, text, label, event }) => (
  <a
    href={mediaUrl("maps", encodeURIComponent(file))}
    download={file}
    onClick={() => track(event, file)}
    aria-label={label}
    className="flex flex-wrap items-baseline justify-between gap-x-2 bg-cyan-400/20 px-2 py-1.5 font-display text-[11px] font-semibold uppercase tracking-wider text-cyan-100 transition-colors hover:bg-cyan-400/35 focus-visible:outline-2 focus-visible:outline-cyan-300"
  >
    <span>
      <span aria-hidden>↓ </span>
      {text}
    </span>
    <span className="font-normal tabular-nums text-sky-300/70">
      {sizeText(bytes)}
    </span>
  </a>
);

const MapTiles: React.FC = () => {
  const { filter } = useContext(ItemFilterContext);
  // The file name is searched too, so "WTE100" finds that exercise's maps.
  const searchable = useMemo(
    () =>
      maps.map((map) => ({
        map,
        name: `${titleOf(map)} ${map.file}`,
        description: map.description,
      })),
    [],
  );
  const shown = useFilteredItems(searchable, filter);
  useSearchEvents({
    ask: filter.trim(),
    settled: true,
    resultCount: shown.length,
  });
  const { step } = useTileSize();
  const { minWidth } = TILE_SIZE_STEPS[step];
  const compact = minWidth < CARD_DETAIL_MIN_WIDTH;
  const tileUrl = (url: string) =>
    mediaUrl(
      "maps",
      minWidth > THUMBNAIL_MAX_WIDTH ? getMediumUrl(url) : getThumbnailUrl(url),
    );
  return (
    <section
      className="grid gap-2 px-2"
      style={{
        gridTemplateColumns: `repeat(auto-fill, minmax(${minWidth}px, 1fr))`,
      }}
    >
      <Gallery onBeforeOpen={fitPlaceholder} uiElements={CAPTION_ELEMENTS}>
        {shown.map(({ map }) => (
          <Item
            key={map.file}
            original={mediaUrl("maps", map.url)}
            thumbnail={tileUrl(map.url)}
            width={map.width}
            height={map.height}
            alt={titleOf(map)}
            caption={captionText(titleOf(map), map.description)}
            cropped
          >
            {({ ref, open }) => (
              <div className="flex flex-col bg-[#0f1a2e]">
                <div className="flex-1">
                  <GalleryTile
                    ref={ref}
                    onClick={open}
                    src={tileUrl(map.url)}
                    name={map.name}
                    description={[
                      map.author && `By ${map.author}.`,
                      map.description,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    compact={compact}
                  />
                </div>
                <DownloadLink
                  file={map.file}
                  bytes={map.bytes}
                  text="Download map"
                  event="Download map"
                  label={`Download ${titleOf(map)}, ${sizeText(map.bytes)}`}
                />
                {map.mod && (
                  <DownloadLink
                    file={map.mod}
                    bytes={map.modBytes ?? 0}
                    text="Required mod"
                    event="Download mod"
                    label={`Download ${map.mod}, the mod ${titleOf(map)} needs, ${sizeText(map.modBytes ?? 0)}`}
                  />
                )}
              </div>
            )}
          </Item>
        ))}
      </Gallery>
    </section>
  );
};

export const MapGallery: React.FC = () => (
  <section>
    <ItemFilterProvider>
      <ItemFilter
        hint={HINT}
        controls={
          <AdvancedSettings>
            <TileSizeSlider />
          </AdvancedSettings>
        }
      />
      <MapTiles />
    </ItemFilterProvider>
  </section>
);
