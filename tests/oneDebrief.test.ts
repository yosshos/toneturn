// Engine unification wave 1 (OPEN-WORK-2026-12-15 B0.9, memory unified-debrief): ONE session debrief. Every module ends
// on the shared SessionFrame EXIT (src/ui/session/SessionFrame.tsx), fed by an engine adapter (src/engine/sessionFrame/:
// piece, drills, listCells for licks / Encore, summary.ts for the workout, a lesson, a game). The retired end screens are
// gone, and no screen outside the frame draws a session end. LEFT is the allow-list of end screens not converted yet: it
// may only shrink, and it must end empty.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fact, gameFrame, lessonFrame, setVerdict, summaryFrame, verdictKicker, voiceSetFrame, workoutFrame } from '../src/engine/sessionFrame/summary';
import { totalsCells } from '../src/engine/sessionReward';
import { momentumLine } from '../src/engine/momentum';
import { effortLine, frameHeadline } from '../src/engine/sessionFrame/model';

const src = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : /\.tsx?$/.test(n) ? [join(dir, n).replace(/\\/g, '/')] : []));

/** A session end drawn by a screen's own markup: the retired components and the old result-card classes. */
const END_MARKERS = /<(SessionEnd|SessionExit|Recap|RushResultCard|RushResultScreen|GameCeleArt)\b|className="[^"]*\b(g2-over|mp-done|pp-done|vocal-summary|session-end|coach-end|rush-result|gs-cele-art)(?![\w-])|data-run-end=/;

/** End screens not on the frame yet: empty (wave 1 converted every module). A new end screen goes on the frame, never
 *  here. */
const LEFT = new Set<string>([]);

describe('one session debrief (wave 1)', () => {
  it('the retired end screens are deleted', () => {
    for (const f of ['src/ui/SessionEnd.tsx', 'src/ui/SessionExit.tsx', 'src/ui/Recap.tsx', 'src/ui/GameCele.tsx', 'src/ui/GameResult.tsx']) expect(existsSync(f), f).toBe(false);
  });
  it('no screen outside the shared frame draws a session end (LEFT may only shrink)', () => {
    const hits = files('src/ui').filter((f) => !f.startsWith('src/ui/session/') && END_MARKERS.test(src(f)));
    const outside = hits.filter((f) => !LEFT.has(f));
    expect(outside).toEqual([]);
    // a converted file leaves LEFT (the list never holds a file that no longer draws its own end)
    expect([...LEFT].filter((f) => !hits.includes(f))).toEqual([]);
    expect(LEFT.size).toBe(0);
  });
  it('every module adapter renders the one frame', () => {
    for (const f of ['src/ui/session/GameDebrief.tsx', 'src/ui/session/LessonDebrief.tsx', 'src/ui/session/ListDebrief.tsx', 'src/ui/session/WorkoutDebrief.tsx']) {
      const s = src(f);
      expect(s, f).toMatch(/<SessionFrame\b/);
      expect(s, f).toMatch(/mode="exit"/);
    }
    expect(src('src/ui/Workout.tsx')).toMatch(/<WorkoutDebrief\b/);
    expect(src('src/ui/Lesson.tsx')).toMatch(/<LessonDebrief\b/);
    // Encore phrase runs end in Drills' shared run (SessionFrame below), not in a debrief of their own
    expect(src('src/ui/encore/Encore.tsx')).not.toMatch(/<ListDebrief\b/);
    expect(src('src/ui/Pieces.tsx')).toMatch(/<SessionFrame\b/);
    expect(src('src/ui/Drills.tsx')).toMatch(/<SessionFrame\b/);
  });
});

describe('the summary adapters (no tempo target): headline, facts, never a discouraging zero', () => {
  const zero = /(^|[\s(])(0|\+0|0%|0 \/)(\s|$)/;
  it('a fact that counts nothing is dropped; a good-news zero is kept only when asked', () => {
    expect(fact('xp', { en: 'XP', he: 'XP' }, 0)).toBeNull();
    expect(fact('wrong', { en: 'Wrong', he: 'שגויות' }, 0, { keepZero: true })?.value).toBe('0');
  });
  it('a game: heading, score, new best; best and right as facts; no "0 right"', () => {
    const f = gameFrame({ title: { en: 'Rush', he: 'ראש' }, heading: { en: "Time's up", he: 'הזמן נגמר' }, score: 0, right: 0, wrong: 3 });
    expect(f.layout.kind).toBe('none');
    expect(f.mode).toBe('exit');
    expect(frameHeadline(f.today!, 'en')).toEqual(["Time's up"]);
    expect(f.facts!.map((x) => x.id)).toEqual(['wrong']);
    const g = gameFrame({ title: { en: 'Rush', he: 'ראש' }, heading: { en: "Time's up", he: 'הזמן נגמר' }, score: 840, best: 900, newBest: false, right: 12, wrong: 0 });
    expect(frameHeadline(g.today!, 'he')).toEqual(['הזמן נגמר', 'ניקוד 840']);
    expect(g.facts!.map((x) => `${x.id}=${x.value}`)).toEqual(['score=840', 'best=900', 'right=12', 'wrong=0']);
  });
  it('a lesson: "Lesson complete" and the score; zero XP and zero stars are not shown', () => {
    const labels = { score: { en: 'Score', he: 'ניקוד' }, stars: { en: 'Stars', he: 'כוכבים' }, accuracy: { en: 'Accuracy', he: 'דיוק' }, xp: { en: 'XP', he: 'XP' }, time: { en: 'Time', he: 'זמן' } };
    const f = lessonFrame({ title: { en: 'High and low', he: 'גבוה ונמוך' }, done: { en: 'Lesson complete', he: 'השיעור הושלם' }, score: 0, stars: 0, firstTry: 0, total: 5, xp: 0, medianMs: null, labels });
    expect(frameHeadline(f.today!, 'en')).toEqual(['Lesson complete']);
    expect(f.facts).toEqual([]);
    const g = lessonFrame({ title: { en: 'High and low', he: 'גבוה ונמוך' }, done: { en: 'Lesson complete', he: 'השיעור הושלם' }, score: 87, stars: 2, firstTry: 4, total: 5, xp: 12, medianMs: 2100, labels });
    expect(g.facts!.map((x) => `${x.id}=${x.value}`)).toEqual(['score=87', 'stars=2 / 3', 'accuracy=4/5', 'xp=+12', 'time=2.1s']);
  });
  it('the workout: "Practice done" and what was done, the minutes, the week, Momentum, the days; tomorrow is Next', () => {
    const f = workoutFrame({ minutes: 12, parts: [{ en: 'technique', he: 'טכניקה' }], ring: { nowMin: 40, goalMin: 150, upMin: null, days: 2 }, momentum: 31, next: { en: 'Tomorrow: 30 min', he: 'מחר: 30 דק׳' } });
    expect(frameHeadline(f.today!, 'en')).toEqual(['Practice done', 'technique']);
    expect(effortLine(f.today!, 'he')).toBe('12 דק׳');
    expect(f.facts!.map((x) => x.id)).toEqual(['week', 'momentum', 'days']);
    expect(f.next?.en).toBe('Tomorrow: 30 min');
    const words = [...frameHeadline(f.today!, 'en'), effortLine(f.today!, 'en'), ...f.facts!.map((x) => x.value)].join(' | ');
    expect(words).not.toMatch(zero);
  });
  it('a summary frame keeps at most three headline segments and no chart, map or "left" block', () => {
    const f = summaryFrame({ module: 'game', title: { en: 'x', he: 'x' }, head: [1, 2, 3, 4].map((n) => ({ en: `s${n}`, he: `s${n}` })) });
    expect(frameHeadline(f.today!, 'en')).toEqual(['s1', 's2', 's3']);
    expect(f.units).toEqual([]);
    expect(f.left).toBeNull();
  });
});

describe('debrief polish: each fact once, the kicker fits the verdict', () => {
  const M = 60_000;
  it('the workout totals never repeat the week: month and year only when they hold more than the span before', () => {
    // a first week: the week, the month and the year are one number
    expect(totalsCells({ weekMs: 52 * M, monthMs: 52 * M, yearMs: 52 * M })).toEqual([]);
    expect(totalsCells({ weekMs: 52 * M, monthMs: 140 * M, yearMs: 140 * M })).toEqual([{ k: 'month', ms: 140 * M }]);
    expect(totalsCells({ weekMs: 52 * M, monthMs: 52 * M, yearMs: 900 * M })).toEqual([{ k: 'year', ms: 900 * M }]);
    expect(totalsCells({ weekMs: 52 * M, monthMs: 140 * M, yearMs: 900 * M }).map((c) => c.k)).toEqual(['month', 'year']);
    // compared in whole minutes, as shown ("52 min" vs "52 min" is one fact)
    expect(totalsCells({ weekMs: 52 * M, monthMs: 52.2 * M, yearMs: 52.4 * M })).toEqual([]);
  });
  it('the momentum line names what it is about (no ring) in both languages', () => {
    for (const persistence of [0, 10, 24, 25, 50]) {
      const l = momentumLine({ score: 30, persistence, progress: 5, pace: 6 });
      expect(l.en.toLowerCase(), l.en).not.toMatch(/\bring\b/);
      expect(l.he, l.he).not.toMatch(/טבעת/);
    }
  });
  it('a voice set: the kicker says the verdict and the headline names the measured score against the pass mark', () => {
    const open = setVerdict({ score: 0.62, need: 0.7, passed: false });
    expect(open.kind).toBe('open');
    expect(open.kicker.en).toBe('Not passed yet');
    expect(open.head.map((x) => x.en)).toEqual(['Score 62%', '70% needed']);
    expect(open.head.map((x) => x.he)).toEqual(['ציון 62%', 'נדרש 70%']);
    const passed = setVerdict({ score: 0.84, need: 0.7, passed: true });
    expect(passed.kicker).toEqual(verdictKicker('passed'));
    expect(passed.head.map((x) => x.en)).toEqual(['Score 84%', '70% needed']);
    // a score of 0 is not shown (no discouraging zero), the target still is
    expect(setVerdict({ score: 0, need: 0.7, passed: false }).head.map((x) => x.en)).toEqual(['70% needed']);
  });
  it('a voice set frame carries the verdict kicker, never the default "what changed today"', () => {
    const t = { en: 'Level 3', he: 'רמה 3' };
    const f = voiceSetFrame({ title: t, score: 0.62, need: 0.7, passed: false });
    expect(f.kicker).toEqual(verdictKicker('open'));
    expect(f.today?.small?.en).toMatch(/best take/);
    expect(f.facts).toEqual([]);
    expect(voiceSetFrame({ title: t, score: 0.9, need: 0.7, passed: true, rest: { en: 'rest', he: 'מנוחה' } }).today?.small?.en).toBe('rest');
    expect(voiceSetFrame({ title: t, score: 0.74, need: 0.7, passed: false, oneMore: true }).kicker?.en).toBe('Almost passed');
  });
  it('the puzzle kicker: solved / not solved', () => {
    expect(verdictKicker('passed', 'puzzle').he).toBe('נפתר');
    expect(verdictKicker('open', 'puzzle').he).toBe('לא נפתר');
  });
  it('a summary frame that has a verdict never falls back to the default kicker (the sources name one)', () => {
    for (const f of ['src/ui/ProgPuzzle.tsx']) expect(src(f), f).toMatch(/kicker: verdictKicker\(/);
    for (const f of ['src/ui/Vocal.tsx', 'src/ui/VoiceTimed.tsx']) expect(src(f), f).toMatch(/voiceSetFrame\(/);
  });
  it('the lesson end blocks are in the frame block style (no old gradient or shadow cards)', () => {
    const s = src('src/ui/session/LessonDebrief.tsx');
    expect(s).toMatch(/className=\{`sf-card sf-block coach-insight/);
    expect(s).toMatch(/className="sf-card sf-block rec-card"/);
    expect(s).not.toMatch(/className="field-hint coach-streak"|className="ms-open-note recap-step-open"|className="btn small/);
    const css = readFileSync('src/ui/session/frame.css', 'utf8');
    expect(css).toMatch(/\.sf \.coach-insight\.flawless/);
    // the workout's bars use the frame's tokens, never the course hue
    expect(css).toMatch(/\.sf \.se-bar-today \{\s*fill: var\(--accent\)/);
    expect(readFileSync('src/studio-screens.css', 'utf8')).not.toMatch(/\.se-bar\b|\.se-totals|\.se-big\b/);
  });
});
