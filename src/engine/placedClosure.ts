// A step below the highest placed step of its ladder is never "New" (owner 2026-12-18): a level test places by the
// start's number and by difficulty, and a step that sat between placed steps (minor scales, Level 1, between placed
// steps at Levels 0 and 2) stayed New beside Placed ones, its difficulty score being above the placed level. The one
// rule: every step of a lower rank than the highest placed step is placed too (it shows hollow, and practice confirms it:
// "Not yet checked"). Pure and generic: the items, the placed set and the rank (a content level, a position) are data.

/** `placed` plus every item of `items` whose rank is below the highest rank in `placed`. An item with no rank is neither
 *  counted nor added; elements of `placed` outside `items` stay as they are. */
export function closeBelowPlaced<T>(items: readonly T[], placed: ReadonlySet<T>, rank: (x: T) => number | null): Set<T> {
  const out = new Set(placed);
  let top = -Infinity;
  for (const x of items) {
    const r = placed.has(x) ? rank(x) : null;
    if (r !== null && r > top) top = r;
  }
  if (top === -Infinity) return out;
  for (const x of items) {
    const r = rank(x);
    if (r !== null && r < top) out.add(x);
  }
  return out;
}
