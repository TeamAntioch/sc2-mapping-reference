// The effects' Ranked Searches, behind /api/effect-search and /api/hots-effect-search: the Effect
// Finder's Narrowing (keyword search plus the gte-small embeddings model, cut to the best 30
// effects), then Jev's grades (lib/ranked-search). They read only what
// scripts/build-search-index.mjs wrote into .search/ (the looks and the effects' vectors, beside the
// doodads' and sets'), so a request never embeds the effects, only its Ask.
//
// Asks in another language are translated as the other searches translate them. Kinds, when the
// page's chips pick some, are a pinned `kind` tag: the Narrowing keeps only effects of those Kinds.
//
// Both are one search over different looks: StarCraft II's effects (the catalog's
// effect-looks.json) and Heroes of the Storm's (@team-antioch/sc2-hots-effects), each with its own
// vectors in .search/ and its own media folder.

import path from "node:path";

import {
  EFFECT_KINDS,
  type EffectKind,
  type EffectLook,
  readEffectLooks,
} from "@team-antioch/sc2-asset-catalog/catalog/effect-looks.js";
import { readHotsEffectLooks } from "@team-antioch/sc2-hots-effects";
import {
  type EffectCard,
  effectCards,
  effectVectorCacheFile,
  JEV_WORDING,
  openEffectFinder,
} from "@team-antioch/sc2-effect-finder";
import { jevRanker } from "@team-antioch/sc2-finder-kit/jev-ranker.js";

import { openFinderKit, searchDir } from "@/lib/ranked-search/finder-kit";
import {
  JEV_TIMEOUT_MS,
  type RankedAnswer,
  rankedSearch,
} from "@/lib/ranked-search/ranked-search";

import { EFFECT_MEDIA_BASE, HOTS_EFFECT_MEDIA_BASE } from "./effects";

export type EffectHit = {
  /** The model's path, the effect's id. */
  readonly file: string;
  readonly name: string;
  readonly kind: EffectKind;
};

export type EffectSearchAnswer = RankedAnswer<EffectHit>;

/** One effect search: which looks it reads, where their media is, and where their vectors are kept. */
type EffectSearchConfig = {
  /** Its name in the logs, such as `effect-search`. */
  readonly label: string;
  /** Its looks, from their copy in .search/data. */
  readonly readLooks: () => ReadonlyMap<string, EffectLook>;
  /** Where the site serves its media (the cards' picture links). */
  readonly base: string;
  /** The folder its vectors are in, as scripts/build-search-index.mjs wrote them. */
  readonly vectorsDir: () => string;
};

const effectSearch = (config: EffectSearchConfig) =>
  rankedSearch({
    label: config.label,
    kinds: EFFECT_KINDS,
    async open() {
      const { embedder, translation, jevKey } = await openFinderKit();
      const finder = await openEffectFinder({
        cards: effectCards(config.readLooks(), { base: config.base }),
        embedder,
        cacheFile: effectVectorCacheFile(embedder.model, config.vectorsDir()),
        ...translation,
      });
      const ranker = jevKey
        ? jevRanker<EffectCard>({
            apiKey: jevKey,
            wording: JEV_WORDING,
            timeout: JEV_TIMEOUT_MS,
          })
        : undefined;
      return { finder, ranker };
    },
    toHit: ({ card }): EffectHit => ({
      file: card.file,
      name: card.name,
      kind: card.look.kind,
    }),
  });

// Each path is written out from process.cwd(), with no part passed in: the build's file tracing
// reads a path with an unknown start, such as path.join(dir, "hots-effects"), as any path with
// hots-effects in it, and ships all of public/hots-effects with the function.

export const SC2_EFFECT_SEARCH = effectSearch({
  label: "effect-search",
  readLooks: () =>
    readEffectLooks(
      path.join(process.cwd(), ".search", "data", "effect-looks.json"),
    ),
  base: EFFECT_MEDIA_BASE,
  vectorsDir: searchDir,
});

export const HOTS_EFFECT_SEARCH = effectSearch({
  label: "hots-effect-search",
  readLooks: () =>
    readHotsEffectLooks(
      path.join(process.cwd(), ".search", "data", "hots-effect-looks.json"),
    ),
  base: HOTS_EFFECT_MEDIA_BASE,
  vectorsDir: () => path.join(process.cwd(), ".search", "hots-effects"),
});
