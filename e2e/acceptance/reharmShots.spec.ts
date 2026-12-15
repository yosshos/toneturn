import { test } from '@playwright/test';
import { boot, seed, takeNow, type TakeInfo } from './kit';

// SPEC-REHARM v2 screenshots (docs/reharm-shots/, never committed): a rule take (rb-root, the first rule) with the
// chords played under the melody (diatonic triads on the melody note; one chromatic) — then its feedback: the rule, the chord read per
// bar, the legend. Run: ACC_PORT=5291 npx playwright test -c e2e/acceptance/acceptance.config.ts reharmShots
const OUT = 'docs/reharm-shots';

for (const lang of ['en', 'he'] as const)
  for (const w of [390, 1280])
    test(`reharm take ${lang} ${w}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: w === 390 ? 844 : 900 });
      await boot(page);
      await seed(page, { lang, talk: false });
      await page.goto('/?unlock=all#/drills');
      await page.locator('[data-drills="hub"]').waitFor({ timeout: 60_000 });
      await page.locator('[data-topic="all"]').click().catch(() => {});
      const card = page.locator('[data-family-levels="k-rbr"]').first();
      await card.click();
      await page.locator('[data-drills="family"]').waitFor();
      if (w === 390) await page.screenshot({ path: `${OUT}/family-${lang}-${w}.png` });
      await page.locator('[data-coach-open="k-rbr"]').click().catch(async () => page.locator('[data-level="k-rbr-1"], [data-step="k-rbr-1"]').first().click());
      // the session page: Start, then the brief's own start (if any)
      await page.getByRole('button', { name: /Start|מתחילים/ }).last().click({ timeout: 15_000 }).catch(() => {});
      const go = page.locator('[data-brief-go], [data-coach-go], [data-take-start]').first();
      if (await go.isVisible({ timeout: 6000 }).catch(() => false)) await go.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${OUT}/take-${lang}-${w}.png` });
      let info: TakeInfo | null = null;
      for (let i = 0; i < 400; i++) {
        info = await takeNow(page);
        if (info && !info.ended && (info.kind === 'free' || info.zero !== null)) break;
        const pend = await page.evaluate(() => !!(window as unknown as { __ttPending?: unknown }).__ttPending);
        if (pend) break;
        await page.waitForTimeout(50);
      }
      // play: for each melody note, a major triad rooted on it (the rule kept), the 2nd slot's chord a tone off (broken)
      await page.evaluate(async (info) => {
        const w = window as unknown as { __ttPending?: { at: number; notes: { pitch: number; beat: number; due?: number }[] }; __midiIn: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } };
        const notes = (info?.notes ?? w.__ttPending?.notes ?? []) as { pitch: number; beat: number; due?: number; dur?: number }[];
        const send = (d: number[], ts: number) => w.__midiIn.onmidimessage?.({ data: new Uint8Array(d), timeStamp: ts });
        const timed = info && info.kind === 'timed' && info.zero !== null;
        if (!timed && w.__ttPending) await new Promise((r) => setTimeout(r, Math.max(0, w.__ttPending!.at + 2700 - performance.now())));
        let t = performance.now() + 300;
        const evs: { at: number; d: number[] }[] = [];
        notes.forEach((n, i) => {
          // the diatonic triad on the melody note in C (rb-root: the melody is the root of a chord of the key); slot 2 a
          // augmented triad (never a chord of a major key) so one bar shows the broken mark
          const pc = n.pitch % 12;
          const r = n.pitch - 24;
          const third = i === 1 ? 4 : [2, 4, 9, 11].includes(pc) ? 3 : 4;
          const fifth = i === 1 ? 8 : pc === 11 ? 6 : 7;
          const chord = [r, r + third, r + fifth, n.pitch];
          const on = timed ? info!.zero! + (n.due ?? 0) + info!.latencyMs : (t += 900);
          for (const p of chord) evs.push({ at: on, d: [0x90, p, 76] }, { at: on + 600, d: [0x80, p, 0] });
        });
        evs.sort((a, b) => a.at - b.at);
        for (const e of evs) {
          const wt = e.at - performance.now();
          if (wt > 2) await new Promise((r) => setTimeout(r, wt));
          send(e.d, e.at);
        }
      }, info);
      await page.locator('[data-rbr-row]').first().waitFor({ timeout: 30_000 }).catch(() => {});
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${OUT}/result-${lang}-${w}.png` });
    });

// the skill map's Harmony row (Build, Connect, Reharm)
for (const lang of ['en', 'he'] as const)
  test(`reharm skill map ${lang} 390`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await boot(page);
    await seed(page, { lang, talk: false });
    await page.goto('/?unlock=all#/skills');
    await page.waitForTimeout(4000);
    const h = page.getByText(/^(Harmony|הרמוניה)/).first();
    await h.scrollIntoViewIfNeeded().catch(() => {});
    await h.click().catch(() => {});
    await page.waitForTimeout(1200);
    await page.getByText(/^(Reharm|הרמון מחדש)/).first().scrollIntoViewIfNeeded().catch(() => {});
    await page.screenshot({ path: `${OUT}/skills-${lang}-390.png` });
  });
