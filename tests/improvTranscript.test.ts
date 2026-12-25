// The improvisation line written out (owner 2026-12-20/21, docs/mockups/improv-transcript.html): the lead sheet's colours
// are the take's per-note rule verdict (two colours, never a third), open play shows no red, the quantiser writes swing
// straight and real triplets as triplets, a left hand of voicings is graded per voicing, a two-hand take is named once, and
// Select bars → Send to Encore saves exactly the selected notes over the take's chords.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_DRILL_SETTINGS, type TakeMetrics } from '../src/engine/drills/types';
import { DrillScore, transcriptTake } from '../src/ui/Drills';
import { TxCounts } from '../src/ui/ImprovTranscript';
import { ChartPrefsProvider } from '../src/ui/ChartPrefs';
import type { Settings } from '../src/storage/progress';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { STAGES } from '../src/engine/improv/stageLadder';
import { capturedNotes, classifyNotes, inferHands, type StageGoal } from '../src/engine/improv/stageMeasure';
import { EARLY_BEATS } from '../src/engine/ruleCards';
import { openGoal, quantiseLine, transcriptOf, selectionBeats } from '../src/engine/improv/transcript';
import { parseChart } from '../src/engine/charts';
import { encoreSend, encoreSrcOf, homeOf, withKeys } from '../src/engine/improv/sendToEncore';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';

const stage = (code: string): Drill => {
  const i = STAGES.findIndex((s) => s.code === code);
  return generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key: 0, tempo: STAGES[i].tempo[0] } as DrillSpec);
};
const d4c = stage('4c'); // Major ii–V–I, 8 bars × 2 choruses, swing: Dm7 | G7 | Cmaj7 | Cmaj7
const g0 = d4c.goal.stage!;
const strict: StageGoal = { ...g0, constraints: [{ id: 'pool-ct', card: 'chord-tones' }] } as StageGoal;
const T = { meter: 4, key: { fifths: 0, minor: false } };

// a line in bar 1 over Dm7: D F A C (chord tones), E (scale, not a chord tone), C♯ → D (a resolved approach), G♯ (outside)
const line = [
  { beat: 0, dur: 0.5, midi: 62 },
  { beat: 0.5, dur: 0.5, midi: 65 },
  { beat: 1, dur: 0.5, midi: 69 },
  { beat: 1.5, dur: 0.5, midi: 72 },
  { beat: 2, dur: 0.5, midi: 64 },
  { beat: 2.5, dur: 0.5, midi: 61 },
  { beat: 3, dur: 0.5, midi: 62 },
  { beat: 3.5, dur: 0.5, midi: 68 },
];

describe('colours are the rule verdict', () => {
  it('graded: each head is in (green) or out (red) exactly as its captured verdict; never a third colour', () => {
    for (const g of [g0, strict]) {
      const ns = classifyNotes(g, line);
      const t = transcriptOf(g, ns, { ...T, mode: 'graded' });
      expect(t.piece.notes.map((n) => n.midi)).toEqual(line.map((n) => n.midi));
      expect(t.colour).toEqual(ns.map((n) => n.rule));
      expect(new Set(t.colour).has('ink')).toBe(false);
      expect(t.counts.in + t.counts.out).toBe(line.length);
    }
  });
  // Played run 2026-12-23: a chord tone 10-60 ms early at a change was read against the chord before it and shown red, while the
  // pass rule (ruleCards EARLY_BEATS) gave it to the new chord.
  it('a note a hair early at a chord change is read against the chord it goes to, live and after the take', () => {
    // bar 2 is G7: its B, no chord tone of Dm7
    const ms = 60_000 / 112;
    for (const early of [0, 10, 30, 60]) {
      const at = 4 - early / ms;
      expect(classifyNotes(strict, [{ beat: at, dur: 0.8, midi: 71 }])[0].rule, `${early} ms early`).toBe('in');
      const cap = capturedNotes(strict, 112, [{ pitch: 71, on: at * ms, off: (at + 0.8) * ms, vel: 80 }] as PlayedNote[]);
      expect(cap[0], `${early} ms early`).toMatchObject({ rule: 'in', ct: true });
      expect(transcriptOf(strict, cap, { ...T, mode: 'graded', bpm: 112 }).why).toEqual([]);
    }
    // the same boundary as the pass rule: past EARLY_BEATS it is a note of the chord still sounding
    expect(classifyNotes(strict, [{ beat: 4 - EARLY_BEATS - 0.02, dur: 0.8, midi: 71 }])[0].rule).toBe('out');
    // and a tone of the old chord held to its last moment is not a tone of the new one
    expect(classifyNotes(strict, [{ beat: 3.5, dur: 0.4, midi: 69 }])[0].rule).toBe('in');
  });
  it('chord tones only: E (a scale tone) and G♯ are red; under the scale rule the resolved C♯ is an allowed approach', () => {
    const s = classifyNotes(strict, line);
    expect(s.filter((n) => n.rule === 'out').map((n) => n.midi)).toEqual([64, 61, 68]);
    const loose = classifyNotes(g0, line);
    const cs = loose.find((n) => n.midi === 61)!;
    expect(cs.rule).toBe('in');
    expect(cs.appr).toBe(true);
    expect(loose.find((n) => n.midi === 68)!.rule).toBe('out');
    const t = transcriptOf(g0, loose, { ...T, mode: 'graded' });
    expect(t.arcs).toEqual([[5, 6]]);
    expect(t.counts.appr).toBe(1);
  });
  it('every red note has a Why line naming its bar, note and chord; general jazz only behind Why', () => {
    const t = transcriptOf(strict, classifyNotes(strict, line), { ...T, mode: 'graded' });
    expect(t.why.map((w) => [w.bar, w.midi, w.sym])).toEqual([
      [1, 64, 'Dm7'],
      [1, 61, 'Dm7'],
      [1, 68, 'Dm7'],
    ]);
    expect(t.why.every((w) => w.want.kind === 'ct')).toBe(true);
    // C♯ resolves to D: in jazz in general an approach
    expect(t.why[1].elsewhere).toEqual({ kind: 'approach', to: 62 });
    expect(t.outBars).toEqual([1]);
  });
  it('live: ink while playing; the switch shows the same verdict colours', () => {
    const ns = classifyNotes(strict, line);
    expect(new Set(transcriptOf(strict, ns, { ...T, mode: 'live' }).colour)).toEqual(new Set(['ink']));
    expect(transcriptOf(strict, ns, { ...T, mode: 'live', colours: true }).colour).toEqual(ns.map((n) => n.rule));
  });
  it('the capture of a real take carries the same verdicts (stageMeasure capturedNotes)', () => {
    const bpm = 120;
    const P = 500;
    const played = line.map((n) => ({ pitch: n.midi, on: n.beat * P, off: (n.beat + n.dur) * P, vel: 80 }) as PlayedNote);
    const cap = capturedNotes(strict, bpm, played);
    expect(cap.map((n) => n.rule)).toEqual(classifyNotes(strict, line).map((n) => n.rule));
  });
});

describe('open play: no red', () => {
  it('chord tones green, every other note ink, no Why lines, nothing counted out', () => {
    const t = transcriptOf(strict, classifyNotes(strict, line), { ...T, mode: 'open' });
    expect(t.colour).toEqual(['in', 'in', 'in', 'in', 'ink', 'ink', 'in', 'ink']);
    expect(t.colour.includes('out')).toBe(false);
    expect(t.why).toEqual([]);
    expect(t.outBars).toEqual([]);
    expect(t.arcs).toEqual([]);
  });
});

describe('Play-along (open play over any chart)', () => {
  it('the chart’s chords are the form; chord tones green, the rest ink, never red', () => {
    const p = parseChart('Dm7 | G7 | Cmaj7 | Cmaj7', 4);
    const g = openGoal(p.chords, p.bars, 4, 2, 'swing');
    expect(g.chorusBeats).toBe(16);
    expect(g.scales.length).toBe(2 * p.chords.length);
    expect(g.scales.slice(0, 3).map((x) => [x.at, x.sym])).toEqual([[0, 'Dm7'], [4, 'G7'], [8, 'Cmaj7']]);
    expect(g.scales[p.chords.length].at).toBe(16);
    expect(g.scales[0].cts.sort((a, b) => a - b)).toEqual([0, 2, 5, 9]);
    const t = transcriptOf(g, classifyNotes(g, line), { ...T, mode: 'open' });
    expect(t.bars).toBe(8);
    expect(t.colour.includes('out')).toBe(false);
    expect(t.colour).toEqual(['in', 'in', 'in', 'in', 'ink', 'ink', 'in', 'ink']);
  });
});

describe('quantiser', () => {
  const R = (beat: number, midi = 60, dur = 0.4) => ({ beat, dur, midi, hand: 'R' as const });
  it('straight eighths stay on the eighths', () => {
    const q = quantiseLine([R(0), R(0.52), R(1.03), R(1.49)], { swing: false });
    expect(q.map((x) => x.start)).toEqual([0, 0.5, 1, 1.5]);
    expect(q.some((x) => x.trip)).toBe(false);
  });
  it('swung eighths (long-short) are written straight', () => {
    const q = quantiseLine([R(0), R(0.64), R(1), R(1.66), R(2), R(2.62)], { swing: true });
    expect(q.map((x) => x.start)).toEqual([0, 0.5, 1, 1.5, 2, 2.5]);
    expect(q.some((x) => x.trip)).toBe(false);
  });
  it('a real triplet is written as a triplet, also in a swing take', () => {
    const q = quantiseLine([R(0), R(1 / 3), R(2 / 3), R(1)], { swing: true });
    expect(q.slice(0, 3).map((x) => Math.round(x.start * 1000) / 1000)).toEqual([0, 0.333, 0.667]);
    expect(q.slice(0, 3).every((x) => x.trip)).toBe(true);
    expect(q[3].start).toBe(1);
  });
  it('a chord (one onset, several notes) gets one length', () => {
    const q = quantiseLine([R(0, 60, 1.9), R(0.01, 64, 1.7), R(2, 62)], { swing: false });
    expect(q[0].start).toBe(0);
    expect(q[1].start).toBe(0);
    expect(q[0].dur).toBe(q[1].dur);
  });
});

describe('two hands', () => {
  // RH line bar 1–2; LH shells under it: bar 1 Dm7 = C F A (fits), bar 2 G7 = F G♯ B over G mixolydian (G♯ does not fit)
  const rh = line.map((n) => ({ ...n, midi: n.midi + 12 }));
  const lh = [
    { beat: 0, dur: 1.9, midi: 48 },
    { beat: 0, dur: 1.9, midi: 53 },
    { beat: 0, dur: 1.9, midi: 57 },
    { beat: 4, dur: 1.9, midi: 53 },
    { beat: 4, dur: 1.9, midi: 56 },
    { beat: 4, dur: 1.9, midi: 59 },
  ];
  const all = [...rh, ...lh].sort((a, b) => a.beat - b.beat || a.midi - b.midi);
  it('hands are inferred by register when the take gives none', () => {
    const h = inferHands(all);
    expect(all.filter((_, i) => h[i] === 'L').map((n) => n.midi)).toEqual([48, 53, 57, 53, 56, 59]);
  });
  // Played review 2026-12-24, an open jam over Cherokee: the line came down to where the voicings reach, no gap of the whole take parted
  // the hands, and every left-hand chord was drawn into the treble staff
  const solo = (len: number) => Array.from({ length: 16 }, (_, b) => [
    ...Array.from({ length: 8 }, (_x, k) => ({ beat: b * 4 + k / 2, dur: 0.45, midi: 63 + ((b * 5 + k * 2) % 19) })),
    ...[53, 57, 60, 62].map((m) => ({ beat: b * 4 + 0.02, dur: len, midi: m + (b % 3) })),
  ]).flat().sort((x, y) => x.beat - y.beat || x.midi - y.midi);
  it('voicings held under a line that comes down among them are the left hand; the line stays whole in the right', () => {
    const ns = solo(1.9);
    const h = inferHands(ns);
    expect(ns.filter((n, i) => (h[i] === 'L') !== (n.dur === 1.9))).toEqual([]);
    expect(transcriptOf(g0, classifyNotes(g0, ns), { ...T, mode: 'open' }).piece.notes.some((n) => n.hand === 'L')).toBe(true);
  });
  it('an open jam judges no voicing, and a take only with the colours on while it is played', () => {
    const ns = classifyNotes(g0, all);
    const of = (g: typeof g0, o: object) => transcriptOf(g, ns, { ...T, ...o } as never);
    for (const o of [{ mode: 'open' }, { mode: 'live', live: true }, { mode: 'live', live: true, colours: true }]) {
      const t = of({ ...g0, code: 'open' }, o);
      expect([t.lh, t.voicings, t.lhBadBars]).toEqual(['voicings', [], []]);
    }
    expect(of(g0, { mode: 'live' }).voicings).toEqual([]);
    expect(of(g0, { mode: 'live', colours: true }).voicings.map((v) => v.fits)).toEqual([true, false]);
    expect(of(g0, { mode: 'graded' }).lhBadBars).toEqual([2]);
  });
  it('a line alone, its double stops and block chords with nothing moving over them are the right hand', () => {
    const line2 = solo(1.9).filter((n) => n.dur !== 1.9);
    expect(new Set(inferHands(line2))).toEqual(new Set(['R']));
    const blocks = Array.from({ length: 24 }, (_, k) => [0, 4, 7, 9].map((x) => ({ beat: k / 2, dur: 0.45, midi: 57 + (k % 9) + x }))).flat();
    expect(new Set(inferHands(blocks))).toEqual(new Set(['R']));
  });
  it('the left hand is graded per voicing: a tick, or a ringed cross with the wrong note named', () => {
    const t = transcriptOf(g0, classifyNotes(g0, all), { ...T, mode: 'graded' });
    expect(t.lh).toBe('voicings');
    expect(t.voicings.map((v) => [v.bar, v.fits])).toEqual([
      [1, true],
      [2, false],
    ]);
    const bad = t.voicings[1];
    expect(bad.bad.map((i) => t.piece.notes[i].midi)).toEqual([56]);
    expect(t.lhBadBars).toEqual([2]);
    // the right hand's line is counted alone; the voicing's wrong note has its own Why
    expect(t.counts.notes).toBe(rh.length);
    expect(t.why.find((w) => w.hand === 'L')).toMatchObject({ bar: 2, midi: 56, sym: 'G7' });
  });
  it('a left hand of single notes is accompaniment graded note by note (never counted with the right-hand line, §14.3)', () => {
    const bass = [0, 1, 2, 3].map((b) => ({ beat: b, dur: 0.9, midi: [50, 53, 57, 49][b] }));
    const ns = classifyNotes(g0, [...rh, ...bass].sort((a, b) => a.beat - b.beat || a.midi - b.midi));
    const t = transcriptOf(g0, ns, { ...T, mode: 'graded' });
    expect(t.lh).toBe('line');
    expect(t.voicings).toEqual([]);
    expect(t.counts.notes).toBe(rh.length);
  });
});

describe('Select bars → Send to Encore', () => {
  const bpm = 120;
  // bars 1–4 of the form, two notes a beat over the chart's chord tones; bar 3 holds an outside note
  const notes = classifyNotes(
    strict,
    Array.from({ length: 32 }, (_, k) => {
      const sc = strict.scales.find((s) => k / 2 >= s.at && k / 2 < s.at + s.beats)!;
      const cts = [...sc.cts];
      const midi = k === 17 ? 66 : 60 + ((cts[k % cts.length] - 0 + 12) % 12);
      return { beat: k / 2, dur: 0.45, midi };
    }),
  );
  it('saves exactly the selected bars’ notes, over the take’s chords, all 12 keys by default', () => {
    const sel: [number, number] = [2, 3];
    const { from, to } = selectionBeats(sel, 4);
    expect([from, to]).toEqual([4, 12]);
    const e = encoreSend(encoreSrcOf(d4c), notes, bpm, sel, 'mem:test', { id: 'enc-test', now: '2026-12-21T00:00:00.000Z' })!;
    expect(e).not.toBeNull();
    const picked = notes.filter((n) => n.beat >= from && n.beat < to);
    expect(e.lick.notes.length).toBe(picked.length);
    // the phrase's notes as played: the same pitches in the same order (relative to the key's tonic)
    const rel = e.lick.notes.map((n) => n[0]);
    expect(rel.map((x) => x - rel[0])).toEqual(picked.map((n) => n.midi - picked[0].midi));
    expect(e.lick.notes[0][1]).toBe(0);
    expect(e.chords).toEqual(['G7', 'Cmaj7']);
    expect(e.lick.plan?.keys).toBe('all');
    expect(withKeys(e.lick, false, homeOf(d4c).key).plan?.keys).toEqual([0]);
    // the outside note is kept (Fix notes is Encore's own step)
    expect(e.keepsOut).toEqual([{ bar: 3, midi: 66 }]);
    expect(e.span).toEqual([2, 6]);
    expect(e.take.notes.length).toBe(notes.length);
    expect(e.twoHands).toBe(false);
  });
});

// ───────────────────────────── the run screen's wiring ─────────────────────────────

describe('the run screen: an improvisation stage over a chart is the lead sheet', () => {
  const html = (extra: Record<string, unknown>) =>
    renderToStaticMarkup(h(ChartPrefsProvider, { settings: {} as Settings, children: h(DrillScore, { drill: d4c, ds: DEFAULT_DRILL_SETTINGS as never, lang: 'en', beat: -1, ...extra }) }));
  it('a 4c take is a transcript take', () => expect(transcriptTake(d4c)).toBe(true));
  it('during the take: the live lead sheet (ink), the colours switch off; no chord strip (the sheet carries the chords) and no chord-chart card', () => {
    const s = html({ beat: 5, heard: line.map((n) => ({ beat: n.beat, midi: n.midi, dur: n.dur })) });
    expect(s).toContain('data-tx-live="2"');
    expect(s).toContain('data-tx-colours="off"');
    expect(s).not.toContain('tx-chords');
    expect(s).not.toContain('data-chord-chart');
    expect(s).not.toContain('data-tx-mode');
  });
  it('after the take: the graded transcript with its bar map and legend; the old rule chart is gone', () => {
    const captured = capturedNotes(strict, 120, line.map((n) => ({ pitch: n.midi, on: n.beat * 500, off: (n.beat + n.dur) * 500, vel: 80 }) as PlayedNote));
    const m = { verdict: 'not', accuracy: 0.8, bpm: 120, captured } as unknown as TakeMetrics;
    const s = html({ result: m, tx: { onSend: () => null } });
    expect(s).toContain('data-tx-mode="graded"');
    expect(s).toContain('data-tx-bar="16"');
    expect(s).toContain('data-tx-legend');
    expect(s).toContain('data-tx-select-btn');
    expect(s).not.toContain('data-rule-chart');
  });
  it('the phone (owner 2026-12-20 brief, fits 390 x 844): one one-line legend under the map (both hands, the map\'s ring beside its twin, the swipe hint), one Why row, no hint row', () => {
    const captured = capturedNotes(strict, 120, line.map((n) => ({ pitch: n.midi, on: n.beat * 500, off: (n.beat + n.dur) * 500, vel: 80 }) as PlayedNote));
    const m = { verdict: 'not', accuracy: 0.8, bpm: 120, captured } as unknown as TakeMetrics;
    const s = html({ result: m, tx: { onSend: () => null } });
    expect(s.match(/k-legend-1/g)?.length).toBe(1);
    expect(s).not.toContain('k-legend-t');
    expect(s).toContain('data-legend="map-vis"');
    expect(s).toContain('data-legend="map-swipe"');
    expect(s).not.toContain('class="tx-mapleg"');
    expect(s).not.toContain('class="tx-hint"');
    expect((s.match(/data-tx-why=/g) ?? []).length).toBeLessThanOrEqual(1);
    if (s.includes('data-tx-why=')) expect(s).toContain('tx-twin');
  });
  it('one layer: the run no longer draws the error map or Keep for a transcript take (grep)', () => {
    const src = readFileSync(join(__dirname, '../src/ui/Drills.tsx'), 'utf8');
    expect(src).toContain('!transcriptTake(drill) && <ErrorMap');
    expect(src).toContain('!isDrumDrill(drill) && !transcriptTake(drill) ?');
  });
});

describe('what the screens claim is true', () => {
  it('Play-along time is measured practice (minutes and the streak), booked as chart run time — no level, rating or XP path', async () => {
    const { kindOfRoute, bucketKey, measuredMsOn, measuredDays, defaultQuality } = await import('../src/engine/practiceTime');
    expect(kindOfRoute('charts')).toBe('chart');
    expect(defaultQuality('chart')).toBe('run');
    const day = '2026-12-21';
    const l = { v: 1 as const, since: day, days: { [day]: { [bucketKey({ kind: 'chart', q: 'run' })]: 6 * 60_000 } }, items: {}, notes: [] };
    expect(measuredMsOn(l as never, day)).toBe(6 * 60_000);
    expect(measuredDays(l as never)).toEqual([day]);
    // the chart player's free takes credit nothing (App: onImprov only hands in an assignment)
    const app = readFileSync(join(__dirname, '../src/ui/App.tsx'), 'utf8');
    expect(app).toMatch(/the chart player is Play-along: ungraded, no rating, XP, block take or\s+\/\/ best on any chart/);
  });
  it('"Colours while playing" is remembered on this device only', async () => {
    const { DEVICE_SETTINGS } = await import('../src/storage/progress');
    expect(DEVICE_SETTINGS).toContain('txColoursLive');
  });
  it('the left-hand row claims only what the engine counted: the old two-hand note is gone', () => {
    const src = readFileSync(join(__dirname, '../src/ui/ImprovTranscript.tsx'), 'utf8');
    expect(src).not.toMatch(/solo-piano take|harder improvisation|data-tx-credit|bothWritten|txCredit/);
    expect(src).toMatch(/lhRes\?\.credit && <CreditRow/);
    expect(src).not.toMatch(/tap for why/);
  });
});

describe('the counts under the transcript: no zero tiles (owner rule)', () => {
  const counts = (mode: 'open' | 'graded', c: Record<string, number>) =>
    renderToStaticMarkup(h(TxCounts, { t: { counts: { notes: 10, in: 0, ink: 0, appr: 0, out: 0, ...c }, pool: 'chord' } as never, mode, lang: 'en' }));
  it('a count of 0 gets no tile; a take with no counts shows no row', () => {
    const open = counts('open', { in: 88 });
    expect(open).toContain('data-tx-count="ct"');
    expect(open).not.toContain('data-tx-count="ink"');
    expect(open).not.toMatch(/>0</);
    const graded = counts('graded', { out: 3 });
    expect(graded).not.toContain('data-tx-count="in"');
    expect(graded).toContain('data-tx-count="out"');
    expect(counts('open', {})).toBe('');
  });
});
