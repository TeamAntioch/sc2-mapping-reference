import { describe, expect, it } from "vitest";

import { getMediumUrl, getThumbnailUrl } from "@/lib/get-thumbnail-url";

describe("getThumbnailUrl", () => {
  it("keeps a still picture's format", () => {
    expect(getThumbnailUrl("Terran/Crate.jpg")).toBe("Terran/Crate_tn.jpg");
    expect(getThumbnailUrl("Terran/Crate.png")).toBe("Terran/Crate_tn.png");
    expect(getThumbnailUrl("Terran/Crate.gif")).toBe("Terran/Crate_tn.gif");
  });

  it("gives an animated picture a still thumbnail", () => {
    expect(getThumbnailUrl("Effects/Blink.avif")).toBe("Effects/Blink_tn.jpg");
  });
});

describe("getMediumUrl", () => {
  it("is always a JPEG", () => {
    for (const ext of ["jpg", "png", "gif", "avif"])
      expect(getMediumUrl(`Terran/Crate.${ext}`)).toBe("Terran/Crate_md.jpg");
  });
});
