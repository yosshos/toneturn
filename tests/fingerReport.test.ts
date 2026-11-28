// SPEC-FINGERING F2: the report input — zones learned per input (octave-aware), the 3 s window after the decay, the HT
// hand question 1 s after "slipped", the pedal tap, computer keys, and the any-time slip mark (G8, G21's gestures).
import { describe, expect, it } from 'vitest';
import { answerZones, decayAt, handQuestionShown, learnRange, onEvent, openWindow, promptKind, rangeDone, rangeFor, slipMarkAt, tick, zoneOf, type RepEvent, type RepWindow } from '../src/engine/fingering/reportInput';

const range = { top: 96, bottom: 36, octave: 0 };
const item = { lo: 50, hi: 74 };
const Z = answerZones(range, item);
const run = (w: RepWindow, evs: RepEvent[]) => evs.reduce(onEvent, w);
const ht = () => openWindow({ at: 1000, ht: true, zones: Z });

describe('zones (§8.3)', () => {
  it('no MIDI answers before the range is learned (the defaults are never assumed)', () => {
    const z = answerZones(undefined, item);
    expect(z).toEqual({ top: null, bottom: null });
    expect(run(openWindow({ at: 0, ht: false, hand: 'R', zones: z }), [{ t: 10, kind: 'note', note: 100 }]).closed).toBe('other');
  });
  it('the range is learned with two presses (highest, then lowest) and kept per input for its octave shift only', () => {
    let s = learnRange({}, 96);
    s = learnRange(s, 36);
    expect(rangeDone(s)).toBe(true);
    expect(s).toEqual({ top: 96, bottom: 36 });
    const store = { Piano: { top: 96, bottom: 36, octave: 0 } };
    expect(rangeFor(store, 'Piano', 0)).toBeTruthy();
    expect(rangeFor(store, 'Piano', 1)).toBeUndefined();
    expect(rangeFor(store, 'Other', 0)).toBeUndefined();
  });
  it('top = ≥ max(item high + 7, devTop − 5); bottom = ≤ min(item low − 7, devBottom + 5); empty zones fall back', () => {
    expect(Z).toEqual({ top: 91, bottom: 41 });
    expect(zoneOf(92, Z)).toBe('top');
    expect(zoneOf(40, Z)).toBe('bottom');
    expect(zoneOf(60, Z)).toBeNull();
    const small = answerZones({ top: 72, bottom: 48, octave: 0 }, item);
    expect(small).toEqual({ top: null, bottom: null });
    expect(promptKind({ midi: true, zones: small })).toBe('pedal');
    expect(promptKind({ midi: true, zones: Z })).toBe('keys');
    expect(promptKind({ midi: false, zones: Z })).toBe('tap');
  });
});

describe('the window (§8.2)', () => {
  it('opens once the piano has decayed: ≥ 0.8 s after the last note-off with no key held, or 2 s after the last onset', () => {
    expect(decayAt({ lastOffAt: 1000, held: false, lastOnsetAt: 900 })).toBe(1800);
    expect(decayAt({ lastOffAt: 1000, held: true, lastOnsetAt: 900 })).toBe(2900);
  });
  it('lasts 3 s; no answer = nothing', () => {
    const w = tick(openWindow({ at: 0, ht: false, hand: 'L', zones: Z }), 3000);
    expect(w).toMatchObject({ phase: 'done', result: null, closed: 'timeout' });
  });
  it('top key = OK; bottom key = slipped (hands separate: that hand); a note outside the zones closes as no answer', () => {
    expect(run(openWindow({ at: 0, ht: false, hand: 'L', zones: Z }), [{ t: 100, kind: 'note', note: 93 }]).result).toBe('ok');
    expect(run(openWindow({ at: 0, ht: false, hand: 'L', zones: Z }), [{ t: 100, kind: 'note', note: 38 }]).result).toBe('sL');
    const other = run(openWindow({ at: 0, ht: false, hand: 'L', zones: Z }), [{ t: 100, kind: 'note', note: 60 }]);
    expect(other).toMatchObject({ result: null, closed: 'other' });
  });
  it('pedal: a full press and release < 600 ms = OK; a long press does nothing', () => {
    expect(run(openWindow({ at: 0, ht: false, zones: Z }), [{ t: 100, kind: 'pedal', dur: 400 }]).result).toBe('ok');
    expect(run(openWindow({ at: 0, ht: false, zones: Z }), [{ t: 100, kind: 'pedal', dur: 900 }]).phase).toBe('open');
  });
  it('computer keys / page turner: Space, PageDown, → = OK; ←, ↓, PageUp = slipped', () => {
    for (const key of [' ', 'PageDown', 'ArrowRight']) expect(run(openWindow({ at: 0, ht: false, hand: 'R', zones: Z }), [{ t: 5, kind: 'key', key }]).result).toBe('ok');
    for (const key of ['ArrowLeft', 'ArrowDown', 'PageUp']) expect(run(openWindow({ at: 0, ht: false, hand: 'R', zones: Z }), [{ t: 5, kind: 'key', key }]).result).toBe('sR');
  });
  it('notes before the window opens are the take\'s tail, never an answer', () => {
    expect(run(openWindow({ at: 1000, ht: false, zones: Z }), [{ t: 500, kind: 'note', note: 93 }]).phase).toBe('open');
  });
});

describe('the HT hand question (P4)', () => {
  it('appears 1 s after "slipped"; only later presses answer it (bottom = left, top = right); none = hand unknown', () => {
    let w = run(ht(), [{ t: 1200, kind: 'note', note: 38 }]);
    expect(w.phase).toBe('slipped');
    expect(handQuestionShown(tick(w, 2100))).toBe(false);
    expect(handQuestionShown(tick(w, 2200))).toBe(true);
    expect(run(w, [{ t: 2300, kind: 'note', note: 93 }]).result).toBe('sR');
    expect(run(w, [{ t: 2300, kind: 'note', note: 39 }]).result).toBe('sL');
    expect(tick(w, 4300)).toMatchObject({ phase: 'done', result: 's?' });
    w = run(ht(), [{ t: 1200, kind: 'key', key: 'ArrowDown' }, { t: 2500, kind: 'key', key: 'ArrowLeft' }]);
    expect(w.result).toBe('sL');
  });
  it('before it appears: a top press is ignored; two bottom presses within 1 s are ONE slip with the hand unknown', () => {
    const w = run(ht(), [{ t: 1200, kind: 'note', note: 38 }, { t: 1700, kind: 'note', note: 93 }]);
    expect(w.phase).toBe('slipped');
    const dbl = run(ht(), [{ t: 1200, kind: 'note', note: 38 }, { t: 1800, kind: 'note', note: 37 }]);
    expect(dbl.result).toBe('s?');
    // never "slipped, left hand"
    expect(dbl.result).not.toBe('sL');
  });
});

describe('the any-time slip mark (§3.4, G21)', () => {
  it('a double bottom press within 1 s marks; a single press does nothing; ← / ↓ / PageUp mark; only within 4 s after the decay', () => {
    expect(slipMarkAt([{ t: 1000, kind: 'note', note: 38 }, { t: 1500, kind: 'note', note: 37 }], 500, Z)).toBe(1500);
    expect(slipMarkAt([{ t: 1000, kind: 'note', note: 38 }], 500, Z)).toBeNull();
    expect(slipMarkAt([{ t: 1000, kind: 'note', note: 38 }, { t: 2200, kind: 'note', note: 38 }], 500, Z)).toBeNull();
    expect(slipMarkAt([{ t: 1000, kind: 'note', note: 38 }, { t: 1200, kind: 'note', note: 60 }, { t: 1400, kind: 'note', note: 38 }], 500, Z)).toBeNull();
    expect(slipMarkAt([{ t: 900, kind: 'key', key: 'PageUp' }], 500, Z)).toBe(900);
    expect(slipMarkAt([{ t: 5000, kind: 'key', key: 'ArrowLeft' }], 500, Z)).toBeNull();
    expect(slipMarkAt([{ t: 900, kind: 'voice', word: 'לא' }], 500, Z)).toBe(900);
  });
});
