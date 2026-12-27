import type { FinderCard, Tag } from "@team-antioch/sc2-finder-kit/card.js";
import type { Narrowing } from "@team-antioch/sc2-finder-kit/finder.js";
import {
  type Ranker,
  RankerError,
  type Ranking,
} from "@team-antioch/sc2-finder-kit/ranker.js";
import type { Translation } from "@team-antioch/sc2-finder-kit/translator.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  kindsParam,
  MAX_ASK_LENGTH,
  type Opened,
  rankedSearch,
} from "@/lib/ranked-search/ranked-search";
import type { DailyBudget } from "@/lib/search-limits";

type Card = FinderCard & { readonly kind: "room" | "exterior" };
type Sources = { readonly pictures: Record<string, string> };

const card = (id: string, kind: Card["kind"] = "room"): Card => ({
  id,
  name: `Name ${id}`,
  text: `Text ${id}`,
  kind,
});

/** A finder that narrows every Ask to `ids`, in that order, and remembers what it was asked. */
const fakeFinder = (
  ids: readonly string[],
  translation?: Translation,
) => {
  const asked: { ask: string; tags: readonly Tag[] | undefined }[] = [];
  return {
    asked,
    finder: {
      sources: { pictures: { a: "a.jpg", b: "b.jpg" } } satisfies Sources,
      embeddedOnOpen: 0,
      async narrow(
        ask: string,
        options?: { readonly tags?: readonly Tag[] },
      ): Promise<Narrowing<Card>> {
        asked.push({ ask, tags: options?.tags });
        return {
          candidates: ids.map((id, i) => ({ id, card: card(id), score: -i })),
          cut: 0,
          ...(translation ? { translation } : {}),
          timings: { keyword: 1, embed: 1, nearest: 1, merge: 1, total: 4 },
        };
      },
    },
  };
};

const ranking = (levels: Record<string, number>, cost = 0.002): Ranking => ({
  ranker: "jev",
  model: "fake",
  grades: new Map(Object.entries(levels).map(([id, level]) => [id, { level }])),
  timings: { request: 1, total: 1 },
  usage: { input: 1, output: 1 },
  cost,
});

const fakeRanker = (
  answer: () => Promise<Ranking>,
): Ranker<Card> & { requests: unknown[] } => {
  const requests: unknown[] = [];
  return {
    name: "jev",
    requests,
    rank: (request) => {
      requests.push(request);
      return answer();
    },
  };
};

const fakeBudget = (
  allowed: Awaited<ReturnType<DailyBudget["check"]>> = { allowed: true },
) => {
  const recorded: number[] = [];
  const budget: DailyBudget = {
    limit: 1,
    check: async () => allowed,
    record: async (cost) => {
      recorded.push(cost);
    },
  };
  return { budget, recorded };
};

const search = (opened: () => Promise<Opened<Card, Sources>>) =>
  rankedSearch({
    label: "test-search",
    kinds: ["room", "exterior"] as const,
    open: opened,
    toHit: ({ id, card }, { pictures }) => ({
      id,
      name: card.name,
      ...(pictures[id] ? { image: pictures[id] } : {}),
    }),
  });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("rankedSearch", () => {
  it("orders the hits by Jev's grades and records what grading cost", async () => {
    const { finder } = fakeFinder(["a", "b", "c"]);
    const ranker = fakeRanker(async () => ranking({ a: 1, b: 3, c: 2 }, 0.01));
    const { budget, recorded } = fakeBudget();

    const answer = await search(async () => ({ finder, ranker })).search(
      "a crate",
      [],
      budget,
    );

    expect(answer.ranked).toBe(true);
    expect(answer.hits).toEqual([
      { id: "b", name: "Name b", image: "b.jpg", level: 3 },
      { id: "c", name: "Name c", level: 2 },
      { id: "a", name: "Name a", image: "a.jpg", level: 1 },
    ]);
    expect(recorded).toEqual([0.01]);
  });

  it("keeps the Narrowing's order, saying why, without a TypeSafe key", async () => {
    const { finder } = fakeFinder(["a", "b"]);
    const { budget, recorded } = fakeBudget();

    const answer = await search(async () => ({
      finder,
      ranker: undefined,
    })).search("a crate", [], budget);

    expect(answer).toMatchObject({
      ranked: false,
      unranked: "no TypeSafe key is set, so results are in the narrowing's order",
      hits: [{ id: "a" }, { id: "b" }],
    });
    expect(answer.hits[0]).not.toHaveProperty("level");
    expect(recorded).toEqual([]);
  });

  it("doesn't call Jev when the Daily Budget refuses, and gives its reason", async () => {
    const { finder } = fakeFinder(["a"]);
    const ranker = fakeRanker(async () => ranking({ a: 3 }));
    const { budget } = fakeBudget({ allowed: false, reason: "today's budget is spent" });

    const answer = await search(async () => ({ finder, ranker })).search(
      "a crate",
      [],
      budget,
    );

    expect(answer).toMatchObject({ ranked: false, unranked: "today's budget is spent" });
    expect(ranker.requests).toHaveLength(0);
  });

  it("records an answered grading it couldn't read, and falls back", async () => {
    const { finder } = fakeFinder(["a", "b"]);
    const ranker = fakeRanker(async () => {
      throw new RankerError("jev", "unreadable", { cost: 0.004 });
    });
    const { budget, recorded } = fakeBudget();

    const answer = await search(async () => ({ finder, ranker })).search(
      "a crate",
      [],
      budget,
    );

    expect(answer).toMatchObject({
      ranked: false,
      unranked: "Jev couldn't rank this ask, so results are in the narrowing's order",
      hits: [{ id: "a" }, { id: "b" }],
    });
    expect(answer.ms.rank).toBeTypeOf("number");
    expect(recorded).toEqual([0.004]);
  });

  it("falls back without recording anything when Jev fails unpaid", async () => {
    const { finder } = fakeFinder(["a"]);
    const ranker = fakeRanker(async () => {
      throw new Error("timed out");
    });
    const { budget, recorded } = fakeBudget();

    const answer = await search(async () => ({ finder, ranker })).search(
      "a crate",
      [],
      budget,
    );

    expect(answer.ranked).toBe(false);
    expect(recorded).toEqual([]);
  });

  it("records a language check, and has Jev grade the English", async () => {
    const { finder } = fakeFinder(["a"], {
      original: "una caja",
      english: "a crate",
      translated: true,
      ms: 5,
      detection: { english: false, pEnglish: 0.1, cost: 0.0001 },
    });
    const ranker = fakeRanker(async () => ranking({ a: 2 }, 0.01));
    const { budget, recorded } = fakeBudget();

    const answer = await search(async () => ({ finder, ranker })).search(
      "una caja",
      [],
      budget,
    );

    expect(answer.translated).toBe("a crate");
    expect(ranker.requests[0]).toMatchObject({ ask: "a crate" });
    expect(recorded).toEqual([0.0001, 0.01]);
  });

  it("records a language check even when the Ask isn't graded", async () => {
    const { finder } = fakeFinder([], {
      original: "una caja",
      english: "una caja",
      translated: false,
      ms: 5,
      detection: { english: true, pEnglish: 0.9, cost: 0.0001 },
    });
    const { budget, recorded } = fakeBudget();

    const answer = await search(async () => ({
      finder,
      ranker: undefined,
    })).search("una caja", [], budget);

    expect(answer).toEqual({ hits: [], ranked: false, ms: { narrow: 4 } });
    expect(recorded).toEqual([0.0001]);
  });

  it("pins the picked Kinds as one tag, for the Narrowing and for Jev", async () => {
    const { finder, asked } = fakeFinder(["a"]);
    const ranker = fakeRanker(async () => ranking({ a: 2 }));
    const { budget } = fakeBudget();

    await search(async () => ({ finder, ranker })).search(
      "a crate",
      ["room", "exterior"],
      budget,
    );

    const tags = [{ facet: "kind", value: "room, exterior", pinned: true }];
    expect(asked[0]?.tags).toEqual(tags);
    expect(ranker.requests[0]).toMatchObject({ tags });
  });

  it("pins each other filter picked as its own tag, and answers with each item's best card", async () => {
    const { finder, asked } = fakeFinder(["a1", "b1", "a2"]);
    const ranker = fakeRanker(async () => ranking({ a1: 1, b1: 2, a2: 3 }));
    const { budget } = fakeBudget();
    const byItem = rankedSearch({
      label: "test-search",
      kinds: ["room", "exterior"] as const,
      filters: { race: ["zerg", "terran"] },
      collapse: (found) =>
        found.filter(
          ({ card }, i) => found.findIndex((each) => each.card.id[0] === card.id[0]) === i,
        ),
      open: async () => ({ finder, ranker }),
      toHit: ({ id }) => ({ id }),
    });

    const answer = await byItem.search("a crate", ["room"], budget, { race: ["zerg"] });

    expect(asked[0]?.tags).toEqual([
      { facet: "kind", value: "room", pinned: true },
      { facet: "race", value: "zerg", pinned: true },
    ]);
    expect(answer.hits).toEqual([
      { id: "a2", level: 3 },
      { id: "b1", level: 2 },
    ]);
  });

  it("trims the Ask and cuts it to the longest taken", async () => {
    const { finder, asked } = fakeFinder([]);
    const { budget } = fakeBudget();

    await search(async () => ({ finder, ranker: undefined })).search(
      `  ${"x".repeat(MAX_ASK_LENGTH + 50)}  `,
      [],
      budget,
    );

    expect(asked[0]?.ask).toBe("x".repeat(MAX_ASK_LENGTH));
  });

  it("opens once, and tries again on the next Ask after a failed open", async () => {
    const { finder } = fakeFinder(["a"]);
    const open = vi
      .fn<() => Promise<Opened<Card, Sources>>>()
      .mockRejectedValueOnce(new Error("no model"))
      .mockResolvedValue({ finder, ranker: undefined });
    const { budget } = fakeBudget();
    const subject = search(open);

    await expect(subject.search("a", [], budget)).rejects.toThrow("no model");
    await subject.search("a", [], budget);
    await subject.warm();
    await subject.search("b", [], budget);

    expect(open).toHaveBeenCalledTimes(2);
  });
});

describe("kindsParam", () => {
  it("keeps the Kinds the search has, whatever their case or spacing", () => {
    expect(
      kindsParam(["room", "exterior"], " Room,beam, exterior ,,"),
    ).toEqual(["room", "exterior"]);
    expect(kindsParam(["room"], null)).toEqual([]);
  });
});
