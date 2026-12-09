// SPEC-REPERTOIRE-READING §4.2 the Reading promotion round: a reader whose Sight-reading Level 3 waits for its round (24
// fresh clean attempts on three tier-3 reading levels over three days) opens it from the Skill map, passes the gate page,
// reads four unseen excerpts titled as round takes, and comes back to a result line: Promoted, or Not this time.
import { expect, test, type Page } from '@playwright/test';

async function seed(page: Page, lang: 'en' | 'he') {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang }) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const plan = await imp('/src/engine/drills/plan.ts');
      const gen = await imp('/src/engine/drills/generate.ts');
      const now = new Date().toISOString();
      const day = (d: number) => {
        const x = new Date(Date.now() - d * 86400000);
        return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      };
      const items: Record<string, unknown> = {};
      const fam = plan.familyById('k-read');
      const per = [3, 3, 2];
      let n = 0;
      for (const lid of ['k-read-2', 'k-read-3', 'k-read-4']) {
        const lv = fam.levels.find((l: { id: string }) => l.id === lid);
        const keys = plan.levelKeys(lv, 'fifths-up');
        for (let di = 0; di < 3; di++)
          for (let j = 0; j < per[di]; j++) {
            const spec = lv.specs[0];
            const d = gen.generate({ ...spec, key: keys[n % keys.length], option: (spec.option ?? 0) + 2 * (900 + n) });
            const at = new Date(`${day(3 - di)}T10:${String(10 + (n % 40))}:00`).toISOString();
            n++;
            items[d.itemId] = { itemId: d.itemId, family: 'k-read', key: d.spec.key, takes: 1, last: at, channels: { 'page-sight': { n: 1, clean: 1, best: 80, at, t0: at, c0: true, b0: 80 } } };
          }
      }
      const progress = { version: 1, xp: 0, applied: [], lessons: { placement: { completions: 1 } }, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [], drillItems: items };
      const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, headphones: true, micLatencyMs: 60, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', courseStart: { keys: { legacy: true } }, seenVersion: '9.9.9', drills };
      await new Promise((res, rej) => {
        const r = indexedDB.open('toneturn', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => {
          const tx = r.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(progress, 'progress');
          tx.objectStore('kv').put(settings, 'settings');
          tx.oncomplete = res;
          tx.onerror = rej;
        };
        r.onerror = rej;
      });
    },
    { lang },
  );
}

for (const [lang, take, line] of [
  ['en', 'clean', 'Promoted to Level 3'],
  ['he', 'weak', 'לא הפעם'],
] as const)
  test(`reading round from the Skill map: ${take} takes (${lang})`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((t) => ((window as unknown as { __fakeTake: string }).__fakeTake = t), take);
    await seed(page, lang);
    await page.goto(`/?lang=${lang}#/skills`);
    await page.getByRole('tab', { name: lang === 'he' ? /מיומנויות/ : /Skills/ }).click();
    await page.locator('[data-section="reading"] summary').click();
    await page.locator('[data-read-round-go="3"]').click();
    await expect(page.locator('[data-read-gate="3"]')).toBeVisible();
    await page.locator('[data-read-gate-start]').click();
    for (let i = 1; i <= 4; i++) {
      await expect(page.getByText(lang === 'he' ? `${i} מתוך 4` : `${i} of 4`).first()).toBeVisible({ timeout: 60_000 });
      await page.locator('[data-drill-play]').click();
      const next = page.getByRole('button', { name: lang === 'he' ? /^הבא/ : /^Next/ }).first();
      await expect(next).toBeVisible({ timeout: 30_000 });
      await next.click();
    }
    await expect(page.locator('[data-read-result]')).toContainText(line, { timeout: 60_000 });
  });
