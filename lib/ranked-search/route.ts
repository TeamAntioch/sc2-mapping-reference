// The GET handler of every Ranked Search's route (app/api/*-search): ?q=<ask> answers an Ask, best
// first; &kind=burst,beam keeps it to those Kinds, on a search that has them, and a search's other
// filters work the same way (&race=zerg); ?warm loads the
// search on this instance without asking anything, so the first real Ask doesn't pay for the cold
// start. Warming is free after the first call, so it isn't rate limited.
//
// Every Ask counts against its IP's rate limit, and Jev is called only within the Daily Budget:
// the searches share both (lib/search-limits).

import { type NextRequest, NextResponse } from "next/server";

import { kindsParam, type RankedSearch } from "@/lib/ranked-search/ranked-search";
import { type Limits, openLimits } from "@/lib/search-limits";

/**
 * The caller's address as the proxy in front gives it: Vercel's x-real-ip, else the last hop of
 * x-forwarded-for, the one the proxy added. The first hop is whatever the caller sent, so keying on
 * it would let a caller pick a fresh rate-limit bucket for every Ask.
 */
const clientIp = (request: NextRequest): string =>
  request.headers.get("x-real-ip")?.trim() ||
  request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
  "unknown";

const NO_STORE = { "cache-control": "no-store" };

export function searchRoute<Hit, Kind extends string>(
  search: RankedSearch<Hit, Kind>,
  { limits = openLimits() }: { readonly limits?: Limits } = {},
) {
  const tag = `[${search.label}]`;

  return async function GET(request: NextRequest) {
    const params = request.nextUrl.searchParams;
    if (params.has("warm")) {
      const started = performance.now();
      try {
        await search.warm();
        return NextResponse.json(
          { warm: true, ms: Math.round(performance.now() - started) },
          { headers: NO_STORE },
        );
      } catch (error) {
        console.error(`${tag} warm-up failed:`, error);
        return NextResponse.json({ warm: false }, { status: 500 });
      }
    }

    const ask = params.get("q")?.trim() ?? "";
    if (!ask)
      return NextResponse.json(
        { error: "Ask for something with ?q=" },
        { status: 400 },
      );

    const rate = await limits.rate(clientIp(request));
    if (!rate.ok) {
      return NextResponse.json(
        { error: `Too many searches: try again in ${rate.retryAfter} s` },
        { status: 429, headers: { "retry-after": String(rate.retryAfter) } },
      );
    }

    try {
      return NextResponse.json(
        await search.search(
          ask,
          kindsParam(search.kinds, params.get("kind")),
          limits.budget,
          ...(search.filters
            ? [
                Object.fromEntries(
                  Object.entries(search.filters).map(([name, values]) => [
                    name,
                    kindsParam(values, params.get(name)),
                  ]),
                ),
              ]
            : []),
        ),
        { headers: NO_STORE },
      );
    } catch (error) {
      console.error(`${tag} search failed:`, error);
      return NextResponse.json(
        { error: "The search couldn't run" },
        { status: 500 },
      );
    }
  };
}
