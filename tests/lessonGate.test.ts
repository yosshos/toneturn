import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LessonGate } from '../src/ui/LessonGate';
import { conceptStepOf, skippedSteps, withConceptSkip } from '../src/engine/workout2';
import { DEVICE_SETTINGS } from '../src/storage/progress';
import type { PathView } from '../src/engine/path';

// IA 2026-12-07 (owner): the lesson rule in Today, the same in every course — a new concept: the short lesson first with
// "Skip, I know this"; a concept known from playing: straight to practice with "Open the lesson anyway".
const spec = (known: boolean) => ({ title: 'Shell voicings', known, lesson: () => {}, practice: () => {} });
const render = (known: boolean, lang: 'en' | 'he') => renderToStaticMarkup(h(LessonGate, { lang, spec: spec(known), onClose: () => {} }));

describe('the lesson rule (LessonGate)', () => {
  it('a new concept: the lesson is the one primary button, "Skip, I know this" the quiet one (both languages)', () => {
    const en = render(false, 'en');
    expect(en).toContain('data-lesson-gate="new"');
    expect(en).toMatch(/data-gate-primary="true"[^>]*><span class="k-btn-l">Start the lesson</);
    expect(en).toMatch(/data-gate-alt="true"[^>]*><span class="k-btn-l">Skip, I know this</);
    const he = render(false, 'he');
    expect(he).toMatch(/data-gate-primary="true"[^>]*><span class="k-btn-l">להתחיל את השיעור</);
    expect(he).toMatch(/data-gate-alt="true"[^>]*><span class="k-btn-l">דילוג, אני מכיר את זה</);
    expect(he).toContain('dir="rtl"');
  });
  it('known from playing: practice is the primary button, "Open the lesson anyway" the quiet one (both languages)', () => {
    const en = render(true, 'en');
    expect(en).toContain('data-lesson-gate="known"');
    expect(en).toContain('Known from your playing');
    expect(en).toMatch(/data-gate-primary="true"[^>]*><span class="k-btn-l">Practice</);
    expect(en).toMatch(/data-gate-alt="true"[^>]*><span class="k-btn-l">Open the lesson anyway</);
    const he = render(true, 'he');
    expect(he).toContain('מוכר מהנגינה');
    expect(he).toMatch(/data-gate-alt="true"[^>]*><span class="k-btn-l">לפתוח את השיעור בכל זאת</);
  });
  // owner 2026-12-22: "Improvising in phrases" was playing and its own sheet came up over it (a key played at the instrument)
  it('no sheet opens, and nothing starts, while a lesson is playing', () => {
    const app = readFileSync(join(__dirname, '../src/ui/App.tsx'), 'utf8').replace(/\r\n/g, '\n');
    const gate = app.slice(app.indexOf('  const gate = ('));
    expect(gate.indexOf('if (miniOpen.current) return;')).toBeGreaterThan(0);
    expect(gate.indexOf('if (miniOpen.current) return;')).toBeLessThan(gate.indexOf('loadMini()'));
    // every opening sets the flag first; the end clears it before the exercise starts
    for (const m of app.matchAll(/^.*setMini\(\{.*$/gm)) expect(app.slice(0, m.index).trimEnd().endsWith('miniOpen.current = true;'), m[0]).toBe(true);
    expect(app).toMatch(/miniOpen\.current = false;\n\s*setMini\(null\);\n\s*then\(\);/);
  });
  it('one primary button per sheet', () => {
    for (const k of [false, true]) for (const l of ['en', 'he'] as const) expect(render(k, l).match(/class="k-btn [^"]*\bk-primary\b/g)?.length).toBe(1);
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

// "Skip, I know this" (owner, decided 2026-12-07): the skip is saved per concept (synced settings) and the lesson never
// comes back in a workout; the next concept is offered instead, and the unit's checkpoint no longer waits for it.
describe('a skipped concept stays skipped', () => {
  const step = (id: string, kind = 'lesson') => ({ step: { id, kind, lesson: id, title: { en: id, he: id } }, state: 'open', status: 'open' });
  const view = { history: [], units: [{ id: 'u1', n: 1, status: 'current', steps: [step('lesson:a'), step('lesson:b'), step('check:u1', 'check')] }] } as unknown as PathView;
  it('the concept line offers the next concept, not the skipped one', () => {
    expect(conceptStepOf(view)?.step.step.id).toBe('lesson:a');
    const skips = withConceptSkip(undefined, 'lesson:a', '2026-12-08T07:00:00Z');
    expect(conceptStepOf(view, skippedSteps([], skips))?.step.step.id).toBe('lesson:b');
  });
  it('with every concept skipped or done, the checkpoint is offered', () => {
    const skips = withConceptSkip(withConceptSkip(undefined, 'lesson:a', 'x'), 'lesson:b', 'y');
    expect(conceptStepOf(view, skippedSteps([], skips))?.step.step.id).toBe('check:u1');
  });
  it('the mark keeps its first date and lives in the synced settings (not a device setting)', () => {
    const s1 = withConceptSkip(undefined, 'lesson:a', '2026-12-08');
    expect(withConceptSkip(s1, 'lesson:a', '2026-12-09')).toEqual({ 'lesson:a': '2026-12-08' });
    expect(DEVICE_SETTINGS).not.toContain('conceptSkips');
  });
  it('the gate’s Skip saves the mark before practice; Known from your playing keeps its own buttons', () => {
    const app = readFileSync(join(__dirname, '..', 'src', 'ui', 'App.tsx'), 'utf8');
    expect(app).toMatch(/skip: \(\) => \{\s*updateSettings\(\{ conceptSkips: withConceptSkip\(/);
    const gate = readFileSync(join(__dirname, '..', 'src', 'ui', 'LessonGate.tsx'), 'utf8');
    expect(gate).toContain('spec.known ? spec.lesson : (spec.skip ?? spec.practice)');
  });
  it('SPEC-LESSONS-PASS R1/R3: every Drills run start goes through the one gate (DrillRun; C7 in lessonCoverageSweep)', () => {
    const drills = readFileSync(join(__dirname, '..', 'src', 'ui', 'Drills.tsx'), 'utf8');
    expect(drills).toContain('const miniGate = useMiniGate();');
    expect(drills).toContain('miniGate(firstTakeLessonKey(lv, fam,');
    // no second gate: no screen renders the sheet itself, App owns the one LessonGate
    for (const f of ['Drills.tsx', 'Vocal.tsx', 'Perform.tsx', 'Lesson.tsx']) expect(readFileSync(join(__dirname, '..', 'src', 'ui', f), 'utf8')).not.toContain('<LessonGate');
  });
});
