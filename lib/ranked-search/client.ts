// The browser's side of a Ranked Search: where each gallery's search is asked, how its answer is
// read, and how the answer is merged with the gallery's name matches. No server code: only the
// answer's type comes from lib/ranked-search/ranked-search.

import type { Filters, RankedAnswer } from "@/lib/ranked-search/ranked-search";

/** Every gallery's Ranked Search route, as app/api names them. */
export const SEARCH_ROUTES = {
  doodads: "/api/doodad-search",
  sets: "/api/set-search",
  effects: "/api/effect-search",
  hotsEffects: "/api/hots-effect-search",
  units: "/api/unit-search",
  hotsDoodads: "/api/hots-doodad-search",
} as const;

export type SearchRoute = (typeof SEARCH_ROUTES)[keyof typeof SEARCH_ROUTES];

/** Where a gallery's search stands for the Ask in its search box. */
export type RankedStatus =
  | { readonly kind: "idle" }
  | { readonly kind: "searching" }
  | { readonly kind: "ranked" }
  | { readonly kind: "narrowed"; readonly why: string }
  | { readonly kind: "failed"; readonly why: string };

export type FetchedAnswer<Hit> = RankedAnswer<Hit> | { readonly error: string };

const UNREADABLE = "The search's answer couldn't be read";

/** A route's answer as the page can use it: a Ranked Search's answer, or why there isn't one. */
export function readAnswer<Hit>(
  response: { readonly ok: boolean; readonly status: number },
  body: unknown,
): FetchedAnswer<Hit> {
  const fields = (body ?? {}) as Record<string, unknown>;
  if (!response.ok)
    return {
      error:
        typeof fields.error === "string"
          ? fields.error
          : `HTTP ${response.status}`,
    };
  return Array.isArray(fields.hits) && typeof fields.ranked === "boolean"
    ? (body as RankedAnswer<Hit>)
    : { error: UNREADABLE };
}

/** The route's query for an Ask, the picked Kinds and any other filters', which are sorted so their order doesn't matter. */
export const searchQuery = (
  ask: string,
  kinds: readonly string[],
  filters: Filters = {},
): string =>
  [
    `q=${encodeURIComponent(ask)}`,
    ...Object.entries({ kind: kinds, ...filters })
      .filter(([, values]) => values.length)
      .map(([name, values]) => `${name}=${[...values].sort().join(",")}`),
  ].join("&");

/**
 * Asks a gallery's search; an aborted Ask rejects, however far it got (an abort while the body is
 * read would otherwise look like an unreadable answer), and anything else answers.
 */
export async function fetchRankedAnswer<Hit>(
  route: SearchRoute,
  query: string,
  signal: AbortSignal,
): Promise<FetchedAnswer<Hit>> {
  let answer: FetchedAnswer<Hit>;
  try {
    const response = await fetch(`${route}?${query}`, { signal });
    const body: unknown = await response.json().catch(() => undefined);
    answer = readAnswer<Hit>(response, body);
  } catch (error) {
    if (signal.aborted) throw error;
    return { error: (error as Error).message };
  }
  signal.throwIfAborted();
  return answer;
}

export type Merged<T, Hit> = {
  readonly items: T[];
  /** Jev's grade for each item the search graded. */
  readonly levels: ReadonlyMap<T, number>;
  /** The hit each item the search found was found by. */
  readonly hits: ReadonlyMap<T, Hit>;
  /** How many graded matches were below minLevel, so aren't listed. */
  readonly weakCount: number;
};

/**
 * The listed items for a search's hits: the exact matches first, in gallery order, then the other
 * hits in the search's order. A hit is shown through the items with its key (several, when the
 * gallery shows one picture for many doodads); a hit whose key has no item, or whose key an earlier
 * hit had, is passed over. A name match is never listed twice, nor a graded hit below `minLevel`.
 */
export function mergeRanked<T, Hit>({
  exact,
  nameMatches,
  hits,
  byKey,
  hitKey,
  minLevel,
}: {
  /** The name matches to list first: none when exact matches are turned off. */
  readonly exact: readonly T[];
  /** Every name match, listed or not. */
  readonly nameMatches: readonly T[];
  readonly hits: readonly (Hit & { readonly level?: number })[];
  readonly byKey: ReadonlyMap<string, readonly T[]>;
  readonly hitKey: (hit: Hit) => string | undefined;
  readonly minLevel: number;
}): Merged<T, Hit> {
  const placed = new Set<T>(nameMatches);
  const seen = new Set<string>();
  const items = [...exact];
  const levels = new Map<T, number>();
  const found = new Map<T, Hit>();
  let weakCount = 0;
  for (const hit of hits) {
    const key = hitKey(hit);
    if (key === undefined || seen.has(key)) continue;
    seen.add(key);
    const { level } = hit;
    for (const item of byKey.get(key) ?? []) {
      found.set(item, hit);
      if (level !== undefined) levels.set(item, level);
      if (placed.has(item)) continue;
      // An unranked answer has no grades, so there is nothing to cut on.
      if (level !== undefined && level < minLevel) {
        weakCount += 1;
        continue;
      }
      placed.add(item);
      items.push(item);
    }
  }
  return { items, levels, hits: found, weakCount };
}
