import cliffs from "@/app/(gallery)/cliffs/cliff-list";
import doodads from "@/app/(gallery)/doodads/doodad-list";
import maps from "@/app/(gallery)/maps/map-list";
import terrain from "@/app/(gallery)/terrain/terrain-list";
import tilesets from "@/app/(gallery)/tilesets/tileset-list";
import { GalleryLink } from "@/app/components/gallery-link";
import { getMediumUrl } from "@/lib/get-thumbnail-url";
import { mediaUrl } from "@/lib/media";
import {
  publishedEffects,
  publishedHotsEffects,
} from "@/lib/effect-search/effects";
import { publishedHotsDoodads } from "@/lib/hots-doodad-search/doodads";
import { publishedSets } from "@/lib/set-search/sets";
import { UNIT_THUMBNAIL, unitMediaUrl } from "@/lib/unit-search/media";
import { publishedUnit, publishedUnits } from "@/lib/unit-search/units";

const sets = publishedSets();
const firstSetPicture = sets[0].pictures[0] ?? sets[0].views[0];
const effects = publishedEffects();
const hotsEffects = publishedHotsEffects();
const hotsDoodads = publishedHotsDoodads();
/** The family on the home page's card. */
const hotsDoodadCard =
  hotsDoodads.find(({ id }) => id === "storm_doodad_sczion_civilian") ??
  hotsDoodads[0];
const units = publishedUnits();
/** The Unit on the home page's card. */
const unitCard = publishedUnit("SiegeTank") ?? units[0];

const sections: {
  name: string;
  url: string;
  imageUrl: string;
  /** Effects have no medium thumbnails until their next import, so their card uses the full size. */
  mediumUrl?: string;
  count: number;
}[] = [
  {
    imageUrl: mediaUrl("cliffs", cliffs[0].url),
    mediumUrl: mediaUrl("cliffs", getMediumUrl(cliffs[0].url)),
    name: "Cliffs",
    count: cliffs.length,
    url: "/cliffs",
  },
  {
    imageUrl: mediaUrl("doodads", doodads[0].url),
    mediumUrl: mediaUrl("doodads", getMediumUrl(doodads[0].url)),
    name: "Doodads",
    count: doodads.length,
    url: "/doodads",
  },
  {
    imageUrl: effects[0].picture.url,
    name: "Effects",
    count: effects.length,
    url: "/effects",
  },
  {
    imageUrl: `${hotsDoodadCard.models[0].picture}_tn.jpg`,
    name: "HotS Doodads",
    count: hotsDoodads.length,
    url: "/hots-doodads",
  },
  {
    imageUrl: hotsEffects[0].picture.url,
    name: "HotS Effects",
    count: hotsEffects.length,
    url: "/hots-effects",
  },
  {
    imageUrl: mediaUrl("tilesets", tilesets[0].url),
    mediumUrl: mediaUrl("tilesets", getMediumUrl(tilesets[0].url)),
    name: "Tilesets",
    count: tilesets.length,
    url: "/tilesets",
  },
  {
    imageUrl: mediaUrl("terrain", terrain[0].url),
    mediumUrl: mediaUrl("terrain", getMediumUrl(terrain[0].url)),
    name: "Terrain",
    count: terrain.length,
    url: "/terrain",
  },
  {
    imageUrl: mediaUrl("maps", maps[0].url),
    mediumUrl: mediaUrl("maps", getMediumUrl(maps[0].url)),
    name: "Maps",
    count: maps.length,
    url: "/maps",
  },
  {
    imageUrl: firstSetPicture.url,
    mediumUrl: getMediumUrl(firstSetPicture.url),
    name: "Sets",
    count: sets.length,
    url: "/sets",
  },
  {
    imageUrl: unitMediaUrl(unitCard.looks[0].media, UNIT_THUMBNAIL),
    name: "Units",
    count: units.length,
    url: "/units",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <header className="mb-10">
        <p className="mb-3 font-display text-xs uppercase tracking-[0.3em] text-cyan-400/80">
          <span aria-hidden>◆ </span>StarCraft II Editor
        </p>
        <h1 className="font-display text-4xl font-bold uppercase tracking-[0.08em] text-cyan-50 sm:text-5xl">
          Mapping Reference
        </h1>
        <p className="mt-3 max-w-xl text-slate-400">
          Browse every cliff, doodad, effect and tileset, the game&apos;s units
          in their skins, terrain scenes and sample maps to download, the
          campaign&apos;s cutscene sets and Heroes of the Storm&apos;s doodads
          and effects, and search units, doodads, sets and effects in plain
          words.
        </p>
        <div className="mt-6 h-px max-w-md bg-linear-to-r from-cyan-400/70 to-transparent" />
      </header>
      <section className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {sections.map((section) => (
          <GalleryLink
            key={section.name}
            name={section.name}
            imageUrl={section.imageUrl}
            mediumUrl={section.mediumUrl}
            url={section.url}
            count={section.count}
          />
        ))}
      </section>
    </main>
  );
}
