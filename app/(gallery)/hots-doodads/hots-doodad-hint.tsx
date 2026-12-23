"use client";

import { useState } from "react";

import { HowToUseDoodads } from "@/app/(gallery)/hots-doodads/how-to-use-doodads";

/** The HotS Doodads toolbar's hint, with the button that opens "How do I use these?". */
export const HotsDoodadHint: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      Describe what you need in plain words, such as &quot;a street lamp&quot;,
      &quot;sewer full of green sludge&quot; or &quot;punk civilians&quot;, and
      the doodads that fit best come first. These are Heroes of the Storm&apos;s
      doodad models, rendered outside the game from four sides; open one for
      its variations. This is a first batch, with more to come.
      <span className="mt-2 block">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="clip-tab bg-orange-400/15 px-3 py-1 font-display text-[11px] font-semibold uppercase tracking-[0.12em] text-orange-200 shadow-[inset_0_-2px_0_#fb923c] transition-colors hover:bg-orange-400/25"
        >
          How do I use these?
        </button>
      </span>
      <HowToUseDoodads open={open} onClose={() => setOpen(false)} />
    </>
  );
};
