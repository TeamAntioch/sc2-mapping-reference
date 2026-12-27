// The Units' Ranked Search, behind /api/unit-search: the Unit Finder's Narrowing (keyword search
// plus the gte-small embeddings model, cut to the best 40 looks), then Jev's grades
// (lib/ranked-search). It reads only what scripts/build-search-index.mjs wrote into .search/.
//
// Each of a Unit's looks (its Skins and Forms) is narrowed and graded on its own, and the answer has
// each Unit once, by its best look, which the hit names. The page's Kind and Race chips are pinned
// tags, and a Unit must fit both.

import {
  UNIT_KINDS,
  UNIT_RACES,
} from "@team-antioch/sc2-asset-catalog/catalog/extract-units.js";
import { readUnitLooks } from "@team-antioch/sc2-asset-catalog/catalog/unit-looks.js";
import { jevRanker } from "@team-antioch/sc2-finder-kit/jev-ranker.js";
import {
  bestPerUnit,
  JEV_WORDING,
  openUnitFinder,
  type UnitCard,
  unitCards,
  unitVectorCacheFile,
} from "@team-antioch/sc2-unit-finder";

import { openFinderKit } from "@/lib/ranked-search/finder-kit";
import { JEV_TIMEOUT_MS, rankedSearch } from "@/lib/ranked-search/ranked-search";
import { SEARCH_INDEX } from "@/lib/search-index/layout";

import { readUnitFacts } from "./units";

export type UnitHit = {
  /** The Unit's id. */
  readonly id: string;
  readonly name: string;
  /** The key of its look that fits best. */
  readonly look: string;
};

export const UNIT_SEARCH = rankedSearch({
  label: "unit-search",
  kinds: UNIT_KINDS,
  filters: { race: UNIT_RACES },
  collapse: bestPerUnit,
  async open() {
    const { embedder, translation, jevKey } = await openFinderKit();
    const finder = await openUnitFinder({
      cards: unitCards(
        new Map(Object.entries(readUnitFacts())),
        readUnitLooks(SEARCH_INDEX.unitLooks()),
      ),
      embedder,
      cacheFile: unitVectorCacheFile(embedder.model, SEARCH_INDEX.dir()),
      ...translation,
    });
    const ranker = jevKey
      ? jevRanker<UnitCard>({
          apiKey: jevKey,
          wording: JEV_WORDING,
          timeout: JEV_TIMEOUT_MS,
        })
      : undefined;
    return { finder, ranker };
  },
  toHit: ({ card }): UnitHit => ({
    id: card.unit,
    name: card.name,
    look: card.id,
  }),
});
