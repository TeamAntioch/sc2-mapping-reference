"use client";

import { Block, Code, HowToDialog, Link, Step } from "@/app/components/how-to-dialog";

const MODEL_PATH =
  "mods\\heroes.stormmod\\base.stormassets\\Assets\\Doodads\\<name>\\<name>_00.m3";

const DOODAD_XML = `<!-- ModelData.xml -->
<CModel id="MyDoodad">
    <Model value="Assets\\Doodads\\storm_doodad_example\\storm_doodad_example_00.m3"/>
    <ScaleMin value="0.5,0.5,0.5"/>
    <ScaleMax value="0.5,0.5,0.5"/>
</CModel>

<!-- ActorData.xml -->
<CActorDoodad id="MyDoodad"/>`;

/** "How do I use these?": placing a Heroes of the Storm doodad model in a StarCraft II map. */
export const HowToUseDoodads: React.FC<{
  open: boolean;
  onClose: () => void;
}> = (props) => (
  <HowToDialog {...props}>
    <p className="text-sm leading-relaxed text-slate-300">
      StarCraft II reads Heroes of the Storm&apos;s <Code>.m3</Code> models.
      None of these doodads uses the newer material format it refuses, but we
      checked that in the files and haven&apos;t placed them in a map, so test
      yours in the game.
    </p>

    <Step n={1} title="Get the files out of Heroes of the Storm">
      <p>
        Heroes keeps its files in CASC storage. On Windows, open your install
        with{" "}
        <Link href="http://www.zezula.net/en/casc/main.html">CascView</Link>. On
        macOS or Linux, build{" "}
        <Link href="https://github.com/Talv/stormex">stormex</Link>. Extract the
        model from:
      </p>
      <Block>{MODEL_PATH}</Block>
      <p>
        The Model path shown with each doodad is the part from{" "}
        <Code>Assets</Code> on. You also need its textures: search the{" "}
        <Code>.m3</Code> for <Code>.dds</Code> to find their names, and take
        them from <Code>Assets\Textures</Code> under the same{" "}
        <Code>base.stormassets</Code> folder.
      </p>
    </Step>

    <Step n={2} title="Import them into your map">
      <p>
        In the Editor, open Module ▶ Importer and import the textures with their
        Import Path set to <Code>Assets/Textures</Code>, because that&apos;s
        where the model looks for them. Then import the <Code>.m3</Code>.
      </p>
    </Step>

    <Step n={3} title="Make a doodad">
      <p>
        A doodad needs a Model and a Doodad actor with the same id. Without the
        actor, the Editor doesn&apos;t list it. In the data&apos;s XML:
      </p>
      <Block>{DOODAD_XML}</Block>
      <p>
        Heroes&apos; models are bigger than StarCraft II&apos;s: we scale its
        heroes to 0.5. Start there and adjust by eye.
      </p>
    </Step>
  </HowToDialog>
);
