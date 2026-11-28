// GET /api/effect-search?q=<ask>: StarCraft II's effect models for a plain-words ask, best first
// (lib/effect-search, lib/effect-search/route.ts).

import {
  effectSearch,
  SC2_EFFECT_SEARCH,
} from "@/lib/effect-search/search";
import { effectSearchRoute } from "@/lib/effect-search/route";

export const dynamic = "force-dynamic";

export const GET = effectSearchRoute(
  effectSearch(SC2_EFFECT_SEARCH),
  SC2_EFFECT_SEARCH.label,
);
