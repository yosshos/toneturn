// The progress model's leftover guards (docs/SPEC-PROGRESS-MODEL.md v12.18 §9), as far as the UI pass has converted the
// screens: G1 (identifiers), G2 (words), G3 (level words only inside the level renderers; bars; zeros), G5 (model rules
// on screen), G6 (area names), G9.1–9.2 (one word per sense, generated catalogue entries). Each rule runs in fail mode
// over PM_SCREENS (the converted screens); widen the list as each screen lands (phases 2–5), never fork a rule.
import { describe, expect, it } from 'vitest';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { importsOf, read, ROOT, stringsOf, textNodes, within, type TextNode } from './guards/ast';
import { TierStage } from '../src/ui/TierStage';
import { AXES } from '../src/engine/axes';
import { LEVEL_TERMS, LEVEL_WORDS, levelCatalogue, type TermLocale } from '../src/engine/levelLabel';
import { courseView } from '../src/engine/progressView';
import { levelUpRewards, type LevelUp } from '../src/engine/progressModel';
import { AreaProgressCard, CourseLevelCard, WeekLevelLine } from '../src/ui/AreaProgress';
import { CourseLevelsRow } from '../src/ui/CourseLevels';
import { LevelUpLines, LevelUpMoment } from '../src/ui/LevelUp';
import { SkillMap, radarValue } from '../src/ui/SkillMap';
import { ProgressOverview } from '../src/ui/ProgressOverview';
import { ProgressTime } from '../src/ui/ProgressTime';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { STRINGS } from '../src/i18n/strings';
import type { Progress } from '../src/storage/progress';
import { PIANO_AXIS, PIANO_ITEMS, PLAYED_ITEMS } from './pmFixtures';
import { registerProgressStores } from '../src/ui/courseProgress';

/** The screens the UI pass has converted (G1 / G2 run in fail mode over these). */
export const PM_SCREENS = [
  'src/ui/AreaProgress.tsx',
  'src/ui/CourseLevels.tsx',
  'src/ui/SkillMap.tsx',
  'src/ui/ProgressOverview.tsx',
  'src/ui/ProgressTime.tsx',
  'src/ui/LevelUp.tsx',
  'src/ui/session/WorkoutDebrief.tsx',
  'src/ui/Path.tsx',
  'src/ui/Insights.tsx',
  'src/ui/session/LessonDebrief.tsx',
  'src/ui/PlaceCharts.tsx',
  'src/ui/SinceLesson.tsx',
  'src/ui/ProgressOverTime.tsx',
  'src/ui/PracticeDiary.tsx',
  'src/ui/LevelName.tsx',
  'src/ui/LevelText.tsx',
  'src/ui/LevelMark.tsx',
  'src/ui/AxisName.tsx',
  'src/ui/courseProgress.ts',
  // the UI audit (PM §12, owner "no two layers", 2026-12-02): Stats, the Practice hub, the workout, intake, settings,
  // the social screens, the game stage pickers, the lick library and the teacher pages
  'src/ui/Stats.tsx',
  'src/ui/Trends.tsx',
  'src/ui/Arcade.tsx',
  'src/ui/Workout.tsx',
  'src/ui/Intake.tsx',
  'src/ui/SettingsScreen.tsx',
  'src/ui/Friends.tsx',
  'src/ui/Compare.tsx',
  'src/ui/Classes.tsx',
  'src/ui/Tournament.tsx',
  'src/ui/ChallengeCard.tsx',
  'src/ui/TeacherLoop.tsx',
  'src/ui/ShareCards.tsx',
  'src/ui/TierChips.tsx',
  'src/ui/TierStage.tsx',
  'src/ui/GameBoard.tsx',
  'src/ui/labels.ts',
  'src/ui/encore/bits.tsx',
  'src/ui/encore/Challenge.tsx',
];

const banned = (files: string[], names: string[], from?: RegExp) => {
  const hits: string[] = [];
  for (const f of files) for (const [src, imp] of importsOf(f)) if (!from || from.test(src)) for (const n of imp) if (names.includes(n)) hits.push(`${f}: ${n} from ${src}`);
  return hits;
};

describe('G1: identifiers (import-scoped), over the converted screens', () => {
  it('G1-a / G1-b / G1-c: no ranks, no pp–ff course level, no band in the UI', () => {
    expect(banned(PM_SCREENS, ['RankTier', 'RANK_TIERS', 'RankArea', 'divisionFor', 'rankLabel', 'RankCrest', 'RankShield', 'rankHold', 'atYourLevel'])).toEqual([]);
    expect(banned(PM_SCREENS, ['DYN', 'DYN_NAMES', 'DynName', 'courseDyn', 'courseLevel', 'courseLevels'], /courseSocial|progressModel|tiers/)).toEqual([]);
    expect(banned(PM_SCREENS, ['band', 'eloBand', 'Band'], /rating/)).toEqual([]);
  });
  it('G1-d: no Elo readers (overallRating, earIndex, ratingChange, domainValue, weakestSkill, recommendFor, TrendDetail …)', () => {
    expect(banned(PM_SCREENS, ['overallRating', 'earIndex', 'earIndexHistory', 'overallHistory', 'ratingChange', 'peakOf', 'courseElo', 'domainValue', 'skillsValue', 'weakestSkill', 'recommendFor', 'evidence', 'TrendDetail', 'RatingCard'])).toEqual([]);
  });
  it('G1-e / G1-f: no XP level, no T-tier names, no section ranks', () => {
    expect(banned(PM_SCREENS, ['levelOf'], /engine\/level$/)).toEqual([]);
    expect(banned(PM_SCREENS, ['T_TIER_NAME', 'tTierLabel', 'tierOfRating', 'sectionRanks', 'SectionRank', 'rankName'])).toEqual([]);
  });
  it('G1-n: no rating-domain area names (DOMAINS, t.domainNames) on the converted screens and Home', () => {
    for (const f of [...PM_SCREENS, 'src/ui/Home.tsx']) {
      expect(banned([f], ['DOMAINS']), f).toEqual([]);
      expect(read(f).includes('domainNames['), f).toBe(false);
    }
  });
  it('the Ear chord card and the rating-domain tiles are gone from the app shell (§6.1)', () => {
    const app = read('src/ui/App.tsx');
    expect(app).not.toMatch(/<EarChordCard|<DomainTiles/);
    expect(app).not.toMatch(/Ear Index, hand map/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// G2: words

const METAL = /\b(bronze|silver|gold(en)?|platinum|diamond)\b|ארד|זהב|פלטינה|יהלום/i;
const MASTER = /\bmaster(s|ed|y)?\b|(?<![א-ת])(?:[ובכלמשה]){0,3}מאסטר(?:ים|ו)?(?![א-ת])|נשלט|נכבש/i;
const BAND_KEYS = /^(beginner|developing|solid|advanced|bands|section|SKILL_LEVELS)$/;
const BAND_WORDS = /^(Beginner|Developing|Solid|Advanced|מתחילים|מתפתחים|יציבים|מתקדמים)$/;
const GRADE = /\bgrades?\s*\d|\b(above|below|through|by|per)\s+grade|כית(ה|ות)\s*\d|diploma|דיפלומה|^grades?$/i;
const RATING = /\brating\b|Ear Index|Overall level|מדד האוזן|רמה כללית|\bdirug\b|דירוג/i;
const DEGREE_PROGRESS = /(?<![א-ת])[ובלמש]?ה?דרג(ה|ות|ת)(?![א-ת])/;
const BOARD = /ABRSM|RSL|RCM|Trinity/;

describe('G2: words, over the converted screens', () => {
  for (const f of PM_SCREENS) {
    it(f, () => {
      const bad: string[] = [];
      for (const s of stringsOf(f)) {
        const t = s.text;
        if (METAL.test(t) && !/Horace Silver|gold-bg/.test(t)) bad.push(`metal: ${t}`);
        if (MASTER.test(t)) bad.push(`master: ${t}`);
        if (s.key && BAND_KEYS.test(s.key) && BAND_WORDS.test(t)) bad.push(`band: ${t}`);
        if (GRADE.test(t.replace(/⟨x⟩/g, '0')) && !BOARD.test(t)) bad.push(`grade: ${t}`);
        if (RATING.test(t)) bad.push(`rating: ${t}`);
        if (DEGREE_PROGRESS.test(t) && !DEGREE_OK_TEXT.test(t)) bad.push(`degree: ${t}`);
        // G2-k: "First steps" only as LEVEL_WORDS.first (rendered by levelLabel / placedLabel)
        if ((/first steps/i.test(t) || /צעדים\s+ה?ראשונים/.test(t)) && !f.endsWith('levelLabel.ts')) bad.push(`first steps: ${t}`);
        // G2-h: "almost" as an item-status word in quotes
        if (/["“”]almost["“”]|["“”״]כמעט["“”״]/i.test(t)) bad.push(`almost: ${t}`);
      }
      expect(bad).toEqual([]);
    });
  }
  it('Path: no band sections, no "% known" bar, no "Rank up"; path steps are צעדים (§6.6)', () => {
    const p = read('src/ui/Path.tsx');
    expect(p).not.toMatch(/sectionKnown|later-sections|tx\.section\[|SECTIONS\b|Rank up|קידום'/);
    expect(p).not.toMatch(/שלבים שאתם|לשלב שלי|עוד \{n\} שלבים/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// G3: level words only inside the level renderers (rendered)

const EN_LEVEL = /\blevels?\b/i;
const HE_LEVEL = /(?<![א-ת])(?:[ובכלמשה]|כש|מש|וכש|שב|וב){0,3}רמ(?:ה|ות|ת|תו|תה|תם|תן|תנו|תך|תכם|תכן)(?![א-ת])/;
const STAGE_NUM = /\b(stage|round)s?\s*(\d|of\b)/i;
const RENDERERS = ['data-level', 'data-level-word', 'data-stage', 'data-round', 'data-step'];
const levelWordOutside = (nodes: TextNode[]) => nodes.filter((n) => (EN_LEVEL.test(n.text) || HE_LEVEL.test(n.text) || STAGE_NUM.test(n.text)) && !RENDERERS.some((r) => within(n, r))).map((n) => n.text);

const ctx = (active: CourseCtx['active'], jazzOn = false): CourseCtx => ({ active, mine: [active], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn, jazzFocus: false });
const inCourse = (course: CourseCtx['active'], el: ReactElement) => h(CourseContext.Provider, { value: ctx(course) }, el);
const up = (area: string, from: number, to: number, course: LevelUp['course'] = 'keys'): LevelUp => ({ id: `${course}:${area}:${to}`, course, area, from, to, at: '2026-12-01T10:00:00Z', day: '2026-12-01' });
const noop = () => undefined;

function renderSet(lang: 'en' | 'he'): Record<string, string> {
  const piano = courseView('keys', { items: PIANO_ITEMS, axis: PIANO_AXIS });
  const played = courseView('keys', { items: PLAYED_ITEMS });
  const ear = courseView('ear', {});
  const voice = courseView('voice', { vocalPassed: [1, 2] });
  // SKILLS-FIX §1.6: the piano fixture's Technique round is an announced record (the store the screens read)
  registerProgressStores({ axis: PIANO_AXIS });
  const prog = (items: Progress['drillItems']) => ({ lessons: {}, history: [], drillItems: items }) as unknown as Progress;
  const map = (course: CourseCtx['active'], items: Progress['drillItems']) => renderToStaticMarkup(inCourse(course, h(SkillMap, { t: STRINGS[lang], lang, progress: prog(items), onBack: noop, onPractice: noop, onPlacement: noop })));
  return {
    'course card (piano)': renderToStaticMarkup(h(CourseLevelCard, { view: piano, lang })),
    'course card (ear, no level source)': renderToStaticMarkup(h(CourseLevelCard, { view: ear, lang })),
    'course card (voice)': renderToStaticMarkup(h(CourseLevelCard, { view: voice, lang })),
    'course card (practised, nothing passed)': renderToStaticMarkup(h(CourseLevelCard, { view: played, lang })),
    'areas (piano)': renderToStaticMarkup(h(AreaProgressCard, { view: piano, lang })),
    'areas (ear)': renderToStaticMarkup(h(AreaProgressCard, { view: ear, lang })),
    'areas (practised, nothing passed)': renderToStaticMarkup(h(AreaProgressCard, { view: played, lang })),
    'course chips': renderToStaticMarkup(h(CourseLevelsRow, { courses: ['keys', 'ear', 'voice'], levels: { keys: 3, ear: null, voice: 0 }, lang })),
    'moment': renderToStaticMarkup(h(LevelUpMoment, { records: [up('technique', 2, 3), up('time', 1, 2), up('*', 2, 3)], lang, onContinue: noop })),
    'session lines': renderToStaticMarkup(h(LevelUpLines, { records: [up('technique', -1, 0), up('*', -1, 0)], lang })),
    'week level line': renderToStaticMarkup(h(WeekLevelLine, { view: { ...piano, levelUps: [up('technique', 2, 3)] }, lang, today: '2026-12-02' })),
    'skill map (piano)': map('keys', PIANO_ITEMS),
    'skill map (ear, no level source)': map('ear', {}),
    'skill map (voice)': map('voice', {}),
    // SPEC-DESIGN-PASS §5: the new Overview (hero, compact radar, This week) and Time tabs
    'overview (piano)': renderToStaticMarkup(inCourse('keys', h(ProgressOverview, { lang, progress: prog(PIANO_ITEMS), onTab: noop }))),
    'overview (practised, nothing passed)': renderToStaticMarkup(inCourse('keys', h(ProgressOverview, { lang, progress: prog(PLAYED_ITEMS), onTab: noop }))),
    'overview (ear)': renderToStaticMarkup(inCourse('ear', h(ProgressOverview, { lang, progress: prog({}), onTab: noop }))),
    'time (piano)': renderToStaticMarkup(inCourse('keys', h(ProgressTime, { t: STRINGS[lang], lang, progress: prog(PIANO_ITEMS) }))),
  };
}

describe('G3: level-word renders (en, he)', () => {
  for (const lang of ['en', 'he'] as const) {
    const set = renderSet(lang);
    it(`${lang}: every level / stage / round word sits inside LevelName / LevelText / StageName / RoundName / StepName`, () => {
      const bad: string[] = [];
      for (const [name, html] of Object.entries(set)) for (const t of levelWordOutside(textNodes(html))) bad.push(`${name}: ${t}`);
      expect(bad).toEqual([]);
    });
    it(`${lang}: G1-l no T-number, G1-d no Elo-sized number, G4 no pp–ff`, () => {
      for (const [name, html] of Object.entries(set)) {
        const text = textNodes(html).map((n) => n.text).join(' | ');
        expect(text, name).not.toMatch(/\bT[0-8]\b/);
        expect(text, name).not.toMatch(/\b(pp|mp|mf|ff)\b/);
        expect(text, name).not.toMatch(/\b(6\d\d|[7-9]\d\d|1[0-6]\d\d)\b(?!\s*(min|דק))/);
      }
    });
    it(`${lang}: G3-bar no full bar below the top; G3-z no discouraging zero`, () => {
      for (const [name, html] of Object.entries(set)) {
        for (const m of html.matchAll(/role="progressbar"[^>]*aria-valuenow="(\d+)"/g)) expect(Number(m[1]), name).toBeLessThanOrEqual(92);
        const text = textNodes(html).map((n) => n.text).join(' | ');
        expect(text, name).not.toMatch(/\b0\s+(clean|closed|min|minutes|of|practice|days|takes|exercises|passed|areas)\b/i);
        expect(text, name).not.toMatch(/(?<!\d)0\s+(נקי|נסגר|סגור|דק|מתוך|ימי|טייק|תרגילים|תחומים)/);
      }
    });
    it(`${lang}: G6 every English area name sits in <bdi translate="no" data-axis>; no Hebrew area name`, () => {
      const names = new Set(Object.values(AXES).flatMap((l) => l.map((a) => a.name)));
      for (const [name, html] of Object.entries(set)) {
        for (const n of textNodes(html)) if (names.has(n.text) && !within(n, 'data-label-kind')) expect(n.anc.some((a) => 'data-axis' in a && a.translate === 'no') || n.tags.at(-1) === 'text', `${name}: ${n.text}`).toBe(true);
        if (lang === 'he') for (const n of textNodes(html).filter((x) => !within(x, 'data-label-kind'))) expect(/^(טכניקה|מגע|זמן|הרמוניה|ליווי|אלתור|קריאה|רפרטואר|שמיעה|זיכרון|ביטוי|דינמיקה)$/.test(n.text), `${name}: ${n.text}`).toBe(false);
      }
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// G5 on screen, G9

describe('G5: model rules on screen', () => {
  it('the radar stays below the rim until the top level (voice tops at 7)', () => {
    for (const top of [7, 8]) for (let lv = 0; lv < top; lv++) expect(radarValue({ level: lv, top, bar: { next: lv + 1, have: 3, need: 3, into: 0.95, missing: [] }, placed: null }).v!).toBeLessThan(1);
  });
  it('a Level 0 rise gives no moment and no XP; one area rise that lifts the course counts 1 in Momentum, the course 0 XP', () => {
    expect(levelUpRewards([up('technique', -1, 0)]).xp).toBe(0);
    expect(renderToStaticMarkup(h(LevelUpMoment, { records: [up('technique', -1, 0)], lang: 'en', onContinue: noop }))).toBe('');
    const rw = levelUpRewards([up('technique', 2, 3), up('*', 2, 3)]);
    expect([rw.xp, rw.momentum]).toEqual([100, 1]);
  });
  it('§3.6: the Ear course with no level source renders every converted screen without a level (no crash)', () => {
    const html = Object.entries(renderSet('en')).filter(([k]) => k.includes('ear')).map(([, v]) => v).join('');
    expect(html).not.toMatch(/data-level="[1-8]"/);
  });
});

describe('G9: one word per sense in every locale (LEVEL_TERMS)', () => {
  const locs = Object.keys(LEVEL_TERMS) as TermLocale[];
  it('G9.1 six distinct words, none containing another; the Level word apart from the grade-hint word', () => {
    for (const loc of locs) {
      const t = LEVEL_TERMS[loc];
      const ws = [t.level, t.stage, t.round, t.step, t.place, t.degree].map((w) => w.toLowerCase());
      expect(new Set(ws).size, loc).toBe(6);
      for (const a of ws) for (const b of ws) if (a !== b) expect(a.includes(b), `${loc}: ${a} ⊃ ${b}`).toBe(false);
      expect(t.level.toLowerCase() === t.grade.toLowerCase() || t.level.includes(t.grade) || t.grade.includes(t.level), loc).toBe(false);
    }
    expect(LEVEL_TERMS.de.level).not.toMatch(/stufe/i);
    expect(LEVEL_TERMS.zh.level).not.toMatch(/级/);
  });
  it('G9.2 the numbered term keys in every catalogue are the ones LEVEL_TERMS generates', () => {
    for (const loc of locs.filter((l) => l !== 'en' && l !== 'he') as Exclude<TermLocale, 'en' | 'he'>[]) {
      const cat = JSON.parse(read(`public/i18n/${loc}.json`)) as Record<string, string>;
      for (const [k, v] of Object.entries(levelCatalogue(loc))) expect(cat[k], `${loc}: ${k}`).toBe(v);
    }
  });
  it('every LEVEL_WORDS value is built on its locale\'s words (en / he)', () => {
    for (const [k, v] of Object.entries(LEVEL_WORDS)) {
      if (/^(stage|stageOf|stagesCount|stagesOf|stages|stagesClosed|stagesInProgress|stagesNotStarted|noStages)$/.test(k)) {
        expect(v.en, k).toMatch(/[Ss]tages?/);
        expect(v.he, k).toMatch(/שלב/);
        expect(v.he, k).not.toMatch(HE_LEVEL);
      }
      if (/^(round|roundOf|roundUp)$/.test(k)) expect(v.he, k).toMatch(/סיבוב/);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// The whole-UI sweep (PM §12 U2, owner "no two layers"): G2's words over every file of src/ui and the UI string tables
// (src/i18n/*.ts), G1-n / G4 over the whole UI. Each allowance is listed by text or key with its reason (§9.2 AL).

const uiFiles = (d: string): string[] =>
  readdirSync(join(ROOT, d)).flatMap((n) => {
    const f = `${d}/${n}`;
    return statSync(join(ROOT, f)).isDirectory() ? uiFiles(f) : /\.tsx?$/.test(n) ? [f] : [];
  });
// + the practice engine's screen copy (key-state gaps, exercise names: B7a / B2 write UI lines there)
const UI_FILES = [...uiFiles('src/ui'), ...uiFiles('src/i18n'), ...uiFiles('src/engine/practice')];
const RANK_WORD = /\b(rank(s|ed|ing)?|unranked)\b/i;
/** Owner 2026-12-12: רמה = the 0–8 level; דרגה = scale degree only (and the stairs words מדרגה / בהדרגה / הדרגתי).
 *  A דרגה string passes only beside a scale word (a key, a mode, notes, intervals, the tonic, a chord). A bare number is
 *  no longer enough: "דרגה 4" with no scale word around it is the Level, which is רמה 4 (it let keyGaps' "דרגה 4:" and
 *  the tree's "דרגה 2–6" through). */
const DEGREE_OK_TEXT = /סולם|מז׳ור|מינור|ג׳אז|טוניקה|תווים|מרווחים|אקורד|מדרג|בהדרגה|הדרגתי/;
const DEGREE_OK_KEYS = /^(degrees|whichDegree|droneLadder|droneAll|droneBlurb|midiHint|topicNames|skillNames|areaHints|barryLevelNames|previewText|recReview)$/;
/** By text (§9.2 AL): people ("the masters"), the scale-degree chip of the melody puzzle. */
const UI_AL: { file?: string; key?: string; text: RegExp }[] = [
  { text: /licks of the masters/ },
  { file: 'src/ui/MelodyPuzzle.tsx', key: 'he', text: /^דרגות$/ },
  { file: 'src/engine/practice/exerciseNames.ts', text: /^ליקי גישה אל כל דרגה$/ }, // approach licks into every scale degree
  { file: 'src/engine/practice/exerciseNames.ts', text: /^משולשים שבורים על כל דרגה$/ }, // broken triads on every scale degree
];
const allowed = (f: string, key: string | null, t: string) => UI_AL.some((a) => (!a.file || a.file === f) && (!a.key || a.key === key) && a.text.test(t));

describe('G2 over the whole UI (fail mode)', () => {
  it('no metal, Master, band word, grade, rating, rank or progress "degree" in any UI string', () => {
    const bad: string[] = [];
    for (const f of UI_FILES) {
      for (const s of stringsOf(f)) {
        const t = s.text;
        if (allowed(f, s.key, t)) continue;
        if (/⟨x⟩/.test(t) && /^[a-z0-9:_./~⟨⟩x-]+$/.test(t)) continue; // an id built from parts ("unit-mastered-⟨x⟩-⟨x⟩")
        if (METAL.test(t) && !/Horace Silver|gold-bg/.test(t)) bad.push(`${f} metal: ${t}`);
        if (MASTER.test(t)) bad.push(`${f} master: ${t}`);
        if (s.key && BAND_KEYS.test(s.key) && BAND_WORDS.test(t)) bad.push(`${f} band: ${t}`);
        if (GRADE.test(t.replace(/⟨x⟩/g, '0')) && !BOARD.test(t)) bad.push(`${f} grade: ${t}`);
        if (RATING.test(t)) bad.push(`${f} rating: ${t}`);
        if (RANK_WORD.test(t)) bad.push(`${f} rank: ${t}`);
        if (DEGREE_PROGRESS.test(t) && !DEGREE_OK_TEXT.test(t) && !(s.key && DEGREE_OK_KEYS.test(s.key))) bad.push(`${f} degree: ${t}`);
        if (/["“”]almost["“”]|["“”״]כמעט["“”״]/i.test(t)) bad.push(`${f} almost: ${t}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('G1-n: no UI read of t.domainNames; DOMAINS only in the app shell practice routing (DA relay)', () => {
    for (const f of UI_FILES) {
      expect(read(f).includes('domainNames'), f).toBe(false);
      if (f !== 'src/ui/App.tsx') expect(banned([f], ['DOMAINS']), f).toEqual([]);
    }
  });
  it('the retired string keys are gone (§8.3)', () => {
    for (const k of ['levelN', 'levelUp', 'levelXp', 'bands', 'overallRating', 'rating', 'earChord', 'earChordHint', 'domainsHint', 'domainNames', 'domainUnmeasured', 'trendsHint', 'bandReached', 'practiceNoRating', 'evProvisional', 'trendUp', 'trendDown', 'trendNew']) {
      expect(k in STRINGS.en, k).toBe(false);
      expect(k in STRINGS.he, k).toBe(false);
    }
  });
  it('no rating badge, rating trend, XP level or rank tile is left in the UI (Rating.tsx, engine/level, ranks labels)', () => {
    for (const f of UI_FILES) {
      for (const src of importsOf(f).keys()) expect(/(^|\/)Rating$|engine\/level$/.test(src), `${f}: ${src}`).toBe(false);
      // App.tsx's overallRating feeds only the server's rating report (dropped with the rating columns, PM phase 7)
      expect(banned([f], ['rankLabel', 'divisionFor', 'areaProgress', 'techniqueProgress', 'AREA_NAME', 'TrendDetail', 'RatingBadge', ...(f === 'src/ui/App.tsx' ? [] : ['overallRating']), 'skillsValue', 'domainValue']), f).toEqual([]);
    }
  });
  it('G4: no .dyn render (class or CSS selector) anywhere; game tiers render as Stages (TierStage)', () => {
    for (const f of UI_FILES) expect(/className="dyn|className=\{`dyn|['"]dyn enc-dyn/.test(read(f)), f).toBe(false);
    const css = readdirSync(join(ROOT, 'src')).filter((n) => n.endsWith('.css'));
    for (const c of css) expect(/\.dyn\b/.test(read(`src/${c}`)), c).toBe(false);
    const html = renderToStaticMarkup(h(TierStage, { tier: 'mp', lang: 'en', word: true }));
    expect(html).toContain('data-stage="3"');
    expect(html).toContain('Stage 3');
    expect(renderToStaticMarkup(h(TierStage, { tier: 'ff', lang: 'he', word: true }))).toContain('שלב 6');
  });
});
