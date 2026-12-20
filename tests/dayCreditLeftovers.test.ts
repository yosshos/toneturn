// SPEC-CROSS-MODULE-CREDIT leftovers: the module blocks (the piece coach, Licks, Encore), the strengthen and mistakes
// blocks' frozen content (§2.5), each piece-coach take through the one credit function (§2.3), the ONE off-plan note at
// every module's session end with its "Go to …" action (§4).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import type { Progress } from '../src/storage/progress';
import { matchTake, SKILL_ITEM, type DayPlan, type PlanBlock, type TakeFact } from '../src/engine/dayCredit';

let P: Progress = { axisRows: {} } as unknown as Progress;
vi.mock('../src/ui/services', () => ({
  store: {
    loadProgress: async () => P,
    updateProgress: async (f: (p: Progress) => Progress) => (P = await f(P)),
  },
}));
vi.mock('../src/ui/axisWriters', () => ({ axisDeviceId: () => 'devA' }));
vi.mock('../src/ui/activity', () => ({ activeSince: () => 30000 }));

const store = await import('../src/ui/dayCreditStore');
const { SessionOffNote, OffPlanNote } = await import('../src/ui/CrossCredit');
const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');

const NOW = new Date(2026, 11, 14, 19, 0, 0).getTime();
const plan = (blocks: PlanBlock[], over: Partial<DayPlan> = {}): DayPlan => ({ course: 'keys', created: '2026-12-14T08:00:00Z', device: 'A', rev: 0, total: blocks.reduce((a, b) => a + b.minutes, 0), blocks, cells: [], week: { root: 1, group: 'major' }, at: 0, ...over });
const fact = (f: Partial<TakeFact>): TakeFact => ({ course: 'keys', module: 'drills-key', sitting: 's1', activeMs: 20000, soundingMs: 10000, ...f });

beforeEach(() => {
  P = { axisRows: {} } as unknown as Progress;
});

describe('module blocks: the piece coach, Licks and Encore are modules, not games', () => {
  it('a piece-coach take fills the piece block; a game take never does', () => {
    const p = plan([{ id: 'pc', target: { kind: 'game', game: 'pieces' }, minutes: 3 }]);
    expect(matchTake(p, fact({ module: 'piece', piece: 'sp-1' }))).toEqual({ kind: 'block', blockKey: 'pc' });
    expect(matchTake(p, fact({ module: 'game', game: 'pieces' })).kind).toBe('off');
    expect(matchTake(p, fact({ module: 'drills-key', item: 'scales:scale:1:RL:o2' })).kind).toBe('off');
  });
  it('a licks take fills the Licks or Encore block; a drill or a game take does not', () => {
    for (const game of ['licks', 'encore']) {
      const p = plan([{ id: 'lk', target: { kind: 'game', game }, minutes: 3 }]);
      expect(matchTake(p, fact({ module: 'licks', item: 'lick:bebop-1:5' }))).toEqual({ kind: 'block', blockKey: 'lk' });
      expect(matchTake(p, fact({ module: 'drills-key', item: 'scales:scale:1:RL:o2' })).kind).toBe('off');
      expect(matchTake(p, fact({ module: 'game', game })).kind).toBe('off');
    }
  });
  it('a real game still fills only its own game block', () => {
    const p = plan([{ id: 'g', target: { kind: 'game', game: 'rush' }, minutes: 3 }]);
    expect(matchTake(p, fact({ module: 'game', game: 'rush' }))).toEqual({ kind: 'block', blockKey: 'g' });
    expect(matchTake(p, fact({ module: 'piece', piece: 'sp-1' })).kind).toBe('off');
  });
});

describe('strengthen and mistakes: their frozen content (§2.5)', () => {
  it('drill items (an instrument course\'s strengthen block)', () => {
    const p = plan([{ id: 'st', target: { kind: 'strengthen' }, minutes: 5, items: ['scales:scale:4:RL:o2'] }]);
    expect(matchTake(p, fact({ item: 'scales:scale:4:RL:o2' }))).toEqual({ kind: 'block', blockKey: 'st' });
    expect(matchTake(p, fact({ item: 'scales:scale:6:RL:o2' })).kind).toBe('off');
  });
  it('the review session fills the mistakes block; a skill fills a block frozen on that skill', () => {
    const m = plan([{ id: 'mi', target: { kind: 'mistakes' }, minutes: 6, items: ['review'] }], { course: 'ear' });
    expect(matchTake(m, fact({ course: 'ear', module: 'ear', item: 'review', skill: 'intervals', area: 'pitch' }))).toEqual({ kind: 'block', blockKey: 'mi' });
    expect(matchTake(m, fact({ course: 'ear', module: 'ear', skill: 'intervals', area: 'pitch' })).kind).toBe('off');
    const s = plan([{ id: 'st', target: { kind: 'strengthen' }, minutes: 5, items: [`${SKILL_ITEM}chords`] }], { course: 'ear' });
    expect(matchTake(s, fact({ course: 'ear', module: 'ear', skill: 'chords', area: 'pitch' }))).toEqual({ kind: 'block', blockKey: 'st' });
    expect(matchTake(s, fact({ course: 'ear', module: 'ear', skill: 'intervals', area: 'pitch' })).kind).toBe('off');
  });
  it('an Ear lesson id is never read as a drill key (no false "key" note)', () => {
    const p = plan([{ id: 'k', target: { kind: 'key', root: 3, group: 'major' }, minutes: 5 }, { id: 'st', target: { kind: 'strengthen' }, minutes: 5, items: ['topic:intervals:3'] }]);
    const m = matchTake(p, fact({ module: 'ear', item: 'topic:intervals:4', skill: 'intervals', area: 'pitch' }));
    expect(m).toEqual({ kind: 'off', reason: 'none', planTarget: { kind: 'none' } });
  });
  it('the day plan builder freezes strengthen and mistakes (App dayPlanOf → frozenItemsOf)', () => {
    const app = src('src/ui/App.tsx');
    expect(app).toMatch(/t\.kind === 'strengthen' \|\| t\.kind === 'mistakes'\) \{\s*const items = frozenItemsOf\(t\.kind\)/);
    expect(app).toMatch(/const frozenItemsOf = [^]*?strengthenDrills\(mview, mctx\)[^]*?strengthenStep\(mview, mctx\.facts\)[^]*?\['review'\]/);
  });
});

describe('the piece coach credits each take', () => {
  it('pieceTakeFact: the run clock, the sounding time and the passage\'s own expected length', () => {
    const f = store.pieceTakeFact({ course: 'keys', piece: 'sp-1', activeMs: 9000, durMs: 6000, expectedMs: 8000 });
    expect(f).toMatchObject({ course: 'keys', module: 'piece', piece: 'sp-1', activeMs: 9000, soundingMs: 6000, expectedMs: 8000 });
    expect(store.pieceTakeFact({ course: 'keys', piece: 'sp-1', activeMs: 0, durMs: 4000 }).expectedMs).toBeUndefined();
  });
  it('Pieces.tsx records every take and shows the one note on its EXIT; the booked minutes are not a second fact', () => {
    const pc = src('src/ui/Pieces.tsx');
    expect(pc).toMatch(/recordTake\(pieceTakeFact\(/);
    expect(pc).toMatch(/offPlan=\{summary\.stale \? null : <SessionOffNote module="piece"/);
    expect(src('src/ui/dayCreditStore.ts')).not.toMatch(/lessonId === 'log:piece'/);
  });
  it('a take on another piece than today\'s shows the note with "Go to" today\'s piece', async () => {
    store.setDayCreditHost({ buildPlan: () => plan([{ id: 'rep', target: { kind: 'improv', mode: 'repertoire', piece: 'sp-minuet' }, minutes: 10 }]), course: () => 'keys', goalSet: () => true, goTo: () => {} });
    const m = await store.recordTake(store.pieceTakeFact({ course: 'keys', piece: 'sp-elise', activeMs: 30000, durMs: 20000, expectedMs: 22000 }), NOW);
    expect(m).toEqual({ kind: 'off', reason: 'piece', planTarget: { kind: 'piece', piece: 'sp-minuet' } });
    const names: Record<string, string> = { 'sp-minuet': 'Minuet in G', 'sp-elise': 'Für Elise' };
    const html = renderToStaticMarkup(createElement(SessionOffNote, { module: 'piece', lang: 'en', show: true, pieceName: (id: string) => names[id] ?? id }));
    expect(html).toContain('data-cc-note="piece"');
    expect(html).toContain('<bdi dir="ltr">Für Elise</bdi>');
    expect(html).toContain("Today&#x27;s piece is ");
    expect(html).toMatch(/data-cc-go="1"><span>Go to <\/span><bdi dir="ltr">Minuet in G<\/bdi>/);
    store.endSitting('piece');
    expect(renderToStaticMarkup(createElement(SessionOffNote, { module: 'piece', lang: 'en', show: true }))).toBe('');
  });
});

describe('the ONE off-plan note at every module\'s session end', () => {
  it('drills, the piece coach, Licks and Encore, Ear and path lessons render the shared SessionOffNote (no per-module copy)', () => {
    expect(src('src/ui/Drills.tsx')).toMatch(/<SessionOffNote module="drills"/);
    expect(src('src/ui/Pieces.tsx')).toMatch(/<SessionOffNote module="piece"/);
    expect(src('src/ui/session/ListDebrief.tsx')).toMatch(/<SessionOffNote module="licks"/);
    expect(src('src/ui/session/LessonDebrief.tsx')).toMatch(/<SessionOffNote module="ear"/);
    // every sitting the note reads is one a take writes
    const all = src('src/ui/App.tsx') + src('src/ui/dayCreditStore.ts');
    for (const m of ['drills', 'licks', 'piece', 'ear']) expect(all, m).toMatch(new RegExp(`sittingOf\\(([^)]*'${m}'|'${m}')`));
    // no second note component
    expect(src('src/ui/CrossCredit.tsx').match(/export function \w*Note\b/g)).toEqual(['export function OffPlanNote', 'export function SessionOffNote']);
  });
  it('licks and Encore takes are their own sitting (their ListDebrief shows their note)', () => {
    expect(src('src/ui/App.tsx')).toMatch(/const lick = !inRun && \(dayHost\.current\.route === 'encore' \|\| \(dayHost\.current\.route === 'drills' && runRef\.current\?\.label === 'licks'\)\)/);
  });
  it('"Go to D♭ major": the action calls the app\'s go-to with the line, and the note is closed first', async () => {
    const seen: unknown[] = [];
    store.setDayCreditHost({ buildPlan: () => plan([{ id: 'keys-1', target: { kind: 'keys' }, minutes: 10, items: ['scales:scale:1:RL:o2'] }]), course: () => 'keys', goalSet: () => true, goTo: (l) => seen.push(l.planTarget) });
    const m = await store.recordTake(fact({ sitting: store.sittingOf('drills', 'keys'), item: 'scales:scale:0:RL:o2', activeMs: 90000, soundingMs: 60000 }), NOW);
    expect(m).toEqual({ kind: 'off', reason: 'key', planTarget: { kind: 'key', root: 1, group: 'major' } });
    const go = store.goToOf();
    expect(go).toBeDefined();
    go!(store.sessionOffLines('drills')[0]);
    expect(seen).toEqual([{ kind: 'key', root: 1, group: 'major' }]);
    const html = renderToStaticMarkup(createElement(SessionOffNote, { module: 'drills', lang: 'he', show: true }));
    expect(html).toMatch(/data-cc-go="1"><span>ל־<\/span><bdi dir="ltr">D♭<\/bdi><span> מז׳ור<\/span>/);
    store.endSitting('drills');
  });
  it('no go-to in the app: the note has no action (never a dead link)', () => {
    const html = renderToStaticMarkup(createElement(OffPlanNote, { lines: [{ reason: 'key', planTarget: { kind: 'key', root: 1, group: 'major' }, ms: 90000, f: { course: 'keys', module: 'drills-key', item: 'scales:scale:0:RL:o2' } }], lang: 'en', pieceName: (id: string) => id }));
    expect(html).not.toContain('data-cc-go');
  });
  it('the app\'s go-to opens the exercise in the plan\'s key, today\'s piece, or the studio', () => {
    const app = src('src/ui/App.tsx');
    expect(app).toMatch(/goTo: \(l\) => dayHost\.current\.goTo\(l\)/);
    expect(app).toMatch(/const goToPlan = [^]*?openLibraryInCoach\(tg\.piece\)[^]*?levelDrills\(\{ \.\.\.lv, keys: \[tg\.root\] \}[^]*?openDrillItem\(d\.itemId\)/);
  });
});

describe('§3 resume rule: the warm-up gap counts sounding takes in any module of the same course', () => {
  const H = 3600000;
  const row = (f: Partial<TakeFact>, at: number, e = 20000) => ({ ms: 30000, e, wall: 30000, takes: 1, match: { kind: 'off', reason: 'none', planTarget: { kind: 'none' } } as const, at: new Date(at).toISOString(), f: { course: 'keys', module: 'drills-key', ...f } as never });
  it('lastSoundingAt: the latest sounding take of the course; tap-answer lessons, games, bare workout blocks and other courses do not count', async () => {
    const { lastSoundingAt } = await import('../src/engine/dayCredit');
    const d = { log: {
      a: row({ module: 'drills-key', item: 'scales:scale:1:RL:o2' }, NOW - 3 * H),
      b: row({ module: 'piece', piece: 'sp-1' }, NOW - 1 * H),
      c: row({ module: 'ear', skill: 'intervals' }, NOW - 0.2 * H),
      d: row({ module: 'game', game: 'rush' }, NOW - 0.1 * H),
      e: row({ module: 'workout', block: 'g' }, NOW - 0.05 * H),
      f: row({ course: 'guitar', module: 'drills-key', item: 'x' }, NOW - 0.01 * H),
      g: row({ module: 'improv', mode: 'improv' }, NOW - 0.02 * H, 0),
    } };
    expect(lastSoundingAt([d], 'keys')).toBe(NOW - 1 * H);
    expect(lastSoundingAt([undefined, d], 'guitar')).toBe(NOW - 0.01 * H);
    expect(lastSoundingAt([{ log: {} }], 'keys')).toBeNull();
  });
  it('resumedState: a cold run stays warm after recent practice elsewhere; cold everywhere arms the warm-up', async () => {
    const { resumedState } = await import('../src/storage/coachRun');
    const v = { key: 'k', day: '2026-12-14', ver: 'x', takes: 4, savedAt: NOW - 3 * H, lastTakeAt: NOW - 3 * H, fam: { levels: [] }, state: { startedAt: NOW - 4 * H, steps: [] } } as never;
    expect(resumedState(v, NOW, { warmUp: true }).resumeWarm).toEqual({});
    expect(resumedState(v, NOW, { warmUp: true, lastSounding: NOW - 2.5 * H }).resumeWarm).toEqual({});
    expect(resumedState(v, NOW, { warmUp: true, lastSounding: NOW - 0.3 * H }).resumeWarm).toBeUndefined();
    expect(resumedState(v, NOW, { warmUp: false, lastSounding: null }).resumeWarm).toBeUndefined();
  });
  it('the store reads today and yesterday from the app\'s progress; the drills screen passes it to both resume calls', () => {
    store.setDayCreditHost({ buildPlan: () => null, course: () => 'keys', progress: () => ({ axisRows: { 'ax:all:dayc:2026-12-14': { kind: 'dayc', day: { log: { a: row({ module: 'licks', item: 'lick:a:0' }, NOW - 0.5 * H) } } } } }) as never });
    expect(store.lastSoundingOf('keys', NOW)).toBe(NOW - 0.5 * H);
    store.setDayCreditHost(null);
    expect(store.lastSoundingOf('keys', NOW)).toBeNull();
    expect(src('src/ui/Drills.tsx').match(/resumedState\(saved0, Date\.now\(\), \{ warmUp: !!autoEnd, lastSounding: lastSoundingOf\(/g)?.length).toBe(2);
    expect(src('src/ui/App.tsx')).toMatch(/progress: \(\) => progressRef\.current/);
  });
});

describe('voice, games, the studio and reading: the one credit and the one note', () => {
  it('voice: the level sung names its area and ref, so it fills that voice block; the warm-up fills the Range warm-up', async () => {
    const { voiceAxisOf } = await import('../src/engine/voiceTier');
    const ref = 1303;
    const axis = voiceAxisOf(ref);
    expect(axis).toBeTruthy();
    const host = { course: () => 'voice' as const };
    const f = store.factOfTakeEnd({ kind: 'vocal', r: { lessonId: `vocal-f-${ref}`, course: 'voice', durationMs: 60000 } as never, takes: 3, level: ref }, host, NOW)!;
    expect(f.vocal).toEqual({ axis, ref });
    const p = plan([{ id: 'v1', target: { kind: 'vocal', axis, refs: [ref] }, minutes: 6 }, { id: 'v2', target: { kind: 'vocal', axis, refs: [ref + 1] }, minutes: 6 }], { course: 'voice' });
    expect(matchTake(p, f)).toEqual({ kind: 'block', blockKey: 'v1' });
    const w = store.factOfTakeEnd({ kind: 'vocal', r: { lessonId: 'vocal-warmup', course: 'voice', durationMs: 60000 } as never, takes: 2, level: 'warmup' }, host, NOW)!;
    expect(w.vocal).toEqual({ axis: 'range' });
    expect(matchTake(plan([{ id: 'wu', target: { kind: 'vocal', axis: 'range', warm: true }, minutes: 2 }], { course: 'voice' }), w)).toEqual({ kind: 'block', blockKey: 'wu' });
    // both voice sessions hand the level to the store writer, which hands it to the take end
    expect(src('src/ui/Vocal.tsx')).toMatch(/store\.recordVocal\(r, takes, \{[^}]*\blevel \}\)/);
    expect(src('src/ui/VoiceTimed.tsx')).toMatch(/store\.recordVocal\([^;]*\{ passedLevel: passed \? level : null, level \}\)/);
    expect(src('src/storage/progress.ts')).toMatch(/takeEnded\(\{ kind: 'vocal', r: r1, takes: takes\.length, \.\.\.\(opts\.level !== undefined/);
  });
  it('the studio: its takes carry no key (the studio picks it), so they fill the improvisation block; a named key still must be the plan\'s', () => {
    const imp = (over: Partial<DayPlan> = {}) => plan([{ id: 'im', target: { kind: 'improv', mode: 'improv' }, minutes: 5 }], over);
    const studio = fact({ module: 'improv', mode: 'improv', sitting: 'st' });
    expect(matchTake(imp(), studio)).toEqual({ kind: 'block', blockKey: 'im' });
    expect(matchTake(imp(), fact({ module: 'improv', mode: 'improv', key: { root: 1, group: 'major' } }))).toEqual({ kind: 'block', blockKey: 'im' });
    expect(matchTake(imp(), fact({ module: 'improv', mode: 'improv', key: { root: 0, group: 'major' } }))).toEqual({ kind: 'off', reason: 'key', planTarget: { kind: 'key', root: 1, group: 'major' } });
    // a minor key of the week improvises on its relative major's sheet (C minor: E♭ major)
    expect(matchTake(imp({ week: { root: 0, group: 'minor' } }), fact({ module: 'improv', mode: 'improv', key: { root: 3, group: 'major' } }))).toEqual({ kind: 'block', blockKey: 'im' });
    // a groove take is not an improvisation take
    expect(matchTake(imp(), fact({ module: 'improv', mode: 'grooves' })).kind).toBe('off');
  });
  it('reading: a reading family\'s first-contact take fills the sight block; a known take does not', () => {
    const p = plan([{ id: 'sr', target: { kind: 'family', family: 'k-read', sight: true }, minutes: 5 }]);
    expect(matchTake(p, fact({ module: 'reading', family: 'k-read', item: 'k-read:x:0', sight: true }))).toEqual({ kind: 'block', blockKey: 'sr' });
    expect(matchTake(p, fact({ module: 'drills-key', family: 'k-read', item: 'k-read:x:0' })).kind).toBe('off');
    expect(src('src/ui/App.tsx')).toMatch(/const sight = !inRun && !lick && takeChannelOf\(progressRef\.current\.drillItems\?\.\[st\.itemId\]\?\.channels, st\.channels\) === 'page-sight'/);
    expect(src('src/ui/App.tsx')).toMatch(/sight \? 'reading' : 'drills-key'/);
  });
  it('games: a game outside its own game block is free play: no line, nothing shown at its end; never a Path tick', async () => {
    store.setDayCreditHost({ buildPlan: () => plan([{ id: 'p', target: { kind: 'path' }, minutes: 5 }, { id: 'k', target: { kind: 'keys' }, minutes: 5, items: ['scales:scale:1:RL:o2'] }]), course: () => 'keys', goalSet: () => true, goTo: () => {} });
    const f = store.factOfTakeEnd({ kind: 'game', game: 'rush', detail: { ms: 60000 }, tool: false }, { course: () => 'keys' }, NOW)!;
    const m = await store.recordTake(f, NOW);
    expect(m).toEqual({ kind: 'off', reason: 'game-only', planTarget: { kind: 'none' } });
    expect(store.sessionOffLines('game')).toEqual([]);
    expect(renderToStaticMarkup(createElement(SessionOffNote, { module: 'game', lang: 'en', show: true }))).toBe('');
    store.endSitting('game');
    store.setDayCreditHost(null);
  });
  it('the voice sessions and the shared game result end with the one SessionOffNote; leaving closes the sitting', () => {
    for (const f of ['src/ui/Vocal.tsx', 'src/ui/VoiceTimed.tsx']) {
      expect(src(f), f).toMatch(/<SessionOffNote module="voice"/);
      expect(src(f), f).toMatch(/const done = \(\) => \(endSitting\('voice'\), onExit\(\)\);/);
      expect(src(f), f).toMatch(/onDone=\{done\}/);
    }
    const g = src('src/ui/session/GameDebrief.tsx');
    expect(g).toMatch(/<SessionOffNote module="game"/);
    expect(g.match(/endSitting\('game'\)/g)?.length).toBe(2);
    // every sitting these notes read is one a take writes
    expect(src('src/ui/dayCreditStore.ts')).toMatch(/sittingOf\('voice', course\)/);
    expect(src('src/ui/dayCreditStore.ts')).toMatch(/sittingOf\('game', e\.game\)/);
  });
});

describe('§3 the day summary on the workout screen', () => {
  it('the editor shows the full summary above the plan, with no Continue (Today\'s card keeps it); "+n more" leads there', () => {
    const app = src('src/ui/App.tsx');
    expect(app).toMatch(/full: summaryOf\(dp\.plan, dp\.progress, he \? 'he' : 'en', \{ \.\.\.o, full: true \}\)/);
    expect(app).toMatch(/dayDone=\{creditSums \? <CrossCreditSummary sum=\{creditSums\.full\} lang=\{s\.uiLang\} title=\{null\} \/> : null\}/);
    expect(app).toMatch(/onMore=\{\(\) => go\('workout'\)\}/);
    expect(src('src/ui/Workout.tsx')).toMatch(/onTemplate=\{onTemplate\} lang=\{lang\} \/>\s*\{dayDone\}\s*<h2 className="st-sec-h">\{sx\.duration\}/);
  });
  it('the screen variant: no title, no button; the head line, the rows, Left, the legend', async () => {
    const { CrossCreditSummary } = await import('../src/ui/CrossCredit');
    const sum = { head: 'Already done today: 20 of 30 min', allDone: false, allFrom: null, rows: [{ id: 'a', mark: 'done' as const, name: 'Scales', from: 'from Drills', min: '10 min', done: true }], more: 0, bar: [{ mark: 'done' as const, share: 10 }, { mark: 'todo' as const, share: 20 }], left: { items: ['20 min improvisation'], more: 0 }, off: null, extra: null, continueMin: 20 };
    const html = renderToStaticMarkup(createElement(CrossCreditSummary, { sum, lang: 'en', title: null }));
    expect(html).toContain('data-cc-screen="workout"');
    expect(html).not.toContain('<h3');
    expect(html).not.toContain('data-cc-continue');
    expect(html).toContain('data-cc-legend="1"');
    expect(html).toContain('aria-label="Already done today: 20 of 30 min"');
  });
});
