// Owner 2026-12-23 (a played run of 0.262, By topic at 1280): the take header had two rows, the second (tempo, Stop, the session's
// clock) over the top of the score, and named the exercise twice. One line on a wide screen, the name once and cut with an
// ellipsis, everything inside its box, the score under it: before, during and after a take that is played in real time — with the
// title as it is and with the longest title of the catalogue. English and Hebrew, 1280 and 390.
import { expect, test, type Page } from '@playwright/test';
import { midiSession, nextTake, asWritten, playInto, pressReady } from './keySessionKit';

/** The longest name of the catalogue (harris-27 in G♭). */
const LONGEST = {
  en: 'Barry Harris H24: the important minors round the cycle of 4ths, 2 bars each: C♯m6 F♯m6 Bm6 Em6 Am6 Dm6 Gm6 Cm6 Fm6 B♭m6 E♭m6 G♯m6 → G♭6, each on its minor 6th-diminished scale',
  he: 'בארי האריס ⁨H24⁩: המינורים החשובים במעגל הקוורטות, 2 תיבות לכל אחד: ⁨C♯m6 F♯m6 Bm6 Em6 Am6 Dm6 Gm6 Cm6 Fm6 B♭m6 E♭m6 G♯m6⁩ → ⁨G♭6⁩, כל אחד בסולם המינור שישית־מוקטן שלו',
};
const SHOT = process.env.SHOT_DIR;

const header = (page: Page) =>
  page.evaluate(() => {
    const vis = (e: Element) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const bar = document.querySelector<HTMLElement>('[data-coach-bar]')!;
    const b = bar.getBoundingClientRect();
    const parts = [...bar.querySelectorAll<HTMLElement>('.coach-sig, .coach-key, .coach-line, .own-tempo, .coach-btns, .coach-btns button, .own-tempo button, .coach-clock, .coach-nav, .coach-aside')].filter(vis);
    const out = parts.filter((e) => { const r = e.getBoundingClientRect(); return r.top < b.top - 1 || r.bottom > b.bottom + 1 || r.left < b.left - 1 || r.right > b.right + 1; }).map((e) => e.className);
    const row = [...bar.children].filter((e) => vis(e) && !e.classList.contains('coach-clock')).map((e) => e.getBoundingClientRect());
    const btns = [...bar.querySelectorAll('button')].filter(vis).map((e) => e.getBoundingClientRect());
    const mids = row.map((r) => (r.top + r.bottom) / 2);
    const over = [row, btns].some((set) => set.some((r, i) => set.some((q, j) => j > i && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1)));
    const score = [...document.querySelectorAll('.score-view, .keys-diagram')].filter(vis)[0]?.getBoundingClientRect();
    const key = bar.querySelector<HTMLElement>('.coach-key');
    const name = key?.textContent?.trim() ?? '';
    // (the name itself, in the bar or — a phone between takes — in the screen's own head; a button that names the key, "Only in C major", is no second name)
    const texts = [...bar.querySelectorAll<HTMLElement>(':scope > *'), ...document.querySelectorAll<HTMLElement>('.screen-head h1')].filter((e) => vis(e) && !e.matches('.coach-btns, .coach-aside, .coach-nav, button')).map((e) => e.innerText.replace(/\s+/g, ' '));
    return { out, rows: Math.round(Math.max(...mids) - Math.min(...mids)), over, barH: Math.round(b.height), gap: score ? Math.round(score.top - b.bottom) : null, sideways: document.documentElement.scrollWidth - innerWidth, named: name ? texts.filter((t) => t.includes(name)).length : (bar.innerText.match(/Now:|Next:|עכשיו:|הבא:/g) ?? []).length, nameLines: key && vis(key) ? Math.round(key.getBoundingClientRect().height / parseFloat(getComputedStyle(key).lineHeight)) : 1 };
  });

for (const lang of ['en', 'he'] as const)
  for (const [w, h] of [[1280, 720], [390, 844], [390, 664]] as const)
    test(`the take header: one name, all inside its box, the score under it (${lang} ${w}x${h})`, async ({ page }) => {
      test.setTimeout(200_000);
      await page.setViewportSize({ width: w, height: h });
      await midiSession(page, 'return undefined;');
      await page.goto(`/?unlock=all&lang=${lang}#/drills`);
      await page.locator('[data-family="k-arp"][data-family-direct], [data-family="scales"][data-family-direct]').first().click();
      await page.locator('[data-coach-start]').click();
      // (owner: the screen stands still) the bar is as high with the longest name as with a short one
      const seen: Record<string, Set<number>> = {};
      const check = async (at: string, long = true) => {
        const one = async (what: string) => {
          const m = await header(page);
          console.log(`HEAD|${lang}|${w}x${h}|${at}|${what}|${JSON.stringify(m)}`);
          expect.soft(m.out, `${at}, ${what}: inside the header's box`).toEqual([]);
          expect.soft(m.over, `${at}, ${what}: nothing on something else`).toBe(false);
          expect.soft(m.gap, `${at}, ${what}: the score starts below it`).toBeGreaterThanOrEqual(0);
          expect.soft(m.sideways, `${at}, ${what}: no sideways scroll`).toBeLessThanOrEqual(0);
          expect.soft(m.named, `${at}, ${what}: the name once`).toBe(1);
          expect.soft(m.nameLines, `${at}, ${what}: the name on one line, a long one small on two`).toBeLessThanOrEqual(2);
          (seen[at.replace(/\d+$/, '')] ??= new Set()).add(m.barH);
          if (w >= 1024) expect.soft(m.rows, `${at}, ${what}: one row`).toBeLessThanOrEqual(6);
          if (SHOT) await page.screenshot({ path: `${SHOT}/2-${lang}-${w}x${h}-${at}-${what}.png` });
        };
        await one('own');
        if (!long || !(await page.locator('.coach-key').isVisible().catch(() => false))) return;
        const cls = await page.evaluate(() => { const k = document.querySelector('.coach-key')!; const c = k.className; k.className = 'coach-key k-long'; return c; });
        const was = await page.evaluate((t) => { const k = document.querySelector('.coach-key')!; const f = k.firstChild!; const n = f.nodeType === 3 ? f : (document.createTreeWalker(k, NodeFilter.SHOW_TEXT).nextNode() as Text); const o = n.textContent; n.textContent = t; return o; }, LONGEST[lang]);
        await one('longest');
        await page.evaluate((t) => { const n = document.createTreeWalker(document.querySelector('.coach-key')!, NodeFilter.SHOW_TEXT).nextNode(); if (n) n.textContent = t; }, was);
        await page.evaluate((c) => { document.querySelector('.coach-key')!.className = c; }, cls);
      };
      let zero = 0;
      for (const [k, wrong] of [[1, false], [2, true], [3, true]] as const) {
        const t = await nextTake(page, zero);
        zero = t.zero;
        const evs = asWritten(t).map((e, i) => (wrong && i % 3 === 1 ? { ...e, pitch: e.pitch + 1 } : e));
        const play = playInto(page, t, evs);
        await page.waitForTimeout(1500);
        await check(`take${k}`);
        await play;
        await page.locator('.coach-run[data-coach="result"]').waitFor({ timeout: 30_000 });
        await page.waitForTimeout(400);
        await check(`result${k}`, true);
        await page.locator('.coach-run[data-coach="result"]').waitFor({ state: 'detached', timeout: 30_000 }).catch(() => {});
        await pressReady(page);
      }
      for (const [at, hs] of Object.entries(seen)) expect.soft([...hs].length, `${at}: one height of the bar (${[...hs].join(', ')})`).toBe(1);
    });
