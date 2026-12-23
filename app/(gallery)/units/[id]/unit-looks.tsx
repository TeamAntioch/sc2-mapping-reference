"use client";

import { useEffect, useMemo, useState } from "react";

import { homeText } from "@/app/(gallery)/units/unit-words";
import {
  UNIT_CLIP,
  UNIT_THUMBNAIL,
  UNIT_VIEWS,
  type UnitView,
  unitMediaUrl,
} from "@/lib/unit-search/media";
import type { ShownLook, ShownUnit } from "@/lib/unit-search/units";

const Label: React.FC<React.PropsWithChildren> = ({ children }) => (
  <p className="mb-1.5 font-display text-[10px] uppercase tracking-[0.14em] text-cyan-400/80">
    {children}
  </p>
);

/** One row to pick from: the Unit's Forms, or the Skins of the Form shown. */
const Choices: React.FC<{
  label: string;
  choices: readonly { key: string; label: string; title: string }[];
  picked: string;
  pick: (key: string) => void;
}> = ({ label, choices, picked, pick }) => (
  <div role="group" aria-label={label}>
    <Label>{label}</Label>
    <div className="flex flex-wrap gap-2">
      {choices.map((choice) => (
        <button
          key={choice.key}
          type="button"
          aria-pressed={choice.key === picked}
          title={choice.title}
          onClick={() => pick(choice.key)}
          className={`clip-tab px-3 py-1.5 font-display text-[11px] uppercase tracking-[0.12em] transition-colors ${
            choice.key === picked
              ? "bg-cyan-400/25 text-cyan-50 shadow-[inset_0_-2px_0_#22d3ee]"
              : "bg-slate-900/60 text-sky-300 hover:bg-cyan-400/10 hover:text-cyan-100"
          }`}
        >
          {choice.label}
        </button>
      ))}
    </div>
  </div>
);

/** An id to paste into the Editor or a trigger. */
const CopyId: React.FC<{ label: string; id: string }> = ({ label, id }) => {
  const [copied, setCopied] = useState("");
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex items-start gap-2">
        <code className="min-w-0 flex-1 break-all bg-slate-900/80 px-2 py-1 text-xs text-sky-100">
          {id}
        </code>
        <button
          type="button"
          aria-label={`Copy the ${label.toLowerCase()}`}
          onClick={() =>
            navigator.clipboard.writeText(id).then(
              () => setCopied(id),
              () => setCopied(""),
            )
          }
          className="clip-tab shrink-0 bg-cyan-400/15 px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.12em] text-cyan-100 hover:bg-cyan-400/25"
        >
          {copied === id ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
};

const Fact: React.FC<React.PropsWithChildren<{ label: string }>> = ({
  label,
  children,
}) => (
  <div>
    <dt className="font-display text-[10px] uppercase tracking-[0.14em] text-cyan-400/80">
      {label}
    </dt>
    <dd className="text-sm leading-relaxed text-slate-300">{children}</dd>
  </div>
);

const attackText = ({ attacks, reach }: ShownLook["facts"]): string =>
  attacks.length === 0
    ? "Nothing: it has no weapon"
    : `${attacks.length === 2 ? "Ground and air" : attacks[0] === "air" ? "Air only" : "Ground only"}${reach ? `, ${reach}` : ""}`;

/** The look an address's hash names (`#SiegeTankSieged.SiegeTankJunker`), so a Form and Skin can be linked to. */
const hashLook = (): string => decodeURIComponent(window.location.hash.slice(1));

/**
 * A Unit's page below its name: its Forms and Skins to pick from, the picked look's clip and stills
 * filmed in the game, what it looks like, the game's facts about it, and its ids to copy. The picked
 * look is in the address's hash, in place, so the back button still leaves the page.
 */
export const UnitLooks: React.FC<{ unit: ShownUnit }> = ({ unit }) => {
  const { looks } = unit;
  const [key, setKey] = useState(looks[0]!.key);
  /** The still shown large; none shows the clip. */
  const [view, setView] = useState<UnitView>();
  const shown = looks.find((each) => each.key === key) ?? looks[0]!;

  useEffect(() => {
    const follow = () => {
      const named = hashLook();
      if (looks.some((each) => each.key === named)) setKey(named);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [looks]);

  const pick = (next: string) => {
    setKey(next);
    window.history.replaceState(
      null,
      "",
      next === looks[0]!.key ? window.location.pathname : `#${next}`,
    );
  };

  const forms = useMemo(
    () => looks.filter((each, i) => looks.findIndex(({ form }) => form === each.form) === i),
    [looks],
  );
  const skins = looks.filter(({ form }) => form === shown.form);
  /** The Form, in the Skin being shown when it was filmed in it, else in its first look. */
  const pickForm = (form: string) => {
    const ofForm = looks.filter((each) => each.form === form);
    pick((ofForm.find(({ skin }) => skin === shown.skin) ?? ofForm[0]!).key);
  };

  const { look, facts } = shown;
  const file = (name: string) => unitMediaUrl(shown.key, name);
  const title = [unit.name, ...(forms.length > 1 ? [shown.formLabel] : []), ...(shown.skin ? [shown.skinLabel] : [])].join(", ");
  return (
    <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-4">
        {(forms.length > 1 || skins.length > 1) && (
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            {forms.length > 1 && (
              <Choices
                label="Form"
                choices={forms.map(({ form, formLabel }) => ({ key: form, label: formLabel, title: form }))}
                picked={shown.form}
                pick={pickForm}
              />
            )}
            {skins.length > 1 && (
              <Choices
                label="Skin"
                choices={skins.map((each) => ({ key: each.key, label: each.skinLabel, title: each.skin ?? "The unit's own look" }))}
                picked={shown.key}
                pick={pick}
              />
            )}
          </div>
        )}
        <div className="clip-corner bg-sky-400/35 p-px">
          <div className="clip-corner bg-slate-950">
            {view ? (
              <img
                src={file(`${view}.jpg`)}
                alt={`${title}, from the ${view}`}
                width={1280}
                height={720}
                className="block aspect-video w-full"
              />
            ) : (
              <video
                key={shown.key}
                src={file(UNIT_CLIP)}
                poster={file("front.jpg")}
                aria-label={`${title}, filmed in the game`}
                autoPlay
                loop
                muted
                playsInline
                controls
                className="block aspect-video w-full"
              />
            )}
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {([undefined, ...UNIT_VIEWS] as const).map((each) => (
            <button
              key={each ?? "clip"}
              type="button"
              aria-pressed={view === each}
              onClick={() => setView(each)}
              className={`text-left ${view === each ? "" : "opacity-80 hover:opacity-100"}`}
            >
              <span
                className={`relative block border ${view === each ? "border-cyan-300" : "border-sky-400/30"}`}
              >
                <img
                  src={file(each && each !== "front" ? `${each}.jpg` : UNIT_THUMBNAIL)}
                  alt=""
                  width={480}
                  height={270}
                  className="block aspect-video w-full object-cover"
                />
                {!each && (
                  <span
                    aria-hidden
                    className="absolute inset-0 grid place-items-center bg-slate-950/50 text-lg text-cyan-100"
                  >
                    ▶
                  </span>
                )}
              </span>
              <span className="mt-1 block font-display text-[10px] uppercase tracking-wider text-sky-300/70">
                {each ?? "Clip"}
              </span>
            </button>
          ))}
        </div>
      </div>

      <aside className="min-w-0 space-y-4">
        <CopyId label="Unit id" id={shown.form} />
        {shown.skin && <CopyId label="Skin id" id={shown.skin} />}
        <p className="text-sm leading-relaxed text-slate-300">{look.look}</p>
        <dl className="space-y-2.5">
          <Fact label="Attacks">{attackText(facts)}</Fact>
          {facts.kind !== "structure" || facts.moves === "air" ? (
            <Fact label="Moves">{facts.moves === "air" ? "In the air" : "On the ground"}</Fact>
          ) : null}
          {facts.traits.length > 0 && <Fact label="Traits">{facts.traits.join(", ")}</Fact>}
          {facts.abilities.length > 0 && <Fact label="Abilities">{facts.abilities.join(", ")}</Fact>}
          <Fact label="Size">{look.size}, next to a Marine</Fact>
          <Fact label="Colours">{look.colors.join(", ")}</Fact>
          {look.attack && <Fact label="Its attack looks like">{look.attack}</Fact>}
          <Fact label="Its death looks like">{look.death}</Fact>
          <Fact label="Suits">{look.suits.join("; ")}</Fact>
          <Fact label="Comes from">
            {homeText(unit.home)}{" "}
            <span className="break-all text-xs text-slate-500">({unit.home})</span>
          </Fact>
          {look.problems.length > 0 && <Fact label="Caveats">{look.problems.join("; ")}</Fact>}
          <Fact label="Described with">{look.confidence} confidence</Fact>
        </dl>
        <ul className="flex flex-wrap gap-1">
          {look.facets.map((facet) => (
            <li
              key={facet}
              className="border border-cyan-400/25 px-1.5 py-px text-[10px] text-sky-200/70"
            >
              {facet}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
};
