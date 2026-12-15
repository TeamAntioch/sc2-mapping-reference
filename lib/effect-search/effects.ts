// The effect models as the site shows them, made into the Effect Finder's cards with their pictures
// served from this site's own /media, not GitHub: StarCraft II's from the catalog's effect looks
// (@team-antioch/sc2-asset-catalog), in /media/effects, and Heroes of the Storm's from
// @team-antioch/sc2-hots-effects, in /media/hots-effects. The pages read them when they are built;
// the searches read their copies in .search/.
//
// scripts/build-search-index.mjs imports this file as it is (Node strips its types), so it imports
// only packages, never through the @/ alias, which plain Node can't resolve.

import { readHotsEffectLooks } from "@team-antioch/sc2-hots-effects";
import {
  type EffectAnswer,
  effectAnswer,
  type EffectCard,
  effectCards,
} from "@team-antioch/sc2-effect-finder";

/** Where this site serves the effects' media (mediaFolderUrl("effects") in lib/media.ts, written out
 * because this file can't import it), at each model's path under Assets/Effects. */
export const EFFECT_MEDIA_BASE = "/media/effects";
/** Where it serves the Heroes of the Storm effects' media, laid out the same way. */
export const HOTS_EFFECT_MEDIA_BASE = "/media/hots-effects";

let cards: EffectCard[] | undefined;
const publishedCards = (): EffectCard[] =>
  (cards ??= effectCards(undefined, { base: EFFECT_MEDIA_BASE }));

/** Every published effect, by name, as the page shows it. */
export const publishedEffects = (): EffectAnswer[] =>
  publishedCards().map((card) => effectAnswer(card));

let hotsCards: EffectCard[] | undefined;
const publishedHotsCards = (): EffectCard[] =>
  (hotsCards ??= effectCards(readHotsEffectLooks(), {
    base: HOTS_EFFECT_MEDIA_BASE,
  }));

/** Every published Heroes of the Storm effect, by name, as its page shows it. */
export const publishedHotsEffects = (): EffectAnswer[] =>
  publishedHotsCards().map((card) => effectAnswer(card));

/** An effect's media folder name: its path under Assets/Effects without .m3 (`Protoss/Blink/Blink`). */
export const effectMediaPath = (file: string): string =>
  file.replace(/^Assets\/Effects\//, "").replace(/\.m3$/i, "");
