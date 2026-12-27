// The Units as the site shows them (GLOSSARY.md): the catalog's unit looks, gathered under the Unit
// each belongs to, with the game's facts scripts/build-search-index.mjs read from SC2GameData. The
// pages read them when they are built; only server code imports this.

import { readFileSync } from "node:fs";

import type {
  UnitFacts,
  UnitKind,
  UnitRace,
} from "@team-antioch/sc2-asset-catalog/catalog/extract-units.js";
import {
  readSameUnitLooks,
  readUnitLooks,
  type UnitLook,
  unitOfLookKey,
} from "@team-antioch/sc2-asset-catalog/catalog/unit-looks.js";

import { SEARCH_INDEX } from "@/lib/search-index/layout";

/** One look of a Unit: a Form of it, in a Skin or its default look. */
export type ShownLook = {
  /** The look's key, which its media folder and the page's address use. */
  readonly key: string;
  /** The media folder its clip and stills are in: its own, or that of the look it is drawn the same as. */
  readonly media: string;
  /** The Form's unit id: the Unit's own, or `SiegeTankSieged`. */
  readonly form: string;
  readonly formLabel: string;
  /** The Skin's id; none for the default look. */
  readonly skin?: string;
  readonly skinLabel: string;
  readonly look: UnitLook;
  readonly facts: UnitFacts;
};

export type ShownUnit = {
  readonly id: string;
  readonly name: string;
  readonly kind: UnitKind;
  readonly race: UnitRace;
  /** The SC2GameData package that defines it. */
  readonly home: string;
  /** Its looks, its own default look first, then by Form. */
  readonly looks: readonly ShownLook[];
};

/** An id's words: `SiegeTankSieged` is Siege, Tank, Sieged. */
export const idWords = (id: string): string[] =>
  id
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(" ");

/** What tells a Form from the Unit's others: the words of its id they don't all share, `Normal` when it has none. */
export function formLabel(form: string, forms: readonly string[]): string {
  if (forms.length < 2) return "Normal";
  const shared = idWords(form).filter((word) =>
    forms.every((other) => idWords(other).includes(word)),
  );
  return idWords(form).filter((word) => !shared.includes(word)).join(" ") || "Normal";
}

/** The looks gathered under their Units, by name. */
export function gatherUnits(
  looks: ReadonlyMap<string, UnitLook>,
  facts: Readonly<Record<string, UnitFacts>>,
  same: ReadonlyMap<string, string> = new Map(),
): ShownUnit[] {
  const byUnit = new Map<string, string[]>();
  for (const key of looks.keys()) {
    const unit = facts[key]?.unit;
    if (!unit) throw new Error(`No facts for the unit look ${key}: run \`pnpm build-search-index\``);
    byUnit.set(unit, [...(byUnit.get(unit) ?? []), key]);
  }
  return [...byUnit]
    .map(([id, keys]): ShownUnit => {
      const forms = [...new Set(keys.map((key) => unitOfLookKey(key).unit))].sort(
        (a, b) => Number(b === id) - Number(a === id) || a.localeCompare(b),
      );
      const shown = keys
        .map((key): ShownLook => {
          const { unit: form, skin } = unitOfLookKey(key);
          return {
            key,
            media: same.get(key) ?? key,
            form,
            formLabel: formLabel(form, forms),
            ...(skin ? { skin } : {}),
            skinLabel: skin ? (facts[key]!.skinName ?? idWords(skin).join(" ")) : "Default",
            look: looks.get(key)!,
            facts: facts[key]!,
          };
        })
        .sort(
          (a, b) =>
            forms.indexOf(a.form) - forms.indexOf(b.form) ||
            (a.skin ?? "").localeCompare(b.skin ?? ""),
        );
      const { name, kind, race, home } = shown[0]!.facts;
      return { id, name, kind, race, home, looks: shown };
    })
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

/** The facts the build read from SC2GameData, by look key. */
export function readUnitFacts(): Record<string, UnitFacts> {
  try {
    return JSON.parse(readFileSync(SEARCH_INDEX.unitFacts(), "utf8")) as Record<string, UnitFacts>;
  } catch (error) {
    throw new Error("The units need their facts: run `pnpm build-search-index`", { cause: error });
  }
}

let units: ShownUnit[] | undefined;
/** Every published Unit, by name. */
export const publishedUnits = (): readonly ShownUnit[] =>
  (units ??= gatherUnits(readUnitLooks(), readUnitFacts(), readSameUnitLooks()));

export const publishedUnit = (id: string): ShownUnit | undefined =>
  publishedUnits().find((unit) => unit.id === id);
