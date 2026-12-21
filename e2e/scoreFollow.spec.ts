import { expect, test } from '@playwright/test';

// Owner 2026-11-20: reading-play must be perfect — while a take runs the score box shows the line being played near the
// top with the next line below it, and scrolls smoothly into the next line (no jumps, no line never seen).
for (const size of [{ width: 1400, height: 900 }, { width: 390, height: 844 }])
  test(`the score follows the take smoothly, the next line in view (${size.width}px)`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize(size);
    // (a drill's take on the shared staff: the level test now opens on a by-ear item, which draws no staff)
    await page.goto('/?sim=1&unlock=all#/drills');
    await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').click();
    const row = page.locator('[data-level="scales-3"]');
    if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
    await page.locator('[data-level-start="scales-3"]').click();
    await page.locator('[data-brief-play]').click({ timeout: 2500 }).catch(() => {});
    await page.locator('[data-drill-play]').click();
    const shots = await page.evaluate(async () => {
      const out: { t: number; top: number; lines: number; nowLine: number; nextVisible: boolean; scrollable: boolean }[] = [];
      const t0 = performance.now();
      while (performance.now() - t0 < 20000) {
        // staff part 4: the shared staff (TakeStaff → ScoreView) scrolls its score box a system at a time; its systems are
        // told by their stave rows (two a system on a grand staff), the system played by the cursor's height
        const box = document.querySelector('.take-staff .score-view') as HTMLElement | null;
        const cur = box?.querySelector<HTMLElement>('.score-cursor');
        if (box && cur && cur.style.display !== 'none') {
          const per = box.closest('.take-staff[data-hands-together]') ? 2 : 1;
          const st = [...box.querySelectorAll('.vf-stave')].map((s) => s.getBoundingClientRect());
          const tops = [...new Set(st.map((q) => Math.round(q.top)))].sort((x, y) => x - y);
          const lines: { top: number; bottom: number }[] = [];
          for (let k = 0; k < tops.length; k += per) {
            const own = st.filter((q) => tops.slice(k, k + per).includes(Math.round(q.top)));
            lines.push({ top: Math.min(...own.map((q) => q.top)), bottom: Math.max(...own.map((q) => q.bottom)) });
          }
          const cr = cur.getBoundingClientRect();
          const mid = cr.top + cr.height / 2;
          const nowLine = lines.findIndex((l) => mid >= l.top - 30 && mid <= l.bottom + 30);
          const br = box.getBoundingClientRect();
          const nr = nowLine >= 0 ? lines[nowLine + 1] : undefined;
          out.push({ t: performance.now() - t0, top: box.scrollTop, lines: lines.length, nowLine, nextVisible: !nr || nr.top < br.bottom - 20, scrollable: box.scrollHeight > box.clientHeight + 4 });
        } else if (out.length > 10) break;
        await new Promise((r) => setTimeout(r, 40));
      }
      return out;
    });
    const live = shots.filter((s) => s.nowLine >= 0);
    expect(live.length).toBeGreaterThan(30);
    // The next line is in view whenever there is one (score-following). (Staff part 4: the shared staff scrolls its box a
    // system at a time as the cursor enters the next one; the frames of that short scroll, where the box is still moving,
    // are not counted.)
    const moving = (i: number) => live[i].top !== live[i - 1]?.top || live[i].top !== live[i + 1]?.top;
    const hidden = live.map((s, i) => ({ s, i })).filter(({ s, i }) => !s.nextVisible && !moving(i));
    console.log(`[follow] ${size.width}px samples ${live.length}, next line hidden ${live.filter((s) => !s.nextVisible).length} (while scrolling ${live.filter((s, i) => !s.nextVisible && moving(i)).length})`);
    expect(hidden.length).toBe(0);
    // Smooth: the box never jumps by more than ~a third of a line between two samples 40 ms apart.
    let maxStep = 0;
    for (let i = 1; i < live.length; i++) maxStep = Math.max(maxStep, Math.abs(live[i].top - live[i - 1].top));
    if (live.some((s) => s.scrollable && s.lines > 2)) expect(maxStep).toBeLessThan(60);
    await page.screenshot({ path: `test-results/score-follow-${size.width}.png` });
  });
