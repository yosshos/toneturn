// Two owner rules, swept across every screen that can show them.
//  1. "Never a bare not-yet" (memory never-bare-not-yet): a failed check names what it measured against its target, when
//     it comes back and what to do next. The Ear round and every skill-map row waiting for a retry say so (Repertoire has
//     no round since owner 2026-12-18, so no retry card either); no screen carries the old "Not this time. Keep practising ..." line, and
//     the words "Not this time" / "לא הפעם" stay only on the per-question verdicts of the item games (allowlist below).
//  2. "No discouraging zeros" (memory no-discouraging-zeros): no screen shows "toward Level 0" / "לקראת רמה 0". Level 0 is
//     "First steps" wherever a phrase names a level by its number (engine/levelLabel.ts, the one level-label helper).
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { LEVEL_WORDS, lw, roundBackLabel, type LevelWordKey } from '../src/engine/levelLabel';
import { earRoundMiss, roundMissText } from '../src/engine/roundMiss';
import { courseView } from '../src/engine/progressView';
import { gapsText, type KeyGap } from '../src/engine/practice/keyGaps';
import { AreaProgressCard } from '../src/ui/AreaProgress';
import { RoundEndCard } from '../src/ui/RoundBrief';
import { MissText } from '../src/ui/MissText';
import { SkillMap } from '../src/ui/SkillMap';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { registerProgressStores } from '../src/ui/courseProgress';
import { STRINGS } from '../src/i18n/strings';
import { MT } from '../src/i18n/measureText';
import { notesSummary } from '../src/ui/TakeReview';
import { LearnedScreen } from '../src/ui/Learned';
import { LessonAside } from '../src/ui/Asides';
import { MINI_LESSONS } from '../src/content/miniStore';
import { gridItem, gridKey, gridLine, parseGrid, type GridCell } from '../src/engine/progGrid';
import type { Progress } from '../src/storage/progress';
import { PIANO_AXIS, PIANO_ITEMS, PLAYED_ITEMS } from './pmFixtures';

const plain = (s: string): string => s.replace(/[⁠⁦-⁩​-‏]/g, '');
const textOf = (html: string): string => plain(html.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' '));
const BARE = /Not this time|לא הפעם|Keep practising and the check comes back|ממשיכים (לתרגל|להתאמן),? והבדיקה תחזור/;
const ZERO_LEVEL = /(Level|רמה)\s*0(?![\d.])/;

// ---------------------------------------------------------------------------------------------------------------------
describe('no bare not-yet: the failed Ear round', () => {
  for (const lang of ['en', 'he'] as const)
    for (const [answered, score] of [[12, 7], [14, 9], [10, 3], [8, 0]] as const)
      it(`${lang}: ${score} of ${answered} right`, () => {
        const text = plain(roundMissText(earRoundMiss({ answered, score }, 3), lang, 'Melody'));
        expect(text).toMatch(lang === 'en' ? /aim about 3 in 4 right/ : /יעד: בערך 3 מתוך 4 נכונות/);
        expect(text).toMatch(lang === 'en' ? /comes back after 3 practice sessions/ : /חוזרת אחרי 3 סשני תרגול/);
        expect(text).toMatch(lang === 'en' ? /Meanwhile practice Melody/ : /בינתיים לתרגל: Melody/);
        if (score > 0) expect(text).toContain(lang === 'en' ? `${score} of ${answered} right` : `${score} מתוך ${answered} נכונות`);
        expect(text).not.toMatch(BARE);
        expect(text).not.toMatch(/(^|[^\d.])0(?![\d.])/);
      });
  it('one session, none known (the shared wait: sessions, not days)', () => {
    expect(roundMissText(earRoundMiss({ answered: 12, score: 7 }, 1), 'en', 'Melody')).toContain('after 1 practice session.');
    expect(roundMissText(earRoundMiss({ answered: 12, score: 7 }, null), 'en', 'Melody')).toContain('after more practice.');
  });
});

describe('no bare not-yet: the Ear round ends on the shared end card with its line', () => {
  for (const lang of ['en', 'he'] as const)
    it(`${lang}: a failed round shows the measure, the target, the wait and what to practice`, () => {
      const miss = earRoundMiss({ answered: 14, score: 9 }, 3);
      const cand = { kind: 'ear-sprt', course: 'ear', area: 'pitch', t: 3 } as never;
      const line = h('p', { className: 'round-miss', 'data-round-miss': 'pitch' }, h(MissText, { text: roundMissText(miss, lang, 'Ear'), lang }));
      const html = renderToStaticMarkup(h(RoundEndCard, { cand, status: 'failed', lang, onContinue: () => {}, line }));
      const t = textOf(html).replace(/\s+/g, ' ');
      expect(html).toContain('data-round-miss="pitch"');
      expect(html).toContain('data-round-end="failed"');
      expect(t).toMatch(lang === 'en' ? /Level 3 check.*9 of 14 right, aim about 3 in 4 right\. The check comes back after 3 practice sessions\. Meanwhile practice/ : /בדיקת רמה 3.*9 מתוך 14 נכונות, יעד: בערך 3 מתוך 4 נכונות\. הבדיקה חוזרת אחרי 3 סשני תרגול\. בינתיים לתרגל/);
      expect(t).not.toMatch(BARE);
    });
});

describe('no bare not-yet: skill-map rows waiting for a retry', () => {
  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: roundBackLabel says when the check comes back`, () => {
      expect(roundBackLabel(3, 3, lang)).toMatch(lang === 'en' ? /Level 3 check comes back after 3 practice sessions/ : /בדיקת רמה 3 חוזרת אחרי 3 סשני תרגול/);
      expect(roundBackLabel(3, 1, lang)).toMatch(lang === 'en' ? /after 1 practice session$/ : /אחרי סשן תרגול אחד$/);
      expect(roundBackLabel(3, null, lang)).toMatch(lang === 'en' ? /after more practice$/ : /אחרי עוד תרגול$/);
    });
  }
});

function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(f)) out.push(p);
  }
  return out;
}

describe('sweep: no source file builds a bare not-yet line', () => {
  /** The item games' per-question verdicts ("Not this time" on one wrong answer): not a failed check, no retry to name. */
  const VERDICTS = new Set(['src/game/memoryGame.ts', 'src/ui/CaseShell.tsx', 'src/ui/ReharmSpot.tsx', 'src/ui/SingInterval.tsx']);
  it('"Not this time" / "לא הפעם" and the "keep practising and the check comes back" lines appear only in the allowlisted per-question verdicts', () => {
    const bad: string[] = [];
    for (const f of walk('src')) {
      const rel = f.replace(/\\/g, '/');
      if (VERDICTS.has(rel)) continue;
      const lines = readFileSync(f, 'utf8').split(/\r?\n/);
      lines.forEach((ln, i) => {
        // a comment may quote the old line; code may not
        const code = ln.replace(/^\s*(\/\/|\*|\/\*).*$/, '');
        if (BARE.test(code)) bad.push(`${rel}:${i + 1}`);
      });
    }
    expect(bad).toEqual([]);
  });
  it('the level words catalogue holds no bare retry phrase', () => {
    for (const [k, v] of Object.entries(LEVEL_WORDS)) {
      expect(v.en, k).not.toMatch(BARE);
      expect(v.he, k).not.toMatch(BARE);
    }
    expect('roundRetry' in LEVEL_WORDS).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
describe('no discouraging zero: Level 0 is First steps wherever a phrase names a level by its number', () => {
  const FILL: Record<string, string | number> = { n: 0, k: 2, m: 3, a: 1, b: 2, u: 1, top: 5, next: 1, have: 1, need: 3, area: 'X', course: 'Y', key: 'C' };
  const keys = Object.keys(LEVEL_WORDS) as LevelWordKey[];
  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: no phrase with {n} = 0 reads "Level 0" / "רמה 0"`, () => {
      const bad: string[] = [];
      for (const k of keys) {
        const tpl = LEVEL_WORDS[k][lang];
        if (!tpl.includes('{n}')) continue;
        const out = lw(k, lang, FILL);
        if (ZERO_LEVEL.test(out)) bad.push(`${k}: ${out}`);
      }
      expect(bad).toEqual([]);
    });
    it(`${lang}: a level number above 0 is unchanged`, () => {
      expect(lw('toLevel', lang, { n: 3 })).toBe(lang === 'en' ? 'to Level 3' : 'לקראת רמה 3');
      expect(lw('levelCheck', lang, { n: 2 })).toBe(lang === 'en' ? 'Level 2 check' : 'בדיקה לרמה 2');
    });
  }
  it('names: toward First steps / לקראת צעדים ראשונים, with the Hebrew prefix letter kept', () => {
    expect(lw('toLevel', 'en', { n: 0 })).toBe('to First steps');
    expect(lw('toLevel', 'he', { n: 0 })).toBe('לקראת צעדים ראשונים');
    expect(lw('towardIn', 'en', { n: 0 })).toBe('Toward First steps in');
    expect(lw('levelCheck', 'he', { n: 0 })).toBe('בדיקה לצעדים ראשונים');
    expect(lw('fromLevel', 'he', { n: 0 })).toBe('מצעדים ראשונים');
    expect(lw('piecesFor1', 'he', { n: 0 })).toBe('עוד יצירה אחת לצעדים ראשונים');
    expect(lw('level', 'en', { n: 0 })).toBe('First steps');
  });
  it('a sub-area gap line of Level 0 names First steps', () => {
    const g = { sub: 'scales', level: 0, keys: [], hand: undefined } as unknown as KeyGap;
    for (const lang of ['en', 'he'] as const) expect(gapsText([g], lang)).not.toMatch(ZERO_LEVEL);
  });

  const ctx = (active: CourseCtx['active']): CourseCtx => ({ active, mine: [active], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: false, jazzFocus: false });
  const prog = (items: Progress['drillItems']) => ({ lessons: {}, history: [], drillItems: items }) as unknown as Progress;
  for (const lang of ['en', 'he'] as const) {
    const set = (): Record<string, string> => {
      registerProgressStores({ axis: PIANO_AXIS });
      const map = (course: CourseCtx['active'], items: Progress['drillItems']) => renderToStaticMarkup(h(CourseContext.Provider, { value: ctx(course) }, h(SkillMap, { t: STRINGS[lang], lang, progress: prog(items), onBack: () => {}, onPractice: () => {}, onPlacement: () => {} })));
      return {
        'skill map (piano, nothing played)': map('keys', {}),
        'skill map (piano, practised, nothing passed)': map('keys', PLAYED_ITEMS),
        'skill map (piano)': map('keys', PIANO_ITEMS),
        'skill map (ear)': map('ear', {}),
        'skill map (voice)': map('voice', {}),
        'areas (practised, nothing passed)': renderToStaticMarkup(h(AreaProgressCard, { view: courseView('keys', { items: PLAYED_ITEMS }), lang })),
        'areas (piano, nothing played)': renderToStaticMarkup(h(AreaProgressCard, { view: courseView('keys', { items: {} }), lang })),
      };
    };
    it(`${lang}: no skill-map or area screen shows a level 0 as a target`, () => {
      const bad: string[] = [];
      for (const [name, html] of Object.entries(set())) {
        const t = textOf(html);
        const m = t.match(new RegExp(`.{0,30}${ZERO_LEVEL.source}.{0,20}`));
        if (m) bad.push(`${name}: ${m[0]}`);
      }
      expect(bad).toEqual([]);
    });
  }
  it('the MissText renderer keeps a tempo in its own isolate', () => {
    expect(renderToStaticMarkup(h(MissText, { text: 'Meanwhile practice X at ♩90.', lang: 'en' }))).toContain('<bdi dir="ltr"');
  });
});

// ---------------------------------------------------------------------------------------------------------------------
describe('no discouraging zero: the take review and the shared touch lines (review of ve-why-he-390)', () => {
  const ZERO = /(^|[^\d.])0(?![\d.])/;
  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: a top note that never came out says what to do, never "0 of 6"`, () => {
      const t = MT.voiced(0, 6)[lang];
      expect(t).not.toMatch(ZERO);
      expect(t).toBe(lang === 'en' ? 'Bring the top note out: play it a little louder than the others' : 'להוציא את הצליל העליון: לנגן אותו קצת חזק יותר מהשאר');
      expect(MT.voiced(4, 6)[lang]).toContain(lang === 'en' ? '4 of 6' : '4 מתוך 6');
    });
    it(`${lang}: a hands-together spread under 1 ms is "together", never "0 ms"`, () => {
      for (const ms of [0, 0.4]) {
        expect(MT.handsSpread(ms)[lang]).toBe(lang === 'en' ? 'Hands together' : 'שתי הידיים יחד');
        expect(MT.handsSpread(ms)[lang]).not.toMatch(ZERO);
      }
      expect(MT.handsSpread(12.4)[lang]).toBe(lang === 'en' ? 'Hands together: 12 ms' : 'שתי הידיים יחד: 12 מ״ש');
    });
    it(`${lang}: no note right says what is left to fix, never "0 of n"`, () => {
      expect(notesSummary(0, 6, lang)).not.toMatch(ZERO);
      expect(notesSummary(0, 6, lang)).toBe(lang === 'en' ? '6 notes to fix.' : '6 תווים לתיקון.');
      expect(notesSummary(5, 6, lang)).toContain(lang === 'en' ? '5 of 6' : '5 מתוך 6');
    });
  }
  it('every count line of the touch catalogue (MT, n of total) with none counted shows no bare 0 for the top note', () => {
    const fn = MT.voiced as (n: number, of: number) => { en: string; he: string };
    expect(fn(0, 3).en).not.toMatch(/\b0 of\b/);
    expect(fn(0, 3).he).not.toMatch(/\b0 מתוך/);
  });
  it('the take review builds its hands line and note count through the shared builders (no raw ms or "0 of n" there)', () => {
    const src = readFileSync('src/ui/TakeReview.tsx', 'utf8');
    expect(src).toContain('MT.handsSpread(m.handsAbs)');
    expect(src).not.toMatch(/Math\.round\(m\.handsAbs\)/);
    expect(src).toContain('notesSummary(r.notes.ok, r.notes.total, lang)');
    const ax = readFileSync('src/engine/drills/axisGrade.ts', 'utf8');
    expect(ax).toMatch(/okN > 0 \?/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
describe('no discouraging zero: the Lessons page, the lesson side panel and the grid-dictation line (design stage 3 audit)', () => {
  const ZERO_COUNT = /(^|[^\d.])0\s*\/\s*\d|(^|[^\d.])0 (of|מתוך)\b/;
  const learnedPage = (lang: 'en' | 'he', learned: Record<string, string>): string =>
    textOf(renderToStaticMarkup(h(LearnedScreen, { t: STRINGS[lang], settings: { uiLang: lang, learned } as never, name: null, onLearned: () => {}, onBack: () => {} })));
  const some = Object.keys(MINI_LESSONS).slice(0, 3);
  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: before any lesson the Lessons page shows a start line, never "0/443" nor "Ear 0/36"`, () => {
      const t = learnedPage(lang, {});
      expect(t).not.toMatch(ZERO_COUNT);
      expect(t).toContain(String(Object.keys(MINI_LESSONS).length));
      expect(t).toContain(lang === 'en' ? 'Pick a topic to start' : 'בחרו נושא ותתחילו');
    });
    it(`${lang}: after real lessons the count shows, and an area with none done shows its total, not "0/n"`, () => {
      const t = learnedPage(lang, Object.fromEntries(some.map((id) => [id, '2026-12-01'])));
      expect(t).toMatch(new RegExp(`(^|[^\\d])${some.length}\\s*/\\s*${Object.keys(MINI_LESSONS).length}`));
      expect(t).not.toMatch(ZERO_COUNT);
    });
    it(`${lang}: the lesson side panel never reads "First try 0 / n"`, () => {
      const aside = (firstTry: number, answered: number) => textOf(renderToStaticMarkup(h(LessonAside, { lang, index: 1, total: 5, firstTry, answered, title: 'Intervals' })));
      expect(aside(0, 1)).not.toMatch(ZERO_COUNT);
      expect(aside(0, 1)).toContain(lang === 'en' ? 'The next answer counts' : 'התשובה הבאה נספרת');
      expect(aside(2, 3)).toMatch(/2 \/ 3/);
      expect(aside(0, 0)).not.toMatch(/First try|בניסיון ראשון/);
    });
    it(`${lang}: a grid dictation with no root right says what is left to fix, never "Roots 0/8"`, () => {
      const q = gridItem(3, 4, 'zero-roots', (() => { let x = 7; return () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646; })());
      const want = parseGrid(q.answer, q.slots.length) as GridCell[];
      const wrongRoots = want.map((c) => ({ ...c, root: (c.root + 1) % 12 }));
      const line = gridLine(q, gridKey(wrongRoots), lang);
      expect(line).not.toMatch(ZERO_COUNT);
      expect(line).toContain(lang === 'en' ? `Roots: ${q.slots.length} to fix` : `שורשים: ${q.slots.length} לתיקון`);
      expect(gridLine(q, q.answer, lang)).not.toMatch(/\d\/\d/);
    });
  }
});
