// Makes the HotS Doodads gallery's pictures from renders of the models:
//
//   node scripts/import-hots-doodads.mjs [--missing | --thumbnails] <renders folder> [<textures folder>]
//
// for every model in the looks, into public/media/hots-doodads/ (the git-ignored local copy, which
// `pnpm upload-media hots-doodads` sends), or with --missing for those with no picture there yet,
// or with --thumbnails the _tn.jpg files alone:
//
//   <family>/<model>.jpg      the model from its four sides, 1536 px square
//   <family>/<model>_tn.jpg   the side it faces the camera on, 320 px square, as hots-doodad-side.ts and its
//                             list, hots-doodad-fronts.json, choose it
//
// The renders folder holds <model>_a0.webp to _a3.webp, one a side, cropped to the model and drawn on
// RENDER_BACKGROUND: smoke, glass and glows only draw right on a plain colour, not cut out. A model
// that can't be pictured that way (a ground decal, which has no geometry) has one <model>.png in the
// textures folder instead, made from its texture; that one wins. The renders are dark, so they are
// lifted a little, their background with them. The renders and textures are never committed or
// uploaded.
import { existsSync, mkdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";

import sharp from "sharp";

import { hotsDoodadPicture, publishedHotsDoodadLooks } from "../lib/hots-doodad-search/doodads.ts";
import { thumbnailSide } from "./hots-doodad-side.ts";

const missingOnly = process.argv.includes("--missing");
const thumbnailsOnly = process.argv.includes("--thumbnails");
const [renders, textures] = process.argv.slice(2).filter((argument) => !argument.startsWith("--"));
if (!renders || (missingOnly && thumbnailsOnly)) {
  throw new Error(
    "Usage: node scripts/import-hots-doodads.mjs [--missing | --thumbnails] <renders folder> [<textures folder>]",
  );
}

const OUT = path.resolve(import.meta.dirname, "../public/media/hots-doodads");
const SHEET = 1536;
const THUMBNAIL = 320;
const MARGIN = 0.05;
const GAMMA = 1.6;
const RENDER_BACKGROUND = [81, 92, 111];
/** How bright a dark front is lifted to, and the most it is bent to get there: more turns blotchy. */
const LIFTED = 26;
const LIFT_LIMIT = 0.45;
/** The render's background once lifted, from the lift itself: rounded any other way, it is a shade off
 * and each model sits in a faint box. */
const BACKGROUND = await (async () => {
  const [r, g, b] = RENDER_BACKGROUND;
  const pixel = await sharp({ create: { width: 1, height: 1, channels: 3, background: { r, g, b } } })
    .png()
    .toBuffer();
  const [red, green, blue] = await sharp(pixel).ensureAlpha().gamma(1, GAMMA).raw().toBuffer();
  return { r: red, g: green, b: blue };
})();

/** How bright a side's model is and how much it fills, if it shows one: its pixels that aren't the background. */
async function shown(file) {
  const image = sharp(file).ensureAlpha();
  const { width, height } = await image.metadata();
  const data = await image.resize(256, 256, { fit: "fill" }).raw().toBuffer();
  let [light, count] = [0, 0];
  for (let at = 0; at < data.length; at += 4) {
    const away = RENDER_BACKGROUND.reduce((sum, value, i) => sum + Math.abs(data[at + i] - value), 0);
    if (data[at + 3] < 24 || away < 14) continue;
    light += (data[at] + data[at + 1] + data[at + 2]) / 3;
    count++;
  }
  // How much of a square the model fills when it is fitted in one: little when it is seen edge-on.
  const filled = ((count / (256 * 256)) * Math.min(width, height)) / Math.max(width, height);
  return count ? { file, width, height, light: light / count, filled } : undefined;
}

/** A side with its darks lifted and its background left alone: only what is darker than it changes. */
async function lifted({ file, light, ...side }) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const middle = RENDER_BACKGROUND[1];
  const bend = Math.max(LIFT_LIMIT, Math.log(LIFTED / middle) / Math.log(Math.max(light, 3) / middle));
  for (let at = 0; at < data.length; at++) {
    const background = RENDER_BACKGROUND[at % 4];
    if (background && data[at] < background) data[at] = Math.round(background * (data[at] / background) ** bend);
  }
  const { width, height } = info;
  return { ...side, light, file: await sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer() };
}

/** A picture's part, lifted and fitted in a square of `size` on the background. */
async function square({ file }, size) {
  const inner = Math.round(size * (1 - 2 * MARGIN));
  const part = await sharp(file)
    .ensureAlpha()
    .gamma(1, GAMMA)
    .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  return sharp({ create: { width: size, height: size, channels: 3, background: BACKGROUND } })
    .composite([{ input: part }])
    .png()
    .toBuffer();
}

const jpeg = (input, file, quality) => sharp(input).jpeg({ quality, mozjpeg: true }).toFile(file);

async function importModel(id, natural, file) {
  const picture = hotsDoodadPicture(id, file);
  const name = path.basename(picture);
  const out = path.join(OUT, picture);
  const texture = textures && path.join(textures, `${name}.png`);
  const angles = [0, 1, 2, 3].map((angle) => path.join(renders, `${name}_a${angle}.webp`));
  const sources = texture && existsSync(texture) ? [texture] : angles;
  const missing = sources.filter((source) => !existsSync(source));
  if (missing.length) return `${name}: no ${missing.map((source) => path.basename(source)).join(", ")}`;
  const sides = await Promise.all(sources.map(shown));
  const drawn = sides.flatMap((side, angle) => (side ? [{ ...side, angle }] : []));
  if (!drawn.length) return `${name}: draws nothing`;

  mkdirSync(path.dirname(out), { recursive: true });
  const shownAt = (sources.length === 1 ? SHEET : SHEET / 2) * (1 - 2 * MARGIN);
  const drawnAt = Math.min(...drawn.map(({ width, height }) => Math.max(width, height)));
  if (sources.length > 1 && drawnAt < shownAt) small.push(`${name} (${drawnAt} px)`);
  const { side: best, lift } =
    sources.length === 1 ? { side: drawn[0], lift: false } : thumbnailSide(id, name, natural, drawn);
  await jpeg(await square(lift ? await lifted(best) : best, THUMBNAIL), `${out}_tn.jpg`, 80);
  if (thumbnailsOnly) return undefined;
  if (sources.length === 1) {
    await jpeg(await square(best, SHEET), `${out}.jpg`, 82);
    return undefined;
  }
  const half = SHEET / 2;
  const tiles = await Promise.all(
    sides.map(async (side, index) =>
      side
        ? [{ input: await square(side, half), left: (index % 2) * half, top: Math.floor(index / 2) * half }]
        : [],
    ),
  );
  const sheet = await sharp({ create: { width: SHEET, height: SHEET, channels: 3, background: BACKGROUND } })
    .composite(tiles.flat())
    .png()
    .toBuffer();
  await jpeg(sheet, `${out}.jpg`, 82);
  return undefined;
}

const queue = [...publishedHotsDoodadLooks()]
  .flatMap(([id, { kind, models }]) => models.map(({ file }) => [id, kind === "natural", file]))
  .filter(([id, , file]) => !missingOnly || !existsSync(path.join(OUT, `${hotsDoodadPicture(id, file)}.jpg`)));
const total = queue.length;
const problems = [];
const small = [];
await Promise.all(
  Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const problem = await importModel(...next);
      if (problem) problems.push(problem);
    }
  }),
);
console.log(`${total - problems.length} of ${total} models pictured in ${path.relative(process.cwd(), OUT)}`);
if (small.length) console.warn(`Enlarged, so jagged; render these bigger: ${small.join(", ")}`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
