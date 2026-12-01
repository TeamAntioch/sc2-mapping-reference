"use client";

import { track as vercelTrack } from "@vercel/analytics";

/**
 * The custom events sent to Vercel Web Analytics. Each event has at most two properties, the most
 * Pro allows: the thing acted on (`item`) and where (`page`). A property longer than 255 characters
 * is cut to fit, as Vercel requires.
 */
export type AnalyticsEvent =
  /** A search that answered: what was asked, on which page (and with which kind chips). */
  | "Search"
  /** The same search, sent as well when nothing at all was listed for it. */
  | "Search: no results"
  /** The same search, when its matches below the certainty cutoff were asked for. */
  | "Search: show weaker matches"
  | "Download map"
  | "Download mod"
  | "Palette add"
  | "Palette remove"
  | "Palette open"
  | "Palette close"
  | "Setting: thumbnail size"
  | "Setting: exact matches"
  | "Setting: semantic matches"
  | "Setting: semantic certainty";

const MAX_LENGTH = 255;

/** The page a visitor is on, as the gallery's first path segment ("doodads", "sets", or "home"). */
export const currentPage = (): string =>
  typeof window === "undefined"
    ? ""
    : window.location.pathname.split("/").filter(Boolean)[0] || "home";

/** The page a search was made on, with the kind chips picked: "sets (room)". */
export const searchPage = (kinds: readonly string[]): string =>
  kinds.length
    ? `${currentPage()} (${[...kinds].sort().join(", ")})`
    : currentPage();

/** Sends one event; `page` defaults to the page the visitor is on. */
export const track = (
  event: AnalyticsEvent,
  item: string,
  page: string = currentPage(),
) => {
  try {
    vercelTrack(event, {
      item: item.slice(0, MAX_LENGTH),
      page: page.slice(0, MAX_LENGTH),
    });
  } catch {
    // Analytics must never break the page.
  }
};

const pendingSettings = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * Sends a settings change once it has stayed put for a second, so dragging a slider across its
 * steps sends only where it stopped.
 */
export const trackSetting = (
  event: Extract<AnalyticsEvent, `Setting: ${string}`>,
  value: string,
) => {
  const page = currentPage();
  clearTimeout(pendingSettings.get(event));
  pendingSettings.set(
    event,
    setTimeout(() => {
      pendingSettings.delete(event);
      track(event, value, page);
    }, 1000),
  );
};
