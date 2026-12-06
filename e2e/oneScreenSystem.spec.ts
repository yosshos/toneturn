import { expect, test, type Page } from '@playwright/test';
import { midiSession, openKeySession } from './keySessionKit';

// Owner principle (exercise fits one screen) and owner 2026-12-06 (B major key session): with the brief card open, or
// with the "No input arrived" notice, the hands-together system was cut at the bottom of its box (the bass staff had to
// be scrolled to), the take's panel sat over it, and the coach's card stood empty. Each state at 320×640, 390×844 and a
// desktop: one whole system in view, nothing over it, nothing to scroll, no blank card.
const SHOT = process.env.SHOT_DIR ?? 'test-results/one-screen-system';

test.describe.configure({ timeout: 240_000 });

type Geo = { docScroll: number; nextTop: number; sysTop: number; sysBottom: number; boxTop: number; boxBottom: number; pagerTop: number | null; panelTop: number; coachText: string; coachH: number; coachLine: boolean; svgH: number[]; tight: boolean; fit: string | null; how: string };

async function geo(page: Page): Promise<Geo> {
  return page.evaluate(() => {
    const box = document.querySelector('.coach-run > .drill-staff, .coach-run .drill-staff') as HTMLElement;
    const b = box.getBoundingClientRect();
    // the system in view: the one most inside the box (hands together), else the first staff line
    const syss = [...box.querySelectorAll<HTMLElement>(':scope > .ht-system, :scope > .staff-line')];
    const inView = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top)); };
    const sys = syss.sort((x, y) => inView(y) - inView(x))[0];
    // the system with what its staves draw outside their SVG box (fingering under the bass staff)
    const r0 = sys.getBoundingClientRect();
    const r = { top: r0.top, bottom: r0.bottom };
    for (const s of sys.querySelectorAll('svg text, svg path, svg rect, svg ellipse')) {
      const q = s.getBoundingClientRect();
      if (q.height <= 0 && q.width <= 0) continue;
      r.top = Math.min(r.top, q.top);
      r.bottom = Math.max(r.bottom, q.bottom);
    }
    // the next row under the score (the keys strip) — nothing of the system may sit under it
    const nextTop = (box.nextElementSibling as HTMLElement | null)?.getBoundingClientRect().top ?? Infinity;
    const pager = box.querySelector<HTMLElement>(':scope > .tab-pager');
    const panel = document.querySelector('.coach-run > .drill-take') as HTMLElement;
    const bar = document.querySelector('.coach-bar') as HTMLElement;
    return {
      docScroll: document.scrollingElement!.scrollHeight - window.innerHeight,
      nextTop: nextTop === Infinity ? 99999 : nextTop,
      sysTop: r.top,
      sysBottom: r.bottom,
      boxTop: b.top,
      boxBottom: b.bottom,
      pagerTop: pager ? pager.getBoundingClientRect().top : null,
      panelTop: panel.getBoundingClientRect().top,
      coachText: bar.querySelector('.coach-line')?.textContent?.trim() ?? '',
      coachH: bar.getBoundingClientRect().height,
      coachLine: !!bar.querySelector('.coach-line'),
      svgH: [...sys.querySelectorAll('svg')].map((s) => Math.round(s.getBoundingClientRect().height)),
      tight: !!document.querySelector('.drill-staff[data-fit-tight]'),
      fit: box.getAttribute('data-ht-fit'),
      how: (() => { const h = document.querySelector('.task-brief .tb-how'); return h ? getComputedStyle(h).display : '-'; })(),
    };
  });
}

function fits(g: Geo, what: string) {
  console.log(what, JSON.stringify(g));
  expect(g.docScroll, `${what}: nothing to scroll`).toBeLessThanOrEqual(1);
  expect(g.sysTop, `${what}: the system's top is in its box`).toBeGreaterThanOrEqual(g.boxTop - 1);
  expect(g.sysBottom, `${what}: the system's bottom is in its box (not clipped)`).toBeLessThanOrEqual(g.boxBottom + 1);
  expect(g.sysBottom, `${what}: nothing of the system under the row below the score`).toBeLessThanOrEqual(g.nextTop + 1);
  if (g.pagerTop !== null) expect(g.pagerTop, `${what}: the pager is under the system, not over it`).toBeGreaterThanOrEqual(g.sysBottom - 1);
  expect(g.panelTop, `${what}: the take panel is under the score`).toBeGreaterThanOrEqual(g.boxBottom - 1);
  // no blank card: the coach's card shows a line, or collapses to one row
  if (!g.coachLine || !g.coachText) expect(g.coachH, `${what}: an empty coach card collapses`).toBeLessThanOrEqual(64);
}

for (const vp of [
  { name: '320x640', width: 320, height: 640 },
  { name: '390x844', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
])
  test(`the hands-together system fits one screen, brief open and after "No input" (${vp.name})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    // the quick check (both hands) misses (synthesized), right and left hand clean (synthesized); back to both hands —
    // its brief opens on the hands-together system, and that take is on the MIDI stub (no notes: the notice)
    await page.addInitScript(() => ((window as unknown as { __probed?: boolean }).__probed = false));
    await midiSession(page, "if (/scale:11:R:/.test(s.drill)) window.__probed = true; if (/Both/.test(s.stage) && /scale:/.test(s.drill)) return window.__probed ? undefined : 'weak'; return 'clean';");
    await openKeySession(page, 11);
    // 1. the brief card open on the hands-together system (held with Pause)
    await expect(page.locator('.coach-run')).toHaveAttribute('data-drill', /scales:scale:11:RL:/, { timeout: 30_000 });
    await expect(page.locator('.coach-run')).toHaveAttribute('data-drill', /scales:scale:11:R:/, { timeout: 90_000 });
    await expect(page.locator('.coach-run')).toHaveAttribute('data-drill', /scales:scale:11:RL:/, { timeout: 120_000 });
    await page.locator('[data-task-brief]').waitFor({ timeout: 30_000 });
    // the fit holds still (it once grew and shrank every frame at 320×640, and the brief's Pause could not be pressed)
    const fitsSeen = await page.evaluate(async () => {
      const seen = new Set<string>();
      for (let k = 0; k < 30; k++) {
        const st = document.querySelector('.coach-run .drill-staff') as HTMLElement | null;
        seen.add(`${st?.getAttribute('data-ht-fit')}|${st?.style.maxHeight}`);
        await new Promise((r) => requestAnimationFrame(() => r(0)));
      }
      return [...seen];
    });
    expect(fitsSeen, 'the staff size holds still over 30 frames').toHaveLength(1);
    const pause = page.locator('[data-brief-pause]');
    if (await pause.isVisible().catch(() => false)) await pause.click();
    await page.waitForTimeout(800);
    await expect(page.locator('.drill-staff.ht').first()).toBeVisible();
    await page.screenshot({ path: `${SHOT}/brief-${vp.name}.png` });
    fits(await geo(page), `brief ${vp.name}`);
    // 2. a take with no input: the notice
    await page.locator('[data-brief-ready]').click();
    await expect(page.locator('.kit-warn, [data-no-input]').filter({ hasText: /No input arrived/ })).toBeVisible({ timeout: 90_000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${SHOT}/no-input-${vp.name}.png` });
    fits(await geo(page), `no input ${vp.name}`);
  });
