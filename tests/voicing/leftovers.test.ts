// SPEC-VOICING-ENGINE leftovers (2026-12-17): the melody add-ons go through the engine (ctx.melody), takeSpots reads the
// engine's per-note classes and names them, an extra hit in a written rhythm is named, the first voicing fault's Why? is
// built, and guitar strums are voicing events judged by the same engine.
import { errorsAllowed } from '../../src/engine/verdict/bar';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { sheetTitle, VxWhyList } from '../../src/ui/TakeReview';
import { catalog, generate } from '../../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../../src/engine/drills/analyze';
import { spotLine, spotWhy, takeSpots } from '../../src/engine/drills/takeSpots';
import { normalizeGuitarTake, strumEvent } from '../../src/engine/drills/guitarAnalyze';
import { CLUSTER_MS, MIN_PCS, judgeSet, setPcs, vchord } from '../../src/engine/voicing';
import type { Drill, PlayedNote } from '../../src/engine/drills/types';
import { freeCompCheck } from '../../src/engine/soloPiano';
import { rootless, type TChord } from '../../src/engine/voicing/build';

const mod = (n: number) => ((n % 12) + 12) % 12;
const exact = (d: Drill, bpm: number): PlayedNote[] => d.notes.map((n) => {
  const on = expTimeMs(d, n.beat, bpm);
  return { pitch: n.pitch, on, off: on + Math.max(120, n.dur * 0.9 * (60000 / bpm)), vel: 70 };
});

describe('melody in context (the 5 add-ons)', () => {
  it('judgeSet: the written melody is required, and a note the set allows but that contradicts it is wrong (Q6)', () => {
    const G7 = vchord(7, [0, 4, 7, 10]);
    // a written shell G7 (B F) with the melody's A♭ (♭9) on top; the item allows the 9 (A) beside it
    const set = { required: [11, 5], allowed: [11, 5, 9], chord: G7, melody: [8] };
    expect(setPcs(set).required).toEqual([5, 8, 11]);
    const ok = judgeSet([59, 65, 68], set);
    expect(ok.correct).toBe(true);
    const clash = judgeSet([59, 65, 68, 69], set);
    expect(clash.wrong).toEqual([false, false, false, true]);
    expect(clash.notes[3].cls).toBe('contradiction');
    // without the melody in context, the same A is only the allowed 9
    expect(judgeSet([59, 65, 69], { required: [11, 5], allowed: [11, 5, 9], chord: G7 }).correct).toBe(true);
    // the melody note left out: the written item is not complete
    expect(judgeSet([59, 65], set).correct).toBe(false);
  });

  it('every melody add-on carries its melody as ctx (chordSets.melody) with its chord; exact takes stay clean', () => {
    const kinds = new Set<string>();
    const bad: string[] = [];
    for (const f of catalog())
      for (const l of f.levels)
        for (const s of l.specs) {
          let d: Drill;
          try {
            d = generate({ ...s, key: 0 } as never);
          } catch {
            continue;
          }
          const withMel = (d.goal.chordSets ?? []).filter((c) => c.melody?.length);
          if (!withMel.length || kinds.has(String(s.kind))) continue;
          kinds.add(String(s.kind));
          if (withMel.some((c) => !c.chord)) bad.push(`${s.kind}: melody without chord`);
          const m = analyzeTake(d, 60, exact(d, 60));
          if (m.wrong) bad.push(`${s.kind}: ${m.wrong} wrong`);
        }
    expect(bad).toEqual([]);
    for (const k of ['rh-planemel', 'stride-melody']) expect(kinds).toContain(k);
    expect([...kinds].some((k) => k.startsWith('cx-'))).toBe(true);
  }, 600_000);

  it('no drill adds the melody note to a chord set by hand any more (one path: the engine)', () => {
    const src = (f: string) => readFileSync(join(__dirname, '..', '..', 'src', 'engine', 'drills', f), 'utf8');
    expect(src('colorDrills.ts')).not.toMatch(/mod12\(mel\[i\] \+ shape\[0\]\)\]\)\]/);
    expect(src('ctxDrills.ts')).not.toMatch(/set\.required = \[\.\.\.set\.required, mod12\(n\.pitch\)\]/);
    expect(src('gigDrills.ts')).not.toMatch(/last\.(required|allowed) = \[\.\.\.last\./);
    expect(src('generate.ts')).not.toMatch(/e\.(required|allowed) = \[\.\.\.new Set\(\[\.\.\.e\.(required|allowed), mod\(mel, 12\)\]\)\]/);
  });
});

describe('takeSpots reads the engine', () => {
  const triads = (key: number) => generate({ family: 'chart', kind: 'chart~set:iivi-triads~root~whole~comp', key, hands: 'RL' } as never);
  const bpm = 80;

  it('a wrong note names its class: an avoid note over the chord (the line and the Why?)', () => {
    const d = triads(0);
    // the G chord's 3rd (B) played as C: the 11 over a major triad, an avoid note
    const i = d.notes.findIndex((n) => mod(n.pitch) === 11 && d.notes.some((o) => o.beat === n.beat && mod(o.pitch) === 2) && d.notes.some((o) => o.beat === n.beat && mod(o.pitch) === 7));
    expect(i).toBeGreaterThanOrEqual(0);
    const played = exact(d, bpm).map((p, k) => (k === i ? { ...p, pitch: p.pitch + 1 } : p));
    const m = analyzeTake(d, bpm, played);
    expect(m.verdict).not.toBe('clean');
    const ts = takeSpots(d, m, played, bpm);
    const s = ts.spots.find((x) => x.kind === 'wrong')!;
    expect(s.cls).toBe('avoid');
    const line = spotLine(d, ts.spots, bpm)!;
    expect(line.en).toMatch(/C instead of B — C over G clashes with the 3rd$/);
    expect(line.he).toMatch(/C במקום B — .*C.* מעל .*G.* מתנגש עם הטרצה$/);
    const why = spotWhy(d, ts.spots);
    expect(why.length).toBeGreaterThanOrEqual(2);
    expect(why[1].en).toMatch(/avoid note/);
    expect(why[1].he).toMatch(/צליל שנמנעים ממנו/);
  });

  it('a note foreign to the chord is named as not in it', () => {
    const d = triads(8);
    const i = d.notes.findIndex((n) => n.beat === 2 && n.pitch === 67);
    const played = exact(d, bpm).map((p, k) => (k === i ? { ...p, pitch: 66 } : p));
    const m = analyzeTake(d, bpm, played);
    const ts = takeSpots(d, m, played, bpm);
    expect(ts.spots[0].cls).toBe('foreign');
    expect(spotLine(d, ts.spots, bpm)!.en).toBe('Bar 1, E♭: G♭ instead of G — G♭ is not in E♭');
  });

  it('a written item (exact): a colour tone beside the written voicing is named colour, not in this voicing', () => {
    const d0 = triads(0);
    // the same drill held to its written notes (allowed = required): a written item stays exact (owner 2026-12-17)
    const d: Drill = { ...d0, goal: { ...d0.goal, chordSets: d0.goal.chordSets!.map((c) => ({ ...c, allowed: c.required })) } };
    const last = Math.max(...d.notes.map((n) => n.beat));
    const top = Math.max(...d.notes.filter((n) => n.beat === last).map((n) => n.pitch));
    const on = expTimeMs(d, last, bpm);
    // the C chord with an added D (9) above its top
    const a = top + (mod(2 - top) || 12);
    const played = [...exact(d, bpm), { pitch: a, on: on + 5, off: on + 600, vel: 70 }];
    const m = analyzeTake(d, bpm, played);
    expect(m.wrong).toBeGreaterThan(0);
    const ts = takeSpots(d, m, played, bpm);
    const s = ts.spots.find((x) => x.kind === 'extra')!;
    expect(s.cls).toBe('colour');
    const line = spotLine(d, ts.spots, bpm)!;
    expect(line.en).toMatch(/^Bar \d+: D \(9\) is color, not in this voicing$/);
    expect(line.he).toMatch(/הוא צבע, לא בפריסה הזאת$/);
    // the chart drill itself allows the 9 over its C (tensions in context): no fault there, as in the grade
    const m0 = analyzeTake(d0, bpm, played);
    expect(takeSpots(d0, m0, played, bpm).spots.filter((x) => x.kind === 'extra')).toEqual([]);
  });

  it('a written rhythm: a voicing struck again away from the written hit is one extra hit, named once', () => {
    const d = triads(0);
    const first = d.notes.filter((n) => n.beat === 0);
    expect(first.length).toBeGreaterThanOrEqual(3);
    const next = Math.min(...d.notes.filter((n) => n.beat > 0).map((n) => n.beat));
    expect(next).toBeGreaterThanOrEqual(2);
    const t = expTimeMs(d, 1, bpm);
    // the first chord struck again on beat 2 (a re-voicing: the same notes, rolled within the cluster window)
    const again = first.map((n, k) => ({ pitch: n.pitch, on: t + k * Math.floor(CLUSTER_MS / 8), off: t + 300, vel: 70 }));
    const played = [...exact(d, bpm), ...again].sort((a, b) => a.on - b.on);
    const m = analyzeTake(d, bpm, played);
    expect(m.verdict).not.toBe('clean');
    const ts = takeSpots(d, m, played, bpm);
    expect(ts.spots.filter((x) => x.kind === 'hit')).toHaveLength(1);
    expect(ts.spots.filter((x) => x.kind === 'extra')).toEqual([]);
    expect(ts.extras.length).toBeGreaterThanOrEqual(MIN_PCS);
    const line = spotLine(d, ts.spots, bpm)!;
    expect(line.en).toBe('Bar 1: extra hit on beat 2. This bar has 2');
    expect(line.he).toBe('תיבה 1: מכה נוספת בפעמה 2. בתיבה הזאת יש 2');
  });
});

describe('guitar comping: strums are voicing events judged by the engine', () => {
  const comp = (): Drill => generate({ family: 'g-jazz', kind: 'comp-std', key: 0, hands: 'R', option: 0, swing: true } as never);

  it('an exact strum is an accepted event; a strum with an avoid note is judged wrong, its note named by class', () => {
    const d = comp();
    expect(d.chart?.length).toBeGreaterThan(0);
    const bpm = 100;
    const played = exact(d, bpm).map((p, k) => ({ ...p, on: p.on + (k % 3) * 15 }));
    const norm = normalizeGuitarTake(d, bpm, played);
    expect(norm.events.length).toBeGreaterThan(0);
    expect(norm.events.every((e) => e.ok)).toBe(true);
    expect(norm.events.some((e) => e.chord)).toBe(true);
    // a strum over a major 7th chord with the 4th (avoid) in place of its 3rd
    const ev = norm.events.find((e) => e.chord && e.chord.family === 'maj' && !e.chord.triad && e.pitches.some((p) => mod(p - e.chord!.root) === 4));
    expect(ev).toBeDefined();
    if (!ev) return;
    const g = { beat: d.notes.find((n) => Math.abs(expTimeMs(d, n.beat, bpm) - ev.at) < 60)!.beat };
    const notes = d.notes.filter((n) => n.beat === g.beat);
    const bad = notes.map((n) => (mod(n.pitch - ev.chord!.root) === 4 ? n.pitch + 1 : n.pitch));
    const r = strumEvent(d, { beat: g.beat, notes, pcs: new Set(notes.map((n) => mod(n.pitch))) }, bad);
    expect(r.ok).toBe(false);
    expect(r.notes.find((n) => n.wrong)!.cls).toBe('avoid');
  });
});

describe('free comping: the first wrong hit carries its Why?', () => {
  it('an avoid note over Cmaj7: the line names it, the Why? gives the voicing, the rule and the fix', () => {
    const LOOP: TChord[] = [{ root: 2, q: 'm7', beat: 0, beats: 4 }, { root: 7, q: '7', beat: 4, beats: 4 }, { root: 0, q: 'maj7', beat: 8, beats: 4 }, { root: 9, q: '7', beat: 12, beats: 4 }];
    const v = (c: TChord) => rootless(c, 'A');
    // Cmaj7 rootless A (E G B D) with F (the 11) in place of the E
    const bad = v(LOOP[2]).map((p) => (mod(p) === 4 ? p + 1 : p));
    const hits = [{ beat: 0, pcs: v(LOOP[0]) }, { beat: 1.5, pcs: v(LOOP[0]) }, { beat: 4.5, pcs: v(LOOP[1]) }, { beat: 6, pcs: v(LOOP[1]) }, { beat: 9, pcs: bad }, { beat: 14, pcs: v(LOOP[3]) }];
    const r = freeCompCheck(hits, LOOP, 4);
    expect(r.line?.case).toBe('vx-avoid');
    expect(r.why?.length).toBeGreaterThanOrEqual(2);
    expect(r.why![1].en).toMatch(/avoid note/);
  });
});

describe('the Why? sheet renders the voicing line and names the miss (review of ve-why-he-390)', () => {
  const d = generate({ family: 'chart', kind: 'chart~set:iivi-triads~root~whole~comp', key: 0, hands: 'RL' } as never);
  const bpm = 80;
  const i = d.notes.findIndex((n) => mod(n.pitch) === 11 && d.notes.some((o) => o.beat === n.beat && mod(o.pitch) === 2) && d.notes.some((o) => o.beat === n.beat && mod(o.pitch) === 7));
  const played = exact(d, bpm).map((p, k) => (k === i ? { ...p, pitch: p.pitch + 1 } : p));
  const m = analyzeTake(d, bpm, played);
  const ts = takeSpots(d, m, played, bpm);
  const why = spotWhy(d, ts.spots);
  // the G chord as played, low to high: G = 1, C = 11, D = 5
  const DEG: Record<number, string> = { 7: '1', 0: '11', 2: '5' };
  const chordPs = played.filter((p) => Math.abs(p.on - played[i].on) < 30).map((p) => p.pitch).sort((a, b) => a - b);
  const degs = [...new Set(chordPs.map((p) => DEG[mod(p)]))];
  const strip = (x: string) => x.replace(/[⁦-⁩]/g, '');

  it('the line carries its parts: the name, then the degrees low to high as separate tokens joined by ", "', () => {
    expect(degs).toHaveLength(3);
    expect(why[0].degs).toEqual(degs);
    expect(why[0].en).toBe(`${why[0].name!.en}: ${degs.join(', ')}`);
    // Hebrew text: the name alone in its isolate, the list outside any isolate
    expect(why[0].he).toBe(`⁨${why[0].name!.he}⁩: ${degs.join(', ')}`);
  });

  for (const lang of ['en', 'he'] as const)
    it(`${lang}: the name in its own <bdi>, the degrees outside any isolate, 1 first in reading order when it is lowest`, () => {
      const html = renderToStaticMarkup(h(VxWhyList, { lines: why, lang }));
      expect(html).toContain(`<li dir="${lang === 'he' ? 'rtl' : 'ltr'}"><bdi data-vx-name="1">${why[0].name![lang]}</bdi>: ${degs.join(', ')}</li>`);
      expect(html).not.toMatch(/<bdi[^>]*>[^<]*,[^<]*<\/bdi>/); // no isolate holds a list
      expect(html).not.toContain('–');
      if (lang === 'he') expect(html).toContain(why[1].he);
    });

  it('a degree with a sign is its own left-to-right isolate', () => {
    const html = renderToStaticMarkup(h(VxWhyList, { lines: [{ en: 'x', he: 'x', name: { en: 'C7', he: 'C7' }, degs: ['1', '♭9', '3'] }], lang: 'he' }));
    expect(html).toContain('<bdi data-vx-name="1">C7</bdi>: 1, <bdi dir="ltr">♭9</bdi>, 3');
  });

  for (const lang of ['en', 'he'] as const)
    it(`${lang}: the sheet header names measured vs target, never a bare "Not yet"`, () => {
      // the review's metrics carry the staff's first fault (Drills.tsx withMistake: m.mistake = spotLine)
      const mm = { ...m, mistake: spotLine(d, ts.spots, bpm)! };
      const t = strip(sheetTitle(mm, lang === 'en' ? 'Not yet' : 'עוד לא', false, lang));
      expect(t).not.toMatch(/^(Not yet|עוד לא)$/);
      // one wrong key of these is inside what the bar allows (SPEC-TAKE-VERDICT §2), so the header says what did miss: the top voice
      expect(m.errors!.n).toBeLessThanOrEqual(errorsAllowed(m.errors!.of));
      expect(t).toMatch(lang === 'en' ? /Top voice as loud as the rest .*; aim/ : /הקול העליון חזק כמו השאר .*; יעד/);
      // a take with more of them is headed by the errors
      const many = strip(sheetTitle({ ...mm, errors: { ...m.errors!, n: errorsAllowed(m.errors!.of) + 1, share: 0.5, say: { line: { en: '3 errors: C instead of B, bar 1', he: '3 טעויות: C במקום B, תיבה 1' }, aim: { en: 'no errors', he: 'בלי טעויות' }, first: { en: 'C instead of B, bar 1', he: 'C במקום B, תיבה 1' }, most: 0 } } }, 'Not yet', false, lang));
      expect(many).toMatch(lang === 'en' ? /C instead of B/ : /C במקום B/);
      expect(t).not.toContain(' — ');
      expect(sheetTitle({ ...m, verdict: 'clean' }, 'Clean', false, lang)).toBe('Clean');
    });
});
