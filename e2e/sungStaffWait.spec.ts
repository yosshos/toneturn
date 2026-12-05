import { expect, test } from '@playwright/test';
import { openSungTopic, singUntil, stimStarts, watchStimulus } from './sungStaffKit';

// SPEC-EAR-SUNG-CHORD §3.2.5 (S4 of round 13): the real "drawn" signal reaches the controller. With VexFlow in the
// cache (after a drawn question), two sung questions in a row start their stimulus with data-staff-wait 'latched' or
// 'signal' — never 'timeout'. A missing link anywhere in ScoreView → SungStaff → Lesson → ctrl.staffReady gives
// 'timeout' (1.5 s of silence a question) and fails here.
test.use({ serviceWorkers: 'block', permissions: ['microphone'], viewport: { width: 390, height: 844 }, hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

test('with VexFlow cached, the staff wait never times out', async ({ page }) => {
  await watchStimulus(page);
  await openSungTopic(page);
  await expect(page.locator('.sung-staff .vf-stave').first()).toBeAttached({ timeout: 60_000 });
  await singUntil(page, 3);
  const starts = await stimStarts(page);
  // every question after the first drawn one: VexFlow cached
  const later = starts.slice(1, 3);
  for (const s of later) {
    expect(s.kind).toBe('kind-sing-seq');
    expect(['latched', 'signal'], JSON.stringify(s)).toContain(s.wait);
    expect(s.vfStave, JSON.stringify(s)).toBe(true);
  }
  expect(starts.every((s) => s.wait !== 'timeout'), JSON.stringify(starts)).toBe(true);
});
