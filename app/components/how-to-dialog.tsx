"use client";

import { useEffect, useRef } from "react";

// What the Heroes of the Storm galleries' "How do I use these?" dialogs are made of: the dialog,
// with its note on who owns the art, and its numbered steps.

export const Step: React.FC<React.PropsWithChildren<{ n: number; title: string }>> = ({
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

export const Code: React.FC<React.PropsWithChildren> = ({ children }) => (
  <code className="break-all bg-slate-900/80 px-1 py-px text-[12px] text-sky-100">
    {children}
  </code>
);

export const Block: React.FC<{ children: string }> = ({ children }) => (
  <pre className="overflow-x-auto bg-slate-900/80 px-3 py-2 text-[11px] leading-relaxed text-sky-100">
    {children}
  </pre>
);

export const Link: React.FC<React.PropsWithChildren<{ href: string }>> = ({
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

/** A "How do I use these?" dialog, its steps the children. */
export const HowToDialog: React.FC<
  React.PropsWithChildren<{ open: boolean; onClose: () => void }>
> = ({ open, onClose, children }) => {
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

        {children}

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
