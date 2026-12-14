"use client";

import { useEffect, useRef } from "react";

import { searchPage, track } from "@/lib/analytics";

/**
 * Sends a "Search" event for each search once it has settled (answered, or at once on a page with
 * no Ranked Search), and "Search: no results" too when nothing was listed. The search box only sets
 * the filter when submitted, so this is one event per search, not per keystroke. Each search is sent
 * once, however its results change afterwards (the certainty slider, say).
 */
export function useSearchEvents({
  ask,
  kinds = [],
  settled,
  resultCount,
}: {
  /** The search box's text, trimmed. */
  readonly ask: string;
  /** The Kinds picked, on the Sets and Effects pages. */
  readonly kinds?: readonly string[];
  readonly settled: boolean;
  readonly resultCount: number;
}) {
  const sent = useRef("");
  const kindList = [...kinds].sort().join(", ");
  useEffect(() => {
    if (!ask || !settled) return;
    const key = `${ask}\n${kindList}`;
    if (sent.current === key) return;
    sent.current = key;
    const page = searchPage(kindList ? kindList.split(", ") : []);
    track("Search", ask, page);
    if (resultCount === 0) track("Search: no results", ask, page);
  }, [ask, kindList, settled, resultCount]);
}
