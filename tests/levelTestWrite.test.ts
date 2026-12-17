// SPEC-LEVEL-TEST v2.12 §4.4–§4.7, §5.2, §6.1, §7: what a finished level test writes, and its one-screen summary.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { UnitsRun } from '../src/engine/levelTest/write';
import { emptyProgress, type Progress } from '../src/storage/progress';
import { axisReaders } from '../src/storage/axisRows';
import { daysOf, startsOf } from '../src/storage/testRows';
import { earTestRows, levelTestRows, placedStepIds, writeLevelTest, type LevelTestResult } from '../src/ui/levelTestWrite';
import { LevelTestSummary } from '../src/ui/LevelTestSummary';
import { levelTestUnits } from './levelTest/reach';

// A jazz learner's Harmony "build" unit placed at Level 6 by three own probes (two voicings steps clean, one missed above).
const build = levelTestUnits('piano', { tracks: ['jazz'] }).find((u) => u.sub === 'build')!;
const harmonyRun = (): UnitsRun => ({
  kind: 'units',
  areas: [{ area: 'harmony', t: 6, steps: 3 }],
  units: [{ key: build.key, sub: build.sub, area: build.area, level: 6, how: 'own', probed: ['voicings-2', 'voicings-4', 'voicings-9'], families: [...new Set(build.steps.filter((s) => s.level <= 6).map((s) => s.family))].sort() }],
  clean: ['voicings-2', 'voicings-4'],
});
const result = (o: Partial<LevelTestResult> = {}): LevelTestResult => ({ course: 'keys', starts: { voicings: 4 }, runs: [harmonyRun()], setup: { byMic: false }, lowerAreas: [], takes: 3, clean: 2, ...o });

const NOW = new Date('2026-12-01T10:00:00Z');

describe('the level test write', () => {
  it('lt-test-course-from-instrument: placedTier in ax:keys:store, starts rows, mark days', () => {
    const out = levelTestRows(emptyProgress(), result(), {}, NOW, '2026-12-01');
    expect(axisReaders(out.axisRows).placedTier('keys', 'harmony')).toBe(6);
    expect(out.starts.voicings).toBe(4);
    const marks = daysOf(out.axisRows, 'marks');
    expect(Object.keys(marks).some((k) => k.startsWith('tech:voicings-'))).toBe(true);
    expect(Object.values(marks).every((d) => d === 20261201)).toBe(true);
  });
  it('lt-retest-keeps-higher-start unless confirmed; the mark day is never re-stamped', () => {
    const p0: Progress = { ...emptyProgress(), axisRows: levelTestRows(emptyProgress(), result({ starts: { voicings: 9 } }), {}, NOW, '2026-12-01').axisRows };
    const kept = levelTestRows(p0, result(), { voicings: 9 }, new Date('2026-12-02T10:00:00Z'), '2026-12-02');
    expect(kept.starts.voicings).toBe(9);
    expect(daysOf(kept.axisRows, 'marks')['tech:voicings-2']).toBe(20261201);
    const lowered = levelTestRows(p0, result({ lowerAreas: ['harmony'] }), { voicings: 9 }, new Date('2026-12-02T10:00:00Z'), '2026-12-02');
    expect(lowered.starts.voicings).toBe(4);
    // a confirmed lower start leaves the steps above it unplaced; their mark days stay
    expect(placedStepIds(lowered.starts).length).toBeLessThan(placedStepIds(kept.starts).length);
    expect(Object.keys(daysOf(lowered.axisRows, 'marks')).length).toBe(Object.keys(daysOf(kept.axisRows, 'marks')).length);
  });
  it('lt-abandoned-writes-no-placement / zero takes: nothing written', async () => {
    let p = emptyProgress();
    const store = { updateProgress: async (f: (q: Progress) => Progress) => (p = f(p)) };
    const out = await writeLevelTest(store, result({ takes: 0 }), { scales: 3 }, '2026-12-01');
    expect(p.axisRows).toBeUndefined();
    expect(out.starts).toEqual({ scales: 3 });
  });
  it('the legacy start is the base of the fold (§12 step 1)', () => {
    const out = levelTestRows(emptyProgress(), result({ starts: { voicings: 2 } }), { voicings: 6, scales: 5 }, NOW, '2026-12-01');
    expect(startsOf(out.axisRows, {}).voicings).toBe(6);
    expect(out.starts.scales).toBe(5);
  });
  it('SPEC-PLACEMENT §9.1: Find my level writes the Ear records from its set items', () => {
    const rows = earTestRows(emptyProgress(), [{ skill: 'chords', set: 1400, setN: 6, asked: 4 }, { skill: 'modes', set: 1600, setN: 2, asked: 0 }], '2026-12-01T10:00:00.000Z');
    expect(rows).not.toBeNull();
    expect(axisReaders(rows!).placedTier('ear', 'harmony')).toBeGreaterThan(0);
    expect(earTestRows(emptyProgress(), [{ skill: 'timing', set: 1400, setN: 4, asked: 3 }], 'x')).toBeNull();
  });
});

describe('lt-summary-one-screen', () => {
  const props = {
    course: 'keys' as const,
    lines: [{ area: 'harmony', kind: 'written' as const, t: 4 }, { area: 'solo', kind: 'kept' as const, t: 3 }, { area: 'comping', kind: 'notPlaced' as const, t: null }, { area: 'reading', kind: 'written' as const, t: 0 }],
    confirm: [{ area: 'harmony', families: ['voicings', 'cadences'] }, { area: 'solo', families: ['accomp'] }],
    families: [{ id: 'voicings', title: 'Voicings', stage: 4 }],
    lowerAreas: new Set<string>(),
    onLower: () => {},
    onDone: () => {},
  };
  it('en: header, Level-scale lines, one confirm row, More (k), Details', () => {
    const html = renderToStaticMarkup(h(LevelTestSummary, { ...props, lang: 'en' }));
    expect(html).toContain('Your starting levels are set');
    expect(html).toContain('Placed: Level 4');
    expect(html).toContain('Placed: First steps');
    expect(html).toContain('· kept');
    expect(html).toContain('Not placed yet');
    expect(html.match(/data-lt-confirm=/g)?.length).toBe(1);
    expect(html).toContain('keep your starting points? This test placed 2 lower.');
    expect(html).toContain('More (1)');
    expect(html).toContain('Details');
    expect(html).not.toMatch(/Stage 4/);
  });
  it('he copy', () => {
    const html = renderToStaticMarkup(h(LevelTestSummary, { ...props, lang: 'he' }));
    expect(html).toContain('רמות ההתחלה שלכם נקבעו');
    expect(html).toContain('שיבוץ: רמה 4');
    expect(html).toContain('להשאיר');
    expect(html).toContain('לפי המבחן');
  });
});

describe('§12 / SPEC-PLACEMENT §9.6 the migration', () => {
  it('lt-migrate-placed-tier: a tested course seeds migrated priors, bases and mark days; idempotent', async () => {
    const { levelTestMigrationRows } = await import('../src/ui/levelTestMigrate');
    const { mergeAxisRows } = await import('../src/storage/axisRows');
    const p: Progress = { ...emptyProgress(), testsDone: { keys: true }, testsAt: { keys: '2026-11-20T10:00:00.000Z' } };
    const rows = levelTestMigrationRows(p, { drillStart: { voicings: 5 } }, '2026-12-01')!;
    const rec = axisReaders(rows).placedTier('keys', 'harmony');
    expect(rec).not.toBeNull();
    const p2: Progress = { ...p, axisRows: mergeAxisRows(p.axisRows, rows) };
    expect(levelTestMigrationRows(p2, { drillStart: { voicings: 5 } }, '2026-12-02')).toBeNull();
    // lt-migrate-never-overwrites-test: a test record on another device wins the merge
    const withTest = mergeAxisRows(rows, { 'ax:keys:store': { kind: 'store', placedTier: { harmony: { t: 1, src: 'test', at: '2026-11-30T00:00:00.000Z' } } } });
    expect(axisReaders(mergeAxisRows(withTest, rows)).placedTier('keys', 'harmony')).toBe(1);
  });
  it('pl-migrate-ear-placed-tier and from-set-events', async () => {
    const { levelTestMigrationRows } = await import('../src/ui/levelTestMigrate');
    const row = { lessonId: 'placement', lessonVersion: 3, sessionId: 'test-ear-c-x', completedAt: '2026-11-10T00:00:00.000Z', firstTry: 1, total: 1, xp: 0, missed: [], items: [{ id: 'a', skill: 'chords' as const, difficulty: 1400, correct: true, tag: 'place:chords', set: 1400, setN: 6 }, { id: 'b', skill: 'timing' as const, difficulty: 1400, correct: true, tag: 'place:timing', set: 1400, setN: 4 }] };
    const p: Progress = { ...emptyProgress(), history: [row as never] };
    const rows = levelTestMigrationRows(p, {}, '2026-12-01')!;
    expect(axisReaders(rows).placedTier('ear', 'harmony')).toBeGreaterThan(0);
    expect(axisReaders(rows).placedTier('ear', 'rhythm')).toBeNull();
    const p2: Progress = { ...emptyProgress(), ratingEvents: [{ id: 'x', skill: 'chords', difficulty: 1400, correct: true, set: 1400, setN: 6, at: '2026-11-10T00:00:00.000Z' } as never] };
    expect(axisReaders(levelTestMigrationRows(p2, {}, '2026-12-01')!).placedTier('ear', 'harmony')).toBeGreaterThan(0);
  });
});

describe('§5.3 the re-test card', () => {
  it('lt-copy-verbs-and-zero / pl-ear-copy: play, sing, answer; "and k more"', async () => {
    const { RetestCard } = await import('../src/ui/LevelTestSummary');
    const keys = renderToStaticMarkup(h(RetestCard, { lang: 'en', course: 'keys', areas: ['harmony', 'solo', 'comping'], down: false, onTest: () => {}, onLater: () => {} }));
    expect(keys).toContain('Your playing in');
    expect(keys).toContain('about 8 minutes');
    expect(keys).toContain('And 2 more.');
    expect(keys).toContain('Test now');
    const voice = renderToStaticMarkup(h(RetestCard, { lang: 'en', course: 'voice', areas: ['pitch'], down: false, onTest: () => {}, onLater: () => {} }));
    expect(voice).toContain('Your singing in');
    expect(voice).toContain('about 15 minutes');
    const ear = renderToStaticMarkup(h(RetestCard, { lang: 'he', course: 'ear', areas: ['melody'], down: false, onTest: () => {}, onLater: () => {} }));
    expect(ear).toContain('התשובות שלכם');
    expect(ear).toContain('לבדוק עכשיו');
    expect(ear).not.toMatch(/נגינה|play/i);
  });
  it('lt-retest-card-stays-today: a stale settings push never brings an answered card back (max merge)', async () => {
    const { mergeCloudSettings, DEFAULT_SETTINGS } = await import('../src/storage/progress');
    const local = { ...DEFAULT_SETTINGS, courseStart: { keys: { retestOfferAt: '2026-12-01T10:00:00.000Z' } } };
    const merged = mergeCloudSettings(local, { courseStart: { keys: { report: 'well' } } }, undefined, DEFAULT_SETTINGS.progressEpoch ?? '');
    expect(merged.courseStart?.keys?.retestOfferAt).toBe('2026-12-01T10:00:00.000Z');
    expect(merged.courseStart?.keys?.report).toBe('well');
  });
  it('pl-ear-retest-offer: Recalibration has no retest', async () => {
    const { recalibration } = await import('../src/engine/placement');
    expect('retest' in recalibration([], {}, new Date())).toBe(false);
  });
  it('retestAreasOf: a self or gone record is never offered; a test record with the shown level 2+ above is', async () => {
    const { retestAreasOf } = await import('../src/ui/levelTestWrite');
    const p: Progress = { ...emptyProgress(), axisRows: { 'ax:keys:store': { kind: 'store', placedTier: { harmony: { t: 2, src: 'self', at: 'x' }, solo: { gone: true, src: 'test', at: 'x' }, comping: { t: 3, src: 'test', at: 'x' } } } } };
    const a = retestAreasOf(p, 'keys', { byMic: false });
    expect(a.map((x) => x.area)).toEqual(['comping']);
    expect(a[0]).toMatchObject({ placed: 3, down: null });
  });
});

describe('§6.2 Placed ladder steps', () => {
  it('lt-placed-step-status: a placedBy ladder step is placed (hollow), never a ✓; own takes close it', async () => {
    const { checkStep, stepCatalogue } = await import('../src/engine/path');
    const { withLadderFacts } = await import('../src/engine/ladderFacts');
    const facts = withLadderFacts({}, { families: ['scales'], items: {}, order: 'fifths-up', start: { scales: 3 }, vocalPassed: [], at: '2026-12-01T10:00:00Z' });
    expect(facts.placedBy?.['tech:scales-1']).toBe(true);
    expect(facts.tests?.['tech:scales-1']).toBeUndefined();
    const step = stepCatalogue().find((s) => s.id === 'tech:scales-1')!;
    const v = checkStep(step, { facts } as never, new Map());
    expect(v.state).toBe('placed');
    expect(v.why?.en).toBe('Placed · play to confirm');
    const vocal = stepCatalogue().find((s) => s.kind === 'vocal')!;
    expect(checkStep(vocal, { facts: { placedBy: { [vocal.id]: true } } } as never, new Map()).why?.he).toBe('שיבוץ · שירו לאישור');
  });
  it('lt-first-steps-placed-not-ticked: placed-only first steps are not "played past"', async () => {
    const { playsPastFirstSteps, stepCatalogue } = await import('../src/engine/path');
    const k1 = stepCatalogue().find((s) => s.id === 'tech:k-first-5')!;
    expect(playsPastFirstSteps(k1, { placedBy: { 'tech:fingers-3': true } })).toBe(false);
    expect(playsPastFirstSteps(k1, { steps: { 'tech:fingers-3': { stars: 1, at: 'x' } } })).toBe(true);
  });
});

describe('§6.3 any ✓ once shown stays', () => {
  it('lt-ever-ticked-stays: a ticked step keeps its ✓ (with refresh) when the live rules no longer give it', async () => {
    const { checkStep, stepCatalogue } = await import('../src/engine/path');
    const step = stepCatalogue().find((s) => s.id === 'tech:scales-4')!;
    const base = { facts: {}, events: [], keep: [], now: new Date(), course: 'ear' } as never;
    expect(checkStep(step, base, new Map()).state).not.toBe('tested');
    const kept = checkStep(step, { ...(base as object), everTicked: new Set([step.id]) } as never, new Map());
    expect(kept.state).toBe('tested');
    expect(kept.why?.en).toContain('refresh');
  });
  it('lt-ever-ticked-shared-step: course-free ids are shared; unit-scoped ids tick only their course', async () => {
    const { everTickedStep } = await import('../src/engine/path');
    const t = new Set(['topic:intervals:2', 'ear/check:u3', 'ear/topic:intervals:2~u5p1']);
    expect(everTickedStep({ id: 'topic:intervals:2' }, { everTicked: t, course: 'keys' })).toBe(true);
    expect(everTickedStep({ id: 'check:u3' }, { everTicked: t, course: 'ear' })).toBe(true);
    expect(everTickedStep({ id: 'check:u3' }, { everTicked: t, course: 'keys' })).toBe(false);
    expect(everTickedStep({ id: 'topic:intervals:2~u5p1' }, { everTicked: t, course: 'keys' })).toBe(false);
    expect(everTickedStep({ id: 'check:u3' }, { everTicked: t })).toBe(false);
  });
  it('newlyTicked: ✓ states only, keyed by tickKey, minus the durable set', async () => {
    const { newlyTicked } = await import('../src/ui/Path');
    const st = (id: string, state: string) => ({ step: { id }, state });
    const view = { history: [], units: [{ steps: [st('topic:a:1', 'tested'), st('check:u2', 'done'), st('tech:x-1', 'placed'), st('topic:b:1', 'open')] }] } as never;
    expect(newlyTicked('ear', view, new Set(['topic:a:1']))).toEqual(['ear/check:u2']);
  });
  it('a placed step (the placement alone) is never written to the durable set', async () => {
    const { newlyTicked } = await import('../src/ui/Path');
    const view = { history: [], units: [{ steps: [{ step: { id: 'topic:a:1' }, state: 'placed' }, { step: { id: 'topic:b:1' }, state: 'tested' }] }] } as never;
    expect(newlyTicked('ear', view, new Set())).toEqual(['topic:b:1']);
  });
});

describe('guards', () => {
  it('lt-unit-scoped-ids (catalogue half): no stepCatalogue id is unit-scoped', async () => {
    const { stepCatalogue } = await import('../src/engine/path');
    const { isUnitScoped } = await import('../src/storage/testRows');
    expect(stepCatalogue().filter((s) => isUnitScoped(s.id)).map((s) => s.id)).toEqual([]);
  });
  it('lt-no-old-ticked-row: no per-course ticked row in src', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : /\.tsx?$/.test(f) ? [join(d, f)] : []));
    const hits = walk('src').filter((f) => /ax:(ear|keys|guitar|bass|drums|voice):ticked/.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
});
