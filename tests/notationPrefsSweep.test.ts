// L-092 / S-072–S-074 / S-078 (owner 2026-12-06; Q40 = (a)): ONE cursor switch and ONE bar-highlight slider for every
// notation view. A principle sweep: the prefs reach the screen only through notationPrefs.ts (the document root), every
// cursor element any notation view draws is hidden by the one CSS rule, and every current-bar highlight reads the one
// opacity variable — so a new notation view (or cursor class) that skips the setting fails here.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { applyNotationPrefs, CURSOR_HINT_LEVEL, cursorHintDue, notationPrefsOf } from '../src/ui/notationPrefs';

const SRC = join(__dirname, '..', 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

/** The notation views (staff, score, tab, drum notation, rhythm staff; the sung staff draws through ScoreView). */
const VIEWS = ['ui/NoteViews.tsx', 'ui/ScoreView.tsx', 'ui/DrumViews.tsx', 'ui/RhythmStaff.tsx', 'ui/DrillTake.tsx', 'ui/SungStaff.tsx'];
/** A cursor element: a class naming a now-cue / cursor drawn over the music. */
const CURSOR_CLASS = /className="((?:staff|tab-col)-now|score-cursor|dn-cursor)"/g;

describe('notation prefs (cursor on/off, bar highlight)', () => {
  it('defaults: the cursor on at every level, the highlight at full strength', () => {
    expect(notationPrefsOf(undefined)).toEqual({ cursor: true, barAlpha: 1 });
    expect(notationPrefsOf({ notationCursor: false, notationBarAlpha: 0 })).toEqual({ cursor: false, barAlpha: 0 });
    expect(notationPrefsOf({ notationBarAlpha: 3 }).barAlpha).toBe(1);
  });
  it('the one DOM write: a data attribute and a CSS variable on the root', () => {
    const props: Record<string, string> = {};
    const root = { dataset: {} as DOMStringMap, style: { setProperty: (k: string, v: string) => void (props[k] = v) } };
    applyNotationPrefs({ cursor: false, barAlpha: 0.3 }, root);
    expect(root.dataset.cursor).toBe('off');
    expect(props['--bar-now-alpha']).toBe('0.3');
  });
  it('the hint: piano course, cursor on, from the reading threshold, until dismissed', () => {
    const base = { course: 'keys', readingLevel: CURSOR_HINT_LEVEL, cursor: true, dismissed: false };
    expect(cursorHintDue(base)).toBe(true);
    expect(cursorHintDue({ ...base, readingLevel: CURSOR_HINT_LEVEL - 1 })).toBe(false);
    expect(cursorHintDue({ ...base, course: 'guitar' })).toBe(false);
    expect(cursorHintDue({ ...base, dismissed: true })).toBe(false);
    expect(cursorHintDue({ ...base, cursor: false })).toBe(false);
  });
  it('sweep: every cursor class a notation view draws is hidden by the one "cursor off" rule', () => {
    const css = readdirSync(SRC).filter((f) => f.endsWith('.css')).map((f) => read(f)).join('\n');
    const rule = css.match(/:root\[data-cursor='off'\] :is\(([^)]*)\)/);
    expect(rule, 'the cursor-off rule').toBeTruthy();
    const hidden = new Set(rule![1].split(',').map((x) => x.trim().replace(/^\./, '')));
    const drawn = new Set<string>();
    for (const v of VIEWS) for (const m of read(v).matchAll(CURSOR_CLASS)) drawn.add(m[1]);
    expect(drawn.size).toBeGreaterThan(2);
    for (const c of drawn) expect(hidden.has(c), `${c} is not covered by the cursor switch`).toBe(true);
  });
  it('sweep: every current-bar highlight reads --bar-now-alpha', () => {
    const css = ['path.css', 'feedback.css'].map(read).join('\n');
    for (const sel of ['.score-bar.now', '.cc-bar.now::before']) {
      const line = css.split('\n').find((l) => l.startsWith(`${sel} {`));
      expect(line, sel).toBeTruthy();
      expect(line!, sel).toContain('var(--bar-now-alpha');
    }
  });
  it('no screen writes the prefs itself (only App through notationPrefs.ts)', () => {
    const ui = readdirSync(join(SRC, 'ui')).filter((f) => f.endsWith('.tsx') || f.endsWith('.ts'));
    const writers = ui.filter((f) => f !== 'notationPrefs.ts' && /--bar-now-alpha|dataset\.cursor/.test(read(`ui/${f}`)));
    expect(writers).toEqual([]);
  });
});
