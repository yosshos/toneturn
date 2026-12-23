// Owner 2026-12-23 (a played run of 0.262): between two improvisation takes the sheet and the keyboard went away for 2.6 s and one
// line stood on an empty page. The take screen stays — the sheet with what was played and its two colours, the keyboard — in the
// same place and size, under the result line, until the next take. And the ready screen fits (1280x720): Ready in view,
// nothing scrolls, the bars' words and chord names large enough for the music stand. Played in real time on the stub keyboard.
import { expect, test, type Page } from '@playwright/test';
import { openTake } from './wideTake';

const SHOT = process.env.SHOT_DIR;
interface Frame { t: number; toast: string; line: string; impro: string; sheet: string; keys: string; notes: number; red: number; taking: boolean }
const watch = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __b: Frame[] };
    type Frame = { t: number; toast: string; line: string; impro: string; sheet: string; keys: string; notes: number; red: number; taking: boolean };
    w.__b = [];
    const at = (s: string) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && r.width ? `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}` : ''; };
    const f = () => {
      const x = { t: performance.now(), toast: document.querySelector<HTMLElement>('[data-hf-toast-line="1"] .k-toast-l')?.innerText ?? '', line: at('.k-take-line'), impro: at('.impro'), sheet: at('.impro .tx-live .score-inner > div > svg'), keys: at('.impro-hands .keys-pad'), notes: document.querySelectorAll('.impro .tx-live .vf-notehead').length, red: document.querySelectorAll('.impro .tx-live .tx-ring').length, taking: !!document.querySelector('.drill-take[data-take-phase]:not([data-take-phase="ready"])') };
      const l = w.__b.at(-1);
      if (!l || JSON.stringify({ ...l, t: 0 }) !== JSON.stringify({ ...x, t: 0 })) w.__b.push(x);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });

/** What the ready screen measures. */
const ready = (page: Page) =>
  page.evaluate(() => {
    const px = (s: string) => [...document.querySelectorAll<SVGTextElement>(s)].filter((e) => e.getClientRects().length).map((e) => { const svg = e.ownerSVGElement!; return parseFloat(getComputedStyle(e).fontSize) * (svg.getBoundingClientRect().width / svg.viewBox.baseVal.width); });
    const b = [...document.querySelectorAll<HTMLElement>('[data-brief-ready], [data-drill-play]')].filter((e) => e.getClientRects().length)[0]?.getBoundingClientRect();
    return { word: Math.round(Math.min(...px('.impro .tx-live .tx-role text')) * 10) / 10, chord: Math.round(Math.min(...px('.impro .tx-live [data-chord] text, .impro .tx-live .sv-chord')) * 10) / 10, scroll: document.scrollingElement!.scrollHeight - innerHeight, ready: b ? Math.round(innerHeight - b.bottom) : null, sideways: document.documentElement.scrollWidth - innerWidth };
  });

for (const lang of ['en', 'he'] as const)
  for (const [w, h] of [[1280, 720], [390, 844]] as const)
    for (const level of ['k-istage-1', 'k-istage-9'])
      test(`improvisation ${level}: the ready screen fits; the sheet stays between two takes (${lang} ${w}x${h})`, async ({ page }) => {
        test.setTimeout(260_000);
        const shot = (n: string) => (SHOT ? page.screenshot({ path: `${SHOT}/3-${level}-${lang}-${w}-${n}.png` }) : null);
        await page.setViewportSize({ width: w, height: h });
        await openTake(page, { family: 'k-istage', level, handsFree: true }, lang);
        const r = await ready(page);
        console.log(`READY|${level}|${lang}|${w}x${h}|${JSON.stringify(r)}`);
        await shot('ready');
        // (a phone's ready screen is longer than its window: a list of its own, reported 2026-12-23)
        if (w >= 1024) {
          expect.soft(r.ready, 'Ready is whole in view').toBeGreaterThanOrEqual(0);
          expect.soft(r.scroll, 'the page does not scroll').toBeLessThanOrEqual(1);
          expect.soft(r.word, 'the bars’ words').toBeGreaterThanOrEqual(13);
          expect.soft(r.chord, 'the chord names').toBeGreaterThanOrEqual(15);
        }
        await watch(page);
        await page.locator('[data-brief-ready], [data-drill-play]').first().click();
        // a note on every beat, rests too (so the take breaks a rule), every fourth one far from the chord
        await page.evaluate(async () => {
          const w = window as unknown as { __takeNow?: { zero: number; bpm: number } };
          const was = performance.now();
          while (!((w.__takeNow?.zero ?? 0) > was - 100) && performance.now() - was < 30_000) await new Promise((x) => setTimeout(x, 20));
          const { zero, bpm } = w.__takeNow!;
          const acc = await navigator.requestMIDIAccess();
          const input = [...acc.inputs.values()][0] as unknown as { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
          const P = [60, 64, 67, 73, 67, 64, 60, 72];
          for (let i = 0; i < 400; i++) {
            const at = zero + (i * 60000) / bpm;
            while (performance.now() < at) await new Promise((x) => setTimeout(x, 4));
            if (document.querySelector('[data-hf-toast-line="1"]')) return;
            input.onmidimessage?.({ data: new Uint8Array([0x90, P[i % 8], 80]), timeStamp: at });
            setTimeout(() => input.onmidimessage?.({ data: new Uint8Array([0x80, P[i % 8], 0]), timeStamp: at + 300 }), 300);
            if (i === 9) (window as unknown as { __mid?: number }).__mid = 1;
          }
        });
        await page.locator('[data-hf-toast-line="1"] .k-toast-l').waitFor({ timeout: 90_000 });
        await page.waitForTimeout(500);
        await shot('between');
        await page.locator('[data-hf-toast-line="1"] .k-toast-l').waitFor({ state: 'detached', timeout: 30_000 });
        await page.waitForTimeout(1200);
        await shot('next');
        const f = await page.evaluate(() => (window as unknown as { __b: Frame[] }).__b);
        const a = f.findIndex((x) => x.toast);
        const z = f.findIndex((x, i) => i > a && !x.toast);
        const held = f.slice(a, z);
        const last = f[a - 1];
        console.log(`BETWEEN|${level}|${lang}|${w}x${h}|${((f[z].t - f[a].t) / 1000).toFixed(2)} s|"${f[a].toast}"|take line ${last.line} box ${last.impro} ${last.sheet} keys ${last.keys} notes ${last.notes}|held ${[...new Set(held.map((x) => `line ${x.line} box ${x.impro} ${x.sheet} keys ${x.keys} notes ${x.notes} red ${x.red}`))].join(' → ')}|next ${[...new Set(f.slice(z).map((x) => `${x.sheet}${x.taking ? ' taking' : ''}`))].join(' → ')}`);
        expect.soft(f[z].t - f[a].t, 'the line can be read').toBeGreaterThanOrEqual(2400);
        expect.soft(held.every((x) => x.sheet && x.keys), 'the sheet and the keyboard are there all the time').toBe(true);
        expect.soft([...new Set(held.map((x) => x.keys))], 'the keyboard stands where it stood in the take').toEqual([last.keys]);
        expect.soft([...new Set(held.map((x) => x.sheet))], 'the sheet stands where it stood in the take').toEqual([last.sheet]);
        expect.soft(held.at(-1)!.notes, 'what was played stays on it').toBeGreaterThan(0);
      });
