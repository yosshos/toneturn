// SPEC-EAR-SUNG-CHORD §3.2.5: shared steps of the sung-staff e2e checks (an Ear sung-arpeggio lesson in the simulator).
import type { Page } from '@playwright/test';

/** VexFlow's chunk: the built `vexflow-bravura-<hash>.js` (or a dev server's optimized `vexflow_bravura.js`). */
export const VF_CHUNK = /vexflow[-_]bravura[^/]*\.js/;

/** The Ear topic whose items are sung chord arpeggios on the paired grid (sing-seq with a staff). */
export const SUNG_TOPIC = 'sing-intervals/5';

export type StimStart = { qi: number; vfStave: boolean; standin: boolean; view: string | null; vf: string | null; heads: number; slots: number; wait: string | null; kind: string };

declare global {
  interface Window {
    /** One entry each time a sung question's stimulus starts (stage-question, phase-playback). */
    __stimStarts?: StimStart[];
  }
}

/** Before the page loads: record, the moment each question's stimulus starts, what the sung staff shows. */
export async function watchStimulus(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__stimStarts = [];
    let was = false;
    let qi = 0;
    const look = () => {
      const main = document.querySelector('main.lesson');
      const on = !!main && main.classList.contains('stage-question') && main.classList.contains('phase-playback');
      if (on && !was && main) {
        const staff = document.querySelector('.sung-staff');
        window.__stimStarts!.push({
          qi: qi++,
          vfStave: !!document.querySelector('.sung-staff .vf-stave'),
          standin: !!document.querySelector('.sung-staff [data-staff-standin]'),
          view: staff?.getAttribute('data-staff-view') ?? null,
          vf: staff?.getAttribute('data-vf') ?? null,
          heads: document.querySelectorAll('.sung-staff .standin-head').length,
          slots: document.querySelectorAll('.sung-staff .standin-slot').length,
          wait: main.getAttribute('data-staff-wait'),
          kind: [...main.classList].find((c) => c.startsWith('kind-')) ?? '',
        });
      }
      was = on;
    };
    new MutationObserver(look).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-staff-wait'] });
  });
}

/** Open the sung-arpeggio topic in the simulator through its brief (the first-run sheets answered with their ghost button). */
export async function openSungTopic(page: Page, lang: 'en' | 'he' = 'en'): Promise<void> {
  await page.addLocatorHandler(page.locator('.sheet-backdrop .sheet:not([data-streak-sheet])'), async () => {
    await page.locator('.sheet-backdrop .sheet:not([data-streak-sheet]) .btn.ghost').first().click();
  });
  await page.goto(`/?sim=1&brief=1&unlock=all&lang=${lang}#/topic/${SUNG_TOPIC}`);
  await page.locator('main.lesson').waitFor({ timeout: 30_000 });
  await page.locator('[data-brief-play]').click({ timeout: 10_000 }).catch(() => {});
}

export const stimStarts = (page: Page): Promise<StimStart[]> => page.evaluate(() => window.__stimStarts ?? []);

/** Buttons mode: tap "Sing now" (the simulator sings) until `n` question stimuli have started. */
export async function singUntil(page: Page, n: number, timeoutMs = 120_000): Promise<void> {
  const end = Date.now() + timeoutMs;
  const rec = page.locator('.lesson-record:not([disabled])');
  while ((await stimStarts(page)).length < n) {
    if (Date.now() > end) throw new Error(`only ${(await stimStarts(page)).length} of ${n} stimuli started`);
    if (await rec.first().isVisible().catch(() => false)) await rec.first().click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(300);
  }
}
