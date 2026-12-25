import { describe, expect, it } from "vitest";

import {
  hotsDoodadPicture,
  hotsDoodadSources,
  publishedHotsDoodadLooks,
  publishedHotsDoodads,
} from "@/lib/hots-doodad-search/doodads";

describe("a HotS doodad", () => {
  it("has a picture for each model, in its family's folder", () => {
    expect(
      hotsDoodadPicture("storm_doodad_a", "Assets/Doodads/storm_doodad_a/storm_doodad_a_01.m3"),
    ).toBe("storm_doodad_a/storm_doodad_a_01");
  });

  it("is searched by its look and its variations' notes, and shown with its caveats", () => {
    const id = "storm_doodad_sczion_constructionvehicle";
    const { doodads } = hotsDoodadSources("/", publishedHotsDoodadLooks());
    expect(doodads[id].description).not.toHaveProperty("problems");
    expect(publishedHotsDoodads().find((doodad) => doodad.id === id)?.problems).toHaveLength(1);
    const uses = doodads.storm_doodad_sczion_junkpile.uses?.map(({ use }) => use);
    expect(uses).toContain("dirt mound with tyres and rebar");
  });
});
