// EAR-UNIFY-AUDIT item 6: one in-time window function (src/engine/onTimeWindow.ts) for the played Ear games, the sung
// windows, seqTiming and the voice time items. Pass rules: every caller's old formula is pinned here, value for value.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { onTimeWindow, onTimeWindowMs } from '../../src/engine/onTimeWindow';
import { timeWindow as voiceWindow } from '../../src/engine/voiceGrade';
import type { VocalItem } from '../../src/engine/vocal';

// the old rules, copied from the callers as they were (instGames.ts:287, now takeSlots.ts; sungWindows.ts:71 + singPulse.ts seqTiming, voiceGrade.ts:52)
const oldPlayMs = (bpm: number) => Math.round(Math.max(80, Math.min(160, (60000 / bpm) * 0.3)));
const oldSung = (beat: number) => Math.max(0.12, beat / 3);
const oldVoice = (bpm: number | undefined, voice2: boolean) => {
  const beat = 60 / (bpm ?? 120);
  return voice2 ? Math.max(0.12, beat / 3) : Math.min(0.25, beat * 0.4);
};
const BPMS = Array.from({ length: (320 - 20) * 8 + 1 }, (_, i) => 20 + i / 8).concat([72.3, 99.99, 112.5, 160, 225, 133.33]);

describe('onTimeWindow: identical outputs for each caller', () => {
  it('played games (takeSlots, the shared take path): whole ms, 80–160', () => {
    for (const bpm of BPMS) expect(onTimeWindowMs(bpm), `bpm ${bpm}`).toBe(oldPlayMs(bpm));
  });
  it('sung windows and seqTiming: a third of a beat, at least 120 ms', () => {
    for (let b = 0.1; b <= 3; b += 0.0005) expect(onTimeWindow({ beat: b }, 'sung')).toBe(oldSung(b));
  });
  it('voice time items: SPEC-VOICE-2 levels take the sung rule, older items their own', () => {
    for (const bpm of [...BPMS, undefined])
      for (const level of [1101, 1113, 2401, 2455, 2456]) {
        const item = { level, time: bpm === undefined ? undefined : { bpm } } as unknown as VocalItem;
        expect(voiceWindow(item), `${level} ${bpm}`).toBe(oldVoice(bpm, level >= 2401 && level <= 2455));
      }
  });
  it('no caller keeps its own copy of the rule', () => {
    const src = (f: string) => readFileSync(join(__dirname, '../../src/engine', f), 'utf8');
    for (const f of ['takeSlots.ts', 'sungWindows.ts', 'voiceGrade.ts', 'singPulse.ts']) {
      expect(src(f), f).not.toMatch(/Math\.max\(0\.12,|Math\.min\(0\.25,|Math\.max\(80, Math\.min\(160/);
      expect(src(f), f).toMatch(/onTimeWindow/);
    }
  });
});
