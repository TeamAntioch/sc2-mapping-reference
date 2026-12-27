// Uploads the site's media to its Blob store, and keeps media/manifest.json, the list of what the
// store holds (docs/media-cdn.md):
//
//   pnpm upload-media [--dry-run] [--prune] [--verify] [--keep-list] [--jobs N] [folder ...]
//
// Each folder in lib/media.ts (default: all of them) is read from public/media/<folder>, the
// git-ignored local copy, or from public/<folder> while the media is still checked in. A file is
// sent when the manifest doesn't have it or has another hash for it, at the same path in the
// store, with a day's max-age. The manifest is written as the uploads go, so a run that stops
// can be run again and carries on, and it's uploaded to the store as manifest.json at the end.
//
// A file in the manifest that is no longer on disk stays in the store and in the manifest unless
// --prune, which deletes it from both. --dry-run says what would be sent or deleted and changes
// nothing. --verify lists the store and checks it against the manifest, and sends nothing.
// --keep-list leaves the store's manifest.json as it is, for a branch's new media: another branch may
// have added files this checkout's manifest lacks. Upload again without it once the branch is merged.
// --jobs is how many uploads run at once (default 16).
//
// The store's token is BLOB_READ_WRITE_TOKEN, which `vercel env pull` puts in .env.local.
import { createHash } from "node:crypto";
import { createReadStream, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { del, list, put } from "@vercel/blob";

import { MEDIA_FOLDERS } from "../lib/media.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = path.join(root, "media", "manifest.json");
const MAX_AGE = 24 * 60 * 60;
const MANIFEST_MAX_AGE = 5 * 60;
/** The manifest is written after this many uploads, so a stopped run loses little. */
const SAVE_EVERY = 250;

const { values: options, positionals } = parseArgs({
  options: {
    "dry-run": { type: "boolean" },
    prune: { type: "boolean" },
    verify: { type: "boolean" },
    "keep-list": { type: "boolean" },
    jobs: { type: "string" },
  },
  allowPositionals: true,
});
const folders = positionals.length ? positionals : [...MEDIA_FOLDERS];
const unknown = folders.filter((folder) => !MEDIA_FOLDERS.includes(folder));
if (unknown.length) {
  throw new Error(`Not a media folder: ${unknown.join(", ")} (they are ${MEDIA_FOLDERS.join(", ")})`);
}
const jobs = options.jobs ? Number(options.jobs) : 16;
if (!process.env.BLOB_READ_WRITE_TOKEN) {
  throw new Error("No BLOB_READ_WRITE_TOKEN: run `vercel env pull` first.");
}

/** path in the store -> [size, the first 16 hex of its sha256] */
const readManifest = () =>
  existsSync(MANIFEST) ? new Map(Object.entries(JSON.parse(readFileSync(MANIFEST, "utf8")).files)) : new Map();

/** One entry a line, sorted, so a change to the media is a readable diff. */
const manifestText = (files) => {
  const lines = [...files.keys()]
    .sort()
    .map((file) => `    ${JSON.stringify(file)}: ${JSON.stringify(files.get(file))}`);
  return `{\n  "files": {\n${lines.join(",\n")}\n  }\n}\n`;
};

const saveManifest = (files) => writeFileSync(MANIFEST, manifestText(files));

const sourceOf = (folder) => {
  const local = path.join(root, "public", "media", folder);
  return existsSync(local) ? local : path.join(root, "public", folder);
};

const walk = (dir, prefix = "") =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith(".")) return [];
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    return entry.isDirectory() ? walk(path.join(dir, entry.name), relative) : [relative];
  });

const hashOf = (file) =>
  new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    createReadStream(file)
      .on("data", (chunk) => hash.update(chunk))
      .on("end", () => resolve(hash.digest("hex").slice(0, 16)))
      .on("error", reject);
  });

/** Runs work on each item, jobs at a time. */
const eachAtOnce = async (items, work) => {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(jobs, items.length) }, async () => {
      while (next < items.length) await work(items[next++]);
    }),
  );
};

const withRetries = async (what, attempt) => {
  for (let tries = 1; ; tries++) {
    try {
      return await attempt();
    } catch (error) {
      if (tries === 5) throw new Error(`${what}: ${error.message}`, { cause: error });
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** tries));
    }
  }
};

const verify = async (files) => {
  const stored = new Map();
  let cursor;
  do {
    const page = await withRetries("list", () => list({ cursor, limit: 1000 }));
    for (const blob of page.blobs) stored.set(blob.pathname, blob.size);
    cursor = page.cursor;
  } while (cursor);
  const missing = [...files.keys()].filter((file) => !stored.has(file));
  const wrongSize = [...files.keys()].filter(
    (file) => stored.has(file) && stored.get(file) !== files.get(file)[0],
  );
  const extra = [...stored.keys()].filter((file) => !files.has(file) && file !== "manifest.json");
  console.log(`The store has ${stored.size} files; the manifest lists ${files.size}.`);
  for (const [label, names] of [
    ["missing from the store", missing],
    ["a different size in the store", wrongSize],
    ["in the store but not the manifest", extra],
  ]) {
    if (names.length) console.log(`${names.length} ${label}, such as ${names.slice(0, 5).join(", ")}`);
  }
  if (missing.length || wrongSize.length) process.exitCode = 1;
};

const files = readManifest();
if (options.verify) {
  await verify(files);
} else {
  const found = new Map();
  for (const folder of folders) {
    const source = sourceOf(folder);
    if (!existsSync(source)) throw new Error(`No ${folder} folder at ${path.relative(root, source)}`);
    for (const file of walk(source)) found.set(`${folder}/${file}`, path.join(source, file));
  }
  console.log(`Hashing ${found.size} files...`);
  const entries = new Map();
  await eachAtOnce([...found.keys()], async (file) => {
    const local = found.get(file);
    const [{ size }, hash] = await Promise.all([stat(local), hashOf(local)]);
    entries.set(file, [size, hash]);
  });
  const changed = [...entries.keys()]
    .filter((file) => files.get(file)?.[1] !== entries.get(file)[1])
    .sort();
  const gone = [...files.keys()]
    .filter((file) => folders.includes(file.split("/")[0]) && !entries.has(file))
    .sort();
  const bytes = changed.reduce((sum, file) => sum + entries.get(file)[0], 0);
  console.log(
    `${changed.length} to send (${(bytes / 1e9).toFixed(2)} GB), ${gone.length} gone from disk` +
      (gone.length && !options.prune ? " (kept: --prune deletes them)" : ""),
  );
  if (options["dry-run"]) {
    for (const file of changed.slice(0, 20)) console.log(`  send ${file}`);
    if (options.prune) for (const file of gone.slice(0, 20)) console.log(`  delete ${file}`);
  } else {
    await mkdir(path.dirname(MANIFEST), { recursive: true });
    let sent = 0;
    await eachAtOnce(changed, async (file) => {
      const body = await readFile(found.get(file));
      await withRetries(file, () =>
        put(file, body, {
          access: "public",
          addRandomSuffix: false,
          allowOverwrite: true,
          cacheControlMaxAge: MAX_AGE,
        }),
      );
      files.set(file, entries.get(file));
      if (++sent % SAVE_EVERY === 0) {
        saveManifest(files);
        console.log(`  ${sent} of ${changed.length}`);
      }
    });
    if (options.prune && gone.length) {
      for (let i = 0; i < gone.length; i += 500) {
        const batch = gone.slice(i, i + 500);
        await withRetries("delete", () => del(batch));
        for (const file of batch) files.delete(file);
      }
    }
    saveManifest(files);
    if (!options["keep-list"]) await withRetries("manifest.json", () =>
      put("manifest.json", readFileSync(MANIFEST), {
        access: "public",
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: MANIFEST_MAX_AGE,
        contentType: "application/json",
      }),
    );
    console.log(`Sent ${sent}${options.prune ? `, deleted ${gone.length}` : ""}. The manifest lists ${files.size} files.`);
  }
}
