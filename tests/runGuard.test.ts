// Reviewer 3, 2026-12-25 (item 23): a page went blank in a workout and stayed blank after a reload. Whatever the cause, a guard that
// caught an error drew nothing. Every guard now shows a way on, in both languages.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Fallback, RunGuard, ScreenBoundary, WaitingScreen } from '../src/ui/ErrorBoundary';

vi.mock('../src/cloud/errlog', () => ({ reportError: vi.fn() }));
import { reportError } from '../src/cloud/errlog';

afterEach(() => vi.unstubAllGlobals());
const inLang = (lang: string) => vi.stubGlobal('document', { documentElement: { lang } });

describe('a run that throws', () => {
  it('takes the learner on, and where that leads nowhere the page still has its ways on', () => {
    for (const [lang, way] of [['en', 'Back to Today'], ['he', 'חזרה להיום']]) {
      inLang(lang);
      const onError = vi.fn();
      const g = new RunGuard({ children: h('p', null, 'run'), onError });
      expect(renderToStaticMarkup(g.render() as ReactElement)).toContain('run');
      g.state = RunGuard.getDerivedStateFromError();
      g.componentDidCatch(new Error('x'), { componentStack: '' });
      expect(onError).toHaveBeenCalledOnce();
      const page = renderToStaticMarkup(g.render() as ReactElement);
      expect(page).toContain(way);
      expect(page).toMatch(/<button[^>]*>/);
    }
  });
  it('a way on that throws itself does not take the page with it', () => {
    inLang('en');
    const g = new RunGuard({ children: null, onError: () => { throw new Error('nowhere'); } });
    g.state = { failed: true };
    expect(() => g.componentDidCatch(new Error('x'), { componentStack: '' })).not.toThrow();
    expect(vi.mocked(reportError)).toHaveBeenCalled();
    expect(renderToStaticMarkup(g.render() as ReactElement)).toContain('Something went wrong');
  });
  it('a screen that waits shows its skeleton, never nothing', () => {
    inLang('en');
    expect(renderToStaticMarkup(h(WaitingScreen, {}))).toContain('data-screen-skeleton');
    expect(renderToStaticMarkup(h(Fallback, { onHome: () => {} }))).toContain('Your progress is saved');
    const b = new ScreenBoundary({ children: null, resetKey: 'a' });
    b.state = ScreenBoundary.getDerivedStateFromError();
    expect(renderToStaticMarkup(b.render() as ReactElement)).toContain('data-err-fallback');
  });
  it('sweep: no error boundary of the app draws nothing', () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : /\.tsx$/.test(f) ? [join(d, f)] : []));
    let n = 0;
    for (const f of walk('src')) {
      const s = readFileSync(f, 'utf8');
      n += (s.match(/getDerivedStateFromError/g) ?? []).length;
      expect(s, f).not.toMatch(/failed \? null/);
    }
    expect(n).toBeGreaterThan(2);
  });
});
