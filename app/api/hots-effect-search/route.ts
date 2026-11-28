// GET /api/hots-effect-search?q=<ask>: Heroes of the Storm's effect models for a plain-words ask,
// best first, as /api/effect-search answers for StarCraft II's (lib/effect-search,
// lib/effect-search/route.ts).

import {
  effectSearch,
  HOTS_EFFECT_SEARCH,
} from "@/lib/effect-search/search";
import { effectSearchRoute } from "@/lib/effect-search/route";

export const dynamic = "force-dynamic";

export const GET = effectSearchRoute(
  effectSearch(HOTS_EFFECT_SEARCH),
  HOTS_EFFECT_SEARCH.label,
);
