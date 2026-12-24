// Heroes of the Storm's doodad models as the site shows them: what each looks like, written from
// renders of it (@team-antioch/sc2-hots-doodads), and where its pictures are. The pages read the looks
// from the package when they are built; the search reads their copy in .search/. An entry is a family: every model whose name is the same less its _00, _01 number,
// which the Editor would call one doodad's variations.
//
// scripts/build-search-index.mjs and scripts/import-hots-doodads.mjs import this file as it is
// (Node strips its types), so it imports only packages, never through the @/ alias, which plain
// Node can't resolve.

import type { DoodadSearchSources } from "@team-antioch/sc2-asset-catalog/catalog/doodad-search.js";
import {
  type HotsDoodadLook,
  type HotsDoodadModel,
  readHotsDoodadLooks,
} from "@team-antioch/sc2-hots-doodads";

/** Where this site serves the pictures (mediaFolderUrl("hots-doodads") in lib/media.ts, written out
 * because this file can't import it). */
export const HOTS_DOODAD_MEDIA_BASE = "/media/hots-doodads";

let looks: ReadonlyMap<string, HotsDoodadLook> | undefined;
/** Every published family's look, by id (`storm_doodad_sczion_civilian`), from the package. */
export const publishedHotsDoodadLooks = (): ReadonlyMap<string, HotsDoodadLook> =>
  (looks ??= readHotsDoodadLooks());

/** A model's picture in the media's hots-doodads folder, without an extension: `<family>/<model>`. */
export const hotsDoodadPicture = (id: string, file: string): string =>
  `${id}/${file.replace(/^.*\//, "").replace(/\.m3$/i, "")}`;

/** The families of `looks` as the Doodad Finder's sources, so its cards, keyword search and Jev wording are the
 * StarCraft II doodads'. */
export function hotsDoodadSources(
  root: string,
  looks: ReadonlyMap<string, HotsDoodadLook>,
): DoodadSearchSources {
  return {
    root,
    terrainObjects: {},
    doodads: Object.fromEntries(
      [...looks].map(([id, look]) => {
        const { name, problems: _problems, models, ...description } = look;
        const notes = models.flatMap(({ note }) => note ?? []);
        return [
          id,
          {
            name,
            variations: models.length,
            // Card text beyond the look: what the variations are, as the Doodad Uses are listed.
            uses: notes.map((use) => ({ use, from: "variation" })),
            description,
          },
        ];
      }),
    ),
  };
}

/** What the gallery shows of a family. */
export type HotsDoodadSummary = {
  readonly id: string;
  readonly name: string;
  readonly look: string;
  readonly kind: string;
  readonly size: string;
  readonly role: string;
  readonly state?: string;
  /** Its stories and biomes, less `any`. */
  readonly facets: readonly string[];
  readonly problems: readonly string[];
  readonly models: readonly (HotsDoodadModel & { readonly picture: string })[];
};

/** Every published family, by name, as the page shows it. */
export const publishedHotsDoodads = (): HotsDoodadSummary[] =>
  [...publishedHotsDoodadLooks()]
    .map(([id, look]) => ({
      id,
      name: look.name,
      look: look.look,
      kind: look.kind,
      size: look.size,
      role: look.role,
      ...(look.state ? { state: look.state } : {}),
      facets: [...new Set([...look.story, ...look.biome])].filter((facet) => facet !== "any"),
      problems: look.problems ?? [],
      models: look.models.map((model) => ({
        ...model,
        picture: `${HOTS_DOODAD_MEDIA_BASE}/${hotsDoodadPicture(id, model.file)}`,
      })),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
