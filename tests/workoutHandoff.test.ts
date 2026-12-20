// Owner 2026-12-20 (live 0.233.1): a continuous workout. The hand-over between blocks (handoff.tsx) is one shared bar:
// a visible count, Toni's "Next: <area> — <sub-area>" line (he + en), Go now / Stay; the workout strip carries the block's
// name and time left on the screens a block hands the player to. One gate per item; the mistakes round lives in the lesson.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Handoff, HANDOFF_HOLD_MS, HANDOFF_S, clock, handoffLine } from '../src/ui/handoff';
import { WorkoutMap } from '../src/ui/WorkoutMap';
import { blockSubName } from '../src/ui/Workout';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

describe('the hand-over bar', () => {
  it('counts 3-5 seconds (owner), with a cancel; the recap holds its summary first', () => {
    expect(HANDOFF_S).toBeGreaterThanOrEqual(3);
    expect(HANDOFF_S).toBeLessThanOrEqual(5);
    expect(HANDOFF_HOLD_MS).toBeGreaterThan(0);
  });
  it("Toni's line is 'Next: area — sub-area' in English and Hebrew (the sub-area only when there is one)", () => {
    expect(handoffLine('en', 'By ear', 'Every interval by ear')).toBe('Next: By ear — Every interval by ear');
    expect(handoffLine('he', 'By ear', 'כל המרווחים בשמיעה')).toBe('הבא: By ear — כל המרווחים בשמיעה');
    expect(handoffLine('en', 'Repertoire')).toBe('Next: Repertoire');
  });
  it('shows the count, the line, Go now and Stay; the area and the sub-area each in their own isolate (no list in one)', () => {
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(h(Handoff, { lang, area: 'By ear', sub: 'כל המרווחים', minutesLeft: 6, onGo: () => undefined }));
      expect(html).toContain('data-handoff="5"');
      expect(html).toContain('data-handoff-go');
      expect(html).toContain('data-handoff-stay');
      expect(html).toContain('<bdi dir="auto">By ear</bdi>');
      expect(html).toContain('<bdi dir="auto">כל המרווחים</bdi>');
      expect(html).not.toMatch(/<bdi[^>]*>[^<]*,[^<]*<\/bdi>/);
    }
    expect(renderToStaticMarkup(h(Handoff, { lang: 'he', area: 'x', onGo: () => undefined }))).toContain('הבא:');
  });
  it('a recap holds its own Continue button: the bar then shows the count and Stay only; the hold shows the full count unstarted', () => {
    const html = renderToStaticMarkup(h(Handoff, { lang: 'en', area: 'Improv', goLabel: false, holdMs: HANDOFF_HOLD_MS, onGo: () => undefined }));
    expect(html).not.toContain('data-handoff-go');
    expect(html).toContain('data-handoff="hold"');
  });
});

describe('the workout map on a screen a block handed the player to', () => {
  const blocks = [{ id: 'a', area: 'Technique', subs: ['Scales'], minutes: 6 }, { id: 'b', area: 'Improvisation', subs: [], minutes: 5 }];
  it('names the block and its time left; at 0 it says the take is finishing (never cuts one)', () => {
    const on = renderToStaticMarkup(h(WorkoutMap, { lang: 'en', blocks, at: 1, leftMs: () => 125_000, plannedMs: 300_000 }));
    expect(on).toContain('data-wm-time="on"');
    expect(on).toContain('2:05');
    expect(on).toContain('Improvisation');
    const over = renderToStaticMarkup(h(WorkoutMap, { lang: 'he', blocks, at: 1, leftMs: () => 0, plannedMs: 300_000 }));
    expect(over).toContain('data-wm-time="over"');
    expect(over).toContain('מסיימים את הטייק');
    expect(clock(-5)).toBe('0:00');
  });
});

describe('blockSubName', () => {
  it('a topic block names its topic; a block without a sub-line has none', () => {
    expect(blockSubName({ kind: 'topic', topic: 'intervals-all', level: 1 } as never, 'en')).toBeTruthy();
    expect(blockSubName({ kind: 'practice' } as never, 'en')).toBeNull();
  });
});

describe('source guards: the old layers are gone, the new ones are the only path', () => {
  const app = read('src/ui/App.tsx');
  it('the between-blocks "Continue workout" press and the 3-second private timer are gone', () => {
    expect(read('src/ui/Workout.tsx')).not.toContain('BETWEEN_S');
    expect(read('src/engine/workout2.ts')).not.toContain('BETWEEN_S');
  });
  it("the debrief's 'Drill these' button is gone: the mistakes round runs inside the lesson, at its end", () => {
    expect(read('src/ui/session/LessonDebrief.tsx')).not.toContain('data-drill-these');
    expect(read('src/ui/Lesson.tsx')).not.toContain('data-drill-these');
    expect(read('src/ui/Lesson.tsx')).toContain("Let's go over what you missed");
    expect(read('src/ui/Lesson.tsx')).toContain('redo={{ onDone');
  });
  it('one gate: a lesson sheet / mini-lesson / opener that was shown suppresses the brief page after it', () => {
    expect(app).toContain('startNow(true)');
    expect(app).toContain('then: () => startNow(true)');
  });
  it("the piece coach holds the workout's time-up while a take or its feedback is running (like the studio)", () => {
    expect(read('src/ui/Pieces.tsx')).toMatch(/running \|\| talking \? holdTake\(\)/);
  });
  it('the workout map is rendered by the one app frame, on the screens a block hands over to', () => {
    expect(app).toContain('<WorkoutMap');
    expect(app).not.toContain('WorkoutStrip');
    expect(app).toMatch(/WORKOUT_STRIP_ROUTES: ReadonlySet<string> = new Set\(\['improv', 'pieces'/);
  });
});
