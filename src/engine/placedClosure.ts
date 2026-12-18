// A step below the highest placed step of its ladder is never "New" (owner 2026-12-18): a level test places by the
// start's number and by difficulty, and a step that sat between placed steps (minor scales, Level 1, between placed
// steps at Levels 0 and 2) stayed New beside Placed ones, its difficulty score being above the placed level. The one
// rule: every step of a lower rank than the highest placed step is placed too (it shows hollow, and practice confirms it:
// "Not yet checked"). Pure and generic: the items, the placed set, the rank (a content level, a position) and the ladder
// (the sequence a step belongs to) are data. A family may hold several ladders (the improv stages: lines and vocabulary,
// two sub-areas, two units of the level test): a placed step never places a step of another ladder.

/** `placed` plus every item of `items` whose rank is below the highest rank placed in its own ladder (`ladder`; absent =
 *  one ladder). An item with no rank is neither counted nor added; elements of `placed` outside `items` stay as they are. */
export function closeBelowPlaced<T>(items: readonly T[], placed: ReadonlySet<T>, rank: (x: T) => number | null, ladder: (x: T) => string = () => ''): Set<T> {
  const out = new Set(placed);
  const top = new Map<string, number>();
  for (const x of items) {
    const r = placed.has(x) ? rank(x) : null;
    if (r === null) continue;
    const l = ladder(x);
    if (r > (top.get(l) ?? -Infinity)) top.set(l, r);
  }
  if (!top.size) return out;
  for (const x of items) {
    const r = rank(x);
    if (r !== null && r < (top.get(ladder(x)) ?? -Infinity)) out.add(x);
  }
  return out;
}
