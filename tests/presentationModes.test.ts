// SPEC-PRESENTATION-MODES §12 sweep tests (build steps 2 and 4): the registry data (PM3), the rotation (PM5), what the
// keyboard diagram may show (PM7), one keyboard layer (PM8 part) and the take mode reaching the renderer (PM1 / PM2 part).
// Constants are referenced, never their values (PM9).

import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { nextProbe, openLevelTest, recordTake, resultsOf, type TestState } from '../src/engine/levelTest/run';
import type { Outcome } from '../src/engine/levelTest/types';
import { fakeUnit } from './levelTest/fakeCatalogue';
import { ctxOf } from './levelTest/simHarness';
import { families, firstSpecDrill } from '../src/engine/drills/plan';
import { join } from 'node:path';
import {
  candidateModes,
  DIAG_MAX_NPS,
  DIAG_MAX_OCT,
  DIAG_MAX_STEPS,
  DIAGRAM_PRACTICE_MAX_LEVEL,
  DIAGRAM_TEST_MAX_LEVEL,
  diagrammable,
  EAR_MAX_NOTES,
  MODE_HOME_EVERY,
  MODE_LOG,
  MODE_WEAK_MAX,
  MODE_WINDOW,
  mergeModeLog,
  modeEvidence,
  modeOpen,
  pickMode,
  pushModeLog,
  REPROBE_READING_GAP,
  symbolReprobeMode,
  type Mode,
  type ModeCtx,
  type ModeLogEntry,
} from '../src/engine/presentationMode';
import { SUB_AREAS, SUB_AREA, STEP_SUB } from '../src/engine/subAreas';
import { diagramRange, diagramSteps, drillShape, marksAt } from '../src/engine/drills/diagramSteps';
import { modeHash, stepModesOf, takeModeOf } from '../src/engine/drills/takeMode';
import { isFromSymbols } from '../src/engine/drills/symbolsView';
import { hiddenHeard } from '../src/engine/drills/channel';

const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');

const ctx0 = (o: Partial<ModeCtx> = {}): ModeCtx => ({
  level: 0,
  reading: null,
  byEar: null,
  shape: { notes: 3, octaves: 2, nps: 1 },
  symbolTaught: false,
  stepPassed: false,
  earFrom: null,
  hash: 1,
  ...o,
});

describe('PM3: every sub-area carries its modes (registry data)', () => {
  it('home ∈ allow, the owner rows hold', () => {
    for (const s of SUB_AREAS) {
      expect(s.modes, s.id).toBeTruthy();
      expect(s.modes.allow, s.id).toContain(s.modes.home);
      if (!s.modes.rotate) expect(s.modes.allow.length === 1 || s.modes.home, s.id).toBeTruthy();
    }
    expect(SUB_AREA.reading.modes.allow).toEqual(['staff']);
    for (const id of ['pieces', 'standards', 'memory'] as const) expect(SUB_AREA[id].modes.allow.filter((m) => m !== 'memory')).toEqual(['staff']);
    expect(SUB_AREA.comping.modes.allow).toEqual(['symbol']);
    expect(SUB_AREA.comping.modes.bridge).toEqual({ mode: 'staff', to: 'prereq' });
    for (const id of ['melodic', 'harmonic', 'transpose', 'sing'] as const) expect(SUB_AREA[id].modes.allow).toEqual(['ear']);
    for (const id of ['build', 'connect'] as const) expect([...SUB_AREA[id].modes.allow].sort()).toEqual(['diagram', 'ear', 'staff', 'symbol']);
  });
  it('a step list narrows, never widens (except a bridge step to the bridge mode)', () => {
    const def = SUB_AREA.comping.modes;
    expect(candidateModes(def, ['staff'])).toEqual(['symbol']);
    expect(candidateModes(def, ['staff'], true)).toEqual(['staff']);
    expect(candidateModes(SUB_AREA.build.modes, ['symbol', 'memory'])).toEqual(['symbol']);
  });
  it('every generated piano step reads a step list inside its sub-area allow list (or a bridge)', () => {
    for (const f of families('piano'))
      for (const l of f.levels) {
        const sub = STEP_SUB[l.id];
        if (!sub) continue;
        const d = firstSpecDrill(l, 0, 'fifths-up');
        if (!d) continue;
        const step = stepModesOf(d);
        if (!step) continue;
        const def = SUB_AREA[sub].modes;
        for (const m of step) expect(def.allow.includes(m) || def.bridge?.mode === m || candidateModes(def, step).includes(def.home), `${l.id} ${m}`).toBe(true);
      }
  });
});

describe('PM5: rotation through the one ranker', () => {
  const def = SUB_AREA.connect.modes;
  it('the weakest trained mode gets the most takes, inside the caps; ear never before the step is passed', () => {
    // a reader at Level 3 whose by-ear is measured; the chord name taught
    const counts: Partial<Record<Mode, number>> = {};
    let log: ModeLogEntry[] = [];
    let session = { takes: 0, weak: 0, sinceHome: 0 };
    for (let t = 0; t < 200; t++) {
      const ctx = ctx0({ level: 3, reading: 3, byEar: 3, symbolTaught: true, stepPassed: t >= 100, earFrom: 3, session, hash: modeHash(`i:${t}`) });
      const m = pickMode(def, null, modeEvidence([log], 'connect'), ctx);
      if (t < 100) expect(m).not.toBe('ear');
      counts[m] = (counts[m] ?? 0) + 1;
      // the learner is weak by ear (misses there), clean elsewhere
      log = pushModeLog(log, { m, ok: m !== 'ear', at: new Date(Date.UTC(2026, 0, 1, 0, t)).toISOString(), s: 'connect' });
      session = { takes: session.takes + 1, weak: session.weak + (m !== 'staff' ? 1 : 0), sinceHome: m === 'staff' ? 0 : session.sinceHome + 1 };
      expect(session.sinceHome).toBeLessThan(MODE_HOME_EVERY);
    }
    expect(counts.diagram ?? 0).toBe(0); // the diagram is never a rotated practice mode above Level 1
    expect((counts.staff ?? 0) + (counts.symbol ?? 0) + (counts.ear ?? 0)).toBe(200);
    expect((counts.ear ?? 0) + (counts.symbol ?? 0)).toBeLessThanOrEqual(Math.ceil(200 * MODE_WEAK_MAX));
    expect(counts.ear ?? 0).toBeGreaterThan(0);
  });
  it('the diagram is the default only at Levels 0–1 and support on request above; never a weak-mode pick', () => {
    const c = (level: number, o: Partial<ModeCtx> = {}) => ctx0({ level, reading: null, symbolTaught: true, ...o });
    expect(pickMode(def, null, {}, c(DIAGRAM_PRACTICE_MAX_LEVEL, { strongestOnly: true }))).toBe('diagram');
    expect(pickMode(def, null, {}, c(DIAGRAM_PRACTICE_MAX_LEVEL + 1, { strongestOnly: true }))).toBe('symbol');
    expect(pickMode(def, null, {}, c(DIAGRAM_PRACTICE_MAX_LEVEL + 3, { requested: 'diagram' }))).toBe('diagram');
    // a learner weak at the diagram is never served it to train it
    const ev = { use: { diagram: 10, staff: 10, symbol: 10 }, weak: { diagram: 0, staff: 1, symbol: 1 } };
    for (let h = 0; h < 50; h++) expect(pickMode(def, null, ev, c(4, { reading: 4, hash: h }))).not.toBe('diagram');
    expect(modeOpen('diagram', c(DIAGRAM_PRACTICE_MAX_LEVEL + 1))).toBe(false);
  });
  it('a content variation / new item / tempo climb keeps the strongest mode; single-mode units keep theirs', () => {
    expect(pickMode(def, null, { use: { staff: 50 }, weak: { staff: 1 } }, ctx0({ level: 3, reading: 3, symbolTaught: true, strongestOnly: true }))).toBe('staff');
    expect(pickMode(SUB_AREA.comping.modes, null, {}, ctx0({ level: 5 }))).toBe('symbol');
    expect(pickMode(SUB_AREA.reading.modes, null, {}, ctx0({ level: 5, reading: 0 }))).toBe('staff');
    expect(pickMode(SUB_AREA.harmonic.modes, null, {}, ctx0({ level: 5 }))).toBe('ear');
  });
  it('a weak reader below Level 2 still gets staff takes (reading improves)', () => {
    const seen = new Set<Mode>();
    let session = { takes: 0, weak: 0, sinceHome: 0 };
    for (let t = 0; t < 12; t++) {
      const m = pickMode(SUB_AREA.scales.modes, null, {}, ctx0({ level: 0, reading: null, session, hash: t }));
      seen.add(m);
      session = { takes: session.takes + 1, weak: session.weak + (m !== 'diagram' ? 1 : 0), sinceHome: m === 'staff' ? 0 : session.sinceHome + 1 };
    }
    expect(seen.has('staff')).toBe(true);
    expect(seen.has('diagram')).toBe(true);
  });
  it('the mode ring: bounded, merged by time, windowed per sub-area', () => {
    let a: ModeLogEntry[] = [];
    for (let i = 0; i < MODE_LOG + 3; i++) a = pushModeLog(a, { m: 'staff', ok: true, at: `2026-01-01T00:${String(i).padStart(2, '0')}:00Z`, s: 'connect' });
    expect(a.length).toBe(MODE_LOG);
    const b = [{ m: 'ear' as const, ok: false, at: '2026-02-01T00:00:00Z', s: 'connect' }];
    const m = mergeModeLog(a, b)!;
    expect(m.length).toBe(MODE_LOG);
    expect(m[m.length - 1].m).toBe('ear');
    const many = Array.from({ length: MODE_WINDOW + 20 }, (_, i) => [{ m: 'staff' as const, ok: true, at: `2026-03-01T${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:00Z`, s: 'build' }]);
    const ev = modeEvidence(many, 'build');
    expect(ev.use?.staff).toBe(MODE_WINDOW);
    expect(modeEvidence(many, 'connect').use?.staff ?? 0).toBe(0);
    // only the trained channels carry a share (owner decision 4)
    const ev2 = modeEvidence([[{ m: 'diagram', ok: false, at: 'x' }, { m: 'symbol', ok: false, at: 'y' }]]);
    expect(ev2.weak?.diagram).toBeUndefined();
    expect(ev2.weak?.symbol).toBeUndefined();
  });
});

describe('PM7: what the keyboard diagram may show', () => {
  it('the limits', () => {
    expect(diagrammable({ notes: 4, octaves: DIAG_MAX_OCT, nps: DIAG_MAX_NPS })).toBe(true);
    expect(diagrammable({ notes: 4, octaves: DIAG_MAX_OCT + 1, nps: 1 })).toBe(false);
    expect(diagrammable({ notes: 4, octaves: 2, nps: DIAG_MAX_NPS + 0.5 })).toBe(false);
    expect(diagrammable({ notes: DIAG_MAX_STEPS + 1, octaves: 2, nps: 1 })).toBe(false);
    // untimed (rubato, wait mode): the speed limit does not apply
    expect(diagrammable({ notes: 8, octaves: 2, nps: null })).toBe(true);
  });
  it('every Harmony and Technique step: a diagram take only when the item fits', () => {
    let checked = 0;
    for (const f of families('piano'))
      for (const l of f.levels) {
        const sub = STEP_SUB[l.id];
        if (!sub || !['build', 'connect', 'scales', 'arpeggios', 'fingers', 'hands'].includes(sub)) continue;
        const d = firstSpecDrill(l, 0, 'fifths-up');
        if (!d) continue;
        const shape = drillShape(d, d.untimed ? null : d.startBpm);
        const m = takeModeOf(d, { items: {}, subW: {}, bpm: d.startBpm, hash: 1, requested: 'diagram' });
        if (m === 'diagram') {
          expect(diagrammable(shape), l.id).toBe(true);
          const [lo, hi] = diagramRange(diagramSteps(d));
          expect(Math.round((hi - lo + 1) / 12), l.id).toBeLessThanOrEqual(DIAG_MAX_OCT);
        } else expect(diagrammable(shape) && stepModesOf(d) === null, l.id).toBe(false);
        checked++;
      }
    expect(checked).toBeGreaterThan(50);
  });
  it('marks: now solid, next ghosted, a common tone kept; a line ghosts the next notes', () => {
    // ii–V–I in C, rootless A / B / A, half notes (the mockup's item b)
    const notes = [
      ...[53, 57, 60, 64].map((p) => ({ pitch: p, beat: 0, dur: 2, hand: 'L' as const })),
      ...[53, 57, 59, 64].map((p) => ({ pitch: p, beat: 2, dur: 2, hand: 'L' as const })),
      ...[52, 55, 59, 62].map((p) => ({ pitch: p, beat: 4, dur: 2, hand: 'L' as const })),
    ];
    const steps = diagramSteps({ notes, chart: ['Dm7 G7', 'Cmaj7'], meter: 4 });
    expect(steps.map((s) => s.label)).toEqual(['Dm7', 'G7', 'Cmaj7']);
    const mk = marksAt(steps, 0, { next: true });
    expect(mk.filter((x) => x.kind === 'keep').map((x) => x.m)).toEqual([53, 57, 64]);
    expect(mk.filter((x) => x.kind === 'now').map((x) => x.m)).toEqual([60]);
    expect(mk.filter((x) => x.kind === 'next').map((x) => x.m)).toEqual([59]);
    expect(marksAt(steps, 1, { sound: true }).every((x) => x.kind === 'sound')).toBe(true);
  });
  it('a fast arpeggio is not diagrammable at its tempo (the mockup item c falls back to the name)', () => {
    const notes = Array.from({ length: 12 }, (_, i) => ({ pitch: 54 + i, beat: i * 0.25, dur: 0.25, hand: 'R' as const }));
    expect(diagrammable(drillShape({ notes }, 80))).toBe(false);
    expect(diagrammable(drillShape({ notes }, 40))).toBe(true);
  });
});

describe('level test: the symbol-miss re-probe (owner 2026-12-18 morning)', () => {
  it('staff at every level; diagram up to L3 when Reading is far behind; none above', () => {
    expect(symbolReprobeMode(6, 6)).toBe('staff');
    expect(symbolReprobeMode(6, null)).toBe('staff');
    expect(symbolReprobeMode(DIAGRAM_TEST_MAX_LEVEL, DIAGRAM_TEST_MAX_LEVEL - REPROBE_READING_GAP)).toBe('diagram');
    expect(symbolReprobeMode(DIAGRAM_TEST_MAX_LEVEL + 1, DIAGRAM_TEST_MAX_LEVEL + 1 - REPROBE_READING_GAP)).toBeNull();
    expect(symbolReprobeMode(4, 4 - REPROBE_READING_GAP + 1)).toBe('staff');
  });

  // a Harmony unit whose probes are too long for the diagram: the neutral probe is the chord symbols
  const runTest = (knownReading: number | null, clean: (level: number) => boolean, reprobeClean: boolean) => {
    const harm = { ...fakeUnit('build', 'harmony', 0), modes: SUB_AREA.build.modes }; // the registry row (subAreas.ts) a real build unit carries
    const read = { ...fakeUnit('read', 'reading', 1), channel: 'reading' as const };
    const ctx = ctxOf([harm, read], [], { stepShape: () => ({ notes: DIAG_MAX_STEPS + 8, octaves: 2 }), knownArea: (a) => (a === 'reading' ? knownReading : null) });
    let st: TestState = openLevelTest({ kind: 'course' }, ctx, { seed: '3', catalogue: 't' });
    const seen: { level: number; mode: string; reprobe: boolean; step: string; key: number | null }[] = [];
    for (let k = 0; k < 200; k++) {
      const nx = nextProbe(st, ctx);
      st = nx.state;
      if (nx.kind !== 'probe') break;
      const p = nx.probe;
      seen.push({ level: p.level, mode: p.presentation, reprobe: !!p.reprobe, step: p.step, key: p.key });
      const o: Outcome = p.reprobe ? (reprobeClean ? 'clean' : 'miss') : clean(p.level) ? 'clean' : 'miss';
      st = recordTake(st, ctx, o, { notesClean: true, notes: 8, sev: {} });
    }
    return { st, seen };
  };
  it('a Harmony symbol miss is re-probed once, same step and key, on the staff; the miss stays a miss', () => {
    const a = runTest(null, (L) => L <= 2, true);
    const b = runTest(null, (L) => L <= 2, false);
    const re = a.seen.filter((x) => x.reprobe);
    expect(re.length).toBeGreaterThan(0);
    for (const r of re) expect(r.mode).toBe('staff');
    a.seen.forEach((x, i) => {
      if (!x.reprobe) return;
      const prev = a.seen[i - 1];
      expect(prev.mode).toBe('symbol');
      expect(prev.reprobe).toBe(false);
      expect([x.step, x.key, x.level]).toEqual([prev.step, prev.key, prev.level]);
    });
    // the same placement whatever the re-probe shows (the re-probe only names the cause)
    expect(resultsOf(a.st).build?.level).toBe(resultsOf(b.st).build?.level);
    const recs = a.st.units.build.probes.filter((r) => r.reprobe);
    expect(recs.length).toBe(re.length);
    for (const r of recs) expect(r).toMatchObject({ o: 'miss', reprobe: { m: 'staff', o: 'clean' } });
  });
  it('Reading 2+ levels below: the diagram up to Level 3, no re-probe from Level 4', () => {
    const { seen } = runTest(0, (L) => L <= 1, true);
    const re = seen.filter((x) => x.reprobe);
    for (const r of re) {
      expect(r.level).toBeLessThanOrEqual(DIAGRAM_TEST_MAX_LEVEL);
      expect(r.mode).toBe(r.level >= REPROBE_READING_GAP ? 'diagram' : 'staff');
    }
    const symMissAbove = seen.filter((x, i) => !x.reprobe && x.mode === 'symbol' && x.level > DIAGRAM_TEST_MAX_LEVEL && seen[i + 1]);
    for (const x of symMissAbove) expect(seen[seen.indexOf(x) + 1].reprobe).toBe(false);
  });
});

describe('PM1 / PM2 / PM8 (parts built): the mode reaches the renderer, one keyboard layer', () => {
  const drills = src('src/ui/Drills.tsx');
  it('the keys / both setting and the lit-key guide are gone (owner Q8)', () => {
    expect(drills).not.toMatch(/pianoViewOf|pianoView\b/);
    expect(drills).not.toMatch(/FingerKeys/);
    expect(src('src/ui/drillSettings.ts')).not.toMatch(/pianoViewOf|'keys' \| 'both'/);
    expect(src('src/engine/drills/types.ts')).not.toMatch(/pianoView/);
    expect(src('src/ui/OwnFingering.tsx')).not.toMatch(/export function FingerKeys/);
  });
  it('DrillScore decides the renderer from the take mode given by takeModeOf', () => {
    expect(drills).toMatch(/takeModeOf\(/);
    expect(drills).toMatch(/<KeysDiagram\b/);
    // one keyboard component draws the diagram (KeysPad), no private keyboard in the diagram view
    const kd = src('src/ui/KeysDiagram.tsx');
    expect(kd).toMatch(/<KeysPad\b/);
    expect(kd).not.toMatch(/className=\{?["'`]wk\b/);
  });
  it('a from-symbols step is a symbol step; an ear family an ear step (data, not a module)', () => {
    for (const f of families('piano'))
      for (const l of f.levels.slice(0, 40)) {
        const d = firstSpecDrill(l, 0, 'fifths-up');
        if (!d) continue;
        if (isFromSymbols(d)) expect(stepModesOf(d)).toEqual(['symbol']);
        // show 'none' is a heard call (ear) or the bars only (symbol): tests/stepModes.test.ts holds the three kinds
        if (hiddenHeard(d)) expect(stepModesOf(d)).toEqual(['ear']);
      }
  });
  it('technique by ear only for short patterns (mockup question 1)', () => {
    expect(modeOpen('ear', ctx0({ stepPassed: true, earFrom: 0, byEar: 3, shape: { notes: EAR_MAX_NOTES + 1, octaves: 1 } }))).toBe(false);
    expect(modeOpen('ear', ctx0({ stepPassed: true, earFrom: 0, byEar: 3, shape: { notes: EAR_MAX_NOTES, octaves: 1 } }))).toBe(true);
  });
});

/** Every .ts / .tsx file under src (repo-relative, forward slashes). */
const srcFiles = (dir = 'src'): string[] =>
  readdirSync(join(__dirname, '..', dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? srcFiles(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));

describe('PM2: no module hard-codes a mode — piano and shared content declares its step modes, never `show`', () => {
  // Guitar / bass / drums content still writes `Drill.show` (channel.ts declaredModes reads it as the same step data).
  // Allow-listed by file with its count of literals; the list only shrinks: convert a file in its course pass, then
  // lower or delete its row. Piano and shared generators (generate, harrisLineDrills, soloDrills, phraseDrills, headDrills,
  // colorDrills, gigDrills, repMelody, stageGen, MySong, TranscribeCoach …) declare `modes` instead.
  const WAITS = 'waits for its course pass';
  const SHOW_LITERALS: Record<string, { n: number; why: string }> = {
    // bass (49)
    'src/engine/drills/bass.ts': { n: 28, why: WAITS },
    'src/engine/drills/bassEar.ts': { n: 4, why: WAITS },
    'src/engine/drills/bassFirst.ts': { n: 2, why: WAITS },
    'src/engine/drills/bassNiche.ts': { n: 8, why: WAITS },
    'src/engine/drills/bassNiche2.ts': { n: 4, why: WAITS },
    'src/engine/drills/upright.ts': { n: 3, why: WAITS },
    // drums (32)
    'src/engine/drills/drumEar.ts': { n: 1, why: WAITS },
    'src/engine/drills/drumFirst.ts': { n: 2, why: WAITS },
    'src/engine/drills/drumMore.ts': { n: 4, why: WAITS },
    'src/engine/drills/drumTheory.ts': { n: 16, why: WAITS },
    'src/engine/drills/drums.ts': { n: 5, why: WAITS },
    'src/engine/drumGames.ts': { n: 3, why: WAITS },
    'src/engine/rudimentRush.ts': { n: 1, why: WAITS },
    // guitar (10)
    'src/engine/drills/guitar.ts': { n: 1, why: WAITS },
    'src/engine/drills/guitarCore2.ts': { n: 3, why: WAITS },
    'src/engine/drills/guitarEar.ts': { n: 2, why: WAITS },
    'src/engine/drills/guitarFirst.ts': { n: 2, why: WAITS },
    'src/engine/drills/guitarJazz.ts': { n: 1, why: WAITS },
    'src/engine/drills/guitarProg.ts': { n: 1, why: WAITS },
  };
  // Code lines only (a comment may name the old field).
  const codeLines = (f: string) =>
    src(f)
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => !/^(\/\/|\*|\/\*)/.test(l))
      .map((l) => l.replace(/\s\/\/.*$/, ''));
  it('no `show:` literal outside the allow-list; each allow-listed file holds exactly its count (the list only shrinks)', () => {
    const lit = /\bshow\s*[:=]\s*['"](staff|chart|none|tab)['"]/g;
    const got: Record<string, number> = {};
    for (const f of srcFiles()) {
      const n = codeLines(f).reduce((a, l) => a + (l.match(lit)?.length ?? 0), 0);
      if (n) got[f] = n;
    }
    const stray = Object.keys(got).filter((f) => !SHOW_LITERALS[f]);
    expect(stray, 'piano / shared content declares `modes` (StepDef.modes), never `show`').toEqual([]);
    for (const [f, { n, why }] of Object.entries(SHOW_LITERALS)) {
      expect(why).toBe(WAITS);
      expect(got[f] ?? 0, `${f}: ${got[f] ?? 0} show literals, the list says ${n} (converted some? lower the row, or delete it at 0)`).toBe(n);
    }
  });
  it('no reader branches on Drill.show outside the one adapter and the guitar / drum renderer details', () => {
    const READERS: Record<string, { n: number; why: string }> = {
      'src/engine/drills/channel.ts': { n: 4, why: 'declaredModes / chartOnlyHidden: the one adapter, legacy show read as step modes' },
      'src/ui/Drills.tsx': { n: 2, why: 'the drum staff and the guitar TAB / staff forced view (renderer details of allow-listed courses)' },
      'src/engine/drills/events.ts': { n: 1, why: 'drums d-indep from the staff is a rhythm-reading take' },
      'src/engine/drills/bass.ts': { n: 1, why: 'the fretted builder copies its options (bass / guitar content)' },
      'src/engine/drills/drums.ts': { n: 1, why: 'the drum builder copies its options' },
      'src/ui/brand/Splash.tsx': { n: 1, why: 'not a drill: the splash decision' },
    };
    const rd = /\b(drill|d|o)\.show\b/;
    const got: Record<string, number> = {};
    for (const f of srcFiles()) {
      const n = codeLines(f).filter((l) => rd.test(l)).length;
      if (n) got[f] = n;
    }
    expect(Object.keys(got).filter((f) => !READERS[f])).toEqual([]);
    for (const [f, { n }] of Object.entries(READERS)) expect(got[f] ?? 0, f).toBe(n);
    // the step's modes reach every reader through channel.ts (declaredModes, hiddenHeard, chartOnlyHidden, notationHidden, chartStep)
    expect(src('src/engine/drills/takeMode.ts')).not.toMatch(/\.show\b/);
    expect(src('src/engine/drills/liveGrade.ts')).toMatch(/notationHidden\(drill\)/);
    expect(src('src/engine/drills/taskBrief.ts')).toMatch(/!notationHidden\(drill\)/);
  });
  // (My song and the transcription coach build their by-ear phrase in one place since 7d2fcc6ff: transcribe.ts phraseByEar)
  it('every converted generator declares its modes as data', () => {
    for (const f of ['src/engine/drills/generate.ts', 'src/engine/drills/harrisLineDrills.ts', 'src/engine/drills/soloDrills.ts', 'src/engine/drills/phraseDrills.ts', 'src/engine/drills/headDrills.ts', 'src/engine/drills/colorDrills.ts', 'src/engine/drills/gigDrills.ts', 'src/engine/repMelody.ts', 'src/engine/improv/stageGen.ts', 'src/engine/transcribe.ts'])
      expect(src(f), f).toMatch(/modes: (\[|written)/);
  });
});

describe('PM8: one chord label (no two layers)', () => {
  it('no chordName function outside the one label module (chartCells.ts chordLabel)', () => {
    const def = /\b(?:function\s+chordName\b|(?:const|let|var)\s+chordName\s*=)/;
    const found = srcFiles().filter((f) => f !== 'src/engine/drills/chartCells.ts' && def.test(src(f)));
    expect(found).toEqual([]);
    expect(src('src/engine/drills/chartCells.ts')).toMatch(/export function chordLabel\(/);
  });
});

describe('PM8: one keyboard component (no two layers)', () => {
  it('bits.tsx Keyboard is gone and no <Keyboard is drawn anywhere; every keyboard is KeysPad', () => {
    expect(src('src/ui/bits.tsx')).not.toMatch(/export function Keyboard\b/);
    expect(srcFiles().filter((f) => /<Keyboard\b/.test(src(f)))).toEqual([]);
    // no private keyboard component left beside KeysPad (the creator's scroll keyboard folded in too)
    expect(srcFiles().filter((f) => /function Keyboard\b/.test(src(f)))).toEqual([]);
    for (const f of ['src/ui/Lesson.tsx', 'src/ui/NotesView.tsx', 'src/ui/NoteViews.tsx', 'src/ui/DrillCreator.tsx', 'src/ui/studio/ElementsGallery.tsx']) expect(src(f), f).toMatch(/<KeysPad\b/);
  });
});

describe('PM8: one mode system — the weekly mix and its draws are gone', () => {
  const src = (f: string) => readFileSync(join(process.cwd(), f), 'utf8');
  it('no weekly mix, no by-ear / name fade, no second take-channel rule', () => {
    const files = ['src/engine/presentation.ts', 'src/engine/channelPlan.ts', 'src/ui/Drills.tsx', 'src/ui/ChannelStrip.tsx', 'src/ui/FadedScore.tsx', 'src/ui/snapshotInputs.ts', 'src/storage/progress.ts'];
    for (const f of files) {
      const s = src(f);
      for (const gone of ['nextChannel', 'weeklyMix', 'targetMix', 'mixForWeek', 'mixReason', 'StoredMix', 'START_MIX', 'runPresentation', 'takeChannel(', 'channelMix', 'byEar={']) expect(s.includes(gone), `${f}: ${gone}`).toBe(false);
    }
    // the faded view knows the staff's rhythm and the memory mode only (the name fade is the chord-name mode)
    expect(src('src/engine/drills/taskBrief.ts')).toMatch(/export type MemoryFade = 'rhythm' \| 'none';/);
    // the renderer branches on the take's mode for the ear (no drill.show check decides it)
    expect(src('src/ui/Drills.tsx')).not.toMatch(/if \(drill\.show === 'none' && !result\)/);
  });
  it('the take channel and the Harmony bridge read the take mode', async () => {
    const { channelOfMode } = await import('../src/engine/channelPlan');
    const { notesToHarmony } = await import('../src/engine/drills/notesShown');
    const d = firstSpecDrill(families('piano')[0].levels[0], 0, 'fifths-up')!;
    expect(channelOfMode({ drill: d, st: undefined, mode: 'symbol' })).toBe('symbol');
    expect(channelOfMode({ drill: d, st: undefined, mode: 'diagram' })).toBe('diagram');
    expect(src('src/ui/Drills.tsx')).toContain("notesToHarmony(drill, notesSeen.current || shownNow ? 'staff' : (mode ?? 'staff'))");
    expect(notesToHarmony.length).toBe(2);
  });
});

describe('owner rule: Technique by ear only for short patterns (EAR_MAX_NOTES), on every path', () => {
  const tech = new Set(['scales', 'arpeggios', 'fingers', 'hands']);
  const all: { d: NonNullable<ReturnType<typeof firstSpecDrill>>; notes: number }[] = [];
  for (const f of families('piano'))
    for (const l of f.levels) {
      if (!tech.has(STEP_SUB[l.id] ?? '')) continue;
      const d = firstSpecDrill(l, 0, 'fifths-up');
      if (!d) continue;
      all.push({ d, notes: drillShape(d, d.startBpm)?.notes ?? Infinity });
    }
  it('sweeps long and short Technique items', () => {
    expect(all.some((x) => x.notes > EAR_MAX_NOTES)).toBe(true);
    expect(all.some((x) => x.notes <= EAR_MAX_NOTES)).toBe(true);
  });
  it('a forced ear take (a step channel, an assignment: what replaced the weekly mix\'s ear draw) and the rotation never give a long pattern by ear', () => {
    const bad: string[] = [];
    for (const { d, notes } of all) {
      const items = { [d.itemId]: { takes: 3 } as never };
      for (const force of ['ear', null] as const)
        for (let h = 0; h < 6; h++) {
          const m = takeModeOf(d, { items, bpm: d.startBpm, hash: modeHash(`${d.itemId}|${h}`), force, subW: { reading: 0, melodic: 8, harmonic: 8 } });
          if (m === 'ear' && notes > EAR_MAX_NOTES) bad.push(`${d.itemId} ${force ?? 'rotated'} (${notes} notes)`);
        }
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });
});

describe('PM6: the cause line after a miss names what was missed (one line, the measured Reading decides "likely")', async () => {
  const { modeCause, causeWindow, ISO_SESSIONS } = await import('../src/engine/modeCause');
  const { COLD_GAP_H } = await import('../src/engine/measureSession');
  const { axisNameText } = await import('../src/ui/AxisName');
  const at = (min: number) => new Date(Date.UTC(2026, 11, 18, 8, 0) + min * 60_000).toISOString();
  const now = at(30);
  const log = (m: Mode, ok: boolean, min: number): ModeLogEntry => ({ m, ok, at: at(min), s: 'connect' });
  it('a staff miss after a clean keyboard take: reading named plainly below the item level, "likely" when unmeasured, not at all at or above it', () => {
    const l = [log('diagram', true, 10)];
    expect(modeCause({ mode: 'staff', log: l, now, reading: 1, level: 3 })?.kind).toBe('reading');
    expect(modeCause({ mode: 'staff', log: l, now, reading: null, level: 3 })?.kind).toBe('reading-likely');
    expect(modeCause({ mode: 'staff', log: l, now, reading: 3, level: 3 })).toBeNull();
    expect(modeCause({ mode: 'staff', log: l, now, reading: 1, level: 3 })?.area).toBe('reading');
  });
  it('each mode its own line; nothing when no other mode was clean', () => {
    expect(modeCause({ mode: 'symbol', log: [log('staff', true, 5)], now, reading: null, level: 3 })?.area).toBe('harmony');
    expect(modeCause({ mode: 'ear', log: [log('symbol', true, 5)], now, reading: null, level: 3 })?.area).toBe('byear');
    expect(modeCause({ mode: 'diagram', log: [log('staff', true, 5)], now, reading: null, level: 1 })?.area).toBeNull();
    expect(modeCause({ mode: 'staff', log: [log('diagram', false, 5), log('staff', true, 6)], now, reading: null, level: 3 })).toBeNull();
    expect(modeCause({ mode: 'staff', log: [], now, reading: null, level: 3 })).toBeNull();
  });
  it('the window is this session and the two before it (sessions split at COLD_GAP_H)', () => {
    const gap = COLD_GAP_H * 60 + 1;
    const l = Array.from({ length: ISO_SESSIONS + 1 }, (_, i) => log('diagram', true, -i * gap));
    expect(causeWindow(l, now)).toHaveLength(ISO_SESSIONS);
    const old = [log('diagram', true, -(ISO_SESSIONS + 1) * gap), ...Array.from({ length: ISO_SESSIONS }, (_, i) => log('staff', false, -i * gap))];
    expect(modeCause({ mode: 'staff', log: old, now, reading: null, level: 3 })).toBeNull();
  });
  it('every line is one short line, both languages, no emoji; its area tag has a name', () => {
    const cases: [Mode, Mode][] = [['staff', 'diagram'], ['staff', 'symbol'], ['symbol', 'staff'], ['symbol', 'diagram'], ['ear', 'staff'], ['diagram', 'staff']];
    for (const [m, o] of cases)
      for (const reading of [null, 0]) {
        const c = modeCause({ mode: m, log: [log(o, true, 5)], now, reading, level: 3 })!;
        expect(c, `${m}/${o}`).not.toBeNull();
        for (const lang of ['en', 'he'] as const) {
          expect(c.line[lang].length, `${m}/${o} ${lang}`).toBeLessThanOrEqual(90);
          expect(/\p{Emoji_Presentation}/u.test(c.line[lang])).toBe(false);
        }
        if (c.area) expect(axisNameText('keys', c.area)).not.toBe(c.area);
      }
  });
  it('the result shows it behind its Why? (TakeReview `cause`), in the list run and the coach run', () => {
    const src = readFileSync(join(process.cwd(), 'src/ui/Drills.tsx'), 'utf8');
    expect(src.split('cause={causeEl(drill)}').length - 1).toBe(2);
    expect(readFileSync(join(process.cwd(), 'src/ui/TakeReview.tsx'), 'utf8')).toContain("{!voided && m.verdict !== 'clean' && cause}");
  });
});

describe('level test: the probe mode chip (mockup choice 11)', () => {
  it('the probe chip row opens with the mode chip, marked when the mode changed (the re-probe)', () => {
    const src = readFileSync(join(process.cwd(), 'src/ui/Drills.tsx'), 'utf8');
    const row = src.indexOf('<div className="lt2-chips">');
    expect(row).toBeGreaterThan(0);
    expect(src.slice(row, row + 200)).toContain('<ModeChip mode=');
    expect(src).toMatch(/const freshMode = .*pc\.mode !== probeMode/);
  });
});
