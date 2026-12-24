import { describe, expect, it } from "vitest";

import { hotsDoodadPicture, publishedHotsDoodadLooks } from "@/lib/hots-doodad-search/doodads";

import fronts from "./hots-doodad-fronts.json";
import { thumbnailSide } from "./hots-doodad-side";

const none = { noFront: [], sides: {} };
/** Four sides lit from behind, as the renders are. */
const sides = [30, 40, 90, 60].map((light, angle) => ({ angle, light, filled: 0.5 }));
const pick = (drawn = sides, list: Parameters<typeof thumbnailSide>[4] = none, natural = false) => {
  const { side, lift } = thumbnailSide("family", "family_01", natural, drawn, list);
  return [side.angle, lift];
};

describe("a HotS doodad's thumbnail side", () => {
  it("is the brighter of the two front sides, not the lit back", () => {
    expect(pick()).toEqual([1, false]);
  });

  it("is not a front side seen edge-on", () => {
    expect(pick(sides.map((side) => (side.angle === 1 ? { ...side, filled: 0.1 } : side)))).toEqual([0, false]);
    expect(pick(sides.map((side) => (side.angle < 2 ? { ...side, filled: 0.1 } : side)))).toEqual([2, false]);
  });

  it("is the brightest for a rock, a plant or a thing with no front", () => {
    expect(pick(sides, none, true)).toEqual([2, false]);
    expect(pick(sides, { noFront: ["family"], sides: {} })).toEqual([2, false]);
  });

  it("is the one named for the family, or for the model before it", () => {
    expect(pick(sides, { noFront: [], sides: { family: 3 } })).toEqual([3, false]);
    expect(pick(sides, { noFront: [], sides: { family: 3, family_01: 0 } })).toEqual([0, false]);
    expect(pick(sides, { noFront: ["family_01"], sides: { family: 3 } })).toEqual([2, false]);
  });

  it("is lifted only when it is a front in the dark", () => {
    const dark = sides.map((side) => ({ ...side, light: side.light / 10 }));
    expect(pick(dark)).toEqual([1, true]);
    expect(pick(dark, { noFront: ["family"], sides: {} })).toEqual([2, false]);
  });
});

it("hots-doodad-fronts.json names only families and models there are, once each", () => {
  const known = new Set(
    [...publishedHotsDoodadLooks()].flatMap(([id, { models }]) => [
      id,
      ...models.map(({ file }) => hotsDoodadPicture(id, file).replace(/^.*\//, "")),
    ]),
  );
  const named = [...fronts.noFront, ...Object.keys(fronts.sides)];
  expect(named.filter((key) => !known.has(key))).toEqual([]);
  expect(new Set(named).size).toBe(named.length);
  expect(Object.values(fronts.sides).filter((side) => ![0, 1, 2, 3].includes(side))).toEqual([]);
});
