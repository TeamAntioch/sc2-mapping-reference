// A Ranked Search (GLOSSARY.md): one gallery's search for an Ask. The finder narrows the Ask
// (keyword search plus embeddings), then Jev grades the narrowed items, when the TypeSafe key is
// set and the Daily Budget allows; otherwise, or when Jev fails, the answer keeps the Narrowing's
// order and says why. Every gallery's search runs this; each passes only how it opens its finder
// and Jev, how a narrowed card becomes the hit its page reads, and its Kinds.
//
// What is paid for is recorded against the Daily Budget whatever happens next: a language check
// once it has run, Jev's grading once it has answered, even when the answer couldn't be read.
//
// The finder and Jev are opened on the first Ask (or warm-up) and kept for the function
// instance's life; a failed open is tried again on the next Ask.

import type { FinderCard, Tag } from "@team-antioch/sc2-finder-kit/card.js";
import type { Finder } from "@team-antioch/sc2-finder-kit/finder.js";
import type { Narrowed } from "@team-antioch/sc2-finder-kit/narrow.js";
import {
  orderByFit,
  type Ranker,
  RankerError,
} from "@team-antioch/sc2-finder-kit/ranker.js";

import type { DailyBudget } from "@/lib/search-limits";

/** A gallery's filters besides its Kinds, by name, each with the values an Ask can be kept to: the Units' `race`. */
export type Filters = Readonly<Record<string, readonly string[]>>;

/** The longest Ask taken: anything past it is cut. */
export const MAX_ASK_LENGTH = 200;
/** How long Jev gets before the Narrowing's order is shown instead. */
export const JEV_TIMEOUT_MS = 8000;

/** What a Ranked Search answers, as its route sends it. */
export type RankedAnswer<Hit> = {
  /** Best first. A hit has Jev's grade, 0 to 3, as `level` when the Ask was ranked. */
  readonly hits: readonly (Hit & { readonly level?: number })[];
  readonly ranked: boolean;
  /** Why the Ask wasn't ranked, when it wasn't. */
  readonly unranked?: string;
  /** The Ask in English, when it was in another language and was translated. */
  readonly translated?: string;
  readonly ms: { readonly narrow: number; readonly rank?: number };
};

export type RankedSearch<Hit, Kind extends string = string> = {
  /** Its name in the logs, such as `set-search`. */
  readonly label: string;
  /** The Kinds an Ask can be kept to; none for a gallery without them. */
  readonly kinds: readonly Kind[];
  /** Its other filters; none for most galleries. */
  readonly filters?: Filters;
  /** Opens the finder and narrows one throwaway Ask, so the first real Ask doesn't pay for the cold start. */
  warm(): Promise<void>;
  search(
    rawAsk: string,
    kinds: readonly Kind[],
    budget: DailyBudget,
    /** The values picked of its other filters. */
    picked?: Filters,
  ): Promise<RankedAnswer<Hit>>;
};

/** What a Ranked Search opens once: its finder, and Jev when the TypeSafe key is set. */
export type Opened<C extends FinderCard, S> = {
  readonly finder: Pick<Finder<C, S>, "narrow" | "sources" | "embeddedOnOpen">;
  readonly ranker: Ranker<C> | undefined;
};

export type RankedSearchConfig<
  C extends FinderCard,
  S,
  Hit,
  Kind extends string,
> = {
  readonly label: string;
  readonly open: () => Promise<Opened<C, S>>;
  /** The hit the page reads for a narrowed card; its grade is added after. */
  readonly toHit: (candidate: Narrowed<C>, sources: S) => Hit;
  /** The Kinds an Ask can be kept to: picked ones become a pinned `kind` tag. None by default. */
  readonly kinds?: readonly Kind[];
  /** Its other filters: the values picked of each become a pinned tag of its name, and every pinned tag must match. */
  readonly filters?: Filters;
  /**
   * Which of the ordered candidates to answer with, for a gallery whose items have several cards
   * (a Unit's looks): each item's first, so its best. Every one by default.
   */
  readonly collapse?: <T extends { readonly card: C }>(
    found: readonly T[],
  ) => readonly T[];
};

/** The values a filter's parameter names (comma apart), such as `kind`'s, less any that aren't among `kinds`. */
export const kindsParam = <Kind extends string>(
  kinds: readonly Kind[],
  value: string | null,
): Kind[] =>
  (value ?? "")
    .split(",")
    .map((kind) => kind.trim().toLowerCase())
    .filter((kind): kind is Kind => (kinds as readonly string[]).includes(kind));

export function rankedSearch<
  C extends FinderCard,
  S,
  Hit,
  Kind extends string = never,
>(config: RankedSearchConfig<C, S, Hit, Kind>): RankedSearch<Hit, Kind> {
  const { label, toHit, collapse = (found) => found } = config;
  const tag = `[${label}]`;

  let opening: Promise<Opened<C, S>> | undefined;
  function opened(): Promise<Opened<C, S>> {
    opening ??= config
      .open()
      .then((result) => {
        if (result.finder.embeddedOnOpen)
          console.warn(
            `${tag} embedded ${result.finder.embeddedOnOpen} cards on open: .search/ is out of date`,
          );
        return result;
      })
      .catch((error: unknown) => {
        opening = undefined;
        throw error;
      });
    return opening;
  }

  let warming: Promise<void> | undefined;
  function warm(): Promise<void> {
    warming ??= opened()
      .then(({ finder }) => finder.narrow("warm up"))
      .then(
        () => {},
        (error: unknown) => {
          warming = undefined;
          throw error;
        },
      );
    return warming;
  }

  async function search(
    rawAsk: string,
    kinds: readonly Kind[],
    budget: DailyBudget,
    picked: Filters = {},
  ): Promise<RankedAnswer<Hit>> {
    const ask = rawAsk.trim().slice(0, MAX_ASK_LENGTH);
    const { finder, ranker } = await opened();
    const tags: Tag[] = Object.entries({ kind: kinds, ...picked })
      .filter(([, values]) => values.length)
      .map(([facet, values]) => ({ facet, value: values.join(", "), pinned: true }));
    const { candidates, timings, translation } = await finder.narrow(ask, {
      tags,
    });
    // A language check is paid for whatever happens to the Ask after it.
    if (translation?.detection && "cost" in translation.detection)
      await budget.record(translation.detection.cost);
    // What Jev grades against: the English, when the Ask was translated.
    const rankAsk = translation?.english ?? ask;
    const translated = translation?.translated ? translation.english : undefined;
    const extra = translated !== undefined ? { translated } : {};
    const hit = (candidate: Narrowed<C>, level?: number) => ({
      ...toHit(candidate, finder.sources),
      ...(level !== undefined ? { level } : {}),
    });
    const narrowed = (unranked: string, rank?: number): RankedAnswer<Hit> => ({
      hits: collapse(candidates).map((candidate) => hit(candidate)),
      ranked: false,
      unranked,
      ...extra,
      ms: { narrow: timings.total, ...(rank !== undefined ? { rank } : {}) },
    });

    if (!candidates.length)
      return { hits: [], ranked: false, ...extra, ms: { narrow: timings.total } };
    if (!ranker)
      return narrowed(
        "no TypeSafe key is set, so results are in the narrowing's order",
      );
    const allowed = await budget.check();
    if (!allowed.allowed) return narrowed(allowed.reason);

    const started = performance.now();
    try {
      const ranking = await ranker.rank(
        { ask: rankAsk, tags, candidates: candidates.map(({ card }) => card) },
        { signal: AbortSignal.timeout(JEV_TIMEOUT_MS) },
      );
      await budget.record(ranking.cost);
      return {
        hits: collapse(orderByFit(candidates, ranking.grades)).map(
          (candidate) => hit(candidate, candidate.level),
        ),
        ranked: true,
        ...extra,
        ms: { narrow: timings.total, rank: performance.now() - started },
      };
    } catch (error) {
      // An answered call that couldn't be read was still paid for.
      if (error instanceof RankerError) await budget.record(error.cost);
      console.error(`${tag} ranking failed:`, error);
      return narrowed(
        "Jev couldn't rank this ask, so results are in the narrowing's order",
        performance.now() - started,
      );
    }
  }

  return {
    label,
    kinds: config.kinds ?? [],
    ...(config.filters ? { filters: config.filters } : {}),
    warm,
    search,
  };
}
