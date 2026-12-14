// The sets' Ranked Search, behind /api/set-search: the Set Finder's Narrowing (keyword search plus
// the gte-small embeddings model, cut to the best 24 sets), then Jev's grades (lib/ranked-search).
// It reads only what scripts/build-search-index.mjs wrote into .search/ (the looks and the sets'
// vectors, beside the doodads'), so a request never embeds the sets, only its Ask.
//
// Asks in another language are translated as the doodad search translates them. Kinds, when the
// page's chips pick some, are a pinned `kind` tag: the Narrowing keeps only sets of those Kinds.

import path from "node:path";

import {
  readSetLooks,
  SET_KINDS,
  type SetKind,
} from "@team-antioch/sc2-asset-catalog/catalog/set-looks.js";
import { jevRanker } from "@team-antioch/sc2-finder-kit/jev-ranker.js";
import {
  JEV_WORDING,
  openSetFinder,
  type SetCard,
  setCards,
  setVectorCacheFile,
} from "@team-antioch/sc2-set-finder";

import { openFinderKit, searchDir } from "@/lib/ranked-search/finder-kit";
import {
  JEV_TIMEOUT_MS,
  type RankedAnswer,
  rankedSearch,
} from "@/lib/ranked-search/ranked-search";

import { SET_PICTURES_BASE } from "./sets";

export type SetHit = {
  readonly id: string;
  readonly name: string;
  readonly kind: SetKind;
};

export type SetSearchAnswer = RankedAnswer<SetHit>;

export const SET_SEARCH = rankedSearch({
  label: "set-search",
  kinds: SET_KINDS,
  async open() {
    const dir = searchDir();
    const { embedder, translation, jevKey } = await openFinderKit();
    const finder = await openSetFinder({
      cards: setCards(readSetLooks(path.join(dir, "data", "set-looks.json")), {
        base: SET_PICTURES_BASE,
      }),
      embedder,
      cacheFile: setVectorCacheFile(embedder.model, dir),
      ...translation,
    });
    const ranker = jevKey
      ? jevRanker<SetCard>({
          apiKey: jevKey,
          wording: JEV_WORDING,
          timeout: JEV_TIMEOUT_MS,
        })
      : undefined;
    return { finder, ranker };
  },
  toHit: ({ card }): SetHit => ({
    id: card.id,
    name: card.name,
    kind: card.look.kind,
  }),
});
