import { expect, test, type Page } from '@playwright/test';

// 2026-12-05 (owner, on his phone: Today "really doesn't look good", Path has cut text): at 320 / 360 / 390 px, in
// English and Hebrew, no chip, control, heading or path node title on Today's plan card or the Path road is cut (an
// ellipsis, a clamp, a literal "…") or broken inside a word (a hyphen or a wrap mid-word). A principle sweep: it reads
// every matching element on the screen, not one named chip.

const WIDTHS = [320, 360, 390];

async function seed(page: Page, lang: 'en' | 'he', facts?: unknown) {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang, facts }) => {
      const iso = new Date().toISOString();
      const ago = (d: number) => new Date(Date.now() - d * 86400000 + 3600e3).toISOString();
      const history = [];
      for (let d = 13; d >= 0; d--) history.push({ lessonId: 'tech:scales', lessonVersion: 1, sessionId: `tech-${d}`, completedAt: ago(d), firstTry: 8, total: 10, xp: 20, missed: [], durationMs: 15 * 60000 });
      const progress = { version: 1, xp: 600, applied: [], lessons: {}, history, streak: { count: 5, lastDay: iso.slice(0, 10) }, review: [], drillItems: {} };
      const settings = {
        version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, seenVersion: '9.9.9', miniLessons: false,
        intake: { v: 1, at: iso, music: 1, singing: 1, theory: 1, reading: 1, plays: ['piano'], priorities: null, motivation: 'learn', minutes: 30, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false },
        courses: ['ear', 'keys'], activeCourse: 'keys', drillStart: { scales: 1 }, courseStart: { keys: { legacy: true } },
        ...(facts ? { pathFacts: facts } : {}),
      };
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
    { lang, facts },
  );
}

/** Elements under `sel` whose text is cut or broken inside a word. */
async function cutOrBroken(page: Page, sel: string): Promise<string[]> {
  return page.evaluate((sel) => {
    const out: string[] = [];
    const label = (el: Element) => `${el.tagName.toLowerCase()}.${String((el as HTMLElement).className || '').split(' ')[0]} "${(el.textContent ?? '').trim().slice(0, 40)}"`;
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el);
      const text = (el.textContent ?? '').trim();
      if (!text) continue;
      if (/…$/.test(text)) out.push(`ends in an ellipsis: ${label(el)}`);
      if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.push(`ellipsis: ${label(el)}`);
      if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 1) out.push(`clamped: ${label(el)}`);
      if ((cs.overflowX === 'hidden' || cs.overflow === 'hidden') && el.scrollWidth > el.clientWidth + 1) out.push(`clipped: ${label(el)}`);
      if (cs.hyphens === 'auto') out.push(`hyphens auto: ${label(el)}`);
      // a word whose letters sit on two lines was broken inside the word
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const t = n.textContent ?? '';
        for (const m of t.matchAll(/[^\s ]+/g)) {
          const range = document.createRange();
          range.setStart(n, m.index!);
          range.setEnd(n, m.index! + m[0].length);
          const tops = new Set(Array.from(range.getClientRects()).filter((x) => x.width > 0).map((x) => Math.round(x.top)));
          if (tops.size > 1) out.push(`word broken "${m[0]}": ${label(el)}`);
        }
      }
    }
    return [...new Set(out)];
  }, sel);
}

const TODAY_SEL = ['[data-plan-card] h2', '[data-plan-card] .wk-pill', '[data-plan-card] .wk-split-cap', '[data-plan-card] .wk-split-item', '[data-plan-card] .wk-ctx .chip', '[data-plan-card] .wk-len-step b', '.wk-waiting p', '.wk-waiting button', '.st-stats .st-stat small', '.st-stats .st-stat b', '.v2-topbar .cc-name'].join(', ');
// IA 2026-12-07: the path screen is gone; its order lives in Progress › Overview "What's next" (old #/path lands there).
const NEXT_SEL = ['[data-whats-next] .c2-txt > span', '[data-whats-next] .c2-txt small', '[data-whats-next] .c2-gt', '[data-whats-next] .c2-link', '[data-next-unit]', '[data-next-rooms-list] .row-title, [data-next-rooms-list] b'].join(', ');

for (const lang of ['en', 'he'] as const)
  for (const w of WIDTHS)
    test(`Today plan card and What's next: nothing cut or broken mid-word at ${w} px (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 760 });
      await seed(page, lang);
      // What's next first (it freezes unit 1), then two of its steps opened, so the order moves on to a practice step
      await page.goto('/?unlock#/path');
      await expect(page.locator('[data-next-step]').first()).toBeVisible({ timeout: 45_000 });
      await page.waitForTimeout(400);
      const u1 = await page.locator('[data-next-step]').evaluateAll((els) => els.map((e) => e.getAttribute('data-next-step')!));
      const at = new Date(Date.now() - 86400000).toISOString();
      await seed(page, lang, { units: [{ id: 'u1', n: 1, steps: u1, checked: [], at }], steps: { [u1[0]]: { stars: 1, at, times: 1, firstAt: at }, ...(u1[2] ? { [u1[2]]: { stars: 1, at, times: 1, firstAt: at } } : {}) } });
      await page.goto('/?unlock#/path');
      await expect(page.locator('[data-whats-next]')).toBeVisible({ timeout: 45_000 });
      await page.waitForTimeout(600);
      expect(await cutOrBroken(page, NEXT_SEL), "what's next").toEqual([]);
      // no two rows read the same
      const titles = await page.locator('[data-next-step] .c2-txt > span').evaluateAll((els) => els.map((e) => e.textContent));
      expect(new Set(titles).size).toBe(titles.length);
      // the practice rooms and topics open in place and are not cut either
      await page.locator('[data-next-rooms]').click();
      await expect(page.locator('[data-next-rooms-list]')).toBeVisible();
      expect(await cutOrBroken(page, NEXT_SEL), "what's next, rooms open").toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

      await page.goto('/?unlock#/');
      const card = page.locator('[data-plan-card]');
      await expect(card).toBeVisible({ timeout: 45_000 });
      expect(await cutOrBroken(page, TODAY_SEL), 'today').toEqual([]);
      // the focus list, the legend and today's conditions open in place and are not cut either
      // polish 2026-12-08: length / focus / pace fold behind one quiet link
      await card.locator('[data-wk-adjust]').click();
      await card.locator('[data-focus-open]').click();
      await card.locator('[data-split-cap]').click();
      await card.locator('[data-wk-ctx-open]').click();
      await expect(card.locator('[data-wk-focus]')).toBeVisible();
      expect(await cutOrBroken(page, TODAY_SEL + ', [data-plan-card] .wk-focus .wk-pill'), 'today, opened').toEqual([]);
      // at most a handful of controls before Start: length, focus, pace (no row of minute chips)
      await page.goto('/?unlock#/');
      await expect(card).toBeVisible({ timeout: 45_000 });
      expect(await card.locator('[data-len]').count()).toBe(0);
      expect(await card.locator('.wk-ctl-row > *').count()).toBeLessThanOrEqual(3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    });
