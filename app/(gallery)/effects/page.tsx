import type { Metadata } from "next";

import { EffectGallery } from "@/app/(gallery)/effects/effect-gallery";
import { effectGalleryProps } from "@/app/(gallery)/effects/effect-summaries";
import { publishedEffects } from "@/lib/effect-search/effects";

export const metadata: Metadata = {
  title: "Effects · StarCraft 2 Mapping Reference",
  description:
    "The game's effect models, each filmed in the game, with its clip, key frames, look and a plain-words search.",
};

const EffectsPage: React.FC = () => {
  const { effects, kinds } = effectGalleryProps(publishedEffects(), { folders: true });
  return <EffectGallery effects={effects} kinds={kinds} />;
};

export default EffectsPage;
