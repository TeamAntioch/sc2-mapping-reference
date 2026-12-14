import { describe, expect, it } from "vitest";

import { mergeRanked, readAnswer, searchQuery } from "@/lib/ranked-search/client";

type Item = { readonly id: string; readonly picture: string };
type Hit = { readonly image?: string; readonly level?: number };

const item = (id: string, picture = `${id}.jpg`): Item => ({ id, picture });
const byPicture = (items: readonly Item[]) => {
  const map = new Map<string, Item[]>();
  for (const each of items)
    map.set(each.picture, [...(map.get(each.picture) ?? []), each]);
  return map;
};
const hitKey = (hit: Hit) => hit.image;

describe("mergeRanked", () => {
  const a = item("a");
  const b = item("b");
  const c = item("c");
  // Two doodads the gallery shows through one picture.
  const d1 = item("d1", "d.jpg");
  const d2 = item("d2", "d.jpg");
  const all = [a, b, c, d1, d2];

  it("lists the exact matches first, then the hits in the search's order", () => {
    const merged = mergeRanked({
      exact: [b],
      nameMatches: [b],
      hits: [{ image: "c.jpg" }, { image: "b.jpg" }, { image: "a.jpg" }],
      byKey: byPicture(all),
      hitKey,
      minLevel: 2,
    });

    expect(merged.items).toEqual([b, c, a]);
    expect(merged.weakCount).toBe(0);
  });

  it("never lists a name match among the hits, even with exact matches turned off", () => {
    const merged = mergeRanked({
      exact: [],
      nameMatches: [b],
      hits: [{ image: "b.jpg", level: 3 }, { image: "a.jpg", level: 3 }],
      byKey: byPicture(all),
      hitKey,
      minLevel: 2,
    });

    expect(merged.items).toEqual([a]);
    expect(merged.levels.get(b)).toBe(3);
  });

  it("shows a hit through every item with its key", () => {
    const merged = mergeRanked({
      exact: [],
      nameMatches: [],
      hits: [{ image: "d.jpg", level: 2 }],
      byKey: byPicture(all),
      hitKey,
      minLevel: 2,
    });

    expect(merged.items).toEqual([d1, d2]);
    expect(merged.levels.get(d2)).toBe(2);
  });

  it("keeps the first grade when a later hit has the same key", () => {
    const merged = mergeRanked({
      exact: [],
      nameMatches: [],
      hits: [
        { image: "d.jpg", level: 3 },
        { image: "d.jpg", level: 0 },
      ],
      byKey: byPicture(all),
      hitKey,
      minLevel: 2,
    });

    expect(merged.items).toEqual([d1, d2]);
    expect(merged.levels.get(d1)).toBe(3);
    expect(merged.weakCount).toBe(0);
  });

  it("cuts the graded hits below the cutoff, counting each item cut", () => {
    const merged = mergeRanked({
      exact: [],
      nameMatches: [],
      hits: [
        { image: "a.jpg", level: 3 },
        { image: "d.jpg", level: 1 },
        { image: "b.jpg", level: 1 },
      ],
      byKey: byPicture(all),
      hitKey,
      minLevel: 2,
    });

    expect(merged.items).toEqual([a]);
    expect(merged.weakCount).toBe(3);
    expect(merged.levels.get(b)).toBe(1);
  });

  it("cuts nothing from an answer Jev didn't grade", () => {
    const merged = mergeRanked({
      exact: [],
      nameMatches: [],
      hits: [{ image: "a.jpg" }, { image: "b.jpg" }],
      byKey: byPicture(all),
      hitKey,
      minLevel: 3,
    });

    expect(merged.items).toEqual([a, b]);
    expect(merged.levels.size).toBe(0);
  });

  it("passes over hits the gallery can't show", () => {
    const merged = mergeRanked({
      exact: [],
      nameMatches: [],
      hits: [{}, { image: "missing.jpg" }, { image: "c.jpg" }],
      byKey: byPicture(all),
      hitKey,
      minLevel: 0,
    });

    expect(merged.items).toEqual([c]);
  });
});

describe("readAnswer", () => {
  const ok = { ok: true, status: 200 };

  it("takes a Ranked Search's answer", () => {
    const answer = { hits: [{ id: "a" }], ranked: true, ms: { narrow: 1 } };
    expect(readAnswer(ok, answer)).toBe(answer);
  });

  it("gives the route's error, or the HTTP status", () => {
    expect(
      readAnswer({ ok: false, status: 429 }, { error: "Too many searches" }),
    ).toEqual({ error: "Too many searches" });
    expect(readAnswer({ ok: false, status: 502 }, undefined)).toEqual({
      error: "HTTP 502",
    });
  });

  it("refuses an answer it can't read", () => {
    for (const body of [undefined, "<html>", { hits: "a" }, { hits: [] }])
      expect(readAnswer(ok, body)).toEqual({
        error: "The search's answer couldn't be read",
      });
  });
});

describe("searchQuery", () => {
  it("encodes the Ask and sorts the Kinds", () => {
    expect(searchQuery("a crate & barrel", [])).toBe("q=a%20crate%20%26%20barrel");
    expect(searchQuery("bar", ["room", "exterior"])).toBe(
      "q=bar&kind=exterior,room",
    );
  });
});
