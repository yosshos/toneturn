import { expect, test, type Page } from '@playwright/test';

// 0.85 (owner): the staff playhead sat off the notes. It must pass over every notehead (it stands on the head when the
// note is due) and stay inside the drawn staff — on a wide screen, where the staff is narrower than its row, and on a phone.
// (A drill's take on the shared staff: the level test now opens on a by-ear item, which draws no staff.)
async function sample(page: Page) {
  // (the whole take at its own tempo is sampled, every frame: the last head of a one-system scale too)
  await page.goto('/?sim=1&unlock=all#/drills');
  await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').click();
  const row = page.locator('[data-level="scales-3"]');
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
  await page.locator('[data-level-start="scales-3"]').click();
  await page.locator('[data-brief-play]').click({ timeout: 2500 }).catch(() => {});
  await expect(page.locator('.take-staff svg').first()).toBeVisible();
  await page.locator('[data-drill-play]').click();
  return page.evaluate(async () => {
    const shots: { cx: number; heads: number[]; s0: number; s1: number }[] = [];
    const t0 = performance.now();
    while (performance.now() - t0 < 40000) {
      // staff part 4: the shared staff's cursor (ScoreView); the heads of the system it stands on (one drawing for all)
      const c = document.querySelector<HTMLElement>('.take-staff .score-cursor');
      if (c && c.style.display !== 'none') {
        const w = c.parentElement!;
        const svg = w.querySelector('svg')!.getBoundingClientRect();
        const r = c.getBoundingClientRect();
        // (a rest's glyph is a VexFlow notehead too — the shared staff writes the bar's closing rest: only the drawn notes,
        // those carrying their note indexes, data-ni)
        const heads = [...w.querySelector('svg')!.querySelectorAll('.vf-stavenote[data-ni]:not([data-ni=""])')]
          .flatMap((n) => [...n.querySelectorAll('.vf-notehead')])
          .map((h) => h.getBoundingClientRect())
          .filter((b) => b.bottom > r.top - 4 && b.top < r.bottom + 4)
          .map((b) => b.left + b.width / 2);
        shots.push({ cx: r.left + r.width / 2, heads, s0: svg.left, s1: svg.right });
      } else if (shots.length > 10) break;
      await new Promise((res) => requestAnimationFrame(() => res(null)));
    }
    return shots;
  });
}

for (const size of [{ width: 1400, height: 900 }, { width: 390, height: 844 }])
  test(`playhead passes over each notehead and stays on the staff (${size.width}px)`, async ({ page }) => {
    await page.setViewportSize(size);
    const shots = await sample(page);
    expect(shots.length).toBeGreaterThan(30);
    for (const s of shots) {
      expect(s.cx).toBeGreaterThanOrEqual(s.s0 - 1);
      expect(s.cx).toBeLessThanOrEqual(s.s1 + 1);
    }
    // The first line: every notehead is passed within a few pixels (the head is ~10 px wide).
    const line = shots[0].heads.join();
    const on = shots.filter((s) => s.heads.join() === line);
    const miss = shots[0].heads.map((h) => Math.min(...on.map((s) => Math.abs(s.cx - h))));
    const tol = size.width < 500 ? 3 : 5;
    console.log(`[playhead] ${size.width}px samples ${shots.length} on line 1 ${on.length}; miss per head ${miss.map((m) => m.toFixed(1)).join(' ')}`);
    expect(Math.max(...miss)).toBeLessThan(tol);
  });

// SPEC-CHART-PLAYER §1.3 / §6.1 e2e: the chart's now-strip moves by real onsets on the one take clock — it lands on each
// bar on that bar's first beat (one bar = a meter of beats at the tempo), in order, at 390 and 1280 px.
const seedKeys = async (page: Page, lang: 'en' | 'he') => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async (lang) => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9' };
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
for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 800 }])
  test(`chart: the now-strip changes on each bar's first beat, in order (${size.width}px)`, async ({ page }) => {
    await page.setViewportSize(size);
    await seedKeys(page, 'en');
    await page.goto('/?unlock=all&sim=1&lang=en#/repertoire/chart/tpl%3Ablues-f');
    const chart = page.locator('[data-chart-player] [data-chord-chart]');
    await expect(chart).toBeVisible();
    const bpm = Number(await page.locator('[data-chart-jam] b').textContent());
    const meter = 4;
    await page.locator('[data-chart-play]').click();
    // sample the strip: the time each bar first lights
    const lit = await page.evaluate(async () => {
      const out: { bar: number; t: number }[] = [];
      const t0 = performance.now();
      while (performance.now() - t0 < 14000 && out.length < 6) {
        const b = document.querySelector('[data-chart-player] .cc-bar.now');
        const bar = b ? Number(b.getAttribute('data-bar')) : -1;
        if (bar >= 0 && (!out.length || out[out.length - 1].bar !== bar)) out.push({ bar, t: performance.now() });
        await new Promise((r) => requestAnimationFrame(r));
      }
      return out;
    });
    await page.locator('[data-chart-stop]').click();
    expect(lit.length).toBeGreaterThanOrEqual(4);
    const barMs = (meter * 60000) / bpm;
    for (let i = 1; i < lit.length; i++) {
      expect(lit[i].bar).toBe(lit[i - 1].bar + 1);
      // a bar's first beat, a bar after the last one: within a frame or two of the bar's length
      expect(Math.abs(lit[i].t - lit[i - 1].t - barMs)).toBeLessThan(60);
    }
  });
