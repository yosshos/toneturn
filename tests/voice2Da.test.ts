// SPEC-VOICE-2 §4.4 / §8: the voice daily plan (`vocalSource`). V2-DA-2 — the DA harness with the 7 voice axes: DA-COV-1…5,
// the warm-up only from Range, a game block only in its axis's segment. V2-CAND-1 — a singer placed at 5 (no passes).
//
// The harness (spec ambiguity, resolved): DA-COV-1…5 are named in DA §13 but their harness (`ledger15.mjs`, `run10.mjs`)
// is not in the repo. Here they run on what the app plans: `daPlan` for the voice course, day by day for 4 weeks, each
// session played to its planned minutes (practisedAxes → noteCover, the app's own week record), reviews due on alternate
// days; the counts read weeks 2–4. An axis counts where it is coverable that day (an open, offered level not passed;
// Repertoire: a passed song due for review) and is one of the style's axes.
//   DA-COV-1: the daily preset → every coverable axis every session.
//   DA-COV-2: the 3× preset → every coverable axis ≥ 3 a week.
//   DA-COV-3: the 1× preset → every coverable axis ≥ 1 a week.
//   DA-COV-4: DA §6's voice rows (the minimum weekly count at 10–30 min, 7 / 5 days) — measured and recorded here
//            (the §6 numbers came from the external harness model; this file's model reads below them even with the old
//            6 voice axes, so the rows are a record, not the spec's numbers).
//   DA-COV-5: the consequence line (`belowMinimum`) ⇔ `projectWeek` < 3, and the plan carries it.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { daOn, daPlan, practisedAxes, vocalBlockRef, vocalSource } from '../src/ui/dailyPlan';
import { VOICE_DA_ON, axesOf, belowMinimum, noteCover, paceOf, presetPace, projectWeek, weekStartOf, type CoverLog } from '../src/engine/dailyAllocation';
/** The learner's old style focus (kept in the settings fixture; SPEC-WORKOUT-SUBAREA §8: the plan no longer reads it —
 *  voice has no track table, so it is one track). */
type StyleGroup = 'jazz' | 'pop' | 'classical';
import { VOICE_FAMILIES } from '../src/engine/voiceFamilies';
import { VOICE_GAME_AXIS, voiceAxisOf } from '../src/engine/voiceTier';
import { voicePlaced } from '../src/storage/drillStarts';
import type { PathView } from '../src/engine/path';
import type { Progress, Settings } from '../src/storage/progress';

const emptyView: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const D0 = Date.parse('2026-11-30T12:00:00Z'); // a Monday
const dayOf = (n: number) => new Date(D0 + n * 86400000).toISOString().slice(0, 10);
type Vocal = NonNullable<Progress['vocal']>;

interface Profile {
  id: string;
  report: string;
  vocal: (day: string) => Vocal;
}
// a classical learner with a passed Repertoire song (its last take 8 days before the start: due) and practised levels
const REP_REF = VOICE_FAMILIES.flatMap((f) => f.refs).find((n) => voiceAxisOf(n) === 'repertoire')!;
const PROFILES: Profile[] = [
  { id: 'new', report: 'new', vocal: () => ({ best: {}, passed: [], takes: [] }) },
  { id: 'bit', report: 'bit', vocal: () => ({ best: {}, passed: [], takes: [] }) },
  { id: 'well', report: 'well', vocal: () => ({ best: {}, passed: [], takes: [] }) },
  {
    id: 'songs',
    report: 'bit',
    vocal: () => ({ best: {}, passed: [REP_REF], takes: [{ level: REP_REF, at: '2026-11-22T10:00:00.000Z' } as Vocal['takes'][number], { level: 101, at: '2026-11-28T10:00:00.000Z' } as Vocal['takes'][number]] }),
  },
];

type Session = ReturnType<typeof daPlan> & object;
interface SimOut {
  sessions: { day: string; plan: Session; T: number }[];
  /** Per week (from week 2): per axis, [times practised, days coverable]. */
  weeks: Record<string, [number, number]>[];
}
function sim(main: StyleGroup, prof: Profile, sessions: number, T: number, label: string, weeks = 4): SimOut {
  const s = { courseStart: { voice: { report: prof.report } }, drillStart: {}, styleFocus: { voice: { main, also: [] } }, pace: { voice: { label, sessions, minutes: T } }, dailyMinutes: T, practiceDays: sessions } as unknown as Settings;
  const styleAxes = axesOf('voice').map((a) => a.id);
  let cover: CoverLog = {};
  const out: SimOut = { sessions: [], weeks: [] };
  const byWeek = new Map<string, Record<string, [number, number]>>();
  for (let d = 0; d < weeks * 7; d++) {
    const dow = d % 7;
    if (dow >= sessions) continue; // the practice days: the first `sessions` days of the week
    const day = dayOf(d);
    const c = { s, ds: { instrument: 'piano', keyOrder: 'fifths-up' } as never, items: {}, course: 'voice', day, T, reviewsDue: dow % 2 === 0 ? 3 : 0, view: emptyView, midi: false, input: true, cover, voice: { vocal: prof.vocal(day), axisRows: {}, mic: true } } as Parameters<typeof daPlan>[0];
    const src = vocalSource(c)!;
    const cov = styleAxes.filter((a) => src.coverable(a, src.hostOf(a)));
    const plan = daPlan(c)!;
    out.sessions.push({ day, plan, T });
    const ax = practisedAxes({ blocks: plan.blocks, used: Object.fromEntries(plan.blocks.map((b) => [b.id, b.minutes * 60000])) });
    cover = noteCover(cover, 'voice', day, ax);
    const wk = weekStartOf(day);
    const w = byWeek.get(wk) ?? {};
    for (const a of cov) {
      w[a] ??= [0, 0];
      w[a][1]++;
      if (ax.includes(a)) w[a][0]++;
    }
    byWeek.set(wk, w);
  }
  out.weeks = [...byWeek.keys()].sort().slice(1).map((k) => byWeek.get(k)!);
  return out;
}
/** The fewest times a coverable axis was practised in a week (an axis coverable on fewer days counts those days). */
const minWeekly = (o: SimOut, need: number) => Math.min(...o.weeks.flatMap((w) => Object.values(w).map(([n, days]) => (days < need ? n + (need - days) : n))));

// SPEC-WORKOUT-SUBAREA §2.1: voice is one track — the style focus no longer changes the plan, one row is enough
const STYLES: StyleGroup[] = ['jazz'];
const PRESETS = ['daily', '3x', '1x'] as const;
const NEED = { daily: 7, '3x': 3, '1x': 1 } as const;

/**
 * RELEASE BLOCKERS (§4.4 "if the 1× claim does not hold, DA §5.1 and the allocation are fixed, not the mechanism"): the
 * preset cells where the 7-axis plan misses DA-COV-1…3. Empty since the owner's presets of 2026-12-06 (daily jazz / pop
 * 25, classical 30; 3× 5 × 20; 1× 3 × 15). Before them (pop daily 20, classical daily 25, 3× 15, 1× pop 10 / else 12) 14
 * cells were short. The smallest lengths that hold, measured here: daily jazz / pop 24, classical 26; 3× jazz / pop 17,
 * classical 18; 1× 11 — rounded up to the 5-minute grid paceOf stores.
 */
const COV_SHORT: Record<string, number> = {};

describe('V2-DA-2: the voice plan in the DA harness (7 axes)', () => {
  const runs = new Map<string, SimOut>();
  const run = (st: StyleGroup, prof: Profile, label: (typeof PRESETS)[number]) => {
    const k = `${st}|${prof.id}|${label}`;
    if (!runs.has(k)) {
      const p = presetPace('voice', label);
      runs.set(k, sim(st, prof, p.sessions, p.minutes, label));
    }
    return runs.get(k)!;
  };

  it('DA-COV-1…3: every coverable axis at the preset count (daily / 3× / 1×), except the listed release blockers (exactly)', () => {
    const short: Record<string, number> = {};
    for (const st of STYLES)
      for (const prof of PROFILES)
        for (const label of PRESETS) {
          const m = minWeekly(run(st, prof, label), NEED[label]);
          if (m < NEED[label]) short[`${st}|${prof.id}|${label}`] = m;
        }
    expect(short).toEqual(COV_SHORT);
  });

  it('the shape of every session: minutes sum to T; the warm-up first and only from Range; a game block only in its axis segment; no level twice; each block homed in its axis', () => {
    // the presets (15–30 min) and longer days, where the game block exists (DA rule 8: from 30 min)
    const all: [string, SimOut][] = [];
    for (const st of STYLES)
      for (const prof of PROFILES) {
        for (const label of PRESETS) all.push([`${st}|${prof.id}|${label}`, run(st, prof, label)]);
        for (const T of [30, 45, 60]) all.push([`${st}|${prof.id}|${T}`, sim(st, prof, 5, T, 'custom', 2)]);
      }
    let gamesSeen = 0;
    let warmRefs = 0;
    for (const [id, o] of all)
      for (const { plan, T, day } of o.sessions) {
        const at = `${id}|${day}`;
        const bs = plan.blocks;
        expect(bs.reduce((n, b) => n + b.minutes, 0), at).toBe(T);
        // DA rule 1: a vocal warm-up on every voice day, first, from Range only
        const warm = bs.filter((b) => b.id === 'da-warm');
        expect(warm.length, at).toBe(1);
        expect(bs[0].id, at).toBe('da-warm');
        const w = warm[0].target;
        expect(w.kind === 'vocal' && w.warm && w.axis === 'range', at).toBe(true);
        for (const r of (w.kind === 'vocal' && w.refs) || []) expect(voiceAxisOf(r), `${at} warm ${r}`).toBe('range');
        warmRefs += (w.kind === 'vocal' && w.refs?.length) || 0;
        // DA rule 8: at most one game block, from 30 min, right after a segment of the game's own axis
        const games = bs.map((b, i) => [b, i] as const).filter(([b]) => b.target.kind === 'game');
        expect(games.length, at).toBeLessThanOrEqual(1);
        for (const [g, i] of games) {
          expect(T, at).toBeGreaterThanOrEqual(30);
          const game = g.target.kind === 'game' ? g.target.game : '';
          const host = bs[i - 1];
          expect(host?.target.kind === 'vocal' && host.target.axis, `${at} game ${game}`).toBe(VOICE_GAME_AXIS[game]);
          expect(host.minutes, `${at} game ${game}: the non-game part`).toBeGreaterThanOrEqual(3);
          // the non-game part's levels are picked for its own minutes (3 min a level), not the whole segment's
          expect(host.target.kind === 'vocal' ? (host.target.refs ?? []).length : 0, `${at} game ${game}: levels beside it`).toBeLessThanOrEqual(Math.max(1, Math.floor(host.minutes / 3)));
          gamesSeen++;
        }
        // every voice block plays only levels of its own axis, and no level is in two blocks
        const seen = new Set<number>();
        for (const b of bs) {
          if (b.target.kind !== 'vocal' || b.target.warm) continue;
          for (const r of b.target.refs ?? []) {
            expect(voiceAxisOf(r), `${at} ${b.id} ${r}`).toBe(b.target.axis);
            expect(seen.has(r), `${at} ${r} twice`).toBe(false);
            seen.add(r);
          }
        }
        for (const r of (w.kind === 'vocal' && w.refs) || []) expect(seen.has(r), `${at} warm ${r} also in a segment`).toBe(false);
      }
    // the checks above ran on real cases: game blocks and warm-ups on Range levels both occur
    expect(gamesSeen).toBeGreaterThan(0);
    expect(warmRefs).toBeGreaterThan(0);
  });

  // OWNER DECISION PENDING (SPEC-WORKOUT-SUBAREA §2.2): voice is one track and its row is today's default (jazz) column,
  // where Repertoire has no share — the classical-focus Repertoire block (retained mode) is gone with the style focus
  // until the voice track row is decided.
  it('Repertoire: voice is one track (the default column): no Repertoire block, whatever the old style focus', () => {
    const songs = run('classical', PROFILES.find((p) => p.id === 'songs')!, 'daily');
    expect(songs.sessions.some((x) => x.plan.blocks.some((b) => b.id === 'da-repertoire' && b.target.kind === 'vocal' && b.target.refs?.includes(REP_REF)))).toBe(false);
    const bit = run('classical', PROFILES.find((p) => p.id === 'bit')!, 'daily');
    expect(bit.sessions.some((x) => x.plan.blocks.some((b) => b.id === 'da-repertoire'))).toBe(false);
  });

  it('DA-COV-4: the measured minimum weekly count at 10–30 min (7 / 5 days, reviews on alternate days) — recorded', () => {
    // DA §6 voice rows for comparison (external harness, 6 axes): jazz 10 → 3 / 2, 15 → 5 / 3, 20 → daily with ≤ 3 due,
    // 25 / 30 → daily; pop 10 → 4 / 3, 15 on → daily
    const got: Record<string, string> = {};
    for (const st of ['jazz', 'pop'] as const)
      for (const T of [10, 15, 20, 25, 30]) got[`${st} ${T}`] = [7, 5].map((days) => minWeekly(sim(st, PROFILES[1], days, T, 'custom'), days)).join(' / ');
    expect(got).toEqual({
      'jazz 10': '2 / 1',
      'jazz 15': '3 / 2',
      'jazz 20': '5 / 3',
      'jazz 25': '7 / 5',
      'jazz 30': '7 / 5',
      'pop 10': '2 / 1',
      'pop 15': '3 / 2',
      'pop 20': '5 / 3',
      'pop 25': '7 / 5',
      'pop 30': '7 / 5',
    });
  });

  it('DA-COV-5: the consequence line is belowMinimum ⇔ projectWeek < 3, on the plan of every preset', () => {
    for (const st of STYLES)
      for (const label of PRESETS) {
        const p = presetPace('voice', label);
        expect(belowMinimum('voice', p), `${st} ${label}`).toBe(projectWeek('voice', p.sessions, p.minutes) < 3);
        expect(belowMinimum('voice', p), `${st} ${label}`).toBe(label === '1x');
        expect(run(st, PROFILES[1], label).sessions[0].plan.below, `${st} ${label}`).toBe(label === '1x');
      }
  });

  it('no microphone: no voice plan (§4.4: "not measured without a microphone"); the classic workout stays', () => {
    const c = { s: { courseStart: { voice: { report: 'bit' } }, styleFocus: { voice: { main: 'jazz', also: [] } } } as unknown as Settings, ds: {} as never, items: {}, course: 'voice', day: dayOf(0), T: 25, reviewsDue: 0, view: emptyView, midi: false, input: false, cover: {}, voice: { vocal: { best: {}, passed: [], takes: [] }, axisRows: {}, mic: false } } as Parameters<typeof daPlan>[0];
    expect(daPlan(c)).toBe(null);
    expect(daPlan({ ...c, voice: undefined })).toBe(null);
  });
});

describe('the release gate: the voice daily plan is on (owner decided the voice presets 2026-12-06)', () => {
  it('VOICE_DA_ON is true: voice follows the instruments rule (on unless classic); instruments as before', () => {
    expect(VOICE_DA_ON).toBe(true);
    for (const s of [{}, { dailyPlan: undefined }, { noMic: false }, { noMic: true }]) expect(daOn(s as never, 'voice')).toBe(true);
    expect(daOn({ dailyPlan: 'classic' }, 'voice')).toBe(false);
    // the gate off still keeps voice on the classic workout
    expect(daOn({}, 'voice', false)).toBe(false);
    // the instruments are unchanged by the gate
    for (const c of ['keys', 'guitar', 'bass']) {
      expect(daOn({}, c)).toBe(true);
      expect(daOn({ dailyPlan: 'classic' }, c)).toBe(false);
    }
    expect(daOn({}, 'ear')).toBe(false);
    expect(daOn({}, 'drums')).toBe(false);
    // turned on, voice follows the same rule as the instruments (the plan itself is tested above, without the gate)
    expect(daOn({}, 'voice', true)).toBe(true);
    expect(daOn({ dailyPlan: 'classic' }, 'voice', true)).toBe(false);
  });
});

describe('the voice presets (owner 2026-12-06, DA §5.1)', () => {
  it('one row (SPEC-WORKOUT-SUBAREA §8: the style groups are gone): daily 25; 3× 5 × 20; 1× 3 × 15 — each a stored pace that reads back as its preset', () => {
    const want: Record<StyleGroup, [number, number, number]> = { jazz: [25, 20, 15], pop: [25, 20, 15], classical: [25, 20, 15] };
    for (const st of STYLES) {
      const [d, x3, x1] = want[st];
      expect(presetPace('voice', 'daily'), st).toEqual({ label: 'daily', sessions: 7, minutes: d });
      expect(presetPace('voice', '3x'), st).toEqual({ label: '3x', sessions: 5, minutes: x3 });
      expect(presetPace('voice', '1x'), st).toEqual({ label: '1x', sessions: 3, minutes: x1 });
      // choosing a preset stores it as pace + dailyMinutes (App.tsx); paceOf rounds to 5 minutes, so the preset survives
      for (const label of PRESETS) {
        const p = presetPace('voice', label);
        expect(paceOf({ voice: p }, 'voice', { dailyMinutes: p.minutes, practiceDays: p.sessions }), `${st} ${label}`).toEqual(p);
      }
    }
  });
});

describe('the block opener: a voice block brings its next level each time (was refs[0] only)', () => {
  const day = '2026-12-05';
  const take = (level: number, at: string) => ({ level, at, item: `x${level}`, score: 1 }) as unknown as NonNullable<Progress['vocal']>['takes'][number];
  const noon = (d: string) => new Date(`${d}T12:00:00`).toISOString();
  it('first opening: the first level; after its takes today, the next; then it rotates by fewest takes today', () => {
    const refs = [101, 102, 103];
    expect(vocalBlockRef(refs, { takes: [], passed: [] }, day)).toBe(101);
    expect(vocalBlockRef(refs, { takes: [take(101, noon(day))], passed: [] }, day)).toBe(102);
    expect(vocalBlockRef(refs, { takes: [take(101, noon(day)), take(102, noon(day))], passed: [] }, day)).toBe(103);
    expect(vocalBlockRef(refs, { takes: [take(101, noon(day)), take(102, noon(day)), take(103, noon(day))], passed: [] }, day)).toBe(101);
    // the one engine's need (owner 2026-12-08): a level played yesterday (the last session) yields to one never played
    expect(vocalBlockRef(refs, { takes: [take(101, noon('2026-12-04'))], passed: [] }, day)).toBe(102);
  });
  it('a level passed (in the block or before) is skipped; all passed: rotate over all; none: null', () => {
    expect(vocalBlockRef([101, 102], { takes: [], passed: [101] }, day)).toBe(102);
    expect(vocalBlockRef([101, 102], { takes: [take(101, noon(day))], passed: [101, 102] }, day)).toBe(102);
    expect(vocalBlockRef([], { takes: [], passed: [] }, day)).toBe(null);
    expect(vocalBlockRef(undefined, undefined, day)).toBe(null);
    expect(vocalBlockRef([7], undefined, day)).toBe(7);
  });
  it('every multi-level block of the harness plans reaches all its levels in as many openings', () => {
    const o = sim('jazz', PROFILES[1], 7, 45, 'custom', 1);
    let multi = 0;
    for (const { plan } of o.sessions)
      for (const b of plan.blocks) {
        if (b.target.kind !== 'vocal' || (b.target.refs?.length ?? 0) < 2) continue;
        multi++;
        const refs = b.target.refs!;
        const takes: NonNullable<Progress['vocal']>['takes'] = [];
        const opened = new Set<number>();
        for (let i = 0; i < refs.length; i++) {
          const r = vocalBlockRef(refs, { takes, passed: [] }, day)!;
          opened.add(r);
          takes.push(take(r, noon(day)));
        }
        expect([...opened].sort()).toEqual([...refs].sort());
      }
    expect(multi).toBeGreaterThan(0);
  });
});

describe('V2-CAND-1: a singer placed at 5 (no passes)', () => {
  it("vocalSource's candidates for the family start at its 5th level, the four before it placed (never passed)", () => {
    const fam = VOICE_FAMILIES.find((f) => f.id === 'v-breath')!;
    const legacy = { 'v-breath': 5 } as unknown as Parameters<typeof voicePlaced>[2];
    const placed = voicePlaced('v-breath', {}, legacy);
    // the placed set is the family's first four levels (v1 and v2 orders agree on them)
    expect([...placed].sort((a, b) => a - b)).toEqual(fam.refs.slice(0, 4).sort((a, b) => a - b));
    const c = { s: { courseStart: { voice: { report: 'well' } }, drillStart: legacy, styleFocus: { voice: { main: 'jazz', also: [] } } } as unknown as Settings, ds: {} as never, items: {}, course: 'voice', day: dayOf(0), T: 30, reviewsDue: 0, view: emptyView, midi: false, input: true, cover: {}, voice: { vocal: { best: {}, passed: [], takes: [] }, axisRows: {}, mic: true } } as Parameters<typeof daPlan>[0];
    const src = vocalSource(c)!;
    const mine = src.candidates().filter((x) => x.fam === 'v-breath');
    const ref = (k: string) => Number(k.slice(6));
    expect(mine.map((x) => ref(x.key))).toEqual(fam.refs.slice(0, 5));
    for (const x of mine.slice(0, 4)) {
      expect(x.placed, x.key).toBe(true);
      expect(x.s, x.key).toBe(0);
    }
    expect(mine[4].placed).toBeUndefined();
    // the first level the plan can bring is the 5th: the only open, not-placed one
    expect(mine.filter((x) => !x.placed).map((x) => ref(x.key))).toEqual([fam.refs[4]]);
    expect(fam.refs.slice(5).some((n) => mine.some((x) => ref(x.key) === n))).toBe(false);
  });
});
