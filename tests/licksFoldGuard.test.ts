// Owner 2026-12-19: licks are NOT a module — they are Drills › Improvisation › Vocabulary content. This guard keeps the old
// layer out (no Licks route, no LickTrainer, no lick tempo ladder of its own, no lick events / XP of its own) and pins that
// the move lost no learner progress: every lick item id is the same, and the lick drill starts and ends where it did.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LICK_KEYS, LICKS, lickById, lickDrill, lickItemId, lickStart, lickTarget, lineLicks, type Lick } from '../src/engine/licks';
import { vocabDrill } from '../src/engine/drills/lickRungs';
import { itemTargetBpm } from '../src/engine/drills/plan';
import { vocabRunEnd } from '../src/ui/VocabLicks';
import { bookAfterTake, type LickBook } from '../src/engine/licks';
import { legacyLicksHash } from '../src/ui/licksHub';
import { TAKE_ROUTES } from '../src/engine/activeRun';

const SRC = join(__dirname, '..', 'src');
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : /\.(ts|tsx)$/.test(f) ? [join(d, f)] : []));
const ALL = files(SRC).map((f) => ({ rel: relative(SRC, f).replace(/\\/g, '/'), text: readFileSync(f, 'utf8') }));
const src = (rel: string) => readFileSync(join(SRC, rel), 'utf8');

describe('no second lick layer (owner 2026-12-19)', () => {
  it('LickTrainer and the Licks header are gone, and nothing imports them', () => {
    expect(existsSync(join(SRC, 'ui', 'LickTrainer.tsx'))).toBe(false);
    expect(existsSync(join(SRC, 'ui', 'LicksHead.tsx'))).toBe(false);
    const bad = ALL.filter((f) => /from '[./]+(?:ui\/)?(LickTrainer|LicksHead)'|import\('[./]+(?:ui\/)?LickTrainer'\)|LickTrainerScreen|<LickRun\b/.test(f.text)).map((f) => f.rel);
    expect(bad).toEqual([]);
  });
  it('there is no Licks route: not in the App routes, not a take screen, not a Practice route; old addresses redirect', () => {
    const app = src('ui/App.tsx');
    const union = app.slice(app.indexOf('type Route ='), app.indexOf(';', app.indexOf('type Route =')));
    expect(union).not.toMatch(/'licks'/);
    expect(app).not.toMatch(/route === 'licks'|go\('licks'\)|onRouteApp\('licks'\)|setRoute\('licks'\)/);
    expect(TAKE_ROUTES as readonly string[]).not.toContain('licks');
    expect(src('ui/navRegistry.ts')).not.toMatch(/PRACTICE_ROUTES = \[[^\]]*'licks'/);
    expect(src('ui/practiceRoutes.ts')).not.toMatch(/'licks\//);
    for (const h of ['#/licks', '#/licks/library', '#/licks/mine', '#/licks/challenges', '#/licks/transcribe']) expect(legacyLicksHash(h), h).not.toBeNull();
    // no screen links to the old address
    const links = ALL.filter((f) => f.rel !== 'ui/licksHub.ts' && /(location\.hash = |href=)['"`]#?\/licks\b/.test(f.text)).map((f) => f.rel);
    expect(links).toEqual([]);
  });
  it('no lick tempo ladder, lick events or lick XP of its own: the shared tempo engine, drillEvents and drillXp', () => {
    const bad = ALL.filter((f) => /\b(lickTempos|lickEvents|lickXp|byEarXp|byEarCredit|BY_EAR_REVEAL)\b/.test(f.text)).map((f) => f.rel);
    // the by-ear credit rules live once, in the shared event producer (drills/events.ts), for every drill taken by ear
    expect(src('engine/drills/events.ts')).toMatch(/EAR_REVEAL_CREDIT = 0\.6/);
    expect(bad).toEqual([]);
    // the lick's start and target are tempo-engine numbers (engine/tempo/start.ts), not a ladder in licks.ts
    expect(src('engine/licks.ts')).toMatch(/from '\.\/tempo\/start'/);
  });
  it('a Vocabulary lick run is a Drills run: the shared take, the shared ear mode, the one session frame', () => {
    const d = src('ui/Drills.tsx');
    expect(d).toMatch(/view\.k === 'vocab'/);
    expect(d).toMatch(/<VocabLicks\b/);
    // by ear = the same drills declared by ear (channel.ts byEarDrill): the shared ear mode, rated as dictation (events.ts)
    expect(d).toContain('r.ear ? r.queue.map(byEarDrill) : r.queue');
    expect(src('ui/VocabLicks.tsx')).not.toMatch(/<DrillTake\b|<RubatoTake\b|applyDrillTake\(|applyListTake\(/);
  });
});

describe('nothing the learner had is lost', () => {
  const sample: Lick[] = [...LICKS.filter((l) => !l.src).slice(0, 40), ...lineLicks().slice(0, 6)];
  it('every lick keeps its item ids on every instrument (the stored progress is keyed by them)', () => {
    for (const l of sample)
      for (const k of LICK_KEYS) {
        expect(vocabDrill(l, k, 'piano').itemId, `${l.id} piano ${k}`).toBe(lickItemId(l, 'piano', k));
        for (const inst of ['guitar', 'bass', 'voice'] as const) expect(vocabDrill(l, k, inst).itemId, `${l.id} ${inst} ${k}`).toBe(lickItemId(l, inst, k));
      }
  });
  it('the lick drill starts where the old ladder started and its target is the old top rung', () => {
    // the deleted lickTempos (four rungs), verbatim: its first and last rung are the lick's start and target now
    const old = (l: Lick): number[] => {
      if (l.tempos?.length === 4) return l.tempos;
      const fast = l.notes.some((n) => n[2] < 0.5 - 1e-6);
      const start = Math.max(56, (fast ? 72 : 84) + (l.level - 1) * 4 - (l.notes.every((n) => n[2] >= 1) ? -12 : 0));
      const target = Math.round(start * (l.level >= 4 ? 1.75 : 1.6));
      return [0, 1, 2, 3].map((i) => Math.round(start + ((target - start) * i) / 3));
    };
    for (const l of LICKS.filter((x) => !x.src)) {
      expect(lickStart(l), l.id).toBe(old(l)[0]);
      expect(lickTarget(l), l.id).toBe(old(l)[3]);
      const g = vocabDrill(l, 0, 'guitar');
      expect(g.startBpm, l.id).toBe(lickDrill(l, 0, 'guitar').startBpm);
      expect(itemTargetBpm(g), l.id).toBeGreaterThanOrEqual(lickTarget(l));
    }
  });
  it('the lick book (review, my licks, own licks) carries through a Vocabulary run unchanged but for the run', () => {
    const own = { ...LICKS[0], id: 'own-1', own: true } as Lick;
    const book: LickBook = { review: { [LICKS[1].id]: { due: '2026-01-01', step: 1 } } as never, mine: ['own-1', LICKS[2].id], own: [own] };
    const after = vocabRunEnd(book, { ids: [LICKS[3].id] }, {}, () => false, bookAfterTake);
    expect(after.mine).toEqual(book.mine);
    expect(after.own).toEqual(book.own);
    expect(after.review?.[LICKS[1].id]).toEqual(book.review?.[LICKS[1].id]);
    expect(lickById('own-1', after.own)).toBeDefined();
  });
});
