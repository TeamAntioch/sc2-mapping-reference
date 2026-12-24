import { describe, expect, it } from "vitest";

import {
  EFFECT_MEDIA_BASE,
  HOTS_EFFECT_MEDIA_BASE,
} from "@/lib/effect-search/effects";
import { HOTS_DOODAD_MEDIA_BASE } from "@/lib/hots-doodad-search/doodads";
import { mediaFolderUrl, mediaUrl } from "@/lib/media";
import { SET_PICTURES_BASE } from "@/lib/set-search/sets";

describe("mediaUrl", () => {
  it("serves a file under /media, at its path in its folder", () => {
    expect(mediaUrl("doodads", "Tree_-_Bel'Shir_md.jpg")).toBe(
      "/media/doodads/Tree_-_Bel'Shir_md.jpg",
    );
  });
});

describe("the searches' media bases", () => {
  // effects.ts writes its bases out, as scripts/build-search-index.mjs imports it with plain Node.
  it("are the media folders' URLs", () => {
    expect(EFFECT_MEDIA_BASE).toBe(mediaFolderUrl("effects"));
    expect(HOTS_EFFECT_MEDIA_BASE).toBe(mediaFolderUrl("hots-effects"));
    expect(HOTS_DOODAD_MEDIA_BASE).toBe(mediaFolderUrl("hots-doodads"));
    expect(SET_PICTURES_BASE).toBe(mediaFolderUrl("sets"));
  });
});
