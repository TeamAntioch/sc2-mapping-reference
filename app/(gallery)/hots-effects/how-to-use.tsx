"use client";

import { Block, Code, HowToDialog, Link, Step } from "@/app/components/how-to-dialog";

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
export const HowToUse: React.FC<{ open: boolean; onClose: () => void }> = (
  props,
) => (
  <HowToDialog {...props}>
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
  </HowToDialog>
);
