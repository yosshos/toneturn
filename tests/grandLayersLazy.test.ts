// Walk 2026-12-20, finding 9: the first take loaded all 16 grand layers (~1.2 GB) back to back and could freeze the screen.
// The shared loader (audio/piano.ts prefetchGrand) now loads the two everyday layers (and the release / pedal sounds) at once,
// the rest one at a time, each after a gap and only once the grand has been quiet; a note's own layer loads on demand.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GRAND_EAGER, LAYER_GAP_MS, LAYER_QUIET_MS, grandLoadOrder, layerPause } from '../src/audio/quality';

describe('grand layers load lazily', () => {
  it('the two everyday layers go at once, the others wait for quiet', () => {
    expect(GRAND_EAGER).toBe(2);
    expect(layerPause(0, 0)).toBe(0);
    expect(layerPause(1, 0)).toBe(0);
    expect(layerPause(2, 0)).toBe(LAYER_QUIET_MS);
    expect(layerPause(5, 400)).toBe(LAYER_QUIET_MS - 400);
  });
  it('after a quiet spell a layer goes at once (the gap between two is applied by the loop)', () => {
    expect(layerPause(7, LAYER_QUIET_MS)).toBe(0);
    expect(layerPause(7, 60_000)).toBe(0);
    expect(LAYER_GAP_MS).toBeGreaterThan(0);
  });
  it('studio order starts with the everyday layers (10 then 7)', () => {
    expect(grandLoadOrder(16, 'studio').slice(0, GRAND_EAGER)).toEqual([10, 7]);
  });
  it('the loader waits through layerPause before every background layer and notes stamp the clock', () => {
    const src = readFileSync('src/audio/piano.ts', 'utf8');
    expect(src).toMatch(/layerPause\(k, performance\.now\(\) - this\.lastGrandNoteAt\)/);
    expect(src).toMatch(/this\.lastGrandNoteAt = performance\.now\(\);\s+const want = layerFor/);
    expect(src).toMatch(/if \(k >= GRAND_EAGER\) await new Promise<void>\(\(r\) => setTimeout\(r, LAYER_GAP_MS\)\)/);
    // a layer a note asks for still loads on demand
    expect(src).toMatch(/if \(ask >= 0 && !this\.extras\.has\(L\[ask\]\.id\)\) this\.loadExtra\(L\[ask\]\.id\)/);
  });
});
