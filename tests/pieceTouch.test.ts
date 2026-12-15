// SPEC-PIECE-TOUCH v0.2 §9 T1–T5, T8, T11 (owner 2026-12-15, Q1–Q5 at their defaults): the touch a piece's level grades, the
// one measured line, the second mark ("fully learned") through the touch layer — never "learned", which stays as it was.
// The owner's case: Czerny Op. 599 No. 21, library level 1, left-hand staccato its only touch mark.
import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseMusicXml, type Piece } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import type { Drill, PlayedNote, TouchLine, TouchReport } from '../src/engine/drills/types';
import { initPlan, layersOpen, nextTask, recordRep, recordSpotFree, startDay, withTouchLayer, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { initFlow, meet, recordFlowRep } from '../src/engine/piece/stages';
import { gradedTouch, pieceTake } from '../src/engine/piece/take';
import { PIANO } from '../src/engine/piece/instrument';
import { fadeTouch, grossLine, levelLines, secondMarkOpen, touchFeedback, touchItems, touchVerdict, type StatusSeg } from '../src/engine/piece/touchLayer';
import { MarksStatus } from '../src/ui/PieceMarks';

const cz = parseMusicXml(readFileSync('src/content/library/czerny-599-21.musicxml', 'utf-8'));
const CAL = { latencyMs: 0, velMin: 20, velMax: 110 };
const BPM = 80;
const LRI = '⁦';
const PDI = '⁩';
const segText = (s: StatusSeg[] | null) => (s ?? []).map((x) => (typeof x === 'string' ? x : `[${x.iso}]`)).join('');

/** Bars 1–4 of the étude played: every dot held `hold` of its gap (left hand), the right hand `rhVel` under a loud left. */
function play(d: Drill, o: { hold: (i: number) => number; rhVel?: number }, bpm = BPM): PlayedNote[] {
  const ms = (b: number) => expTimeMs(d, b, bpm);
  return d.notes.map((n, i) => {
    const on = ms(n.beat);
    const next = d.notes.filter((m) => m.hand === n.hand && m.beat > n.beat + 1e-6).reduce<number | null>((a, m) => (a === null || m.beat < a ? m.beat : a), null);
    const full = (next !== null ? ms(next) : ms(n.beat + n.dur)) - on;
    const len = n.stac ? full * o.hold(i) : full + 10;
    return { pitch: n.pitch, on, off: on + len, vel: n.hand === 'R' ? (o.rhVel ?? 70) : 80 };
  });
}
const line = (id: TouchLine['id'], ok: boolean, n?: { ok: number; of: number }, extra: Partial<TouchLine> = {}): TouchLine => ({ id, ok, text: { en: id, he: id }, ...(n ? { n } : {}), ...extra });

describe('T1 a level 1 piece: the failed melody line is never graded or shown; the staccato line is, measured vs target with the bars', () => {
  const d = chunkDrill(cz, 'cz21', 0, 3, BPM);
  const dots = d.notes.map((n, i) => (n.stac ? i : -1)).filter((i) => i >= 0);
  // three dots short, the rest held long; the right hand far under the left (the hands' balance fails)
  const m = analyzeTake(d, BPM, play(d, { hold: (i) => (dots.indexOf(i) >= 0 && dots.indexOf(i) < 3 ? 0.3 : 0.95), rhVel: 40 }), CAL);
  it('the étude has left-hand dots in bars 1–4', () => {
    expect(dots.length).toBeGreaterThanOrEqual(4);
    expect(dots.every((i) => d.notes[i].hand === 'L')).toBe(true);
  });
  it('level 1 grades printed lines only: no melody, even when the analyzer failed one', () => {
    expect(levelLines(1, false).full).not.toContain('melody');
    const raw: TouchReport = { lines: [line('melody', false, { ok: 0, of: 4 }), line('stac', false, { ok: 3, of: 12 })], marks: [] };
    const v = touchVerdict(raw, 1, false);
    expect(v.lines.map((l) => l.id)).toEqual(['stac']);
    expect(v.worst?.id).toBe('stac');
    expect(gradedTouch(m.touch, false, 1)!.lines.some((l) => l.id === 'melody')).toBe(false);
  });
  it('the staccato line names the hand, the count, the held bars and the aim (EN and HE)', () => {
    const st = gradedTouch(m.touch, false, 1)!.lines.find((l) => l.id === 'stac')!;
    expect(st.ok).toBe(false);
    expect(st.hand).toBe('L');
    const en = touchFeedback(st, cz, 0, 'en', 1);
    expect(en).toMatch(/^Left-hand staccato: 3 of \d+ short, bars? [\d–]+ held; aim \d+ of \d+\.$/);
    const he = touchFeedback(st, cz, 0, 'he', 1);
    expect(he).toMatch(/^סטקטו ביד שמאל: 3 מתוך \d+ קצרים, בתיבו?ת? .+ מוחזקים; היעד \d+ מתוך \d+\.$/);
    expect(he).toContain(LRI);
  });
});

// ---- the coach: a simulation through the app's entry points, every take clean on the notes; the touch per the caller
const target = 96;
const day = (i: number) => `2026-12-${String(10 + i).padStart(2, '0')}`;
function practise(plan0: PlanState, _p: Piece, touchOf: (t: Task) => Pick<RepResult, 'tOk' | 'tf'>, sessions = 12, stop = (s: PlanState) => s.done) {
  let plan = plan0;
  let clock = Date.parse('2026-12-10T08:00:00Z');
  const evs: string[] = [];
  for (let si = 0; si < sessions && !stop(plan); si++) {
    clock += 26 * 3600_000;
    plan = startDay(plan, day(si), { now: new Date(clock) });
    for (let k = 0; k < 160 && !stop(plan); k++) {
      const t = nextTask(plan);
      if (!t) break;
      clock += 30_000;
      const barNotes: Record<number, number> = {};
      for (let b = t.from; b <= t.to; b++) barNotes[b] = 8;
      if (t.spot === 'free') {
        plan = recordSpotFree(plan, { acc: 1 }).state;
        continue;
      }
      const out = recordRep(plan, t, { acc: 1, timingOk: true, barErrors: {}, barNotes, ...touchOf(t) }, new Date(clock));
      plan = out.state;
      evs.push(...out.events.map((e) => e.k));
    }
  }
  return { plan, evs };
}
const LAST = cz.bars.length - 1;
const whole = (t: Task) => t.from === 0 && t.to === LAST;
const czPlan = (level: number) => withTouchLayer(adoptBalanced(initPlan(cz, { target }, day(0)), cz, 'piece:cz'), cz, { level, voicing: false });

describe('T2 a level 1 piece: a clean whole run at the target with the staccato failing — learned, not fully learned', () => {
  it('the piece has a touch layer at level 1 (the printed staccato)', () => {
    expect(touchItems(cz, 1, false).ids).toContain('stac');
    // (no melody at level 1: the implicit line starts at Level 4)
    expect(touchItems(cz, 1, false).ids).not.toContain('melody');
    expect(czPlan(1).touch?.bars.length).toBeGreaterThan(0);
  });
  it('learned on the run; the second mark stays open and the status line names the staccato and its bars', () => {
    const { plan, evs } = practise(czPlan(1), cz, (t) => (whole(t) ? { tOk: false, tf: [{ id: 'stac', h: 'L', from: 2, to: 7 }] } : { tOk: false }));
    expect(plan.done).toBe(true);
    expect(plan.full).toBeUndefined();
    expect(evs).toContain('pieceDone');
    expect(evs).not.toContain('pieceFull');
    expect(layersOpen(plan)).toBe(true);
    expect(segText(secondMarkOpen(plan, cz, 'en', true))).toBe('the left-hand staccato, bars [3–8].');
    expect(segText(secondMarkOpen(plan, cz, 'he', true))).toBe('הסטקטו ביד שמאל, תיבות [3–8].');
  });
  it('the same run with the staccato passing earns both marks at once', () => {
    const { plan, evs } = practise(czPlan(1), cz, () => ({ tOk: true }));
    expect(plan.done).toBe(true);
    expect(plan.full?.v).toBe(2);
    expect(evs).toContain('pieceFull');
  });
});

describe('T3 a level 4 piece: printed lines gate "learned" (W6, unchanged); the implicit melody gates only "fully learned"', () => {
  it('a failed printed line is no good music rep; a failed implicit melody alone is', () => {
    const stacMiss: TouchReport = { lines: [line('stac', false, { ok: 2, of: 10 })], marks: [] };
    expect(touchVerdict(stacMiss, 4, false).learnOk).toBe(false);
    const melMiss: TouchReport = { lines: [line('stac', true, { ok: 10, of: 10 }), line('melody', false, { ok: 1, of: 4 })], marks: [] };
    const v = touchVerdict(melMiss, 4, false);
    expect(v.learnOk).toBe(true);
    expect(v.fullOk).toBe(false);
    // the level's share: 3 of 5 bars (60 %) is enough at L4–5, not at L6
    const mel35: TouchReport = { lines: [line('melody', false, { ok: 3, of: 5 })], marks: [] };
    expect(touchVerdict(mel35, 5, false).fullOk).toBe(true);
    expect(touchVerdict(mel35, 6, false).fullOk).toBe(false);
  });
  it('a whole run at the target with the music layer not passed is no learned run at L4 (and is at L1)', () => {
    let plan = initPlan(cz, { target }, day(0));
    const flow = meet(initFlow(cz, plan));
    expect(flow.marked.length).toBeGreaterThan(0);
    plan = adoptBalanced(plan, cz, 'piece:cz');
    const run: Task = { chunk: plan.chunks.find((c) => c.kind === 'join' && c.from === 0 && c.to === LAST)?.id ?? 'x', kind: 'join', from: 0, to: LAST, tempo: target };
    const r4 = recordFlowRep(plan, flow, run, { acc: 1, timingOk: true }, new Date('2026-12-11T10:00:00Z'), { ok: false, worst: 'stac' }, 4);
    expect(r4.events.some((e) => e.k === 'pieceDone')).toBe(false);
    const r1 = recordFlowRep(plan, flow, run, { acc: 1, timingOk: true }, new Date('2026-12-11T10:00:00Z'), { ok: false, worst: 'stac' }, 1);
    expect(r1.events.some((e) => e.k === 'pieceDone')).toBe(true);
  });
});

describe('T4 stages 2–4: a gross articulation miss is named once a visit, never graded', () => {
  const rep = (ok: number, of: number): TouchReport => ({ lines: [line('stac', false, { ok, of }, { hand: 'L' })], marks: [] });
  it('40 % short: one line; 60 % short: none', () => {
    expect(grossLine(rep(4, 10), 'en')?.text).toBe('The left-hand dots are long. Lift them short.');
    expect(grossLine(rep(4, 10), 'he')?.text).toBe('הנקודות ביד שמאל ארוכות. לשחרר אותן קצר.');
    expect(grossLine(rep(6, 10), 'en')).toBeNull();
  });
  it('once per visit', () => {
    const l = { id: 'stac' as const, ok: false };
    const a = fadeTouch(null, '0-3', l);
    const b = fadeTouch(a.said, '0-3', l);
    expect([a.show, b.show]).toEqual([true, false]);
    expect(fadeTouch(b.said, '4-7', l).show).toBe(true);
  });
  it('an untimed pass with the dots held long: the line, and the coach records it as before (no log, no music stage)', () => {
    const plan = initPlan(cz, { target }, day(0));
    const flow = meet(initFlow(cz, plan));
    const c = plan.chunks.find((x) => x.id === plan.order[0])!;
    const d = chunkDrill(cz, 'cz21', c.from, c.to, BPM);
    const m = analyzeTake(d, BPM, play(d, { hold: () => 0.95 }), CAL);
    const ft = { stage: 'rubato' as const, task: { chunk: c.id, kind: 'chunk' as const, from: c.from, to: c.to, tempo: c.tempo }, pre: 'rubato' as const };
    const base = { p: cz, plan, flow, drill: d, m, played: [], cal: CAL, inst: PIANO, src: 'midi' as const, bpm: BPM, flexible: false, lang: 'en' as const, now: new Date('2026-12-11T10:00:00Z'), day: day(1), level: 1 };
    const out = pieceTake({ ...base, ft });
    expect(out.kind).toBe('pre');
    expect(out.gross?.id).toBe('stac');
    expect(out.plan.log.length).toBe(0);
    expect(Object.values(out.flow.chunks).some((x) => x.music)).toBe(false);
    // the same take without the dots' problem names nothing
    const fine = analyzeTake(d, BPM, play(d, { hold: () => 0.3 }), CAL);
    expect(pieceTake({ ...base, m: fine, ft }).gross).toBeNull();
  });
});

describe('T5 faded feedback: the same failed line with the same count on two takes in a row is shown once', () => {
  it('same count: once; a moved count: again; a pass: once', () => {
    const a = fadeTouch(null, '0-3', { id: 'stac', ok: false, n: { ok: 5, of: 12 } });
    const b = fadeTouch(a.said, '0-3', { id: 'stac', ok: false, n: { ok: 5, of: 12 } });
    const c = fadeTouch(b.said, '0-3', { id: 'stac', ok: false, n: { ok: 8, of: 12 } });
    const d = fadeTouch(c.said, '0-3', { id: 'stac', ok: true, n: { ok: 11, of: 12 } });
    const e = fadeTouch(d.said, '0-3', { id: 'stac', ok: true, n: { ok: 12, of: 12 } });
    expect([a.show, b.show, c.show, d.show, e.show]).toEqual([true, false, true, true, false]);
  });
});

describe('T8 a microphone take never opens or fails the touch layer', () => {
  it('pieceTake on the microphone sets no touch verdict; the status line says MIDI', () => {
    const plan0 = czPlan(1);
    const flow = meet(initFlow(cz, plan0));
    const d = chunkDrill(cz, 'cz21', 0, LAST, target);
    const m = analyzeTake(d, target, play(d, { hold: () => 0.95 }, target), CAL);
    const ft = { stage: 'runs' as const, task: { chunk: 'run', kind: 'join' as const, from: 0, to: LAST, tempo: target } };
    const base = { p: cz, plan: plan0, flow, ft, drill: d, m, played: [], cal: CAL, inst: PIANO, bpm: target, flexible: false, lang: 'en' as const, now: new Date('2026-12-11T10:00:00Z'), day: day(1), level: 1 };
    expect(pieceTake({ ...base, src: 'mic', m: { ...m, src: 'mic' } }).res.tOk).toBeUndefined();
    expect(pieceTake({ ...base, src: 'midi', m: { ...m, src: 'midi' } }).res.tOk).toBe(false);
    // learned on the microphone (no touch verdict on any run): the second mark waits for a MIDI run
    const { plan } = practise(czPlan(1), cz, () => ({}));
    expect(plan.done).toBe(true);
    expect(plan.full).toBeUndefined();
    expect(segText(secondMarkOpen(plan, cz, 'en', false))).toBe('the touch is checked on a [MIDI] keyboard.');
  });
});

describe('T11 Hebrew: bar ranges in their own isolate; no isolate holds a list', () => {
  const st = line('stac', false, { ok: 5, of: 12 }, { hand: 'L', at: [4, 8, 12, 20] });
  it('the feedback line', () => {
    const he = touchFeedback(st, cz, 0, 'he', 1);
    const isos = [...he.matchAll(/⁦([^⁩]*)⁩/g)].map((x) => x[1]);
    expect(isos.length).toBe(1);
    expect(isos[0]).toMatch(/^\d+–\d+$/);
    expect(isos.some((x) => x.includes(','))).toBe(false);
  });
  it('the status line renders the range in a <bdi>, never a list in one', () => {
    const html = renderToStaticMarkup(createElement(MarksStatus, { plan: { done: true }, lang: 'he', open: ['הקישוטים, הסטקטו ביד שמאל, תיבות ', { iso: '3–8' }, '.'] }));
    const bdis = [...html.matchAll(/<bdi[^>]*>([^<]*)<\/bdi>/g)].map((x) => x[1]);
    expect(bdis).toEqual(['3–8']);
    expect(html).toContain('נלמדה.');
    expect(html).toContain('נלמדה במלואה: ');
    expect(html).not.toMatch(/עוד לא|not yet/);
    void PDI;
  });
});
