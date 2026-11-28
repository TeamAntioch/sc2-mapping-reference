"use client";

import { useState } from "react";

import { HowToUse } from "@/app/(gallery)/hots-effects/how-to-use";

/** The HotS Effects toolbar's hint, with the button that opens "How do I use these?". */
export const HotsHint: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      Describe the effect you want, such as &quot;a green poison cloud&quot;,
      &quot;a golden holy light&quot; or &quot;ice spikes from the
      ground&quot;, and the effects that look most like it come first. Each is a
      Heroes of the Storm model loaded into StarCraft II unchanged and filmed
      there on a Marine, so it shows how the effect draws in StarCraft II; open
      one for its clip and key frames. The effects&apos; looks are from{" "}
      <a
        className="text-cyan-300 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyan-200"
        href="https://github.com/TeamAntioch/sc2-asset-catalog"
      >
        sc2-asset-catalog
      </a>{" "}
      (CC BY 4.0).
      <span className="mt-2 block">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="clip-tab bg-orange-400/15 px-3 py-1 font-display text-[11px] font-semibold uppercase tracking-[0.12em] text-orange-200 shadow-[inset_0_-2px_0_#fb923c] transition-colors hover:bg-orange-400/25"
        >
          How do I use these?
        </button>
      </span>
      <HowToUse open={open} onClose={() => setOpen(false)} />
    </>
  );
};
