import { useMemo } from "react";

/**
 * The items whose name or description contains any of the filter's comma-separated terms; all of
 * them for none.
 */
export const matchNames = <
  T extends { readonly name: string; readonly description?: string },
>(
  items: readonly T[],
  filter: string,
): T[] => {
  const terms = filter
    .split(",")
    .map((term) => term.trim().toLowerCase())
    .filter((term) => term !== "");
  if (terms.length === 0) {
    return [...items];
  }
  return items.filter((item) => {
    const text = `${item.name}\n${item.description ?? ""}`.toLowerCase();
    return terms.some((term) => text.includes(term));
  });
};

/** matchNames, kept while the items and filter stay the same, so what reads it isn't redone. */
export const useFilteredItems = <
  T extends { readonly name: string; readonly description?: string },
>(
  items: readonly T[],
  filter: string,
): T[] => useMemo(() => matchNames(items, filter), [items, filter]);
