// Keys typed into a text box (the Report-a-problem sheet, a search, a note) never reach a screen's window shortcuts
// (Space starts the metronome, F/J tap a game, W/S fly…). Sweep: every window / document keydown or keyup listener in
// src/ui asks isTypingTarget first, or carries a `typing-ok:` reason on its line (not a shortcut: activity, sound wake).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isTypingTarget } from '../src/ui/typingTarget';

const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });

const LISTENER = /addEventListener\(\s*'key(?:down|up)',\s*([A-Za-z_$][\w$]*)?/;

describe('window keyboard shortcuts ignore typing', () => {
  const found: { file: string; line: number; ok: boolean; why: string }[] = [];
  for (const file of walk('src/ui')) {
    if (file.replace(/\\/g, '/').endsWith('src/ui/typingTarget.ts')) continue;
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((l, i) => {
      const m = LISTENER.exec(l);
      if (!m) return;
      if (/typing-ok:/.test(l)) return found.push({ file, line: i + 1, ok: true, why: 'typing-ok' });
      const name = m[1];
      if (!name) return found.push({ file, line: i + 1, ok: /isTypingTarget\(/.test(l), why: 'inline' });
      // the handler's definition above the listener: its first lines must ask the helper
      let def = -1;
      for (let j = i - 1; j >= Math.max(0, i - 80); j--)
        if (new RegExp(`\\b(const|function)\\s+${name.replace(/\$/g, '\\$')}\\b`).test(lines[j])) {
          def = j;
          break;
        }
      const head = def >= 0 ? lines.slice(def, def + 3).join('\n') : '';
      found.push({ file, line: i + 1, ok: /isTypingTarget\(/.test(head), why: def >= 0 ? 'handler' : 'no definition found' });
    });
  }
  it('finds the listeners (sanity)', () => {
    expect(found.length).toBeGreaterThan(30);
  });
  it('every keydown / keyup listener in src/ui uses isTypingTarget (or says why not)', () => {
    expect(found.filter((f) => !f.ok).map((f) => `${f.file}:${f.line} (${f.why})`)).toEqual([]);
    expect(found.filter((f) => f.why === 'typing-ok').length).toBeLessThanOrEqual(2);
  });
});

describe('isTypingTarget', () => {
  const ev = (target: unknown) => ({ target, composedPath: () => [target] }) as unknown as Event;
  it('inputs, textareas, selects and contenteditable count; buttons and the window do not', () => {
    expect(isTypingTarget(ev({ tagName: 'TEXTAREA' }))).toBe(true);
    expect(isTypingTarget(ev({ tagName: 'input' }))).toBe(true);
    expect(isTypingTarget(ev({ tagName: 'SELECT' }))).toBe(true);
    expect(isTypingTarget(ev({ tagName: 'DIV', isContentEditable: true }))).toBe(true);
    expect(isTypingTarget(ev({ tagName: 'SPAN', closest: (s: string) => (s.includes('contenteditable') ? {} : null) }))).toBe(true);
    expect(isTypingTarget(ev({ tagName: 'BUTTON', closest: () => null }))).toBe(false);
    expect(isTypingTarget(ev({}))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
    expect(isTypingTarget(undefined)).toBe(false);
  });
});
