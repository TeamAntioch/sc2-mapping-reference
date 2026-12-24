// Which of a HotS doodad's four sides its thumbnail shows. The renders are lit from behind, so the
// brightest side is mostly the back. The models face the corner between sides 0 and 1, so either of
// those shows the front.
import fronts from "./hots-doodad-fronts.json" with { type: "json" };

/** A drawn side: its number (the `_a0` to `_a3` of its render), how bright the model is on it, and how
 * much of a square it fills. */
export type Side = { readonly angle: number; readonly light: number; readonly filled: number };

/** What hots-doodad-fronts.json says, each by family id or by model name; a model's own entry wins. */
export type Fronts = {
  /** Things that look alike all round, and scenery: their brightest side is the best one. */
  readonly noFront: readonly string[];
  /** Things that face another way than most: the side to show. */
  readonly sides: Readonly<Record<string, number>>;
};

/** A front darker than this is lifted. */
const DARK = 15;

const brightest = <S extends Side>(sides: readonly S[]) =>
  sides.reduce((a, b) => (b.light > a.light ? b : a));

/**
 * The side for a model's thumbnail, and whether to lift it because it is a front in the dark.
 * `drawn` is the sides that show anything, at least one; `natural` is a rock or a plant.
 */
export function thumbnailSide<S extends Side>(
  family: string,
  model: string,
  natural: boolean,
  drawn: readonly S[],
  { noFront, sides }: Fronts = fronts,
): { side: S; lift: boolean } {
  const fullest = Math.max(...drawn.map(({ filled }) => filled));
  // Less than half as full as the fullest is edge-on.
  const broad = drawn.filter(({ filled }) => filled >= fullest / 2);
  const front = (side: S) => ({ side, lift: side.light < DARK });

  for (const key of [model, family]) {
    if (noFront.includes(key)) return { side: brightest(broad), lift: false };
    const named = drawn.find(({ angle }) => angle === sides[key]);
    if (named) return front(named);
  }
  const facing = broad.filter(({ angle }) => angle < 2);
  if (natural || !facing.length) return { side: brightest(broad), lift: false };
  return front(brightest(facing));
}
