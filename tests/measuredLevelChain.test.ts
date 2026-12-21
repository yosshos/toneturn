// Audit 2026-12-03 (AUDIT-VOICE-LADDER F1.1): licks / transcribe steps chained only their level 1, so on the voice path
// licks:voice:2 came in unit 6 and licks:voice:1 in unit 50: level 2 never waited for level 1's own prerequisites.
// SPEC-VOICE-2 stage 10d review: a measured level passes only by measured playing, so the rating window never passes it
// by — a lower level below the window comes back as a catch-up and is built first, and no chain is dropped. Every
// course, with and without jazz, at three ratings: no measured level present at the base (1ea77237) is lost, and level
// N never comes before level N − 1 (the end-of-path fallback included).
import { describe, expect, it } from 'vitest';
import { walkPath } from './helpers/flowWalk';
import { courseInput, type CourseId } from '../src/engine/courses';
import { buildPath, MEASURED_STEP_LEVELS, type PathFacts, type PathInput } from '../src/engine/path';
import { COURSE_SUBS, SKILLS } from '../src/engine/rating';
import { ladderFamiliesFor, ladderHiddenFor } from '../src/engine/ladderFacts';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';

describe('measured steps come in level order', () => {
  for (const course of ['voice', 'keys'] as const) {
    it(`${course}: every licks level comes after its lower levels`, () => {
      const w = walkPath(course, 'explorer', 'steady', 80, { jazz: 'on' });
      const unitOf = new Map<string, number>();
      w.units.forEach((u, i) => u.ids.forEach((id) => unitOf.has(id) || unitOf.set(id, i)));
      const bad: string[] = [];
      for (const [id, u] of unitOf) {
        const m = /^(licks):([a-z]+):(\d+)$/.exec(id);
        if (!m) continue;
        for (const [id2, u2] of unitOf) {
          const m2 = /^(licks):([a-z]+):(\d+)$/.exec(id2);
          if (m2 && m2[1] === m[1] && m2[2] === m[2] && Number(m2[3]) < Number(m[3]) && u2 > u) bad.push(`${id2}@${u2} after ${id}@${u}`);
        }
      }
      expect(bad).toEqual([]);
    });
  }
});

// The measured levels each walk reached in 70 units at the base (1ea77237, before SPEC-VOICE-2 stages 6–10d).
const BASE: Record<string, string> = {
  'keys@1000': 'licks:keys:1,2,3 transcribe:keys:2,4',
  'keys+jazz@1000': 'licks:keys:1,2,3 transcribe:keys:2,4',
  'guitar@1000': 'licks:guitar:1,2,3 transcribe:guitar:2,4,6,8,9',
  'guitar+jazz@1000': 'licks:guitar:1,2,3 transcribe:guitar:2,4',
  'bass@1000': 'licks:bass:1,2 transcribe:bass:2,4,6,8,9',
  'bass+jazz@1000': 'licks:bass:1,2 transcribe:bass:2,4',
  'ear+jazz@1000': 'licks:jazz:1,2,3',
  'voice@1000': 'licks:voice:1,2 transcribe:voice:1,3,5',
  'voice+jazz@1000': 'licks:voice:1,2 transcribe:voice:1,3,5',
  'keys@1250': 'licks:keys:1,2,3 transcribe:keys:2,4,6',
  'keys+jazz@1250': 'licks:keys:2,3 transcribe:keys:2,4,6',
  'guitar@1250': 'licks:guitar:1,2,3 transcribe:guitar:2,4,6,8,9',
  'guitar+jazz@1250': 'licks:guitar:2,3 transcribe:guitar:2,4,6',
  'bass@1250': 'licks:bass:1,2 transcribe:bass:2,4,6,8,9',
  'bass+jazz@1250': 'licks:bass:2 transcribe:bass:2,4,6',
  'ear+jazz@1250': 'licks:jazz:2,3,4',
  'voice@1250': 'licks:voice:1,2 transcribe:voice:1,3,5',
  'voice+jazz@1250': 'licks:voice:1,2 transcribe:voice:1,3,5',
  'keys@1400': 'licks:keys:1,2,3 transcribe:keys:2,4,6',
  'keys+jazz@1400': 'licks:keys:2,3 transcribe:keys:2,4,6',
  'guitar@1400': 'licks:guitar:1,2,3 transcribe:guitar:2,4,6,8,9',
  'guitar+jazz@1400': 'licks:guitar:2,3 transcribe:guitar:2,4,6,8',
  'bass@1400': 'licks:bass:1,2 transcribe:bass:2,4,6,8,9',
  'bass+jazz@1400': 'transcribe:bass:2,4,6,8',
  'ear+jazz@1400': 'licks:jazz:4 transcribe:jazz:5,6,7,8',
  'voice@1400': 'licks:voice:1,2 transcribe:voice:1,3,5',
  'voice+jazz@1400': 'licks:voice:1,2 transcribe:voice:1,3,5',
};
const ids = (s: string | undefined) => (s ?? '').split(' ').filter(Boolean).flatMap((g) => { const [pre, ls] = [g.slice(0, g.lastIndexOf(':')), g.slice(g.lastIndexOf(':') + 1)]; return ls.split(',').map((l) => `${pre}:${l}`); });

const base: PathInput = { track: 'hobby', hidden: [], noSing: false, noMic: false, priorities: null, packs: [], plays: [], minutes: 10, ratings: {} as PathInput['ratings'], events: [], facts: {}, keep: [], reviewDue: 0, now: new Date('2026-11-14T10:00:00Z') };
/** A rated learner (every skill at `r`) who passes every step of each current unit: the unit each step came in. */
function walk(c: CourseId, jazz: boolean, r: number, n: number): Map<string, number> {
  const ratings = Object.fromEntries([...SKILLS, ...COURSE_SUBS].map((k) => [k, { r, n: 40, correct: 30, recent: [] }])) as unknown as PathInput['ratings'];
  let facts: PathFacts = {};
  const at = new Map<string, number>();
  for (let u = 0; u < n; u++) {
    const v = buildPath({ ...courseInput({ ...base, ratings, packs: jazz ? ['jazz'] : [] }, c), ladderFamilies: ladderFamiliesFor(c, DEFAULT_DRILL_SETTINGS), ladderHidden: ladderHiddenFor(c, undefined, undefined, false, DEFAULT_DRILL_SETTINGS), facts });
    const cur = v.units.find((x) => x.status === 'current');
    if (!cur) break;
    for (const x of cur.steps) if (!at.has(x.step.id)) at.set(x.step.id, u);
    const steps = { ...(facts.steps ?? {}) };
    for (const x of cur.steps) steps[x.step.id] = { stars: 3, at: '2026-11-14T10:00:00Z' };
    facts = { ...facts, steps, units: [...(facts.units ?? []), ...(v.freeze ? [{ ...v.freeze, at: '2026-11-14T10:00:00Z' }] : [])] };
  }
  return at;
}
const LOWER: Record<string, readonly number[]> = Object.fromEntries(Object.entries(MEASURED_STEP_LEVELS).flatMap(([g, by]) => Object.entries(by).map(([c, ls]) => [`${g}:${c}`, ls])));
const chainOf = (id: string): string[] => {
  const [g, c, l] = id.split(':');
  return (LOWER[`${g}:${c}`] ?? []).filter((x) => x < Number(l)).map((x) => `${g}:${c}:${x}`);
};

describe('a rated learner keeps every measured chain, in order (stage 10d review)', () => {
  for (const r of [1000, 1250, 1400])
    for (const c of ['keys', 'guitar', 'bass', 'drums', 'ear', 'voice'] as const)
      for (const jazz of [false, true]) {
        const key = `${c}${jazz ? '+jazz' : ''}@${r}`;
        it(`${key}: no measured level lost, level N never before N − 1`, () => {
          // 100 units, not the base's 70: SPEC-REHARM v2 put 42 Reharm steps into the keys Harmony units, so keys+jazz reached
          // transcribe:keys:6 in unit 74 (it was 69); the piano rating derived from the content tier (owner 2026-12-19,
          // AUDIT-RATING-TIER: 344 levels re-placed, 8 families open at their lowest level) put it in unit 86 (79 before the
          // merge, bisected). Piano content gaps S4 (59cef5151, 14 steps in 7 gating cells, bisected) and the steps since put it in
          // unit 90, hence 100. The level is kept and the order check below is unchanged; only the horizon of the walk moves
          const at = walk(c, jazz, r, 100);
          const got = [...at.keys()].filter((id) => /^(licks|transcribe):/.test(id));
          for (const id of ids(BASE[key])) expect(got, `${key} lost ${id}`).toContain(id);
          const bad: string[] = [];
          for (const id of got)
            for (const low of chainOf(id)) {
              const u = at.get(low);
              if (u === undefined) bad.push(`${low} missing below ${id}@${at.get(id)}`);
              else if (u >= at.get(id)!) bad.push(`${low}@${u} not before ${id}@${at.get(id)}`);
            }
          expect(bad).toEqual([]);
        }, 300_000);
      }
});
