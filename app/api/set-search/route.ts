// GET /api/set-search?q=<ask>: cinematic sets for a plain-words Ask, best first (lib/set-search).
// &kind=room,exterior keeps only sets of those Kinds.
// The route itself, with its rate limit, warm-up and errors, is lib/ranked-search/route.ts.

import { searchRoute } from "@/lib/ranked-search/route";
import { SET_SEARCH } from "@/lib/set-search/search";

export const dynamic = "force-dynamic";

export const GET = searchRoute(SET_SEARCH);
