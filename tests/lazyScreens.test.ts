import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';

// Code split (zoom-out D/E): the screens load on demand (src/ui/lazyScreens.ts); their stylesheets do not.
const SRC = resolve(__dirname, '../src');
const read = (p: string) => readFileSync(p, 'utf8');
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
const norm = (p: string) => relative(SRC, p).split('\\').join('/');
/** The CSS files a module imports, as paths under src/. */
const cssOf = (file: string): string[] =>
  [...read(file).matchAll(/^import '(\.[^']+\.css)';/gm)].map((m) => norm(resolve(dirname(file), m[1])));

describe('code split', () => {
  const files = walk(SRC);
  // main.tsx's own sheets, screen-styles.ts, and the sheets of modules main.tsx imports itself after App (the splash):
  // those keep their place because main.tsx loads them eagerly in that order
  const mainSrc = read(join(SRC, 'main.tsx'));
  const mainMods = [...mainSrc.matchAll(/^import \{[^}]*\} from '(\.\/ui\/brand\/[^']+)';/gm)].map((m) => resolve(SRC, `${m[1]}.tsx`));
  const upFront = new Set([...cssOf(join(SRC, 'main.tsx')), ...cssOf(join(SRC, 'screen-styles.ts')), ...mainMods.flatMap(cssOf)]);

  it('every stylesheet a module imports is also imported up front (main.tsx or screen-styles.ts), so a lazy screen never moves it in the cascade', () => {
    const missing = files.flatMap((f) => cssOf(f).filter((c) => !upFront.has(c)).map((c) => `${norm(f)} → ${c}`));
    expect(missing).toEqual([]);
  });

  it('screen-styles.ts comes right before App in main.tsx', () => {
    const main = read(join(SRC, 'main.tsx'));
    const a = main.indexOf("import './screen-styles';");
    const b = main.indexOf("import { App } from './ui/App';");
    expect(a).toBeGreaterThan(-1);
    expect(b).toBeGreaterThan(a);
    // nothing but a comment line between them
    expect(main.slice(a, b).split('\n').filter((l) => l.trim()).length).toBe(1);
  });

  const lazy = read(join(SRC, 'ui/lazyScreens.ts'));
  const loaders = new Map([...lazy.matchAll(/^const (load\w+) = \(\) => import\('([^']+)'\);/gm)].map((m) => [m[1], m[2]]));
  const exportsOf = [...lazy.matchAll(/^export const (\w+) = lazy(?:Named|Inline)\((load\w+), '(\w+)'\);/gm)];

  it('each lazy screen names a real export of its module', () => {
    expect(exportsOf.length).toBeGreaterThan(50);
    for (const [, local, loader, name] of exportsOf) {
      expect(local).toBe(name);
      const mod = loaders.get(loader);
      expect(mod, loader).toBeTruthy();
      const src = read(resolve(SRC, 'ui', `${mod}.tsx`));
      expect(new RegExp(`export (function|const|class) ${name}\\b`).test(src), `${mod} exports ${name}`).toBe(true);
    }
  });

  it('App.tsx never imports a lazy screen module directly (only types), or the split silently undoes itself', () => {
    const app = read(join(SRC, 'ui/App.tsx'));
    const mods = new Set(loaders.values());
    const direct = [...app.matchAll(/^import (?!type )\{[^}]*\} from '(\.[^']+)';/gm)].map((m) => m[1]).filter((m) => mods.has(m));
    expect(direct).toEqual([]);
  });

  it('screens render inside a Suspense with the Paper skeleton', () => {
    const eb = read(join(SRC, 'ui/ErrorBoundary.tsx'));
    expect(eb).toMatch(/<Suspense fallback=\{<ScreenSkeleton \/>\}>\{this\.props\.children\}<\/Suspense>/);
    expect(read(join(SRC, 'skeleton.css'))).toMatch(/prefers-reduced-motion: no-preference/);
  });

  it('the service worker precaches every built script and stylesheet (the lazy chunks too)', () => {
    const cfg = read(resolve(__dirname, '../vite.config.ts'));
    expect(cfg).toMatch(/files\.filter\(\(f\) => \/\\\.\(js\|css\|woff2\)\$\/\.test\(f\)/);
  });
});
