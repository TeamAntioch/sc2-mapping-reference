"use client";

import {
  ItemFilter,
  ItemFilterContext,
  ItemFilterProvider,
} from "@/app/components/item-filter";
import { AdvancedSettings } from "@/app/components/advanced-settings";
import { GalleryTile } from "@/app/components/gallery-tile";
import { NoMatches } from "@/app/components/no-matches";
import { SearchModeToggles } from "@/app/components/search-mode-toggles";
import { PaletteToggle } from "@/app/components/palette-toggle";
import { TileSizeSlider } from "@/app/components/tile-size-slider";
import { CAPTION_ELEMENTS, captionText } from "@/lib/caption";
import type { DoodadHit } from "@/lib/doodad-search/search";
import { fitPlaceholder } from "@/lib/fit-placeholder";
import { getEntryKey } from "@/lib/get-entry-key";
import { getMediumUrl, getThumbnailUrl } from "@/lib/get-thumbnail-url";
import {
  type RankedStatus,
  SEARCH_ROUTES,
} from "@/lib/ranked-search/client";
import {
  type RankedSearchClient,
  useRankedSearch,
} from "@/lib/ranked-search/use-ranked-search";
import { GalleryEntry } from "@/lib/types";
import { useJevGrades } from "@/lib/use-jev-grades";
import { useSearchModes } from "@/lib/use-search-modes";
import {
  CARD_DETAIL_MIN_WIDTH,
  THUMBNAIL_MAX_WIDTH,
  TILE_SIZE_STEPS,
  useTileSize,
} from "@/lib/use-tile-size";
import { useContext } from "react";
import { Gallery, Item } from "react-photoswipe-gallery";

type GalleryProps = {
  items: GalleryEntry[];
  slug: string;
  /** Show a bookmark toggle on each tile for adding it to the doodad palette. */
  paletteEnabled?: boolean;
  /** Search in plain words through /api/doodad-search, in place of matching names. */
  rankedSearch?: boolean;
  /** The toolbar's hint, in place of the one on commas. */
  hint?: React.ReactNode;
};

const RANKED_HINT = (
  <>
    Describe what you need in plain words, such as &quot;cover a Marine could
    hide behind&quot; or &quot;Protoss ruin pillar&quot;, and the doodads that
    fit best come first. The pictures are from Scbroodsc2&apos;s All Doodads.
    Doodad descriptions are from{" "}
    <a
      className="text-cyan-300 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyan-200"
      href="https://github.com/TeamAntioch/sc2-asset-catalog"
    >
      sc2-asset-catalog
    </a>{" "}
    (CC BY 4.0).
  </>
);

/** Each doodad search hit is shown through its gallery picture, so doodads with none aren't shown. */
const DOODAD_SEARCH: RankedSearchClient<GalleryEntry, DoodadHit> = {
  route: SEARCH_ROUTES.doodads,
  itemKey: (entry) => entry.url,
  hitKey: (hit) => hit.image,
};

const statusText = (
  status: RankedStatus,
  showWeak: boolean,
): string | undefined => {
  switch (status.kind) {
    case "searching":
      return "Searching… (showing name matches meanwhile)";
    case "ranked":
      return showWeak
        ? "Nothing fits well, so these are the weaker matches, best first, ranked by Jev."
        : "Best fits first, ranked by Jev.";
    case "narrowed":
      return `Closest matches first: ${status.why}.`;
    case "failed":
      return `The search couldn't run (${status.why}), so these are name matches.`;
    default:
      return undefined;
  }
};

const GalleryChildren: React.FC<GalleryProps> = ({
  items,
  slug,
  paletteEnabled = false,
  rankedSearch = false,
}) => {
  const { filter } = useContext(ItemFilterContext);
  const { modes } = useSearchModes();
  const showGrades = useJevGrades();
  const {
    items: filteredItems,
    status,
    levels,
    weakCount,
    showWeak,
    showWeaker,
    certaintyLabel,
  } = useRankedSearch({
    search: rankedSearch ? DOODAD_SEARCH : undefined,
    items,
    filter,
    modes,
  });
  const empty =
    rankedSearch &&
    filteredItems.length === 0 &&
    status.kind !== "searching";
  // "Best fits first" over an empty grid says the opposite of what happened.
  const note =
    empty && status.kind === "ranked"
      ? undefined
      : statusText(status, showWeak);
  const { step } = useTileSize();
  const { minWidth } = TILE_SIZE_STEPS[step];
  const tileUrl = (url: string) =>
    `/${slug}/${minWidth > THUMBNAIL_MAX_WIDTH ? getMediumUrl(url) : getThumbnailUrl(url)}`;
  return (
    <>
      {note && (
        <p className="mx-1.5 mb-2 mt-2 font-display text-xs tracking-wide text-sky-300/70">
          <span className="text-cyan-400/80">{"// "}</span>
          {note}
        </p>
      )}
      {empty && (
        <NoMatches
          noun="doodads"
          weakCount={weakCount}
          certaintyLabel={certaintyLabel}
          onShowWeak={showWeaker}
        />
      )}
      <section
        className="grid gap-2 px-2"
        style={{
          gridTemplateColumns: `repeat(auto-fill, minmax(${minWidth}px, 1fr))`,
        }}
      >
        <Gallery
          onBeforeOpen={fitPlaceholder}
          uiElements={
            items.some((entry) => entry.description)
              ? CAPTION_ELEMENTS
              : undefined
          }
        >
          {filteredItems.map((entry) => (
            <Item
              key={getEntryKey(entry)}
              original={`/${slug}/${entry.url}`}
              thumbnail={tileUrl(entry.url)}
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
                  src={tileUrl(entry.url)}
                  name={entry.name}
                  description={entry.description}
                  compact={minWidth < CARD_DETAIL_MIN_WIDTH}
                  badge={
                    <>
                      {showGrades && levels.has(entry) && (
                        <span className="absolute left-1 top-1 bg-slate-950/90 px-1.5 py-0.5 font-display text-[10px] font-semibold text-orange-300">
                          J{levels.get(entry)}
                        </span>
                      )}
                      {paletteEnabled && (
                        <PaletteToggle
                          entryKey={getEntryKey(entry)}
                          name={entry.name}
                        />
                      )}
                    </>
                  }
                />
              )}
            </Item>
          ))}
        </Gallery>
      </section>
    </>
  );
};

export const GalleryPage: React.FC<GalleryProps> = (props) => {
  return (
    <section>
      <ItemFilterProvider>
        <ItemFilter
          hint={props.hint ?? (props.rankedSearch ? RANKED_HINT : undefined)}
          controls={
            props.rankedSearch ? (
              <SearchModeToggles>
                <TileSizeSlider />
              </SearchModeToggles>
            ) : (
              <AdvancedSettings>
                <TileSizeSlider />
              </AdvancedSettings>
            )
          }
        />
        <GalleryChildren {...props} />
      </ItemFilterProvider>
    </section>
  );
};
