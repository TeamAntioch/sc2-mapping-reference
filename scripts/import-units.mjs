// Imports the unit tour's footage (sc2-adjutant: npm run unit-tour) into public/media/units, the
// git-ignored local copy `pnpm upload-media units` sends to the store:
//
//   node scripts/import-units.mjs [--jobs N] [--out DIR] [--stills-only] <folder> ...
//
// Each folder is a tour: stills/<look>-{front,side,back}.jpg and clips/<look>.mp4, a look being a
// unit's id with a Skin's after a dot (SiegeTank.SiegeTankJunker). For each look:
//
//   SiegeTank.SiegeTankJunker/front.jpg, side.jpg, back.jpg   its stills, 1280 px wide
//   SiegeTank.SiegeTankJunker/front_tn.jpg                    the front cut around the unit, 480 px, for its tile
//   SiegeTank.SiegeTankJunker/clip.mp4                        its clip, 1280 x 720 H.264, silent
//
// A clip ends soon after the last thing in it moves: some units leave nothing behind when they die,
// and the tour films on over empty ground. Needs ffmpeg with libx264. Each look's folder is replaced;
// --stills-only leaves its clip as it is.
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import { parseArgs, promisify } from "node:util";

const run = promisify(execFile);
const VIEWS = ["front", "side", "back"];
/** How the still tail is found: frames this small and this often, compared with the clip's last. */
const PROBE = { width: 160, height: 90, fps: 10 };
/** A pixel this much brighter or darker (of 255) than in the last frame has something in it. */
const CHANGED = 14;
/** How many of the probe's pixels must have changed for the frame to count as moving. */
const MOVING_PIXELS = 12;
/** How long a clip holds after its last movement, in seconds. */
const HOLD = 0.6;

const { values: options, positionals } = parseArgs({
  options: { jobs: { type: "string" }, out: { type: "string" }, "stills-only": { type: "boolean" } },
  allowPositionals: true,
});
if (!positionals.length) {
  console.error("Usage: node scripts/import-units.mjs [--jobs N] [--out DIR] <folder> ...");
  process.exit(1);
}
const jobs = options.jobs ? Number(options.jobs) : Math.max(1, Math.floor(availableParallelism() / 3));
const out = path.resolve(import.meta.dirname, "..", options.out ?? "public/media/units");

const ffmpeg = (...args) => run("ffmpeg", ["-v", "error", "-y", ...args], { encoding: "buffer", maxBuffer: 1 << 28 });

/** When the clip can stop, in seconds: HOLD after the last frame that differs from its final one. */
async function clipEnd(file) {
  const { width, height, fps } = PROBE;
  const { stdout } = await ffmpeg("-i", file, "-vf", `fps=${fps},scale=${width}:${height}`, "-pix_fmt", "gray", "-f", "rawvideo", "-");
  const size = width * height;
  const count = Math.floor(stdout.length / size);
  const last = stdout.subarray((count - 1) * size, count * size);
  for (let frame = count - 2; frame >= 0; frame--) {
    let changed = 0;
    for (let i = 0; i < size; i++) if (Math.abs(stdout[frame * size + i] - last[i]) > CHANGED) changed++;
    if (changed >= MOVING_PIXELS) return { end: (frame + 1) / fps + HOLD, length: count / fps };
  }
  return { end: count / fps, length: count / fps };
}

/** A tile's cut is never narrower than this part of the still, so it stays sharp and a small unit still looks small. */
const NARROWEST_CUT = 0.5;
/** The room left around the unit, as a part of its own size. */
const CUT_MARGIN = 0.2;
/** Pixels this far (of 255) from the still's middle brightness are the unit, its shadow or its glow. */
const STANDS_OUT = 22;

/** The 16:9 cut around the unit in a still, as an ffmpeg crop: the still is the unit on plain dark ground. */
async function tileCrop(file) {
  const { width, height } = PROBE;
  const { stdout } = await ffmpeg("-i", file, "-vf", `scale=${width}:${height}`, "-pix_fmt", "gray", "-f", "rawvideo", "-");
  const ground = [...stdout].sort((a, b) => a - b)[Math.floor(stdout.length / 2)];
  // The rows and columns with a few pixels of it, so a lone pebble doesn't count.
  const columns = new Array(width).fill(0);
  const rows = new Array(height).fill(0);
  stdout.forEach((value, i) => {
    if (value - ground <= STANDS_OUT) return;
    columns[i % width]++;
    rows[Math.floor(i / width)]++;
  });
  const span = (counts) => [counts.findIndex((n) => n > 3), counts.findLastIndex((n) => n > 3) + 1];
  const [left, right] = span(columns);
  const [top, bottom] = span(rows);
  if (left < 0 || top < 0) return "null";
  const part = Math.min(1, Math.max(NARROWEST_CUT, ((right - left) / width) * (1 + 2 * CUT_MARGIN), ((bottom - top) / height) * (1 + 2 * CUT_MARGIN)));
  const at = (from, to, size) => Math.min(1 - part, Math.max(0, (from + to) / 2 / size - part / 2)).toFixed(4);
  return `crop=iw*${part.toFixed(4)}:ih*${part.toFixed(4)}:iw*${at(left, right, width)}:ih*${at(top, bottom, height)}`;
}

const looks = positionals.flatMap((folder) =>
  readdirSync(path.join(folder, "clips"))
    .filter((file) => file.endsWith(".mp4"))
    .map((file) => ({ folder, look: file.slice(0, -".mp4".length) })),
);
const repeated = looks.filter(({ look }, i) => looks.findIndex((each) => each.look === look) !== i);
if (repeated.length) throw new Error(`Filmed in two of the folders: ${repeated.map(({ look }) => look).join(", ")}`);
const missing = looks.flatMap(({ folder, look }) =>
  VIEWS.map((view) => path.join(folder, "stills", `${look}-${view}.jpg`)).filter((file) => !existsSync(file)),
);
if (missing.length) throw new Error(`No still at ${missing.join(", ")}`);

const queue = [...looks];
await Promise.all(
  Array.from({ length: Math.min(jobs, queue.length) }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { folder, look } = next;
      const target = path.join(out, look);
      if (!options["stills-only"]) rmSync(target, { recursive: true, force: true });
      mkdirSync(target, { recursive: true });
      const still = (view) => path.join(folder, "stills", `${look}-${view}.jpg`);
      for (const view of VIEWS) await ffmpeg("-i", still(view), "-vf", "scale=1280:-2", "-q:v", "4", path.join(target, `${view}.jpg`));
      await ffmpeg("-i", still("front"), "-vf", `${await tileCrop(still("front"))},scale=480:270`, "-q:v", "5", path.join(target, "front_tn.jpg"));
      if (options["stills-only"]) continue;
      const clip = path.join(folder, "clips", `${look}.mp4`);
      const { end, length } = await clipEnd(clip);
      await ffmpeg("-i", clip, "-t", end.toFixed(2), "-an", "-vf", "fps=30,scale=1280:720", "-c:v", "libx264", "-crf", "24", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(target, "clip.mp4"));
      if (length - end > 0.3) console.log(`${look}: ${length.toFixed(1)} s cut to ${end.toFixed(1)} s`);
    }
  }),
);
console.log(`${looks.length} looks -> ${path.relative(process.cwd(), out)}`);
