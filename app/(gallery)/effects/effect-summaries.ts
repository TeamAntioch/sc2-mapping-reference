// What an effects page hands its gallery, read from the published effects when the page is built.
// Only the pages (server components) import this: it reads the catalog, which the browser mustn't.

import {
  EFFECT_KINDS,
  type EffectKind,
} from "@team-antioch/sc2-asset-catalog/catalog/effect-looks.js";
import type { EffectAnswer } from "@team-antioch/sc2-effect-finder";

import type { EffectSummary } from "@/app/(gallery)/effects/effect-words";
import { effectMediaPath } from "@/lib/effect-search/effects";

/**
 * The effects as tiles and the Kind chips for them: each Kind the effects have, in the catalog's
 * order, with how many. `folders` false blanks each effect's folder, for effects (Heroes of the
 * Storm's) that each have a folder of their own, named as they are, so it says nothing more.
 */
export function effectGalleryProps(
  answers: readonly EffectAnswer[],
  { folders }: { readonly folders: boolean },
): {
  effects: EffectSummary[];
  kinds: { kind: EffectKind; count: number }[];
} {
  const effects = answers.map(
    (effect): EffectSummary => ({
      file: effect.file,
      media: effectMediaPath(effect.file),
      name: effect.name,
      folder: folders ? effect.folder : "",
      kind: effect.kind,
      look: effect.look,
      colors: effect.colors,
      ...(effect.size ? { size: effect.size } : {}),
      moving: effect.moving,
      afterDestroy: effect.afterDestroy,
      facets: effect.facets,
      suits: effect.suits,
      confidence: effect.confidence,
      problems: effect.problems,
      thumbnail: effect.picture.thumbnail,
    }),
  );
  const kinds = EFFECT_KINDS.map((kind) => ({
    kind,
    count: effects.filter((effect) => effect.kind === kind).length,
  })).filter(({ count }) => count > 0);
  return { effects, kinds };
}
