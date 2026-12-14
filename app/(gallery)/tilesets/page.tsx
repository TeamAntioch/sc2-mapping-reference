"use client";

import tilesets from "@/app/(gallery)/tilesets/tileset-list";
import { ALL_DOODADS_HINT } from "@/app/components/all-doodads-hint";
import { PlainGallery } from "@/app/components/plain-gallery";

const DoodadGallery: React.FC = () => {
  return <PlainGallery items={tilesets} slug="tilesets" hint={ALL_DOODADS_HINT} />;
};

export default DoodadGallery;
