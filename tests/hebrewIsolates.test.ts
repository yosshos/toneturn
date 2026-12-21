// First-run audit S1 + S2 (2026-12-19): Hebrew text with a digit range ("3–6 דקות" read "6–3"), a Latin word in a sentence
// ("חברו מקלדת MIDI", "אקורדי סאס ו־maj7♯5") or a list in one <bdi> ("Technique · scales") on a screen.
// The shared renderer (BidiText / HeText: isoRanges + isoRuns + isoListSeps) isolates them; this sweep keeps it so:
//   1. the screens' own Hebrew literals (ui, i18n, game, the entry / diagnosis / coach / voicing text) hold no bare range;
//   2. the content the screens render through the renderer (area definitions, lesson titles and takeaways, the course
//      entry, the piano step titles) comes out with every Latin run and range in its own <bdi>, no <bdi> holding a list.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AREA_MAP } from '../src/engine/areaMap';
import { MINI_LESSONS } from '../src/content/miniStore';
import { families } from '../src/engine/drills/plan';
import { HeText, BidiText } from '../src/ui/BidiText';
import { LevelTitle } from '../src/ui/TopicTree';
import { isoRuns } from '../src/engine/drills/isoLatin';
vi.setConfig({ testTimeout: 300_000 });

const ROOT = join(__dirname, '..');
const bdis = (html: string) => [...html.matchAll(/<bdi\b[^>]*>([\s\S]*?)<\/bdi>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
const outside = (html: string) => html.replace(/<bdi\b[^>]*>[\s\S]*?<\/bdi>/g, '\u0000').replace(/<[^>]+>/g, '').replace(/&#?\w+;/g, '');
const isList = (t: string) => /[,;·،]|: /.test(t) || /:$/.test(t) || /[⁦-⁩]/.test(t);
/** A bare range or Latin word outside every isolate, or an isolate that holds a list. */
const problems = (label: string, html: string): string[] => {
  const bad: string[] = [];
  const out = outside(html);
  if (/\d–\d/.test(out)) bad.push(`${label}: a digit range outside an isolate "${out.match(/.{0,12}\d–\d.{0,8}/)![0]}"`);
  if (/[A-Za-z]{2,}/.test(out.replace(/&[a-z]+;/g, ''))) bad.push(`${label}: a Latin word outside an isolate "${out.match(/.{0,12}[A-Za-z]{2,}.{0,8}/)![0]}"`);
  for (const t of bdis(html).filter(isList)) bad.push(`${label}: an isolate holds a list "${t}"`);
  return bad;
};

describe('S1: no bare digit range in the screens\' Hebrew text', () => {
  const roots = ['src/ui', 'src/i18n', 'src/game', 'src/engine/courseStart.ts', 'src/engine/practice', 'src/engine/diagnose', 'src/engine/gameKeys.ts', 'src/engine/gameTiers.ts', 'src/engine/coach.ts', 'src/engine/voicing'];
  const files = (p: string, out: string[] = []): string[] => {
    const abs = join(ROOT, p);
    if (statSync(abs).isFile()) return [...out, abs];
    for (const n of readdirSync(abs)) {
      const q = join(abs, n);
      if (statSync(q).isDirectory()) files(relative(ROOT, q), out);
      else if (/\.tsx?$/.test(n)) out.push(q);
    }
    return out;
  };
  it('every Hebrew string literal with a range "3–6" has it in an isolate (FSI … PDI or a <bdi>)', () => {
    const lit = /(['"`])((?:(?!\1)[^\\\n]|\\.)*?)\1/g;
    const hits: string[] = [];
    for (const f of roots.flatMap((r) => files(r))) {
      readFileSync(f, 'utf-8')
        .split(/\r?\n/)
        .forEach((line, i) => {
          if (/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(line)) return;
          for (const m of line.matchAll(lit)) {
            const t = m[2];
            if (!/[֐-׿]/.test(t) || !/\d–\d/.test(t)) continue;
            const bare = t.replace(/⁨[^⁩]*⁩/g, '').replace(/<bdi[^>]*>.*?<\/bdi>/g, '');
            if (/\d–\d/.test(bare)) hits.push(`${relative(ROOT, f)}:${i + 1} ${t.slice(0, 70)}`);
          }
        });
    }
    expect(hits).toEqual([]);
  });
  it('the renderer isolates a range wherever the text comes from, and leaves English and isolated text alone', () => {
    expect(renderToStaticMarkup(h(BidiText, { text: '3–6 דקות' }))).toBe('<bdi dir="ltr">3–6</bdi> דקות');
    expect(renderToStaticMarkup(h(BidiText, { text: 'כ־⁨1–2⁩MB' }))).toBe('כ־<bdi dir="ltr">1–2</bdi>MB');
    expect(renderToStaticMarkup(h(BidiText, { text: 'About 3–6 minutes' }))).toBe('About 3–6 minutes');
    expect(renderToStaticMarkup(h(BidiText, { text: 'שירו ⁨1–3–5⁩ למעלה' }))).toBe('שירו <bdi dir="ltr">1–\u20603–\u20605</bdi> למעלה'); // a pattern never breaks in the middle: a word joiner after each dash (2026-12-21)
  });
});

describe('S2: Latin words, ranges and lists on the content screens', () => {
  it('every area definition (the skill map, the area page) of every course', () => {
    const bad: string[] = [];
    for (const [course, areas] of Object.entries(AREA_MAP)) for (const a of areas) bad.push(...problems(`${course}:${a.id}`, renderToStaticMarkup(h(HeText, { text: a.def.he, lang: 'he' }))));
    expect(bad).toEqual([]);
  });
  it('every lesson title and takeaway (Lessons list)', () => {
    const bad: string[] = [];
    expect(Object.keys(MINI_LESSONS).length).toBeGreaterThan(100);
    for (const l of Object.values(MINI_LESSONS)) {
      bad.push(...problems(`${l.id} title`, renderToStaticMarkup(h(HeText, { text: l.title.he, lang: 'he' }))));
      bad.push(...problems(`${l.id} takeaway`, renderToStaticMarkup(h(HeText, { text: l.takeaway.he, lang: 'he' }))));
    }
    expect(bad).toEqual([]);
  });
  it('the MIDI hint and the drills blurb', () => {
    expect(problems('midi', renderToStaticMarkup(h(HeText, { text: 'חברו מקלדת MIDI לניתוח המלא (עוצמה, ידיים, לגאטו).', lang: 'he' })))).toEqual([]);
    expect(renderToStaticMarkup(h(HeText, { text: 'חברו מקלדת MIDI', lang: 'he' }))).toContain('<bdi dir="ltr">MIDI</bdi>');
    expect(renderToStaticMarkup(h(HeText, { text: 'MIDI keyboard', lang: 'en' }))).toBe('MIDI keyboard');
  });
  it('every piano step title: no range or Latin word outside an isolate', () => {
    const bad: string[] = [];
    for (const f of families('piano')) for (const l of f.levels) bad.push(...problems(l.id, renderToStaticMarkup(h(LevelTitle, { l, lang: 'he' }))).filter((p) => !/Latin word/.test(p) || /\d–\d/.test(p)));
    expect(bad).toEqual([]);
  });
  it('isoRuns is idempotent on a rendered title', () => {
    const once = isoRuns('אקורדי סאס ו־maj7♯5');
    expect(isoRuns(once)).toBe(once);
  });
});
