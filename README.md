# StarCraft 2 Mapping Reference

A browsable reference for people making StarCraft II maps. It shows pictures of
what the Map Editor has to offer, so you can see an asset before you hunt for it
in the Editor's lists:

- **Cliffs**: every cliff type.
- **Doodads**: every doodad, with a plain-words search.
- **Tilesets**: every tileset.
- **Terrain**: 1,735 terrain scenes, with descriptions the filter also searches.
- **Maps**: 165 sample maps to download, most from the Weekly Terraining Exercises.
- **Sets**: the cinematic sets Blizzard's campaign cutscenes are filmed in, with
  a plain-words search.

Live site: see the repository's "About" link. Source:
<https://github.com/TeamAntioch/sc2-mapping-reference>.

## Features

- **Galleries** of thumbnails that open full size in a lightbox
  ([PhotoSwipe](https://photoswipe.com/)).
- **Name filter** on every gallery: type words, separated by commas, to narrow it.
- **Plain-words doodad search.** On the Doodads page, ask for what you mean ("a
  ruined stone wall", "something glowing") and get doodads whose descriptions fit,
  even if the name doesn't contain your words.
  - *Exact matches* (the name contains your text) are listed first; *semantic
    matches* follow.
  - Two checkboxes turn either kind off, and a *semantic certainty* slider
    (Very strict to Very loose) sets how good a semantic match has to be. When it
    leaves nothing, the page says so and offers the weaker matches for that search.
  - These settings are kept in your browser's `localStorage`.
- **Plain-words set search.** On the Sets page, describe the place your scene is
  in ("the bridge of a small starship", "a jungle clearing at night") and get the
  cutscene sets whose looks fit. It works as the doodad search does (exact
  matches first, the same checkboxes and certainty slider), and the kind chips
  (room, exterior, space, props, effects) narrow it to those kinds.
- **A page for each set**: its look, facets, what it could stand in for, the
  places in it, how sure the look is and what is wrong with its pictures, and the
  Cutscene Editor files it is in; then each picture (a Blender render) beside the
  same view filmed in game, and the set's plan and overview, in the lightbox.
- **Effects, filmed in game.** The Effects page lists the game's 1,313 effect
  models (`Assets/Effects`), each filmed in the game on a Marine. Describe what you
  want ("a purple psionic blast", "burning ground") and the effects whose looks fit
  come first, as in the set search, with kind chips (burst, beam, aura, ...).
  Opening one shows its clip looping, its key frames (the recording's frames with
  most on screen, and stills of its birth, stand, moving host and destroy), what it
  looks like, and its model path to copy. `#<path>` links to an opened effect.
- **Heroes of the Storm's effects.** The HotS Effects page does the same for 2,672
  of Heroes of the Storm's default-skin effect models, each loaded into StarCraft II
  unchanged and filmed there the same way. Its "How do I use these?" dialog says how
  to get one into a map: extracting the `.m3` and its textures, importing them, and
  making a Model and an actor.
- **Heroes of the Storm's doodads.** The HotS Doodads page shows 6,037 of Heroes of
  the Storm's doodad models, one tile for each of 2,014 families, searched in plain
  words as the doodads are. Opening one shows each variation rendered from four sides, what
  its picture gets wrong, and its model path to copy. `#<id>` links to an opened one.
- **Units, filmed in game.** The Units page has 908 of the game's army
  units, heroes and structures, searched by what they look like and do ("a rusty
  scrap-built tank", "a building that shoots"), with chips for kind and race. A unit is
  listed once, in the Skin or Form that fits the search best. Its page has a clip and
  three stills of each Skin and Form, what the game's data says of it, and its ids to
  copy; `/units/SiegeTank#SiegeTankSieged` links to a Form or Skin.
- **Doodad palette.** Collect doodads in a side panel while you browse, so you
  have a shortlist to build from. It is also kept in `localStorage`.
- A sci-fi console look, built with Tailwind CSS.

## Running it locally

You need **Node.js 22.18+, 24 or 26+** (the even-numbered releases; Vitest
skips 23 and 25) and **pnpm 12.18.0** (the repo pins it in
`packageManager`; with [Corepack](https://nodejs.org/api/corepack.html) enabled,
`pnpm` picks the right version itself).

```bash
pnpm install
pnpm dev
```

Open <http://localhost:3000>. The galleries work straight away.

The plain-words doodad and set searches need their index first. Build it once (about 40 s,
and it downloads the embeddings model the first time):

```bash
pnpm build-search-index
```

Without `.search/` the Doodads and Sets pages still work with the name filter,
but the semantic matches don't appear.

Other commands:

| Command                   | What it does                                      |
| ------------------------- | ------------------------------------------------- |
| `pnpm dev`                | Start the dev server                              |
| `pnpm build`              | Build the search index, then the production build |
| `pnpm start`              | Serve the production build                        |
| `pnpm lint`               | Run ESLint                                        |
| `pnpm test`               | Run the tests (Vitest)                            |
| `pnpm build-search-index` | Build only `.search/`                             |

`pnpm-workspace.yaml` holds pnpm's settings for the repo (a flat `node_modules`,
and which dependencies may run install scripts). Use pnpm, not npm or yarn.

## Environment variables

All of them are optional. Put them in `.env.local` (git-ignored) to set them
locally. Without any, the app runs, and the doodad and set searches work without
Jev ranking or limits.

| Variable                                      | What it does                                                                                                                              |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `TYPESAFE_API_KEY`                            | Lets the search call Jev, the model that grades how well each candidate doodad fits an ask (about $0.0013 an ask). Without it, results come in the narrowing's order. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN`        | An [Upstash Redis](https://upstash.com/) REST endpoint, where the limits below are kept. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` work too. Without Redis there is no rate limit and Jev isn't called. |
| `DOODAD_SEARCH_RATE_LIMIT`                    | Asks a minute one IP may make, of the doodad and set searches together. Default `20`.                                                     |
| `MEDIA_ORIGIN`                                | The media Blob store's public URL, where `/media/...` is rewritten to. Without it, `/media` is only served from a local copy in `public/media/`. |
| `BLOB_READ_WRITE_TOKEN`                       | The media store's token, for `pnpm upload-media` only. Set on the project when the store was connected; `vercel env pull` gets it. |
| `DOODAD_SEARCH_DAILY_BUDGET`                  | US dollars Jev may spend per UTC day, on both searches together. Default `1`. Once spent, results come in the narrowing's order until midnight UTC. |

Jev is only called when both `TYPESAFE_API_KEY` and Redis are set. Changing a
limit takes a restart or redeploy.

## How the data is built

**Media.** The pictures, clips, maps and mods below are served from a public
Vercel Blob store (`sc2-mapping-reference-media`), at `/media/<folder>/...` on
this site through a fallback rewrite in `next.config.mjs`
([docs/media-cdn.md](docs/media-cdn.md)). They are still checked in under
`public/<folder>` too, for now. After adding or changing any, run
`pnpm upload-media` (it needs `BLOB_READ_WRITE_TOKEN`: `vercel env pull`) and
commit `media/manifest.json`, the list of what the store holds, which the build
checks against. `pnpm upload-media --dry-run` says what it would send, and
`--verify` checks the store against the manifest. A copy in `public/media/`
(git-ignored) is served locally before the store.

**Galleries.** Each gallery is a folder of pictures in `public/` (`cliffs`,
`doodads`, `tilesets`, `terrain`), a thumbnail (`*_tn.jpg`) beside each full-size
picture, and a list in the matching `app/(gallery)/<name>/<name>-list.ts`. The
pictures are screenshots and the lists are checked in; no script in this repo
generates them. To add an asset, add its two pictures and a list entry
(`name`, `url`, `tags`).

The terrain scenes are Scbroodsc2's collection, with names, descriptions and numbers from the
[SC2Mapster Asset Explorer](https://asset-explorer.sc2arcade.com/terrain-gallery.html);
two are animated AVIFs with still thumbnails. Each terrain entry also has its `description`, `width` and `height`.

**Maps.** `public/maps/` holds each sample map (`.SC2Map`), its picture and
thumbnails, and the mods two of them need. Their list is
`app/(gallery)/maps/map-list.ts`. Six maps have the description of the terrain scene
that shows them; the others' were written for this site from their pictures.

**Sets.** The sets' pictures are in `public/sets/<set id>/` (`card/<n>.jpg`, its
in-game frame `card/<n>-game.jpg`, `plan.jpg` and `overview.jpg`, each with a
`_tn` thumbnail), and their looks come from `@team-antioch/sc2-asset-catalog`'s
`data/set-looks.json`. The Sets page and each set's page are built from the looks
at build time, with the pictures served from this site.

**Effects.** The effects' media are in `public/effects/`, at each model's path
under `Assets/Effects` (`Protoss/Blink/Blink.jpg` and its `_tn`, `.mp4` and
`-frames.jpg` strip of key frames), with `media.json` naming each strip's frames.
`scripts/import-effects.mjs <tour folder>` makes them from sc2-adjutant's effect
tour. Their names and looks come from `@team-antioch/sc2-asset-catalog`'s
`data/effect-looks.json`.

**HotS effects.** Laid out the same way in `public/hots-effects/`, from the HotS
effect tour, with its looks from `@team-antioch/sc2-hots-effects`. As with the SC2
tour, the clips are trimmed to the action first with sc2-adjutant's
`effect-tour recut`. The tour's batch 16 stopped after 105 effects, so its last
14 come from a catch-up batch, and `--clips-only` leaves out the two effects that
were never filmed:

```sh
T=~/repos/sc2-research/downloads/hots-effects-tour
# in sc2-adjutant:
npm run effect-tour -- recut $T/default-skins $T/default-skins-recut
npm run effect-tour -- recut $T/batch-16-catchup $T/batch-16-catchup-recut
# here:
node scripts/import-effects.mjs --out public/hots-effects --clips-only \
  $T/default-skins-recut $T/batch-16-catchup-recut/batch-01
```

388 missiles and ribbon models were filmed again on 2026-11-28, moved fast so their
trails show. Run this after the command above, which replaces the whole folder:

```sh
node scripts/import-effects.mjs --out public/hots-effects --clips-only --merge \
  ~/repos/sc2-research/downloads/hots-effects-tour/missiles-refilm
```

Six of those were filmed badly and filmed again on 2026-11-29, four of them attached at the
Marine's origin because they were hidden inside it. Run this last:

```sh
node scripts/import-effects.mjs --out public/hots-effects --clips-only --merge \
  ~/repos/sc2-research/downloads/hots-effects-tour/missiles-bad6
```

`Storm_FX_Guldan_Base_DemonicCircle_Cast_B` draws nothing in either fast-move recording, so its
media and its entry in `media.json` are the first tour's, put back from git (`7ba0566d`).

**HotS doodads.** Heroes of the Storm's `storm_doodad_*` models, one tile per
Doodad Family (every model with the same name less its `_00` number): 2,014
families, 6,037 of the game's 6,114 models. The other 77 have nothing to show. The
looks come from sc2-asset-catalog's `@team-antioch/sc2-hots-doodads`: the fields of
its doodad descriptions, a `name`, `problems` (what the picture gets wrong) and each model's
path with a note on what sets it apart. As with the catalog, a look never names a
hero, a place or a game. To add families, or picture them again:

1. Extract the models and the textures they name from HotS's storage, into a
   folder outside every repo. The files are Blizzard's and are never committed:
   only pictures and words are published.
2. Render each model from four sides in the
   [WhiteoutFlakes](https://github.com/FernandoS27/WhiteoutFlakes) viewer, its
   textures beside it, on the plain colour the import script names, as
   `<model>_a0.webp` to `_a3.webp` cropped to the model. Render at 2048 px with the
   viewer's `OrbitFitMargin` cut until the model fills the frame, or a small one
   comes out with hard edges. Check the viewer's dark tones first: a build that
   resizes its window to a surface without sRGB draws them in bands. A ground decal
   or a sky doesn't render, so put its texture in a second folder as `<model>.png`.
   The viewer aims at the box around everything a model ever does, so a bird that
   flies off comes out as a speck. In a copy of the model, give the model's box
   (`MODL`) the values of the box of the clip you shoot (`SEQS`). If a model shows
   nothing, try its other clips (`--list-clips`) and moments.
3. Write the looks from the pictures at full size, in the package, and move this
   site to its new version once it's published.
4. `node scripts/import-hots-doodads.mjs [--missing | --thumbnails] <renders>
   [<textures>]` makes the pictures in `public/media/hots-doodads/` (git-ignored), then
   `pnpm upload-media hots-doodads` sends them. These pictures are only in the
   Blob store, not in `public/`. Commit `media/manifest.json`.
5. Look at the new thumbnails. The renders are lit from behind, so the script shows
   the side a model faces the camera on, not the brightest. Add one it gets wrong to
   `scripts/hots-doodad-fronts.json`, by family or model: to `sides` with the side to
   show (0 to 3), or to `noFront` if it looks alike all round. `--thumbnails` then
   makes the `_tn.jpg` files again without the four-side pictures.

**Search index.** `pnpm build-search-index` (run by `pnpm build`) runs
`scripts/build-search-index.mjs`, which writes `.search/` (git-ignored), laid out as
`lib/search-index/layout.ts` says:

1. copies the shipped doodad descriptions, "Doodad Uses", set looks and effect looks out of
   [`@team-antioch/sc2-asset-catalog`](https://github.com/TeamAntioch/sc2-asset-catalog),
   the HotS effect looks out of `@team-antioch/sc2-hots-effects` and the HotS doodad
   looks out of `@team-antioch/sc2-hots-doodads`;
2. extracts the catalog's fields (names, packages, categories, tilesets) from
   SC2Mapster's SC2GameData, listing the gallery from the doodads in
   `media/manifest.json` so the catalog matches the pictures being served;
3. downloads the gte-small embeddings model;
4. embeds every doodad, set and effect card (StarCraft II's and HotS's), so a
   request only has to embed its own ask. It stops if the manifest has no
   pictures for a set in `sets/`, no picture for an effect in `effects/` or
   `hots-effects/`, or is missing one of a HotS doodad's in `hots-doodads/`.

At run time `GET /api/doodad-search?q=<ask>` reads only `.search/`. It narrows
candidates by keyword and embeddings
([`@team-antioch/sc2-doodad-finder`](https://github.com/TeamAntioch/sc2-asset-catalog)),
then has Jev grade them when the key and budget allow.

`GET /api/set-search?q=<ask>` does the same for sets with
[`@team-antioch/sc2-set-finder`](https://github.com/TeamAntioch/sc2-asset-catalog),
cut to the best 24; `&kind=room,exterior` keeps only those kinds.
`GET /api/effect-search?q=<ask>` does it for effects with
[`@team-antioch/sc2-effect-finder`](https://github.com/TeamAntioch/sc2-asset-catalog),
cut to the best 30, with `&kind=burst,beam`, and
`GET /api/hots-effect-search?q=<ask>` the same for the HotS effects.
`GET /api/hots-doodad-search?q=<ask>` searches the HotS doodads as
`/api/doodad-search` does StarCraft II's. The routes
translate asks in other languages first (with `VERCEL_API_GATEWAY_KEY`), and
share one per-IP rate limit and one daily Jev budget. `?warm` loads any
search without asking anything. `next.config.mjs` ships each route's part of
`.search/` and ONNX Runtime's Linux addon with it, for Vercel.

## Deploying

The project is set up for [Vercel](https://vercel.com/). Set the environment
variables above in the project settings; `pnpm build` does the rest.

### Analytics

The site sends page views and a few custom events to
[Vercel Web Analytics](https://vercel.com/docs/analytics) (`@vercel/analytics`,
no cookies). Turn it on in the project's **Analytics** tab; until then nothing is
collected. Custom events need the Pro plan. `lib/analytics.ts` sends them, each
with two properties, `item` (what was acted on) and `page`:

| Event | `item` | Sent when |
| --- | --- | --- |
| `Search` | the words searched | a search answers. `page` adds the kind chips picked, e.g. `sets (room)` |
| `Search: no results` | the words searched | as well as `Search`, when nothing was listed |
| `Search: show weaker matches` | the words searched | "Show them anyway" is clicked after the certainty cutoff hid every match. `page` as for `Search` |
| `Download map`, `Download mod` | the file name | a Maps download link is clicked |
| `Palette add`, `Palette remove` | the doodad's name | a ☆/★ is clicked |
| `Palette open`, `Palette close` | how many doodads it holds | the palette is opened or closed |
| `Setting: thumbnail size`, `Setting: semantic certainty` | the step's label | a slider stops for a second |
| `Setting: exact matches`, `Setting: semantic matches` | `on` or `off` | a checkbox changes |

Searches are recorded as typed, cut to 255 characters.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License and credits

The code is released under the [MIT License](LICENSE).

The licence covers the code only:

- The doodad descriptions are © their authors under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), from
  sc2-asset-catalog.
- The terrain scenes and sample maps are their authors', collected by Scbroodsc2
  ([source](https://dist.sc2arcade.com/projects/scbroodsc2@terrain/)). The scenes'
  names and descriptions are from the
  [SC2Mapster Asset Explorer](https://asset-explorer.sc2arcade.com/terrain-gallery.html),
  by [Talv](https://github.com/Talv).
- The cliff, doodad and tileset pictures are from Scbroodsc2's
  [All Doodads](https://www.curseforge.com/sc2/assets/all-doodads)
  ([source](https://dist.sc2arcade.com/projects/scbroodsc2@all-doodads/)).
- These and the other gallery pictures are screenshots of Blizzard Entertainment's
  assets, kept for reference. StarCraft is a trademark of Blizzard
  Entertainment, and this site is not affiliated with it.
