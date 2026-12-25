// Builds the Search Index (GLOSSARY.md), what the doodad, set, effect and unit search routes read, into
// .search/ (git-ignored), before `next build`. lib/search-index/layout.ts says where each file goes.
// The catalog's fields are extracted with the gallery listed from media/manifest.json (what the
// media's Blob store holds) rather than GitHub's API.
//
// No route downloads or embeds the catalog: everything it needs is here, and
// next.config.mjs ships the folder with the function.

import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DOODAD_DESCRIPTIONS_PATH,
  DOODAD_USES_DIR,
  EFFECT_LOOKS_PATH,
  SET_LOOKS_PATH,
  UNIT_LOOKS_PATH,
} from "@team-antioch/sc2-asset-catalog/catalog/catalog-dirs.js";
import { readStockDoodadSources } from "@team-antioch/sc2-asset-catalog/catalog/doodad-search.js";
import {
  extractCatalog,
  GALLERY_MANIFEST_URL,
} from "@team-antioch/sc2-asset-catalog/catalog/extract-catalog.js";
import { readEffectLooks } from "@team-antioch/sc2-asset-catalog/catalog/effect-looks.js";
import {
  extractUnitFacts,
  fetchUnitData,
} from "@team-antioch/sc2-asset-catalog/catalog/extract-units.js";
import { readSetLooks } from "@team-antioch/sc2-asset-catalog/catalog/set-looks.js";
import {
  readSameUnitLooks,
  readUnitLooks,
} from "@team-antioch/sc2-asset-catalog/catalog/unit-looks.js";
import {
  HOTS_EFFECT_LOOKS_PATH,
  readHotsEffectLooks,
} from "@team-antioch/sc2-hots-effects";
import { HOTS_DOODAD_LOOKS_PATH, readHotsDoodadLooks } from "@team-antioch/sc2-hots-doodads";
import { localEmbedder } from "@team-antioch/sc2-doodad-finder/embedder.js";
import {
  openFinder,
  vectorCacheFile,
} from "@team-antioch/sc2-doodad-finder/finder.js";
import {
  openSetFinder,
  setCards,
  setVectorCacheFile,
} from "@team-antioch/sc2-set-finder";
import {
  effectCards,
  effectVectorCacheFile,
  openEffectFinder,
} from "@team-antioch/sc2-effect-finder";
import {
  openUnitFinder,
  unitCards,
  unitVectorCacheFile,
} from "@team-antioch/sc2-unit-finder";

import { effectMediaPath } from "../lib/effect-search/effects.ts";
import {
  hotsDoodadPicture,
  hotsDoodadSources,
} from "../lib/hots-doodad-search/doodads.ts";
import { mediaFolderUrl } from "../lib/media.ts";
import { SEARCH_INDEX } from "../lib/search-index/layout.ts";
import { UNIT_MEDIA_FILES } from "../lib/unit-search/media.ts";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// The layout's paths are from the working folder, as they are in a deployed function.
process.chdir(root);
const out = SEARCH_INDEX.dir();
const dataDir = SEARCH_INDEX.data();
const extractedDir = SEARCH_INDEX.extracted();
const modelsDir = SEARCH_INDEX.models();
const log = (line) => console.log(`[search-index] ${line}`);

// Rebuilt whole each time, so a removed description or an old model's vectors can't linger.
rmSync(dataDir, { recursive: true, force: true });
rmSync(extractedDir, { recursive: true, force: true });
rmSync(SEARCH_INDEX.hotsEffectVectors(), { recursive: true, force: true });
rmSync(SEARCH_INDEX.hotsDoodadVectors(), { recursive: true, force: true });
for (const file of existsSync(out) ? readdirSync(out) : [])
  if (
    file.startsWith("vectors-") ||
    file.startsWith("sets-vectors-") ||
    file.startsWith("effects-vectors-") ||
    file.startsWith("units-vectors-")
  )
    rmSync(path.join(out, file));

cpSync(DOODAD_DESCRIPTIONS_PATH, SEARCH_INDEX.doodadDescriptions());
cpSync(DOODAD_USES_DIR, SEARCH_INDEX.doodadUses(), { recursive: true });
cpSync(SET_LOOKS_PATH, SEARCH_INDEX.setLooks());
cpSync(EFFECT_LOOKS_PATH, SEARCH_INDEX.effectLooks());
cpSync(HOTS_EFFECT_LOOKS_PATH, SEARCH_INDEX.hotsEffectLooks());
cpSync(UNIT_LOOKS_PATH, SEARCH_INDEX.unitLooks());
cpSync(HOTS_DOODAD_LOOKS_PATH, SEARCH_INDEX.hotsDoodadLooks());

// What the media's Blob store holds (docs/media-cdn.md): scripts/upload-media.mjs keeps the list.
const manifestText = readFileSync(path.join(root, "media/manifest.json"), "utf8");
const media = new Set(Object.keys(JSON.parse(manifestText).files));

// The extractor lists the gallery from the store's copy of the manifest. Answer that one call from
// this checkout's, so the catalog matches the pictures being deployed, before they're uploaded too.
const fetchWithLocalGallery = (url, init) =>
  String(url) === GALLERY_MANIFEST_URL
    ? Promise.resolve(new Response(manifestText, { headers: { "content-type": "application/json" } }))
    : globalThis.fetch(url, init);

const sourcesOptions = {
  cacheDir: out,
  extractedDir,
  descriptionsFile: SEARCH_INDEX.doodadDescriptions(),
  usesDir: SEARCH_INDEX.doodadUses(),
};

await extractCatalog({
  extractedDir,
  descriptionsFile: sourcesOptions.descriptionsFile,
  fetch: fetchWithLocalGallery,
  log,
});

const embedder = await localEmbedder({ cacheDir: modelsDir });
const finder = await openFinder({
  load: async () => readStockDoodadSources(sourcesOptions),
  embedder,
  cacheFile: vectorCacheFile(embedder.model, out),
});
log(`${finder.cards.size} cards, ${finder.embeddedOnOpen} embedded -> ${out}`);
finder.close();

// The sets: their cards' text doesn't depend on where the pictures are, so the vectors are the
// route's whatever base it gives. Every set's pictures must be in the media's sets folder.
const looks = readSetLooks(SEARCH_INDEX.setLooks());
const setsWithPictures = new Set(
  [...media].filter((file) => file.startsWith("sets/")).map((file) => file.split("/")[1]),
);
const missing = [...looks.keys()].filter((id) => !setsWithPictures.has(id));
if (missing.length)
  throw new Error(`No pictures in the media's sets folder for: ${missing.join(", ")}`);
const setFinder = await openSetFinder({
  cards: setCards(looks, { base: mediaFolderUrl("sets") }),
  embedder,
  cacheFile: setVectorCacheFile(embedder.model, out),
});
log(
  `${setFinder.cards.size} set cards, ${setFinder.embeddedOnOpen} embedded -> ${out}`,
);
setFinder.close();

// The effects, likewise: StarCraft II's, then Heroes of the Storm's. Every effect's media must be
// in its media folder (effects, hots-effects), at its model's path.
const effectMediaMissing = (looks, folder) =>
  [...looks.keys()].filter((file) => !media.has(`${folder}/${effectMediaPath(file)}.jpg`));
for (const { label, looks, folder, vectorsDir } of [
  {
    label: "effect",
    looks: readEffectLooks(SEARCH_INDEX.effectLooks()),
    folder: "effects",
    vectorsDir: SEARCH_INDEX.dir(),
  },
  {
    label: "HotS effect",
    looks: readHotsEffectLooks(SEARCH_INDEX.hotsEffectLooks()),
    folder: "hots-effects",
    vectorsDir: SEARCH_INDEX.hotsEffectVectors(),
  },
]) {
  const noMedia = effectMediaMissing(looks, folder);
  if (noMedia.length)
    throw new Error(
      `No picture in the media's ${folder} folder for ${noMedia.length} effects, such as ${noMedia.slice(0, 3).join(", ")}`,
    );
  const effectFinder = await openEffectFinder({
    cards: effectCards(looks, { base: mediaFolderUrl(folder) }),
    embedder,
    cacheFile: effectVectorCacheFile(embedder.model, vectorsDir),
  });
  log(
    `${effectFinder.cards.size} ${label} cards, ${effectFinder.embeddedOnOpen} embedded -> ${vectorsDir}`,
  );
  effectFinder.close();
}

// The units: a card for each look (a Unit's own, its Skins' and its Forms'), with its facts from
// SC2GameData, which the pages read too. Every look must have its pictures and clip in the media's
// units folder, or in the local copy while they are being added; one drawn the same as another has
// that one's.
const unitLooks = readUnitLooks(SEARCH_INDEX.unitLooks());
const sameUnitLooks = readSameUnitLooks(SEARCH_INDEX.unitLooks());
const unitMediaMissing = [...unitLooks.keys()]
  .filter((look) => !sameUnitLooks.has(look))
  .flatMap((look) => UNIT_MEDIA_FILES.map((file) => `units/${look}/${file}`))
  .filter((file) => !media.has(file) && !existsSync(path.join(root, "public/media", file)));
if (unitMediaMissing.length)
  throw new Error(
    `${unitMediaMissing.length} files missing from the media's units folder, such as ${unitMediaMissing.slice(0, 3).join(", ")}`,
  );
const unitFacts = extractUnitFacts(await fetchUnitData(), unitLooks.keys());
writeFileSync(
  SEARCH_INDEX.unitFacts(),
  `${JSON.stringify(Object.fromEntries(unitFacts), null, 1)}\n`,
);
const unitFinder = await openUnitFinder({
  cards: unitCards(unitFacts, unitLooks),
  embedder,
  cacheFile: unitVectorCacheFile(embedder.model, out),
});
log(
  `${unitFinder.cards.size} unit cards, ${unitFinder.embeddedOnOpen} embedded -> ${out}`,
);
unitFinder.close();

// Heroes of the Storm's doodads, whose looks are this site's own (lib/hots-doodad-search): every
// model of every family must have its picture and thumbnail in the media's hots-doodads folder.
const hotsDoodadLooks = readHotsDoodadLooks(SEARCH_INDEX.hotsDoodadLooks());
const hotsDoodadPicturesMissing = [...hotsDoodadLooks].flatMap(([id, { models }]) =>
  models
    .flatMap(({ file }) => [".jpg", "_tn.jpg"].map((end) => hotsDoodadPicture(id, file) + end))
    .filter((picture) => !media.has(`hots-doodads/${picture}`)),
);
if (hotsDoodadPicturesMissing.length)
  throw new Error(
    `${hotsDoodadPicturesMissing.length} pictures aren't in the media's hots-doodads folder, such as ${hotsDoodadPicturesMissing.slice(0, 3).join(", ")}`,
  );
const hotsDoodadDir = SEARCH_INDEX.hotsDoodadVectors();
const hotsDoodadFinder = await openFinder({
  load: async () => hotsDoodadSources(hotsDoodadDir, hotsDoodadLooks),
  embedder,
  cacheFile: vectorCacheFile(embedder.model, hotsDoodadDir),
});
log(
  `${hotsDoodadFinder.cards.size} HotS doodad cards, ${hotsDoodadFinder.embeddedOnOpen} embedded -> ${hotsDoodadDir}`,
);
hotsDoodadFinder.close();
