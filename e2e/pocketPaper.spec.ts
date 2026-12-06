import { expect, test, type Page } from '@playwright/test';

// SPEC-PLAYBACK-VISUAL §6 (owner 2026-12-06: the pocket meter read as a placeholder — ink outlines, ◂ ▸ arrows, an
// outlined window box, four empty boxes). Redrawn in Paper: tonal beat sheets with no outline, the beat now filled and
// distinct from the beats already counted, the count-in number beside them, no arrows; the timing pocket only while
// playing, a soft sheet a hand with a deeper window band and "early" / "late" at the ends. Keys, hands together.
const SHOT = process.env.SHOT_DIR ?? 'test-results/pocket-paper';

const seed = async (page: Page) => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async () => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
    const settings = { version: 2, uiLang: 'en', inputLang: 'en', outputLang: 'en', mode: 'buttons', voiceConsent: true, headphones: false, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9', drills };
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
  });
};

/** The meter's look: outlines, arrows, the beat cells and the pocket rows. */
const look = (page: Page) =>
  page.locator('.drill-beat.pocket').evaluate((m) => {
    const all = [m, ...m.querySelectorAll('*')] as HTMLElement[];
    const outlined = all.filter((e) => {
      const cs = getComputedStyle(e);
      return ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs.getPropertyValue(`border-${s.toLowerCase()}-width`)) > 0 && cs.getPropertyValue(`border-${s.toLowerCase()}-style`) !== 'none');
    }).length;
    const stroked = [...m.querySelectorAll('svg *')].filter((e) => { const s = getComputedStyle(e).stroke; return s && s !== 'none'; }).length;
    const arrows = m.querySelectorAll('.pm-end').length + (/[◂▸◀▶]/.test(m.textContent ?? '') ? 1 : 0);
    const cells = [...m.querySelectorAll<HTMLElement>('.pm-beats i')];
    const bg = (e: HTMLElement) => getComputedStyle(e).backgroundColor;
    const size = cells[0] ? cells[0].getBoundingClientRect() : null;
    return {
      outlined,
      stroked,
      arrows,
      cells: cells.length,
      cellW: size?.width ?? 0,
      now: cells.filter((c) => c.classList.contains('now')).map(bg),
      on: cells.filter((c) => c.classList.contains('on') && !c.classList.contains('now')).map(bg),
      off: cells.filter((c) => !c.classList.contains('on')).map(bg),
      rows: m.querySelectorAll('.pm-row').length,
      ends: m.querySelector('.pm-ends')?.textContent ?? '',
      count: m.querySelector('.pm-count')?.textContent ?? '',
    };
  });

for (const vp of [
  { name: '320x640', width: 320, height: 640 },
  { name: '390x844', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
])
  test(`the pocket meter in Paper: beat sheets, no outlines or arrows, the pocket only while playing (${vp.name})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.addInitScript(() => {
      (window as unknown as { __fakeTake?: string }).__fakeTake = 'mixed';
      (window as unknown as { __fakeLive?: number }).__fakeLive = 0.6;
    });
    await seed(page);
    await page.goto('/?unlock=all&lang=en#/drills');
    await page.locator('[data-topic="all"]').click();
    await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').click();
    const card = page.locator('[data-level="scales-3"]');
    await card.scrollIntoViewIfNeeded();
    if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
    await page.locator('[data-level-start="scales-3"]').click();
    await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
    await expect(page.locator('[data-drills="run"]')).toBeVisible();
    await page.locator('[data-drill-play]').click();
    // the count-in: sheets fill one by one, the number beside them, no pocket rows yet
    await expect(page.locator('[data-pocket="count"]')).toBeVisible({ timeout: 15_000 });
    const c = await look(page);
    console.log('count', vp.name, JSON.stringify(c));
    expect(c.arrows, 'no ◂ ▸ arrows').toBe(0);
    expect(c.outlined + c.stroked, 'no outlines').toBe(0);
    expect(c.cells, 'a sheet a beat').toBeGreaterThanOrEqual(2);
    expect(c.cellW, 'a beat sheet reads at a glance (≥ 12 px)').toBeGreaterThanOrEqual(12);
    expect(c.count, 'the count-in number').toMatch(/\d/);
    expect(c.rows, 'no pocket rows before the take plays').toBe(0);
    await page.locator('.drill-beat.pocket').screenshot({ path: `${SHOT}/pocket-count-${vp.name}.png` });
    // playing: the beat now distinct from the others, the pocket a sheet a hand, early / late at the ends
    await expect(page.locator('[data-pocket="play"][data-pocket-mean]')).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(300);
    const p = await look(page);
    console.log('play', vp.name, JSON.stringify(p));
    expect(p.arrows, 'no ◂ ▸ arrows').toBe(0);
    expect(p.outlined + p.stroked, 'no outlines').toBe(0);
    expect(p.now.length, 'one beat now').toBe(1);
    for (const o of p.off) expect(o, 'the beat now stands apart from the others').not.toBe(p.now[0]);
    expect(p.rows, 'a pocket sheet a hand').toBe(2);
    expect(p.ends).toMatch(/early.*late/);
    await page.screenshot({ path: `${SHOT}/pocket-play-${vp.name}.png` });
  });
