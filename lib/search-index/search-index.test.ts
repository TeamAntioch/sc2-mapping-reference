import path from "node:path";

import { vectorCacheFile } from "@team-antioch/sc2-doodad-finder/finder.js";
import { effectVectorCacheFile } from "@team-antioch/sc2-effect-finder";
import { FINDER_MODEL } from "@team-antioch/sc2-finder-kit/embedder.js";
import { setVectorCacheFile } from "@team-antioch/sc2-set-finder";
import { unitVectorCacheFile } from "@team-antioch/sc2-unit-finder";
import { describe, expect, it } from "vitest";

import nextConfig from "@/next.config.mjs";
import { SEARCH_INDEX } from "@/lib/search-index/layout";

/** A file in a folder, standing for everything the folder holds. */
const inside = (dir: string) => path.join(dir, "any", "file");

/** What each search route reads from the Search Index, as the layout names it. */
const READS: Record<string, readonly string[]> = {
  "/api/doodad-search": [
    inside(SEARCH_INDEX.models()),
    inside(SEARCH_INDEX.extracted()),
    SEARCH_INDEX.doodadDescriptions(),
    inside(SEARCH_INDEX.doodadUses()),
    vectorCacheFile(FINDER_MODEL, SEARCH_INDEX.dir()),
  ],
  "/api/set-search": [
    inside(SEARCH_INDEX.models()),
    SEARCH_INDEX.setLooks(),
    setVectorCacheFile(FINDER_MODEL, SEARCH_INDEX.dir()),
  ],
  "/api/effect-search": [
    inside(SEARCH_INDEX.models()),
    SEARCH_INDEX.effectLooks(),
    effectVectorCacheFile(FINDER_MODEL, SEARCH_INDEX.dir()),
  ],
  "/api/hots-effect-search": [
    inside(SEARCH_INDEX.models()),
    SEARCH_INDEX.hotsEffectLooks(),
    effectVectorCacheFile(FINDER_MODEL, SEARCH_INDEX.hotsEffectVectors()),
  ],
  "/api/unit-search": [
    inside(SEARCH_INDEX.models()),
    SEARCH_INDEX.unitLooks(),
    SEARCH_INDEX.unitFacts(),
    unitVectorCacheFile(FINDER_MODEL, SEARCH_INDEX.dir()),
  ],
  "/api/hots-doodad-search": [
    inside(SEARCH_INDEX.models()),
    SEARCH_INDEX.hotsDoodadLooks(),
    vectorCacheFile(FINDER_MODEL, SEARCH_INDEX.hotsDoodadVectors()),
  ],
};

const fromRoot = (file: string) => path.relative(process.cwd(), file);
const glob = (pattern: string) => pattern.replace(/^\.\//, "");

describe("the Search Index's layout", () => {
  it("keeps every file under .search/", () => {
    for (const files of Object.values(READS))
      for (const file of files) expect(fromRoot(file)).toMatch(/^\.search\//);
  });

  it.each(Object.entries(READS))(
    "is shipped with %s, as next.config.mjs traces it",
    (route, files) => {
      const includes = nextConfig.outputFileTracingIncludes?.[route] ?? [];
      const unshipped = files
        .map(fromRoot)
        .filter((file) => !includes.some((pattern) => path.matchesGlob(file, glob(pattern))));
      expect(unshipped).toEqual([]);
    },
  );

  it("has a route for every search next.config.mjs ships the index with", () => {
    const traced = Object.keys(nextConfig.outputFileTracingIncludes ?? {}).filter(
      (route) => route.startsWith("/api/"),
    );
    expect(traced.sort()).toEqual(Object.keys(READS).sort());
  });
});
