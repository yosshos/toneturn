import { expect, test, type Page } from '@playwright/test';

// SPEC-PRESENTATION-MODES §4 / mock-presentation-modes.html: one take in each mode (staff, the name, the chord name, the
// keyboard diagram, by ear), Hebrew and English, 390 and 1280 px. Each screen names its mode in the header, keeps one
// keyboard layer, has a legend for its marks and fits one screen. `window.__mode` forces the mode (as a path step does).
// a first take compiles the drills screen on a cold dev server: room for that on a loaded machine
test.setTimeout(300_000);
test.use({ hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

const SHOTS = !!process.env.SHOTS;
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `docs/screens-shots/${name}.png` });
};

const seed = async (page: Page, lang: 'en' | 'he') => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async (lang) => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
    const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9', drills };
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
  }, lang);
};

const open = async (page: Page, lang: 'en' | 'he', family: string, level: string) => {
  await page.goto('about:blank');
  await page.goto(`/?unlock=all&lang=${lang}#/drills`);
  await page.locator('[data-topic="all"]').click();
  await page.locator(`[data-family-levels="${family}"], [data-family="${family}"]:not([data-family-direct])`).first().click();
  const card = page.locator(`[data-level="${level}"]`);
  // a step above the learner's level may sit behind "N more steps"
  const more = page.locator('[data-band-more="above"]');
  if (!(await card.count()) && (await more.count())) await more.click();
  await card.scrollIntoViewIfNeeded();
  if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
  await page.locator(`[data-level-start="${level}"]`).click();
  await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
  await expect(page.locator('[data-drills="run"]')).toBeVisible();
  const speaker = page.locator('[data-drums-choice="speaker"]');
  if (await speaker.isVisible().catch(() => false)) await speaker.click();
};

const fits = (page: Page) =>
  page.evaluate(() => {
    const banner = document.querySelector('.sim-banner') as HTMLElement | null;
    if (banner) banner.style.display = 'none';
    return { tall: document.scrollingElement!.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });

type Case = { mode: 'staff' | 'symbol' | 'diagram' | 'ear'; family: string; level: string; tag: string; check: (page: Page) => Promise<void> };
const CASES: Case[] = [
  {
    mode: 'staff',
    family: 'voicings',
    level: 'voicings-3',
    tag: 'staff',
    check: async (page) => {
      await expect(page.locator('.take-staff').first()).toBeVisible();
      await expect(page.locator('[data-mode-word="staff"]')).toBeVisible();
      await expect(page.locator('[data-keys-diagram]')).toHaveCount(0);
    },
  },
  {
    mode: 'symbol',
    family: 'k-vl',
    level: 'k-vl-4',
    tag: 'symbol-chords',
    check: async (page) => {
      await expect(page.locator('[data-mode-word="symbol"]')).toBeVisible();
      await expect(page.locator('[data-keys-diagram]')).toHaveCount(0);
    },
  },
  {
    mode: 'symbol',
    family: 'scales',
    level: 'scales-3',
    tag: 'symbol-name',
    check: async (page) => {
      await expect(page.locator('[data-name-card]')).toBeVisible();
      await expect(page.locator('[data-mode-word="name"]')).toBeVisible();
      // owner 2026-12-21: every view without the notation can show them
      await expect(page.locator('[data-name-card] [data-show-notes]')).toBeVisible();
    },
  },
  {
    mode: 'diagram',
    family: 'voicings',
    level: 'voicings-3',
    tag: 'diagram-chords',
    check: async (page) => {
      const kd = page.locator('[data-keys-diagram]');
      await expect(kd).toBeVisible();
      await expect(page.locator('[data-strip-cells]')).toBeVisible();
      await expect(page.locator('.kd-dot.now').first()).toBeVisible();
      await expect(page.locator('[data-diagram-legend]')).toBeVisible();
      await expect(page.locator('[data-mode-word="diagram"]')).toBeVisible();
      // one keyboard layer: no staff under the diagram
      await expect(page.locator('.drill-run .take-staff')).toHaveCount(0);
    },
  },
  {
    mode: 'diagram',
    family: 'scales',
    level: 'scales-3',
    tag: 'diagram-line',
    check: async (page) => {
      await expect(page.locator('[data-keys-diagram]')).toBeVisible();
      // the finger sits in the dot of the key to play now (mockup question 3: until the pattern is clean)
      await expect(page.locator('.kd-dot.now').first()).toHaveText(/[1-5]/);
      await expect(page.locator('[data-diagram-legend]')).toBeVisible();
    },
  },
  {
    mode: 'ear',
    // owner rule: Technique by ear only for a short pattern (EAR_MAX_NOTES): a two-octave scale stays on the staff, and the
    // short scale steps sit below the hub's band; a three-chord run is short enough
    family: 'voicings',
    level: 'voicings-3',
    tag: 'ear',
    check: async (page) => {
      await expect(page.locator('[data-mode-ear]')).toBeVisible();
      await expect(page.locator('[data-ear-again]')).toBeVisible();
      // a chord run: one box per chord and the now-cue, with their legend
      await expect(page.locator('[data-ear-legend], .ear-legend').first()).toBeVisible();
      await expect(page.locator('[data-mode-word="ear"]')).toBeVisible();
      await expect(page.locator('.drill-run .take-staff')).toHaveCount(0);
    },
  },
];

for (const vp of [
  { w: 390, h: 844 },
  { w: 1280, h: 800 },
])
  for (const lang of ['he', 'en'] as const)
    // 1280: one take per mode (the Technique name and line diagram are checked at 390)
    for (const c of CASES.filter((x) => vp.w === 390 || !['symbol-name', 'diagram-line'].includes(x.tag)))
      test(`${c.tag} take, its mode word, legend and one screen (${lang} ${vp.w})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.w, height: vp.h });
        await page.addInitScript((m) => {
          const w = window as unknown as { __mode?: string; __fakeTake?: string };
          w.__mode = m;
          w.__fakeTake = 'mixed';
        }, c.mode);
        await seed(page, lang);
        await open(page, lang, c.family, c.level);
        await c.check(page);
        const o = await fits(page);
        expect(o.wide, 'no sideways scroll').toBeLessThanOrEqual(1);
        expect(o.tall, 'the take fits one screen').toBeLessThanOrEqual(2);
        await shot(page, `pm-${c.tag}-${lang}-${vp.w}`);
      });

// §7.2 / §8 (mockup d-demo, b-ear1): a diagram take shows itself once first ("Watch and listen"), an ear take plays its
// prompt once before the count-in ("Playing it once"); hands-free, the take follows.
for (const vp of [
  { w: 390, h: 844 },
  { w: 1280, h: 800 },
])
  for (const lang of ['he', 'en'] as const)
    for (const c of [
      { mode: 'diagram', family: 'voicings', level: 'voicings-3', tag: 'diagram-demo', sel: '[data-diagram-demo]' },
      { mode: 'ear', family: 'voicings', level: 'voicings-3', tag: 'ear-prompt', sel: '[data-mode-ear="listen"]' },
    ])
      test(`${c.tag}: plays by itself before the take (${lang} ${vp.w})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.w, height: vp.h });
        await page.addInitScript((m) => {
          const w = window as unknown as { __mode?: string; __fakeTake?: string };
          w.__mode = m;
          w.__fakeTake = 'mixed';
        }, c.mode);
        await seed(page, lang);
        await open(page, lang, c.family, c.level);
        // a list run: on open, before Ready (a coach run plays the same as its demo before the count-in)
        await expect(page.locator(c.sel)).toBeVisible({ timeout: 20_000 });
        await shot(page, `pm-${c.tag}-${lang}-${vp.w}`); // while it plays
        const o = await fits(page);
        expect(o.wide, 'no sideways scroll').toBeLessThanOrEqual(1);
      });

// The level test's probe names its mode in a chip, first in the chip row (mockup choice 11).
for (const lang of ['he', 'en'] as const)
  test(`level test: the probe's mode chip (${lang} 390)`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?sim=1&lang=${lang}#/drills`);
    await page.locator('[data-drills-test]').click();
    await page.locator('[data-test-start]').click();
    const chip = page.locator('.lt2-chips [data-test-mode-chip]').first();
    await expect(chip).toBeVisible();
    // the chip is the row's first
    expect(await page.locator('.lt2-chips > *').first().getAttribute('data-test-mode-chip')).not.toBeNull();
    await shot(page, `pm-lt-chip-${lang}-390`);
  });

// PM6 (mockup iso): a staff miss after the same item came out clean from the keyboard earlier names the reading.
for (const lang of ['he', 'en'] as const)
  test(`the cause line under a staff miss (${lang} 390)`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      const w = window as unknown as { __mode?: string; __fakeTake?: string };
      w.__mode = 'staff';
      w.__fakeTake = 'weak';
    });
    await seed(page, lang);
    await open(page, lang, 'voicings', 'voicings-3');
    const id = (await page.locator('.drill-run').first().getAttribute('data-drill'))!;
    // the mode ring: the same item clean from the keyboard ten minutes ago (this session)
    await page.evaluate(async (id) => {
      const at = new Date(Date.now() - 10 * 60_000).toISOString();
      const st = { itemId: id, family: id.split(':')[0], key: 0, hands: 'RL', cleanBpm: 60, goalBpm: 60, streak: 1, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 1, last: at, history: [{ at, bpm: 60, cv: 0 }], passLog: [], modeLog: [{ m: 'diagram', ok: true, at }] };
      await new Promise((res, rej) => {
        const r = indexedDB.open('toneturn', 1);
        r.onsuccess = () => {
          const tx = r.result.transaction('kv', 'readwrite');
          const kv = tx.objectStore('kv');
          const g = kv.get('progress');
          g.onsuccess = () => kv.put({ ...g.result, drillItems: { ...(g.result.drillItems ?? {}), [id]: st } }, 'progress');
          tx.oncomplete = res;
          tx.onerror = rej;
        };
        r.onerror = rej;
      });
    }, id);
    await open(page, lang, 'voicings', 'voicings-3');
    await page.locator('[data-drill-play]').first().click();
    await expect(page.locator('[data-mode-cause]').first()).toBeVisible({ timeout: 60_000 });
    await shot(page, `pm-cause-${lang}-390`);
  });


// Owner 2026-12-21 (live 0.250.1): "Held notes ... C · LH" was served as the bare name on a first meeting — no staff, no way
// to see the notes. A first meeting is a staff take whatever else of its step is clean; Show notes opens the staff on a name take.
for (const lang of ['he', 'en'] as const) {
  test(`a first meeting of a technique item shows its staff, not the bare name (${lang} 390)`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      (window as unknown as { __fakeTake?: string }).__fakeTake = 'mixed';
    });
    await seed(page, lang);
    // another item of the same step (the left hand) is clean: the step's name is "taught", this item is still new
    await page.evaluate(async () => {
      const id = 'k-indep:ind-hold:0:L:op0';
      const at = new Date(Date.now() - 3 * 24 * 3600_000).toISOString();
      const st = { itemId: id, family: 'k-indep', key: 0, hands: 'L', cleanBpm: 60, goalBpm: 60, streak: 2, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 3, last: at, history: [] };
      await new Promise((res, rej) => {
        const r = indexedDB.open('toneturn', 1);
        r.onsuccess = () => {
          const tx = r.result.transaction('kv', 'readwrite');
          const kv = tx.objectStore('kv');
          const g = kv.get('progress');
          g.onsuccess = () => kv.put({ ...g.result, drillItems: { ...(g.result.drillItems ?? {}), [id]: st } }, 'progress');
          tx.oncomplete = res;
          tx.onerror = rej;
        };
        r.onerror = rej;
      });
    });
    await open(page, lang, 'k-indep', 'k-indep-1');
    await expect(page.locator('[data-name-card]')).toHaveCount(0);
    await expect(page.locator('[data-mode-word="name"]')).toHaveCount(0);
    await expect(page.locator('.take-staff, .score-view').first()).toBeVisible();
    await shot(page, `pm-first-meeting-${lang}-390`);
  });
  for (const w of [390, 1280])
    test(`Show notes on a name take opens the staff and the header says so (${lang} ${w})`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: w === 390 ? 844 : 800 });
      await page.addInitScript(() => {
        const x = window as unknown as { __mode?: string; __fakeTake?: string };
        x.__mode = 'symbol';
        x.__fakeTake = 'mixed';
      });
      await seed(page, lang);
      await open(page, lang, 'scales', 'scales-3');
      await expect(page.locator('[data-name-card]')).toBeVisible();
      await shot(page, `pm-name-showbtn-${lang}-${w}`);
      await page.locator('[data-name-card] [data-show-notes]').click();
      await expect(page.locator('[data-name-card]')).toHaveCount(0);
      await expect(page.locator('.take-staff, .score-view').first()).toBeVisible();
      await expect(page.locator('[data-mode-word="staff"]')).toBeVisible();
      await shot(page, `pm-name-shown-${lang}-${w}`);
    });
}
