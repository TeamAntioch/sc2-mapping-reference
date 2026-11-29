/**
 * The items whose name or description contains any of the filter's comma-separated terms; all of
 * them for none.
 */
export const useFilteredItems = <
  T extends { readonly name: string; readonly description?: string },
>(
  items: T[],
  filter: string,
): T[] => {
  const terms = filter
    .split(",")
    .map((term) => term.trim().toLowerCase())
    .filter((term) => term !== "");
  if (terms.length === 0) {
    return items;
  }
  return items.filter((item) => {
    const text = `${item.name}\n${item.description ?? ""}`.toLowerCase();
    return terms.some((term) => text.includes(term));
  });
};
