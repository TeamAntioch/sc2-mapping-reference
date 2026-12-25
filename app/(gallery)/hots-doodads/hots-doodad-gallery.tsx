"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { HotsDoodadHint } from "@/app/(gallery)/hots-doodads/hots-doodad-hint";
import { HotsDoodadViewer } from "@/app/(gallery)/hots-doodads/hots-doodad-viewer";
import { SearchedGallery } from "@/app/components/searched-gallery";
import type { HotsDoodadSummary } from "@/lib/hots-doodad-search/doodads";
import type { HotsDoodadHit } from "@/lib/hots-doodad-search/search";
import { SEARCH_ROUTES } from "@/lib/ranked-search/client";
import type { RankedSearchClient } from "@/lib/ranked-search/use-ranked-search";

/** How many facets a family's card shows. */
const CARD_FACETS = 5;

const HOTS_DOODAD_SEARCH: RankedSearchClient<HotsDoodadSummary, HotsDoodadHit> = {
  route: SEARCH_ROUTES.hotsDoodads,
  itemKey: (doodad) => doodad.id,
  hitKey: (hit) => hit.id,
};

const HotsDoodadTile: React.FC<{
  doodad: HotsDoodadSummary;
  level?: number;
  open: () => void;
  /** Only the picture and a smaller name, for narrow columns. */
  compact: boolean;
}> = ({ doodad, level, open, compact }) => (
  <button
    type="button"
    onClick={open}
    className="group flex h-full w-full flex-col bg-[#0f1a2e] text-left outline-1 outline-transparent transition-[outline-color] hover:outline-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-300"
  >
    <div className="relative w-full">
      <img
        src={`${doodad.models[0].picture}_tn.jpg`}
        alt=""
        width={320}
        height={320}
        loading="lazy"
        className="block aspect-square w-full object-cover"
      />
      {level !== undefined && (
        <span className="absolute left-1 top-1 bg-slate-950/90 px-1.5 py-0.5 font-display text-[10px] font-semibold text-orange-300">
          J{level}
        </span>
      )}
      {doodad.models.length > 1 && (
        <span className="absolute bottom-1 right-1 bg-slate-950/90 px-1.5 py-0.5 font-display text-[10px] text-sky-200">
          <span aria-hidden>×{doodad.models.length}</span>
          <span className="sr-only">{doodad.models.length} variations</span>
        </span>
      )}
    </div>
    <div className="flex flex-1 flex-col gap-1.5 px-2 py-2">
      <div
        className={`break-words font-display ${compact ? "text-[11px]" : "text-[13px]"} font-medium uppercase leading-tight tracking-wider text-sky-100 transition-colors group-hover:text-cyan-200`}
      >
        {doodad.name}
      </div>
      {!compact && (
        <>
          <div className="font-display text-[10px] uppercase tracking-wider text-sky-300/70">
            {doodad.role} · {doodad.size}
          </div>
          <p className="line-clamp-3 text-xs leading-snug text-slate-400">
            {doodad.look}
          </p>
          <ul className="mt-auto flex flex-wrap gap-1 pt-1">
            {doodad.facets.slice(0, CARD_FACETS).map((facet) => (
              <li
                key={facet}
                className="border border-cyan-400/25 px-1.5 py-px text-[10px] text-sky-200/70"
              >
                {facet}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  </button>
);

/** The family a page address's hash names, so an opened one can be linked to. */
const hashId = (): string => decodeURIComponent(window.location.hash.replace(/^#/, ""));

/** Heroes of the Storm's doodads: a tile a family, opening every variation of it. */
export const HotsDoodadGallery: React.FC<{ doodads: HotsDoodadSummary[] }> = ({
  doodads,
}) => {
  const [opened, setOpened] = useState("");
  const byId = useMemo(
    () => new Map(doodads.map((doodad) => [doodad.id, doodad])),
    [doodads],
  );

  // Open the family the address names, and follow the back and forward buttons.
  useEffect(() => {
    const follow = () => setOpened(hashId());
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  const open = useCallback((doodad: HotsDoodadSummary) => {
    window.history.pushState(null, "", `#${doodad.id}`);
    setOpened(doodad.id);
  }, []);
  const close = useCallback(() => {
    if (window.location.hash)
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    setOpened("");
  }, []);

  return (
    <SearchedGallery
      search={HOTS_DOODAD_SEARCH}
      items={doodads}
      noun={{ plural: "doodads", singular: "doodad" }}
      judgedBy="look"
      hint={<HotsDoodadHint />}
      tileKey={(doodad) => doodad.id}
      renderTile={(doodad, { level, compact }) => (
        <HotsDoodadTile
          doodad={doodad}
          compact={compact}
          open={() => open(doodad)}
          {...(level !== undefined ? { level } : {})}
        />
      )}
    >
      <HotsDoodadViewer
        key={opened}
        doodad={byId.get(opened)}
        onClose={close}
      />
    </SearchedGallery>
  );
};
