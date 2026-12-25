import type {
  UnitKind,
  UnitRace,
} from "@team-antioch/sc2-asset-catalog/catalog/extract-units.js";

/** What each Kind of Unit is, for its chip's title. */
export const KIND_WORDS: Readonly<Record<UnitKind, string>> = {
  army: "Soldiers, creatures, vehicles, ships and critters",
  hero: "Named characters and one-of-a-kind machines",
  structure: "Buildings, towers and defences",
};

/** Who each Race takes in, for its chip's title. */
export const RACE_WORDS: Readonly<Record<UnitRace, string>> = {
  terran: "Terran",
  protoss: "Protoss, of every faction",
  zerg: "Zerg, infested and primal",
  other: "Hybrids, Xel'Naga and critters",
};

/** The Units a map gets with no campaign or co-op dependency. */
const MELEE = /^mods\/(core|liberty|swarm|void)\.sc2mod$/;
const HOME_NAMES: Readonly<Record<string, string>> = {
  "campaigns/liberty.sc2campaign": "Wings of Liberty campaign",
  "campaigns/swarm.sc2campaign": "Heart of the Swarm campaign",
  "campaigns/void.sc2campaign": "Legacy of the Void campaign",
  "mods/novastoryassets.sc2mod": "Nova Covert Ops",
};
/** The co-op mod, and the packages some of its commanders have of their own. */
const COOP = /^mods\/starcoop\//;
/** Where a Unit comes from, as its page and tile say it. */
export const homeText = (home: string): string =>
  MELEE.test(home) ? "Melee" : COOP.test(home) ? "Co-op Missions" : (HOME_NAMES[home] ?? home);

/** A look as the gallery's tile shows it. */
export type TileLook = {
  /** Which look it is ("Sieged, Mira's Marauders"); empty for the Unit's own. */
  readonly label: string;
  readonly look: string;
  readonly facets: readonly string[];
  readonly thumbnail: string;
};

/** What the gallery shows of a Unit, and its name matches need. */
export type UnitSummary = {
  readonly id: string;
  readonly name: string;
  /** Whether another Unit has its name (the two Kerrigans), so its tile gives its id as well. */
  readonly sharesName: boolean;
  readonly kind: UnitKind;
  readonly race: UnitRace;
  readonly home: string;
  /** Its ids and Skins' names, which the search box's name matches read too. */
  readonly description: string;
  /** The key of the look its tile shows when no search picked another. */
  readonly own: string;
  readonly looks: Readonly<Record<string, TileLook>>;
};

/** How many facets a Unit's tile shows. */
export const CARD_FACETS = 5;
