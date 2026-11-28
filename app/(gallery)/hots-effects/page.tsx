import type { Metadata } from "next";

import { EFFECT_KINDS } from "@team-antioch/sc2-asset-catalog/catalog/effect-looks.js";

import { EffectGallery } from "@/app/(gallery)/effects/effect-gallery";
import type { EffectSummary } from "@/app/(gallery)/effects/effect-words";
import { HotsHint } from "@/app/(gallery)/hots-effects/hots-hint";
import {
  effectMediaPath,
  HOTS_EFFECT_MEDIA_BASE,
  publishedHotsEffects,
} from "@/lib/effect-search/effects";

export const metadata: Metadata = {
  title: "HotS Effects · StarCraft 2 Mapping Reference",
  description:
    "Heroes of the Storm's effect models, each loaded into StarCraft II and filmed there, with its clip, key frames, look, a plain-words search, and how to use it in a map.",
};

const HotsEffectsPage: React.FC = () => {
  const effects = publishedHotsEffects().map(
    (effect): EffectSummary => ({
      file: effect.file,
      media: effectMediaPath(effect.file),
      name: effect.name,
      // Each HotS model has a folder of its own, named as it is, so the folder says nothing more.
      folder: "",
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
  // The chips: each kind the effects have, in the catalog's order.
  const kinds = EFFECT_KINDS.map((kind) => ({
    kind,
    count: effects.filter((effect) => effect.kind === kind).length,
  })).filter(({ count }) => count > 0);
  return (
    <EffectGallery
      effects={effects}
      kinds={kinds}
      searchRoute="/api/hots-effect-search"
      mediaBase={HOTS_EFFECT_MEDIA_BASE}
      hint={<HotsHint />}
    />
  );
};

export default HotsEffectsPage;
