// Owner 2026-12-17, the second half of the Czerny 599/21 stall: his notes NEVER registered on the piece screen, even after
// Pause -> Resume, while the Drills in the same window heard them. The first repro ran as an automated browser, and an automated
// browser skips two things a real one has: the route latency gate (speech/latencyGate.ts "automated()") and the narrator
// (talk.ts automated()). These variants run the owner's piece state with each local-only state that could make the piece screen
// ignore every note, and ask the same question: one key press (then a few) and the take arms.
import { expect, test, type Page } from '@playwright/test';
import { seedLearner } from './pieceScreenKit';
import { armed, notes, seedOwnerPiece, stubKeyboard, stubSpeech } from './pieceOwnerKit';

interface Variant {
  name: string;
  /** device settings merged into the learner's */
  settings?: Record<string, unknown>;
  /** appended to the address (`latgate`: the gate is on, as in a real browser) */
  query?: string;
  /** a real browser: the narrator and the gate are on */
  realBrowser?: boolean;
  /** the installed PWA window: `(display-mode: standalone)` matches */
  standalone?: boolean;
  /** edits the stored piece after the owner's state is in */
  piece?: (sp: any, imp: (x: string) => Promise<any>) => void | Promise<void>; // eslint-disable-line @typescript-eslint/no-explicit-any
  /** the screen is allowed to wait (the card or line that explains it must then be on the screen) */
  explained?: string;
}

const VARIANTS: Variant[] = [
  { name: 'the installed app window (display-mode standalone)', standalone: true },
  { name: 'a real browser (narrator on, no webdriver flag, the keyboard sound question answered)', realBrowser: true, settings: { midiSoundAsked: true }, explained: '[data-latency-gate]' },
  { name: 'a real browser, the keyboard has its own sound (the app does not echo the keys), the gate on and calibrated', realBrowser: true, query: 'latgate', settings: { midiSoundAsked: true, midiSound: false, midiLatencyMs: 20 } },
  { name: 'the route latency gate on, the route already calibrated (flat delay, no records)', query: 'latgate', settings: { midiLatencyMs: 20 } },
  { name: 'the route latency gate on, routes emptied ("calibrate again") -> the gate card', query: 'latgate', settings: { latencyRoutes: {} }, explained: '[data-latency-gate]' },
  {
    name: 'the session is still open (a reload within 30 minutes: no entry screen)',
    piece: async (sp, imp) => {
      const summary = await imp('/src/engine/piece/summary.ts');
      const n = sp.piece.bars.length;
      const at = new Date().toISOString();
      sp.session = { id: 's-open', startedAt: at, activeMs: 120_000, start: summary.sessionStartOf(sp.plan, n, [{ from: 0, to: n - 1, bpm: 100 }]), takes: [{ at, durMs: 20_000, src: 'midi', kind: 'chunk', chunk: 'c3', from: 12, to: 15, tempo: 100, clean: false, acc: 0.8 }] };
    },
  },
  { name: 'the next part is still an untimed first pass (wait stage)', piece: (sp) => void (sp.flow.chunks.c3 = {}) },
  { name: 'the next part is a hand-separate pass', piece: (sp) => void (sp.flow.chunks.c3 = { probe: 1, hands: true, R: 0, L: 0 }) },
  { name: 'Settings: the keys take on the microphone only', settings: { midiPref: 'mic' }, explained: '[data-input-src="mic"]' },
];

async function open(page: Page, lang: 'en' | 'he', v: Variant): Promise<void> {
  await page.setViewportSize({ width: 390, height: 844 });
  await stubKeyboard(page, 'early');
  if (v.standalone)
    await page.addInitScript(() => {
      const mm = window.matchMedia.bind(window);
      window.matchMedia = (q: string) => {
        if (!/display-mode:\s*standalone/.test(q)) return mm(q);
        const noop = () => {};
        return { matches: true, media: q, onchange: null, addListener: noop, removeListener: noop, addEventListener: noop, removeEventListener: noop, dispatchEvent: () => false } as unknown as MediaQueryList;
      };
    });
  if (v.realBrowser) await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await seedLearner(page, lang, v.settings ?? {});
  const id = await seedOwnerPiece(page, lang);
  if (v.piece) {
    await page.evaluate(
      async ({ id, src }) => {
        const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
        const store = await imp('/src/storage/pieceStore.ts');
        const ps = await store.loadPieces();
        const sp = ps.find((x: { id: string }) => x.id === id);
        // eslint-disable-next-line no-new-func
        await new Function('sp', 'imp', `return (${src})(sp, imp)`)(sp, imp);
        await store.savePieces(ps);
      },
      { id, src: v.piece.toString() },
    );
  }
  await stubSpeech(page, 'default');
  await page.goto(`/?lang=${lang}${v.query ? `&${v.query}` : ''}#/repertoire/score/${encodeURIComponent(id)}`);
  const start = page.getByRole('button', { name: lang === 'en' ? /^Start$/ : /^מתחילים$/ });
  await expect(start.first().or(page.locator('[data-piece-pausebar]').first())).toBeVisible({ timeout: 60_000 });
  // a real browser's page is slow to come alive (the narrator and voice engines start with it): a click on Start that lands before the
  // screen answers is lost, as a person's would be — press again until the practice screen is there
  for (let i = 0; i < 12 && !(await page.locator('[data-piece-pausebar]').first().isVisible().catch(() => false)); i++) {
    if (await start.first().isVisible().catch(() => false)) await start.first().click().catch(() => {});
    await page.waitForTimeout(1500);
  }
  await expect(page.locator('[data-piece-pausebar]').first()).toBeVisible({ timeout: 10_000 });
}

for (const v of VARIANTS)
  test(`the owner's notes start the take: ${v.name}`, async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, 'en', v);
    let up = false;
    const t0 = Date.now();
    // a key every 600 ms for 15 s (the first may only end Toni's line)
    while (Date.now() - t0 < 15_000 && !(up = await armed(page))) {
      await notes(page, [60]);
      await page.waitForTimeout(600);
    }
    const screen = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(100, 900));
    const why = v.explained ? await page.evaluate((sel) => !!document.querySelector(sel), v.explained) : false;
    console.log(`[blocker] ${v.name}: armed=${up}${v.explained ? ` explained-on-screen=${why}` : ''} :: ${screen}`);
    expect(up || why, `${v.name}: the take did not arm and nothing on the screen says why`).toBe(true);
  });
