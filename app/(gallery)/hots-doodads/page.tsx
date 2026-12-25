import type { Metadata } from "next";

import { HotsDoodadGallery } from "@/app/(gallery)/hots-doodads/hots-doodad-gallery";
import { publishedHotsDoodads } from "@/lib/hots-doodad-search/doodads";

export const metadata: Metadata = {
  title: "HotS Doodads · StarCraft 2 Mapping Reference",
  description:
    "Heroes of the Storm's doodad models, pictured from four sides with every variation, with their looks, a plain-words search, and how to use them in a StarCraft II map.",
};

const HotsDoodadsPage: React.FC = () => (
  <HotsDoodadGallery doodads={publishedHotsDoodads()} />
);

export default HotsDoodadsPage;
