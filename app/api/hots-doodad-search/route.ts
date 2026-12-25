// GET /api/hots-doodad-search?q=<ask>: Heroes of the Storm's doodads for a plain-words Ask, best
// first (lib/hots-doodad-search).
// The route itself, with its rate limit, warm-up and errors, is lib/ranked-search/route.ts.

import { searchRoute } from "@/lib/ranked-search/route";
import { HOTS_DOODAD_SEARCH } from "@/lib/hots-doodad-search/search";

export const dynamic = "force-dynamic";

export const GET = searchRoute(HOTS_DOODAD_SEARCH);
