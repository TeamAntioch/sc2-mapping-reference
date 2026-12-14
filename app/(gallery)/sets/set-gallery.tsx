"use client";

import type { SetKind } from "@team-antioch/sc2-asset-catalog/catalog/set-looks.js";

import {
  KIND_WORDS,
  type SetSummary,
  sizeText,
} from "@/app/(gallery)/sets/set-words";
import { SearchedGallery } from "@/app/components/searched-gallery";
import { SEARCH_ROUTES } from "@/lib/ranked-search/client";
import type { RankedSearchClient } from "@/lib/ranked-search/use-ranked-search";
import type { SetHit } from "@/lib/set-search/search";

const HINT = (
  <>
    Describe the place your scene is in, such as &quot;the bridge of a small
    starship&quot; or &quot;a jungle clearing at night&quot;, and the cutscene
    sets that fit best come first. The sets&apos; looks are from{" "}
    <a
      className="text-cyan-300 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyan-200"
      href="https://github.com/TeamAntioch/sc2-asset-catalog"
    >
      sc2-asset-catalog
    </a>{" "}
    (CC BY 4.0).
  </>
);


const SET_SEARCH: RankedSearchClient<SetSummary, SetHit, SetKind> = {
  route: SEARCH_ROUTES.sets,
  itemKey: (set) => set.id,
  hitKey: (hit) => hit.id,
  kindOf: (set) => set.kind,
};


const SetTile: React.FC<{
  set: SetSummary;
  level?: number;
  /** Only the picture and a smaller name, for narrow columns. */
  compact?: boolean;
}> = ({ set, level, compact = false }) => {
  const first = set.picture;
  return (
    <a
      href={`/sets/${set.id}`}
      className="group flex h-full flex-col bg-[#0f1a2e] text-left outline-1 outline-transparent transition-[outline-color] hover:outline-cyan-400"
    >
      <div className="relative">
        {first && (
          <img
            src={first.thumbnail}
            alt={first.shows}
            width={320}
            height={180}
            loading="lazy"
            className="block aspect-video w-full object-cover"
          />
        )}
        {level !== undefined && (
          <span className="absolute left-1 top-1 bg-slate-950/90 px-1.5 py-0.5 font-display text-[10px] font-semibold text-orange-300">
            J{level}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-2 py-2">
        <div
          className={`break-words font-display ${compact ? "text-[11px]" : "text-[13px]"} font-medium uppercase leading-tight tracking-wider text-sky-100 transition-colors group-hover:text-cyan-200`}
        >
          {set.name}
        </div>
        {!compact && (
          <div className="font-display text-[10px] uppercase tracking-wider text-sky-300/70">
            {set.kind} · {sizeText(set.size)} · {set.cameras}{" "}
            {set.cameras === 1 ? "camera" : "cameras"}
          </div>
        )}
        {!compact && (
          <>
            <p className="line-clamp-3 text-xs leading-snug text-slate-400">
              {set.look}
            </p>
            <ul className="mt-auto flex flex-wrap gap-1 pt-1">
              {set.facets.map((facet) => (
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
    </a>
  );
};

export const SetGallery: React.FC<{
  sets: SetSummary[];
  kinds: readonly { kind: SetKind; count: number }[];
}> = ({ sets, kinds }) => (
  <SearchedGallery
    search={SET_SEARCH}
    items={sets}
    noun={{ plural: "sets", singular: "set" }}
    judgedBy="look"
    hint={HINT}
    kinds={{ counts: kinds, words: KIND_WORDS }}
    tileKey={(set) => set.id}
    renderTile={(set, { level, compact }) => (
      <SetTile
        compact={compact}
        set={set}
        {...(level !== undefined ? { level } : {})}
      />
    )}
  />
);
