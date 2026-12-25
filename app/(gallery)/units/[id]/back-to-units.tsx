"use client";

/** Back to the gallery: to the visitor's own search, chips and place in it when they came from there. */
export const BackToUnits: React.FC = () => (
  <a
    href="/units"
    onClick={(event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      const from = document.referrer ? new URL(document.referrer) : undefined;
      if (from?.origin !== window.location.origin || from.pathname !== "/units") return;
      event.preventDefault();
      window.history.back();
    }}
    className="text-sky-300 transition-colors hover:text-cyan-100"
  >
    ◂ All units
  </a>
);
