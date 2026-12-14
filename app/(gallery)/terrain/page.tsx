"use client";

import terrain from "@/app/(gallery)/terrain/terrain-list";
import { PlainGallery } from "@/app/components/plain-gallery";

const HINT = (
  <>
    Search the scenes&apos; names and descriptions; separate terms with commas,
    as in &quot;zerg, creep&quot;. The scenes were collected by Scbroodsc2.
  </>
);

const TerrainGallery: React.FC = () => {
  return <PlainGallery items={terrain} slug="terrain" hint={HINT} />;
};

export default TerrainGallery;
