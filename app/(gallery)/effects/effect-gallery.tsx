"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { EffectKind } from "@team-antioch/sc2-asset-catalog/catalog/effect-looks.js";

import { EffectViewer } from "@/app/(gallery)/effects/effect-viewer";
import {
  CARD_FACETS,
  type EffectSummary,
  KIND_WORDS,
} from "@/app/(gallery)/effects/effect-words";
import { SearchedGallery } from "@/app/components/searched-gallery";
import type { EffectHit } from "@/lib/effect-search/search";
import { mediaFolderUrl } from "@/lib/media";
import { SEARCH_ROUTES, type SearchRoute } from "@/lib/ranked-search/client";
import type { RankedSearchClient } from "@/lib/ranked-search/use-ranked-search";

const HINT = (
  <>
    Describe the effect you want, such as &quot;a purple psionic blast&quot;,
    &quot;a blue shield around a unit&quot; or &quot;burning ground&quot;, and
    the effects that look most like it come first. Each was filmed in the game
    on a Marine; open one for its clip and key frames. The effects&apos; looks
    are from{" "}
    <a
      className="text-cyan-300 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyan-200"
      href="https://github.com/TeamAntioch/sc2-asset-catalog"
    >
      sc2-asset-catalog
    </a>{" "}
    (CC BY 4.0).
  </>
);


const effectSearch = (
  route: SearchRoute,
): RankedSearchClient<EffectSummary, EffectHit, EffectKind> => ({
  route,
  itemKey: (effect) => effect.file,
  hitKey: (hit) => hit.file,
  kindOf: (effect) => effect.kind,
});

/** StarCraft II's effects and Heroes of the Storm's, each asked of its own search. */
export const EFFECT_SEARCHES = {
  sc2: effectSearch(SEARCH_ROUTES.effects),
  hots: effectSearch(SEARCH_ROUTES.hotsEffects),
} as const;


const EffectTile: React.FC<{
  effect: EffectSummary;
  level?: number;
  open: () => void;
  /** Only the picture and a smaller name, for narrow columns. */
  compact?: boolean;
}> = ({ effect, level, open, compact = false }) => (
  <button
    type="button"
    onClick={open}
    className="group flex h-full flex-col bg-[#0f1a2e] text-left outline-1 outline-transparent transition-[outline-color] hover:outline-cyan-400"
  >
    <div className="relative">
      <img
        src={effect.thumbnail}
        alt=""
        width={256}
        height={144}
        loading="lazy"
        className="block aspect-video w-full object-cover"
      />
      {level !== undefined && (
        <span className="absolute left-1 top-1 bg-slate-950/90 px-1.5 py-0.5 font-display text-[10px] font-semibold text-orange-300">
          J{level}
        </span>
      )}
    </div>
    <div className="flex flex-1 flex-col gap-1.5 px-2 py-2">
      <div
        className={`break-words font-display ${compact ? "text-[11px]" : "text-[13px]"} font-medium uppercase leading-tight tracking-wider text-sky-100 transition-colors group-hover:text-cyan-200`}
      >
        {effect.name}
      </div>
      {!compact && (
        <div className="font-display text-[10px] uppercase tracking-wider text-sky-300/70">
          {effect.kind}
          {effect.folder ? ` · ${effect.folder}` : ""}
        </div>
      )}
      {!compact && (
        <>
          <p className="line-clamp-3 text-xs leading-snug text-slate-400">
            {effect.look}
          </p>
          <ul className="mt-auto flex flex-wrap gap-1 pt-1">
            {effect.facets.slice(0, CARD_FACETS).map((facet) => (
              <li
                key={facet}
                className="border border-cyan-400/25 px-1.5 py-px text-[10px] text-sky-200/70"
              >
                {facet}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  </button>
);


/** The effect a page address's hash names (`#Protoss/Blink/Blink`), so an opened effect can be linked to. */
const hashMedia = (): string =>
  typeof window === "undefined"
    ? ""
    : decodeURIComponent(window.location.hash.replace(/^#/, ""));


/**
 * An effects gallery: StarCraft II's by default, or another set of effects filmed the same way
 * (Heroes of the Storm's), with its own search, media folder and hint. Opening an effect shows its
 * clip and key frames, and names it in the address's hash.
 */
export const EffectGallery: React.FC<{
  effects: EffectSummary[];
  kinds: readonly { kind: EffectKind; count: number }[];
  /** The search asked for semantic matches. */
  search?: keyof typeof EFFECT_SEARCHES;
  /** Where the effects' media is served, at each model's path under Assets/Effects. */
  mediaBase?: string;
  hint?: React.ReactNode;
}> = ({
  effects,
  kinds,
  search = "sc2",
  mediaBase = mediaFolderUrl("effects"),
  hint = HINT,
}) => {
  const [opened, setOpened] = useState<string>("");
  const byMedia = useMemo(
    () => new Map(effects.map((effect) => [effect.media, effect])),
    [effects],
  );

  // Open the effect the address names, and follow the back and forward buttons.
  useEffect(() => {
    const follow = () => setOpened(hashMedia());
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  const open = useCallback((effect: EffectSummary) => {
    window.history.pushState(null, "", `#${encodeURI(effect.media)}`);
    setOpened(effect.media);
  }, []);
  const close = useCallback(() => {
    if (window.location.hash)
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    setOpened("");
  }, []);

  return (
    <SearchedGallery
      search={EFFECT_SEARCHES[search]}
      items={effects}
      noun={{ plural: "effects", singular: "effect" }}
      judgedBy="look"
      hint={hint}
      kinds={{ counts: kinds, words: KIND_WORDS }}
      tileKey={(effect) => effect.file}
      renderTile={(effect, { level, compact }) => (
        <EffectTile
          compact={compact}
          effect={effect}
          open={() => open(effect)}
          {...(level !== undefined ? { level } : {})}
        />
      )}
    >
      <EffectViewer
        effect={byMedia.get(opened)}
        onClose={close}
        mediaBase={mediaBase}
      />
    </SearchedGallery>
  );
};
