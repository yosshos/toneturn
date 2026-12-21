// Owner rule "never a bare not-yet" (memory never-bare-not-yet): a failed promotion round ended with "Not this time · the
// check comes back" on Technique and every other non-fresh area. The ONE round end card now says, for every failed round
// (a full round, a round left after a miss, a take with no measure kept), what missed against its target, when the check
// comes back and what to practise meanwhile (src/engine/roundMiss.ts, built from the round record).
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import type { TakeMetrics, Verdict } from '../src/engine/drills/types';
import type { RoundRecord } from '../src/engine/promotion';
import { courseAreas } from '../src/engine/progressView';
import { roundMeasOf, roundMiss, roundMissText } from '../src/engine/roundMiss';
import { nextRound, type RoundCand, type RoundCtx, type RoundItem } from '../src/engine/roundPlan';
import { runLeave, runPlayed, runStart, runStep, startRun, type RoundRun } from '../src/engine/roundRun';
import { RoundBriefCard, RoundEndCard, RoundHostView } from '../src/ui/RoundBrief';
import { RetryItemsLine } from '../src/ui/SkillMap';
import { PIANO_ITEMS, roundStore } from './pmFixtures';

const T0 = Date.parse('2026-11-25T10:00:00Z');
type DrillItem = Extract<RoundItem, { kind: 'drill' }>;

const metrics = (v: Verdict, bpm: number, over: Partial<TakeMetrics> = {}): TakeMetrics =>
  ({ verdict: v, bpm, nps: (bpm * 4) / 60, accuracy: v === 'clean' ? 1 : 0.7, wrong: v === 'clean' ? 0 : 3, missing: 0, timingMean: 0, timingSD: 0.02, cvR: 0.05, cvL: 0.05, handsMean: 0, handsAbs: 0, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, hesitations: 0, glitches: [], perNote: Array.from({ length: 10 }, (_, i) => ({ i })), why: { en: '', he: '' }, ...over }) as unknown as TakeMetrics;

const ctx = (): RoundCtx => ({ course: 'keys', items: PIANO_ITEMS, sessions: [], now: T0, route: {}, deviceId: 'dev', claimed: new Set() });
const served = (): RoundCand => {
  const row = courseAreas('keys', { items: PIANO_ITEMS, axis: roundStore([]), now: T0 }).find((a) => a.area === 'technique')!;
  return nextRound([row], ctx(), { records: [], deferred: new Set(), minutes: 20 })!;
};

/** Play a round's counted takes through the runner with the verdicts (a warm-up first, as the host plays it); `measure` = keep the take's measure. */
function play(c: RoundCand, takes: Verdict[], o: { measure?: boolean; leave?: boolean } = {}): RoundRun {
  let run = runStart(startRun(c, { deviceId: 'dev', items: PIANO_ITEMS, now: T0 }), T0);
  let at = T0;
  let k = 0;
  for (let guard = 0; guard < 30 && k < takes.length; guard++) {
    const s = runStep(run);
    if (s.kind === 'end') break;
    at += 60_000;
    if (s.kind === 'warm') run = runPlayed(run, { at, verdict: 'clean' }).run;
    else if (s.kind === 'take') {
      const v = takes[k++];
      const bpm = s.bpm ?? 60;
      run = runPlayed(run, { at, verdict: v, ...(o.measure === false ? {} : { meas: roundMeasOf(metrics(v, bpm), bpm) }) }).run;
    }
  }
  return o.leave ? runLeave(run).run : run;
}

const PATHS: { name: string; takes: Verdict[]; measure?: boolean; leave?: boolean }[] = [
  { name: 'one miss, two clean', takes: ['clean', 'not', 'clean'] },
  { name: 'two almost, one clean', takes: ['almost', 'clean', 'almost'] },
  { name: 'all three missed', takes: ['not', 'not', 'not'] },
  { name: 'left after the first miss', takes: ['not'], leave: true },
  { name: 'left after a clean and an almost', takes: ['clean', 'almost'], leave: true },
  { name: 'no measure kept (an older record)', takes: ['clean', 'not', 'clean'], measure: false },
  { name: 'no measure kept, no clean take', takes: ['not', 'almost', 'not'], measure: false },
];

const textOf = (html: string): string => html.replace(/<[^>]+>/g, '');

describe('roundMeasOf: a take that is not clean keeps what it measured against its target', () => {
  it('a clean take keeps nothing; a miss keeps tempo, got and aim', () => {
    expect(roundMeasOf(metrics('clean', 96), 96)).toBeUndefined();
    const m = roundMeasOf(metrics('not', 96, { wrong: 3 }), 96)!;
    expect(m.target).toBe(96);
    expect(m.bpm).toBe(96);
    expect(m.got.en).toMatch(/\d/);
    expect(m.aim.en).toMatch(/\w/);
  });
  it('a timing miss names the spread against its limit', () => {
    const m = roundMeasOf(metrics('almost', 80, { wrong: 0, missing: 0, perNote: [], timingSD: 52, sdLim: 30, why: { en: 'Timing uneven', he: 'תזמון לא יציב' } } as never), 80)!;
    expect(m.got.en).toContain('52 ms');
    expect(m.aim.en).toContain('30 ms');
  });
  it('the runner keeps it on the record take; a clean take never carries one', () => {
    const run = play(served(), ['clean', 'not', 'clean']);
    const t = run.record!.takes;
    expect(t[0].meas).toBeUndefined();
    expect(t[1].meas).toBeDefined();
    expect(run.status).toBe('failed');
  });
});

describe('every failed-round path ends with a line: what was measured, its target, when it comes back, what to practise', () => {
  for (const p of PATHS)
    for (const lang of ['en', 'he'] as const)
      it(`${p.name} (${lang})`, () => {
        const c = served();
        const run = play(c, p.takes, p);
        expect(run.status, 'the path ends failed').toBe('failed');
        const x = roundMiss(run.record, c, 3);
        expect(x.got.en && x.aim.en && x.got.he && x.aim.he).toBeTruthy();
        const text = roundMissText(x, lang, 'Technique');
        const plain = text.replace(/[⁠⁦-⁩]/g, '');
        // measured and target: a number in the measure, "aim" / "יעד" naming the target
        expect(plain).toMatch(lang === 'en' ? /\d.*aim/ : /\d.*יעד/);
        // when it comes back, and what to practise meanwhile
        expect(plain).toMatch(lang === 'en' ? /comes back after 3 practice sessions/ : /חוזרת אחרי 3 סשני תרגול/);
        expect(plain).toMatch(lang === 'en' ? /Meanwhile practise \S/ : /בינתיים לתרגל: \S/);
        // the step that missed is named
        expect(plain).toMatch(lang === 'en' ? /Check \d of 3/ : /בדיקה \d מתוך 3/);
        // every isolate is closed and none is nested in another (a title that carries its own isolates is not wrapped twice)
        expect(text.match(/[\u2066-\u2068]/g)?.length ?? 0).toBe(text.match(/\u2069/g)?.length ?? 0);
        expect(text).not.toMatch(/[\u2066-\u2068][^\u2069]*[\u2066-\u2068]/);
        // no discouraging zeros, no bare "not this time"
        expect(plain).not.toMatch(/(^|[^\d.])0(?![\d.])/);
        expect(plain).not.toMatch(/Not this time|לא הפעם/);
      });

  it('the retry wait: one session, none known', () => {
    const c = served();
    const rec = play(c, ['clean', 'not', 'clean']).record;
    expect(roundMissText(roundMiss(rec, c, 1), 'en', 'Technique')).toContain('after 1 practice session.');
    expect(roundMissText(roundMiss(rec, c, null), 'en', 'Technique')).toContain('after more practice.');
  });

  it('names the missed exercise and its tempo', () => {
    const c = served();
    const run = play(c, ['clean', 'not', 'clean']);
    const second = c.items[1] as DrillItem;
    const x = roundMiss(run.record, c, 3);
    expect(x.step).toEqual({ n: 2, of: 3 });
    expect(x.target).toBe(second.bpm);
    expect(roundMissText(x, 'en', 'Technique')).toContain(`♩${second.bpm}`);
    expect(roundMissText(x, 'en', 'Technique')).toContain(second.drill.title.en);
  });
});

describe('sweep: no failed round end card renders without a measure and a target', () => {
  const kinds: [string, RoundCand][] = [
    ['cold-takes', served()],
    ['unseen-blocks', { ...served(), kind: 'unseen-blocks', area: 'improvisation', items: [1, 2, 3].map((n) => ({ kind: 'block', level: 2, key: n, tier: 2 }) as RoundItem), spares: [] }],
    ['voice', { ...served(), area: 'voice', items: [1, 2, 3].map((ref) => ({ kind: 'vocal', ref, tier: 2, timed: true }) as RoundItem), spares: [] }],
  ];
  for (const [name, c] of kinds)
    for (const lang of ['en', 'he'] as const)
      for (const rec of [null, { takes: [{ exerciseId: 'x', key: null, verdict: 'not' as Verdict }] }, { takes: [{ exerciseId: 'x', key: null, verdict: 'almost' as Verdict }, { exerciseId: 'y', key: null, verdict: 'clean' as Verdict }, { exerciseId: 'z', key: null, verdict: 'almost' as Verdict }] }] as (Pick<RoundRecord, 'takes'> | null)[]) {
        it(`${name} ${lang} (${rec ? rec.takes.length : 'no'} takes)`, () => {
          const html = renderToStaticMarkup(createElement(RoundEndCard, { cand: c, status: 'failed', lang, onContinue: () => {}, record: rec, retryIn: 2 }));
          expect(html).toContain('data-round-miss=');
          const t = textOf(html);
          expect(t).toMatch(/\d/);
          expect(t).toMatch(lang === 'en' ? /aim/ : /יעד/);
          expect(t).not.toMatch(/Not this time|לא הפעם/);
          // no list inside an isolate
          const bdis = [...html.matchAll(/<bdi[^>]*>([^<]*)<\/bdi>/g)].map((m) => m[1]);
          expect(bdis.filter((s) => s.includes(','))).toEqual([]);
        });
      }

  it('the host (the round screen) renders the line for a finished failed round with no end line from outside', () => {
    const c = served();
    const run = play(c, ['clean', 'not', 'clean']);
    const html = renderToStaticMarkup(createElement(RoundHostView, { host: { run, step: 0, note: null }, lang: 'en', drills: () => null, onStart: () => {}, onLater: () => {}, onTook: () => {}, onNext: () => {}, onDone: () => {}, retryIn: 3 }));
    expect(html).toContain('data-round-end="failed"');
    expect(html).toContain('data-round-miss="technique"');
    expect(html).toContain('after 3 practice sessions');
  });

  it('owner 2026-12-20: the failed round end names only what the retry tests; the clean ones stay passed (Latin runs isolated, no whole-name isolate)', () => {
    const c = served();
    const run = play(c, ['clean', 'not', 'clean']);
    const missed = run.record!.takes.find((x) => x.verdict === 'not')!;
    const name = c.items.find((x) => x.kind === 'drill' && x.exerciseId === missed.exerciseId)!;
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(createElement(RoundHostView, { host: { run, step: 0, note: null }, lang, drills: () => null, onStart: () => {}, onLater: () => {}, onTook: () => {}, onNext: () => {}, onDone: () => {}, retryIn: 2 }));
      expect(html).toContain('data-section-retry="1"');
      expect(textOf(html)).toContain(lang === 'en' ? 'The check tests only:' : 'הבדיקה בודקת רק:');
      expect(textOf(html)).toContain(lang === 'en' ? 'The rest stay passed once you have played them clean in practice.' : 'השאר נשארים עוברים אחרי שניגנתם אותם נקי בתרגול.');
      const bdis = [...html.matchAll(/data-retry-item="\d+">([^<]*)<\/span>/g)].map((m) => m[1].replace(/^ · /, '').replace(/[\u2068\u2069]/g, ''));
      expect(bdis.length).toBe(1);
      expect(name.kind === 'drill' && name.drill.title[lang].startsWith(bdis[0].replace(/&#x27;/g, "'").replace(/&amp;/g, '&'))).toBe(true);
    }
  });

  it('the Skill map names the failed items of the last round by step and key when the pool does not hold them', () => {
    const round = { tier: 3, kind: 'cold-takes', retryIn: 2, retry: { of: 'r', kind: 'cold-takes', retest: true, pending: [], kept: [], failed: ['scales-3', 'scales-4'], keys: { 'scales-3': 7, 'scales-4': null } } } as unknown as Parameters<typeof RetryItemsLine>[0]['round'];
    const en = textOf(renderToStaticMarkup(createElement(RetryItemsLine, { round, lang: 'en' })));
    expect(en).toBe('The check tests only: Hands together, 2 octaves (G) · Contrary motion. The rest stay passed once you have played them clean in practice.');
    const he = renderToStaticMarkup(createElement(RetryItemsLine, { round, lang: 'he' }));
    expect(he).toContain('data-section-retry="2"');
    expect(he).not.toContain('<bdi');
    expect(textOf(he)).toContain('תנועה נגדית');
  });

  it('no clean take: the retry is the whole round again, so no "tests only" line', () => {
    const run = play(served(), ['not', 'almost', 'not']);
    const html = renderToStaticMarkup(createElement(RoundHostView, { host: { run, step: 0, note: null }, lang: 'en', drills: () => null, onStart: () => {}, onLater: () => {}, onTook: () => {}, onNext: () => {}, onDone: () => {}, retryIn: 2 }));
    expect(html).toContain('data-round-end="failed"');
    expect(html).not.toContain('data-section-retry');
  });

  it('a stopped (abandoned) round is not a failure: it keeps its own line', () => {
    const html = renderToStaticMarkup(createElement(RoundEndCard, { cand: served(), status: 'abandoned', lang: 'en', onContinue: () => {} }));
    expect(html).not.toContain('data-round-miss');
    expect(html).toContain('Check stopped');
  });

  it('a passed round shows no miss line', () => {
    const html = renderToStaticMarkup(createElement(RoundEndCard, { cand: served(), status: 'passed', lang: 'en', onContinue: () => {} }));
    expect(html).not.toContain('data-round-miss');
  });

  it('nothing in the app renders the bare roundRetry on a round end card any more', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync('src/ui/RoundBrief.tsx', 'utf8');
    expect(src).not.toMatch(/k=\{?['"]roundRetry/);
    expect(src).not.toMatch(/'roundRetry'/);
  });
});

describe('the retry brief says when the next try would come (owner 2026-12-21, the growing wait; never a bare not-yet)', () => {
  it('a retry: what it tests, about {m} min, and "next try, if needed: after k practice sessions" in both languages', () => {
    const c = served();
    const retry: RoundCand = { ...c, items: c.items.slice(1), kept: [{ exerciseId: 'x', key: 0, verdict: 'clean', tier: c.t, at: T0 - 1 }], nextWait: 3 };
    const en = textOf(renderToStaticMarkup(createElement(RoundBriefCard, { cand: retry, line: 'roundBriefRetry', lang: 'en', onStart: () => {}, onLater: () => {} })));
    expect(en).toContain('Only what is not confirmed yet, each after a light warm-up · about 2 min');
    expect(en).toContain('Next try, if needed: after 3 practice sessions');
    const he = textOf(renderToStaticMarkup(createElement(RoundBriefCard, { cand: retry, line: 'roundBriefRetry', lang: 'he', onStart: () => {}, onLater: () => {} })));
    expect(he).toContain('רק מה שעוד לא אושר, כל אחד אחרי חימום קל · כ־2 דק׳');
    expect(he).toContain('ניסיון נוסף, אם יידרש: אחרי 3 סשני תרגול');
    // a first round has no such line
    expect(renderToStaticMarkup(createElement(RoundBriefCard, { cand: c, line: 'roundBriefCold', lang: 'en', onStart: () => {}, onLater: () => {} }))).not.toContain('data-round-next');
  });
});

describe('compact feedback (2026-12-21): the failed round end card says what missed, when it comes back, what to practise, one line each', () => {
  it('three lines on the end card, each once, in both languages', () => {
    const run = play(served(), ['clean', 'not', 'clean']);
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(createElement(RoundHostView, { host: { run, step: 0, note: null }, lang, drills: () => null, onStart: () => {}, onLater: () => {}, onTook: () => {}, onNext: () => {}, onDone: () => {}, retryIn: 2 }));
      expect([...html.matchAll(/data-miss-line="(\d)"/g)].map((m) => m[1])).toEqual(['0', '1', '2']);
      const t = textOf(html);
      const when = lang === 'en' ? 'The check comes back after 2 practice sessions' : 'סשני תרגול';
      expect(t.split(when).length - 1).toBe(1);
    }
  });
});
