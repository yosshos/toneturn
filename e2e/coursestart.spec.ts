import { expect, test, type Page } from '@playwright/test';
import { openPath } from './practice';

// How a course starts (docs/SPEC-COURSE-START.md): onboarding → the first course's welcome card ("Where are you?")
// → setup as a musical moment (simulated) → the taste lesson → the measured first win → what next. One phone screen
// per step (390 × 844). Voice runs in the labelled simulator (?sim=1), so settings live in memory for each test.
test.use({ viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await page.addLocatorHandler(page.locator('.streak-celebrate, [data-streak-sheet]'), async () => {
    await page.locator('.streak-celebrate .btn.primary, [data-streak-continue]').first().click();
  });
});

const fits = async (page: Page, what: string) => {
  await page.screenshot({ path: `test-results/cs-${what.replace(/\W+/g, '-')}.png`, fullPage: true });
  const over = await page.evaluate(() => document.scrollingElement!.scrollHeight - window.innerHeight);
  expect(over, `${what} fits one phone screen`).toBeLessThanOrEqual(4);
};

/** Onboarding to the end of the entry: one course (SPEC-COURSE-ENTRY D1), then its Tracks step when it has one. */
async function onboard(page: Page, course: string, url = '/?sim=1&welcome=1&lang=en') {
  await page.goto(url);
  await page.locator('[data-ob="start"]').click();
  await page.locator('[data-ob="listen"]').click();
  await expect(page.locator('[data-ob="taste-0"]')).toBeEnabled({ timeout: 10_000 });
  await page.locator('[data-ob="taste-0"]').click();
  await page.locator('[data-ob="taste-next"]').click();
  await page.locator(`[data-ob="course-${course}"]`).click();
  await page.locator('[data-ob="courses-next"]').click();
  await tracks(page, course);
}

/** E2 Tracks (skipped when the course has nothing to pick: drums): Continue with the defaults. */
async function tracks(page: Page, course: string) {
  const step = page.locator(`[data-course-start="tracks"][data-cs-course="${course}"]`);
  await expect(step.or(page.locator(`[data-course-start="welcome"][data-cs-course="${course}"]`))).toBeVisible();
  if (await step.isVisible()) {
    await fits(page, `${course} tracks`);
    await step.locator('[data-tracks-next]').click();
  }
}

/** E4 "How shall we begin?" ("New to this" skips it): "I play well" lists the level test first. */
async function begin(page: Page, course: string, report: 'bit' | 'well', pick: 'test' | 'zero') {
  const e4 = page.locator(`[data-course-start="start"][data-cs-course="${course}"]`);
  await expect(e4).toBeVisible();
  await expect(e4.locator('[data-start-choice]').first()).toHaveAttribute('data-start-choice', report === 'well' ? 'test' : 'zero');
  await fits(page, `${course} begin`);
  await e4.locator(`[data-start-choice="${pick}"]`).click();
}

/** The welcome card: promise, ladder, "Where are you?" — on one screen. */
async function welcome(page: Page, course: string, report: 'new' | 'bit' | 'well') {
  const w = page.locator(`[data-course-start="welcome"][data-cs-course="${course}"]`);
  await expect(w).toBeVisible();
  await expect(w.locator('.cs-ladder li')).toHaveCount(4);
  await fits(page, `${course} welcome`);
  await page.locator(`[data-report="${report}"]`).click();
  // Phase 6 (SPEC-EAR-AND-READING §8.3): an instrument course asks two 1–5 self-ratings (by ear, from notes);
  // zoom-out D #6: a complete beginner skips them and goes straight to music.
  if (report === 'new') await expect(page.locator('[data-course-start="ratings"]')).toHaveCount(0);
  else if (course !== 'ear' && course !== 'voice') {
    const r = page.locator(`[data-course-start="ratings"][data-cs-course="${course}"]`);
    await expect(r).toBeVisible();
    await fits(page, `${course} ratings`);
    await r.locator('[data-cs-rate="ear"] [data-rate="4"]').click();
    await r.locator('[data-cs-rate="reading"] [data-rate="2"]').click();
    await r.locator('[data-cs-ratings-done]').click();
  }
}

/** Setup: the simulator "plays" a note (or the listening check picks headphones); drums skip the kit wizard. */
async function setup(page: Page, course: string) {
  await expect(page.locator(`[data-course-start="setup"][data-cs-course="${course}"]`)).toBeVisible();
  if (course === 'ear') {
    await fits(page, `${course} setup`);
    await page.locator('[data-setup-play]').click();
    await page.locator('[data-setup-headphones]').click();
  } else if (course === 'drums') {
    await page.locator('[data-setup-skip]').click();
  } else {
    await fits(page, `${course} setup`);
    await page.locator('[data-setup-listen]').click();
    await expect(page.locator('[data-heard]')).toBeVisible({ timeout: 10_000 });
    // SPEC-COURSE-ENTRY §5: a driven browser has the latency gate off (no ?latgate), so the route reads calibrated: one line, no card
    await expect(page.locator('[data-lat-already]')).toBeVisible();
    await fits(page, `${course} setup heard`);
    await page.locator('[data-setup-next]').click();
  }
}

/** A question taste in Buttons mode: answer whatever is offered until the recap (wrong answers move on too). */
async function playLesson(page: Page) {
  // Voice mode asks for consent first: answer with buttons instead.
  await page.getByRole('button', { name: 'Use buttons instead' }).click();
  await expect(page.locator('main.lesson')).toBeVisible({ timeout: 15_000 });
  const skip = page.getByRole('button', { name: 'Skip intro' });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  // A tap item (keep the beat): tap with the pulse the prompt shows (the simulator has no hands).
  await page.evaluate(() => {
    new MutationObserver(() => {
      const p = document.querySelector('.read-prompt[data-start]') as HTMLElement | null;
      if (!p || p.dataset.done === p.dataset.start) return;
      p.dataset.done = p.dataset.start;
      const start = Number(p.dataset.start);
      const beatMs = 60000 / Number(p.dataset.bpm);
      for (const b of (p.dataset.onsets ?? '').split(',').map(Number)) setTimeout(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })), Math.max(0, start + b * beatMs - performance.now()));
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-start'], childList: true });
  });
  for (let i = 0; i < 200; i++) {
    if (await page.getByRole('button', { name: 'See your first result' }).isVisible().catch(() => false)) break;
    const ans = page.locator('main.lesson .answer:enabled').first();
    if (await ans.isVisible().catch(() => false)) await ans.click({ timeout: 2000 }).catch(() => {});
    // After a revealed answer the lesson waits for Continue.
    const cont = page.locator('main.lesson').getByRole('button', { name: 'Continue', exact: true });
    if (await cont.isVisible().catch(() => false)) await cont.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(500);
  }
  await expect(page.getByRole('button', { name: 'See your first result' })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'See your first result' }).click();
}

test.describe('course start', () => {
  test.setTimeout(240_000);

  test('ear: welcome → setup → taste → first win → continue the path; the welcome never comes back', async ({ page }) => {
    await onboard(page, 'ear');
    await welcome(page, 'ear', 'new');
    await setup(page, 'ear');
    await playLesson(page);
    const win = page.locator('[data-course-start="win"]');
    await expect(win).toBeVisible();
    await expect(win.locator('[data-win-line]')).toContainText(/of 7 right first time/);
    await expect(win.locator('[data-win-badge]')).toContainText('First session');
    await fits(page, 'first win');
    // "New" highlights Continue the path; the daily goal and the reminder are one tap away.
    await expect(page.locator('[data-next="path"]')).toHaveClass(/primary/);
    await page.locator('[data-next="daily"]').click();
    await page.locator('[data-goal-min="20"]').click();
    await page.locator('[data-goal-days="4"]').click();
    await expect(page.locator('[data-daily-sheet] [data-week-total]')).toContainText('About 1 h 20 min a week');
    await page.locator('[data-daily-save]').click();
    await expect(page.locator('[data-next="daily"]')).toContainText('20 min · 4 days a week');
    await page.locator('[data-personal-goal]').click();
    await page.locator('[data-goal="ear-chords"]').click();
    await expect(page.locator('[data-personal-goal]')).toContainText('Your goal');
    await page.locator('[data-next="path"]').click();
    // IA 2026-12-07: "Continue the path" lands on Progress › Overview (What's next), the goal line at its head
    await expect(page.locator('[data-progress-tab="overview"]')).toBeVisible();
    await expect(page.locator('[data-goal-line="ear-chords"]')).toBeVisible();
    await page.locator('.tab[data-tab="home"]').click();
    await expect(page.locator('[data-course-hero]')).toHaveCount(0);
  });

  test('ear "I know it well": the win offers Find my level first', async ({ page }) => {
    await onboard(page, 'ear');
    await welcome(page, 'ear', 'well');
    await setup(page, 'ear');
    await begin(page, 'ear', 'well', 'zero');
    await playLesson(page);
    await expect(page.locator('[data-next="level"]')).toHaveClass(/primary/);
    await expect(page.locator('.cs-nexts .cs-next').first()).toHaveAttribute('data-next', 'level');
  });

  for (const course of ['keys', 'guitar', 'drums', 'voice'] as const) {
    test(`${course}: welcome → setup (simulated) → the taste opens; left half-way it waits as "Continue" on Home`, async ({ page }) => {
      await onboard(page, course);
      await welcome(page, course, 'new');
      await setup(page, course);
      if (course === 'voice') {
        await page.getByRole('button', { name: 'Use buttons instead' }).click();
        await expect(page.locator('main.lesson')).toBeVisible({ timeout: 15_000 });
        // Leave half-way: pause, then exit.
        await page.locator('main.lesson header .icon-btn, main.lesson .icon-btn').first().click();
        await page.locator('main.lesson header .icon-btn, main.lesson .icon-btn').first().click();
      } else {
        await expect(page.locator('[data-drills="run"]')).toBeVisible({ timeout: 15_000 });
        await page.locator('[data-drills="run"] :is(.icon-btn, .k-ib)').first().click();
      }
      await expect(page.locator('[data-course-start-cta]')).toContainText('Continue:');
    });
  }

  // IA 2026-12-07: the path screen is gone; the course start lives on Today only (Progress › What's next lists steps
  // once the course has started). Away and back, Today still offers "Continue: <taste>".
  test('keys: abandoning the taste keeps "Continue: <taste>" on Home, also after a visit to Progress', async ({ page }) => {
    await onboard(page, 'keys');
    await welcome(page, 'keys', 'bit');
    await setup(page, 'keys');
    await begin(page, 'keys', 'bit', 'zero');
    await expect(page.locator('[data-drills="run"]')).toBeVisible({ timeout: 15_000 });
    await page.locator('[data-drills="run"] :is(.icon-btn, .k-ib)').first().click();
    await expect(page.locator('[data-course-start-cta]')).toContainText('Continue: I–IV–V with both hands');
    await fits(page, 'Home hero');
    await openPath(page);
    await page.locator('.tab[data-tab="home"]').click();
    await expect(page.locator('[data-course-start-cta]')).toContainText('Continue');
    await page.locator('[data-course-start-cta]').click();
    await expect(page.locator('[data-drills="run"]')).toBeVisible({ timeout: 15_000 });
  });

  test('a second course runs the same flow', async ({ page }) => {
    await onboard(page, 'ear');
    await welcome(page, 'ear', 'new');
    await setup(page, 'ear');
    await playLesson(page);
    await page.locator('[data-next="path"]').click();
    // Add keys (SPEC-JAZZ-FOLD: no Jazz course to add): its Tracks step, then its welcome, then its own setup.
    await page.locator('[data-course-chip]:visible').first().click();
    await page.locator('[data-course-add]').click();
    await expect(page.locator('.course-list.add [data-course="jazz"]')).toHaveCount(0);
    await page.locator('.course-list.add [data-course="keys"]').click();
    await tracks(page, 'keys');
    await expect(page.locator('[data-cs-q="keys"]')).toContainText('Piano');
    await welcome(page, 'keys', 'bit');
    await expect(page.locator('[data-course-start="setup"][data-cs-course="keys"]')).toBeVisible();
  });
  // SPEC-COURSE-ENTRY §8 T7: resume after reload, and "Find my level" from E4 opens the scope sheet. Real storage (no
  // ?sim), so the reload keeps the pending entry.
  test('piano: Tracks Classical → reload → still Tracks with Classical → Where → ratings → check → How shall we begin → Find my level', async ({ page }) => {
    await page.goto('/?welcome=1&lang=en');
    await page.locator('[data-ob="start"]').click();
    await page.locator('.ob-taste .ob-skip, [data-onboarding="taste"] .ob-skip').first().click();
    await page.locator('[data-ob="course-keys"]').click();
    await page.locator('[data-ob="courses-next"]').click();
    const e2 = page.locator('[data-course-start="tracks"][data-cs-course="keys"]');
    await expect(e2).toBeVisible();
    await e2.locator('[data-track-opt="classical"]').click();
    await expect(e2.locator('[data-track-opt="classical"]')).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(e2).toBeVisible();
    await expect(e2.locator('[data-track-opt="classical"]')).toHaveAttribute('aria-pressed', 'true');
    await e2.locator('[data-tracks-next]').click();
    await welcome(page, 'keys', 'well');
    await expect(page.locator('[data-course-start="setup"][data-cs-course="keys"]')).toBeVisible();
    await page.locator('[data-setup-skip]').click();
    await begin(page, 'keys', 'well', 'test');
    await expect(page.locator('[data-lt-sheet]')).toBeVisible();
  });
  test('adding a course: Back from its Tracks step leaves the courses as they were', async ({ page }) => {
    await onboard(page, 'keys');
    await welcome(page, 'keys', 'new');
    await setup(page, 'keys');
    await expect(page.locator('[data-drills="run"]')).toBeVisible({ timeout: 15_000 });
    await page.locator('[data-drills="run"] :is(.icon-btn, .k-ib)').first().click();
    await page.locator('[data-course-chip]:visible').first().click();
    await expect(page.locator('[data-course-settings-link="keys"]')).toBeVisible();
    await page.locator('[data-course-add]').click();
    await expect(page.locator('.course-list.add [data-course="guitar"]')).toContainText('level test');
    await page.locator('.course-list.add [data-course="guitar"]').click();
    const e2 = page.locator('[data-course-start="tracks"][data-cs-course="guitar"]');
    await expect(e2).toBeVisible();
    await e2.locator('.ob-head .icon-btn').click();
    await expect(page.locator('[data-course-chip]:visible').first()).toHaveAttribute('data-course-chip', 'keys');
    await page.locator('[data-course-chip]:visible').first().click();
    await expect(page.locator('.course-list [data-course="guitar"]')).toHaveCount(0);
  });
  // SPEC-COURSE-ENTRY §8 fit: the entry screens fit one phone screen at 320 × 720.
  test('fit at 320 × 720: the course step, Tracks, How shall we begin, Course settings', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/?sim=1&welcome=1&lang=en');
    await page.locator('[data-ob="start"]').click();
    await page.locator('.ob-taste .ob-skip, [data-onboarding="taste"] .ob-skip').first().click();
    await page.locator('[data-ob="course-keys"]').click();
    await fits(page, 'E1 320');
    await page.locator('[data-ob="courses-next"]').click();
    await fits(page, 'E2 320');
    await page.locator('[data-tracks-next]').click();
    await page.locator('[data-report="bit"]').click();
    await page.locator('[data-cs-ratings-done]').click();
    await page.locator('[data-setup-skip]').click();
    await expect(page.locator('[data-course-start="start"]')).toBeVisible();
    await fits(page, 'E4 320');
    await page.evaluate(() => (location.hash = '/course/keys/settings'));
    await expect(page.locator('[data-course-settings="keys"]')).toBeVisible();
    // the sheet scrolls inside itself; the page does not
    await fits(page, 'E5 320');
  });
});
