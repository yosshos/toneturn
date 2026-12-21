import { expect, test, type Page } from '@playwright/test';
import { midiSession, openKeySession } from './keySessionKit';

// Owner principle (exercise fits one screen) and owner 2026-12-06 (B major key session): with the brief card open, or
// with the "No input arrived" notice, the hands-together system was cut at the bottom of its box (the bass staff had to
// be scrolled to), the take's panel sat over it, and the coach's card stood empty. Each state at 320×640, 390×844 and a
// desktop: one whole system in view, nothing over it, nothing to scroll, no blank card.
const SHOT = process.env.SHOT_DIR ?? 'test-results/one-screen-system';

test.describe.configure({ timeout: 240_000 });

type Geo = { docScroll: number; nextTop: number; sysTop: number; sysBottom: number; boxTop: number; boxBottom: number; pagerTop: number | null; panelTop: number; coachText: string; coachH: number; coachLine: boolean; coachCtl: number; svgH: number[]; tight: boolean; fit: string | null; how: string };

async function geo(page: Page): Promise<Geo> {
  return page.evaluate(() => {
    // staff part 4: the take's staff is ScoreView's one drawing (TakeStaff): the box is its score box, the system in view the
    // staves nearest its top (a grand staff: both), with what they draw outside the staves (stems, ledger lines, fingering)
    const box = document.querySelector('.coach-run .take-staff .score-view') as HTMLElement;
    const b = box.getBoundingClientRect();
    const staves = [...box.querySelectorAll('.vf-stave')].map((s) => s.getBoundingClientRect()).filter((q) => q.bottom > b.top + 2).sort((x, y) => x.top - y.top);
    const grand = !!document.querySelector('.coach-run .take-staff[data-hands-together]');
    const sysR = staves.filter((q) => q.top < staves[0].top + (grand ? staves[0].height * 3.2 : staves[0].height * 0.5));
    const r = { top: Math.min(...sysR.map((q) => q.top)), bottom: Math.max(...sysR.map((q) => q.bottom)) };
    const s0 = { ...r };
    for (const s of box.querySelectorAll('.vf-stavenote')) {
      const q = s.getBoundingClientRect();
      const mid = (q.top + q.bottom) / 2;
      if (mid < s0.top - 30 || mid > s0.bottom + 30) continue;
      r.top = Math.min(r.top, q.top);
      r.bottom = Math.max(r.bottom, q.bottom);
    }
    // the next row under the score (the keys strip) — nothing of the system may sit under it
    const nextTop = (box.closest('.take-staff')?.nextElementSibling as HTMLElement | null)?.getBoundingClientRect().top ?? Infinity;
    const pager = box.parentElement?.querySelector<HTMLElement>(':scope > .tab-pager') ?? null;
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
      coachCtl: bar.querySelectorAll('button, [role="button"], input, a').length,
      svgH: [...box.querySelectorAll('svg')].map((s) => Math.round(s.getBoundingClientRect().height)),
      tight: false, // (the old staff's tight fit; the shared staff gives way in its column instead: studio-screens.css)
      fit: box.querySelector('.score-inner')?.getAttribute('data-score-fit') ?? null,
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
  // no blank card: the coach's card shows a line or its controls (the tempo, Ready, End: since the card carries them), or collapses to one row
  if ((!g.coachLine || !g.coachText) && g.coachCtl === 0) expect(g.coachH, `${what}: an empty coach card collapses`).toBeLessThanOrEqual(64);
}

for (const vp of [
  { name: '320x640', width: 320, height: 640 },
  { name: '390x844', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
])
  test(`the hands-together system fits one screen, brief open and after "No input" (${vp.name})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    // a learner with no evidence opens a key on the right hand and goes R -> L -> both hands (SPEC-KEY-SESSION-2 2.1; the
    // timed hands-together check is for a learner with evidence, L-156): R and L are clean (synthesized); the hands-together
    // stage comes up on its brief, and its take is on the MIDI stub (no notes: the notice)
    // the score is what this test measures: pin the presentation to the staff (a stage after two learned hands is otherwise
    // played from the name first, SPEC-PRESENTATION-MODES, and draws no system on its brief)
    await page.addInitScript(() => ((window as unknown as { __mode?: string }).__mode = 'staff'));
    await midiSession(page, "if (/scale:11:RL:/.test(s.drill)) return undefined; return 'clean';");
    await openKeySession(page, 11);
    // 1. the brief card open on the hands-together system (held with Pause)
    await expect(page.locator('.coach-run')).toHaveAttribute('data-drill', /scales:scale:11:R:/, { timeout: 30_000 });
    await expect(page.locator('.coach-run')).toHaveAttribute('data-drill', /scales:scale:11:L:/, { timeout: 90_000 });
    await expect(page.locator('.coach-run')).toHaveAttribute('data-drill', /scales:scale:11:RL:/, { timeout: 120_000 });
    await page.locator('[data-task-brief]').waitFor({ timeout: 30_000 });
    // the fit holds still (it once grew and shrank every frame at 320×640, and the brief's Pause could not be pressed)
    const fitsSeen = await page.evaluate(async () => {
      const seen = new Set<string>();
      for (let k = 0; k < 30; k++) {
        const st = document.querySelector('.coach-run .take-staff .score-view') as HTMLElement | null;
        seen.add(`${Math.round(st?.getBoundingClientRect().height ?? 0)}|${st?.querySelector('.score-inner')?.getAttribute('data-score-fit') ?? ''}`);
        await new Promise((r) => requestAnimationFrame(() => r(0)));
      }
      return [...seen];
    });
    expect(fitsSeen, 'the staff size holds still over 30 frames').toHaveLength(1);
    const pause = page.locator('[data-brief-pause]');
    if (await pause.isVisible().catch(() => false)) await pause.click();
    await page.waitForTimeout(800);
    await expect(page.locator('.take-staff[data-hands-together]').first()).toBeVisible();
    await page.screenshot({ path: `${SHOT}/brief-${vp.name}.png` });
    fits(await geo(page), `brief ${vp.name}`);
    // 2. a take with no input: the notice
    await page.locator('[data-brief-ready]').click();
    await expect(page.locator('.kit-warn, [data-no-input]').filter({ hasText: /No input arrived/ })).toBeVisible({ timeout: 90_000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${SHOT}/no-input-${vp.name}.png` });
    fits(await geo(page), `no input ${vp.name}`);
  });
