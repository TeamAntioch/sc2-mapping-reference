// Builds the Search Index (GLOSSARY.md), what the doodad, set and effect search routes read, into
// .search/ (git-ignored), before `next build`. lib/search-index/layout.ts says where each file goes.
// The catalog's fields are extracted with the gallery listed from media/manifest.json (what the
// media's Blob store holds) rather than GitHub's API.
//
// No route downloads or embeds the catalog: everything it needs is here, and
// next.config.mjs ships the folder with the function.

import { cpSync, existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DOODAD_DESCRIPTIONS_PATH,
  DOODAD_USES_DIR,
  EFFECT_LOOKS_PATH,
  SET_LOOKS_PATH,
} from "@team-antioch/sc2-asset-catalog/catalog/catalog-dirs.js";
import { readStockDoodadSources } from "@team-antioch/sc2-asset-catalog/catalog/doodad-search.js";
import {
  extractCatalog,
  GALLERY_TREE_URL,
} from "@team-antioch/sc2-asset-catalog/catalog/extract-catalog.js";
import { readEffectLooks } from "@team-antioch/sc2-asset-catalog/catalog/effect-looks.js";
import { readSetLooks } from "@team-antioch/sc2-asset-catalog/catalog/set-looks.js";
import {
  HOTS_EFFECT_LOOKS_PATH,
  readHotsEffectLooks,
} from "@team-antioch/sc2-hots-effects";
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

import { effectMediaPath } from "../lib/effect-search/effects.ts";
import { mediaFolderUrl } from "../lib/media.ts";
import { SEARCH_INDEX } from "../lib/search-index/layout.ts";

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
for (const file of existsSync(out) ? readdirSync(out) : [])
  if (
    file.startsWith("vectors-") ||
    file.startsWith("sets-vectors-") ||
    file.startsWith("effects-vectors-")
  )
    rmSync(path.join(out, file));

cpSync(DOODAD_DESCRIPTIONS_PATH, SEARCH_INDEX.doodadDescriptions());
cpSync(DOODAD_USES_DIR, SEARCH_INDEX.doodadUses(), { recursive: true });
cpSync(SET_LOOKS_PATH, SEARCH_INDEX.setLooks());
cpSync(EFFECT_LOOKS_PATH, SEARCH_INDEX.effectLooks());
cpSync(HOTS_EFFECT_LOOKS_PATH, SEARCH_INDEX.hotsEffectLooks());

// What the media's Blob store holds (docs/media-cdn.md): scripts/upload-media.mjs keeps the list.
const media = new Set(
  Object.keys(JSON.parse(readFileSync(path.join(root, "media/manifest.json"), "utf8")).files),
);

// The extractor lists the gallery through GitHub's API. Answer that one call from the media
// manifest, so the catalog matches the pictures being served and a build never meets the API's
// rate limit.
const galleryTree = () => ({
  truncated: false,
  tree: [...media]
    .filter((file) => /^doodads\/[^/]+$/.test(file))
    .map((file) => ({ path: `public/${file}` })),
});
const fetchWithLocalGallery = (url, init) =>
  String(url) === GALLERY_TREE_URL
    ? Promise.resolve(Response.json(galleryTree()))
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
