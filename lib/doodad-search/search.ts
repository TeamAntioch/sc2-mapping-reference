// The doodads' Ranked Search, behind /api/doodad-search: the Doodad Finder's Narrowing (keyword
// search plus the gte-small embeddings model), then Jev's grades (lib/ranked-search). It reads only
// what scripts/build-search-index.mjs wrote into .search/, so a request never embeds the catalog,
// only its Ask.
//
// An Ask in another language is translated to English first (the catalog's words are English), when
// VERCEL_API_GATEWAY_KEY is set: through the AI Gateway for other scripts, with a Jev language check
// first for Latin-script Asks that aren't made of the catalog's own words. English Asks make no call.
// A failed or slow translation leaves the Ask as typed, so it can never stop a search.

import path from "node:path";

import { readStockDoodadSources } from "@team-antioch/sc2-asset-catalog/catalog/doodad-search.js";
import {
  openFinder,
  vectorCacheFile,
} from "@team-antioch/sc2-doodad-finder/finder.js";
import { jevRanker } from "@team-antioch/sc2-doodad-finder/jev-ranker.js";

import { openFinderKit, searchDir } from "@/lib/ranked-search/finder-kit";
import {
  JEV_TIMEOUT_MS,
  type RankedAnswer,
  rankedSearch,
} from "@/lib/ranked-search/ranked-search";

export type DoodadHit = {
  readonly id: string;
  readonly name: string;
  /** The gallery picture's file name in public/doodads, when the gallery has one. */
  readonly image?: string;
};

export type DoodadSearchAnswer = RankedAnswer<DoodadHit>;

export const DOODAD_SEARCH = rankedSearch({
  label: "doodad-search",
  async open() {
    const dir = searchDir();
    const dataDir = path.join(dir, "data");
    const sourcesOptions = {
      cacheDir: dir,
      extractedDir: path.join(dir, "extracted"),
      descriptionsFile: path.join(dataDir, "doodad-descriptions.json"),
      usesDir: path.join(dataDir, "doodad-uses"),
    };
    const { embedder, translation, jevKey } = await openFinderKit();
    const finder = await openFinder({
      load: async () => readStockDoodadSources(sourcesOptions),
      embedder,
      cacheFile: vectorCacheFile(embedder.model, dir),
      ...translation,
    });
    const ranker = jevKey
      ? jevRanker({ apiKey: jevKey, timeout: JEV_TIMEOUT_MS })
      : undefined;
    return { finder, ranker };
  },
  toHit({ id, card }, { doodads }): DoodadHit {
    const image = doodads[id]?.image;
    return { id, name: card.name, ...(image ? { image } : {}) };
  },
});
