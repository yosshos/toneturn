// After "Today's lick" (a rule card no take could ever keep: the grader was never told which lick), every rule card of every
// improvisation stage is proved keepable: a line made for the card, played on the stage's own take through the real grader
// (improvChecks: the stage's chart, split, swing and licks), reaches the card's share. Lines are built by rule, not music.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { improvChecks } from '../src/engine/drills/analyze';
import { stageRunsIn, STAGES } from '../src/engine/improv/stageLadder';
import { stageSpecOf } from '../src/engine/improv/stageGen';
import { probeLickIds, stageProbeDrill } from '../src/engine/improv/testProbe';
import { lickPlaces } from '../src/engine/improv/todayLick';
import { lickById, type Lick } from '../src/engine/licks';
import { pairTriads, TRIAD_PAIRS } from '../src/engine/theoryPlay';
import { qualityOfIntervals } from '../src/engine/lickDetect';
import type { Drill } from '../src/engine/drills/types';
import { chordToneLine, perfectLine, played, type LineNote } from './helpers/stagePerfect';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
type Span = { at: number; beats: number; root: number; iv: number[] };
const M = (d: Drill) => d.meter || 4;
const bars = (d: Drill) => Math.round(d.beats / M(d));
const spanAt = (d: Drill, b: number): Span => d.goal.improv!.spans.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6)!;
const spans = (d: Drill): Span[] => d.goal.improv!.spans;
/** The pitch of a chord degree above C5, near `near`. */
const at = (s: Span, iv: number, low = 72) => low + mod12(s.root + iv - low);
const n = (beat: number, pitch: number, dur = 0.9): LineNote => ({ beat, pitch, dur });
/** One phrase a bar on the given beats, made of the bar's chord. */
const perBar = (d: Drill, f: (s: Span, bar: number, b0: number) => LineNote[], which: (bar: number) => boolean = () => true): LineNote[] => Array.from({ length: bars(d) }, (_, k) => k).filter(which).flatMap((k) => f(spanAt(d, k * M(d)), k, k * M(d)));
/** The base line with a device landing on the 3rd on beat 1 of every bar but the first: offsets before it, in eighths. */
const enclosure = (offs: number[]) => (d: Drill): LineNote[] => {
  const base = chordToneLine(d).map((x) => ({ ...x, pitch: x.pitch + 12 }));
  const out = perBar(d, (s, bar, b0) => (bar === 0 ? [] : [...offs.map((o, i) => n(b0 - (offs.length - i) * 0.5, at(s, s.iv[1]) + o, 0.45)), n(b0, at(s, s.iv[1]))]));
  const from = offs.length * 0.5;
  return [...base.filter((x) => !out.some((y) => Math.abs(y.beat - x.beat) < 0.05) && !(((x.beat % M(d)) + from >= M(d) - 1e-6) && x.beat > 0)), ...out].sort((a, b) => a.beat - b.beat);
};
const lickOn = (l: Lick, bar: number, key: number, d: Drill, dBeat = 0, take = l.notes.length): LineNote[] => l.notes.slice(0, take).map(([semi, beat, dur]) => n(bar * M(d) + beat + dBeat, 72 + key + semi, dur * 0.9));
const licksOf = (d: Drill): Lick[] => (d.goal.improv!.licks ?? []).flatMap((id) => lickById(id) ?? []);
/** Lick after lick from bar 0, each where it fits. */
const lickChain = (d: Drill, o: { varied?: boolean } = {}): LineNote[] => {
  const out: LineNote[] = [];
  const used = new Set<string>();
  let bar = 0;
  const all = licksOf(d).map((l) => ({ l, places: lickPlaces(l, { ...d, goal: { ...d.goal, improv: { ...d.goal.improv!, cards: [] } } }) }));
  while (bar < bars(d)) {
    const fit = all.filter((x) => x.places.some((p) => p.bar === bar)).sort((a, b) => Number(used.has(a.l.id)) - Number(used.has(b.l.id)) || a.l.notes.length - b.l.notes.length)[0];
    if (!fit) {
      bar++;
      continue;
    }
    used.add(fit.l.id);
    const p = fit.places.find((x) => x.bar === bar)!;
    const ns = lickOn(fit.l, bar, p.key, d, 0, o.varied ? Math.max(3, Math.ceil(fit.l.notes.length * 0.7)) : undefined);
    out.push(...ns);
    bar = Math.floor(ns[ns.length - 1].beat / M(d) + 1e-6) + 1;
  }
  return out;
};

const three = (s: Span, b0: number, up = 0) => [n(b0, at(s, s.iv[0]) + up), n(b0 + 1, at(s, s.iv[0]) + up + 2), n(b0 + 2, at(s, s.iv[0]) + up + 4, 0.5)];
const LINES: Record<string, (d: Drill) => LineNote[]> = {
  'rest-bar': (d) => chordToneLine(d).filter((x) => Math.floor(x.beat / M(d)) % 2 === 0),
  'call-response': (d) => perBar(d, (s, bar, b0) => [0, 1, 2].map((k) => n(b0 + k, at(s, s.iv[(k + bar) % 3]), k === 2 ? 0.5 : 0.9))),
  'repeat-vary': (d) => perBar(d, (_s, bar, b0) => [0, 2, 4, 5, ...((M(d) >= 4 ? bar : bar / 2) % 2 ? [7] : [])].map((iv, k) => n(b0 + k * 0.5, 72 + iv, 0.4)), (bar) => M(d) >= 4 || bar % 2 === 0),
  'start-two': (d) => perBar(d, (s, _b, b0) => [n(b0 + 1, at(s, s.iv[0])), n(b0 + 2, at(s, s.iv[1]), 0.5)]),
  approach: (d) => spans(d).flatMap((s, k) => (k ? [n(s.at - 0.5, at(s, s.iv[1]) - 1, 0.45), n(s.at, at(s, s.iv[1]), 0.4)] : [n(0, at(s, s.iv[1]))])),
  'enc-ab': enclosure([1, -1]),
  'enc-ba': enclosure([-1, 1]),
  'enc-step': (d) => {
    // (the scale step above the 3rd: a half or a whole step by the chord)
    const best = [1, 2].map((up) => enclosure([up, -1])(d));
    return best.sort((a, b) => score(d, 'enc-step', b) - score(d, 'enc-step', a))[0];
  },
  'enc-bebop': enclosure([2, 1, -1]),
  'enc-delayed': (d) => [[1, -1, -3, -1], [2, -1, -2, -1], [1, -1, -2, -1], [2, -1, -3, -1], [1, -2, -3, -1], [1, -1, -3, -2], [2, -2, -4, -2], [1, -2, -4, -2]].map((o) => enclosure(o)(d)).sort((a, b) => score(d, 'enc-delayed', b) - score(d, 'enc-delayed', a))[0],
  'end-guide': (d) => perBar(d, (s, _b, b0) => [n(b0, at(s, s.iv[0])), n(b0 + 1, at(s, s.iv[2])), n(b0 + 1.5, at(s, s.iv[1]), 0.5)]),
  'motif-dev': (d) => perBar(d, (s, bar, b0) => (bar % 2 ? three({ ...s, root: 0 }, b0, 1 + (bar % 5)) : bar === 0 ? three({ ...s, root: 0 }, b0) : [n(b0, 76), n(b0 + 1, 74), n(b0 + 2, 72, 0.5)])),
  pivot: (d) => perBar(d, (s, _b, b0) => {
    const r = at(s, s.iv[0]);
    // the root on top, down a 6th to the 3rd below it, and up the chord
    return [n(b0, r + 12, 0.45), n(b0 + 0.5, r + s.iv[1], 0.45), n(b0 + 1, r + s.iv[2], 0.45), n(b0 + 1.5, r + 12, 0.45)];
  }),
  flat9: (d) => spans(d).flatMap((s) => [n(s.at, at(s, 1))]),
  'triad-pair': (d) => spans(d).flatMap((s) => {
    const q = qualityOfIntervals(s.iv);
    const fam = q === 'maj7' || q === '6' ? 'maj7' : q === 'm7' || q === 'm6' ? 'm7' : '7';
    const pair = TRIAD_PAIRS.find((p) => p.q === fam);
    if (!pair) return [];
    const [a, b] = pairTriads(pair, s.root);
    const pcs = [...a.slice(0, 3), ...b.slice(0, 3)];
    return Array.from({ length: Math.round(s.beats * 2) }, (_, k) => n(s.at + k * 0.5, 72 + pcs[k % 6], 0.45));
  }),
  // a pentatonic on the 5th, the 2nd or (altered) the ♭3: the best of them chord by chord
  'pent-super': (d) => spans(d).flatMap((s) => {
    const one = [7, 2, 3, 0, 5, 10, 4, 9].flatMap((deg) => [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10]].map((p) => p.map((x) => x + deg)));
    const mk = (p: number[]) => p.slice(0, Math.max(1, Math.round(s.beats))).map((iv, k) => n(s.at + k, at(s, iv)));
    const alone = { ...d, goal: { ...d.goal, improv: { ...d.goal.improv!, spans: [s] } } };
    return mk(one.sort((a, b) => score(alone, 'pent-super', mk(b)) - score(alone, 'pent-super', mk(a)))[0]);
  }),
  wide: (d) => perBar(d, (s, _b, b0) => [0, 1, 2].map((k) => n(b0 + k, at(s, 0) + (k % 2 ? 7 : 0), k === 2 ? 0.3 : 0.9))),
  'double-bar': (d) => perBar(d, (s, bar, b0) => (bar % 4 ? [n(b0, at(s, s.iv[1]))] : Array.from({ length: M(d) * 4 }, (_, k) => n(b0 + k / 4, at(s, s.iv[k % 3]), 0.2)))),
  'tritone-sub': (d) => spans(d).flatMap((s) => [6, 10, 1].slice(0, Math.max(1, Math.round(s.beats))).map((iv, k) => n(s.at + k, at(s, iv)))),
  'todays-lick': (d) => perfectLine(d),
  'use-lick': (d) => lickChain(d),
  'lick-every-4': (d) => lickChain(d),
  'lick-new-key': (d) => lickChain(d),
  'lick-varied': (d) => lickChain(d, { varied: true }),
  'lick-three': (d) => lickChain(d),
};
function score(d: Drill, card: string, line: LineNote[]): number {
  const c = improvChecks({ ...d, goal: { ...d.goal, improv: { ...d.goal.improv!, cards: [card] } } }, d.startBpm, played(d, line))[0];
  return c.total ? c.ok / c.total : 0;
}

describe('every rule card of every improvisation stage can be kept', () => {
  let checked = 0;
  STAGES.forEach((st, i) => {
    for (const minor of [false, true]) {
      if (!stageRunsIn(st, minor)) continue;
      it(`${st.code}${minor ? ' minor' : ''}`, () => {
        for (const card of st.cards.flatMap((c) => c.split('|'))) {
          const g = generate({ ...stageSpecOf(i, minor), key: 0 });
          const d0 = stageProbeDrill({ ...g, goal: { ...g.goal, improv: { ...g.goal.improv!, cards: [card] } } }, { rule: null, first: false, up: false, licks: probeLickIds(st.level) });
          expect(d0.goal.improv!.cards, `${st.code}: ${card} is asked`).toEqual([card]);
          const make = LINES[card] ?? chordToneLine;
          const c = improvChecks(d0, d0.startBpm, played(d0, make(d0)))[0];
          checked++;
          expect(c.pass, `${st.code} ${card}: ${c.ok}/${c.total}`).toBe(true);
        }
      });
    }
  });
  it('the sweep covered the ladder', () => expect(checked).toBeGreaterThan(130));
});
