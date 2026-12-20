// The session graph in the one shared debrief (owner 2026-12-20, docs/mockups/session-graph.html): the switch "This
// session" / "Across days" (Across days first from the 2nd day with the material, disabled on day 1), the strips each
// module fills (piece: bars + tempo + result; drill: tempo + result; ear lesson: result only), the legend (untimed only
// when there is an untimed take), never a zero, and the old Accuracy tab / TakeLine gone. Days are local days: the
// fixtures are built from local clock times, so the expectations hold in every time zone (run in UTC and local time).
import { existsSync, readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { graphStart, graphStrips, sessionDays, type Frame, type FrameTake } from '../src/engine/sessionFrame/model';
import { lessonTakes, summaryFrame } from '../src/engine/sessionFrame/summary';
import { SessionFrame } from '../src/ui/session/SessionFrame';

const at = (d: number, hh: number, mm = 0) => new Date(2026, 11, d, hh, mm).toISOString();
const sess = (...xs: string[]) => xs.map((a, i) => ({ i: i + 1, at: a, ready: 0.1 * (i + 1), minutes: 20 }));

const pieceTakes: FrameTake[] = [4, 4, 6, 8, 8, 12, 16].map((bars, i) => ({ bars, tempo: i < 2 ? 0 : 60 + 3 * i, res: (['miss', 'almost', 'clean'] as const)[i % 3] }));
const drillTakes: FrameTake[] = [0, 96, 100, 104, 108].map((tempo, i) => ({ tempo, res: i === 2 ? 'almost' : 'clean' }));

/** An EXIT frame of a take module (`bars`: a piece's layout, `grid`: drills) with the given sessions and takes. */
function takeFrame(kind: 'bars' | 'grid', sessions: Frame['sessions'], list: FrameTake[]): Frame {
  const base = summaryFrame({ module: 'key', title: { en: 'Minuet in G major', he: 'מינואט בסול מז׳ור' }, head: [{ en: '+16 bars', he: '+16 תיבות' }], effort: { minutes: 24, takes: list.length, clean: 3 } });
  return {
    ...base,
    module: kind === 'bars' ? 'piece' : 'key',
    scope: { en: 'Whole piece at ♩88', he: 'כל היצירה ב־♩88' },
    target: 88,
    layout: kind === 'bars' ? { kind: 'bars', per: 4 } : { kind: 'grid', rows: ['a'], cols: ['C'] },
    sessions,
    totals: { sessions: sessions.length, minutes: 20 * sessions.length },
    session: sessions.length,
    takes: { axis: 'take', list },
  };
}
const render = (f: Frame, lang: 'en' | 'he' = 'en') => renderToStaticMarkup(h(SessionFrame, { mode: 'exit', frame: f, lang, onBack: () => {}, onDone: () => {}, ownLevelUp: true }));

describe('the switch: This session on day 1, Across days from day 2', () => {
  it('counts local days, not sessions (two sessions on one day are day 1; 23:30 and 00:30 are two days)', () => {
    expect(sessionDays(sess(at(20, 0, 10), at(20, 23, 50)))).toBe(1);
    expect(sessionDays(sess(at(19, 23, 30), at(20, 0, 30)))).toBe(2);
    expect(sessionDays([])).toBe(0);
  });
  it('day 1: opens on This session, Across days disabled', () => {
    const f = takeFrame('bars', sess(at(20, 9), at(20, 18)), pieceTakes);
    expect(graphStart(f)).toEqual({ tab: 'session', session: true, days: false });
    const html = render(f);
    expect(html).toContain('data-sg="session"');
    expect(html).toContain('data-sg-switch="session"');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-seg="days"/);
    expect(html).toContain('This session, take by take');
  });
  it('day 2: opens on Across days (the days chart), both tabs on', () => {
    const f = takeFrame('bars', sess(at(19, 9), at(20, 9)), pieceTakes);
    expect(graphStart(f)).toEqual({ tab: 'days', session: true, days: true });
    const html = render(f, 'he');
    expect(html).toContain('data-sg="days"');
    expect(html).toContain('data-sg-switch="both"');
    expect(html).not.toContain('data-sg-strips');
    expect(html).toContain('לאורך הימים');
    expect(html).toContain('הסשן הזה');
  });
  it('ENTRY has no This session; no takes, no switch', () => {
    const f = { ...takeFrame('bars', sess(at(19, 9), at(20, 9)), pieceTakes), mode: 'entry' as const };
    expect(graphStart(f).session).toBe(false);
    const g = takeFrame('bars', sess(at(20, 9)), []);
    expect(graphStart({ ...g, takes: null })).toEqual({ tab: 'days', session: false, days: false });
    expect(render({ ...g, takes: null })).not.toContain('data-sg-switch');
  });
});

describe('the strips each module fills', () => {
  it('a piece: bars opened, tempo and result', () => {
    const html = render(takeFrame('bars', sess(at(20, 9)), pieceTakes));
    expect(html).toContain('data-sg-strips="bars tempo result"');
    for (const k of ['bars', 'tempo', 'result']) expect(html).toContain(`data-sg-strip="${k}"`);
    // the tempo axis spans the session's own tempos (never from 0)
    expect(html).toContain('♩66');
    expect(html).not.toMatch(/>♩0</);
  });
  it('a drill: tempo and result (no bars)', () => {
    const f = takeFrame('grid', sess(at(20, 9)), drillTakes);
    expect(graphStrips(f.takes!)).toEqual({ bars: false, tempo: true, untimed: true });
    expect(render(f)).toContain('data-sg-strips="tempo result"');
  });
  it('an ear lesson: result only, question by question, right / second try / not yet', () => {
    const takes = lessonTakes([
      { outcome: 'correct', attempts: [{ correct: true }] },
      { outcome: 'correct', attempts: [{ correct: false }, { correct: true }] },
      { outcome: 'correct', hinted: true, attempts: [{ correct: true }] },
      { outcome: 'wrong', attempts: [{ correct: false }, { correct: false }] },
      { outcome: 'pending', attempts: [] },
    ]);
    expect(takes).toEqual({ axis: 'question', list: [{ res: 'clean' }, { res: 'almost' }, { res: 'almost' }, { res: 'miss' }] });
    const f = summaryFrame({ module: 'lesson', title: { en: 'Intervals by ear', he: 'מרווחים מהשמיעה' }, head: [{ en: 'Lesson complete', he: 'השיעור הושלם' }], takes });
    expect(graphStart(f)).toEqual({ tab: 'session', session: true, days: false });
    const html = render(f);
    expect(html).toContain('data-sg-strips="result"');
    expect(html).toContain('This session, question by question');
    expect(html).toContain('Second try');
    expect(html).toContain('1 right first time'.replace('1', '<bdi dir="ltr">1</bdi>'));
  });
});

describe('the legend', () => {
  it('every mark has its words; untimed only with an untimed take', () => {
    const withUntimed = render(takeFrame('bars', sess(at(20, 9)), pieceTakes));
    expect(withUntimed).toContain('data-sg-legend="clean almost miss untimed"');
    expect(withUntimed).toContain('Untimed');
    for (const k of ['clean', 'almost', 'miss']) expect(withUntimed).toMatch(new RegExp(`data-sg-key="${k}"><svg[^>]*>.*?(m-clean|m-almost|m-miss)`));
    const timed = render(takeFrame('grid', sess(at(20, 9)), drillTakes.slice(1)));
    expect(timed).toContain('data-sg-legend="clean almost miss"');
    expect(timed).not.toContain('Untimed');
  });
  it('the Hebrew legend and captions', () => {
    const html = render(takeFrame('bars', sess(at(20, 9)), pieceTakes), 'he');
    for (const w of ['נקי', 'כמעט', 'עוד לא', 'בלי קצב', 'תיבות פתוחות', 'טמפו', 'תוצאה']) expect(html).toContain(w);
  });
  it('never a discouraging zero: no clean count when nothing was clean', () => {
    const html = render(takeFrame('grid', sess(at(20, 9)), [{ tempo: 90, res: 'miss' }, { tempo: 92, res: 'almost' }]));
    expect(html).toContain('data-sg-cap="result"><span>Result</span><b></b>');
  });
});

describe('the old layers are gone (one graph)', () => {
  it('no Accuracy tab, no AccuracyChart / TakeLine sparkline, no drills summary block', () => {
    expect(existsSync('src/ui/session/AccuracyTab.tsx')).toBe(false);
    expect(existsSync('src/ui/DrillSummary.tsx')).toBe(false);
    const sf = readFileSync('src/ui/session/SessionFrame.tsx', 'utf8');
    expect(sf).not.toMatch(/AccuracyChart|accTitle|'acc'|Accuracy/);
    expect(readFileSync('src/engine/sessionSummary.ts', 'utf8')).not.toMatch(/sparkOf|SparkPoint/);
    expect(readFileSync('src/ui/session/frame.css', 'utf8')).not.toContain('acc-pt');
    expect(readFileSync('src/path.css', 'utf8')).not.toMatch(/\.pc-sum|drill-sum/);
  });
});
