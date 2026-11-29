import type { Metadata } from "next";

import { MapGallery } from "@/app/(gallery)/maps/map-gallery";

export const metadata: Metadata = {
  title: "Maps · StarCraft 2 Mapping Reference",
  description:
    "Sample StarCraft II maps to download and open in the Editor, with a picture of each.",
};

const MapsPage: React.FC = () => <MapGallery />;

export default MapsPage;
