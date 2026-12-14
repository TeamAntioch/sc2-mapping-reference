"use client";

import { useCallback, useContext, useEffect, useMemo, useState } from "react";

import type { EffectKind } from "@team-antioch/sc2-asset-catalog/catalog/effect-looks.js";

import { EffectViewer } from "@/app/(gallery)/effects/effect-viewer";
import {
  CARD_FACETS,
  type EffectSummary,
  KIND_WORDS,
} from "@/app/(gallery)/effects/effect-words";
import {
  ItemFilter,
  ItemFilterContext,
  ItemFilterProvider,
} from "@/app/components/item-filter";
import { NoMatches } from "@/app/components/no-matches";
import { SearchModeToggles } from "@/app/components/search-mode-toggles";
import { SearchWarmup } from "@/app/components/search-warmup";
import { TileSizeSlider } from "@/app/components/tile-size-slider";
import type { EffectHit } from "@/lib/effect-search/search";
import {
  type RankedStatus,
  SEARCH_ROUTES,
  type SearchRoute,
} from "@/lib/ranked-search/client";
import {
  type RankedSearchClient,
  useRankedSearch,
} from "@/lib/ranked-search/use-ranked-search";
import { useJevGrades } from "@/lib/use-jev-grades";
import { useSearchModes } from "@/lib/use-search-modes";
import {
  CARD_DETAIL_MIN_WIDTH,
  TILE_SIZE_STEPS,
  useTileSize,
} from "@/lib/use-tile-size";

const HINT = (
  <>
    Describe the effect you want, such as &quot;a purple psionic blast&quot;,
    &quot;a blue shield around a unit&quot; or &quot;burning ground&quot;, and
    the effects that look most like it come first. Each was filmed in the game
    on a Marine; open one for its clip and key frames. The effects&apos; looks
    are from{" "}
    <a
      className="text-cyan-300 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyan-200"
      href="https://github.com/TeamAntioch/sc2-asset-catalog"
    >
      sc2-asset-catalog
    </a>{" "}
    (CC BY 4.0).
  </>
);

const HELP =
  "Exact matches are effects whose name contains what you typed. Semantic matches are effects whose look fits what you meant, even when the name doesn't contain your words. Exact matches are listed first.";

const effectSearch = (
  route: SearchRoute,
): RankedSearchClient<EffectSummary, EffectHit, EffectKind> => ({
  route,
  itemKey: (effect) => effect.file,
  hitKey: (hit) => hit.file,
  kindOf: (effect) => effect.kind,
});

/** StarCraft II's effects and Heroes of the Storm's, each asked of its own search. */
export const EFFECT_SEARCHES = {
  sc2: effectSearch(SEARCH_ROUTES.effects),
  hots: effectSearch(SEARCH_ROUTES.hotsEffects),
} as const;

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

const EffectTile: React.FC<{
  effect: EffectSummary;
  level?: number;
  open: () => void;
  /** Only the picture and a smaller name, for narrow columns. */
  compact?: boolean;
}> = ({ effect, level, open, compact = false }) => (
  <button
    type="button"
    onClick={open}
    className="group flex h-full flex-col bg-[#0f1a2e] text-left outline-1 outline-transparent transition-[outline-color] hover:outline-cyan-400"
  >
    <div className="relative">
      <img
        src={effect.thumbnail}
        alt=""
        width={256}
        height={144}
        loading="lazy"
        className="block aspect-video w-full object-cover"
      />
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
        {effect.name}
      </div>
      {!compact && (
        <div className="font-display text-[10px] uppercase tracking-wider text-sky-300/70">
          {effect.kind}
          {effect.folder ? ` · ${effect.folder}` : ""}
        </div>
      )}
      {!compact && (
        <>
          <p className="line-clamp-3 text-xs leading-snug text-slate-400">
            {effect.look}
          </p>
          <ul className="mt-auto flex flex-wrap gap-1 pt-1">
            {effect.facets.slice(0, CARD_FACETS).map((facet) => (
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

const KindChips: React.FC<{
  kinds: readonly { kind: EffectKind; count: number }[];
  picked: readonly EffectKind[];
  toggle: (kind: EffectKind) => void;
}> = ({ kinds, picked, toggle }) => (
  <div
    role="group"
    aria-label="Kinds of effect"
    className="mb-3 flex flex-wrap items-center gap-2 px-3 font-display text-[11px] sm:px-5 uppercase tracking-[0.12em]"
  >
    {kinds.map(({ kind, count }) => {
      const on = picked.includes(kind);
      return (
        <button
          key={kind}
          type="button"
          aria-pressed={on}
          title={KIND_WORDS[kind]}
          onClick={() => toggle(kind)}
          className={`clip-tab px-3 py-1 transition-colors ${
            on
              ? "bg-cyan-400/25 text-cyan-50 shadow-[inset_0_-2px_0_#22d3ee]"
              : "bg-slate-900/60 text-sky-300 hover:bg-cyan-400/10 hover:text-cyan-100"
          }`}
        >
          {kind} <span className="text-sky-300/50">[{count}]</span>
        </button>
      );
    })}
    <span className="font-sans text-xs normal-case tracking-normal text-slate-500">
      {picked.length ? "" : "None picked: every kind is shown."}
    </span>
  </div>
);

/** The effect a page address's hash names (`#Protoss/Blink/Blink`), so an opened effect can be linked to. */
const hashMedia = (): string =>
  typeof window === "undefined"
    ? ""
    : decodeURIComponent(window.location.hash.replace(/^#/, ""));

const EffectResults: React.FC<{
  effects: EffectSummary[];
  kinds: readonly { kind: EffectKind; count: number }[];
  search: RankedSearchClient<EffectSummary, EffectHit, EffectKind>;
  mediaBase: string;
}> = ({ effects, kinds, search, mediaBase }) => {
  const { filter } = useContext(ItemFilterContext);
  const { modes } = useSearchModes();
  const showGrades = useJevGrades();
  const [picked, setPicked] = useState<EffectKind[]>([]);
  const [opened, setOpened] = useState<string>("");
  const toggle = (kind: EffectKind) =>
    setPicked((now) =>
      now.includes(kind) ? now.filter((k) => k !== kind) : [...now, kind],
    );
  const {
    items: shown,
    status,
    levels,
    weakCount,
    showWeak,
    showWeaker,
    certaintyLabel,
  } = useRankedSearch({
    search,
    items: effects,
    filter,
    kinds: picked,
    modes,
  });
  const empty = shown.length === 0 && status.kind !== "searching";
  // "Best fits first" over an empty grid says the opposite of what happened.
  const note =
    empty && status.kind === "ranked"
      ? undefined
      : statusText(status, showWeak);
  const { step } = useTileSize();
  const { minWidth } = TILE_SIZE_STEPS[step];
  const compact = minWidth < CARD_DETAIL_MIN_WIDTH;
  const byMedia = useMemo(
    () => new Map(effects.map((effect) => [effect.media, effect])),
    [effects],
  );

  // Open the effect the address names, and follow the back and forward buttons.
  useEffect(() => {
    const follow = () => setOpened(hashMedia());
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  const open = useCallback((effect: EffectSummary) => {
    window.history.pushState(null, "", `#${encodeURI(effect.media)}`);
    setOpened(effect.media);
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
    <div className="pt-3">
      <KindChips kinds={kinds} picked={picked} toggle={toggle} />
      {note && (
        <p className="mb-2 px-3 font-display text-xs tracking-wide text-sky-300/70 sm:px-5">
          <span className="text-cyan-400/80">{"// "}</span>
          {note}
        </p>
      )}
      {empty && (
        <NoMatches
          noun="effects"
          weakCount={weakCount}
          certaintyLabel={certaintyLabel}
          onShowWeak={showWeaker}
        />
      )}
      <section
        className="grid items-stretch gap-2 px-2"
        style={{
          gridTemplateColumns: `repeat(auto-fill, minmax(${minWidth}px, 1fr))`,
        }}
      >
        {shown.map((effect) => (
          <EffectTile
            compact={compact}
            key={effect.file}
            effect={effect}
            open={() => open(effect)}
            {...(showGrades && levels.has(effect)
              ? { level: levels.get(effect) }
              : {})}
          />
        ))}
      </section>
      <EffectViewer
        effect={byMedia.get(opened)}
        onClose={close}
        mediaBase={mediaBase}
      />
    </div>
  );
};

/**
 * An effects gallery: StarCraft II's by default, or another set of effects filmed the same way
 * (Heroes of the Storm's), with its own search route, media folder and hint.
 */
export const EffectGallery: React.FC<{
  effects: EffectSummary[];
  kinds: readonly { kind: EffectKind; count: number }[];
  /** The search asked for semantic matches. */
  search?: keyof typeof EFFECT_SEARCHES;
  /** Where the effects' media is served, at each model's path under Assets/Effects. */
  mediaBase?: string;
  hint?: React.ReactNode;
}> = ({
  effects,
  kinds,
  search = "sc2",
  mediaBase = "/effects",
  hint = HINT,
}) => (
  <section>
    <ItemFilterProvider>
      <ItemFilter
        hint={hint}
        controls={
          <SearchModeToggles help={HELP}>
            <TileSizeSlider />
          </SearchModeToggles>
        }
      />
      <EffectResults
        effects={effects}
        kinds={kinds}
        search={EFFECT_SEARCHES[search]}
        mediaBase={mediaBase}
      />
    </ItemFilterProvider>
    <SearchWarmup route={EFFECT_SEARCHES[search].route} />
  </section>
);
