// The Search Index's layout (GLOSSARY.md): where scripts/build-search-index.mjs writes each file
// in .search/ and where the Ranked Searches read it. The script imports this file as it is (Node
// strips its types), so it uses no TypeScript beyond types, and imports only Node.
//
//   .search/data/         the shipped descriptions, Doodad Uses, set looks, effect looks
//                         (StarCraft II's and Heroes of the Storm's) and unit looks, copied out of
//                         the packages, and unit-facts.json: each unit look's facts from SC2GameData
//   .search/extracted/    the catalog's fields, extracted from SC2GameData
//   .search/models/       the embeddings model's weights
//   .search/vectors-*.bin, sets-vectors-*.bin, effects-vectors-*.bin,
//   units-vectors-*.bin   every doodad, set, effect and unit card embedded, so a request only embeds
//                         its Ask
//   .search/hots-effects/ effects-vectors-*.bin for Heroes of the Storm's effects
//   .search/hots-doodads/ vectors-*.bin for Heroes of the Storm's doodads
//
// Every path is written out whole from process.cwd(), the project's root both in the build and in
// a deployed function, with no part passed in: the build's file tracing reads a path with an
// unknown start, such as path.join(dir, "hots-effects"), as any path with hots-effects in it, and
// would ship all of public/hots-effects with the function. next.config.mjs ships each route's part
// of the folder (search-index.test.ts checks it covers what this layout names).

import path from "node:path";

export const SEARCH_INDEX = {
  /** The folder itself, and where the doodads' and sets' and StarCraft II effects' vectors are. */
  dir: () => path.join(process.cwd(), ".search"),
  models: () => path.join(process.cwd(), ".search", "models"),
  extracted: () => path.join(process.cwd(), ".search", "extracted"),
  data: () => path.join(process.cwd(), ".search", "data"),
  doodadDescriptions: () =>
    path.join(process.cwd(), ".search", "data", "doodad-descriptions.json"),
  doodadUses: () => path.join(process.cwd(), ".search", "data", "doodad-uses"),
  setLooks: () =>
    path.join(process.cwd(), ".search", "data", "set-looks.json"),
  effectLooks: () =>
    path.join(process.cwd(), ".search", "data", "effect-looks.json"),
  hotsEffectLooks: () =>
    path.join(process.cwd(), ".search", "data", "hots-effect-looks.json"),
  unitLooks: () =>
    path.join(process.cwd(), ".search", "data", "unit-looks.json"),
  unitFacts: () =>
    path.join(process.cwd(), ".search", "data", "unit-facts.json"),
  hotsDoodadLooks: () =>
    path.join(process.cwd(), ".search", "data", "hots-doodad-looks.json"),
  /** The Heroes of the Storm effects' vectors, apart from StarCraft II's of the same name. */
  hotsEffectVectors: () =>
    path.join(process.cwd(), ".search", "hots-effects"),
  /** The Heroes of the Storm doodads' vectors, likewise. */
  hotsDoodadVectors: () =>
    path.join(process.cwd(), ".search", "hots-doodads"),
} as const;
