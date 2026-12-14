// GET /api/doodad-search?q=<ask>: doodads for a plain-words Ask, best first (lib/doodad-search).
// The route itself, with its rate limit, warm-up and errors, is lib/ranked-search/route.ts.

import { searchRoute } from "@/lib/ranked-search/route";
import { DOODAD_SEARCH } from "@/lib/doodad-search/search";

export const dynamic = "force-dynamic";

export const GET = searchRoute(DOODAD_SEARCH);
