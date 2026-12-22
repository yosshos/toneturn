// The velocities a drill asks for, note by note (a player who does exactly what the page says): shared by the catalogue sweep
// (drills.test.ts) and the Touch tests. Only the goals whose level changes inside the take; an even level or a plain voicing
// is the caller's own constant (undefined here).
import type { Drill, ExpNote } from '../src/engine/drills/types';

const LEVEL: Record<string, number> = { pp: 25, p: 49, mp: 64, mf: 80, f: 98, ff: 118 };
const LOW = 45;
const HIGH = 108;

/** Balance L7–L8: the leading notes (accent) of each hand rise and fall through their hairpins, their hand's other notes 22
 *  under them, and a hand that only accompanies plays its written level (22 under the lead when none is written). */
export function askedVel(d: Drill): ((n: ExpNote) => number) | undefined {
  if (d.goal.dynamics === 'terraced') return (n) => LEVEL[n.dynMark ?? 'mf'];
  if (d.goal.dynamics !== 'voicing' || !d.notes.some((n) => n.accent && n.hair)) return undefined;
  const at = new Map<ExpNote, number>();
  for (const h of ['R', 'L'] as const) {
    const lead = d.notes.filter((n) => n.hand === h && n.accent).sort((a, b) => a.beat - b.beat);
    let v = LOW;
    for (let i = 0; i < lead.length; ) {
      let j = i;
      while (j + 1 < lead.length && lead[j + 1].hair === lead[i].hair) j++;
      const from = v;
      const to = lead[i].hair === 'cresc' ? HIGH : lead[i].hair === 'dim' ? LOW : v;
      // a run that starts on its own level counts its first note as the start; one that turns has already left it
      const first = i === 0 || !lead[i - 1].hair ? 0 : 1;
      for (let k = i; k <= j; k++) at.set(lead[k], from + ((to - from) * (k - i + first)) / Math.max(1, j - i + first));
      v = to;
      i = j + 1;
    }
  }
  const leads = [...at.keys()];
  const near = (n: ExpNote, own: boolean): number => {
    const xs = leads.filter((l) => (!own || l.hand === n.hand) && l.beat <= n.beat + 1e-6).sort((a, b) => b.beat - a.beat);
    return Math.max(8, (xs[0] ? at.get(xs[0])! : LOW) - 22);
  };
  const ledHands = new Set(leads.map((l) => l.hand));
  return (n) => at.get(n) ?? (ledHands.has(n.hand) ? near(n, true) : n.dynMark ? LEVEL[n.dynMark] : near(n, false));
}
