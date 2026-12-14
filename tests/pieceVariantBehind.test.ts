// Owner 2026-12-14: "ahead / behind the beat on pieces in a feel". Matrix v1.3 pieces × place = △L4, a piece variant only.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { pairCell, subAxisFrom } from '../src/engine/drills/pairMatrix';
import { PLACE_TARGET_MS, PLACE_WINDOW_MS } from '../src/engine/drills/placement';
import { behindVariant, pieceHasFeel } from '../src/engine/piece/pieceVariants';

const swingTune = { style: 'jazz' as const, timing: 'strict' as const, technique: [] as const, learned: true };
const minuet = { style: 'classical' as const, timing: 'strict' as const, technique: [] as const, learned: true };
const ok = { pulseLevel: 4, midi: true, bpm: 100 };

describe('pieces × place in the one pair table', () => {
  it('is a variant from Level 4, no longer ✗, and never a shared take (a piece is not varied in a drill take)', () => {
    expect(pairCell('sub:pieces', 'axis:place')).toMatchObject({ v: 'variant', from: 4 });
    expect(subAxisFrom('pieces', 'place')).toBeNull();
  });
  it('the doc grid says v4 and has its conflict row (the spec of record)', () => {
    const vl = readFileSync('docs/SPEC-VARIATION-LOAD.md', 'utf8');
    expect(vl).toMatch(/\| \*\*pieces\*\* \| v \| v1 \| v0 \| v \| ✗ \| v1 \| v4 \| v1\* \| v \| v4\* \| v \|/);
    expect(vl).toMatch(/\| 94 \| pieces × place \|/);
  });
});

describe('V-behind: the piece-variant offer proposes "behind the beat" on a piece in a feel', () => {
  it('a learned swing or pop piece at Level 4 with MIDI is offered, with the shared target and window', () => {
    const v = behindVariant(swingTune, ok)!;
    expect(v).toMatchObject({ id: 'V-behind', axis: 'place', value: 'behind', credits: 'pulse', targetMs: PLACE_TARGET_MS.behind, windowMs: PLACE_WINDOW_MS });
    expect(behindVariant({ ...swingTune, style: 'pop' }, ok)).not.toBeNull();
    // the Hebrew note keeps its English area name in one isolate
    expect(v.note.he).toMatch(/⁦Time · Pulse⁩/);
  });
  it('never on classical or rubato material, an unlearned piece, below L4, without MIDI or above the placement tempo', () => {
    expect(pieceHasFeel(minuet)).toBe(false);
    expect(behindVariant(minuet, ok)).toBeNull();
    expect(behindVariant({ ...swingTune, timing: 'flexible' }, ok)).toBeNull();
    expect(behindVariant({ ...swingTune, technique: ['rubato'] }, ok)).toBeNull();
    expect(behindVariant({ ...swingTune, learned: false }, ok)).toBeNull();
    expect(behindVariant(swingTune, { ...ok, pulseLevel: 3 })).toBeNull();
    expect(behindVariant(swingTune, { ...ok, midi: false })).toBeNull();
    expect(behindVariant(swingTune, { ...ok, bpm: 230 })).toBeNull();
  });
});
