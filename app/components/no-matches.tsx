/**
 * What a searched gallery says when it lists nothing: that the certainty cutoff hid weaker matches,
 * with a button to show them, or that there are none.
 */
export const NoMatches: React.FC<{
  /** What the gallery lists, such as "doodads". */
  noun: string;
  /** How many matches the certainty cutoff hid. */
  weakCount: number;
  certaintyLabel: string;
  onShowWeak: () => void;
}> = ({ noun, weakCount, certaintyLabel, onShowWeak }) => (
  <div
    role="status"
    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2 text-sm text-slate-400 sm:px-5"
  >
    {weakCount === 0 ? (
      <p>No {noun} match.</p>
    ) : (
      <>
        <p>
          Nothing fits well at {certaintyLabel} certainty.{" "}
          {weakCount === 1
            ? "1 weaker match is hidden."
            : `${weakCount} weaker matches are hidden.`}
        </p>
        <button
          type="button"
          onClick={onShowWeak}
          className="clip-tab bg-cyan-400/20 px-4 py-2 font-display text-xs font-semibold uppercase tracking-[0.15em] text-cyan-100 shadow-[inset_0_-2px_0_#22d3ee] transition-colors hover:bg-cyan-400/35"
        >
          {weakCount === 1 ? "Show it anyway" : "Show them anyway"}
        </button>
      </>
    )}
  </div>
);
