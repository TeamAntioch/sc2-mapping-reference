"use client";

import { useEffect, useRef } from "react";

import type { RankedStatus } from "@/app/components/use-ranked-items";
import { currentPage, track } from "@/lib/analytics";

/**
 * Sends a "Search" event for each search once it has answered (or, on pages without the plain-words
 * search, at once), and "Search: no results" too when nothing was listed. The search box only sets
 * the filter when submitted, so this is one event per search, not per keystroke. Each search is sent
 * once, however its results change afterwards (the certainty slider, say).
 */
export function useSearchAnalytics(
  filter: string,
  status: RankedStatus,
  resultCount: number,
  /** The kind chips picked, on the Sets and Effects pages. */
  kinds: readonly string[] = [],
) {
  const sent = useRef("");
  const ask = filter.trim();
  const kindList = [...kinds].sort().join(", ");
  useEffect(() => {
    if (!ask || status.kind === "searching") return;
    const key = `${ask}\n${kindList}`;
    if (sent.current === key) return;
    sent.current = key;
    const page = kindList ? `${currentPage()} (${kindList})` : currentPage();
    track("Search", ask, page);
    if (resultCount === 0) track("Search: no results", ask, page);
  }, [ask, kindList, status.kind, resultCount]);
}
