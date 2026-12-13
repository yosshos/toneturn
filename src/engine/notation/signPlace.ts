// Notation polish 2026-12-13 (Applicatio bar 4: the left hand's mordent on D4 sat inside the right hand's chord). Where an
// ornament sign goes, and how much room a wrong note shown beside its written head needs. Pure geometry in the drawing's
// own units (SVG user units, y down): the staff renderers (ui/ScoreView for pieces, ui/NoteViews + ui/markLayer for
// drills) measure the drawn boxes and ask here.

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Do two boxes overlap (closer than `pad` counts as touching)? */
export const boxesHit = (a: Box, b: Box, pad = 0): boolean => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

const moved = (b: Box, dy: number): Box => ({ ...b, y: b.y + dy });

export interface SignPlace {
  /** Move the sign this far down (negative: up) from where VexFlow drew it. */
  dy: number;
  /** Where it ended up against its note. */
  side: 'above' | 'below';
  /** False when no clear place was found within reach (the sign stays where it was drawn). */
  clear: boolean;
}

/**
 * An ornament sign's place. VexFlow always writes the sign above its note (over the stem tip when the stem is up), so a
 * left-hand note with its stem up puts the sign among the right hand's notes. The rule, as engraved:
 * - where it was drawn, when it touches nothing (a quarter of a staff space clear of every head, stem, beam, sign);
 * - the lower staff: below its note (under the head, or the stem tip when the stem is down) — the convention for the
 *   lower staff / lower voice when the space above is taken;
 * - otherwise nudged: the nearest clear spot up or down (the upper staff tries up first: away from the other staff).
 * `own`: the note's own boxes (heads, stem); `obstacles`: everything drawn nearby, the note's own boxes included.
 */
export function placeSign(o: { sign: Box; own: readonly Box[]; obstacles: readonly Box[]; lower: boolean; sp: number }): SignPlace {
  const pad = o.sp * 0.25;
  const clearAt = (dy: number) => o.obstacles.every((b) => !boxesHit(moved(o.sign, dy), b, pad));
  if (clearAt(0)) return { dy: 0, side: 'above', clear: true };
  const ownBottom = Math.max(...o.own.map((b) => b.y + b.h));
  const sideOf = (dy: number): 'above' | 'below' => (o.own.length && o.sign.y + dy >= ownBottom - 1e-6 ? 'below' : 'above');
  const step = o.sp / 4;
  const reach = Math.round((5 * o.sp) / step);
  if (o.lower && o.own.length) {
    // just under the note's lowest ink, then further down if something else is there
    const base = ownBottom + pad - o.sign.y;
    for (let k = 0; k <= reach; k++) if (clearAt(base + k * step)) return { dy: base + k * step, side: 'below', clear: true };
  }
  for (let k = 1; k <= reach; k++) {
    const order = o.lower ? [k * step, -k * step] : [-k * step, k * step];
    for (const dy of order) if (clearAt(dy)) return { dy, side: sideOf(dy), clear: true };
  }
  return { dy: 0, side: 'above', clear: false };
}

/**
 * The note played instead of a written one, drawn beside it (markLayer's red head, with its accidental when it sits on
 * the written note's own line). `x`: the written head's centre; `rx`: its half-width; `same`: on the written note's line
 * (an enharmonic neighbour: B for B♭); `acc`: its sign is shown. The boxes it takes and how far right of the written head's
 * centre it reaches — the room a staff keeps after that item (only where a mark needs it).
 */
export function ghostLayout(x: number, rx: number, same: boolean, acc: boolean): { gx: number; accX: number | null; right: number } {
  // the sign (≈ 1.1 head widths of text) sits between the written head and the played one, never on either
  const accW = rx * 1.15;
  const gap = rx * 0.35;
  const gx = same && acc ? x + rx + gap + accW + gap + rx * 0.92 : x + rx * 2.3;
  const accX = same && acc ? x + rx + gap + accW / 2 : null;
  return { gx, accX, right: gx + rx * 0.92 - x };
}
