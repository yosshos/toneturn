// The one take frame (owner 2026-12-18, ui/takeFrame.ts): every take mode that plays holds ONE flag on <html>; the
// stylesheet shrinks the chrome above the staff from it. A screen never keeps its own "running" copy again.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { holdTaking } from '../src/ui/takeFrame';

const attrs = new Map<string, string>();
beforeEach(() => {
  attrs.clear();
  (globalThis as { document?: unknown }).document = { documentElement: { setAttribute: (k: string, v: string) => attrs.set(k, v), removeAttribute: (k: string) => attrs.delete(k) } };
});
afterEach(() => void delete (globalThis as { document?: unknown }).document);

describe('takeFrame', () => {
  it('holds data-taking while any take plays, released once each', () => {
    const a = holdTaking();
    const b = holdTaking();
    expect(attrs.get('data-taking')).toBe('1');
    a();
    a(); // a second release of the same hold changes nothing
    expect(attrs.get('data-taking')).toBe('1');
    b();
    expect(attrs.has('data-taking')).toBe(false);
  });
});

const src = (p: string) => readFileSync(p, 'utf8');
describe('the take modes publish the flag; the stylesheet reads only it', () => {
  it('DrillTake (timed) and WaitMode (untimed pass) both hold it', () => {
    expect(src('src/ui/DrillTake.tsx')).toMatch(/holdTaking\(\)/);
    expect(src('src/ui/WaitMode.tsx')).toMatch(/holdTaking\(\)/);
  });
  it('no screen keeps its own running attribute for the layout (the 2026-12-15 copy is gone)', () => {
    expect(src('src/path.css')).not.toMatch(/data-take-running/);
    expect(src('src/ui/Pieces.tsx')).not.toMatch(/data-take-running/);
    expect(src('src/path.css')).toMatch(/html\[data-taking\] \.pc-practice\.pc-fit/);
  });
});

describe('the clear-marks surface is shared (owner 2026-12-18)', () => {
  it('the one marks renderer owns the button and hears Pause: ScoreView (pieces, variants, sung, charts and — staff part 4 — every drill take)', () => {
    expect(src('src/ui/ScoreView.tsx')).toMatch(/ClearMarksButton/);
    expect(src('src/ui/ScoreView.tsx')).toMatch(/useClearMarksSignal/);
    expect(src('src/ui/DrillTake.tsx')).not.toMatch(/ClearMarksButton|useClearMarksSignal/);
  });
  it('the pauses call the one signal (the piece coach, the hands-free run)', () => {
    expect(src('src/ui/Pieces.tsx')).toMatch(/clearMarksNow\(\)/);
    expect(src('src/ui/handsFree.tsx')).toMatch(/clearMarksNow\(\)/);
  });
  it('no screen keeps its own copy of the clearing', () => {
    expect(src('src/ui/Pieces.tsx')).not.toMatch(/setCleared|clearNow\(/);
  });
});
