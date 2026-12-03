// SPEC-SUNG-TIME step 2: the pitchless click under a sung take, blanking by schedule, the one-time headphone hint.
import { describe, expect, it } from 'vitest';
import { blankedAt } from '../src/engine/clickBlank';
import { headphoneHintNeeded } from '../src/ui/headphoneHint';
import { pulseClicks } from '../src/ui/PulseNotes';
import { FakeAudio } from '../src/game/fakes';

describe('blanking by the click schedule (§4.4, §12.1)', () => {
  const win = 2048 / 48000 * 1000; // ≈ 42.7 ms
  it('a frame is blanked from heard + lat − 10 to heard + lat + window + 30', () => {
    const clicks = [1000, 1750];
    expect(blankedAt(1000 + 70 - 11, clicks, 70, win)).toBe(false);
    expect(blankedAt(1000 + 70 - 10, clicks, 70, win)).toBe(true);
    expect(blankedAt(1000 + 70 + win + 29.9, clicks, 70, win)).toBe(true);
    expect(blankedAt(1000 + 70 + win + 31, clicks, 70, win)).toBe(false);
    expect(blankedAt(1750 + 70 + 5, clicks, 70, win)).toBe(true);
    expect(blankedAt(1500, [], 70, win)).toBe(false);
  });
});

describe('the click under a sung take (§4.2, §13.5, §15.4)', () => {
  const p = { beat: 0.5, onsets: [0, 0.5, 1], countIn: 4, length: 1.5 };
  it('sung: every click, the count-in too, is the pitchless tick at full volume', () => {
    const { events } = pulseClicks(p, true, 4, true);
    expect(events.every((e) => e.perc === 'tick')).toBe(true);
    expect(events.filter((e) => e.velocity === 1).length).toBeGreaterThanOrEqual(2); // accents: count-in 1 and bar 1
    expect(Math.min(...events.map((e) => e.velocity))).toBe(0.8);
  });
  it('not sung (Perform and the rest): the clicks as before', () => {
    const { events } = pulseClicks(p, true);
    expect(events.some((e) => e.perc === 'tick')).toBe(false);
    expect(events.filter((e) => e.start >= 2).map((e) => e.velocity)).toContain(0.42);
  });
  it('the fake timeline reports every heard click once (onScheduled)', async () => {
    const a = new FakeAudio();
    let got: number[] = [];
    await a.playTimeline({ clicks: [{ t: 0, accent: true, kind: 'tick' }, { t: 0.5, accent: false, kind: 'tick' }, { t: 1, accent: false, silent: true }], wood: [], responseAt: 0.5, responseEnd: 1.5 }, new AbortController().signal, undefined, undefined, (h) => (got = h));
    expect(got).toEqual([500, 1000]);
  });
});

describe('the one-time headphone hint (§4.4.4)', () => {
  it('iPhone: once for everyone', () => {
    expect(headphoneHintNeeded([], true, false)).toBe(true);
    expect(headphoneHintNeeded([], true, true)).toBe(false);
  });
  it('Android / desktop: only when nothing but the built-in speaker is listed', () => {
    expect(headphoneHintNeeded(['Default - Speakers (Realtek(R) Audio)', 'Speakers (Realtek(R) Audio)'], false, false)).toBe(true);
    expect(headphoneHintNeeded(['Default - Headphones (USB Audio)', 'Speakers (Realtek(R) Audio)'], false, false)).toBe(false);
    expect(headphoneHintNeeded(['AirPods Pro', 'MacBook Pro Speakers'], false, false)).toBe(false);
    expect(headphoneHintNeeded(['', ''], false, false)).toBe(true); // names hidden: cannot tell, show it once
    expect(headphoneHintNeeded(['Speakers'], false, true)).toBe(false);
  });
});
