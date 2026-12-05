import { expect, test, type Page, type Route } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';

// Report a problem (closed beta, 2026-12-05): the sheet opens from the menu and from an exercise without leaving it,
// shows what will be sent, and sends one row to toneturn_bug_reports (network stubbed: nothing reaches a server).
// With a cloud URL in the build a fake session is put in storage so the insert goes out; without one the report waits
// in the offline queue (the same sheet, the "Saved" line).

test.use({ viewport: { width: 390, height: 844 } });

const cloudUrl = (): string => {
  if (process.env.VITE_SUPABASE_URL) return process.env.VITE_SUPABASE_URL;
  for (const f of ['.env.local', '.env']) {
    if (!existsSync(f)) continue;
    const m = /^VITE_SUPABASE_URL=(.+)$/m.exec(readFileSync(f, 'utf8'));
    if (m && m[1].trim()) return m[1].trim();
  }
  return '';
};

const USER_ID = '00000000-0000-4000-8000-0000000000e1';

/** Every request to the cloud is answered here; bug report inserts are recorded. */
async function stubCloud(page: Page, url: string, posts: unknown[]) {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER_ID, role: 'authenticated', exp, aud: 'authenticated' })}.c2lnbmF0dXJl`;
  const user = { id: USER_ID, aud: 'authenticated', role: 'authenticated', email: 'fx-report@example.invalid', app_metadata: { provider: 'google' }, user_metadata: {}, created_at: new Date().toISOString() };
  const ref = new URL(url).hostname.split('.')[0];
  await page.addInitScript(
    ([key, session]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, session);
    },
    [`sb-${ref}-auth-token`, JSON.stringify({ access_token: jwt, refresh_token: 'fx-refresh', token_type: 'bearer', expires_in: 3600, expires_at: exp, user })],
  );
  await page.route(`${new URL(url).origin}/**`, async (route: Route) => {
    const req = route.request();
    const u = req.url();
    if (u.includes('/rest/v1/toneturn_bug_reports') && req.method() === 'POST') {
      posts.push(req.postDataJSON());
      return route.fulfill({ status: 201, body: '' });
    }
    if (u.includes('/auth/v1/user')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) });
    if (req.method() === 'GET' || req.method() === 'HEAD') return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
}

async function fillAndSend(page: Page, posts: unknown[], cloud: boolean, text: string) {
  const sheet = page.locator('[data-report-sheet]');
  await expect(sheet).toBeVisible();
  // the header, the box and Send are on screen at once (no scroll inside the sheet to reach them)
  for (const sel of ['.report-head', '[data-report-text]', '[data-report-send]']) {
    const box = await sheet.locator(sel).boundingBox();
    expect(box && box.y >= 0 && box.y + box.height <= 844).toBeTruthy();
  }
  await expect(sheet.locator('[data-report-send]')).toBeDisabled();
  await sheet.locator('[data-report-text]').fill(text);
  await sheet.locator('[data-report-area="sound"]').click();
  await expect(sheet.locator('[data-report-include]')).toBeChecked();
  await sheet.locator('[data-report-show]').click();
  const shown = await sheet.locator('[data-report-payload]').innerText();
  expect(shown).toContain('"area": "sound"');
  expect(shown).toContain('"console"');
  expect(shown).toContain('fixture warning');
  expect(shown).not.toMatch(/@example|a@b\.co|abcdef123456|eyJ/);
  await sheet.locator('[data-report-send]').click();
  const status = sheet.locator('[data-report-status]');
  if (cloud) {
    await expect(status).toHaveText('Thanks — sent');
    expect(posts.length).toBeGreaterThan(0);
    const row = posts.at(-1) as { text: string; area: string; app_version: string; details: Record<string, unknown> };
    expect(row.text).toBe(text);
    expect(row.area).toBe('sound');
    expect(Object.keys(row).sort()).toEqual(['app_version', 'area', 'details', 'text']);
    expect(row.details).toHaveProperty('route');
    expect(row.details).toHaveProperty('device');
  } else {
    await expect(status).toHaveText(/^Saved/);
    const q = await page.evaluate(() => JSON.parse(localStorage.getItem('tt.bugreports.queue') ?? '[]').length);
    expect(q).toBeGreaterThan(0);
  }
  await sheet.getByRole('button', { name: 'Close' }).last().click();
  await expect(sheet).toHaveCount(0);
  return row0(posts);
}
const row0 = (posts: unknown[]) => posts.at(-1) as { details: Record<string, unknown> } | undefined;

test('report a problem: from the menu and from an exercise', async ({ page }) => {
  const url = cloudUrl();
  const posts: unknown[] = [];
  if (url) await stubCloud(page, url, posts);
  await page.goto('/');
  await page.evaluate(() => console.warn('fixture warning with a token=abcdef123456 and mail a@b.co'));

  // from the menu
  await page.getByRole('button', { name: 'Menu' }).first().click();
  await page.locator('[data-action="report"]').click();
  await expect(page.locator('.menu-sheet')).toHaveCount(0);
  await fillAndSend(page, posts, !!url, 'The menu report fixture text');

  // from an exercise: the lesson stays where it was underneath
  await page.getByRole('radio', { name: 'Buttons' }).click();
  await page.getByRole('button', { name: 'Or start from lesson 1' }).click();
  await expect(page.locator('main.lesson')).toBeVisible();
  await page.locator('main.lesson [data-report-open="exercise"]').click();
  await expect(page.locator('[data-report-area="exercise"]')).toHaveAttribute('aria-pressed', 'true');
  const row = await fillAndSend(page, posts, !!url, 'The lesson report fixture text');
  await expect(page.locator('main.lesson')).toBeVisible();
  if (url) expect(row!.details).toMatchObject({ route: 'lesson' });
  if (url) expect(String(row!.details.exercise ?? '')).not.toBe('');
});

// The flag (top bar) or the idle edge tab never sits on a control or the keyboard: a game, the metronome, a drill.
test.describe('the report entry does not cover the play area at 320x720', () => {
  test.use({ viewport: { width: 320, height: 720 } });
  for (const [name, hash] of [
    ['a game', '#/truefalse'],
    ['the metronome', '#/metronome'],
    ['a drill', '#/drills'],
  ] as const) {
    test(name, async ({ page }) => {
      await page.goto('/');
      await page.goto(`/${hash}`);
      await page.waitForTimeout(5500); // idle long enough for the edge tab, if this screen has no top bar
      const res = await page.evaluate(() => {
        const vis = (el: Element) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.opacity !== '0' && cs.display !== 'none';
        };
        const entries = [...document.querySelectorAll('[data-report-open]')].filter(vis);
        const others = [...document.querySelectorAll('button, a[href], input, select, [role="button"], [role="slider"], .keyboard, .piano, canvas')].filter(
          (el) => vis(el) && !el.closest('[data-report-open]') && !entries.some((e) => el.contains(e)),
        );
        const meet = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
        const hits: string[] = [];
        for (const e of entries) {
          const r = e.getBoundingClientRect();
          if (r.right > innerWidth + 0.5 || r.left < -0.5 || r.top < -0.5) hits.push(`${e.getAttribute('data-report-open')} off screen`);
          for (const o of others) if (meet(r, o.getBoundingClientRect())) hits.push(`${e.getAttribute('data-report-open')} over ${o.tagName.toLowerCase()}.${(o as HTMLElement).className}`.slice(0, 120));
        }
        return { n: entries.length, hits, kinds: entries.map((e) => e.getAttribute('data-report-open')), h: location.hash };
      });
      expect(res.n).toBeGreaterThan(0);
      expect(res.hits).toEqual([]);
    });
  }
});
