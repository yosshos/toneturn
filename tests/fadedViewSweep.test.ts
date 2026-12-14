// Owner 2026-12-14 (the "Rhythm only" fade): in By key C major stage 6 the rhythm-only view drew stand-in pitches (B4 /
// D3) on a real grand staff with fingerings; the owner played them and was graded wrong. The rules, swept over every
// fadeable item of every instrument:
//   1. the rhythm-only view is ONE percussion line — no clef, no key signature, no fingering, no pitch named;
//   2. every faded view (rhythm, name, none) says the task in one line ("Play from memory: … · rhythm shown"), English
//      and Hebrew, the item's name in its own isolate in Hebrew — and the take's brief says the same (memory mode);
//   3. the fade gate is in channelPlan.test.ts (a take above the closed tempo reads the full notation).
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { fadeable, rhythmDrill } from '../src/engine/channelPlan';
import { MEMORY_PLAY, MEMORY_SHOWN, memoryWhat, taskBriefOf, type MemoryFade } from '../src/engine/drills/taskBrief';
import { FadedScore } from '../src/ui/FadedScore';
import { DrillStaff } from '../src/ui/DrillTake';
import type { Drill } from '../src/engine/drills/types';

const INSTS = ['piano', 'guitar', 'bass', 'voice', 'drums'] as const;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

function fadeableDrills(): Drill[] {
  const out: Drill[] = [];
  const seen = new Set<string>();
  for (const inst of INSTS)
    for (const f of families(inst as never))
      for (const lv of f.levels)
        lv.specs.forEach((_, k) => {
          let d: Drill | undefined;
          try {
            d = specDrills(lv, k, 'fifths-up')[0];
          } catch {
            d = undefined;
          }
          if (!d || seen.has(d.itemId) || !fadeable(d)) return;
          seen.add(d.itemId);
          out.push(d);
        });
  return out;
}

const FADES: MemoryFade[] = ['rhythm', 'name', 'none'];
const render = (d: Drill, fade: MemoryFade, lang: 'en' | 'he') =>
  renderToStaticMarkup(
    createElement(FadedScore, {
      drill: d, fade, byEar: false, shown: false, onShow: () => {}, beat: -1, lang, bpm: 80, autoListen: false,
      full: createElement('span', null, 'FULL-SCORE'),
      rhythm: createElement(DrillStaff, { drill: rhythmDrill(d), rhythmOnly: true, fingering: true, lang }),
    }),
  );

describe('every faded view', () => {
  const all = fadeableDrills();
  it('sweeps a real breadth of fadeable items', () => {
    expect(all.length).toBeGreaterThan(100);
  });

  it('carries the one-line instruction, en and he (the item name isolated, never a list in one isolate), never the full score', () => {
    const bad: string[] = [];
    for (const d of all)
      for (const fade of FADES)
        for (const lang of ['en', 'he'] as const) {
          const h = render(d, fade, lang);
          const at = `${d.itemId} ${fade} ${lang}`;
          if (!h.includes(`data-fade-instr="${fade}"`)) bad.push(`${at}: no instruction`);
          if (!h.includes(esc(MEMORY_PLAY[lang])) || !h.includes(esc(MEMORY_SHOWN[fade][lang]))) bad.push(`${at}: instruction words`);
          if (lang === 'he' ? !h.includes(d.title.he.split(' · ').map((x) => `<bdi>${esc(x)}</bdi>`).join(' · ')) : !h.includes(esc(d.title.en))) bad.push(`${at}: the item's name`);
          // no isolate holds a list (a ' · ' or ', ' list inside one <bdi>)
          if (/<bdi>[^<]* · [^<]*<\/bdi>/.test(h)) bad.push(`${at}: an isolate holds a list`);
          if (h.includes('FULL-SCORE')) bad.push(`${at}: full score shown`);
          if (/\p{Emoji_Presentation}/u.test(h)) bad.push(`${at}: emoji`);
        }
    expect(bad.slice(0, 20)).toEqual([]);
  }, 120_000);

  it('the rhythm-only view is the percussion line: no clef, no key, no fingering, no pitch named', () => {
    const bad: string[] = [];
    for (const d of all.slice(0, 80))
      for (const lang of ['en', 'he'] as const) {
        const h = render(d, 'rhythm', lang);
        const at = `${d.itemId} ${lang}`;
        if (!h.includes('data-perc="1"')) bad.push(`${at}: not the percussion line`);
        // a pitch (b/4, d/3, f#/5) or a clef named anywhere in the view
        if (/aria-label="[^"]*\b[a-g](#|b|n)?\/\d/.test(h) || /staff-fallback/.test(h)) bad.push(`${at}: a pitch is named`);
        if (/data-clef="(bass|tenor)"/.test(h)) bad.push(`${at}: a pitched clef`);
      }
    expect(bad.slice(0, 20)).toEqual([]);
    // the C major scale (the owner's case): one line, one place on it, no key, no finger numbers
    const cMaj = all.find((d) => d.spec.family === 'scales' && d.spec.key === 0) ?? all[0];
    const r = rhythmDrill(cMaj);
    expect(new Set(r.notes.map((n) => n.pitch)).size).toBe(1);
    expect(r.notes.some((n) => n.finger)).toBe(false);
    expect(r.keySig).toBe('C');
  });

  it('the take brief says the same task in memory mode', () => {
    const d = all[0];
    for (const fade of FADES) {
      const b = taskBriefOf(d, { mode: 'memory', fade });
      expect(b.mode).toBe('memory');
      expect(b.what).toEqual(memoryWhat(fade, d.title));
      // a coach stage keeps its own line 1 and says the faded view on line 2
      const s = taskBriefOf(d, { mode: 'memory', fade, stage: { code: 'x', what: { en: 'Stage', he: 'שלב' } } });
      expect(s.how.en).toContain(MEMORY_SHOWN[fade].en);
      expect(s.how.he).toContain(MEMORY_SHOWN[fade].he);
    }
    // a memory take is its own task kind (the brief opens when the notation fades)
    expect(taskBriefOf(d, { mode: 'memory', fade: 'rhythm' }).kind).not.toBe(taskBriefOf(d).kind);
  });
});
