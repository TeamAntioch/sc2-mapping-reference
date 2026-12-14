// GET /api/hots-effect-search?q=<ask>: Heroes of the Storm's effect models for a plain-words Ask,
// best first, as /api/effect-search answers for StarCraft II's (lib/effect-search).
// The route itself, with its rate limit, warm-up and errors, is lib/ranked-search/route.ts.

import { searchRoute } from "@/lib/ranked-search/route";
import { HOTS_EFFECT_SEARCH } from "@/lib/effect-search/search";

export const dynamic = "force-dynamic";

export const GET = searchRoute(HOTS_EFFECT_SEARCH);
