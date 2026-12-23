// GET /api/unit-search?q=<ask>: StarCraft II's Units for a plain-words Ask, best first, each once
// with its best-fitting look (lib/unit-search). &kind=hero and &race=zerg,terran keep only Units of
// those Kinds and Races.
// The route itself, with its rate limit, warm-up and errors, is lib/ranked-search/route.ts.

import { searchRoute } from "@/lib/ranked-search/route";
import { UNIT_SEARCH } from "@/lib/unit-search/search";

export const dynamic = "force-dynamic";

export const GET = searchRoute(UNIT_SEARCH);
