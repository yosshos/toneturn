// The key session on a MIDI keyboard (owner 2026-12-06, B major live in 0.189): a stub MIDI input, takes played into it in
// time from the running take's own clock (DrillTake's DEV hook `__takeNow`), and the coach screen read as one snapshot.
// `__fakeMode` picks, per take, a synthesized take ('clean' / 'weak' …) or the real MIDI path (undefined).
import type { Page } from '@playwright/test';

export type TakeNote = { pitch: number; hand: 'R' | 'L'; beat: number; dur: number; at: number; len: number };
export type TakeNow = { itemId: string; bpm: number; zero: number; latencyMs: number; notes: TakeNote[] };
export type Snap = { mode: string; drill: string; line: string; meta: string; brief: string; briefOpen: boolean; briefLine: string; stage: string; zero: number; tdrill: string; demos: number };

/** A stub MIDI keyboard, Auto input; `fake(snapText)` returns the synthesized pattern for a take, or null for MIDI. */
export async function midiSession(page: Page, fake: string): Promise<void> {
  await page.addInitScript((fakeSrc: string) => {
    const input = { name: 'Test Keys', onmidimessage: null as null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
    (window as unknown as { __midiIn: typeof input }).__midiIn = input;
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => ({ inputs: new Map([['1', input]]), outputs: new Map(), onstatechange: null }) });
    // eslint-disable-next-line no-new-func
    const pick = new Function('s', fakeSrc) as (s: { stage: string; line: string; drill: string }) => string | undefined;
    Object.defineProperty(window, '__fakeTake', {
      configurable: true,
      get: () => {
        const q = (s: string) => document.querySelector(s)?.textContent?.trim().replace(/\s+/g, ' ') ?? '';
        return pick({ stage: q('[data-stage-state="now"]'), line: q(':is(.coach-line, [data-coach-line="1"])') + ' ' + q('[data-task-brief]') + ' ' + q('[data-task-brief-line]'), drill: document.querySelector('.coach-run')?.getAttribute('data-drill') ?? '' });
      },
    });
  }, fake);
  await page.goto('/?unlock=all&lang=en#/settings/midi');
  await page.getByRole('radiogroup', { name: 'MIDI keyboard' }).getByRole('radio', { name: 'Auto' }).click();
}

/** Open a key's continuous session (Practice → Drills → by key) and start it. */
export async function openKeySession(page: Page, key: number): Promise<void> {
  await page.goto('/?unlock=all&lang=en#/drills');
  await page.locator('[data-practice-view="key"]').click();
  await page.locator(`[data-key-card="${key}"]`).click();
  await page.locator(`[data-key-session="${key}"]`).click();
  await page.locator('[data-coach-intro]').waitFor({ timeout: 20_000 });
  await page.locator('[data-coach-start]').click();
}

export async function snap(page: Page): Promise<Snap> {
  return page.evaluate(() => {
    const run = document.querySelector('.coach-run');
    const q = (s: string) => document.querySelector(s)?.textContent?.trim().replace(/\s+/g, ' ') ?? '';
    const tn = (window as unknown as { __takeNow?: { zero: number; itemId: string } }).__takeNow;
    return {
      mode: run?.getAttribute('data-coach') ?? '',
      drill: run?.getAttribute('data-drill') ?? '',
      line: q(':is(.coach-line, [data-coach-line="1"])'),
      meta: q('.coach-meta'),
      brief: q('[data-task-brief]'),
      briefOpen: !!document.querySelector('[data-task-brief]'),
      briefLine: q('[data-task-brief-line]'),
      stage: q('[data-stage-state="now"]'),
      zero: tn?.zero ?? 0,
      tdrill: tn?.itemId ?? '',
      demos: ((window as unknown as { __demoSync?: unknown[] }).__demoSync ?? []).length,
    };
  });
}

/** Press Ready on an open brief that waits for it (a change of hands, motion or octaves never counts in by itself). */
export async function pressReady(page: Page): Promise<void> {
  const ready = page.locator('[data-brief-ready]');
  if (await ready.isVisible().catch(() => false)) await ready.click({ timeout: 2000 }).catch(() => {});
}

/** Run until `done()` holds, pressing Ready on every brief that waits for it on the way. */
export async function runUntil(page: Page, done: () => Promise<boolean>, timeout = 240_000): Promise<void> {
  const until = Date.now() + timeout;
  while (!(await done())) {
    if (Date.now() > until) throw new Error('runUntil: timed out');
    await pressReady(page);
    await page.waitForTimeout(400);
  }
}

/** Wait for a new real take to start (its zero), then return its clock and notes (Ready pressed on a waiting brief). */
export async function nextTake(page: Page, after: number, timeout = 60_000): Promise<TakeNow> {
  const started = () => page.evaluate((z) => ((window as unknown as { __takeNow?: { zero: number } }).__takeNow?.zero ?? 0) > z, after);
  await runUntil(page, started, timeout);
  return page.evaluate(() => (window as unknown as { __takeNow: TakeNow }).__takeNow);
}

export type PlayEv = { pitch: number; at: number; len: number };
/** The take as written (a shared unison as one key), at its own times. */
export function asWritten(t: TakeNow): PlayEv[] {
  const seen = new Set<string>();
  const out: PlayEv[] = [];
  for (const n of t.notes) {
    const k = `${Math.round(n.at)}:${n.pitch}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ pitch: n.pitch, at: n.at, len: n.len });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Play notes into the stub, timed from the take's zero (ms; `at` may be negative: before beat 1). */
export async function playInto(page: Page, t: TakeNow, evs: PlayEv[]): Promise<void> {
  await page.evaluate(
    async ({ zero, evs }) => {
      // (the take takes its calibrated latency off each note: add it, so the app hears each note at `at`)
      const w = window as unknown as { __midiIn: { onmidimessage: (e: { data: Uint8Array; timeStamp: number }) => void } };
      const all: { at: number; d: number[] }[] = [];
      for (const e of evs) all.push({ at: zero + e.at, d: [0x90, e.pitch, 80] }, { at: zero + e.at + Math.max(40, e.len * 0.85), d: [0x80, e.pitch, 0] });
      all.sort((a, b) => a.at - b.at);
      for (const e of all) {
        const wait = e.at - performance.now();
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        w.__midiIn.onmidimessage({ data: new Uint8Array(e.d), timeStamp: e.at });
      }
    },
    { zero: t.zero + (t.latencyMs || 0), evs },
  );
}

/** Wait for the coach to show the take's result (its line). */
export async function resultLine(page: Page, timeout = 20_000): Promise<string> {
  await page.locator('.coach-run[data-coach="result"]').waitFor({ timeout });
  return (await page.locator(':is(.coach-line, [data-coach-line="1"])').first().textContent())?.trim() ?? '';
}
