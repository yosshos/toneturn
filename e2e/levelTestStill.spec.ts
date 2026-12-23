// Coordinator 2026-12-23: the whole-course level test at 1280 wide stopped with "Something went wrong on this screen" ("Maximum
// update depth exceeded", pageRoom.ts: a keyboard diagram that was scaled, measured and scaled again without an end). The test is
// walked with a keyboard that plays in every take, on classic page scrollbars: no crash, no React error, and no part of a
// check — its staff, its keyboard, its chords — changes its size over and over. (The crash was check 15, k-indep-14.)
import { expect, test } from '@playwright/test';
import { seedLearner, stubMidi } from './pieceScreenKit';
import { GROUPS } from './wideTake';

const LANG = process.env.WIDE_LANG === 'he' ? 'he' : 'en';
const SHOT = process.env.SHOT_DIR;
const CHECKS = Number(process.env.TEST_CHECKS ?? 24);
test.use({ actionTimeout: 60_000, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}), launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] } });

for (const [w, h] of [
  [1280, 720],
  [1280, 800],
] as const)
  test(`level test ${w}x${h}: ${CHECKS} checks played, nothing resizes itself, no crash`, async ({ page }) => {
    test.setTimeout(900_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    page.on('console', (m) => m.type() === 'error' && /Maximum update depth|Something went wrong|error boundary/i.test(m.text()) && errors.push(m.text().slice(0, 200)));
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((g) => localStorage.setItem('toneturn.drillgroups', JSON.stringify(g)), GROUPS);
    await stubMidi(page);
    await seedLearner(page, LANG);
    await page.goto(`/?lang=${LANG}#/drills`);
    await page.locator('[data-drills-test]').click();
    await page.locator('[data-test-start]').click();
    const probe = page.locator('[data-test-probe]');
    await expect(probe).toBeVisible({ timeout: 60_000 });
    // sizes: every part of a take that is fitted to its room, frame by frame; how often it changed on one check
    await page.evaluate(() => {
      const w = window as unknown as { __sz: Record<string, string[]>; __play: number; __i: number };
      w.__i = 0;
      w.__sz = {};
      const f = () => {
        const step = document.querySelector('[data-test-probe]')?.getAttribute('data-test-step') ?? '';
        const phase = document.documentElement.hasAttribute('data-taking') ? 'take' : 'page';
        for (const [n, q] of [['staff', '.drill-run .score-view[data-score] .score-inner > div > svg'], ['keys', '.drill-run .keys-diagram'], ['chords', '.drill-run .chord-chart']] as const) {
          const e = document.querySelector(q);
          if (!e) continue;
          const r = e.getBoundingClientRect();
          const list = (w.__sz[`${w.__i} ${step}|${n}|${phase}`] ??= []);
          const at = `${Math.round(r.width)}x${Math.round(r.height)}`;
          if (list.at(-1) !== at) list.push(at);
        }
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
      // a keyboard that plays all the time (any keys: the check is of the screen, not of the grade)
      void navigator.requestMIDIAccess().then((acc) => {
        const input = [...acc.inputs.values()][0] as unknown as { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
        let i = 0;
        w.__play = window.setInterval(() => {
          if (!document.documentElement.hasAttribute('data-taking')) return;
          const m = 60 + [0, 2, 4, 5, 7][i++ % 5];
          input.onmidimessage?.({ data: new Uint8Array([0x90, m, 80]), timeStamp: performance.now() });
          setTimeout(() => input.onmidimessage?.({ data: new Uint8Array([0x80, m, 0]), timeStamp: performance.now() }), 180);
        }, 330);
      });
    });
    const kinds: string[] = [];
    for (let i = 0; i < CHECKS; i++) {
      await page.waitForTimeout(500);
      if (await page.locator('[data-test-sitting-end]').isVisible()) {
        await page.locator('[data-test-continue]').click();
        continue;
      }
      if (errors.length || !(await probe.count())) break;
      if (await page.locator('[data-glance-page]').isVisible()) await page.locator('[data-glance-start]').click();
      const step = (await probe.getAttribute('data-test-step')) ?? '';
      const kind = await page.evaluate(() => (document.querySelector('.drill-run .keys-diagram') ? 'keys' : document.querySelector('.drill-run .score-view[data-score]') ? 'staff' : document.querySelector('.drill-run .chord-chart') ? 'chords' : document.querySelector('.drill-run .ear-card, .drill-run [data-ear-card]') ? 'ear' : 'other'));
      kinds.push(`${step}:${kind}`);
      await page.evaluate((i) => ((window as unknown as { __i: number }).__i = i), i + 1);
      const play = page.locator('[data-drill-play]').first();
      if (await play.isVisible().catch(() => false)) {
        // (a sight-reading take starts by itself: its button may be gone by now)
        await play.click({ timeout: 3000 }).catch(() => {});
        await page.waitForTimeout(6000);
      }
      if (SHOT) await page.screenshot({ path: `${SHOT}/leveltest-${w}x${h}-${LANG}-${i + 1}.png` });
      if (errors.length) break;
      const now = await probe.getAttribute('data-test-step').catch(() => null);
      const hard = page.locator('[data-test-too-hard]').first();
      if (now === step && (await hard.isVisible().catch(() => false))) await hard.click().catch(() => {});
    }
    const sizes = await page.evaluate(() => (window as unknown as { __sz: Record<string, string[]> }).__sz);
    const most = Object.entries(sizes).sort((a, b) => b[1].length - a[1].length).slice(0, 5);
    console.log(`LEVELTEST|${w}x${h}|${LANG}|checks ${kinds.length}: ${kinds.join(' ')}|errors ${errors.join(' ; ') || 'none'}|most sizes ${most.map(([k, v]) => `${k} ${v.length} (${v.slice(0, 6).join(' ')})`).join(' ; ')}`);
    expect(errors, 'no crash, no React error').toEqual([]);
    expect(kinds.length, 'checks walked').toBeGreaterThanOrEqual(8);
    for (const [k, v] of Object.entries(sizes)) expect.soft(v.length, `${k}: ${v.join(' ')}`).toBeLessThanOrEqual(5);
  });
