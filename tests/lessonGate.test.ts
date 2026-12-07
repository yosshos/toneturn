import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LessonGate } from '../src/ui/LessonGate';

// IA 2026-12-07 (owner): the lesson rule in Today, the same in every course — a new concept: the short lesson first with
// "Skip, I know this"; a concept known from playing: straight to practice with "Open the lesson anyway".
const spec = (known: boolean) => ({ title: 'Shell voicings', known, lesson: () => {}, practice: () => {} });
const render = (known: boolean, lang: 'en' | 'he') => renderToStaticMarkup(h(LessonGate, { lang, spec: spec(known), onClose: () => {} }));

describe('the lesson rule (LessonGate)', () => {
  it('a new concept: the lesson is the one primary button, "Skip, I know this" the quiet one (both languages)', () => {
    const en = render(false, 'en');
    expect(en).toContain('data-lesson-gate="new"');
    expect(en).toMatch(/data-gate-primary="true">Start the lesson</);
    expect(en).toMatch(/data-gate-alt="true">Skip, I know this</);
    const he = render(false, 'he');
    expect(he).toMatch(/data-gate-primary="true">להתחיל את השיעור</);
    expect(he).toMatch(/data-gate-alt="true">דילוג, אני מכיר את זה</);
    expect(he).toContain('dir="rtl"');
  });
  it('known from playing: practice is the primary button, "Open the lesson anyway" the quiet one (both languages)', () => {
    const en = render(true, 'en');
    expect(en).toContain('data-lesson-gate="known"');
    expect(en).toContain('Known from your playing');
    expect(en).toMatch(/data-gate-primary="true">Practise</);
    expect(en).toMatch(/data-gate-alt="true">Open the lesson anyway</);
    const he = render(true, 'he');
    expect(he).toContain('מוכר מהנגינה');
    expect(he).toMatch(/data-gate-alt="true">לפתוח את השיעור בכל זאת</);
  });
  it('one primary button per sheet', () => {
    for (const k of [false, true]) for (const l of ['en', 'he'] as const) expect(render(k, l).match(/class="c2-btn"/g)?.length).toBe(1);
  });
  it('the workout opens every concept (lesson) step through the gate, in every course', () => {
    const app = readFileSync(join(__dirname, '..', 'src', 'ui', 'App.tsx'), 'utf8');
    const wn = app.slice(app.indexOf('const workoutNext = '), app.indexOf('const runCurrent = '));
    // the path line and the current-step fallback both go through openConcept, never straight to openPathStep(…, 'step')
    expect(wn).not.toMatch(/openPathStep\([^)]*'step'\)/);
    expect(wn.match(/openConcept\(/g)?.length).toBe(2);
    // known = the path ladder's "Known from your playing" status (pathLadder.pathStepStatus)
    expect(app).toMatch(/const known = \(mx\?\.status \?\? x\.status\) === 'known';/);
  });
});
