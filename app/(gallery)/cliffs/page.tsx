"use client";

import cliffs from "@/app/(gallery)/cliffs/cliff-list";
import { ALL_DOODADS_HINT } from "@/app/components/all-doodads-hint";
import { GalleryPage } from "@/app/components/gallery-page";

const CliffGallery: React.FC = () => {
  return <GalleryPage items={cliffs} slug="cliffs" hint={ALL_DOODADS_HINT} />;
};

export default CliffGallery;
