// The GET handler of an effect search's route (app/api/effect-search, app/api/hots-effect-search):
// ?q=<ask> answers an ask, best first; &kind=burst,beam keeps only effects of those kinds; ?warm
// loads the search on this instance without asking anything. As the other searches do, every ask
// counts against its IP's rate limit, and Jev is called only within today's budget: the searches
// share both (lib/search-limits).

import { type NextRequest, NextResponse } from "next/server";

import { openLimits } from "@/lib/search-limits";
import { type EffectSearch, kindsParam } from "@/lib/effect-search/search";

/** The caller's address as Vercel's proxy gives it. */
const clientIp = (request: NextRequest): string =>
  request.headers.get("x-real-ip") ??
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
  "unknown";

export function effectSearchRoute(
  { warm, search }: EffectSearch,
  /** Its name in the logs, such as `effect-search`. */
  label: string,
) {
  const limits = openLimits();
  const tag = `[${label}]`;

  return async function GET(request: NextRequest) {
    const params = request.nextUrl.searchParams;
    if (params.has("warm")) {
      const started = performance.now();
      try {
        await warm();
        return NextResponse.json(
          { warm: true, ms: Math.round(performance.now() - started) },
          { headers: { "cache-control": "no-store" } },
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
        await search(ask, kindsParam(params.get("kind")), limits.budget),
        { headers: { "cache-control": "no-store" } },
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
