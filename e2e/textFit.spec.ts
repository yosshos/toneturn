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
        }
        expect([...new Set(bad)], [...new Set(bad)].join('\n')).toEqual([]);
      });
    });
  }
}
