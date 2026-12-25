import type { UnitFacts } from "@team-antioch/sc2-asset-catalog/catalog/extract-units.js";
import type { UnitLook } from "@team-antioch/sc2-asset-catalog/catalog/unit-looks.js";
import { describe, expect, it } from "vitest";

import { formLabel, gatherUnits } from "@/lib/unit-search/units";

const look = {} as UnitLook;
const facts = (unit: string, more: Partial<UnitFacts> = {}): UnitFacts => ({
  unit,
  name: "Siege Tank",
  kind: "army",
  race: "terran",
  moves: "ground",
  immobile: false,
  attacks: [],
  traits: [],
  abilities: [],
  home: "mods/liberty.sc2mod",
  ...more,
});

describe("formLabel", () => {
  it("is what tells a Form from the Unit's others", () => {
    expect(formLabel("SiegeTankSieged", ["SiegeTank", "SiegeTankSieged"])).toBe("Sieged");
    expect(formLabel("SiegeTank", ["SiegeTank", "SiegeTankSieged"])).toBe("Normal");
    expect(formLabel("VikingFighter", ["VikingFighter", "VikingAssault"])).toBe("Fighter");
    expect(formLabel("Marine", ["Marine"])).toBe("Normal");
  });
});

describe("gatherUnits", () => {
  it("puts a Unit's Skins and Forms under it, its own default look first", () => {
    const keys = ["SiegeTankSieged.SiegeTankJunker", "SiegeTankSieged", "SiegeTank.SiegeTankJunker", "SiegeTank"];
    const units = gatherUnits(
      new Map(keys.map((key) => [key, look])),
      Object.fromEntries(
        keys.map((key) => [key, facts("SiegeTank", key.includes(".") ? { skinName: "Junker" } : {})]),
      ),
    );

    expect(units).toHaveLength(1);
    expect(units[0]).toMatchObject({ id: "SiegeTank", name: "Siege Tank", kind: "army" });
    expect(units[0]!.looks.map(({ key, formLabel, skinLabel }) => [key, formLabel, skinLabel])).toEqual([
      ["SiegeTank", "Normal", "Default"],
      ["SiegeTank.SiegeTankJunker", "Normal", "Junker"],
      ["SiegeTankSieged", "Sieged", "Default"],
      ["SiegeTankSieged.SiegeTankJunker", "Sieged", "Junker"],
    ]);
  });

  it("shows a look drawn the same as another with that one's media", () => {
    const [unit] = gatherUnits(
      new Map([["Hellion", look], ["HoverHellion", look]]),
      { Hellion: facts("Hellion"), HoverHellion: facts("Hellion") },
      new Map([["HoverHellion", "Hellion"]]),
    );
    expect(unit!.looks.map(({ key, media }) => [key, media])).toEqual([
      ["Hellion", "Hellion"],
      ["HoverHellion", "Hellion"],
    ]);
  });

  it("is refused for a look the build read no facts for", () => {
    expect(() => gatherUnits(new Map([["Marine", look]]), {})).toThrow(/Marine/);
  });
});
