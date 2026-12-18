import { expect, test } from '@playwright/test';

// SPEC-LEVEL-TEST-ADAPTIVE v0.4: the piano test walks the sub-areas (units) in dependency order, one take per probe;
// a miss moves on (the bracket closes), never the same take twice. Too hard everywhere: every unit is placed at its start.
test('piano level test: units in order, a miss moves on, the result names every sub-area', async ({ page }) => {
  await page.goto('/?sim=1#/drills');
  await page.locator('[data-drills-test]').click();
  await expect(page.locator('[data-level-test="piano"]')).toBeVisible();
  await expect(page.locator('.lt-sections')).toHaveCount(0); // the old hand-written sections are gone
  await page.locator('[data-test-start]').click();
  const probe = page.locator('[data-test-probe]');
  // owner 2026-12-17 (evening): with no Reading or By-ear level yet, the test opens with those units
  await expect(probe).toHaveAttribute('data-test-unit', /^(melodic|harmonic|transpose|reading)(@|$)/);
  // the first probe opens with its brief; the count-in waits for Ready
  await expect(probe).toHaveAttribute('data-test-brief', 'open');
  await expect(page.locator('[data-task-brief]')).toBeVisible();
  await expect(page.locator('.lt2-orient')).toBeVisible();
  const seen: string[] = [];
  for (let k = 0; k < 60; k++) {
    await expect(page.locator('[data-lt-result], [data-test-probe]').first()).toBeVisible();
    if (await page.locator('[data-lt-result]').isVisible()) break;
    // SPEC-PRESENTATION-MODES (owner 2026-12-18): a Harmony chord-name miss is re-probed once on the same step, written out
    if (!(await probe.getAttribute('data-test-reprobe'))) seen.push(`${await probe.getAttribute('data-test-unit')}:${await probe.getAttribute('data-test-step')}`);
    await page.locator('[data-test-too-hard]').click();
  }
  await expect(page.locator('[data-lt-result="course"]')).toBeVisible();
  // never the same take twice; several units asked
  expect(new Set(seen).size).toBe(seen.length);
  expect(new Set(seen.map((x) => x.split(':')[0])).size).toBeGreaterThanOrEqual(5);
  // every set of marks has its legend
  await expect(page.locator('.lt2-legend')).toBeVisible();
});

// Owner 2026-11-24: after a take the test moves on by itself, but a new probe never counts in by itself — its brief
// waits for Ready. The take stays on screen with its move line (SPEC §13) first.
test('piano level test: Ready starts the take; the move line shows; the next probe waits on its brief', async ({ page }) => {
  await page.addInitScript(() => ((window as unknown as { __fakeTake: string }).__fakeTake = 'clean'));
  await page.goto('/?sim=1#/drills');
  await page.locator('[data-drills-test]').click();
  await page.locator('[data-test-start]').click();
  const probe = page.locator('[data-test-probe]');
  // past the opening Reading / By-ear units (owner 2026-12-17 evening) to a played unit
  for (let k = 0; k < 20 && /^(melodic|harmonic|transpose|sing|reading)(@|$)/.test((await probe.getAttribute('data-test-unit')) ?? ''); k++) await page.locator('[data-test-too-hard]').click();
  await expect(probe).toHaveAttribute('data-test-brief', 'open');
  const first = await probe.getAttribute('data-test-step');
  // the sim's one-time timing calibration may ask first: skip it
  const skipCalib = page.locator('button', { hasText: /^Skip: / });
  await expect(page.locator('[data-brief-ready]').or(skipCalib).first()).toBeVisible();
  if (await skipCalib.count()) await skipCalib.first().click();
  await page.locator('[data-brief-ready]').click();
  await expect(page.locator('[data-lt-verdict]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-lt-move]')).toBeVisible();
  // a clean take moves up (another step): its brief shows and waits — no verdict, however long
  await expect(probe).not.toHaveAttribute('data-test-step', first!, { timeout: 25_000 });
  await expect(probe).toHaveAttribute('data-test-brief', 'open');
  await page.waitForTimeout(2000);
  await expect(page.locator('[data-lt-verdict]')).toHaveCount(0);
  await expect(page.locator('[data-brief-ready]')).toBeVisible();
});

for (const inst of ['guitar', 'bass'] as const)
  test(`${inst} level test: the course's areas on the one engine, a miss moves on`, async ({ page }) => {
    await page.goto('/?sim=1#/drills');
    await page.locator(`[data-inst="${inst}"]`).click();
    await page.locator('[data-drills-test]').click();
    await expect(page.locator(`[data-level-test="${inst}"]`)).toBeVisible();
    await page.locator('[data-test-start]').click();
    const probe = page.locator('[data-test-probe]');
    await expect(probe).toBeVisible();
    const seen: string[] = [];
    for (let k = 0; k < 60; k++) {
      // the next probe or the result (the last miss can end the test between the check and the read)
      await expect(page.locator('[data-lt-result], [data-test-probe]').first()).toBeVisible();
      if (await page.locator('[data-lt-result]').isVisible()) break;
      seen.push(`${await probe.getAttribute('data-test-unit')}:${await probe.getAttribute('data-test-step')}`);
      await page.locator('[data-test-too-hard]').click();
    }
    await expect(page.locator('[data-lt-result]')).toBeVisible();
    expect(new Set(seen).size).toBe(seen.length);
    expect(new Set(seen.map((x) => x.split(':')[0])).size).toBeGreaterThanOrEqual(3);
  });

// SPEC-LEVEL-TEST-ADAPTIVE (one engine): the voice course's test runs its registry units through the same bracket; each
// take in the real exercise screen; "Too hard — next" moves on (a miss), never the same take twice.
test('voice level test: the voice units on the one engine, each take in the real exercise screen', async ({ page }) => {
  await page.goto('/?sim=1#/vocal');
  await page.locator('[data-voice-probe]').click();
  await expect(page.locator('[data-voice-test]')).toBeVisible();
  await page.locator('[data-test-start]').click();
  const probe = page.locator('.vlt-head[data-test-unit]');
  await expect(probe).toBeVisible();
  await expect(page.locator('.pn-click').first()).toBeVisible(); // the click / now-cue of the real screen
  const seen: string[] = [];
  for (let k = 0; k < 80; k++) {
    await expect(page.locator('[data-level-test-done], .vlt-head[data-test-unit]').first()).toBeVisible();
    if (await page.locator('[data-level-test-done]').isVisible()) break;
    seen.push(`${await probe.getAttribute('data-test-unit')}:${await probe.getAttribute('data-test-step')}`);
    await page.locator('[data-test-too-hard]').click();
  }
  await expect(page.locator('[data-level-test-done]')).toBeVisible();
  expect(new Set(seen).size).toBe(seen.length);
  expect(new Set(seen.map((x) => x.split(':')[0])).size).toBeGreaterThanOrEqual(3);
});

// Never lose progress: the voice test left half-way continues at the same probe.
test('voice level test continues where it was left', async ({ page }) => {
  await page.goto('/?sim=1#/vocal');
  await page.locator('[data-voice-probe]').click();
  await page.locator('[data-test-start]').click();
  const probe = page.locator('.vlt-head[data-test-unit]');
  await expect(probe).toBeVisible();
  await page.locator('[data-test-too-hard]').click();
  await page.locator('[data-test-too-hard]').click();
  const third = `${await probe.getAttribute('data-test-unit')}:${await probe.getAttribute('data-test-step')}`;
  await page.reload();
  await page.locator('[data-voice-probe]').click();
  await page.locator('[data-test-resume]').click();
  await expect(probe).toBeVisible();
  expect(`${await probe.getAttribute('data-test-unit')}:${await probe.getAttribute('data-test-step')}`).toBe(third);
});
