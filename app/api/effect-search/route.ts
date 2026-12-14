// GET /api/effect-search?q=<ask>: StarCraft II's effect models for a plain-words Ask, best first
// (lib/effect-search). &kind=burst,beam keeps only effects of those Kinds.
// The route itself, with its rate limit, warm-up and errors, is lib/ranked-search/route.ts.

import { searchRoute } from "@/lib/ranked-search/route";
import { SC2_EFFECT_SEARCH } from "@/lib/effect-search/search";

export const dynamic = "force-dynamic";

export const GET = searchRoute(SC2_EFFECT_SEARCH);
