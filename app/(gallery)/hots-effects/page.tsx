import type { Metadata } from "next";

import { EffectGallery } from "@/app/(gallery)/effects/effect-gallery";
import { effectGalleryProps } from "@/app/(gallery)/effects/effect-summaries";
import { HotsHint } from "@/app/(gallery)/hots-effects/hots-hint";
import {
  HOTS_EFFECT_MEDIA_BASE,
  publishedHotsEffects,
} from "@/lib/effect-search/effects";

export const metadata: Metadata = {
  title: "HotS Effects · StarCraft 2 Mapping Reference",
  description:
    "Heroes of the Storm's effect models, each loaded into StarCraft II and filmed there, with its clip, key frames, look, a plain-words search, and how to use it in a map.",
};

const HotsEffectsPage: React.FC = () => {
  const { effects, kinds } = effectGalleryProps(publishedHotsEffects(), { folders: false });
  return (
    <EffectGallery
      effects={effects}
      kinds={kinds}
      search="hots"
      mediaBase={HOTS_EFFECT_MEDIA_BASE}
      hint={<HotsHint />}
    />
  );
};

export default HotsEffectsPage;
