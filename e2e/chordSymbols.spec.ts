import { expect, test, type Page } from '@playwright/test';

/** A keys player, past onboarding (as feedbackUi.spec's seed; not imported, so its tests are not registered here). */
const seed = async (page: Page, lang: 'en' | 'he') => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async (lang) => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano', guitarAddOns: ['jazz'], bassTrack: 'both', drumView: 'staff' };
    const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9', drills };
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
  }, lang);
};

// Owner 2026-12-05 (ii–V–I with triads, root position): the chord symbols sat in four equal cells across the card while
// the grand staff was narrower and centred — each symbol far from its bar, the bar's second chord never over its beat-3
// notes. Now each symbol stands over the onset it names (NoteStaff's ChordRow, placed through the SVG's matrix).
// Checked at 1366 px and 390 px, English and Hebrew. E2E_BASE: another dev server (a worktree's own vite).
// SHOTS_DIR: save a screenshot of each case there.
if (process.env.E2E_BASE) test.use({ baseURL: process.env.E2E_BASE });

const open = async (page: Page, lang: 'en' | 'he') => {
  await seed(page, lang);
  await page.goto('about:blank');
  await page.goto(`/?unlock=all&lang=${lang}#/drills`);
  await page.locator('[data-topic="all"]').click();
  await page.locator('[data-family-levels="k-cadlib"][data-steps~="k-cadlib-27"], [data-family="k-cadlib"][data-steps~="k-cadlib-27"]:not([data-family-direct])').click();
  const card = page.locator('[data-level="k-cadlib-27"]');
  await card.scrollIntoViewIfNeeded();
  if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
  await page.locator('[data-level-start="k-cadlib-27"]').click();
  await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
  await expect(page.locator('[data-drills="run"]')).toBeVisible();
  await expect(page.locator('.take-staff svg [data-chord]').first()).toBeVisible();
  await page.waitForTimeout(500);
};

/** Each symbol (staff part 4: the shared staff writes them in its SVG, g[data-chord]): its text box and the head centre
 *  of the first note under it (the system's stave notes below the symbol, the one nearest its anchor), in px. */
const spots = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<SVGGElement>('.take-staff svg [data-chord]')].map((el) => {
      const svg = el.ownerSVGElement!;
      const tb = el.getBoundingClientRect();
      const staves = [...svg.querySelectorAll('.vf-stave')].map((s) => s.getBoundingClientRect()).filter((r) => r.top > tb.bottom - 2).sort((x, y) => x.top - y.top);
      const staffTop = staves[0]?.top ?? Infinity;
      const heads = [...svg.querySelectorAll('.vf-stavenote')]
        .map((n) => (n.querySelector('.vf-notehead') ?? n).getBoundingClientRect())
        .filter((r) => r.top > tb.bottom - 2 && r.top < staffTop + 160)
        .map((r) => r.left + r.width / 2);
      // (the shared staff centres a symbol over its note, as a lead sheet's: the head nearest the text's centre)
      const mid = (tb.left + tb.right) / 2;
      const head = heads.reduce((best, x) => (Math.abs(x - mid) < Math.abs(best - mid) ? x : best), Infinity);
      return { sym: el.getAttribute('data-chord')!, q: Number(el.getAttribute('data-chord-q')), anchor: tb.left, head, textL: tb.left, textR: tb.right, textB: tb.bottom, staffTop };
    }),
  );

for (const [w, h] of [
  [1366, 768],
  [390, 844],
] as const)
  for (const lang of ['en', 'he'] as const)
    test(`ii–V–I triads: every chord symbol stands over its chord's first note (${w} px, ${lang})`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: w, height: h });
      await open(page, lang);
      if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/chords-${w}-${lang}.png` });
      // a phone pages the systems (one at a time): every page's symbols, each checked where it is drawn
      const s: Awaited<ReturnType<typeof spots>> = [];
      const next = page.locator('.take-staff > .tab-pager button').last();
      for (let k = 0; k < 8; k++) {
        const pg = await spots(page);
        // symbols of one line (on this page) never overlap
        const byLine = [...pg].sort((a, b) => a.textL - b.textL);
        for (let i = 1; i < byLine.length; i++) if (Math.abs(byLine[i].staffTop - byLine[i - 1].staffTop) < 2) expect(byLine[i].textL, byLine[i].sym).toBeGreaterThan(byLine[i - 1].textR - 1);
        for (const x of pg) if (!s.some((y) => y.q === x.q)) s.push(x);
        if (!(await next.count()) || (await next.isDisabled())) break;
        await next.click();
        await page.waitForTimeout(400);
      }
      // B♭m E♭ | A♭ | B♭m E♭ | A♭ in A♭; the first key (C): Dm G | C | Dm G | C — six symbols, every one on an item
      expect(s.length).toBe(6);
      for (const x of s) {
        expect(Number.isFinite(x.head), `${x.sym}@${x.q}: a head under it`).toBe(true);
        // the symbol stands over its head: its text spans the head's centre, centred on it (staff part 4: the shared
        // staff writes a symbol centred over its note; the old drill staff's row started it at the head)
        expect(x.textL, x.sym).toBeLessThan(x.head);
        expect(x.textR, x.sym).toBeGreaterThan(x.head);
        expect(Math.abs((x.textL + x.textR) / 2 - x.head), `${x.sym}: centered on its head`).toBeLessThanOrEqual(8);
        // above the staff's drawing, not on it
        expect(x.textB, x.sym).toBeLessThanOrEqual(x.staffTop + 2);
      }
      // no sideways overflow on the page
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    });
