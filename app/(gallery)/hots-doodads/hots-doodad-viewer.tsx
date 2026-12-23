"use client";

import { useEffect, useRef, useState } from "react";

import type { HotsDoodadSummary } from "@/lib/hots-doodad-search/doodads";

const Fact: React.FC<React.PropsWithChildren<{ label: string }>> = ({
  label,
  children,
}) => (
  <div>
    <dt className="font-display text-[10px] uppercase tracking-[0.14em] text-cyan-400/80">
      {label}
    </dt>
    <dd className="text-sm text-slate-300">{children}</dd>
  </div>
);

/**
 * A family opened from the gallery: the picked variation from four sides, the others to pick from,
 * and beside them what it looks like, what its picture gets wrong and its model's path to copy.
 */
export const HotsDoodadViewer: React.FC<{
  doodad: HotsDoodadSummary | undefined;
  onClose: () => void;
}> = ({ doodad, onClose }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState(0);
  /** The path last copied, so picking another variation offers Copy again. */
  const [copied, setCopied] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (doodad && element && !element.open) element.showModal();
  }, [doodad]);

  if (!doodad) return null;
  const model = doodad.models[picked] ?? doodad.models[0];
  const label = (index: number) =>
    `Variation ${index + 1}${doodad.models[index]?.note ? `: ${doodad.models[index].note}` : ""}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(model.file);
      setCopied(model.file);
    } catch {
      setCopied("");
    }
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(event) => {
        // A click on the backdrop lands on the dialog itself.
        if (event.target === dialog.current) dialog.current.close();
      }}
      aria-labelledby="hots-doodad-viewer-title"
      className="m-auto w-[min(1100px,96vw)] max-w-none border border-cyan-400/40 bg-[#070d16] p-0 text-slate-200 backdrop:bg-black/75"
    >
      <div className="p-4 sm:p-5">
        <header className="mb-3 flex flex-wrap items-start gap-x-4 gap-y-1">
          <div className="min-w-0 flex-1">
            <h2
              id="hots-doodad-viewer-title"
              className="break-words font-display text-lg font-bold uppercase tracking-[0.08em] text-cyan-50"
            >
              {doodad.name}
            </h2>
            <p className="font-display text-[11px] uppercase tracking-wider text-sky-300/70">
              {doodad.kind} · {doodad.role} · {doodad.size}
              {doodad.state ? ` · ${doodad.state}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="clip-tab bg-slate-900/80 px-3 py-1 font-display text-[11px] uppercase tracking-[0.12em] text-sky-300 hover:bg-cyan-400/10 hover:text-cyan-100"
          >
            Close
          </button>
        </header>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <img
              src={`${model.picture}.jpg`}
              alt={`${doodad.name}${doodad.models.length > 1 ? `, ${label(picked)}` : ""}`}
              width={1024}
              height={1024}
              className="mx-auto block aspect-square max-h-[70vh] w-auto max-w-full border border-sky-400/30 object-contain"
            />
            {doodad.models.length > 1 && (
              <div
                role="group"
                aria-label="Variations"
                className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8"
              >
                {doodad.models.map(({ file, picture }, index) => (
                  <button
                    key={file}
                    type="button"
                    aria-pressed={picked === index}
                    aria-label={label(index)}
                    title={label(index)}
                    onClick={() => setPicked(index)}
                    className={`border ${picked === index ? "border-cyan-300" : "border-sky-400/30 opacity-80 hover:opacity-100"}`}
                  >
                    <img
                      src={`${picture}_tn.jpg`}
                      alt=""
                      width={320}
                      height={320}
                      loading="lazy"
                      className="block aspect-square w-full"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <aside className="min-w-0 space-y-3">
            <p className="text-sm leading-relaxed text-slate-300">{doodad.look}</p>
            <dl className="space-y-2">
              {doodad.models.length > 1 && (
                <Fact label={`Variation ${picked + 1} of ${doodad.models.length}`}>
                  {model.note ?? "Much like the others"}
                </Fact>
              )}
              {doodad.problems.length > 0 && (
                <Fact label="Caveats">{doodad.problems.join("; ")}</Fact>
              )}
            </dl>
            <ul className="flex flex-wrap gap-1">
              {doodad.facets.map((facet) => (
                <li
                  key={facet}
                  className="border border-cyan-400/25 px-1.5 py-px text-[10px] text-sky-200/70"
                >
                  {facet}
                </li>
              ))}
            </ul>
            <div>
              <p className="font-display text-[10px] uppercase tracking-[0.14em] text-cyan-400/80">
                Model
              </p>
              <div className="mt-1 flex items-start gap-2">
                <code className="min-w-0 flex-1 break-all bg-slate-900/80 px-2 py-1 text-[11px] text-sky-100">
                  {model.file}
                </code>
                <button
                  type="button"
                  onClick={copy}
                  className="clip-tab shrink-0 bg-cyan-400/15 px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.12em] text-cyan-100 hover:bg-cyan-400/25"
                >
                  {copied === model.file ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </dialog>
  );
};
