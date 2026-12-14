"use client";

import doodads from "@/app/(gallery)/doodads/doodad-list";
import { PictureItem, PictureLightbox } from "@/app/components/gallery-pictures";
import { PaletteToggle } from "@/app/components/palette-toggle";
import { SearchedGallery } from "@/app/components/searched-gallery";
import type { DoodadHit } from "@/lib/doodad-search/search";
import { getEntryKey } from "@/lib/get-entry-key";
import { SEARCH_ROUTES } from "@/lib/ranked-search/client";
import type { RankedSearchClient } from "@/lib/ranked-search/use-ranked-search";
import { GalleryEntry } from "@/lib/types";

const HINT = (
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

const CAPTIONS = doodads.some((entry) => entry.description);

const DoodadLightbox: React.FC<React.PropsWithChildren> = ({ children }) => (
  <PictureLightbox captions={CAPTIONS}>{children}</PictureLightbox>
);

/** The doodads: searched in plain words, each picture opening in the lightbox, each one bookmarkable to the palette. */
export const DoodadGallery: React.FC = () => (
  <SearchedGallery
    search={DOODAD_SEARCH}
    items={doodads}
    noun={{ plural: "doodads", singular: "doodad" }}
    judgedBy="description"
    hint={HINT}
    tileKey={getEntryKey}
    tileFrame={DoodadLightbox}
    renderTile={(entry, { level, minWidth }) => (
      <PictureItem
        entry={entry}
        slug="doodads"
        minWidth={minWidth}
        badge={
          <>
            {level !== undefined && (
              <span className="absolute left-1 top-1 bg-slate-950/90 px-1.5 py-0.5 font-display text-[10px] font-semibold text-orange-300">
                J{level}
              </span>
            )}
            <PaletteToggle entryKey={getEntryKey(entry)} name={entry.name} />
          </>
        }
      />
    )}
  />
);
