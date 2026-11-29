"use client";

import terrain from "@/app/(gallery)/terrain/terrain-list";
import { GalleryPage } from "@/app/components/gallery-page";

const HINT = (
  <>
    Search the scenes&apos; names and descriptions; separate terms with commas,
    as in &quot;zerg, creep&quot;. The scenes were collected by Scbroodsc2. Their
    descriptions are from the{" "}
    <a
      className="text-cyan-300 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyan-200"
      href="https://asset-explorer.sc2arcade.com/terrain-gallery.html"
    >
      SC2Mapster Asset Explorer
    </a>
    .
  </>
);

const TerrainGallery: React.FC = () => {
  return <GalleryPage items={terrain} slug="terrain" hint={HINT} />;
};

export default TerrainGallery;
