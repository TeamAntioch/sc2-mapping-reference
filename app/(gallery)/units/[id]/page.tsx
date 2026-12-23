import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BackToUnits } from "@/app/(gallery)/units/[id]/back-to-units";
import { UnitLooks } from "@/app/(gallery)/units/[id]/unit-looks";
import { homeText } from "@/app/(gallery)/units/unit-words";
import { publishedUnit, publishedUnits } from "@/lib/unit-search/units";

// A page for each Unit in the looks, built with the site; any other id is a 404.
export const dynamicParams = false;

export const generateStaticParams = (): { id: string }[] =>
  publishedUnits().map(({ id }) => ({ id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const unit = publishedUnit((await params).id);
  return unit
    ? {
        title: `${unit.name} · Units · StarCraft 2 Mapping Reference`,
        description: unit.looks[0]!.look.look,
        robots: { index: false },
      }
    : {};
}

const UnitPage = async ({ params }: Props) => {
  const unit = publishedUnit((await params).id);
  if (!unit) notFound();
  return (
    <article className="max-w-6xl px-3 pt-4 sm:px-5">
      <p className="mb-3 font-display text-xs uppercase tracking-[0.14em]">
        <BackToUnits />
      </p>
      <h1 className="font-display text-2xl font-bold uppercase tracking-[0.08em] text-cyan-50 sm:text-3xl">
        {unit.name}
      </h1>
      <p
        className="mt-2 font-display text-xs uppercase tracking-wider text-sky-300/70"
        title={`Defined in ${unit.home}`}
      >
        {unit.race} · {unit.kind} · {homeText(unit.home)}
      </p>
      <div className="mt-3 h-px max-w-md bg-linear-to-r from-cyan-400/70 to-transparent" />
      <UnitLooks unit={unit} />
    </article>
  );
};

export default UnitPage;
