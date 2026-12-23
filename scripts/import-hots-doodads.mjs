// Makes the HotS Doodads gallery's pictures from renders of the models:
//
//   node scripts/import-hots-doodads.mjs <renders folder> [<textures folder>]
//
// for every model in lib/hots-doodad-search/looks.json, into public/media/hots-doodads/ (the
// git-ignored local copy, which `pnpm upload-media hots-doodads` sends):
//
//   <family>/<model>.jpg      the model from its four sides, 1536 px square
//   <family>/<model>_tn.jpg   its best-lit side alone, 320 px square
//
// The renders folder is sc2-adjutant's (npm run thumbnails -- <model> --model <file.m3> --out <dir>):
// <model>_00_a0.png to _a3.png, transparent. Their edges are cut hard, with no smoothing, so they
// must be drawn much bigger than they're shown: one drawn smaller than it's shown is reported. A model that can't be pictured that way (a ground
// decal, which has no geometry, or a sky) has one <model>.png in the textures folder instead, made
// from its texture; that one wins. The renders are dark, so they are lifted a little and set on
// grey. The renders and textures themselves are never committed or uploaded.
import { existsSync, mkdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";

import sharp from "sharp";

import { hotsDoodadLooks, hotsDoodadPicture } from "../lib/hots-doodad-search/doodads.ts";

const [renders, textures] = process.argv.slice(2);
if (!renders) throw new Error("Usage: node scripts/import-hots-doodads.mjs <renders folder> [<textures folder>]");

const OUT = path.resolve(import.meta.dirname, "../public/media/hots-doodads");
const BACKGROUND = "#7d8798";
const SHEET = 1536;
const THUMBNAIL = 320;
const MARGIN = 0.05;
const GAMMA = 1.6;

/** A picture's shown part: its bounds where it isn't transparent, or undefined when it's empty. */
async function shown(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [left, top, right, bottom] = [info.width, info.height, -1, -1];
  let [light, count] = [0, 0];
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) {
      const at = (y * info.width + x) * 4;
      if (data[at + 3] < 24) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      const value = (data[at] + data[at + 1] + data[at + 2]) / 3;
      // Flat white is a glow or a plane the renderer couldn't draw, not light on the model.
      if (value > 235) continue;
      light += value;
      count++;
    }
  if (right < 0) return undefined;
  return {
    file,
    box: { left, top, width: right - left + 1, height: bottom - top + 1 },
    light: count ? light / count : 0,
  };
}

/** A picture's part, lifted and fitted in a square of `size` on the background. */
async function square({ file, box }, size) {
  const inner = Math.round(size * (1 - 2 * MARGIN));
  const part = await sharp(file)
    .ensureAlpha()
    .extract(box)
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

async function importModel(id, file) {
  const picture = hotsDoodadPicture(id, file);
  const name = path.basename(picture);
  const out = path.join(OUT, picture);
  const texture = textures && path.join(textures, `${name}.png`);
  const angles = [0, 1, 2, 3].map((angle) => path.join(renders, `${name}_00_a${angle}.png`));
  const sources = texture && existsSync(texture) ? [texture] : angles;
  const missing = sources.filter((source) => !existsSync(source));
  if (missing.length) return `${name}: no ${missing.map((source) => path.basename(source)).join(", ")}`;
  const sides = await Promise.all(sources.map(shown));
  const drawn = sides.filter((side) => side !== undefined);
  if (!drawn.length) return `${name}: draws nothing`;

  mkdirSync(path.dirname(out), { recursive: true });
  const shownAt = (sources.length === 1 ? SHEET : SHEET / 2) * (1 - 2 * MARGIN);
  const drawnAt = Math.min(...drawn.map(({ box }) => Math.max(box.width, box.height)));
  if (sources.length > 1 && drawnAt < shownAt) small.push(`${name} (${drawnAt} px)`);
  const best = drawn.reduce((a, b) => (b.light > a.light ? b : a));
  await jpeg(await square(best, THUMBNAIL), `${out}_tn.jpg`, 80);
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

const queue = Object.entries(hotsDoodadLooks).flatMap(([id, { models }]) =>
  models.map(({ file }) => [id, file]),
);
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
