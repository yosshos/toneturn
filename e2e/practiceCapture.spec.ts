import { expect, test, type Page } from '@playwright/test';
import { startLevel } from './drillLevels';

// SPEC-PRACTICE-CAPTURE §7: the microphone beside MIDI takes (Chromium's fake microphone, a stubbed MIDI keyboard).
// Off means off (no getUserMedia, no database); on: the pill, one take per MIDI take with its audio and every MIDI
// event; page hide closes the stream; export downloads a zip; delete all empties it; no network; wait mode carries the
// piece's stage and hand; MIDI dispatch time does not grow with the capture on.
test.use({ viewport: { width: 390, height: 844 }, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

type MidiIn = { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
type W = Window & { __midiIn: MidiIn; __gum: number; __streams: MediaStream[] };

async function setUp(page: Page, capture: boolean, extra: Record<string, unknown> = {}) {
  await page.addInitScript(() => {
    const input = { id: 'k1', name: 'Test Keys', manufacturer: 'T', state: 'connected', connection: 'open', type: 'input', addEventListener() {}, removeEventListener() {}, onmidimessage: null };
    const w = window as unknown as W;
    w.__midiIn = input as unknown as MidiIn;
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => ({ inputs: new Map([['1', input]]), outputs: new Map(), onstatechange: null }) });
    w.__gum = 0;
    w.__streams = [];
    const md = navigator.mediaDevices;
    const real = md.getUserMedia.bind(md);
    md.getUserMedia = async (c?: MediaStreamConstraints) => {
      w.__gum++;
      const s = await real(c);
      w.__streams.push(s);
      return s;
    };
  });
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ capture, extra }) => {
      const now = new Date().toISOString();
      const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
      const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
      const settings = { version: 2, uiLang: 'en', inputLang: 'en', outputLang: 'en', mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9', drills, midiInput: 'auto', midiSoundAsked: true, ...(capture ? { practiceCapture: true } : {}), ...extra };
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
    { capture, extra },
  );
  await page.goto('/?unlock=all#/settings/midi');
  await page.getByRole('radio').filter({ hasText: /אוטומטי|Auto/ }).first().click();
  await expect(page.getByRole('status').filter({ hasText: /Test Keys/ }).first()).toBeVisible();
}

async function openScales(page: Page) {
  await page.goto('/?unlock=all#/drills');
  await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').click();
  await startLevel(page, 'scales-1');
  const play = page.locator('[data-drill-play]');
  await expect(play).toBeVisible();
  // a brief card waits for Ready (or Play) — Play starts the take either way
  return play;
}

/** One take: Play, then `n` notes (on + off) spaced through it; resolves when the take is over (Play is back). */
/** Play (the first take) or Again (after a result: it counts in at once). */
const startTake = async (page: Page) => {
  const play = page.locator('[data-drill-play]');
  if (await play.isVisible().catch(() => false)) await play.click();
  else await page.getByRole('button', { name: 'Again', exact: true }).click();
};
/** The take is over: Play is back, or the result's Again. */
const takeOver = (page: Page) => expect(page.locator('[data-drill-play]').or(page.getByRole('button', { name: 'Again', exact: true })).first()).toBeVisible({ timeout: 30_000 });

async function takeWithNotes(page: Page, n: number) {
  await startTake(page);
  await page.waitForTimeout(2600); // the count-in
  await page.evaluate(async (n) => {
    const w = window as unknown as W;
    const send = (b: number[]) => w.__midiIn.onmidimessage?.({ data: new Uint8Array(b), timeStamp: performance.now() });
    const scale = [60, 62, 64, 65, 67, 69, 71, 72];
    for (let i = 0; i < n; i++) {
      send([0x90, scale[i % 8], 80]);
      await new Promise((r) => setTimeout(r, 180));
      send([0x80, scale[i % 8], 0]);
      await new Promise((r) => setTimeout(r, 120));
    }
  }, n);
  await takeOver(page);
}

const readCapture = (page: Page) =>
  page.evaluate(async () => {
    const names = ((await (indexedDB as IDBFactory & { databases?: () => Promise<{ name?: string }[]> }).databases?.()) ?? []).map((d) => d.name);
    if (!names.includes('toneturn-capture')) return null;
    const db = await new Promise<IDBDatabase>((r) => {
      const q = indexedDB.open('toneturn-capture');
      q.onsuccess = () => r(q.result);
    });
    const all = <T,>(s: string) =>
      new Promise<T[]>((r) => {
        if (!db.objectStoreNames.contains(s)) return r([]);
        const q = db.transaction(s).objectStore(s).getAll();
        q.onsuccess = () => r(q.result as T[]);
      });
    const takes = await all<{ id: string; durationMs: number; ended: string; audio: { sr: number; frames: number; chunks: number }; midi: { events: unknown[] }; score: Record<string, unknown> }>('takes');
    const sessions = await all<{ id: string }>('sessions');
    db.close();
    return { takes, sessions };
  });

test('off means off: three MIDI takes, no microphone, no capture database', async ({ page }) => {
  test.setTimeout(150_000);
  await setUp(page, false);
  await openScales(page);
  for (let i = 0; i < 3; i++) await takeWithNotes(page, 4);
  expect(await page.evaluate(() => (window as unknown as W).__gum)).toBe(0);
  expect(await readCapture(page)).toBeNull();
  await expect(page.locator('[data-capture-pill]')).toHaveCount(0);
});

test('on: the pill, one take with its audio and every MIDI event; export; delete all', async ({ page }) => {
  test.setTimeout(150_000);
  await setUp(page, true);
  await openScales(page);
  await expect(page.locator('[data-capture-pill]')).toBeVisible({ timeout: 10_000 });
  const reqs: { url: string; size: number; type: string }[] = [];
  page.on('request', (r) => reqs.push({ url: r.url(), size: r.postDataBuffer()?.length ?? 0, type: r.headers()['content-type'] ?? '' }));
  await takeWithNotes(page, 8);
  await expect.poll(async () => (await readCapture(page))?.takes.length ?? 0, { timeout: 10_000 }).toBe(1);
  const cap = (await readCapture(page))!;
  const t = cap.takes[0];
  expect(t.ended).toBe('done');
  expect(String(t.score.itemId)).toMatch(/^scales:/);
  expect(t.score.screen).toBe('drill');
  expect(typeof t.score.zeroPerf).toBe('number');
  // the audio: the take's span plus up to a second before and a second after
  const audioMs = (t.audio.frames / t.audio.sr) * 1000;
  expect(audioMs).toBeGreaterThan(t.durationMs * 0.9);
  expect(audioMs).toBeLessThan((t.durationMs + 2000) * 1.1);
  expect(t.midi.events.length).toBe(16);
  // no network: nothing large, nothing audio, nothing to another origin from the capture
  const origin = new URL(page.url()).origin;
  expect(reqs.filter((r) => r.size > 10_000 || /audio\//.test(r.type))).toEqual([]);
  expect(reqs.filter((r) => !r.url.startsWith(origin) && !r.url.startsWith('data:') && !r.url.startsWith('blob:')).map((r) => r.url)).toEqual([]);

  // export (a download, never a share sheet), then delete all
  await page.goto('/?unlock=all#/settings/privacy');
  const card = page.locator('[data-capture-settings]');
  await expect(card.locator('[data-capture-usage="1"]')).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent('download'), card.locator('[data-capture-export]').click()]);
  expect(dl.suggestedFilename()).toMatch(/^practice-capture-\d{8}-\d{4}\.zip$/);
  const bytes = await (async () => {
    const s = await dl.createReadStream();
    const parts: Buffer[] = [];
    for await (const c of s) parts.push(c as Buffer);
    return Buffer.concat(parts);
  })();
  // manifest.json: the last local file before the central directory; find its name and the session id in it
  const text = bytes.toString('latin1');
  const at = text.lastIndexOf('{"format"') >= 0 ? text.lastIndexOf('{"format"') : text.lastIndexOf('{\n "format"');
  expect(at).toBeGreaterThan(0);
  expect(text.includes('manifest.json')).toBe(true);
  expect(text.slice(at, at + 4000)).toContain(cap.sessions[0].id);
  await card.locator('[data-capture-delete]').click();
  await card.locator('[data-capture-delete-yes]').click();
  await expect(card.locator('[data-capture-usage]')).toHaveAttribute('data-capture-usage', '0');
  await expect.poll(async () => (await readCapture(page))?.takes.length ?? 0).toBe(0);
});

test('page hide: the stream closes and the take is kept as hidden', async ({ page }) => {
  test.setTimeout(120_000);
  await setUp(page, true);
  await openScales(page);
  await expect(page.locator('[data-capture-pill]')).toBeVisible({ timeout: 10_000 });
  await page.locator('[data-drill-play]').click();
  await expect(page.locator('[data-capture-pill="recording"]')).toBeVisible();
  await page.waitForTimeout(3000);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('[data-capture-pill]')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as W).__streams.every((s) => s.getTracks().every((t) => t.readyState === 'ended')))).toBe(true);
  await expect.poll(async () => (await readCapture(page))?.takes[0]?.ended ?? null, { timeout: 25_000 }).toBe('hidden');
});

test('MIDI timing: 200 notes dispatch as fast with the capture on as off', async ({ page }) => {
  test.setTimeout(150_000);
  const measure = async (capture: boolean) => {
    await setUp(page, capture);
    await openScales(page);
    if (capture) await expect(page.locator('[data-capture-pill]')).toBeVisible({ timeout: 10_000 });
    await startTake(page);
    await page.waitForTimeout(2600);
    const r = await page.evaluate(async () => {
      const w = window as unknown as W;
      const d: number[] = [];
      for (let i = 0; i < 200; i++) {
        const m = 48 + (i % 24);
        const t0 = performance.now();
        w.__midiIn.onmidimessage?.({ data: new Uint8Array([0x90, m, 70]), timeStamp: t0 });
        d.push(performance.now() - t0);
        w.__midiIn.onmidimessage?.({ data: new Uint8Array([0x80, m, 0]), timeStamp: performance.now() });
        await new Promise((res) => setTimeout(res, 15));
      }
      d.sort((a, b) => a - b);
      return d[Math.floor(d.length * 0.95)];
    });
    await takeOver(page);
    return r;
  };
  const off = await measure(false);
  const on = await measure(true);
  test.info().annotations.push({ type: 'midi-dispatch-p95', description: `off ${off.toFixed(3)} ms, on ${on.toFixed(3)} ms` });
  console.log(`[practice-capture] MIDI dispatch p95: off ${off.toFixed(3)} ms, on ${on.toFixed(3)} ms`);
  expect(on - off).toBeLessThan(1);
});

test('wait mode in the piece coach: the take carries stage, pre and hand', async ({ page }) => {
  test.setTimeout(150_000);
  await setUp(page, true, { uiLang: 'he', inputLang: 'he', outputLang: 'he' });
  await page.goto('/?unlock=all#/classical');
  await page.getByText('מינואט בסול מז׳ור', { exact: true }).first().click();
  await page.getByRole('button', { name: 'להתחיל', exact: true }).click();
  await page.waitForTimeout(1500);
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((r) => {
      const q = indexedDB.open('toneturn-pieces');
      q.onsuccess = () => r(q.result);
    });
    const all = await new Promise<{ plan: { chunks: { id: string }[] }; flow: { met: boolean; chunks: Record<string, unknown> } }[]>((r) => {
      const q = db.transaction('pieces').objectStore('pieces').get('all');
      q.onsuccess = () => r(q.result);
    });
    const sp = all[0];
    sp.flow.met = true;
    for (const c of sp.plan.chunks) sp.flow.chunks[c.id] = { probe: 1, hands: true, R: 0, L: 0, rubato: 0 };
    await new Promise((r) => {
      const tx = db.transaction('pieces', 'readwrite');
      tx.objectStore('pieces').put(all, 'all');
      tx.oncomplete = r;
    });
  });
  await page.reload();
  await expect(page.getByText('יד ימין לבד').first()).toBeVisible();
  const again = page.getByRole('button', { name: 'חיבור מחדש' });
  if (await again.isVisible().catch(() => false)) await again.click();
  await expect(page.locator('[data-wait-mode]')).toBeVisible();
  await expect(page.locator('[data-capture-pill]')).toBeVisible({ timeout: 10_000 });
  // the pass's first key starts the take (any key); leaving the screen ends it
  await page.evaluate(async () => {
    const w = window as unknown as W;
    const send = (b: number[]) => w.__midiIn.onmidimessage?.({ data: new Uint8Array(b), timeStamp: performance.now() });
    for (const m of [67, 69, 71]) {
      send([0x90, m, 80]);
      await new Promise((r) => setTimeout(r, 200));
      send([0x80, m, 0]);
      await new Promise((r) => setTimeout(r, 150));
    }
  });
  await expect(page.locator('[data-capture-pill="recording"]')).toBeVisible();
  await page.waitForTimeout(800);
  await page.goto('/?unlock=all#/drills');
  await expect.poll(async () => (await readCapture(page))?.takes.length ?? 0, { timeout: 10_000 }).toBe(1);
  const t = (await readCapture(page))!.takes[0];
  expect(t.score).toMatchObject({ screen: 'wait', stage: 'hands', pre: 'hands-R', hand: 'R' });
  expect(typeof t.score.pieceId).toBe('string');
});
