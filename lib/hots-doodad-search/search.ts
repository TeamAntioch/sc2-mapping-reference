// The Heroes of the Storm doodads' Ranked Search, behind /api/hots-doodad-search: the Doodad
// Finder, as /api/doodad-search runs it, over their looks (the copy of
// @team-antioch/sc2-hots-doodads's in .search/data) instead of StarCraft II's catalog, with their
// vectors in a folder of their own in .search/.

import {
  openFinder,
  vectorCacheFile,
} from "@team-antioch/sc2-doodad-finder/finder.js";
import { jevRanker } from "@team-antioch/sc2-doodad-finder/jev-ranker.js";
import { readHotsDoodadLooks } from "@team-antioch/sc2-hots-doodads";

import { openFinderKit } from "@/lib/ranked-search/finder-kit";
import {
  JEV_TIMEOUT_MS,
  type RankedAnswer,
  rankedSearch,
} from "@/lib/ranked-search/ranked-search";
import { SEARCH_INDEX } from "@/lib/search-index/layout";

import { hotsDoodadSources } from "./doodads";

export type HotsDoodadHit = { readonly id: string; readonly name: string };

export type HotsDoodadSearchAnswer = RankedAnswer<HotsDoodadHit>;

export const HOTS_DOODAD_SEARCH = rankedSearch({
  label: "hots-doodad-search",
  async open() {
    const dir = SEARCH_INDEX.hotsDoodadVectors();
    const { embedder, translation, jevKey } = await openFinderKit();
    const finder = await openFinder({
      load: async () => hotsDoodadSources(
          dir,
          readHotsDoodadLooks(SEARCH_INDEX.hotsDoodadLooks()),
        ),
      embedder,
      cacheFile: vectorCacheFile(embedder.model, dir),
      ...translation,
    });
    const ranker = jevKey
      ? jevRanker({ apiKey: jevKey, timeout: JEV_TIMEOUT_MS })
      : undefined;
    return { finder, ranker };
  },
  toHit: ({ id, card }): HotsDoodadHit => ({ id, name: card.name }),
});
