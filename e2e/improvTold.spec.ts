// Played run 2026-12-23: after a clean improvisation take the line said "Another passage" and the same chart came; and "A little
// slower" stood under a take line that kept the old tempo. Two takes in real time on the stub keyboard: one by its rules, one of
// notes outside them. What the line says, what the take line shows and what the next take is are one.
import { expect, test, type Page } from '@playwright/test';
import { openTake } from './wideTake';

const SHOT = process.env.SHOT_DIR;
test.use({ ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });
const plain = (s: string) => s.replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ');

/** One take: quarters on the chords' chord tones where the stage plays (`by`), else notes a half step off. */
const play = (page: Page, by: boolean, key = 0) =>
  page.evaluate(async ({ by, key }) => {
    type Take = { zero: number; bpm: number; id: number; itemId: string };
    const w = window as unknown as { __takeNow?: Take; __lastZero?: number };
    const was = w.__lastZero ?? 0;
    const w0 = performance.now();
    while (!((w.__takeNow?.zero ?? 0) > was) && performance.now() - w0 < 40_000) await new Promise((x) => setTimeout(x, 10));
    const { zero, bpm } = w.__takeNow!;
    w.__lastZero = zero;
    const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const G = await imp('/src/engine/drills/generate.ts');
    const P = await imp('/src/engine/drills/plan.ts');
    const level = G.catalog().flatMap((f: { levels: { id: string }[] }) => f.levels).find((l: { id: string }) => l.id === 'k-istage-1');
    const d = P.levelDrills(level, 'fifths-up').find((x: { spec: { key: number; minor?: boolean } }) => x.spec.key === key && !x.spec.minor);
    const g = d.goal.stage;
    const rest = d.goal.playRest;
    const acc = await navigator.requestMIDIAccess();
    const input = [...acc.inputs.values()][0] as unknown as { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
    const chart = [...document.querySelectorAll('.impro .tx-live .sv-chord, .impro .tx-live [data-chord]')].map((e) => e.textContent ?? '').join(' ');
    for (let b = 0; b < d.beats; b++) {
      const bar = Math.floor(b / d.meter);
      if (by && rest && bar % (rest.play + rest.rest) >= rest.play) continue;
      const sc = g.scales.find((s: { at: number; beats: number }) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6);
      const pcs: number[] = by ? sc.cts : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((x) => !sc.pcs.includes(x));
      const p = 60 + pcs[b % pcs.length];
      const at = zero + (b * 60000) / bpm;
      while (performance.now() < at) await new Promise((x) => setTimeout(x, 3));
      input.onmidimessage?.({ data: new Uint8Array([0x90, p, 80]), timeStamp: at });
      setTimeout(() => input.onmidimessage?.({ data: new Uint8Array([0x80, p, 0]), timeStamp: at + 48_000 / bpm }), 48_000 / bpm);
    }
    return { bpm, chart };
  }, { by, key });

for (const lang of ['en', 'he'] as const)
  test(`improvisation: the line, the take line and the next take agree (${lang})`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1280, height: 720 });
    await openTake(page, { family: 'k-istage', level: 'k-istage-1', key: 'C', handsFree: true }, lang);
    await page.locator('[data-brief-ready], [data-drill-play]').first().click();
    let was: { bpm: number; chart: string } | null = null;
    let told: { line: string; head: number } | null = null;
    const slower = lang === 'he' ? /לאט יותר/ : /slower/i;
    for (const by of [true, false, false]) {
      const t = await play(page, by);
      if (told && was) {
        console.log(`TOLD|${lang}|"${told.line}"|take line ${told.head}|played ${was.bpm} -> ${t.bpm}|same chart ${t.chart === was.chart}`);
        expect.soft(told.head, `"${told.line}": the strip's Next shows the next take's tempo`).toBe(Math.round(t.bpm));
        if (slower.test(told.line)) expect.soft(t.bpm).toBeLessThan(was.bpm);
        if (t.chart === was.chart) expect.soft(told.line).not.toMatch(/Another passage|קטע נוסף/);
      }
      was = t;
      const toast = page.locator('[data-res-on] [data-result-line]');
      await toast.waitFor({ timeout: 40_000 });
      told = { line: plain(await page.locator('[data-res-on] > .k-res').innerText()), head: Number(plain(await page.locator('[data-result-ask]').innerText()).match(/(\d{2,3})/)?.[1] ?? 0) };
      if (SHOT) await page.screenshot({ path: `${SHOT}/told-${lang}-${by ? 'clean' : 'not'}-${was.bpm}.png` });
    }
  });

// Owner rule: a clean take climbs, every one of them. Played 2026-12-23: a stage that stays on one exercise stood at 86, 86, 86 and
// climbed after the third clean take. The list's last key stays: three clean takes, each faster than the one before.
for (const lang of ['en', 'he'] as const)
  test(`improvisation that stays on one exercise climbs after every clean take (${lang})`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1371, height: 738 });
    await openTake(page, { family: 'k-istage', level: 'k-istage-1', key: 'F♯|G♭', handsFree: true }, lang);
    await page.locator('[data-brief-ready], [data-drill-play]').first().click();
    const at: number[] = [];
    for (let n = 0; n < 3; n++) {
      at.push((await play(page, true, 6)).bpm);
      const toast = page.locator('[data-hf-toast-line="1"] .k-toast-l');
      await toast.waitFor({ timeout: 40_000 });
      const line = plain(await toast.innerText());
      const head = Number(plain(await page.locator('[data-take-line="hf"]').innerText()).match(/(\d{2,3})/)?.[1] ?? 0);
      console.log(`CLIMB|${lang}|played ${at.join(', ')}|"${line}"|take line ${head}`);
      expect(head, `"${line}": the next take is faster`).toBeGreaterThan(at[n]);
      if (n) expect(at[n]).toBeGreaterThan(at[n - 1]);
      if (SHOT && !n) await page.screenshot({ path: `${SHOT}/climb-${lang}.png` });
      await toast.waitFor({ state: 'detached', timeout: 40_000 }).catch(() => {});
    }
  });
