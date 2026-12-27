// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { track } from "@/lib/analytics";
import { SEARCH_ROUTES } from "@/lib/ranked-search/client";
import {
  type RankedSearchClient,
  useRankedSearch,
} from "@/lib/ranked-search/use-ranked-search";

vi.mock("@/lib/analytics", () => ({
  track: vi.fn(),
  searchPage: (kinds: readonly string[]) =>
    kinds.length ? `sets (${[...kinds].sort().join(", ")})` : "sets",
}));

type Set = { readonly id: string; readonly name: string; readonly kind: "room" | "exterior" };
type Hit = { readonly id: string };

const bar: Set = { id: "bar", name: "Dark Bar", kind: "room" };
const dock: Set = { id: "dock", name: "Dock", kind: "exterior" };
const lab: Set = { id: "lab", name: "Lab", kind: "room" };
const SETS = [bar, dock, lab];

const SEARCH: RankedSearchClient<Set, Hit, Set["kind"]> = {
  route: SEARCH_ROUTES.sets,
  itemKey: (set) => set.id,
  hitKey: (hit) => hit.id,
  kindOf: (set) => set.kind,
};
const MODES = { exact: true, semantic: true };

/** A fetch whose answers the test gives, one per call, in any order. */
function fakeFetch() {
  const calls: { url: string; answer: (body: unknown, status?: number) => void }[] = [];
  const fetch = vi.fn(
    (url: string, { signal }: { signal: AbortSignal }) =>
      new Promise<Response>((resolve, reject) => {
        signal.addEventListener("abort", () =>
          reject(new DOMException("aborted", "AbortError")),
        );
        calls.push({
          url,
          answer: (body, status = 200) =>
            resolve(new Response(JSON.stringify(body), { status })),
        });
      }),
  );
  vi.stubGlobal("fetch", fetch);
  return calls;
}

const answer = (hits: readonly (Hit & { level?: number })[], ranked = true) => ({
  hits,
  ranked,
  ms: { narrow: 1 },
});

const render = (filter: string, kinds: readonly Set["kind"][] = []) =>
  renderHook(
    ({ filter, kinds }) =>
      useRankedSearch({ search: SEARCH, items: SETS, filter, kinds, modes: MODES }),
    { initialProps: { filter, kinds } },
  );

beforeEach(() => {
  localStorage.clear();
  vi.mocked(track).mockClear();
});
afterEach(() => vi.unstubAllGlobals());

describe("useRankedSearch", () => {
  it("lists the name matches while it searches, then the search's order after them", async () => {
    const calls = fakeFetch();
    const { result } = render("bar");

    expect(result.current.status).toEqual({ kind: "searching" });
    expect(result.current.items).toEqual([bar]);
    expect(calls[0]?.url).toBe("/api/set-search?q=bar");

    await act(async () =>
      calls[0]?.answer(answer([{ id: "lab", level: 3 }, { id: "bar", level: 2 }])),
    );

    expect(result.current.status).toEqual({ kind: "ranked" });
    expect(result.current.items).toEqual([bar, lab]);
    expect(result.current.levels.get(bar)).toBe(2);
  });

  it("keeps to the picked Kinds, and asks the search for them", async () => {
    const calls = fakeFetch();
    const { result } = render("o", ["exterior"]);

    expect(result.current.items).toEqual([dock]);
    expect(calls[0]?.url).toBe("/api/set-search?q=o&kind=exterior");
  });

  it("keeps to what fits every filter picked, and says which hit found an item", async () => {
    const calls = fakeFetch();
    const search = { ...SEARCH, filtersOf: (set: Set) => ({ letter: set.id[0]! }) };
    const kinds = ["room"] as const;
    const filters = { letter: ["b", "d"] };
    const { result } = renderHook(() =>
      useRankedSearch({ search, items: SETS, filter: "zzz", kinds, filters, modes: MODES }),
    );

    expect(calls[0]?.url).toBe("/api/set-search?q=zzz&kind=room&letter=b,d");
    const hits = [{ id: "bar", level: 3 }, { id: "dock", level: 3 }, { id: "lab", level: 3 }];
    await act(async () => calls[0]?.answer(answer(hits)));

    expect(result.current.items).toEqual([bar]);
    expect(result.current.hits.get(bar)).toEqual(hits[0]);
  });

  it("never lets an earlier, slower answer replace a newer one", async () => {
    const calls = fakeFetch();
    const { result, rerender } = render("bar");
    rerender({ filter: "lab", kinds: [] });

    await act(async () => calls[1]?.answer(answer([{ id: "dock", level: 3 }])));
    // The first call was aborted when the Ask changed; it can't answer now.
    await act(async () => calls[0]?.answer(answer([{ id: "bar", level: 3 }])));

    expect(result.current.items).toEqual([lab, dock]);
  });

  it("says why it failed, and lists the name matches", async () => {
    const calls = fakeFetch();
    const { result } = render("bar");

    await act(async () =>
      calls[0]?.answer({ error: "Too many searches: try again in 5 s" }, 429),
    );

    expect(result.current.status).toEqual({
      kind: "failed",
      why: "Too many searches: try again in 5 s",
    });
    expect(result.current.items).toEqual([bar]);
  });

  it("hides the matches below the cutoff until asked, for that search alone", async () => {
    const calls = fakeFetch();
    const { result, rerender } = render("xyz");
    await act(async () => calls[0]?.answer(answer([{ id: "lab", level: 0 }])));

    expect(result.current.items).toEqual([]);
    expect(result.current.weakCount).toBe(1);

    act(() => result.current.showWeaker());
    expect(result.current.showWeak).toBe(true);
    expect(result.current.items).toEqual([lab]);
    expect(track).toHaveBeenCalledWith("Search: show weaker matches", "xyz", "sets");

    rerender({ filter: "xyz", kinds: ["room"] });
    expect(result.current.showWeak).toBe(false);
  });

  it("sends one Search event once the search has answered", async () => {
    const calls = fakeFetch();
    const { result, rerender } = render("xyz");
    expect(track).not.toHaveBeenCalled();

    await act(async () => calls[0]?.answer(answer([])));
    rerender({ filter: " xyz ", kinds: [] });
    act(() => result.current.showWeaker());

    expect(vi.mocked(track).mock.calls.filter(([event]) => event !== "Search: show weaker matches")).toEqual([
      ["Search", "xyz", "sets"],
      ["Search: no results", "xyz", "sets"],
    ]);
  });

  it("only matches names without a search", async () => {
    const calls = fakeFetch();
    const { result } = renderHook(() =>
      useRankedSearch({
        search: undefined,
        items: SETS,
        filter: "dock",
        modes: { exact: false, semantic: true },
      }),
    );

    await waitFor(() => expect(track).toHaveBeenCalledWith("Search", "dock", "sets"));
    expect(result.current.status).toEqual({ kind: "idle" });
    expect(result.current.items).toEqual([dock]);
    expect(calls).toHaveLength(0);
  });
});
