// Owner 2026-12-20 (licks fold, round 2): the by-ear rules that lived in the lick trainer are the SHARED ear mode of the
// drill take now — every drill that can be taken by ear gets them: the notes hidden until the take, "Show the notes"
// (less credit), a by-ear take rated as dictation, and the transpose challenge (heard in one key, played in another).
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LICKS, lickDrill, lickById } from '../src/engine/licks';
import { vocabDrill } from '../src/engine/drills/lickRungs';
import { EAR_BLIND_BONUS, EAR_REVEAL_CREDIT, drillEvents, drillXp, earRated } from '../src/engine/drills/events';
import { byEarDrill } from '../src/engine/drills/channel';
import { aidCostLine } from '../src/engine/drills/takeAids';
import { modeHash, takeModeOf } from '../src/engine/drills/takeMode';
import { DEFAULT_DRILL_SETTINGS, type Drill, type TakeMetrics } from '../src/engine/drills/types';
import { DrillScore } from '../src/ui/Drills';
import { earPromptEvents } from '../src/ui/KeysDiagram';
import { ChartPrefsProvider } from '../src/ui/ChartPrefs';
import type { Settings } from '../src/storage/progress';
import { firstSpecDrill, families } from '../src/engine/drills/plan';

const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
const lick = LICKS.filter((l) => !l.src)[3];
const m = { verdict: 'clean', accuracy: 1, nps: 4, cvR: 0.02, cvL: null, bpm: 90 } as unknown as TakeMetrics;
const at = '2026-12-20T10:00:00Z';
const settings = {} as unknown as Settings;
const draw = (d: Drill, lang: 'en' | 'he', extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(h(ChartPrefsProvider, { settings, children: h(DrillScore, { drill: d, ds: DEFAULT_DRILL_SETTINGS as never, lang, beat: -1, mode: 'ear', ...extra }) }));

describe('a by-ear take is rated as dictation, and the notes unseen count more', () => {
  const d = vocabDrill(lick, 0, 'piano');
  it('rated as dictation in the place of the improvising-vocabulary share; the instrument stays', () => {
    const plain = drillEvents(d, m, at, 's', 0)[0];
    const ear = drillEvents(d, m, at, 's', 0, { revealed: false })[0];
    expect(plain.tags?.map((x) => x.sub)).toContain('improv/vocab');
    expect(ear.tags?.map((x) => x.sub)).toEqual(['instrument/piano-tech', 'dictation/transcribe']);
    expect(ear.tags?.[1].w).toBe(plain.tags?.find((x) => x.sub === 'improv/vocab')?.w);
    expect(ear.difficulty).toBe(plain.difficulty + EAR_BLIND_BONUS);
    expect(ear.correct).toBe(true);
  });
  it('revealing the notes first: scored x EAR_REVEAL_CREDIT and never correct', () => {
    const plain = drillEvents(d, m, at, 's', 0)[0];
    const seen = drillEvents(d, m, at, 's', 0, { revealed: true })[0];
    expect(seen.score).toBeCloseTo((plain.score ?? 0) * EAR_REVEAL_CREDIT, 3);
    expect(seen.correct).toBe(false);
    expect(seen.difficulty).toBe(plain.difficulty);
  });
  it('XP: a clean take with the notes unseen earns 2 more; revealed, the plain take', () => {
    expect(drillXp(m, { revealed: false })).toBe(drillXp(m) + 2);
    expect(drillXp(m, { revealed: true })).toBe(drillXp(m));
    expect(drillXp({ ...m, verdict: 'not' } as TakeMetrics, { revealed: false })).toBe(drillXp({ ...m, verdict: 'not' } as TakeMetrics));
  });
  it('every instrument\'s lick can be taken by ear; a heard call (the ear families) is not re-rated', () => {
    for (const inst of ['piano', 'guitar', 'bass', 'voice'] as const) expect(earRated(vocabDrill(lick, 0, inst)), inst).toBe(true);
    const call = families('piano').flatMap((f) => f.levels).map((l) => firstSpecDrill(l, 0, 'fifths-up')).find((x) => x?.listen || x?.phrase);
    expect(call && earRated(call)).toBe(false);
  });
});

describe('the ear mode of a lick: hidden notes, a way to show them, on every instrument', () => {
  it('the shared mode picker gives a by-ear lick the ear mode on every instrument, and the same lick is staff otherwise', () => {
    for (const inst of ['piano', 'guitar', 'bass', 'voice'] as const) {
      const d = vocabDrill(lick, 0, inst);
      const e = byEarDrill(d);
      expect(e.itemId, 'the same item, the same progress').toBe(d.itemId);
      expect(takeModeOf(e, { items: {}, bpm: 80, hash: modeHash(d.itemId) }), inst).toBe('ear');
      expect(takeModeOf(d, { items: {}, bpm: 80, hash: modeHash(d.itemId) }), inst).toBe('staff');
    }
  });
  it('even a long lick (past the length a picked ear take allows) is taken by ear when the learner asks', () => {
    const long = LICKS.filter((l) => !l.src && l.notes.length > 16)[0];
    expect(long, 'a long lick exists').toBeTruthy();
    expect(takeModeOf(byEarDrill(vocabDrill(long, 0, 'piano')), { items: {}, bpm: 80, hash: 1 })).toBe('ear');
  });
  it('the card hides the notes and offers the one Show notes button with its ear-cost line (owner 2026-12-22, takeAids.ts), in English and Hebrew; none without onReveal', () => {
    for (const inst of ['piano', 'guitar'] as const) {
      const d = byEarDrill(vocabDrill(lick, 0, inst));
      for (const lang of ['en', 'he'] as const) {
        const html = draw(d, lang, { onReveal: () => undefined });
        expect(html, `${inst} ${lang}`).toContain('data-mode-ear');
        expect(html).toContain('data-show-notes');
        expect(html).toContain(aidCostLine('ear', 'show', lang)!);
        expect(html).not.toMatch(/<svg[^>]*data-staff|class="staff/);
        expect(draw(d, lang)).not.toContain('data-show-notes');
      }
    }
  });
});

describe('transpose by ear: heard in one key, played in another', () => {
  const l = lickById(lick.id)!;
  const play = lickDrill(l, 5, 'piano');
  const hear = lickDrill(l, 2, 'piano');
  const d: Drill = { ...play, heardIn: { notes: hear.notes, from: 2, to: 5 } };
  it('the ear prompt plays the lick in the heard key, not the key to play', () => {
    const heard = earPromptEvents(d, 80).events.map((e) => e.midi);
    expect(heard).toEqual(earPromptEvents(hear, 80).events.map((e) => e.midi));
    expect(heard).not.toEqual(earPromptEvents(play, 80).events.map((e) => e.midi));
  });
  it('the card names both keys, each in its own isolate, in English and Hebrew; there is no first-note hint', () => {
    const en = draw(d, 'en');
    const he = draw(d, 'he');
    expect(en).toMatch(/Heard in <bdi dir="ltr">D<\/bdi> · play it in <bdi dir="ltr">F<\/bdi>/);
    expect(he).toMatch(/נשמע ב־<bdi dir="ltr">D<\/bdi> · נגנו ב־<bdi dir="ltr">F<\/bdi>/);
    expect(en).not.toContain('data-first-note');
  });
  it('the Vocabulary ear challenge hands the shared run the drill with heardIn', () => {
    expect(src('src/ui/VocabLicks.tsx')).toMatch(/heardIn: \{ notes: r\.hear\.notes, from: r\.from, to: r\.to/);
  });
});

describe('one path: the run rates and shows by-ear takes itself', () => {
  it('DrillRun passes the ear take to the one event producer and the one XP rule, and the reveal to the score', () => {
    const t = src('src/ui/Drills.tsx');
    expect(t).toMatch(/drillEvents\(drill, m, new Date\(\)\.toISOString\(\), session\.current, n, earNow\), drillXp\(m, earNow\)/);
    // the four ear / staff reveals, plus the name card's Show notes (every no-notation view has one, owner 2026-12-21)
    expect((t.match(/onReveal=\{onReveal\}/g) ?? []).length).toBe(5);
  });
});
