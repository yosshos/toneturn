import { expect, test, type Page } from '@playwright/test';

// Owner 2026-12-08 (text-fits-buttons): no text spills out of, or is pressed against, the edge of a button, chip, tab,
// row or card. A crawl of the main screens at 320 and 390 px, English and Hebrew (RTL): for every element with a visible
// box (a background or a border), each of its own text glyphs must sit inside the box with at least 4 px on the
// inline sides, and never past the top or bottom. Text truncated on purpose (text-overflow: ellipsis, line-clamp) is
// allowed to run under its clip. SPEC-DESIGN-PASS §10: the count is 0.

const GAP = 4;
const ROUTES = ['', '#/arcade', '#/skills', '#/me', '#/settings', '#/settings/devices', '#/friends', '#/drills', '#/alltools', '#/classical', '#/repertoire', '#/games', '#/diary', '#/badges'];
/** Progress tabs (clicked on #/skills). */
const PROGRESS_TABS = ['skills', 'time', 'badges'];

async function misfits(page: Page): Promise<string[]> {
  return page.evaluate((gap) => {
    const out: string[] = [];
    const boxed = (el: Element): boolean => {
      const cs = getComputedStyle(el);
      const bg = cs.backgroundColor;
      const hasBg = !!bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg);
      const hasBorder = ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs.getPropertyValue(`border-${s.toLowerCase()}-width`)) > 0 && cs.getPropertyValue(`border-${s.toLowerCase()}-style`) !== 'none');
      return hasBg || hasBorder;
    };
    const SEL = 'button, a[href], [role="tab"], [role="radio"], .chip, .k-chip, .k-row, .k-card, .k-btn, .c2-tile, .c2-row, .c2-tool';
    const clipsOnPurpose = (el: Element): boolean => {
      for (let p: Element | null = el; p; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none' && cs.webkitLineClamp !== '' && cs.webkitLineClamp !== undefined) return true;
        if (p.matches(SEL)) break;
      }
      return false;
    };
    const name = (el: Element) => `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
    for (const box of Array.from(document.querySelectorAll(SEL))) {
      const cs = getComputedStyle(box);
      if (cs.display === 'none' || cs.visibility === 'hidden' || !boxed(box)) continue;
      const b = box.getBoundingClientRect();
      if (b.width < 8 || b.height < 8) continue;
      // the box's own text: text nodes whose nearest boxed container is this one
      const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const t = (n.textContent ?? '').trim();
        if (!t) continue;
        const parent = n.parentElement!;
        let owner: Element | null = parent;
        while (owner && owner !== box && !(owner.matches(SEL) && boxed(owner))) owner = owner.parentElement;
        if (owner !== box) continue;
        const pcs = getComputedStyle(parent);
        if (pcs.display === 'none' || pcs.visibility === 'hidden' || parseFloat(pcs.opacity) === 0) continue;
        if (parent.closest('[aria-hidden="true"], .sr-only, .visually-hidden')) continue;
        // the body of a closed <details> is not drawn (Chrome still reports its rects)
        let hidden = false;
        for (let d = parent.closest('details'); d; d = d.parentElement?.closest('details') ?? null) {
          const sum = parent.closest('summary');
          if (!d.open && !(sum && sum.parentElement === d)) hidden = true;
        }
        if (hidden) continue;
        if (clipsOnPurpose(parent)) continue;
        const r = document.createRange();
        r.selectNodeContents(n);
        for (const x of Array.from(r.getClientRects()).filter((q) => q.width > 0 && q.height > 0)) {
          const left = x.left - b.left;
          const right = b.right - x.right;
          const top = x.top - b.top;
          const bottom = b.bottom - x.bottom;
          if (left < gap - 0.5 || right < gap - 0.5 || top < -1 || bottom < -1) {
            out.push(`${name(box)} "${t.slice(0, 28)}" (L${Math.round(left)} R${Math.round(right)} T${Math.round(top)} B${Math.round(bottom)})`);
            break;
          }
        }
      }
    }
    return [...new Set(out)];
  }, GAP);
}

// Owner 2026-12-09 (the Technique row's name one letter a line beside "Started · 2 passed · 18 waiting…"): no word is ever
// broken mid-word. Every visible text: each word (split at spaces, hyphens, dashes, slashes and the middle dot) must sit on
// one line. Ids, codes, links and device facts (the only rules left with overflow-wrap: anywhere / break-all) are
// exempt; so is SVG text.
async function brokenWords(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const name = (el: Element) => `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = n.textContent ?? '';
      if (!text.trim()) continue;
      const p = n.parentElement;
      if (!p || p.closest('svg, [aria-hidden="true"], .sr-only, .sr-summary, .visually-hidden, script, style')) continue;
      const cs = getComputedStyle(p);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
      // ids, codes, links and device facts may wrap anywhere (the only places overflow-wrap: anywhere stays)
      if (p.closest('code, kbd, samp, .chl-link, .go-code-row, .facts, .lb-credit, .kk-facts')) continue;
      let hidden = false;
      for (let d = p.closest('details'); d; d = d.parentElement?.closest('details') ?? null) {
        const sum = p.closest('summary');
        if (!d.open && !(sum && sum.parentElement === d)) hidden = true;
      }
      if (hidden) continue;
      for (const m of text.matchAll(/[^\s\-\u2010-\u2015/·|]+/g)) {
        if (m[0].length < 3) continue;
        const r = document.createRange();
        r.setStart(n, m.index!);
        r.setEnd(n, m.index! + m[0].length);
        const tops: number[] = [];
        for (const q of Array.from(r.getClientRects())) if (q.width > 0 && q.height > 0 && !tops.some((t) => Math.abs(t - q.top) < 3)) tops.push(q.top);
        if (tops.length > 1) {
          out.push(`${name(p)} "${m[0].slice(0, 24)}"`);
          break;
        }
      }
    }
    return [...new Set(out)];
  });
}

/** A cold deep link shows the screen skeleton until its chunk is in: measure the screen, not the skeleton. */
const ready = (page: Page) => page.waitForFunction(() => !document.querySelector('[data-screen-skeleton]'), null, { timeout: 60_000 }).catch(() => undefined);

for (const width of [320, 390]) {
  for (const lang of ['en', 'he'] as const) {
    test.describe(`${width} px, ${lang}`, () => {
      test.use({ viewport: { width, height: 760 } });
      test(`main screens: text never spills out of or touches its button or card (${width}, ${lang})`, async ({ page }) => {
        test.setTimeout(900_000);
        const bad: string[] = [];
        for (const r of ROUTES) {
          await page.goto(`/?lang=${lang}${r}`);
          await page.waitForTimeout(1600);
          await ready(page);
          for (const m of await misfits(page)) bad.push(`${r || '#/'}: ${m}`);
          for (const w of await brokenWords(page)) bad.push(`${r || '#/'}: word broken: ${w}`);
        }
        await page.goto(`/?lang=${lang}#/skills`);
        await page.waitForTimeout(1600);
        await ready(page);
        for (const tab of PROGRESS_TABS) {
          const t = page.locator(`#ps-tab-${tab}`);
          if (!(await t.count())) continue;
          await t.click();
          await page.waitForTimeout(900);
          for (const m of await misfits(page)) bad.push(`#/skills › ${tab}: ${m}`);
          for (const w of await brokenWords(page)) bad.push(`#/skills › ${tab}: word broken: ${w}`);
        }
        expect([...new Set(bad)], [...new Set(bad)].join('\n')).toEqual([]);
      });
    });
  }
}

/** Long real-like data (owner 2026-12-09): 18 technique exercises waiting for a second session, 24 fresh reading attempts,
 *  the library's longest piece title learning: the rows' longest status lines beside the longest area names. */
async function seedLong(page: Page, lang: 'en' | 'he') {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang }) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const plan = await imp('/src/engine/drills/plan.ts');
      const gen = await imp('/src/engine/drills/generate.ts');
      const now = new Date().toISOString();
      const day = (d: number) => {
        const x = new Date(Date.now() - d * 86400000);
        return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      };
      const items: Record<string, unknown> = {};
      // technique: one item of 20 technique levels clean at the target, 18 in one session only (waiting), 2 passed
      const axes = await imp('/src/engine/axes.ts');
      const tech = (gen.catalog() as { id: string; levels: { id: string }[] }[])
        .filter((f) => axes.axisOfFamily('keys', f.id) === 'technique')
        .flatMap((f) => f.levels.filter((l) => axes.axisOfFamily('keys', f.id, l.id) === 'technique'))
        .slice(0, 20)
        .map((l) => plan.levelDrills(l, 'fifths-up')[0])
        .filter(Boolean);
      tech.forEach((d: { itemId: string; spec: { family: string } }, i: number) => {
        const t = plan.itemTargetBpm(d);
        const days = i < 2 ? [day(4), day(3)] : [day(2)];
        items[d.itemId] = { itemId: d.itemId, family: d.spec.family, takes: 20, last: `${days[days.length - 1]}T10:10:00.000Z`, passLog: days.flatMap((dd) => [1, 2, 3, 4].map((m) => ({ at: `${dd}T10:0${m}:00.000Z`, bpm: t + 1 }))) };
      });
      // reading: 24 fresh attempts in 2 sessions (the level needs 3)
      const fam = plan.familyById('k-read');
      let n = 0;
      for (const lid of ['k-read-2', 'k-read-3']) {
        const lv = fam.levels.find((l: { id: string }) => l.id === lid);
        const keys = plan.levelKeys(lv, 'fifths-up');
        for (let di = 0; di < 2; di++)
          for (let j = 0; j < 6; j++) {
            const spec = lv.specs[0];
            const d = gen.generate({ ...spec, key: keys[n % keys.length], option: (spec.option ?? 0) + 2 * (900 + n) });
            const at = new Date(`${day(3 - di)}T10:${String(10 + (n % 40))}:00`).toISOString();
            n++;
            items[d.itemId] = { itemId: d.itemId, family: 'k-read', key: d.spec.key, takes: 1, last: at, channels: { 'page-sight': { n: 1, clean: 1, best: 80, at, t0: at, c0: true, b0: 80 } } };
          }
      }
      const progress = { version: 1, xp: 0, applied: [], lessons: { placement: { completions: 1 } }, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [], drillItems: items };
      const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, headphones: true, micLatencyMs: 60, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', courseStart: { keys: { legacy: true } }, seenVersion: '9.9.9', drills };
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
    },
    { lang },
  );
  // the longest piece title in the library, learning
  await page.goto(`/?lang=${lang}#/classical`);
  await page.waitForTimeout(1600);
  await ready(page);
  await page.evaluate(async (lang) => {
    const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const lib = await imp('/src/content/classicalLibrary.ts');
    const Pieces = await imp('/src/ui/Pieces.tsx');
    const all = lib.libraryFor('piano') as { id: string; title: { en: string; he: string } }[];
    const long = all.reduce((a, b) => (b.title[lang as 'en' | 'he'].length > a.title[lang as 'en' | 'he'].length ? b : a));
    await Pieces.openLibraryPiece(lib.libraryItem(long.id), lang);
  }, lang);
}

for (const width of [320, 390]) {
  for (const lang of ['en', 'he'] as const) {
    test(`long data: no word broken mid-word on the Skill map, the library, Today (${width}, ${lang})`, async ({ page }) => {
      test.setTimeout(300_000);
      await page.setViewportSize({ width, height: 760 });
      await seedLong(page, lang);
      const bad: string[] = [];
      for (const r of ['#/skills', '#/classical', '#/repertoire', '']) {
        await page.goto(`/?lang=${lang}${r}`);
        await page.waitForTimeout(1600);
        await ready(page);
        if (r === '#/skills') {
          const t = page.locator('#ps-tab-skills');
          if (await t.count()) await t.click();
          await page.waitForTimeout(900);
          // every area open: their detail lines too
          for (const d of await page.locator('details.sm-area').all()) await d.evaluate((x) => ((x as HTMLDetailsElement).open = true));
          await page.waitForTimeout(300);
        }
        for (const w of await brokenWords(page)) bad.push(`${r || '#/'}: word broken: ${w}`);
      }
      expect(bad, bad.join('\n')).toEqual([]);
    });
  }
}
