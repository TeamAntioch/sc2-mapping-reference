import type { Metadata } from "next";

import {
  UNIT_KINDS,
  UNIT_RACES,
} from "@team-antioch/sc2-asset-catalog/catalog/extract-units.js";

import { UnitGallery } from "@/app/(gallery)/units/unit-gallery";
import {
  CARD_FACETS,
  homeText,
  type UnitSummary,
} from "@/app/(gallery)/units/unit-words";
import { UNIT_THUMBNAIL, unitMediaUrl } from "@/lib/unit-search/media";
import { publishedUnits, type ShownLook } from "@/lib/unit-search/units";

export const metadata: Metadata = {
  title: "Units · StarCraft 2 Mapping Reference",
  description:
    "The game's units, heroes and structures in their Skins and Forms, each filmed in the game, with a plain-words search.",
  // Only the pilot's Units are here: not in the navigation, nor in search engines, until the rest are.
  robots: { index: false },
};

/** Which of its Unit's looks a look is; empty for the Unit's own. */
const lookLabel = (look: ShownLook, unit: string): string =>
  [
    ...(look.form !== unit ? [look.formLabel] : []),
    ...(look.skin ? [look.skinLabel] : []),
  ].join(", ");

const UnitsPage: React.FC = () => {
  const published = publishedUnits();
  const units = published.map(
    (unit): UnitSummary => ({
      id: unit.id,
      name: unit.name,
      sharesName: published.some(({ id, name }) => name === unit.name && id !== unit.id),
      kind: unit.kind,
      race: unit.race,
      home: homeText(unit.home),
      description: [
        ...new Set(
          unit.looks.flatMap(({ form, skin, skinLabel }) => [
            form,
            ...(skin ? [skin, skinLabel] : []),
          ]),
        ),
      ].join("\n"),
      own: unit.looks[0]!.key,
      looks: Object.fromEntries(
        unit.looks.map((look) => [
          look.key,
          {
            label: lookLabel(look, unit.id),
            look: look.look.look,
            facets: look.look.facets.slice(0, CARD_FACETS),
            thumbnail: unitMediaUrl(look.key, UNIT_THUMBNAIL),
          },
        ]),
      ),
    }),
  );
  const count = <V extends string>(values: readonly V[], of: (unit: UnitSummary) => V) =>
    values
      .map((value) => ({ value, count: units.filter((unit) => of(unit) === value).length }))
      .filter((each) => each.count > 0);
  return (
    <UnitGallery
      units={units}
      kinds={count(UNIT_KINDS, (unit) => unit.kind).map(({ value, count }) => ({ kind: value, count }))}
      races={count(UNIT_RACES, (unit) => unit.race)}
    />
  );
};

export default UnitsPage;
