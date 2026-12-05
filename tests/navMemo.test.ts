// The menus' memos follow every switch (review round 3, 2026-12-04): the side menu, the Practice page and the search
// palette memoize their registry lists on the course, exam prep and the jazz pack. A server render starts fresh every
// time, so a memo that drops one of those inputs would never show there. This file swaps React's useMemo for one that
// KEEPS its values across renders (one cache per component, by call order, like a mounted component's hooks), then
// walks one "instance" through course, exam-prep and jazz switches and compares each render with a fresh one.
import { describe, expect, it, vi } from 'vitest';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

interface Slot { src: string; deps: readonly unknown[] | undefined; value: unknown }
const memo = vi.hoisted(() => ({ keep: false, slots: [] as Slot[], at: 0, values: [] as unknown[] }));
vi.mock('react', async (orig) => {
  const real = await orig<typeof import('react')>();
  const useMemo = <T,>(f: () => T, deps: readonly unknown[] | undefined): T => {
    const i = memo.at++;
    const s = memo.slots[i];
    const same = !!s && s.src === String(f) && !!deps && !!s.deps && s.deps.length === deps.length && deps.every((d, k) => Object.is(d, s.deps![k]));
    const value = memo.keep && same ? (s.value as T) : f();
    memo.slots[i] = { src: String(f), deps, value };
    memo.values.push(value);
    return value;
  };
  return { ...real, default: { ...real, useMemo }, useMemo };
});

const { COURSE_IDS } = await import('../src/engine/courses');
const { CourseContext } = await import('../src/ui/courseContext');
const { Sidebar } = await import('../src/ui/Sidebar');
const { PlayScreen } = await import('../src/ui/Arcade');
const { CommandPalette } = await import('../src/ui/CommandPalette');
const { STRINGS } = await import('../src/i18n/strings');
const { emptyProgress } = await import('../src/storage/progress');
type CourseId = (typeof COURSE_IDS)[number];

interface Mode { course: CourseId; examPrep: boolean; jazzOn: boolean; jazzFocus: boolean }
const ctxOf = (m: Mode) => ({ active: m.course, mine: [m.course], open: () => {}, examPrep: m.examPrep, setExamPrep: () => {}, jazzOn: m.jazzOn, jazzFocus: m.jazzFocus, setJazzFocus: () => {} });
/** One render: the markup and the memo values, in call order. */
const renderOnce = (m: Mode, el: ReactElement, keep: boolean) => {
  memo.keep = keep;
  memo.at = 0;
  memo.values = [];
  const html = renderToStaticMarkup(createElement(CourseContext.Provider, { value: ctxOf(m) as never }, el));
  return { html, values: JSON.stringify(memo.values.map((v) => (Array.isArray(v) || (v && typeof v === 'object' && !('$$typeof' in v)) ? safe(v) : null))) };
};
const safe = (v: unknown) => {
  try {
    return JSON.parse(JSON.stringify(v));
  } catch {
    return null;
  }
};
/** A walk through every switch: the jazz pack on, focus and off, a course change, exam prep on and off. */
const off = { examPrep: false, jazzOn: false, jazzFocus: false };
const WALK: Mode[] = [
  { course: 'voice', ...off },
  { course: 'voice', ...off, jazzOn: true },
  { course: 'voice', ...off, jazzOn: true, jazzFocus: true },
  { course: 'voice', ...off },
  { course: 'keys', ...off },
  { course: 'keys', ...off, jazzOn: true },
  { course: 'ear', ...off },
  { course: 'ear', ...off, examPrep: true },
  { course: 'ear', ...off, examPrep: true, jazzOn: true },
  { course: 'ear', ...off },
  { course: 'guitar', ...off },
  { course: 'drums', ...off },
  { course: 'voice', ...off, jazzOn: true },
];

const SCREENS: [string, () => ReactElement][] = [
  ['side menu (Practice open)', () => createElement(Sidebar, { route: 'arcade', lang: 'en', onNav: () => {}, me: { name: 'A', streak: 0, onOpen: () => {} } })],
  ['side menu (Tools open)', () => createElement(Sidebar, { route: 'tuner', lang: 'he', onNav: () => {}, me: { name: 'A', streak: 0, onOpen: () => {} } })],
  ['Practice page', () => createElement(PlayScreen, { t: STRINGS.en, progress: emptyProgress(), onGame: () => {}, onTrueFalse: () => {}, onDuel: () => {}, onOnline: () => {}, onGhost: () => {}, onDaily: () => {}, onPuzzle: () => {}, lang: 'en', hub: () => {} })],
  ['search palette', () => createElement(CommandPalette, { lang: 'en', onPick: () => {} })],
];

describe('menu memos follow the course, exam prep and the jazz pack', { timeout: 120_000 }, () => {
  it('the walk really changes the lists (the check below compares something)', () => {
    const seen = new Set(WALK.map((m) => renderOnce(m, SCREENS[0][1](), false).html));
    expect(seen.size).toBeGreaterThan(4);
  });
  for (const [what, el] of SCREENS)
    it(`${what}: one instance through every switch renders as a fresh one`, () => {
      memo.slots = [];
      let memos = 0;
      for (const m of WALK) {
        const kept = renderOnce(m, el(), true);
        memos = Math.max(memos, memo.slots.length);
        const slots = memo.slots;
        memo.slots = [];
        const fresh = renderOnce(m, el(), false);
        memo.slots = slots;
        const at = `${m.course}${m.examPrep ? ' exam-prep' : ''} jazz:${m.jazzFocus ? 'focus' : m.jazzOn ? 'on' : 'off'}`;
        expect(kept.html, at).toBe(fresh.html);
        expect(kept.values, at).toBe(fresh.values);
      }
      expect(memos, 'the screen memoizes (else this check is empty)').toBeGreaterThan(0);
    });
});
