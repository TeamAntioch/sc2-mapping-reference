// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SearchedGallery } from "@/app/components/searched-gallery";
import { SEARCH_ROUTES } from "@/lib/ranked-search/client";
import { useRankedSearch } from "@/lib/ranked-search/use-ranked-search";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/sets",
  useSearchParams: () => new URLSearchParams("filter=a%20bar"),
}));
vi.mock("@/lib/analytics", () => ({
  track: vi.fn(),
  trackSetting: vi.fn(),
  searchPage: () => "sets",
  currentPage: () => "sets",
}));
vi.mock("@/lib/ranked-search/use-ranked-search", () => ({
  useRankedSearch: vi.fn(),
}));

type Set = { readonly id: string; readonly name: string; readonly kind: "room" };
const bar: Set = { id: "bar", name: "Dark Bar", kind: "room" };

const hookResult = (
  overrides: Partial<ReturnType<typeof useRankedSearch>>,
): ReturnType<typeof useRankedSearch> => ({
  items: [],
  status: { kind: "ranked" },
  levels: new Map(),
  hits: new Map(),
  weakCount: 0,
  showWeak: false,
  showWeaker: vi.fn(),
  certaintyLabel: "Likely",
  ...overrides,
});

const gallery = () =>
  render(
    <SearchedGallery
      search={{
        route: SEARCH_ROUTES.sets,
        itemKey: (set: Set) => set.id,
        hitKey: (hit: { id: string }) => hit.id,
        kindOf: (set: Set) => set.kind,
      }}
      items={[bar]}
      noun={{ plural: "sets", singular: "set" }}
      judgedBy="look"
      hint="Describe a place"
      kinds={{ counts: [{ kind: "room", count: 1 }], words: { room: "A room" } }}
      tileKey={(set) => set.id}
      renderTile={(set, { level }) => (
        <div data-testid="tile">
          {set.name}
          {level !== undefined ? ` J${level}` : ""}
        </div>
      )}
    />,
  );

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SearchedGallery", () => {
  it("doesn't say best fits first over an empty grid, and offers the weaker matches", () => {
    const showWeaker = vi.fn();
    vi.mocked(useRankedSearch).mockReturnValue(
      hookResult({ weakCount: 2, showWeaker }),
    );

    gallery();

    expect(screen.queryByText(/Best fits first/)).toBeNull();
    expect(screen.queryByTestId("tile")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /show them anyway/i }));
    expect(showWeaker).toHaveBeenCalledOnce();
  });

  it("says how the listed results were ordered, with their grades when they're switched on", () => {
    localStorage.setItem("sc2-mapping-reference:show-jev-grades", "true");
    vi.mocked(useRankedSearch).mockReturnValue(
      hookResult({ items: [bar], levels: new Map([[bar, 3]]) }),
    );

    gallery();

    expect(screen.getByText(/Best fits first, ranked by Jev\./)).toBeTruthy();
    expect(screen.getByTestId("tile").textContent).toBe("Dark Bar J3");
  });

  it("names the Kind chips and the help in the gallery's words", () => {
    vi.mocked(useRankedSearch).mockReturnValue(hookResult({ items: [bar] }));

    gallery();

    expect(screen.getByRole("group", { name: "Kinds of set" })).toBeTruthy();
    expect(
      screen.getByText(/Semantic matches are sets whose look fits what you meant/),
    ).toBeTruthy();
  });
});
