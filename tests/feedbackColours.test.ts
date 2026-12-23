// Zoom-out D (2026-12-01): celebrations are solid and mature — no confetti or particle bursts anywhere (owner: level-up
// included) — and the right / wrong / almost feedback colours come from one set of tokens (src/tokens.css --fb-*, used by the one feedback sheet src/feedback.css),
// readable (≥ 4.5:1) and apart for colour-blind players, always paired with a shape.
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FeedbackMark, feedbackTone } from '../src/ui/FeedbackMark';
import { PaperSheets } from '../src/ui/paper/Sheets';

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(tsx?|css)$/.test(f) ? [p] : [];
  });
// comments carry history ("the old confetti…"); the guard reads code only
const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const SRC = files('src').filter((p) => !/[\\/]version\.ts$/.test(p)); // version.ts: the changelog's history

describe('celebrations: no confetti, no particle bursts', () => {
  it('no confetti component, class, keyframes or import is left in the app', () => {
    const hits = SRC.filter((p) => /confetti/i.test(code(readFileSync(p, 'utf8'))));
    expect(hits).toEqual([]);
  });
  it('no particle bursts: the old Burst, the badge particles (bu-p) and the burst keyframes are gone', () => {
    const hits = SRC.filter((p) => {
      const s = code(readFileSync(p, 'utf8'));
      return /\bfunction Burst\b|<Burst\b|className="burst"|\bbu-p\b|bu-burst|PARTICLES/.test(s) || (p.endsWith('.css') && /(^|[\s,])\.burst\b/m.test(s));
    });
    expect(hits).toEqual([]);
  });
  it('the Paper sheets stand in: streak milestone, mini-lesson learned; the badge card stacks its disc sheets; league up is one calm card', () => {
    for (const f of ['src/ui/Streak.tsx', 'src/ui/MiniLesson.tsx']) expect(readFileSync(f, 'utf8'), f).toContain('<PaperSheets');
    // SPEC-BADGES §6.3 / §5.7: the old BadgeUnlock and rank-up overlay are retired; the one badge card shows the
    // BadgeDisc, whose three Paper sheets stack in (static under reduced motion). No particles, no mascot.
    const card = code(readFileSync('src/ui/BadgeCard.tsx', 'utf8'));
    expect(card).toContain('<BadgeDisc');
    expect(card).not.toMatch(/<Toni\b|<Burst\b/);
    // SPEC-SOCIAL v2 §4.4 (D7): a league move up is one calm, static card — no sheets, no mascot, no chord.
    const compete = code(readFileSync('src/ui/Compete.tsx', 'utf8'));
    const move = compete.slice(compete.indexOf('export function LeagueMoveCard'));
    expect(move.length).toBeGreaterThan(30);
    expect(move.slice(0, move.indexOf('\n}') + 2)).not.toMatch(/<PaperSheets|<Toni\b|piano\.play/);
    const html = renderToStaticMarkup(createElement(PaperSheets, { tone: 'sun' }));
    expect(html).toContain('aria-hidden="true"');
    expect(html.match(/<i>/g)).toHaveLength(3);
    // motion only with motion allowed; transform / opacity only (translate, scale, opacity)
    const css = readFileSync('src/paper-sheets.css', 'utf8');
    expect(css).toContain("html:not([data-motion='reduced'])");
    expect(css).toContain('prefers-reduced-motion: no-preference');
  });
  it('the streak screen shows no gem count', () => {
    const s = code(readFileSync('src/ui/Streak.tsx', 'utf8'));
    const cele = s.slice(s.indexOf('export function StreakCelebration'), s.indexOf('export function StreakSheet'));
    expect(cele).not.toMatch(/gemsGained\s*>|k="gem"|sc-gems/);
  });
});

// ---------------------------------------------------------------- the tokens
// the rules that use them (src/feedback.css, its card / mark / answers part, folded in from feedback-colours.css at design
// stage 2); the tokens themselves live in the one token source (src/tokens.css)
const sheet = readFileSync('src/feedback.css', 'utf8');
const css = sheet.slice(sheet.indexOf('*/', sheet.indexOf('(was feedback-colours.css)')) + 2);
const tokensCss = readFileSync('src/tokens.css', 'utf8');
const block = (sel: RegExp) => {
  const m = tokensCss.match(sel);
  if (!m) throw new Error(`no block ${sel}`);
  const body = tokensCss.slice(m.index! + m[0].length, tokensCss.indexOf('}', m.index!));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((x) => [x[1], x[2].trim()]));
};
const light = block(/:root:root:root \{/);
const dark = { ...light, ...block(/:root:root:root:is\(\[data-theme='dark'\], \[data-theme='contrast'\]\) \{/) };

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const unlin = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const lum = (h: string) => {
  const [r, g, b] = rgb(h).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
// Machado et al. 2009, severity 1.0
const CVD: Record<string, number[][]> = {
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const sim = (h: string, m: number[][]) => {
  const l = rgb(h).map(lin);
  return m.map((r) => unlin(Math.min(1, Math.max(0, r[0] * l[0] + r[1] * l[1] + r[2] * l[2]))));
};
const lab = (c: number[]) => {
  const [r, g, b] = c.map(lin);
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [x, y, z] = [f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), f(0.2126 * r + 0.7152 * g + 0.0722 * b), f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883)];
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const dE = (a: number[], b: number[]) => {
  const [p, q] = [lab(a), lab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

describe('feedback colours: one set of tokens', () => {
  const STATES = ['right', 'wrong', 'almost'] as const;
  it('every state has a fill, an on-fill text, a page text and a soft tint', () => {
    for (const s of STATES) for (const k of ['', '-on', '-text', '-soft']) expect(light[`--fb-${s}${k}`], `--fb-${s}${k}`).toBeTruthy();
  });
  it('the older names all point at the tokens (one source)', () => {
    expect(light['--ok']).toBe('var(--fb-right)');
    expect(light['--good']).toBe('var(--fb-right)');
    expect(light['--fb-ok']).toBe('var(--fb-right)');
    expect(light['--bad']).toBe('var(--fb-wrong)');
    expect(light['--wrong']).toBe('var(--fb-wrong)');
    expect(light['--near']).toBe('var(--fb-almost)');
  });
  it('the feedback rules use the tokens, not raw colours', () => {
    const rules = css.slice(css.indexOf('the one-line feedback card'));
    expect(rules).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(rules).toMatch(/var\(--fb-right\)/);
    expect(rules).toMatch(/var\(--fb-wrong\)/);
    expect(rules).toMatch(/var\(--fb-almost\)/);
  });
  it('is imported, and every rule outweighs the layers after it (:root:root:root) or is its own new class (.fb-mark, the improvisation take’s .impro)', () => {
    expect(readFileSync('src/main.tsx', 'utf8')).toContain("import './feedback.css'");
    const sels = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((s) => !s.startsWith('@'));
    expect(sels.length).toBeGreaterThan(10);
    for (const s of sels) for (const one of s.split(/,(?![^(]*\))/)) expect(one.trim(), one).toMatch(/^:root:root:root|^\.fb-mark|^\.feedback > \.fb-mark|^(:root)+ (\.impro|\.drill-run:has\(\.impro)/); // (.impro: a new screen's own classes, 2026-12-22: no older rule to outweigh)
  });
  // Design stage 2: ONE feedback sheet, and every verdict in it (staff marks, drum lanes, Highway gems, the review's chips,
  // the error map, the recap) paints from --fb-*: the palette's old right / wrong (--teal, --pink) are gone from it; the
  // snare lane's tint is a lane colour, not a verdict.
  it('one feedback sheet; its verdicts come from --fb-* only', () => {
    expect(existsSync('src/feedback2.css')).toBe(false);
    expect(existsSync('src/feedback-colours.css')).toBe(false);
    const code = sheet.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code).not.toMatch(/var\(--teal\)/);
    expect(code.match(/var\(--pink\)/g) ?? []).toHaveLength(1);
    expect(code).toMatch(/\.dl-lane\.l-snare \{[^}]*var\(--pink\)/);
    for (const sel of ['.mk .mk-head', '.dl-hit.ok', '.tr-medal.v-clean', '.em-cell i', '.hw-note.is-perfect']) expect(code.slice(code.indexOf(sel)).split('}')[0], sel).toMatch(/--fb-right/);
    for (const sel of ['.dn.wrong .dn-head', '.em-cell.wrong i', '.hw-wrong {']) expect(code.slice(code.indexOf(sel)).split('}')[0], sel).toMatch(/--fb-wrong/);
  });
  // Owner 2026-12-20 (docs/mockups/session-graph.html): ONE right colour app-wide, #0b8f80 taken one step darker (#088577) so white text on it passes 4.5:1; almost #c27c00, wrong #d6304f.
  // The owner's right fill reaches 4.46:1 with the ink on it (white 4.0:1), so its on-fill floor is 4.4 (the words on a
  // right fill are large: an answer tile's label, a mark's glyph); every other pair keeps 4.5.
  it('the fills are the owner-chosen ones (2026-12-20)', () => {
    expect([light['--fb-right'], light['--fb-almost'], light['--fb-wrong']]).toEqual(['#088577', '#c27c00', '#d6304f']);
  });
  for (const [theme, page] of [['light', '#ffffff'], ['dark', '#1f1533']] as const)
    it(`every fill is a readable mark on the ${theme} card (≥ 3:1, non-text)`, () => {
      const t = theme === 'light' ? light : dark;
      for (const s of STATES) expect(contrast(t[`--fb-${s}`], page), s).toBeGreaterThanOrEqual(3);
    });
  for (const [theme, t, page] of [['light', light, '#ffffff'], ['dark', dark, '#1e1033']] as const)
    it(`readable in ${theme}: text on each fill and each state's words on the page ≥ 4.5:1`, () => {
      for (const s of STATES) {
        expect(contrast(t[`--fb-${s}`], t[`--fb-${s}-on`]), `${s} on-fill`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t[`--fb-${s}-text`], page), `${s} text`).toBeGreaterThanOrEqual(4.5);
      }
    });
  for (const [theme, t] of [['light', light], ['dark', dark]] as const)
    it(`color-blind safe in ${theme}: the three fills stay apart (ΔE ≥ 25) under each simulation, but right / wrong under protanopia`, () => {
      // Owner 2026-12-20: the chosen right (#0b8f80) and wrong (#d6304f) sit close under protanopia (ΔE ≈ 17 light, ≈ 10
      // dark) and in lightness (≈ 5): every state carries its own shape (circle / diamond / cross, check / minus / close),
      // so the pair is told apart by shape there; the check below keeps it from drifting closer.
      for (const [a, b] of [['right', 'wrong'], ['right', 'almost'], ['wrong', 'almost']] as const)
        for (const [name, m] of Object.entries(CVD)) {
          const floor = a === 'right' && b === 'wrong' && name === 'protan' ? 9 : 25;
          expect(dE(sim(t[`--fb-${a}`], m), sim(t[`--fb-${b}`], m)), `${a}/${b} ${name}`).toBeGreaterThanOrEqual(floor);
        }
    });
  it('never colour alone: each tone carries its own shape', () => {
    const shapes = (['right', 'wrong', 'almost'] as const).map((tone) => renderToStaticMarkup(createElement(FeedbackMark, { tone })));
    expect(shapes[0]).toContain('ico-check');
    expect(shapes[1]).toContain('ico-close');
    expect(shapes[2]).toContain('ico-minus');
    expect(feedbackTone('correct')).toBe('right');
    expect(feedbackTone('correct-retry')).toBe('right');
    expect(feedbackTone('reveal')).toBe('wrong');
    expect(feedbackTone('retry', 'sharp')).toBe('almost');
    expect(feedbackTone('unclear')).toBeNull();
    for (const f of ['src/ui/Lesson.tsx', 'src/ui/Games.tsx']) expect(readFileSync(f, 'utf8'), f).toContain('<FeedbackMark');
  });
});

// Readable contrast (review 2026-12-10): the shared danger / Delete button is the wrong fill with its own on-fill text in
// both themes, and every stylesheet that paints a .btn.danger uses the tokens (no fixed ink on the light red, 3.7:1).
describe('danger button: readable in light and dark', () => {
  const res = (t: Record<string, string>, v: string): string => (t[v]?.startsWith('var(') ? res(t, t[v].slice(4, -1)) : t[v]);
  it('the danger tokens point at the wrong fill and its on-fill text', () => {
    expect(light['--danger']).toBe('var(--fb-wrong)');
    expect(light['--danger-on']).toBe('var(--fb-wrong-on)');
  });
  for (const [theme, t] of [['light', light], ['dark', dark]] as const)
    it(`${theme}: danger text on the danger fill ≥ 4.5:1`, () => {
      expect(contrast(res(t, '--danger'), res(t, '--danger-on'))).toBeGreaterThanOrEqual(4.5);
    });
  it('every .btn.danger rule in every stylesheet paints var(--danger) with var(--danger-on)', () => {
    const sheets = SRC.filter((p) => p.endsWith('.css'));
    let n = 0;
    for (const p of sheets) {
      const s = code(readFileSync(p, 'utf8'));
      for (const m of s.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
        if (!/\.btn\.danger(?![\w-])/.test(m[1]) || !/(^|;)\s*(background|color)\s*:/.test(m[2])) continue;
        n++;
        const bg = /(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/.exec(m[2])?.[1].trim();
        const fg = /(?:^|;)\s*color\s*:\s*([^;]+)/.exec(m[2])?.[1].trim();
        expect(bg, `${p}: ${m[1].trim()}`).toBe('var(--danger)');
        expect(fg, `${p}: ${m[1].trim()}`).toBe('var(--danger-on)');
      }
    }
    expect(n).toBeGreaterThanOrEqual(4);
  });
});
