import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  RankedAnswer,
  RankedSearch,
} from "@/lib/ranked-search/ranked-search";
import { searchRoute } from "@/lib/ranked-search/route";
import type { DailyBudget, Limits, RateCheck } from "@/lib/search-limits";

type Hit = { readonly id: string };

const ANSWER: RankedAnswer<Hit> = {
  hits: [{ id: "a" }],
  ranked: false,
  unranked: "no TypeSafe key is set, so results are in the narrowing's order",
  ms: { narrow: 4 },
};

const budget: DailyBudget = {
  limit: 1,
  check: async () => ({ allowed: true }),
  record: async () => {},
};

const fakeLimits = (rate: RateCheck = { ok: true }) => {
  const ips: string[] = [];
  const limits: Limits = {
    rate: async (ip) => {
      ips.push(ip);
      return rate;
    },
    budget,
  };
  return { limits, ips };
};

const fakeSearch = (
  overrides: Partial<RankedSearch<Hit, "room" | "exterior">> = {},
) => ({
  label: "test-search",
  kinds: ["room", "exterior"] as const,
  warm: vi.fn(async () => {}),
  search: vi.fn(async () => ANSWER),
  ...overrides,
});

const get = (query: string, headers: Record<string, string> = {}) =>
  new NextRequest(`https://example.test/api/test-search${query}`, { headers });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("searchRoute", () => {
  it("answers an Ask, uncached, with the picked Kinds it knows", async () => {
    const search = fakeSearch();
    const { limits } = fakeLimits();

    const response = await searchRoute(search, { limits })(
      get("?q=%20a%20crate%20&kind=room,beam"),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual(ANSWER);
    expect(search.search).toHaveBeenCalledWith("a crate", ["room"], budget);
  });

  it("passes on what is picked of the search's other filters, less what they don't have", async () => {
    const search = { ...fakeSearch(), filters: { race: ["zerg", "terran"] } };
    const { limits } = fakeLimits();

    await searchRoute(search, { limits })(get("?q=a%20crate&race=zerg,orc"));

    expect(search.search).toHaveBeenCalledWith("a crate", [], budget, { race: ["zerg"] });
  });

  it("refuses a missing or blank Ask", async () => {
    const search = fakeSearch();
    const route = searchRoute(search, { limits: fakeLimits().limits });

    for (const query of ["", "?q=", "?q=%20%20"]) {
      const response = await route(get(query));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        error: "Ask for something with ?q=",
      });
    }
    expect(search.search).not.toHaveBeenCalled();
  });

  it("rate-limits by the address the proxy added, saying when to try again", async () => {
    const search = fakeSearch();
    const { limits, ips } = fakeLimits({ ok: false, retryAfter: 12 });

    // The first hop is whatever the caller claimed; the last is the one the proxy saw.
    const response = await searchRoute(search, { limits })(
      get("?q=crate", { "x-forwarded-for": "10.9.9.9, 203.0.113.9" }),
    );

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("12");
    expect(await response.json()).toEqual({
      error: "Too many searches: try again in 12 s",
    });
    expect(ips).toEqual(["203.0.113.9"]);
    expect(search.search).not.toHaveBeenCalled();
  });

  it("prefers the proxy's real address", async () => {
    const { limits, ips } = fakeLimits();

    await searchRoute(fakeSearch(), { limits })(
      get("?q=crate", {
        "x-real-ip": "198.51.100.7",
        "x-forwarded-for": "203.0.113.9",
      }),
    );

    expect(ips).toEqual(["198.51.100.7"]);
  });

  it("says the search couldn't run when it throws", async () => {
    const search = fakeSearch({
      search: vi.fn(async () => {
        throw new Error("no model");
      }),
    });

    const response = await searchRoute(search, {
      limits: fakeLimits().limits,
    })(get("?q=crate"));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: "The search couldn't run",
    });
  });

  it("warms without asking anything or counting against the rate limit", async () => {
    const search = fakeSearch();
    const { limits, ips } = fakeLimits();

    const response = await searchRoute(search, { limits })(get("?warm"));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ warm: true });
    expect(search.warm).toHaveBeenCalledOnce();
    expect(search.search).not.toHaveBeenCalled();
    expect(ips).toEqual([]);
  });

  it("says a failed warm-up failed", async () => {
    const search = fakeSearch({
      warm: vi.fn(async () => {
        throw new Error("no model");
      }),
    });

    const response = await searchRoute(search, {
      limits: fakeLimits().limits,
    })(get("?warm"));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ warm: false });
  });
});
