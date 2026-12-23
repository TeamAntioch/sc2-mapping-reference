"use client";

import { useEffect, useMemo, useState } from "react";

import { useFilteredItems } from "@/app/components/use-filtered-items";
import { useSearchEvents } from "@/app/components/use-search-events";
import { searchPage, track } from "@/lib/analytics";
import {
  fetchRankedAnswer,
  type FetchedAnswer,
  mergeRanked,
  type RankedStatus,
  type SearchRoute,
  searchQuery,
} from "@/lib/ranked-search/client";
import type { Filters } from "@/lib/ranked-search/ranked-search";
import {
  CERTAINTY_STEPS,
  type SearchModes,
  useSearchCertainty,
} from "@/lib/use-search-modes";

/** How a gallery's items meet its Ranked Search's hits. */
export type RankedSearchClient<T, Hit, Kind extends string = never> = {
  readonly route: SearchRoute;
  /** The key a hit is shown through: its item's id, or the picture several doodads share. */
  readonly itemKey: (item: T) => string;
  /** A hit's key; none when the gallery can't show it. */
  readonly hitKey: (hit: Hit) => string | undefined;
  /** An item's Kind, for galleries with Kinds to pick. */
  readonly kindOf?: (item: T) => Kind;
  /** An item's value for each of the gallery's other filters. */
  readonly filtersOf?: (item: T) => Readonly<Record<string, string>>;
};

const NO_LEVELS: ReadonlyMap<never, number> = new Map<never, number>();
const NO_HITS: ReadonlyMap<never, never> = new Map<never, never>();
const NO_KINDS: readonly never[] = [];
const NO_FILTERS: Filters = {};

/**
 * A gallery's items for the search box's text and the picked Kinds: the name matches first, then
 * the rest in the Ranked Search's order, less those Jev graded below the certainty cutoff unless the
 * visitor asked to see them. Until the search answers, or when it can't, they are the name matches.
 * Without a search (`search` undefined), only names are matched. Sends the search's analytics events.
 */
export function useRankedSearch<
  T extends { readonly name: string; readonly description?: string },
  Hit,
  Kind extends string = never,
>({
  search,
  items,
  filter,
  kinds = NO_KINDS,
  filters = NO_FILTERS,
  modes,
}: {
  readonly search: RankedSearchClient<T, Hit, Kind> | undefined;
  readonly items: readonly T[];
  readonly filter: string;
  /** The Kinds picked; none means every Kind is shown. */
  readonly kinds?: readonly Kind[];
  /** The values picked of the gallery's other filters. An item must fit the Kinds and every filter. */
  readonly filters?: Filters;
  readonly modes: SearchModes;
}): {
  readonly items: T[];
  readonly status: RankedStatus;
  /** Jev's grade for each item the search graded. */
  readonly levels: ReadonlyMap<T, number>;
  /** The hit each item the search found was found by. */
  readonly hits: ReadonlyMap<T, Hit>;
  /** How many graded matches were below the cutoff, so aren't listed. */
  readonly weakCount: number;
  /** Whether this search is showing the matches below the cutoff. */
  readonly showWeak: boolean;
  /** Shows this search's matches below the cutoff, until the search or its cutoff changes. */
  readonly showWeaker: () => void;
  readonly certaintyLabel: string;
} {
  const ask = filter.trim();
  const kindOf = search?.kindOf;
  const filtersOf = search?.filtersOf;
  const ofKinds = useMemo(() => {
    const picked = Object.entries(filters).filter(([, values]) => values.length);
    return (!kinds.length || !kindOf) && (!picked.length || !filtersOf)
      ? items
      : items.filter(
          (item) =>
            (!kinds.length || !kindOf || kinds.includes(kindOf(item))) &&
            (!filtersOf ||
              picked.every(([name, values]) =>
                values.includes(filtersOf(item)[name] ?? ""),
              )),
        );
  }, [items, kinds, kindOf, filters, filtersOf]);
  const allPicked = [...kinds, ...Object.values(filters).flat()];
  const nameMatches = useFilteredItems(ofKinds, filter);

  // The cutoff, and "Show them anyway", which lowers it for this search alone.
  const { certainty, minLevel: cutoff } = useSearchCertainty();
  const identity = JSON.stringify([ask, [...allPicked].sort(), certainty]);
  const [shownFor, setShownFor] = useState<string>();
  const showWeak = shownFor === identity;
  if (shownFor !== undefined && !showWeak) setShownFor(undefined);
  const minLevel = showWeak ? 0 : cutoff;

  // The search is only asked when semantic matches are shown.
  const searching = search !== undefined && ask !== "";
  const query = searching && modes.semantic ? searchQuery(ask, kinds, filters) : "";
  const route = search?.route;
  const [answer, setAnswer] = useState<
    { query: string; result: FetchedAnswer<Hit> } | undefined
  >();
  useEffect(() => {
    if (!query || !route) return;
    const controller = new AbortController();
    fetchRankedAnswer<Hit>(route, query, controller.signal).then(
      (result) => setAnswer({ query, result }),
      () => {}, // Aborted: a newer query has taken its place.
    );
    return () => controller.abort();
  }, [route, query]);

  const itemKey = search?.itemKey;
  const byKey = useMemo(() => {
    const map = new Map<string, T[]>();
    if (itemKey)
      for (const item of ofKinds)
        map.set(itemKey(item), [...(map.get(itemKey(item)) ?? []), item]);
    return map;
  }, [ofKinds, itemKey]);
  const hitKey = search?.hitKey;

  const merged = useMemo((): {
    items: T[];
    status: RankedStatus;
    levels: ReadonlyMap<T, number>;
    hits: ReadonlyMap<T, Hit>;
    weakCount: number;
  } => {
    // With no search text, or no search on this page, everything is shown whatever the toggles say.
    const exact = !searching || modes.exact ? nameMatches : [];
    const plain = { items: exact, levels: NO_LEVELS, hits: NO_HITS, weakCount: 0 };
    if (!query) return { ...plain, status: { kind: "idle" } };
    if (answer?.query !== query)
      return { ...plain, status: { kind: "searching" } };
    const { result } = answer;
    if ("error" in result)
      return { ...plain, status: { kind: "failed", why: result.error } };
    return {
      ...mergeRanked({
        exact,
        nameMatches,
        hits: result.hits,
        byKey,
        hitKey: hitKey ?? (() => undefined),
        minLevel,
      }),
      status: result.ranked
        ? { kind: "ranked" }
        : { kind: "narrowed", why: result.unranked ?? "no ranking" },
    };
  }, [query, answer, nameMatches, byKey, hitKey, searching, modes.exact, minLevel]);

  useSearchEvents({
    ask,
    kinds: allPicked,
    settled: merged.status.kind !== "searching",
    resultCount: merged.items.length,
  });

  return {
    ...merged,
    showWeak,
    showWeaker: () => {
      setShownFor(identity);
      track("Search: show weaker matches", ask, searchPage(allPicked));
    },
    certaintyLabel: CERTAINTY_STEPS[certainty].label,
  };
}
