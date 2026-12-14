"use client";

import cliffs from "@/app/(gallery)/cliffs/cliff-list";
import { ALL_DOODADS_HINT } from "@/app/components/all-doodads-hint";
import { PlainGallery } from "@/app/components/plain-gallery";

const CliffGallery: React.FC = () => {
  return <PlainGallery items={cliffs} slug="cliffs" hint={ALL_DOODADS_HINT} />;
};

export default CliffGallery;
