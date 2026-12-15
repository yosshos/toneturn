// Engine unification wave 1 (OPEN-WORK-2026-12-15 B0.9, memory unified-debrief): ONE session debrief. Every module ends
// on the shared SessionFrame EXIT (src/ui/session/SessionFrame.tsx), fed by an engine adapter (src/engine/sessionFrame/:
// piece, drills, listCells for licks / Encore, summary.ts for the workout, a lesson, a game). The retired end screens are
// gone, and no screen outside the frame draws a session end. LEFT is the allow-list of end screens not converted yet: it
// may only shrink, and it must end empty.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fact, gameFrame, lessonFrame, summaryFrame, workoutFrame } from '../src/engine/sessionFrame/summary';
import { effortLine, frameHeadline } from '../src/engine/sessionFrame/model';

const src = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : /\.tsx?$/.test(n) ? [join(dir, n).replace(/\\/g, '/')] : []));

/** A session end drawn by a screen's own markup: the retired components and the old result-card classes. */
const END_MARKERS = /<(SessionEnd|SessionExit|Recap|RushResultCard|RushResultScreen|GameCeleArt)\b|className="[^"]*\b(g2-over|mp-done|pp-done|vt-result|session-end|coach-end|rush-result|gs-cele-art)(?![\w-])|data-run-end=/;

/** End screens not on the frame yet (games with their own over card, the voice set summary, the list run's end, My song's
 *  result). Shrinks only; must end empty. */
const LEFT = new Set<string>(['src/ui/Flight.tsx', 'src/ui/NameTune.tsx', 'src/ui/PeakHunter.tsx', 'src/ui/TuneUp.tsx', 'src/ui/MelodyPuzzle.tsx', 'src/ui/ProgPuzzle.tsx', 'src/ui/VoiceTimed.tsx', 'src/ui/Drills.tsx']);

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
    expect(LEFT.size).toBeLessThanOrEqual(8);
  });
  it('every module adapter renders the one frame', () => {
    for (const f of ['src/ui/session/GameDebrief.tsx', 'src/ui/session/LessonDebrief.tsx', 'src/ui/session/ListDebrief.tsx', 'src/ui/session/WorkoutDebrief.tsx']) {
      const s = src(f);
      expect(s, f).toMatch(/<SessionFrame\b/);
      expect(s, f).toMatch(/mode="exit"/);
    }
    expect(src('src/ui/Workout.tsx')).toMatch(/<WorkoutDebrief\b/);
    expect(src('src/ui/Lesson.tsx')).toMatch(/<LessonDebrief\b/);
    expect(src('src/ui/LickTrainer.tsx')).toMatch(/<ListDebrief\b/);
    expect(src('src/ui/encore/Encore.tsx')).toMatch(/<ListDebrief\b/);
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
