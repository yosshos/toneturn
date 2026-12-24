// Owner 2026-12-23: he learned the one étude Level 2 asks, Repertoire › Études reached Level 2, and nothing was shown. A sub-area's rise
// is a moment too (SPEC-PROGRESS-MODEL §2.8a): once ever, through the ONE session-end write, silent for every level that was there
// before the update — but for the rises whose evidence is from 2026-12-23 on, so his étude gets its card.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { libraryFor, libraryPieceId } from '../src/content/classicalLibrary';
import { labelOf } from '../src/content/library/pieceLabels';
import { etudeExercises, libraryExercises } from '../src/engine/repertoireArea';
import { isEtudeLib } from '../src/engine/etudes';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import type { Piece } from '../src/engine/piece/score';
import type { StoredPiece } from '../src/storage/pieceStore';
import { axisSessionWrite, type AxisWriteResult } from '../src/engine/axisWrite';
import { areaLeft } from '../src/engine/subRise';
import { axisReaders, cleanAxisRow, mergeAxisRows, subLogRowId, type AxisRow } from '../src/storage/axisRows';
import { LEVEL_UP_XP, mergeSubUps, type LevelUp } from '../src/engine/progressModel';
import { AreaLeftLine, dueLevelUps, LevelUpLines, LevelUpMoment, momentOrder } from '../src/ui/LevelUp';
import { registerProgressStores } from '../src/ui/courseProgress';

const P = {
  title: 'T',
  tempo: 100,
  bars: Array.from({ length: 25 }, (_, i) => ({ number: String(i + 1), start: i * 8, beats: 8 })),
  notes: Array.from({ length: 200 }, (_, i) => ({ midi: 40 + (i % 30), start: i, dur: 1, hand: 'R', bar: Math.floor(i / 8) })),
} as unknown as Piece;
const run = (at: string): RepLog => ({ at, chunk: 'all', tempo: 100, acc: 1, clean: true, from: 0, to: 24, u: 1, cold: true });
const planOf = (log: RepLog[]) =>
  ({ target: 100, chunks: [{ id: 'all', kind: 'chunk', from: 0, to: 24, tempo: 60, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['all'], cursor: 'all', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loops: 0, sinceReview: 0, log, done: true }) as unknown as PlanState;
const learned = (lib: string, at: string): StoredPiece => ({ id: libraryPieceId(lib), libId: lib, instrument: 'piano', piece: P, plan: planOf([run(at)]), addedAt: '2026-12-01T09:00:00.000Z', minutes: {} }) as unknown as StoredPiece;
const libOf = (exId: string) => libraryFor('piano').find((i) => `rep:${libraryPieceId(i.id)}` === exId)!;
const etudeAt = (t: number) => etudeExercises().filter((x) => x.tier === t && labelOf(libOf(x.id)).verified).map((x) => libOf(x.id).id);
const pieceAt = (t: number) => libraryExercises('piano', 'classical').filter((x) => x.tier === t).map((x) => libOf(x.id)).filter((x) => x && !isEtudeLib(x.id) && labelOf(x).verified).map((x) => x.id);

type Rows = Record<string, AxisRow> | undefined;
const write = (rows: Rows, pieces: StoredPiece[], at: string, o: { silent?: boolean } = {}): AxisWriteResult & { all: Record<string, AxisRow> } => {
  const r = axisSessionWrite({ course: 'keys', rows, pieces, deviceId: 'dev', now: new Date(at), day: at.slice(0, 10), track: 'classical', ...o });
  return { ...r, all: mergeAxisRows(rows, r.rows)! };
};
const subs = (rows: Rows) => axisReaders(rows).subUps!('keys');
const E2 = etudeAt(2)[0];
const OLD = '2026-12-18T10:00:00.000Z';
const TODAY = '2026-12-23T10:00:00.000Z';

describe('the record: written once by the one session-end write', () => {
  it('his étude: learned on 2026-12-23, the first write after the update shows Études · Level 2 — and nothing else', () => {
    const pieces = [...pieceAt(1).slice(0, 3).map((x) => learned(x, OLD)), learned(E2, TODAY)];
    const w = write(undefined, pieces, '2026-12-24T09:00:00.000Z');
    const loud = w.subUps.filter((u) => !u.quiet);
    expect(loud.map((u) => `${u.area}/${u.sub}:${u.to}`)).toEqual(['repertoire/etudes:2']);
    expect(loud[0].id).toBe('keys:repertoire/etudes:2');
    // his pieces were learned before: their level is written, quiet
    expect(w.subUps.filter((u) => u.quiet).map((u) => u.sub)).toContain('pieces');
    // no XP (SPEC-XP X4 waits for the switch), and no area moment for it
    expect(w.xp.some((x) => x.key.includes('etudes'))).toBe(false);
    // once ever: the same evidence again, a later session, another device
    expect(write(w.all, pieces, '2026-12-24T19:00:00.000Z').subUps).toEqual([]);
    expect(write(w.all, pieces, '2027-01-24T19:00:00.000Z').subUps).toEqual([]);
  });
  it('an achievement from before stays silent at the first write (no flood), and at a sync of a whole history', () => {
    const pieces = [...pieceAt(1).slice(0, 3).map((x) => learned(x, OLD)), learned(E2, OLD)];
    const w = write(undefined, pieces, TODAY);
    expect(w.subUps.length).toBeGreaterThan(0);
    expect(w.subUps.every((u) => u.quiet)).toBe(true);
    // an empty device wrote its (empty) row first, then the account's history arrived
    const empty = write(undefined, [], TODAY);
    expect(empty.subUps).toEqual([]);
    expect(subs(empty.all)).toEqual([]);
    expect(write(empty.all, pieces, '2027-01-10T10:00:00.000Z').subUps.every((u) => u.quiet)).toBe(true);
    expect(write(empty.all, [learned(E2, TODAY)], TODAY, { silent: true }).subUps.every((u) => u.quiet)).toBe(true);
  });
  it('after the first write every rise is a moment, once per level; a jump is one record', () => {
    const first = write(undefined, [], '2027-01-02T10:00:00.000Z');
    const a = write(first.all, [learned(E2, '2027-01-03T10:00:00.000Z')], '2027-01-03T10:05:00.000Z');
    expect(a.subUps).toMatchObject([{ area: 'repertoire', sub: 'etudes', from: -1, to: 2 }]);
    expect(a.subUps[0].quiet).toBeUndefined();
  });
  it('no level, high-water, pass or area record changes with it', () => {
    const pieces = [...pieceAt(1).slice(0, 3).map((x) => learned(x, OLD)), learned(E2, TODAY)];
    const w = write(undefined, pieces, TODAY);
    const { [subLogRowId('keys')]: sub, ...rest } = w.rows;
    expect(sub?.kind).toBe('subs');
    expect(Object.keys(rest)).toEqual(['ax:keys:store']);
    expect(w.ups).toEqual([]);
    expect(w.ups.length * LEVEL_UP_XP).toBe(w.xp.reduce((n, x) => n + x.xp, 0));
  });
  it('a course without sub-area levels writes no row', () => {
    const r = axisSessionWrite({ course: 'guitar', rows: undefined, items: {}, deviceId: 'dev', now: new Date(TODAY), day: '2026-12-23' });
    expect(r.rows[subLogRowId('guitar')]).toBeUndefined();
    expect(r.subUps).toEqual([]);
  });
});

const up = (area: string, to: number, o: Partial<LevelUp> = {}): LevelUp => ({ id: `keys:${area}${o.sub ? `/${o.sub}` : ''}:${to}`, course: 'keys', area, from: to - 1, to, at: TODAY, day: '2026-12-23', ...o });

describe('shown once, on every device', () => {
  it('a sub-area moment waits for the next session’s end; shown on one device is shown on all; quiet never shows', () => {
    const late = up('repertoire', 2, { sub: 'etudes', at: '2026-12-23T08:00:00.000Z' });
    const since = Date.parse('2026-12-23T18:00:00.000Z');
    expect(dueLevelUps([late, up('technique', 2, { at: '2026-12-23T08:00:00.000Z' })], since)).toEqual([late]);
    expect(dueLevelUps([{ ...late, shown: true }, { ...late, id: 'q', quiet: true }], since)).toEqual([]);
    const m = mergeSubUps([late], [{ ...late, shown: true }]);
    expect(m).toEqual([{ ...late, shown: true }]);
    expect(mergeSubUps(m, [late])).toEqual(m);
    expect(mergeSubUps([late], m)).toEqual(m);
    expect(cleanAxisRow({ kind: 'subs', ups: [late, { id: 'x' }] })).toEqual({ kind: 'subs', ups: [late] });
  });
});

describe('the card', () => {
  const need = { target: 2, kind: 'exercise' as const, parts: [], have: 2, need: 3, present: [], picks: [] };
  const left = { level: 2, parts: [{ kind: 'piece' as const, sub: 'pieces' as const, need }] };
  const card = (records: LevelUp[], lang: 'en' | 'he') => {
    registerProgressStores({ areaLeft: { 'keys:repertoire': left }, pieces: [] });
    return renderToStaticMarkup(h(LevelUpMoment, { records, lang, onContinue: () => {} }));
  };
  const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/[‎⁦-⁩]/g, '');
  it('"Repertoire › Études · Level 2" and what the area still waits for, from the engine’s need', () => {
    const en = card([up('repertoire', 2, { sub: 'etudes' })], 'en');
    expect(text(en)).toContain('Repertoire › Études · Level 2');
    expect(text(en)).toContain('One more Level 2 piece, and Repertoire is Level 2.');
    expect(text(en)).not.toMatch(/You reached|ABRSM|Next: Level/);
    const he = card([up('repertoire', 2, { sub: 'etudes' })], 'he');
    expect(text(he)).toContain('Repertoire › Études · רמה 2');
    expect(text(he)).toContain('עוד יצירה ברמה 2, ו־Repertoire ברמה 2.');
    // each English name in an isolate of its own, none over the pair
    expect(he).toMatch(/<bdi[^>]*data-axis="keys:repertoire"[^>]*>Repertoire<\/bdi> › <bdi[^>]*>Études<\/bdi>/);
  });
  it('what earned it: the étude by name; only a run under the target tempo says more', () => {
    const p = (u: number) => [{ ...learned(E2, TODAY), plan: { ...planOf([]), rep: { learned: { u, tier: 2, runs: [], at: TODAY, acc: 0.98 } } } } as unknown as StoredPiece];
    const show = (u: number, lang: 'en' | 'he') => {
      registerProgressStores({ areaLeft: {}, pieces: p(u) });
      const t = text(renderToStaticMarkup(h(LevelUpMoment, { records: [up('repertoire', 2, { sub: 'etudes' })], lang, onContinue: () => {} })));
      registerProgressStores({ pieces: [] });
      return t;
    };
    expect(show(1, 'en')).toMatch(/Earned by [^.]*\.(?:Continue| ?$)/);
    expect(show(1, 'en')).not.toMatch(/counts at|target tempo/);
    expect(show(0.8, 'en')).toMatch(/counts at level 2/);
    expect(show(0.8, 'he')).toMatch(/נספר ברמה 2/);
  });
  it('one card: an area’s rise leads and names its sub-areas; the other sub-areas are lines', () => {
    const rs = [up('harmony', 3, { sub: 'connect' }), up('repertoire', 2, { sub: 'etudes' }), up('repertoire', 2)];
    expect(momentOrder(rs)[0]).toMatchObject({ area: 'repertoire' });
    expect(momentOrder(rs)[0].sub).toBeUndefined();
    const en = text(card(rs, 'en'));
    expect(en).toContain('You reached Level 2');
    expect(en).toContain('Also: Études · Level 2');
    expect(en).toContain('Also: Harmony & voicings › Connecting chords · Level 3');
    expect(en).not.toContain('One more Level 2 piece');
  });
  it('a Level 0 rise stays a line', () => {
    const r = [up('harmony', 0, { sub: 'connect' })];
    expect(card(r, 'en')).toBe('');
    expect(text(renderToStaticMarkup(h(LevelUpLines, { records: r, lang: 'en' })))).toBe('Harmony & voicings › Connecting chords · First steps');
  });
});

describe('what the area still waits for', () => {
  const row = (o: object) => ({ area: 'technique', level: 1, top: 8, bar: { next: 2, have: 1, need: 3 }, ...o }) as unknown as Parameters<typeof areaLeft>[0];
  const cells = (n: number, ready = 0) => [...Array(n).fill({ mark: 'left' }), ...Array(ready).fill({ mark: 'ready' })];
  const line = (l: ReturnType<typeof areaLeft>, lang: 'en' | 'he', area = 'technique') => renderToStaticMarkup(h(AreaLeftLine, { course: 'keys', area, left: l!, lang })).replace(/<[^>]+>/g, '');
  it('keys of a sub-area, the closest first; three or more: how many, then each by its name', () => {
    const l = areaLeft(row({ levelBar: { next: 2, segs: [{ sub: 'scales', kind: 'keys', cells: cells(0, 4) }, { sub: 'arpeggios', kind: 'keys', cells: cells(3) }, { sub: 'fingers', kind: 'keys', cells: cells(1, 3) }, { sub: 'hands', kind: 'keys', cells: cells(4) }] } }));
    expect(line(l, 'en')).toBe('3 more sub-areas to Technique Level 2FingersArpeggiosHands apart');
    expect(line(l, 'he')).toBe('עוד 3 תתי־תחומים ל־Technique ברמה 2FingersArpeggiosHands apart');
  });
  it('two left: one sentence with both', () => {
    const l = areaLeft(row({ levelBar: { next: 2, segs: [{ sub: 'arpeggios', kind: 'keys', cells: cells(3) }, { sub: 'fingers', kind: 'keys', cells: cells(1, 3) }] } }));
    expect(line(l, 'en')).toBe('One more key in Fingers and 3 more keys in Arpeggios, and Technique is Level 2.');
  });
  it('the check, and more exercises of the level', () => {
    expect(line(areaLeft(row({ round: { tier: 2 } })), 'en')).toBe('A 3-minute check, and Technique is Level 2.');
    expect(line(areaLeft(row({ levelBar: { next: 2, segs: [{ kind: 'check', why: 'more', cells: cells(1) }] } })), 'he')).toBe('עוד 2 תרגילים, ו־Technique ברמה 2.');
    expect(areaLeft(row({ level: 8 }))).toBeNull();
  });
  it('one piece left that must be of a kind: the level and the kind', () => {
    const one = (kind: 'key' | 'period' | 'character') => ({ level: 2, parts: [{ kind: 'piece' as const, sub: 'pieces' as const, need: { target: 2, kind, parts: [], have: 2, need: 3, present: ['A' as const], picks: [] } }] });
    expect(line(one('key'), 'en', 'repertoire')).toBe('One more Level 2 piece, in another key, and Repertoire is Level 2.');
    expect(line(one('key'), 'he', 'repertoire')).toBe('עוד יצירה ברמה 2, בסולם אחר, ו־Repertoire ברמה 2.');
    expect(line(one('character'), 'en', 'repertoire')).toBe('One more Level 2 piece, lyrical or in another style, and Repertoire is Level 2.');
  });
  it('it is the engine’s: his Repertoire with the étude learned waits for pieces, never for an étude', () => {
    const w = write(undefined, [...pieceAt(1).slice(0, 3).map((x) => learned(x, OLD)), learned(E2, TODAY)], TODAY);
    expect(w.left.repertoire.level).toBe(2);
    expect(w.left.repertoire.parts.every((p) => p.kind === 'piece' && p.sub === 'pieces')).toBe(true);
    expect(line(w.left.repertoire, 'en', 'repertoire')).toMatch(/Level 2 pieces?, and Repertoire is Level 2\.$/);
  });
});

describe('every session end that hosts the area moment hosts this one', () => {
  it('both hosts read the one list; the moment is marked with the record', () => {
    for (const f of ['src/ui/session/ExitLevelUp.tsx', 'src/ui/session/WorkoutDebrief.tsx']) expect(readFileSync(f, 'utf8'), f).toMatch(/setWritten\(sessionUpsOf\(progress, (?:course|c)\)\)/);
    expect(readFileSync('src/ui/axisWriters.ts', 'utf8')).toMatch(/\.\.\.r\.levelUps\(course\), \.\.\.\(r\.subUps\?\.\(course\) \?\? \[\]\)/);
    expect(readFileSync('src/ui/LevelUp.tsx', 'utf8')).toMatch(/void markSubUpsShown\(rs\)/);
  });
});
