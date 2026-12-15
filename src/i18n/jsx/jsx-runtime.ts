// The app's JSX runtime (vite.config.ts jsxImportSource): React's own, with one step in front for the translated
// locales (src/i18n/translate.ts): on a DOM element, a text child and the readable attributes (aria-label, title,
// placeholder, alt…) pass through translate(). Components get their props untouched; their text is translated where it
// finally lands on an element. Hebrew and English never enter the step (active() is false).
import * as R from 'react/jsx-runtime';
import { isoTempos, rtlPage } from '../../engine/drills/isoLatin';
// Reached through globalThis, not an import: the dev server pre-bundles a JSX runtime as a dependency, which would give
// it its own copy of the translator's state. src/i18n/translate.ts installs the hook.
type Hook = { on: boolean; t: (s: string) => string };
const hook = (): Hook | undefined => (globalThis as { __ttI18n?: Hook }).__ttI18n;
const active = () => !!hook()?.on;
const translate = (s: string) => hook()!.t(s);

export const Fragment = R.Fragment;
const ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-description', 'aria-roledescription', 'aria-valuetext', 'label'] as const;

const kids = (c: unknown): unknown => (typeof c === 'string' ? translate(c) : Array.isArray(c) ? (c.some((x) => typeof x === 'string') ? c.map((x) => (typeof x === 'string' ? translate(x) : x)) : c) : c);

// The one catch-all for a tempo on a right-to-left screen (isoLatin isoTempos / tempoMark): every text that lands on a DOM
// element, and the readable attributes, get each bare "♩92" as one left-to-right isolate, so the note stays in front of its
// number whichever screen, engine line or catalog template the text came from. A text split into pieces ("♩", bpm) is joined first.
const tempoText = (s: string): string => (s.includes('♩') ? isoTempos(s, rtlPage()) : s);
const tempoKids = (c: unknown): unknown => {
  if (typeof c === 'string') return tempoText(c);
  if (!Array.isArray(c) || !c.some((x) => typeof x === 'string' && x.includes('♩'))) return c;
  const out: unknown[] = [];
  let run: string | null = null;
  for (const x of c) {
    if (typeof x === 'string' || typeof x === 'number') run = (run ?? '') + x;
    else {
      if (run !== null) out.push(tempoText(run));
      run = null;
      out.push(x);
    }
  }
  if (run !== null) out.push(tempoText(run));
  return out;
};

export function tr(type: unknown, props: Record<string, unknown>): Record<string, unknown> {
  // translate="no" (the HTML attribute): a language's own name, a song title… stays as written
  if (typeof type !== 'string' || !props) return props;
  const on = active() && props.translate !== 'no';
  let out: Record<string, unknown> | null = null;
  const set = (k: string, v: unknown) => {
    if (v === props[k]) return;
    out ??= { ...props };
    out[k] = v;
  };
  // an element that is already a left-to-right run (dir="ltr": <bdi dir="ltr">♩92</bdi>) keeps its text as it is
  if ('children' in props) set('children', props.dir === 'ltr' ? (on ? kids(props.children) : props.children) : tempoKids(on ? kids(props.children) : props.children));
  for (const a of ATTRS) if (typeof props[a] === 'string') set(a, tempoText(on ? translate(props[a] as string) : (props[a] as string)));
  return out ?? props;
}

export function jsx(type: unknown, props: Record<string, unknown>, key?: string): unknown {
  return (R.jsx as (t: unknown, p: unknown, k?: string) => unknown)(type, tr(type, props), key);
}
export function jsxs(type: unknown, props: Record<string, unknown>, key?: string): unknown {
  return (R.jsxs as (t: unknown, p: unknown, k?: string) => unknown)(type, tr(type, props), key);
}
export type { JSX } from 'react/jsx-runtime';
