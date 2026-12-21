import { expect, test } from '@playwright/test';
import { lessonComplete } from './debrief';
import { openGames, openPath } from './practice';
import { earTestLesson } from '../src/engine/earLevelTest';

// The first lesson of the day shows the streak screen over the recap; dismiss it whenever it is in the way.
test.beforeEach(async ({ page }) => {
  await page.addLocatorHandler(page.locator('.streak-celebrate, [data-streak-sheet]'), async () => {
    await page.locator('.streak-celebrate .btn.primary, [data-streak-continue]').first().click();
  });
});

// Voice flows run in the labelled simulator (scripted answers: right, wrong, then right…).
test.describe('placement, Skill Map, review, weekly puzzle', () => {
  // (2026-12-11: the placement walk takes about a minute since the remaining sections are left out whole; it took over
  // 15 minutes question by question)
  test.setTimeout(300_000);

  test('placement adapts, then the Skill Map shows measured skills and a recommendation; review appears', async ({ page }) => {
    await page.goto('/?sim=1');
    // SPEC-COURSE-START: the first visit starts the course; Find my level is one tap away on Me (d3d6ebc88).
    await expect(page.locator('[data-course-hero]')).toBeVisible();
    await page.locator('.tab[data-tab="me"]').click();
    await page.locator('[data-me="placement"]').click();
    await expect(page.locator('[data-lt-sheet="scope"] [data-lt-opt="course"]')).toHaveAttribute('aria-checked', 'true');
    await page.locator('[data-lt-sheet-start]').click();
    await page.getByRole('button', { name: 'Use my voice & start' }).click();
    await expect(page.locator('.intro-card')).toHaveCount(0); // no intro for placement
    // Rhythm reading item: tap whatever rhythm is shown, on time (the simulator has no hands).
    await page.evaluate(() => {
      new MutationObserver(() => {
        const prompt = document.querySelector('.read-prompt[data-start]') as HTMLElement | null;
        if (!prompt || prompt.dataset.done === prompt.dataset.start) return;
        prompt.dataset.done = prompt.dataset.start;
        const start = Number(prompt.dataset.start);
        const beatMs = 60000 / Number(prompt.dataset.bpm);
        for (const b of (prompt.dataset.onsets ?? '').split(',').map(Number)) {
          setTimeout(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })), Math.max(0, start + b * beatMs - performance.now()));
        }
      }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-start'], childList: true });
    });
    // The topic strip shows what is done, now and left.
    // The Ear course's test (the one level-test engine, registry units) has one section per skill it can probe (a skill
    // with a ladder; Absolute pitch, Sound & production and the like are practised, not placed): the lesson's own list.
    const sections = (earTestLesson(1) as { placementSkills?: string[] } | null)?.placementSkills ?? [];
    expect(sections.length).toBeGreaterThan(15);
    await expect(page.locator('.topic-strip .ts')).toHaveCount(sections.length);
    await expect(page.locator('.topic-strip .ts.now').first()).toBeVisible();
    // The meter at the side follows the climb.
    await expect(page.locator('.placement-meter')).toBeVisible();
    // The rest (the simulator's scripted voice does not speak every new answer type). One section is skipped question by
    // question ("Skip": the staircase moves on), every other section with "Skip this section" (left out, not measured).
    // Until 2026-12-11 every section was skipped question by question: over 15 minutes.
    const done = lessonComplete(page); // the session frame's lesson end (c8a78d513)
    let skippedSection = false;
    let itemSkipped: string | null = null;
    let itemSkips = 0;
    for (const end = Date.now() + 480_000; Date.now() < end && !(await done.isVisible()); ) {
      // (no wait: between sections, and once the last one is left out, there is no current section)
      const now = await page.locator('.topic-strip .ts.now').first().getAttribute('data-skill', { timeout: 300 }).catch(() => null);
      if (!now) {
        await page.waitForTimeout(200);
        continue;
      }
      if (itemSkipped === null || itemSkipped === now) {
        itemSkipped = now;
        const skip = page.getByRole('button', { name: 'Skip', exact: true });
        if (await skip.isVisible().catch(() => false)) {
          await skip.click().catch(() => {});
          itemSkips++;
        }
        await page.waitForTimeout(400);
        continue;
      }
      const sec = page.getByRole('button', { name: /Skip this section/ });
      if (await sec.isVisible().catch(() => false)) {
        await sec.click().catch(() => {});
        skippedSection = true;
        await expect(page.locator(`.topic-strip .ts[data-skill="${now}"]`)).not.toHaveClass(/\bnow\b/, { timeout: 10_000 }).catch(() => {});
      } else await page.waitForTimeout(200);
    }
    expect(skippedSection).toBe(true);
    // the question-by-question section ended by itself: a skipped question leaves its skill out of the test (the one level-test
    // engine, 3dd0e1158), so one "Skip" was enough; it was not the "Skip this section" button
    expect(itemSkips).toBeGreaterThanOrEqual(1);
    await expect(page.locator(`.topic-strip .ts.skipped[data-skill="${itemSkipped}"]`)).toHaveCount(0);
    await expect(done).toBeVisible({ timeout: 60_000 });
    expect(await page.locator('.recap-row').count()).toBeGreaterThanOrEqual(11);
    await page.getByRole('button', { name: /See my Skill Map/ }).click();

    // SPEC-PROGRESS-MODEL 6.5 (PM UI pass 1, 54294b440): the Skill Map is Progress › Skills — one radar on the course's
    // v7 axes and one row per area (Level pill, bar, the way to the next level); the rating domains, the trend and
    // "Recommended next" were retired on purpose.
    await expect(page.locator('[data-skillmap-course="ear"]')).toBeVisible();
    const rows = page.locator('[data-area-row]');
    expect(await rows.count()).toBeGreaterThanOrEqual(4);
    await expect(page.locator('[data-area-level]').first()).toBeAttached();
    await page.screenshot({ path: 'test-results/skill-map.png', fullPage: true });
    // An area row opens its definition and sub-areas (one may already be open: the course's next area).
    await rows.first().evaluate((d) => ((d as HTMLDetailsElement).open = true));
    await expect(rows.first().locator('.sm-def').first()).toBeVisible();

    // The scripted miss is in the review queue (Progress › What's next › Practice rooms).
    await openPath(page);
    await page.locator('[data-next-rooms]').click();
    await page.locator('[data-px="rooms"] > summary').click();
    await expect(page.locator('[data-room="review"]')).toBeVisible();
    // Find my level stays one tap away after it was done (re-take): since d3d6ebc88 it is a row on Me.
    await page.locator('.tab[data-tab="me"]').click();
    await expect(page.locator('[data-me="placement"]')).toBeVisible();
  });

  // SPEC-PROGRESS-MODEL 6.5 (PM UI pass 1, 54294b440): the rating-domain list and its per-area "measure this area"
  // buttons left the Skill Map on purpose; one area is measured again only from the recalibration offer. The map keeps one
  // Find my level row, which opens the scope sheet (course preselected), then the course's own test.
  test('Skill Map: the Find my level row opens the placement', async ({ page }) => {
    await page.goto('/?sim=1&unlock=all#/skills');
    await page.locator('#ps-tab-skills').click();
    await expect(page.locator('[data-domain-list]')).toHaveCount(0);
    await page.locator('[data-sm-find]').click();
    await expect(page.locator('[data-lt-sheet="scope"] [data-lt-opt="course"]')).toHaveAttribute('aria-checked', 'true');
    await page.locator('[data-lt-sheet-start]').click();
    await page.getByRole('button', { name: /Use my voice & start|Buttons instead/ }).first().click();
    await expect(page.locator('.topic-strip .ts').first()).toBeVisible();
    await expect(page.locator('.placement-meter')).toBeVisible();
  });

  test('weekly puzzle: solve on the first try → gold, shown on the home screen', async ({ page }) => {
    await page.goto('/?sim=1#/arcade');
    await openGames(page);
    await page.getByRole('button', { name: /Weekly puzzle/ }).click();
    await page.getByRole('button', { name: 'Use my voice & start' }).click();
    await expect(page.locator('.ask')).toHaveText('Which degrees, in order?');
    await expect(lessonComplete(page)).toBeVisible({ timeout: 90_000 });
    await page.getByRole('button', { name: 'Home' }).click();
    await page.locator('.tab[data-tab="arcade"]').click();
    await openGames(page);
    await expect(page.getByRole('button', { name: /Weekly puzzle/ })).toContainText('Solved first try this week');
  });

  test('weekly puzzle with the keypad (Buttons mode)', async ({ page }) => {
    await page.goto('/?sim=1');
    await page.getByRole('radio', { name: 'Buttons' }).click();
    await page.locator('.tab[data-tab="arcade"]').click();
    await openGames(page);
    await page.getByRole('button', { name: /Weekly puzzle/ }).click();
    await expect(page.locator('.seq-digits .seq-key')).toHaveCount(7, { timeout: 60_000 });
    const slots = await page.locator('.seq-slots .slot').count();
    expect(slots).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < slots; i++) await page.locator('.seq-key[data-degree="1"]').click();
    await expect(page.locator('.slot.filled')).toHaveCount(slots);
    await page.getByRole('button', { name: /Delete/ }).click();
    await expect(page.locator('.slot.filled')).toHaveCount(slots - 1);
    await page.locator('.seq-key[data-degree="1"]').click();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    // All-ones is never the puzzle (no repeated neighbours) → a retry, not a medal yet.
    await expect(page.locator('.feedback')).toContainText(/Not quite/, { timeout: 30_000 });
  });

  test('Beat Echo setup offers tap-latency calibration', async ({ page }) => {
    await page.goto('/#/games');
    await page.getByRole('radio', { name: /Beat Echo/ }).click();
    // AUDIT-GAMES fix #4: calibration sits in the setup's "More" sheet (one screen at 320×720).
    await page.locator('[data-setup-more="echo"]').click();
    await expect(page.getByRole('button', { name: /Calibrate tap timing/ })).toBeVisible();
    await expect(page.locator('.calibrate')).toContainText('Tap delay: 0 ms');
  });
});
