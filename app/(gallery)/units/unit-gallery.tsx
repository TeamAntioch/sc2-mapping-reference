"use client";

import type {
  UnitKind,
  UnitRace,
} from "@team-antioch/sc2-asset-catalog/catalog/extract-units.js";

import {
  KIND_WORDS,
  RACE_WORDS,
  type UnitSummary,
} from "@/app/(gallery)/units/unit-words";
import { SearchedGallery } from "@/app/components/searched-gallery";
import { SEARCH_ROUTES } from "@/lib/ranked-search/client";
import type { RankedSearchClient } from "@/lib/ranked-search/use-ranked-search";
import type { UnitHit } from "@/lib/unit-search/search";

const HINT = (
  <>
    Describe the unit you want, such as &quot;a rusty scrap-built tank&quot;,
    &quot;a small green pack animal&quot; or &quot;a building that shoots&quot;,
    and the units that fit best come first, each in the Skin or Form that fits.
    Each was filmed in the game; open one for its clip, its other Skins and
    Forms, and its ids. The units&apos; looks are from{" "}
    <a
      className="text-cyan-300 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyan-200"
      href="https://github.com/TeamAntioch/sc2-asset-catalog"
    >
      sc2-asset-catalog
    </a>{" "}
    (CC BY 4.0).
  </>
);

const UNIT_SEARCH: RankedSearchClient<UnitSummary, UnitHit, UnitKind> = {
  route: SEARCH_ROUTES.units,
  itemKey: (unit) => unit.id,
  hitKey: (hit) => hit.id,
  kindOf: (unit) => unit.kind,
  filtersOf: (unit) => ({ race: unit.race }),
};

const UnitTile: React.FC<{
  unit: UnitSummary;
  /** The look the search found it by; its own without one. */
  found?: string;
  level?: number;
  /** Only the picture and a smaller name, for narrow columns. */
  compact?: boolean;
}> = ({ unit, found, level, compact = false }) => {
  const key = found && unit.looks[found] ? found : unit.own;
  const shown = unit.looks[key]!;
  const others = Object.keys(unit.looks).length - 1;
  return (
    <a
      href={`/units/${unit.id}${key === unit.own ? "" : `#${key}`}`}
      className="group flex h-full flex-col bg-[#0f1a2e] text-left outline-1 outline-transparent transition-[outline-color] hover:outline-cyan-400"
    >
      <div className="relative">
        <img
          src={shown.thumbnail}
          alt=""
          width={480}
          height={270}
          loading="lazy"
          className="block aspect-video w-full object-cover"
        />
        {level !== undefined && (
          <span className="absolute left-1 top-1 bg-slate-950/90 px-1.5 py-0.5 font-display text-[10px] font-semibold text-orange-300">
            J{level}
          </span>
        )}
        {shown.label && (
          <span className="absolute bottom-1 left-1 bg-slate-950/90 px-1.5 py-0.5 font-display text-[10px] uppercase tracking-wider text-cyan-200">
            {shown.label}
          </span>
        )}
        {others > 0 && (
          <span
            title={`${others} more ${others === 1 ? "look" : "looks"}: Skins and Forms`}
            className="absolute right-1 top-1 bg-slate-950/90 px-1.5 py-0.5 font-display text-[10px] text-sky-300"
          >
            +{others}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-2 py-2">
        <div
          className={`break-words font-display ${compact ? "text-[11px]" : "text-[13px]"} font-medium uppercase leading-tight tracking-wider text-sky-100 transition-colors group-hover:text-cyan-200`}
        >
          {unit.name}
          {unit.sharesName && (
            <span className="block break-all font-mono text-[10px] normal-case tracking-normal text-sky-300/70">
              {unit.id}
            </span>
          )}
        </div>
        {!compact && (
          <>
            <div className="font-display text-[10px] uppercase tracking-wider text-sky-300/70">
              {unit.race} · {unit.kind} · {unit.home}
            </div>
            <p className="line-clamp-3 text-xs leading-snug text-slate-400">
              {shown.look}
            </p>
            <ul className="mt-auto flex flex-wrap gap-1 pt-1">
              {shown.facets.map((facet) => (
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

export const UnitGallery: React.FC<{
  units: UnitSummary[];
  kinds: readonly { kind: UnitKind; count: number }[];
  races: readonly { value: UnitRace; count: number }[];
}> = ({ units, kinds, races }) => (
  <SearchedGallery
    search={UNIT_SEARCH}
    items={units}
    noun={{ plural: "units", singular: "unit" }}
    judgedBy="look"
    hint={HINT}
    kinds={{ counts: kinds, words: KIND_WORDS }}
    filters={[{ name: "race", label: "Race", counts: races, words: RACE_WORDS }]}
    chipsInAddress
    tileKey={(unit) => unit.id}
    renderTile={(unit, { hit, level, compact }) => (
      <UnitTile
        compact={compact}
        unit={unit}
        {...(hit ? { found: hit.look } : {})}
        {...(level !== undefined ? { level } : {})}
      />
    )}
  />
);
