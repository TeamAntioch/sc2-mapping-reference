"use client";

import { useState } from "react";

import { searchPage, track } from "@/lib/analytics";
import { CERTAINTY_STEPS, useSearchCertainty } from "@/lib/use-search-modes";

/**
 * The lowest Jev grade to list for a search, and the "Show them anyway" that lowers it for that
 * search alone. The saved certainty isn't changed, and another search, set of kinds or certainty
 * goes back to the cutoff.
 */
export const useWeakMatches = (
  filter: string,
  /** The kind chips picked, on the Sets and Effects pages. */
  kinds: readonly string[] = [],
) => {
  const { certainty, minLevel } = useSearchCertainty();
  const search = JSON.stringify([filter.trim(), [...kinds].sort(), certainty]);
  const [shownFor, setShownFor] = useState<string>();
  const showWeak = shownFor === search;
  if (shownFor !== undefined && !showWeak) setShownFor(undefined);
  return {
    minLevel: showWeak ? 0 : minLevel,
    showWeak,
    show: () => {
      setShownFor(search);
      track("Search: show weaker matches", filter.trim(), searchPage(kinds));
    },
    certaintyLabel: CERTAINTY_STEPS[certainty].label,
  };
};
