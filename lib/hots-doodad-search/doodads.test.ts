import {
  DOODAD_DESCRIPTION_FIELDS,
  DOODAD_KINDS,
  DOODAD_ROLES,
  DOODAD_SIZES,
  parseDoodadDescriptions,
} from "@team-antioch/sc2-asset-catalog/catalog/doodad-catalog.js";
import { describe, expect, it } from "vitest";

import {
  hotsDoodadLooks,
  hotsDoodadPicture,
  hotsDoodadSources,
  publishedHotsDoodads,
} from "@/lib/hots-doodad-search/doodads";

const entries = Object.entries(hotsDoodadLooks);

describe("the HotS doodads' looks", () => {
  it("describe each family as the catalog describes a StarCraft II doodad", () => {
    expect([DOODAD_KINDS, DOODAD_SIZES, DOODAD_ROLES].every((values) => values.length)).toBe(true);
    const descriptions = Object.fromEntries(
      entries.map(([id, look]) => [
        id,
        Object.fromEntries(
          DOODAD_DESCRIPTION_FIELDS.flatMap((field) =>
            look[field] === undefined ? [] : [[field, look[field]]],
          ),
        ),
      ]),
    );
    expect(() => parseDoodadDescriptions(JSON.stringify(descriptions), "looks.json")).not.toThrow();
  });

  it("hold only a description, a name, problems and models", () => {
    const allowed = new Set<string>([...DOODAD_DESCRIPTION_FIELDS, "name", "problems", "models"]);
    for (const [, look] of entries)
      expect(Object.keys(look).filter((field) => !allowed.has(field))).toEqual([]);
  });

  it("list each family's own models, each once", () => {
    const files = entries.flatMap(([id, { models }]) => {
      expect(models.length).toBeGreaterThan(0);
      for (const { file } of models)
        expect(file.toLowerCase().replace(/(_\d+)?\.m3$/, "")).toMatch(new RegExp(`/${id}$`));
      return models.map(({ file }) => file);
    });
    expect(new Set(files).size).toBe(files.length);
  });
});

describe("a HotS doodad", () => {
  it("has a name of its own", () => {
    for (const [, { name }] of entries) expect(name).toMatch(/^\S.{2,60}$/);
  });

  it("has a picture for each model, in its family's folder", () => {
    expect(
      hotsDoodadPicture("storm_doodad_a", "Assets/Doodads/storm_doodad_a/storm_doodad_a_01.m3"),
    ).toBe("storm_doodad_a/storm_doodad_a_01");
  });

  it("is searched by its look and its variations' notes, and shown with its caveats", () => {
    const id = "storm_doodad_sczion_constructionvehicle";
    const { doodads } = hotsDoodadSources("/");
    expect(doodads[id].description).not.toHaveProperty("problems");
    expect(publishedHotsDoodads().find((doodad) => doodad.id === id)?.problems).toHaveLength(1);
    const uses = doodads.storm_doodad_sczion_junkpile.uses?.map(({ use }) => use);
    expect(uses).toContain("dirt mound with tyres and rebar");
  });
});
