"use client";

import { useEffect, useRef } from "react";

const Step: React.FC<React.PropsWithChildren<{ n: number; title: string }>> = ({
  n,
  title,
  children,
}) => (
  <section className="space-y-2">
    <h3 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-cyan-100">
      <span className="mr-2 text-orange-300">{n}.</span>
      {title}
    </h3>
    <div className="space-y-2 text-sm leading-relaxed text-slate-300">
      {children}
    </div>
  </section>
);

const Code: React.FC<React.PropsWithChildren> = ({ children }) => (
  <code className="break-all bg-slate-900/80 px-1 py-px text-[12px] text-sky-100">
    {children}
  </code>
);

const Block: React.FC<{ children: string }> = ({ children }) => (
  <pre className="overflow-x-auto bg-slate-900/80 px-3 py-2 text-[11px] leading-relaxed text-sky-100">
    {children}
  </pre>
);

const Link: React.FC<React.PropsWithChildren<{ href: string }>> = ({
  href,
  children,
}) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="text-cyan-300 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyan-200"
  >
    {children}
  </a>
);

const MODEL_PATH =
  "mods\\heroes.stormmod\\base.stormassets\\Assets\\Effects\\<name>\\<name>.m3";

const MODEL_XML = `<CModel id="MyEffect" parent="FX">
    <Model value="Assets\\Effects\\Storm_Effect_Example_Base\\Storm_Effect_Example_Base.m3"/>
</CModel>`;

const ACTOR_XML = `<CActorModel id="MyEffectImpact" parent="ModelAnimationStyleOneShot">
    <On Terms="Effect.MyDamage.Start; At Target" Send="Create"/>
    <Model value="MyEffect"/>
</CActorModel>`;

/**
 * "How do I use these?": getting a Heroes of the Storm effect model into a StarCraft II map, as the
 * effect tour that filmed these did (sc2-adjutant's effect tour, with hots-kitbash's effects.py
 * extracting the models and their textures).
 */
export const HowToUse: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(event) => {
        // A click on the backdrop lands on the dialog itself.
        if (event.target === dialog.current) dialog.current.close();
      }}
      aria-labelledby="how-to-use-title"
      className="w-[min(820px,96vw)] max-w-none border border-cyan-400/40 bg-[#070d16] p-0 text-left font-sans text-slate-200 backdrop:bg-black/75"
    >
      <div className="space-y-5 p-4 sm:p-6">
        <header className="flex items-start gap-4">
          <h2
            id="how-to-use-title"
            className="flex-1 font-display text-lg font-bold uppercase tracking-[0.08em] text-cyan-50"
          >
            How do I use these?
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="clip-tab bg-slate-900/80 px-3 py-1 font-display text-[11px] uppercase tracking-[0.12em] text-sky-300 hover:bg-cyan-400/10 hover:text-cyan-100"
          >
            Close
          </button>
        </header>

        <p className="text-sm leading-relaxed text-slate-300">
          StarCraft II reads Heroes of the Storm&apos;s <Code>.m3</Code> models,
          and every effect here was filmed in a StarCraft II map with its model
          file unchanged. To use one, copy the model and its textures out of
          Heroes, import them into your map and give the model a Model entry.
          You can then play it from a trigger or an actor.
        </p>

        <Step n={1} title="Get the files out of Heroes of the Storm">
          <p>
            Heroes keeps its files in CASC storage. On Windows, open your
            install with{" "}
            <Link href="http://www.zezula.net/en/casc/main.html">CascView</Link>
            . On macOS or Linux, build{" "}
            <Link href="https://github.com/Talv/stormex">stormex</Link>. Extract
            the model from:
          </p>
          <Block>{MODEL_PATH}</Block>
          <p>
            The Model path shown with each effect is the part from{" "}
            <Code>Assets</Code> on.
          </p>
          <p>
            You also need the model&apos;s textures. Their names are plain text
            in the <Code>.m3</Code>, so search it for <Code>.dds</Code> (on
            macOS or Linux,{" "}
            <Code>strings name.m3 | grep -i dds | sort -u</Code>). The files are
            in <Code>Assets\Textures</Code> under the same{" "}
            <Code>base.stormassets</Code> folder.
          </p>
          <p>
            If a texture comes out as an empty file, your install may not have
            its data. That happened with about a fifth of ours. We got them all
            from Blizzard&apos;s servers using{" "}
            <Link href="https://github.com/ladislav-zezula/CascLib">
              CascLib
            </Link>
            , a code library, with its online storage.
          </p>
        </Step>

        <Step n={2} title="Import them into your map">
          <p>
            In the Editor, open Module ▶ Importer, right-click under Document
            Files and choose Import Files. Start with the textures, and set
            their Import Path to <Code>Assets/Textures</Code>, because
            that&apos;s where the model looks for them. Save, import the{" "}
            <Code>.m3</Code>, and save again. The <Code>.m3</Code> can go in any
            folder as long as the Model entry in step 3 names it.
          </p>
          <p>
            You can also save the map as a components folder (File ▶ Save As,{" "}
            <Code>.SC2Components</Code>) and copy the files into its{" "}
            <Code>Assets</Code> folder. We filmed these in maps that were
            folders with the files copied in.
          </p>
        </Step>

        <Step n={3} title="Make a Model">
          <p>
            In the Data module, add a Model based on <Code>FX</Code> and set its
            Model field to the <Code>.m3</Code>&apos;s path. In the data&apos;s
            XML:
          </p>
          <Block>{MODEL_XML}</Block>
        </Step>

        <Step n={4} title="Play it">
          <p>
            We played every effect here from a trigger. Use Attach Model To Unit
            with your Model and the attachment point <Code>Ref_Origin</Code>,
            and keep the actor it returns. Send that actor <Code>Destroy</Code>{" "}
            to remove it at once. If you want its ending to play first, send{" "}
            <Code>AnimPlay MyAnim Death</Code>, wait for it, then send{" "}
            <Code>Destroy</Code>.
          </p>
          <p>
            To play it from data instead, make a Model actor, as the game&apos;s
            own effects do. We haven&apos;t tested these models this way. Base
            the actor on <Code>ModelAnimationStyleOneShot</Code> if it should
            play once and go, or <Code>ModelAnimationStyleContinuous</Code> if
            it should stay, and give it an event that creates it:
          </p>
          <Block>{ACTOR_XML}</Block>
          <p>
            If nothing plays, look at the model&apos;s animations in the
            Previewer. Actors made in either of these ways play only Birth,
            Stand and Death by themselves. About 230 of these effects loop on{" "}
            <Code>GLstand</Code> and have no Stand, and about 90 have neither
            Birth nor Stand. For a loop, send the actor{" "}
            <Code>AnimPlay MyAnim GLstand PlayForever</Code>. For an animation
            that plays once, send <Code>AnimPlay MyAnim Death</Code> with the
            animation&apos;s own name in place of <Code>Death</Code>.
          </p>
        </Step>

        <Step n={5} title="If it draws wrongly">
          <p>
            These were made for Heroes&apos; engine, and some don&apos;t draw
            correctly in StarCraft II. You may see black or white squares, a
            flat card, or a mesh without its texture. The Caveats of 89 effects
            here say so, and each clip shows how the effect draws. If yours
            looks worse than its clip, check that you imported every texture at{" "}
            <Code>Assets/Textures</Code>.
          </p>
          <p>
            We left out another 175 of Heroes&apos; default-skin effects. They
            use a newer material format that StarCraft II won&apos;t load, so it
            shows its placeholder model instead.
          </p>
        </Step>

        <p className="border-t border-cyan-400/15 pt-4 text-xs leading-relaxed text-slate-500">
          Heroes of the Storm and its art belong to Blizzard Entertainment.
          Blizzard&apos;s EULA forbids unauthorised extraction tools, and
          nothing licenses the art for StarCraft II maps. Mappers have still
          ported Heroes models for years, and Blizzard has shipped some in
          StarCraft II itself. Don&apos;t sell a map that uses them.
        </p>
      </div>
    </dialog>
  );
};
