// SPEC-SIGHT-READING-LADDER §3.4 the Sight-reading promotion round: a reader ready for Level 1 (steps 1-3 passed at stage c
// in every key of K_R(1)) opens it from the Skill map, reads the brief, plays one fresh passage in each of the 2 sampled
// keys, and comes back to a result line: Promoted, or what each key measured against the target and what next.
import { expect, test, type Page } from '@playwright/test';

async function seed(page: Page, lang: 'en' | 'he') {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang }) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const plan = await imp('/src/engine/drills/plan.ts');
      const gen = await imp('/src/engine/drills/generate.ts');
      const lad = await imp('/src/engine/drills/ladder.ts');
      const an = await imp('/src/engine/drills/analyze.ts');
      const ch = await imp('/src/engine/drills/channel.ts');
      const ty = await imp('/src/engine/drills/types.ts');
      const ks = await imp('/src/engine/practice/keySets.ts');
      // measured like scales: steps 1-3 passed at stage c (the frozen rule over salted takes) in every key of K_R(1)
      const items: Record<string, any> = {}; // eslint-disable-line @typescript-eslint/no-explicit-any
      const T0 = Date.now() - 14 * 86400000;
      let seq = 0;
      const fam = plan.familyById('k-read');
      for (const k of ks.keySet('reading', 1))
        for (const lid of ['k-read-1', 'k-read-2', 'k-read-3'])
          for (const sp of fam.levels.find((l: { id: string }) => l.id === lid).specs)
            for (let i = 0; i < 9; i++) {
              const d = gen.generate({ ...sp, key: k, salt: `s${seq++}` });
              const tgt = plan.itemTargetBpm(d);
              const th = an.thresholds(an.bandOfBpm(d, tgt));
              const m = { verdict: 'clean', bpm: tgt, nps: 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 0.3 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0, salt: d.spec.salt };
              const at = new Date(T0 + Math.floor(i / 3) * 86400000 + (i % 3) * 600000 + k * 60000).toISOString();
              items[d.itemId] = lad.applyTake(items[d.itemId] ?? lad.newItem(d), m, tgt, at, ty.DEFAULT_DRILL_SETTINGS, { channel: ch.defaultChannel(d, items[d.itemId]), targetBpm: tgt }).state;
            }
      const now = new Date().toISOString();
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
  ['en', 'clean', 'Promoted to Level 1'],
  ['he', 'weak', 'בדיקת רמה 1'],
] as const)
  test(`reading round from the Skill map: ${take} takes (${lang})`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((t) => ((window as unknown as { __fakeTake: string }).__fakeTake = t), take);
    await seed(page, lang);
    await page.goto(`/?lang=${lang}#/skills`);
    await page.getByRole('tab', { name: lang === 'he' ? /מיומנויות/ : /Skills/ }).click();
    await page.locator('[data-section="reading"] summary').click();
    await page.locator('[data-read-round-go="1"]').click();
    await expect(page.locator('[data-read-gate="1"]')).toBeVisible();
    await page.locator('[data-read-gate-start]').click();
    // SPEC-SIGHT-READING-LADDER §3.4: K_R(1) has 3 keys, so the round samples 2 — one fresh take each
    for (let i = 1; i <= 2; i++) {
      await expect(page.getByText(lang === 'he' ? `${i} מתוך 2` : `${i} of 2`).first()).toBeVisible({ timeout: 60_000 });
      await page.locator('[data-drill-play]').click();
      const next = page.getByRole('button', { name: lang === 'he' ? /^הבא/ : /^Next/ }).first();
      await expect(next).toBeVisible({ timeout: 30_000 });
      await next.click();
    }
    await expect(page.locator('[data-read-result]')).toContainText(line, { timeout: 60_000 });
  });
