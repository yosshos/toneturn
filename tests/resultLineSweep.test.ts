// L-127 / L-128 / L-143 / L-153 (owner 2026-12-06): what the staff shows, what the grade says, what Toni says and what the
// tempo does agree, and the line after a take is ONE short line in plain musical words. Sweeps over every result-line
// generator of the piano practice loop — the key session (ksAfter, through the real coach), the family coach's miss line,
// the staff's first-fault line (takeSpots spotLine), the grader's own line (analyzeTake why) and the piece coach's take
// line — on clean, missed, octave-off, one-slip and rushing takes: at most RESULT_WORDS words, RESULT_CHARS characters
// (one line at 390 px), and never a raw token ("(+7 more)", "beat 1.99", an id).
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { catalog, generate } from '../src/engine/drills/generate';
import { coachAfter, coachStart, coachTake, missLine, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { analyzeTake, expTimeMs, onsetDrift, setGradeTier } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type PlayedNote, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import { RAW_TOKEN, RESULT_CHARS, RESULT_WORDS, wordCount } from '../src/engine/drills/coachPhrases';
import { plainWhere, spotLine, takeSpots } from '../src/engine/drills/takeSpots';
import { markOf, markWin } from '../src/engine/noteMarks';
import { noTempoPenalty } from '../src/engine/tempo/step';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { cleanTake, practiseBars, weakSpots, type SummaryTake } from '../src/engine/piece/summary';
import { takeFeedbackParts } from '../src/engine/piece/feedback';
import { composeTake } from '../src/speech/takeSpeech';
import type { FamilyDef } from '../src/engine/drills/generate';
import type { PlanState } from '../src/engine/piece/coach';

const fits = (s: string) => wordCount(s) <= RESULT_WORDS && s.length <= RESULT_CHARS;
const bad = (s: string) => (fits(s) && !RAW_TOKEN.test(s) ? null : `${s.length} ch / ${wordCount(s)} w: "${s}"`);

beforeEach(() => setGradeTier(3));

/** A take of `d` at ♩`bpm`: every written note, its time moved by `off(column, columns)` ms (a chord moves together) and
 *  its pitch by `shift(i)`. */
function play(d: Drill, bpm: number, o: { off?: (c: number, n: number) => number; shift?: (i: number) => number; drop?: (i: number) => boolean } = {}): PlayedNote[] {
  const out: PlayedNote[] = [];
  const cols = [...new Set(d.notes.map((n) => n.beat))].sort((a, b) => a - b);
  d.notes.forEach((n, i) => {
    if (o.drop?.(i)) return;
    const on = expTimeMs(d, n.beat, bpm) + (o.off?.(cols.indexOf(n.beat), cols.length) ?? 0);
    out.push({ pitch: n.pitch + (o.shift?.(i) ?? 0), on, off: on + (n.dur * 60000) / bpm - 20, vel: 72 });
  });
  return out;
}

type Player = (d: Drill, bpm: number) => PlayedNote[];
const PLAYERS: Record<string, Player> = {
  clean: (d, b) => play(d, b),
  scatter35: (d, b) => play(d, b, { off: (c) => [35, -35, 20, -20, 0][c % 5] }),
  oneWrong: (d, b) => play(d, b, { shift: (i) => (i === Math.floor(d.notes.length / 2) ? 1 : 0) }),
  manyWrong: (d, b) => play(d, b, { shift: (i) => (i % 3 === 1 ? 1 : 0) }),
  missing: (d, b) => play(d, b, { drop: (i) => i % 4 === 2 }),
  octaveUp: (d, b) => play(d, b, { shift: () => 12 }),
  leftOctave: (d, b) => play(d, b, { shift: (i) => (d.notes[i].hand === 'L' ? -12 : 0) }),
  rushing: (d, b) => play(d, b, { off: (c, n) => -Math.round((c / Math.max(1, n - 1)) * 260) }),
  dragging: (d, b) => play(d, b, { off: (c, n) => Math.round((c / Math.max(1, n - 1)) * 260) }),
};

/** The take as the screen grades it, with the staff's first-fault line as `mistake` (Drills coachNext). */
function graded(d: Drill, bpm: number, p: PlayedNote[]): TakeMetrics {
  const m = analyzeTake(d, bpm, p);
  if (m.verdict === 'clean') return m;
  const l = spotLine(d, takeSpots(d, m, p, bpm).spots, bpm);
  return l ? { ...m, mistake: l } : m;
}

// ------------------------------------------------------------------ the key session (the real coach)
const fams = families('piano');
const T0 = Date.parse('2026-12-06T08:00:00');
function keySession(name: string, key: number, tier: number, max = 40) {
  const items: Record<string, ItemState> = {};
  const fam = keySessionLadder(fams, key, 'major', tier, items, { instrument: 'piano', now: T0 }) as FamilyDef;
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true });
  const out: { line: string; he: string; end: boolean; m: TakeMetrics; t: CoachTake; next?: number }[] = [];
  const names = Object.keys(PLAYERS);
  for (let n = 0; n < max; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const d = t.play ? subDrill(t.drill, t.play.per) : t.drill;
    const bpm = t.play?.bpm ?? t.bpm;
    // the named player, mixed with clean takes so the session moves on through new stages and tempi
    const who = name === 'mixed' ? names[n % names.length] : n % 3 === 2 ? 'clean' : name;
    const m = t.stage === 'free' ? graded(d, bpm, play(d, bpm)) : graded(d, bpm, PLAYERS[who](d, bpm));
    const s0 = items[t.drill.itemId] ?? newItem(t.drill);
    items[t.drill.itemId] = t.stage === 'free' ? withStageTake(s0, 'free', m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill) }).state;
    now += 25_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
    out.push({ line: nx.line.en, he: nx.line.he, end: nx.end, m, t });
    c = nx.state;
    if (nx.end) break;
  }
  return out;
}

describe('L-127 / L-128: the key session line after every take is one short line in plain words', () => {
  for (const name of [...Object.keys(PLAYERS), 'mixed']) {
    it(`${name} takes (B major and E♭ major, tiers 1 and 4)`, () => {
      const over: string[] = [];
      for (const [key, tier] of [[11, 1], [3, 4]] as const)
        for (const r of keySession(name, key, tier)) {
          if (r.end) continue; // the session's end debrief is the long one
          // owner rule 2026-12-11: a missed take's line leads with the measured diagnosis (what was measured; its aim),
          // which never gives way — the diagnosis itself is held to one short line, and what comes next to 8 words more
          const dg = r.m.verdict === 'clean' ? null : missWhy(r.m).en;
          const rest = dg && r.line.startsWith(dg) ? r.line.slice(dg.length).replace(/^\.\s*/, '') : null;
          // (a step-down's line is its own form, stepLine.ts: the share right against the bar, what comes off and the way back)
          if (/^At ♩\d+: \d+% right \(clean is 95%\)\. /.test(r.line)) continue;
          const b = rest !== null ? bad(dg!) ?? (wordCount(rest) > 8 || RAW_TOKEN.test(rest) ? `next part ${wordCount(rest)} w: "${r.line}"` : null) : bad(r.line);
          if (b) over.push(`${r.t.stageInfo?.code} ${r.m.verdict}: ${b}`);
          if (RAW_TOKEN.test(r.he)) over.push(`he: ${r.he}`);
        }
      expect(over).toEqual([]);
    });
  }
});

// ------------------------------------------------------------------ the family coach (By topic, the workout's drill block)
// WK-03 / L-127 (owner rule: one short line after a take): the topic coach's line after a clean or a missed take — the
// verdict, then the next task by the head of its title only ("Next: C major cadence, ♩60."), the thinner click said once.
function familyRun(famId: string, who: string, max = 30) {
  const fam = catalog().find((f) => f.id === famId)!;
  const items: Record<string, ItemState> = {};
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true });
  const out: { line: string; he: string; end: boolean; dg: string | null }[] = [];
  for (let n = 0; n < max; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const d = t.drill;
    const pl = n % 3 === 2 ? 'clean' : who;
    const m = t.stage === 'free' ? graded(d, t.bpm, play(d, t.bpm)) : graded(d, t.bpm, PLAYERS[pl](d, t.bpm));
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' ? withStageTake(s0, 'free', m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    now += 25_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    out.push({ line: nx.line.en, he: nx.line.he, end: nx.end, dg: m.verdict === 'clean' ? null : missWhy(m).en });
    c = nx.state;
    if (nx.end) break;
  }
  return out;
}
describe('WK-03 / L-127: the topic coach line after every take is one short line', () => {
  for (const fam of ['scales', 'cadences'])
    for (const who of ['clean', 'oneWrong', 'missing'])
      it(`${fam}, ${who} takes`, () => {
        const over: string[] = [];
        for (const r of familyRun(fam, who)) {
          if (r.end) continue;
          // (a missed variation leads with its measured diagnosis, which never gives way: what comes next is held to 8 words, as above)
          if (r.dg && r.line.startsWith(r.dg) && wordCount(r.dg) <= RESULT_WORDS && wordCount(r.line.slice(r.dg.length).replace(/^\.\s*/, '')) <= 8) continue;
          // (words, not characters: a stage title can be long, the line stays one sentence or two)
          if (wordCount(r.line) > RESULT_WORDS || RAW_TOKEN.test(r.line)) over.push(`${wordCount(r.line)} w: "${r.line}"`);
          if (wordCount(r.he) > RESULT_WORDS + 2) over.push(`he: ${r.he}`);
        }
        expect(over).toEqual([]);
      });
});

// ------------------------------------------------------------------ every piano drill kind: the grader, the staff, the coach
const KINDS = ['scale', 'arp-triad', 'hl-3b', 'hl-3t', 'kp-block', 'v-triads', 'v-sevenths', 'cadence-1'];
const drills: Drill[] = [];
for (const k of KINDS) {
  outer: for (const f of catalog())
    for (const l of f.levels)
      for (const s of l.specs)
        if (String(s.kind) === k) {
          for (const key of [0, 8]) drills.push(generate({ ...s, key } as never));
          break outer;
        }
}

describe('L-127 / L-128: the miss line, the staff line and the grader line, every piano drill kind × every take kind', () => {
  it('found the drill kinds', () => expect(drills.length).toBeGreaterThanOrEqual(KINDS.length * 2 - 2));
  for (const [name, player] of Object.entries(PLAYERS))
    it(`${name}`, () => {
      const over: string[] = [];
      for (const d of drills) {
        const bpm = Math.max(60, d.startBpm);
        const p = player(d, bpm);
        const m = graded(d, bpm, p);
        if (m.verdict === 'clean') continue;
        for (const [what, s] of [['missLine', missLine(m).en], ['why', m.why.en], ['spot', m.mistake?.en ?? '']] as const) {
          if (!s) continue;
          // the line Toni shows: the diagnosis plus "— again." / a short tempo ("♩100") must still fit
          const b = bad(`${s.replace(/\.$/, '')}. Again.`);
          if (b) over.push(`${d.itemId} ${what}: ${b}`);
        }
      }
      expect(over).toEqual([]);
    });
});

// ------------------------------------------------------------------ L-153: the staff and the verdict agree
describe('L-153: all green never comes with "Not yet"; a timing miss is marked where it is', () => {
  for (const tier of [-1, 0, 3, 6])
    it(`tier ${tier}: every drill kind, ±35 ms scatter and rushing`, () => {
      setGradeTier(tier);
      const bad: string[] = [];
      for (const d of drills)
        for (const who of ['scatter35', 'rushing', 'dragging', 'clean']) {
          const bpm = Math.max(60, d.startBpm);
          const m = analyzeTake(d, bpm, PLAYERS[who](d, bpm));
          const win = markWin(m);
          const marks = m.perNote.map((r) => markOf(r, win));
          const allOk = marks.every((k) => k === 'ok') && !(m.extras ?? []).length;
          // (a fault the heads do not carry — the dynamics, the pedal — is named in the line; this is about time)
          if (allOk && m.verdict === 'not' && m.timingFail) bad.push(`${d.itemId} ${who}: all heads green, verdict "not" (${m.why.en})`);
        }
      expect(bad).toEqual([]);
    });
});

// ------------------------------------------------------------------ L-143: rushing is named and holds the tempo
describe('L-143: a rushed take with every note right names the rushing and holds the tempo', () => {
  it('every drill kind with at least 8 notes', () => {
    const out: string[] = [];
    for (const d of drills.filter((x) => new Set(x.notes.map((n) => n.beat)).size >= 6)) {
      const bpm = Math.max(60, d.startBpm);
      // (an item whose plain take already misses on something else — the accents — is not a rushing-only take)
      if (analyzeTake(d, bpm, play(d, bpm)).verdict !== 'clean') continue;
      for (const who of ['rushing', 'dragging'] as const) {
        const m = analyzeTake(d, bpm, PLAYERS[who](d, bpm));
        if (m.verdict === 'clean') continue;
        if (!m.drift?.only) out.push(`${d.itemId} ${who}: no drift (${m.why.en})`);
        else {
          if (!(who === 'rushing' ? /ahead of the click/i : /behind the click/i).test(m.why.en)) out.push(`${d.itemId}: "${m.why.en}"`);
          if (!noTempoPenalty(m)) out.push(`${d.itemId}: tempo penalty`);
          if (!/click/.test(missLine(m).en)) out.push(`${d.itemId} missLine: "${missLine(m).en}"`);
        }
      }
    }
    expect(out).toEqual([]);
  });
  it('onsetDrift: scatter is no drift; a steady run-away is', () => {
    const exp = Array.from({ length: 16 }, (_, i) => ({ beat: i * 0.5, pitch: 60, hand: 'R' })) as never;
    const T = Array.from({ length: 16 }, (_, i) => i * 300);
    expect(onsetDrift(exp, T, T.map((_, i) => [35, -35, 20, -20][i % 4]), 45, 600)).toBeNull();
    expect(onsetDrift(exp, T, T.map((_, i) => -i * 15), 45, 600)?.dir).toBe('rush');
    expect(onsetDrift(exp, T, T.map((_, i) => i * 15), 45, 600)?.dir).toBe('drag');
  });
});

// ------------------------------------------------------------------ L-128: plain musical words
describe('L-128: where, in plain words', () => {
  it('plainWhere: a note a hair before a beat is that beat; the last beat rolls over', () => {
    expect(plainWhere(2, 0.99, 4)).toEqual({ bar: 2, beat: 2 });
    expect(plainWhere(2, 1.5, 4)).toEqual({ bar: 2, beat: 2 });
    expect(plainWhere(3, 3.9, 4)).toEqual({ bar: 4, beat: 1 });
    expect(plainWhere(1, 0, 3)).toEqual({ bar: 1, beat: 1 });
  });
  it('RAW_TOKEN rejects raw codes and lets plain words pass', () => {
    for (const s of ['Chord 6 came early (+23 more)', 'Bar 2, beat 1.99 came late', 'scales:scale:8:R', '+7 more']) expect(RAW_TOKEN.test(s)).toBe(true);
    for (const s of ['Bar 3, beat 2: G♭ instead of G', '+12 XP', 'You ran ahead of the click — stay with it. ♩100 quarters.']) expect(RAW_TOKEN.test(s)).toBe(false);
  });
});

// ------------------------------------------------------------------ the piece coach
const ptake = (o: Partial<SummaryTake>): SummaryTake => ({ at: '2026-12-06T08:00:00Z', durMs: 9000, src: 'midi', kind: 'rep', chunk: 'c1', from: 0, to: 3, tempo: 80, clean: true, acc: 1, ...o });
describe('the piece coach: counts and weak bars agree with the staff (L-144, S-142)', () => {
  it('a passed take with one wrong note is not clean', () => {
    expect(cleanTake(ptake({}))).toBe(true);
    expect(cleanTake(ptake({ wrongBars: { 2: 1 } }))).toBe(false);
    expect(cleanTake(ptake({ wrongBars: { 2: 0 } }))).toBe(true);
  });
  it('one wrong note in a session still names its bar, and "Practise these" has a bar', () => {
    const end = { chunks: [], log: [], target: 100, done: false } as unknown as PlanState;
    const w = weakSpots([ptake({}), ptake({ wrongBars: { 2: 1 } }), ptake({})], end);
    expect(w.map((x) => x.from)).toEqual([2]);
    expect(practiseBars(w)).toEqual([2]);
  });
  it('the take line is one short line, in plain words', () => {
    const over: string[] = [];
    for (const wrong of [0, 1, 2, 7])
      for (const clean of [true, false])
        for (const next of [null, 'Bars 5–8, ♩ = 60.'])
          for (const result of [null, 'A little slower, ♩ = 58.', 'Up to ♩ = 86.']) {
            // (owner 2026-12-17: the take's words and the next instruction are ONE sentence — speech/takeSpeech.ts)
            const s = composeTake({ feedback: takeFeedbackParts({ wrong, clean, issue: clean ? null : 'Bar 3: F♯4 instead of G4.', result, same: !next }, 'en'), next: next ? [next] : [] }, { sentence: true }).line;
            if (wordCount(s) > 14 || RAW_TOKEN.test(s)) over.push(s);
          }
    expect(over).toEqual([]);
  });
});
