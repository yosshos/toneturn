// SPEC-VOICE-2 §8 V2-MAP-1 (and the stage-1 pieces of §4.1 / §4.2): every voice level, topic, measured step and game
// has an axis and a tier; voiceTierOf is the interim rule on the path rating unless a verified basis says otherwise.
import { describe, expect, it } from 'vitest';
import { axesOf, axisOfFamily, LEVEL_HOME } from '../src/engine/axes';
import { tierOfRating } from '../src/engine/drills/tiers';
import { PATH_CAP, stepCatalogue, vocalItemsRating } from '../src/engine/path';
import { LEVEL_PLACEMENT, monotoneFamily } from '../src/engine/levelPlacement';
import { SPARSE_LEVELS, VOICE_FAMILIES, vocalLevelByRef, voiceOrderV2 } from '../src/engine/voiceFamilies';
import { VOICE2_PLACEMENT, VOICE2_TIER_PLAN } from '../src/engine/voice2Placement';
import { VOICE_COVERAGE_ONLY, VOICE_GAME_AXIS, VOICE_STEP_AXIS, VOICE_TIER, voiceAxisOf, voiceBasisTier, voiceKeyAxis, voiceTierOf } from '../src/engine/voiceTier';

const AXIS_IDS = new Set(axesOf('voice').map((a) => a.id));

describe('V2-MAP-1: axes and tiers for every voice key', () => {
  it('the voice course has 7 ranked axes and Repertoire; Expression sits after Range', () => {
    expect(axesOf('voice').map((a) => a.id)).toEqual(['pitch', 'time', 'range', 'expression', 'harmony', 'reading', 'improv', 'repertoire']);
    expect(axesOf('voice').find((a) => a.id === 'range')!.families).toEqual(['v-range', 'v-agility', 'v-runs']);
    expect(axesOf('voice').find((a) => a.id === 'expression')!.families).toEqual(['v-breath', 'v-dyn', 'v-vib', 'v-inflect', 'v-artic']);
  });

  it('every ref of every family has an axis of the course and a tier (never null)', () => {
    for (const f of VOICE_FAMILIES)
      for (const ref of f.refs) {
        const a = voiceAxisOf(ref);
        expect(a, `vocal:${ref} (${f.id})`).toBeDefined();
        expect(AXIS_IDS.has(a!)).toBe(true);
        const t = voiceTierOf(`vocal:${ref}`);
        expect(Number.isInteger(t) && t >= 0 && t <= 7).toBe(true);
      }
  });

  it('LEVEL_HOME moves: 2105 → Time, 1201/1202/303–305 → Harmony, 501–504 → Range; 1801/1802 stay in Expression', () => {
    expect(voiceAxisOf(2105)).toBe('time');
    for (const r of [1201, 1202, 303, 304, 305]) expect(voiceAxisOf(r)).toBe('harmony');
    for (const r of [501, 502, 503, 504]) expect(voiceAxisOf(r)).toBe('range');
    for (const r of [1801, 1802]) expect(voiceAxisOf(r)).toBe('expression');
    expect(voiceAxisOf(1)).toBe('expression');
    expect(voiceAxisOf(3)).toBe('expression');
    for (const k of Object.keys(LEVEL_HOME).filter((x) => x.startsWith('vocal:'))) expect(k).toMatch(/^vocal:[1-9]\d*$/);
    // axisOfFamily itself is unchanged: the move only applies with the level id
    expect(axisOfFamily('voice', 'v-first')).toBe('pitch');
    expect(axisOfFamily('voice', 'v-first', 'vocal:2105')).toBe('time');
  });

  it('v-top has the Range axis and a tier (O2), coverage only', () => {
    for (const r of [2271, 2272, 2273]) expect(voiceAxisOf(r)).toBe('range');
  });

  it('the interim rule = tierOfRating(path rating, voice) for every vocal path step (one source of truth)', () => {
    for (const s of stepCatalogue().filter((x) => x.id.startsWith('vocal:'))) {
      if (voiceBasisTier(s.id) !== null) continue;
      expect(voiceTierOf(s.id), s.id).toBe(tierOfRating(s.difficulty, 'voice'));
    }
  });

  it('topics, measured steps and games have an axis and a tier', () => {
    const steps = stepCatalogue().filter((s) => VOICE_STEP_AXIS.some((x) => s.id.startsWith(x.prefix)));
    expect(steps.length).toBeGreaterThan(10);
    for (const s of steps) {
      expect(AXIS_IDS.has(voiceKeyAxis(s.id)!), s.id).toBe(true);
      expect(voiceTierOf(s.id)).toBe(tierOfRating(s.difficulty, 'voice'));
    }
    for (const g of Object.keys(VOICE_GAME_AXIS)) {
      expect(AXIS_IDS.has(voiceKeyAxis(`game:${g}`)!)).toBe(true);
      expect(Number.isInteger(voiceTierOf(`game:${g}`))).toBe(true);
    }
    expect(VOICE_GAME_AXIS.harmonyhold).toBe('harmony');
    expect(VOICE_GAME_AXIS.runcatcher).toBe('range');
  });

  it('verified bases follow PM §2.4 (G1→T1, G2→T2, G4→T3, G5→T4); proposals are never read', () => {
    expect(voiceBasisTier('vocal:2407')).toBe(1);
    expect(voiceBasisTier('vocal:2405')).toBe(2);
    expect(voiceBasisTier('vocal:2451')).toBe(3);
    expect(voiceBasisTier('vocal:2452')).toBe(4);
    expect(voiceBasisTier('vocal:2001')).toBeNull();
    // 2001's proposal (2) is not read: the interim rule gives T2 from its 980 override anyway
    expect(VOICE_TIER['vocal:2001']!.proposal).toBe(2);
    expect(voiceTierOf('vocal:2001')).toBe(2);
  });

  it('a planned level (2401–2455): the interim rule on its VOICE2_PLACEMENT rating = its proposal or verified tier', () => {
    expect(Object.keys(VOICE2_PLACEMENT).sort()).toEqual(Object.keys(VOICE2_TIER_PLAN).sort());
    for (const [k, r] of Object.entries(VOICE2_PLACEMENT)) {
      expect(LEVEL_PLACEMENT[k], k).toBe(r); // last in PLACEMENT_TABLES: nothing overrides it
      expect(tierOfRating(r, 'voice'), k).toBe(VOICE2_TIER_PLAN[k]);
      const b = voiceBasisTier(k);
      if (b !== null) expect(b, k).toBe(VOICE2_TIER_PLAN[k]);
      expect(voiceTierOf(k), k).toBe(VOICE2_TIER_PLAN[k]);
    }
    // §4.2: 2104 is 680 (audit7PlacementB), 2103 keeps 700
    expect(LEVEL_PLACEMENT['vocal:2104']).toBe(680);
    expect(LEVEL_PLACEMENT['vocal:2103']).toBe(700);
  });
});

// ------------------------------------------------------------------------------------------------- V2-MAP-2

/** §4.2: existing lifts outside this spec, with their values; the list only shrinks. */
const KNOWN_LIFTS: Record<number, [number, number]> = { 902: [1149, 1164], 1109: [1409, 1424], 704: [1327, 1359], 1511: [1419, 1424], 1502: [1409, 1439], 305: [1419, 1443], 1601: [1474, 1564] };
/** The levels this spec adds or moves: never allowed in KNOWN_LIFTS. */
const MOVED = new Set([1203, 1204, 1201, 8, 1206, 1205, 1202, 1207, 6, 4, 1103, 9, 1104, 1607, 1606, 2104, 2103, 1903, 404]);
const rawOf = (n: number): number => Math.min(PATH_CAP, LEVEL_PLACEMENT[`vocal:${n}`] ?? vocalItemsRating(n) ?? NaN);
/** The lifts monotoneFamily makes over one order: [ref, raw, path] where the tier rises or the lift is ≥ 90. */
function liftsOf(refs: readonly number[]): [number, number, number][] {
  const raw = refs.map(rawOf);
  const path = monotoneFamily(raw);
  return refs.flatMap((n, i) => (path[i] > raw[i] && (tierOfRating(path[i], 'voice') > tierOfRating(raw[i], 'voice') || path[i] - raw[i] >= 90) ? [[n, raw[i], path[i]] as [number, number, number]] : []));
}

describe('V2-MAP-2: no level is lifted a tier (raw rating vs path rating)', () => {
  it('the shown families (the catalogue): only KNOWN_LIFTS, with their values', () => {
    const cat = new Map(stepCatalogue().map((s) => [s.id, s.difficulty] as const));
    for (const f of VOICE_FAMILIES)
      for (const n of f.refs) {
        const raw = rawOf(n);
        const path = cat.get(`vocal:${n}`)!;
        if (!Number.isFinite(raw) || path <= raw) continue;
        const lifted = tierOfRating(path, 'voice') > tierOfRating(raw, 'voice') || path - raw >= 90;
        if (!lifted) continue;
        expect(KNOWN_LIFTS[n], `vocal:${n} ${raw}→${path}`).toEqual([raw, path]);
      }
    for (const n of Object.keys(KNOWN_LIFTS)) expect(MOVED.has(Number(n)) || Number(n) >= 2401).toBe(false);
  });
  it('the planned orders (2401–2455 at their VOICE2_PLACEMENT ratings): no new lift', () => {
    for (const f of ['v-time', 'v-dyn', 'v-vib', 'v-sight', 'v-harmony', 'v-impro', 'v-artic'])
      for (const [n, raw, path] of liftsOf(voiceOrderV2(f))) expect(KNOWN_LIFTS[n], `${f} vocal:${n} ${raw}→${path}`).toEqual([raw, path]);
  });
  it('a check that fails: 2408 at the end of v-vib is lifted 1180 → 1456', () => {
    const vib = voiceOrderV2('v-vib').filter((n) => n !== 2408);
    const lifts = liftsOf([...vib, 2408]);
    expect(lifts.find(([n]) => n === 2408)).toEqual([2408, 1180, 1456]);
  });
});

// ------------------------------------------------------------------------------------------------- V2-MAP-3

/** AUD F1.4's thin levels: since §7 stage 5 they carry `withRepeats` (voiceFamilies.ts SPARSE_LEVELS); these reach 3
 *  items with repeats that sing differently. */
const THIN_STAGE5 = [4, 1003, 1005, 1703];
/** Sparse levels that stay thin because a repeat would sing the same exercise (review of stage 5): a moved `at` does not
 *  change the notes (604 / 605 / 1702 keep the one repeat that does; 802, 803, 904 none), and the songs, scat and edge
 *  items take their key from the range. Nothing is invented for them; they pass on min(2, different things that fit)
 *  (sparsePassOk). Item counts. */
const THIN_SAME_EXERCISE: Record<number, number> = {
  604: 2, 605: 2, 802: 1, 803: 1, 904: 1, 1308: 1, 1401: 1, 1702: 2, 2251: 2, 2252: 2, 2253: 2, 2261: 2, 2262: 2, 2263: 1,
  2271: 2, 2303: 1, 2304: 1,
};
/** Every shown level with fewer than 3 items, with its item count (the exceptions, listed one by one: reported to the
 *  owner; the spec's rule says 3). No one-item level is left (stage 5); the two-item ones are outside AUD F1.4's list and STAGE C. The list only
 *  shrinks. */
const THIN_LEVELS: Record<number, number> = {
  5: 2, 204: 2, 205: 2, 307: 2, 310: 2, 601: 2, 602: 2, 603: 2, 705: 2, 801: 2, 804: 2, 902: 2, 903: 2, 1001: 2,
  1002: 2, 1004: 2, 1103: 2, 1105: 2, 1106: 2, 1107: 2, 1108: 2, 1109: 2, 1110: 2, 1111: 2, 1112: 2, 1113: 2, 1304: 2,
  1305: 2, 1307: 2, 1402: 2, 1403: 2, 1404: 2, 1405: 2, 1406: 2, 1409: 2, 1410: 2, 1502: 2, 1503: 2, 1504: 2, 1505: 2,
  1506: 2, 1507: 2, 1508: 2, 1509: 2, 1510: 2, 1601: 2, 1602: 2, 1701: 2, 2107: 2, 2302: 2, 2311: 2, 2312: 2, 2313: 2,
  2314: 2, 2324: 2, 2325: 2,
};
/** Non-empty tiers of a ranked axis with fewer than 2 exercises. The spec's start list (after the §4.7 content) is
 *  Time T3, Time T4, Expression T0, Sight-reading T3, Pitch T4, Range T4, Improvisation T1; the rest wait for the
 *  planned levels (§7 stage 10). The list only shrinks. */
const ONE_EXERCISE_TIERS: Record<string, string> = {
  'time:3': 'spec start list',
  'time:4': 'spec start list',
  'expression:0': 'spec start list',
  'reading:3': 'spec start list',
  'pitch:4': 'spec start list',
  'range:4': 'spec start list',
  'improv:1': 'spec start list',
  'time:0': 'stage 10a (2411, 2412)',
  'time:2': 'stage 10a (2415, 2416)',
  'harmony:3': 'stage 10d (2423)',
  'harmony:4': 'stage 10d (2424)',
  'reading:2': 'stage 10b (2432, 2434)',
  'reading:4': 'stage 10b (2435, 2436)',
  'reading:5': 'stage 10b (2437, 2438)',
  'improv:3': 'stage 10e (2451)',
  'improv:6': 'stage 10e (2453, 2454)',
};

describe('V2-MAP-3: content per tier (interim voiceTierOf)', () => {
  it('no level with fewer than 3 items, except the listed ones (exactly: a fixed level must leave the list)', () => {
    const thin: Record<number, number> = {};
    for (const f of VOICE_FAMILIES) for (const n of f.refs) {
      const k = vocalLevelByRef(n)?.items.length ?? 0;
      if (k < 3) thin[n] = k;
    }
    expect(thin).toEqual({ ...THIN_LEVELS, ...THIN_SAME_EXERCISE });
    expect(Object.values(THIN_LEVELS).filter((k) => k < 2)).toEqual([]);
    for (const n of Object.keys(THIN_SAME_EXERCISE)) expect(SPARSE_LEVELS.has(Number(n)), n).toBe(true);
    for (const n of THIN_STAGE5) expect(vocalLevelByRef(n)!.items.length, String(n)).toBeGreaterThanOrEqual(3);
  });
  it('no non-empty tier of a ranked axis with fewer than 2 exercises, except the listed ones', () => {
    const n = new Map<string, number>();
    for (const f of VOICE_FAMILIES) {
      if (VOICE_COVERAGE_ONLY.has(f.id)) continue;
      for (const ref of f.refs) {
        const a = voiceAxisOf(ref)!;
        if (a === 'repertoire') continue;
        const k = `${a}:${voiceTierOf(`vocal:${ref}`)}`;
        n.set(k, (n.get(k) ?? 0) + 1);
      }
    }
    const ones = [...n].filter(([, c]) => c < 2).map(([k]) => k).sort();
    // exactly the list: a tier that gained its second exercise must leave it (the list can only shrink)
    expect(ones).toEqual(Object.keys(ONE_EXERCISE_TIERS).sort());
  });
});
