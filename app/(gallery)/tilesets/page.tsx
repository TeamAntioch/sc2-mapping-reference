"use client";

import tilesets from "@/app/(gallery)/tilesets/tileset-list";
import { ALL_DOODADS_HINT } from "@/app/components/all-doodads-hint";
import { GalleryPage } from "@/app/components/gallery-page";

const DoodadGallery: React.FC = () => {
  return <GalleryPage items={tilesets} slug="tilesets" hint={ALL_DOODADS_HINT} />;
};

export default DoodadGallery;
