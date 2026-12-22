// SPEC-SCALE-SWITCHING §2.1, §6 (P2): the piano's scale-switching family `k-switch`, levels k-switch-1…7 (SW0–SW6).
// The generator is genSwitch (generate.ts, P0 / P4); this file only lists the levels (the rungs' items) and the key
// session's link gate (§6.1 `linkPrereqOf`: a partner side is open when that neighbour's one-octave scale reached its
// key-session stage, or was played clean).
//
// NOTE: generate.ts imports this module and it imports generate.ts: nothing here calls its exports at module top level.

import type { DrillSpec, FamilyId, ItemState } from './types';
import type { FamilyDef, LevelDef, SpecTemplate } from './generate';
import { itemIdOf } from './generate';
import { handParts } from './part';

type T2 = { en: string; he: string };
const t = (en: string, he: string): T2 => ({ en, he });
const F: FamilyId = 'k-switch';
const mod12 = (n: number): number => ((n % 12) + 12) % 12;

/**
 * The level's start → target speed (notes per second): the target is the tier's benchmark (stages.ts BENCH_NPS, §5.5
 * "SW0–SW5: benchNps(tier)"; SW6: the speed rungs T6–T8), the start the fresh climb (the coach climbs from the player's
 * own comfort tempo). Copied as numbers: stages.ts imports this module's importers.
 */
const NPS: Record<number, [number, number]> = { 2: [1.0, 2.5], 3: [1.0, 3.3], 4: [1.2, 4.0], 5: [1.5, 4.8], 6: [2.0, 5.9] };
/** The rung's tier (§2.1 Tier column; owner decision SW-T, Q5). */
export const SWITCH_TIER: Record<string, number> = { 'k-switch-1': 2, 'k-switch-2': 3, 'k-switch-3': 3, 'k-switch-4': 4, 'k-switch-5': 4, 'k-switch-6': 5, 'k-switch-7': 6 };

const sp = (kind: string, hands: SpecTemplate['hands'], option?: number, o: Partial<SpecTemplate> = {}): SpecTemplate => ({ family: F, kind, hands, ...(option !== undefined ? { option } : {}), ...o });
const RL2 = (kind: string, option?: number): SpecTemplate[] => [sp(kind, 'R', option), sp(kind, 'L', option)];

function lv(level: number, en: string, he: string, specs: SpecTemplate[], nps: [number, number]): LevelDef {
  return { id: `${F}-${level}`, level, title: t(en, he), specs: specs.map((x) => ({ ...x, tempo: Math.max(40, Math.round((nps[0] * 60) / (x.perBeat ?? 2))) })), keys: 'major', nps };
}

/** §2.1: SW0–SW6, every rung in all 12 keys (major key order); melodic minor and the minor rows are out of v1 (Q3). */
export function keysSwitchFamily(): FamilyDef {
  const levels: LevelDef[] = [
    // SW0: the key's scale from degree n, an octave up and back (the start degree is drawn per take, §4.2)
    // SPEC-HAND-BALANCE B1: then hands together (appended, here and in SW2 and SW5's each-hand parts)
    lv(1, 'The scale from any degree: each hand, then hands together', 'הסולם מכל דרגה: כל יד, ואז ידיים יחד', [...RL2('sw-degree'), sp('sw-degree', 'RL')], NPS[2]),
    // SW1: two keys a 5th apart, a switch every 2 bars (the partner side drawn among the open ones, §6.1)
    lv(2, 'Two keys a 5th apart, switching every 2 bars: each hand', 'שני סולמות בהפרש קווינטה, מחליפים כל 2 תיבות: כל יד', RL2('sw-pair', 0), NPS[3]),
    // SW2: up in one key, down in the other
    lv(3, 'Up in one key, down in the next: each hand, then hands together', 'למעלה בסולם אחד, למטה בבא: כל יד, ואז ידיים יחד', [...RL2('sw-updown', 0), sp('sw-updown', 'RL', 0)], NPS[3]),
    // SW3: all 12 keys round the cycle, 2 bars each (Train only: a 12-key item, §6.2)
    lv(4, 'All 12 keys round the cycle, 2 bars each: each hand', 'כל 12 הסולמות במעגל, 2 תיבות לכל אחד: כל יד', [...RL2('sw-cycle', 0), ...RL2('sw-cycle', 1)], NPS[4]),
    // SW4: a new key every bar round the cycle; more distant pairs (a step, a minor 3rd, a tritone above), hands together
    lv(5, 'A new key every bar; distant pairs: hands together', 'סולם חדש בכל תיבה; זוגות רחוקים: ידיים יחד', [sp('sw-cycle', 'RL', 2), sp('sw-cycle', 'RL', 3), sp('sw-pair', 'RL', 1), sp('sw-pair', 'RL', 2), sp('sw-pair', 'RL', 3)], NPS[4]),
    // SW5: one root, the scale type changes every 2 bars (P4)
    lv(6, 'One root, the scale changes every 2 bars: hands together, then each hand', 'שורש אחד, הסולם מתחלף כל 2 תיבות: ידיים יחד, ואז כל יד', [...[0, 1, 2].map((o) => sp('sw-par', 'RL', o)), ...handParts(sp('sw-par', 'RL', 0))], NPS[5]),
    // SW6: SW3 / SW4 at speed, 4 octaves in 16ths (P4)
    lv(7, 'The cycle and the pairs at speed: 4 octaves', 'המעגל והזוגות במהירות: 4 אוקטבות', [...[0, 1, 2, 3].map((o) => sp('sw-cycle', 'RL', o, { perBeat: 4, octaves: 4 })), ...[1, 2, 3].map((o) => sp('sw-pair', 'RL', o, { perBeat: 4, octaves: 4 }))], NPS[6]),
  ];
  return { id: F, title: t('Switching scales', 'מעבר בין סולמות'), levels };
}

// ───────────────────────────── the link gate (§6.1 linkPrereqOf) ─────────────────────────────

/** The partner's offset (semitones above the anchor) of a fixed-partner pair (SW4: a step, a minor 3rd, a tritone). */
const FIXED_PARTNER: Record<number, number> = { 1: 2, 2: 3, 3: 6 };
/** The 5th-pair sides (§4.2 `side`): 'up' = the key a 5th above, 'down' = the key a 5th below. */
export const SIDE_OFF: Record<'up' | 'down', number> = { up: 7, down: 5 };

/** The key-session scale stage of one hand form (stages.ts pianoScale): A-1 right hand, A-2 left, A-3 together. */
const STAGE_OF: Record<'R' | 'L' | 'RL', string> = { R: 'A-1', L: 'A-2', RL: 'A-3' };
/** The one-octave major scale item of a key in one hand form (the key session's A-1 / A-2 / A-3 item). */
export const scaleItemId = (key: number, hands: 'R' | 'L' | 'RL'): string => itemIdOf({ family: 'scales', kind: 'scale', key: mod12(key), hands, octaves: 1 } as DrillSpec);
/** The step that item is taught in, per hand form. */
const SCALE_STEP: Record<'R' | 'L' | 'RL', string> = { R: 'scales-1', L: 'scales-1', RL: 'scales-16' };
/** Owner 2026-12-22: `hidden` = the step lies wholly below the learner's placement (practice/subGate.ts belowPlaced), so it is
 *  never served untouched: it then holds no link back, in any key. */
export type HiddenStep = (levelId: string) => boolean;
/** That item carries its stage (A-1 / A-2 / A-3) or a clean take (or lies below the placement: `hidden`). */
export function scaleStageMet(key: number, hands: 'R' | 'L' | 'RL', items: Record<string, ItemState>, hidden?: HiddenStep): boolean {
  if (hidden?.(SCALE_STEP[hands])) return true;
  const st = items[scaleItemId(key, hands)];
  return !!st && ((st.cleanBpm ?? 0) > 0 || !!st.stages?.includes(STAGE_OF[hands]));
}

/**
 * §6.1 the partner sides of a 5th-pair item that are open: the neighbour's left-hand one-octave scale carries A-2 or a
 * clean take (hands-together items: A-3). Undefined for items without sides (every side then counts as open).
 */
export function linkOpenSides(s: Pick<DrillSpec, 'family' | 'kind' | 'option' | 'key' | 'hands'>, items: Record<string, ItemState>, hidden?: HiddenStep): ('up' | 'down')[] | undefined {
  if (s.family !== F || !((s.kind === 'sw-pair' && (s.option ?? 0) === 0) || s.kind === 'sw-updown')) return undefined;
  const h: 'L' | 'RL' = s.hands === 'RL' ? 'RL' : 'L';
  return (['up', 'down'] as const).filter((side) => scaleStageMet(s.key + SIDE_OFF[side], h, items, hidden));
}

/**
 * §6.1 linkPrereqOf, per item of a K rung in this key: its own scale's stage in this key (SW0 "A-1 / A-2 in the key":
 * the item's hand; hands together A-3), and for a pair at least one open partner side (SW1, SW2; the fixed SW4 pairs:
 * the partner's A-3). Never a lock: the planner only skips the item until then (Train and the path keep it open).
 */
export function linkReady(s: Pick<DrillSpec, 'family' | 'kind' | 'option' | 'key' | 'hands'>, items: Record<string, ItemState>, hidden?: HiddenStep): boolean {
  if (s.family !== F) return true;
  const own: 'R' | 'L' | 'RL' = s.hands === 'RL' ? 'RL' : s.hands === 'L' ? 'L' : 'R';
  if (!scaleStageMet(s.key, own, items, hidden)) return false;
  const sides = linkOpenSides(s, items, hidden);
  if (sides) return sides.length > 0;
  if (s.kind === 'sw-pair') return scaleStageMet(s.key + (FIXED_PARTNER[s.option ?? 0] ?? 0), 'RL', items, hidden);
  return true;
}
