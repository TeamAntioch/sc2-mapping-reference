// Heroes of the Storm's doodad models as the site shows them: what each looks like, written from
// renders of it (looks.json), and where its pictures are. An entry is a family: every model whose
// name is the same less its _00, _01 number, which the Editor would call one doodad's variations.
//
// scripts/build-search-index.mjs and scripts/import-hots-doodads.mjs import this file as it is
// (Node strips its types), so it imports only packages and its own JSON, never through the @/
// alias, which plain Node can't resolve.

import type { DoodadSearchSources } from "@team-antioch/sc2-asset-catalog/catalog/doodad-search.js";
import type { DoodadDescription } from "@team-antioch/sc2-asset-catalog/catalog/doodad-catalog.js";

import looks from "./looks.json" with { type: "json" };

/** Where this site serves the pictures (mediaFolderUrl("hots-doodads") in lib/media.ts, written out
 * because this file can't import it). */
export const HOTS_DOODAD_MEDIA_BASE = "/media/hots-doodads";

export type HotsDoodadModel = {
  /** The model's path in Heroes of the Storm's data. */
  readonly file: string;
  /** What sets it apart from the family's others. */
  readonly note?: string;
};

/** A family's look, in the StarCraft II doodads' own fields, with its models. */
export type HotsDoodadLook = DoodadDescription & {
  /** What the picture doesn't show, or shows wrongly. */
  readonly problems?: readonly string[];
  readonly models: readonly HotsDoodadModel[];
};

/** Every described family, by id (`storm_doodad_sczion_civilian`). */
export const hotsDoodadLooks: Readonly<Record<string, HotsDoodadLook>> =
  looks as Record<string, HotsDoodadLook>;

/** A family's name: its id less the prefix every one has, in words (`Sczion Civilian`). */
export const hotsDoodadName = (id: string): string =>
  id
    .replace(/^storm_doodad_/, "")
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

/** A model's picture in the media's hots-doodads folder, without an extension: `<family>/<model>`. */
export const hotsDoodadPicture = (id: string, file: string): string =>
  `${id}/${file.replace(/^.*\//, "").replace(/\.m3$/i, "")}`;

/** The families as the Doodad Finder's sources, so its cards, keyword search and Jev wording are the
 * StarCraft II doodads'. */
export function hotsDoodadSources(root: string): DoodadSearchSources {
  return {
    root,
    terrainObjects: {},
    doodads: Object.fromEntries(
      Object.entries(hotsDoodadLooks).map(([id, look]) => {
        const { problems: _problems, models, ...description } = look;
        const notes = models.flatMap(({ note }) => note ?? []);
        return [
          id,
          {
            name: hotsDoodadName(id),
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
  Object.entries(hotsDoodadLooks)
    .map(([id, look]) => ({
      id,
      name: hotsDoodadName(id),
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
