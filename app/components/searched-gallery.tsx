"use client";

import { Fragment, useContext, useState } from "react";

import {
  ItemFilter,
  ItemFilterContext,
  ItemFilterProvider,
} from "@/app/components/item-filter";
import { NoMatches } from "@/app/components/no-matches";
import { SearchModeToggles } from "@/app/components/search-mode-toggles";
import { SearchWarmup } from "@/app/components/search-warmup";
import { TileSizeSlider } from "@/app/components/tile-size-slider";
import type { RankedStatus } from "@/lib/ranked-search/client";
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

/** What the search box's "?" says exact and semantic matches are, in a gallery's words. */
export const searchHelp = (noun: string, judgedBy: string): string =>
  `Exact matches are ${noun} whose name contains what you typed. Semantic matches are ${noun} whose ${judgedBy} fits what you meant, even when the name doesn't contain your words. Exact matches are listed first.`;

/** The note above the grid: how the search's order came about. */
export const statusText = (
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

/** A gallery's Kinds to pick, each with how many items it has and what it means. */
export type KindChoices<Kind extends string> = {
  readonly counts: readonly { readonly kind: Kind; readonly count: number }[];
  readonly words: Readonly<Record<Kind, string>>;
};

const KindChips = <Kind extends string>({
  noun,
  kinds,
  picked,
  toggle,
}: {
  readonly noun: string;
  readonly kinds: KindChoices<Kind>;
  readonly picked: readonly Kind[];
  readonly toggle: (kind: Kind) => void;
}) => (
  <div
    role="group"
    aria-label={`Kinds of ${noun}`}
    className="mb-3 flex flex-wrap items-center gap-2 px-3 font-display text-[11px] sm:px-5 uppercase tracking-[0.12em]"
  >
    {kinds.counts.map(({ kind, count }) => {
      const on = picked.includes(kind);
      return (
        <button
          key={kind}
          type="button"
          aria-pressed={on}
          title={kinds.words[kind]}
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

/** What each tile is drawn with, besides its item. */
export type TileContext = {
  /** Jev's grade, when the search graded the item and grades are shown. */
  readonly level?: number;
  /** Only the picture and a smaller name, for narrow columns. */
  readonly compact: boolean;
  /** The grid's column width. */
  readonly minWidth: number;
};

type SearchedGalleryProps<T, Hit, Kind extends string> = {
  readonly search: RankedSearchClient<T, Hit, Kind>;
  readonly items: readonly T[];
  /** What the gallery lists, plural ("sets"); its singular names the Kind chips ("Kinds of set"). */
  readonly noun: { readonly plural: string; readonly singular: string };
  /** What a semantic match is judged by: the doodads' "description", the sets' "look". */
  readonly judgedBy: string;
  readonly hint: React.ReactNode;
  /** The Kinds a visitor can pick, for galleries that have them. */
  readonly kinds?: KindChoices<Kind>;
  /** The React key of an item's tile. */
  readonly tileKey: (item: T) => string;
  readonly renderTile: (item: T, context: TileContext) => React.ReactNode;
  /** What the tiles sit in inside the grid, such as the doodads' lightbox. */
  readonly tileFrame?: React.ComponentType<React.PropsWithChildren>;
  /** After the grid, such as the effect viewer. */
  readonly children?: React.ReactNode;
};

const Bare: React.FC<React.PropsWithChildren> = ({ children }) => children;

function SearchedResults<T extends { readonly name: string; readonly description?: string }, Hit, Kind extends string>({
  search,
  items,
  noun,
  kinds,
  tileKey,
  renderTile,
  tileFrame: TileFrame = Bare,
  children,
}: SearchedGalleryProps<T, Hit, Kind>) {
  const { filter } = useContext(ItemFilterContext);
  const { modes } = useSearchModes();
  const showGrades = useJevGrades();
  const [picked, setPicked] = useState<Kind[]>([]);
  const toggle = (kind: Kind) =>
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
  } = useRankedSearch({ search, items, filter, kinds: picked, modes });
  const empty = shown.length === 0 && status.kind !== "searching";
  // "Best fits first" over an empty grid says the opposite of what happened.
  const note =
    empty && status.kind === "ranked" ? undefined : statusText(status, showWeak);
  const { step } = useTileSize();
  const { minWidth } = TILE_SIZE_STEPS[step];
  const compact = minWidth < CARD_DETAIL_MIN_WIDTH;
  // The galleries with Kinds sit a little lower, under their chips, and indent the note as the
  // chips are indented; the doodads' note sits as their pictures do.
  return (
    <div className={kinds ? "pt-3" : undefined}>
      {kinds && (
        <KindChips
          noun={noun.singular}
          kinds={kinds}
          picked={picked}
          toggle={toggle}
        />
      )}
      {note && (
        <p
          className={
            kinds
              ? "mb-2 px-3 font-display text-xs tracking-wide text-sky-300/70 sm:px-5"
              : "mx-1.5 mb-2 mt-2 font-display text-xs tracking-wide text-sky-300/70"
          }
        >
          <span className="text-cyan-400/80">{"// "}</span>
          {note}
        </p>
      )}
      {empty && (
        <NoMatches
          noun={noun.plural}
          weakCount={weakCount}
          certaintyLabel={certaintyLabel}
          onShowWeak={showWeaker}
        />
      )}
      <section
        className={kinds ? "grid items-stretch gap-2 px-2" : "grid gap-2 px-2"}
        style={{
          gridTemplateColumns: `repeat(auto-fill, minmax(${minWidth}px, 1fr))`,
        }}
      >
        <TileFrame>
          {shown.map((item) => {
            const level = showGrades ? levels.get(item) : undefined;
            return (
              <Fragment key={tileKey(item)}>
                {renderTile(item, {
                  compact,
                  minWidth,
                  ...(level !== undefined ? { level } : {}),
                })}
              </Fragment>
            );
          })}
        </TileFrame>
      </section>
      {children}
    </div>
  );
}

/**
 * A Searched Gallery (GLOSSARY.md): the search box with its toggles and tile size, the Kind chips
 * when the gallery has Kinds, the note on how the results were ordered, what to say when nothing
 * is listed, and the grid of tiles. The gallery says only what its items are and how a tile looks.
 */
export function SearchedGallery<
  T extends { readonly name: string; readonly description?: string },
  Hit,
  Kind extends string = never,
>(props: SearchedGalleryProps<T, Hit, Kind>) {
  return (
    <section>
      <ItemFilterProvider>
        <ItemFilter
          hint={props.hint}
          controls={
            <SearchModeToggles help={searchHelp(props.noun.plural, props.judgedBy)}>
              <TileSizeSlider />
            </SearchModeToggles>
          }
        />
        <SearchedResults {...props} />
      </ItemFilterProvider>
      <SearchWarmup route={props.search.route} />
    </section>
  );
}
