// Coordinator 2026-12-22 (level test walk): before a take the learner sees whole lines of music — never a staff sliced
// at the foot of the score box. A box that can't hold every line shows whole lines and says which ("Lines 1–2 of 3").
// Walked over the first probes of the piano level test (Too hard moves on), at 390 × 844 and 1280 × 860.
import { expect, test } from '@playwright/test';
import { stubMidi, seedLearner } from './pieceScreenKit';

const GROUPS = ['byear', 'chordmelody', 'comping', 'coord', 'expression', 'form', 'grooves', 'harmony', 'improv', 'lines', 'melody', 'other', 'pitch', 'range', 'reading', 'repertoire', 'rhythm', 'solo', 'technique', 'theory', 'time', 'touch'];

for (const [w, h] of [
  [390, 844],
  [1280, 860],
] as const)
  test(`level test probes show whole lines only (${w}×${h})`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((g) => localStorage.setItem('toneturn.drillgroups', JSON.stringify(g)), GROUPS);
    await stubMidi(page);
    await seedLearner(page, 'he');
    await page.goto('/?lang=he#/drills');
    await page.locator('[data-drills-test]').click();
    await page.locator('[data-test-start]').click();
    const probe = page.locator('[data-test-probe]');
    await expect(probe).toBeVisible();
    const cut: string[] = [];
    let staffProbes = 0;
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(450);
      // (the end of a sitting: carry on)
      if (await page.locator('[data-test-sitting-end]').isVisible()) {
        await page.locator('[data-test-continue]').click();
        continue;
      }
      if (!(await probe.count())) break;
      // (a sight-reading probe opens on its look page, SPEC-READ-PREVIEW: Start ends it, then the take view below)
      if (await page.locator('[data-glance-page]').isVisible()) {
        await page.locator('[data-glance-start]').click();
        await page.waitForTimeout(300);
      }
      const step = await probe.getAttribute('data-test-step');
      const r = await page.evaluate(() => {
        const box = document.querySelector('.drill-run .score-view[data-score]') as HTMLElement | null;
        if (!box) return null;
        const b = box.getBoundingClientRect();
        const staves = [...box.querySelectorAll('.vf-stave')].map((s) => s.getBoundingClientRect());
        const sliced = staves.filter((s) => s.bottom > b.top + 1 && s.top < b.bottom - 1 && (s.top < b.top - 1 || s.bottom > b.bottom + 1));
        return { sliced: sliced.length, staves: staves.length };
      });
      if (r) {
        staffProbes++;
        if (r.sliced) cut.push(`${step}: ${r.sliced} staves cut`);
      }
      const hard = page.locator('[data-test-too-hard]');
      if (!(await hard.count())) break;
      await hard.click();
    }
    expect(staffProbes).toBeGreaterThan(5);
    expect(cut).toEqual([]);
  });
