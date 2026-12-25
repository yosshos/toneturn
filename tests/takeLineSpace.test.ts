// "Cמז׳ור" in the Hebrew take line on a phone (2026-12-24). The name has its space ("C מז׳ור"), but the kit made the name a flex box to centre
// it: the isolate and the text after it are then two flex items, and the browser drops the space at an item's edge.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { keyTitleIso } from '../src/engine/sessionFrame/drills';
import { TakeLine } from '../src/ui/kit';

/** Every rule of a style sheet as [selector, body], comments out. */
const rules = (css: string): [string, string][] => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);

describe('the take line keeps the space inside its name', () => {
  it('the name is an isolate and the text after it, with the space between them', () => {
    expect(renderToStaticMarkup(createElement(TakeLine, { what: keyTitleIso(0, false, 'he'), bpm: 54 }))).toContain('<bdi dir="ltr">C</bdi> מז׳ור</b>');
  });
  it('no rule makes the name a flex or grid box that drops it', () => {
    const boxed = rules(readFileSync('src/kit.css', 'utf8')).filter(([sel, body]) => /\.(k-tl-what|k-tl-facts|coach-key)(?![\w-])[^\s>+~]*$/.test(sel) && /display:\s*(inline-)?(flex|grid)/.test(body));
    expect(boxed.length).toBeGreaterThan(0);
    for (const [sel, body] of boxed) expect(body, sel).toMatch(/white-space:\s*pre\b/);
  });
});
