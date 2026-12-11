import { expect, test, type Page } from '@playwright/test';

// The first lesson of the day shows the streak screen over the recap; dismiss it whenever it is in the way.
test.beforeEach(async ({ page }) => {
  await page.addLocatorHandler(page.locator('.streak-celebrate, [data-streak-sheet]'), async () => {
    await page.locator('.streak-celebrate .btn.primary, [data-streak-continue]').first().click();
  });
});

/** Degree answer for the current question, read from the key badge (B♭ major → 1, otherwise 5). */
async function correctDegree(page: Page): Promise<1 | 5> {
  const key = await page.locator('.key-badge').innerText();
  return /B♭|Si♭|סי♭/.test(key) ? 1 : 5;
}

async function pill(page: Page, i: number) {
  return page.locator('.pill').nth(i).getAttribute('class');
}

test.describe('home & language', () => {
  test('defaults to English with letter names @mobile', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    // First visit (SPEC-COURSE-START): the course's first-run hero starts the course; lesson 1 is one tap away.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Hear what is going on in the music/);
    await expect(page.locator('[data-course-start-cta]')).toHaveText('Start the course');
    await expect(page.getByRole('button', { name: 'Or start from lesson 1' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Voice' })).toHaveAttribute('aria-checked', 'true');
    // Touch targets on the main actions are at least 44px tall.
    const box = await page.locator('.first-run-cta').boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });

  test('Hebrew toggle → RTL and Do-Re-Mi names', async ({ page }) => {
    await page.goto('/');
    // The language picker lives in Settings (menu → Settings).
    await page.goto('/#/settings/language');
    await page.getByRole('radio', { name: 'עברית' }).first().click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^לשמוע מה קורה במוזיקה/);
    // persisted
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });
});

test.describe('lesson', () => {
  test('Buttons mode: three rounds to a 3/3 recap @mobile', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('radio', { name: 'Buttons' }).click();
    await page.getByRole('button', { name: 'Or start from lesson 1' }).click();
    await page.getByRole('button', { name: 'Skip intro' }).click();
    for (let i = 0; i < 3; i++) {
      await expect(page.locator('.pill').nth(i)).toHaveClass(/current/);
      const d = await correctDegree(page);
      const btn = page.locator(`.answer[data-answer="${d}"]`);
      await expect(btn).toBeEnabled();
      await btn.click();
      await btn.click({ force: true, trial: false }).catch(() => {}); // a double tap must not double-score
      await expect.poll(() => pill(page, i), { timeout: 60_000 }).toMatch(/correct/); // real-time audio
    }
    await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-cel-stats]')).toContainText('3/3');
    // Quick, right first time, no replays: a full fluency score.
    await expect(page.locator('.fluency-score')).toHaveAttribute('data-score', '100');
    await expect(page.locator('.star.won')).toHaveCount(3);
    await expect(page.getByRole('button', { name: /Replay 1/ })).toBeVisible();
    await page.getByRole('button', { name: 'Home' }).click();
    // Zoom-out D #2c: the one daily goal is minutes (30 by default); real practice never reads 0, and no XP goal.
    await expect(page.locator('.tc-goal[data-today-goal="minutes"]')).toContainText(/[1-9]\d*\/30/);
    await expect(page.locator('.tc-goal')).not.toContainText('XP');
    // Today (SPEC-TODAY): the workout and one small Find my level button — no topic list, no tools, no account card.
    await expect(page.locator('.tab[data-tab="home"]')).toContainText('Today');
    await expect(page.locator('.wk-card')).toBeVisible();
    await expect(page.locator('main.home [data-topic]')).toHaveCount(0);
    await expect(page.locator('main.home .tool-card, main.home .domain-tile, main.home .account-card')).toHaveCount(0);
    await expect(page.locator('[data-find-level]')).toHaveCount(1);
    await page.locator('[data-find-level]').click();
    await expect(page.locator('.level-sheet [data-level-all]')).toBeVisible();
    // Owner 2026-11-13: the ear course's own test — no voice or instrument. Since 82c3ac48 the Ear test also covers
    // transposing and expression (the creative area), so it is COURSE_AREAS.ear's four plus creative.
    await expect(page.locator('.level-sheet [data-domain]')).toHaveCount(5);
    await expect(page.locator('.level-sheet [data-domain="creative"]')).toHaveCount(1);
    await expect(page.locator('.level-sheet [data-domain="voice"], .level-sheet [data-domain="instrument"]')).toHaveCount(0);
    await expect(page.locator('.level-sheet [data-level-all]')).toContainText('The whole course');
  });

  test('Voice mode (simulator): hands-free after one Start', async ({ page }) => {
    await page.goto('/?sim=1');
    await expect(page.locator('.sim-banner')).toBeVisible();
    await page.getByRole('button', { name: 'Or start from lesson 1' }).click();
    await page.getByRole('button', { name: 'Use my voice & start' }).click();
    // No further interaction.
    await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible({ timeout: 120_000 });
    // Script: right, wrong→right, right
    await expect(page.locator('[data-cel-stats]')).toContainText('2/3');
    await expect(page.locator('.recap-row').nth(1)).toHaveClass(/correct-retry/);
    // Simulator keeps progress only in memory: nothing survives a reload.
    await page.getByRole('button', { name: 'Home' }).click();
    await page.reload();
    await expect(page.locator('.first-run-cta')).toBeVisible(); // back to the first visit: nothing was kept
  });

  test('Buttons → Voice mid-question keeps the attempt history', async ({ page }) => {
    await page.goto('/?sim=1');
    await page.getByRole('radio', { name: 'Buttons' }).click();
    await page.getByRole('button', { name: 'Or start from lesson 1' }).click();
    await page.getByRole('button', { name: 'Skip intro' }).click();
    const d = await correctDegree(page);
    const wrong = page.locator(`.answer[data-answer="${d === 1 ? 5 : 1}"]`);
    await expect(wrong).toBeEnabled();
    await wrong.click();
    await expect(page.locator('.feedback')).toContainText('Not quite');
    await page.getByRole('radio', { name: 'Voice' }).click();
    // Simulator answers correctly on the replayed prompt → correct on retry, no XP.
    await expect.poll(() => pill(page, 0), { timeout: 60_000 }).toMatch(/correct-retry/);
    await expect(page.getByRole('radio', { name: 'Voice' })).toHaveAttribute('aria-checked', 'true');
  });

  test('mic denied: capture error panel, then Switch to buttons continues', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Or start from lesson 1' }).click();
    await page.getByRole('button', { name: 'Use my voice & start' }).click();
    const panel = page.locator('.perm-panel');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('Microphone capture');
    await expect(panel).toContainText('permission-denied');
    await expect(panel).toContainText(/NotAllowedError|NotSupportedError/); // raw browser error is shown verbatim
    await panel.getByRole('button', { name: 'Switch to buttons' }).click();
    await page.getByRole('button', { name: 'Skip intro' }).click();
    await expect(page.locator('.answer')).toHaveCount(2);
    for (let i = 0; i < 3; i++) await expect(page.locator('.pill').nth(i)).toHaveClass(/pending/);
  });
});

test.describe('voice check', () => {
  test('fake microphone yields a signal and a pitch', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    // SPEC-DESIGN-PASS §7.3: the old address opens Settings › Instruments & devices; technical rows are folded
    await page.goto('/#/diagnostics');
    await expect(page).toHaveURL(/#\/settings\/devices/);
    await expect(page.locator('[data-device="mic"] .dv-tech dt', { hasText: 'secure context' })).toBeHidden();
    await page.locator('[data-test-mic]').click();
    await expect(page.locator('.dv-support .log')).toContainText('capture opened');
    await expect(page.locator('.meter-wrap')).toContainText('hearing sound', { timeout: 10_000 });
    await expect(page.locator('.meter-wrap')).toContainText('Hz');
    await expect(page.locator('[data-device-status="mic"]')).toHaveText('Ready · hearing sound');
  });

  test('denied microphone is classified as capture/permission-denied', async ({ page }) => {
    await page.goto('/#/diagnostics');
    await page.locator('[data-test-mic]').click();
    await expect(page.locator('.err-box')).toContainText('capture/permission-denied');
  });
});

test.describe('settings', () => {
  test('naming override, Hebrew narration example uses במול, the Kokoro narrator card', async ({ page }) => {
    // Automated runs never download the voice model (nor its worker / WASM), even with the narrator switched on.
    const voiceReqs: string[] = [];
    page.on('request', (r) => {
      if (/huggingface\.co|kokoroWorker|ort-wasm/.test(r.url())) voiceReqs.push(r.url());
    });
    await page.goto('/#/settings/language');
    const example = page.locator('.example');
    await expect(example).toContainText('B♭');
    await expect(example).toContainText('B flat');
    await page.getByRole('radio', { name: 'Do Re Mi' }).click();
    await expect(example).toContainText('Si♭');
    await expect(example).toContainText('Si flat');
    // Narration in Hebrew + Auto naming → סי במול (never "פלאט").
    await page.getByRole('radiogroup', { name: 'Note names' }).getByRole('radio', { name: 'Auto', exact: true }).click();
    await page.getByRole('radiogroup', { name: 'Narration in' }).getByRole('radio', { name: 'עברית' }).click();
    await expect(example).toContainText('סי במול');
    await expect(example).not.toContainText('פלאט');
    // 0.65: one English voice (Kokoro, on the device) with its status and an on/off switch; no OS voice picker.
    await expect(page.locator('.voice-list')).toHaveCount(0);
    const status = page.locator('[data-kokoro]');
    await expect(status).toContainText('Kokoro voice');
    await expect(status).toHaveAttribute('data-kokoro', 'off');
    const use = page.locator('[data-narrator-toggle]');
    await use.check();
    await page.getByRole('radiogroup', { name: 'Narration in' }).getByRole('radio', { name: 'English' }).click();
    await page.locator('[data-narrator-preview]').click();
    await page.waitForTimeout(500);
    await expect(status).toHaveAttribute('data-kokoro', 'off');
    expect(voiceReqs).toEqual([]);
  });
});

test.describe('more lessons', () => {
  test('completing lesson 1 moves the path on', async ({ page }) => {
    // IA 2026-12-07: the path screen is gone; its old address lands on Progress › Overview ("What's next").
    await page.goto('/#/path');
    await expect(page).toHaveURL(/#\/skills/);
    await page.goto('/');
    await page.reload();
    await page.getByRole('radio', { name: 'Buttons' }).click();
    await page.getByRole('button', { name: 'Or start from lesson 1' }).click();
    await page.getByRole('button', { name: 'Skip intro' }).click();
    for (let i = 0; i < 3; i++) {
      await expect(page.locator('.pill').nth(i)).toHaveClass(/current/);
      const d = await correctDegree(page);
      const btn = page.locator(`.answer[data-answer="${d}"]`);
      await expect(btn).toBeEnabled();
      await btn.click();
      await expect.poll(() => pill(page, i), { timeout: 60_000 }).toMatch(/correct/);
    }
    await expect(page.getByRole('button', { name: /Next lesson/ })).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: 'Home' }).click();
    // Today's workout leads with the next path step (no longer the finished lesson).
    await expect(page.locator('.wk-title')).not.toContainText('two homes');
    // The finished lesson counts on the path wherever it was played (spec AF): it is no longer a step ahead in What's next.
    await page.locator('.tab[data-tab="skills"]').click();
    await expect(page.locator('[data-next-step="lesson:bflat-two-homes"]')).toHaveCount(0);
  });

  test('Major or minor (simulator, hands-free)', async ({ page }) => {
    await page.goto('/?sim=1&unlock=all#/path');
    await page.getByRole('button', { name: /^\d+\. Major or minor/ }).click();
    await page.getByRole('button', { name: 'Use my voice & start' }).click();
    await expect(page.locator('.intro-card')).toHaveCount(2);
    await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible({ timeout: 140_000 });
    await expect(page.locator('[data-cel-stats]')).toContainText('4/5');
  });

  test('Sing home & five (simulator): live tuner and per-attempt pitch feedback', async ({ page }) => {
    await page.goto('/?sim=1&unlock=all#/path');
    await page.getByRole('button', { name: /^\d+\. Sing home & five/ }).click();
    await page.getByRole('button', { name: 'Use my voice & start' }).click();
    await page.getByRole('button', { name: 'Skip intro' }).click();
    await expect(page.locator('.tuner')).toBeVisible();
    await expect(page.locator('.feedback')).toContainText(/Spot on|A little low/, { timeout: 60_000 });
    await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible({ timeout: 120_000 });
    await expect(page.locator('[data-cel-stats]')).toContainText('2/3');
    await expect(page.locator('.recap-row').nth(1)).toContainText('low');
  });
});

test('settings: seven categories with current values; a section opens its groups, search finds any group', async ({ page }) => {
  await page.goto('/#/settings');
  await expect(page.locator('.set-sec')).toHaveCount(7); // SPEC-DESIGN-PASS §7.2
  await expect(page.locator('.set-sec[data-set-nav="inst"] small')).toContainText('Microphone'); // SPEC-INPUT-SOURCE R2: what is connected now
  await page.locator('.set-sec[data-set-nav="inst"]').click();
  // SPEC-DESIGN-PASS §7.3: device cards first; the MIDI card's action opens the keyboard's settings under My instruments
  await expect(page.locator('[data-device]')).toHaveCount(5);
  await page.locator('[data-midi-how]').click();
  await expect(page.getByRole('radiogroup', { name: 'MIDI keyboard' })).toBeVisible();
  await page.locator('[data-set-back]').click();
  await page.locator('.set-search').fill('midi');
  await expect(page.locator('.set-group[data-group="midi"]')).toHaveCount(1);
});
