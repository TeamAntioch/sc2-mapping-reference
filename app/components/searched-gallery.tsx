"use client";

import { useSearchParams } from "next/navigation";
import { Fragment, useContext, useMemo, useState } from "react";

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
import type { Filters } from "@/lib/ranked-search/ranked-search";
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

/** Another filter a gallery has beside its Kinds, such as the Units' race. */
export type FilterChoices = {
  /** Its name in the search's query and on its items. */
  readonly name: string;
  /** What its row of chips is called ("Race"), and said of none picked ("every race"). */
  readonly label: string;
  readonly counts: readonly { readonly value: string; readonly count: number }[];
  readonly words: Readonly<Record<string, string>>;
};

/** A row of chips to pick from: any picked, or none for everything. */
const Chips = ({
  label,
  none,
  choices,
  words,
  picked,
  toggle,
}: {
  readonly label: string;
  /** What is said while none is picked. */
  readonly none: string;
  readonly choices: readonly { readonly value: string; readonly count: number }[];
  readonly words: Readonly<Record<string, string>>;
  readonly picked: readonly string[];
  readonly toggle: (value: string) => void;
}) => (
  <div
    role="group"
    aria-label={label}
    className="mb-3 flex flex-wrap items-center gap-2 px-3 font-display text-[11px] sm:px-5 uppercase tracking-[0.12em]"
  >
    {choices.map(({ value, count }) => {
      const on = picked.includes(value);
      return (
        <button
          key={value}
          type="button"
          aria-pressed={on}
          title={words[value]}
          onClick={() => toggle(value)}
          className={`clip-tab px-3 py-1 transition-colors ${
            on
              ? "bg-cyan-400/25 text-cyan-50 shadow-[inset_0_-2px_0_#22d3ee]"
              : "bg-slate-900/60 text-sky-300 hover:bg-cyan-400/10 hover:text-cyan-100"
          }`}
        >
          {value} <span className="text-sky-300/50">[{count}]</span>
        </button>
      );
    })}
    <span className="font-sans text-xs normal-case tracking-normal text-slate-500">
      {picked.length ? "" : none}
    </span>
  </div>
);

/** The chips picked, by filter ("kind" for the Kinds), kept in the page's address when `inAddress`. */
function usePickedChips(names: readonly string[], inAddress: boolean) {
  const params = useSearchParams();
  const [picked, setPicked] = useState<Filters>(() =>
    Object.fromEntries(
      names.map((name) => [
        name,
        inAddress ? (params.get(name)?.split(",").filter(Boolean) ?? []) : [],
      ]),
    ),
  );
  const toggle = (name: string, value: string) => {
    const now = picked[name] ?? [];
    const next = now.includes(value)
      ? now.filter((each) => each !== value)
      : [...now, value];
    setPicked({ ...picked, [name]: next });
    if (!inAddress) return;
    const address = new URLSearchParams(window.location.search);
    if (next.length) address.set(name, next.join(","));
    else address.delete(name);
    const query = address.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  };
  return { picked, toggle };
}

/** What each tile is drawn with, besides its item. */
export type TileContext<Hit = unknown> = {
  /** The hit the search found the item by, when it did: which of its looks fits best, say. */
  readonly hit?: Hit;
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
  /** The gallery's other filters, a row of chips each; an item must fit them all. */
  readonly filters?: readonly FilterChoices[];
  /** Keeps the picked chips in the page's address, so going back to it finds them picked. */
  readonly chipsInAddress?: boolean;
  /** The React key of an item's tile. */
  readonly tileKey: (item: T) => string;
  readonly renderTile: (item: T, context: TileContext<Hit>) => React.ReactNode;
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
  filters,
  chipsInAddress = false,
  tileKey,
  renderTile,
  tileFrame: TileFrame = Bare,
  children,
}: SearchedGalleryProps<T, Hit, Kind>) {
  const { filter } = useContext(ItemFilterContext);
  const { modes } = useSearchModes();
  const showGrades = useJevGrades();
  const { picked, toggle } = usePickedChips(
    ["kind", ...(filters ?? []).map(({ name }) => name)],
    chipsInAddress,
  );
  // An address can name anything: only what the gallery has chips for counts.
  const pickedKinds = useMemo(
    () => (kinds?.counts ?? []).map(({ kind }) => kind).filter((kind) => picked.kind?.includes(kind)),
    [kinds, picked],
  );
  const pickedFilters = useMemo(
    (): Filters =>
      Object.fromEntries(
        (filters ?? []).map(({ name, counts }) => [
          name,
          counts.map(({ value }) => value).filter((value) => picked[name]?.includes(value)),
        ]),
      ),
    [filters, picked],
  );
  const {
    items: shown,
    status,
    levels,
    hits,
    weakCount,
    showWeak,
    showWeaker,
    certaintyLabel,
  } = useRankedSearch({
    search,
    items,
    filter,
    kinds: pickedKinds,
    filters: pickedFilters,
    modes,
  });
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
        <Chips
          label={`Kinds of ${noun.singular}`}
          none="None picked: every kind is shown."
          choices={kinds.counts.map(({ kind, count }) => ({ value: kind, count }))}
          words={kinds.words}
          picked={pickedKinds}
          toggle={(kind) => toggle("kind", kind)}
        />
      )}
      {filters?.map(({ name, label, counts, words }) => (
        <Chips
          key={name}
          label={label}
          none={`None picked: every ${label.toLowerCase()} is shown.`}
          choices={counts}
          words={words}
          picked={pickedFilters[name] ?? []}
          toggle={(value) => toggle(name, value)}
        />
      ))}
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
            const hit = hits.get(item);
            return (
              <Fragment key={tileKey(item)}>
                {renderTile(item, {
                  compact,
                  minWidth,
                  ...(hit !== undefined ? { hit } : {}),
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
