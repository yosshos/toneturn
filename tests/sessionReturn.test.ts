// Owner 2026-12-22 (live 0.261): an exercise opened in Drills › Harmony ended after ONE take and threw him to Insights.
// The table: every way a drills session is opened, the screen it was opened on, the screen it goes back to, and what it
// opens (a coach session, a list, how its end is left). Read from the app's own openers, so a new one has to be added here.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { climbFrom, coachStart, coachTake, coachAfter } from '../src/engine/drills/coach';
import { families, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { stayAfterClean, stepOfItemId, stepRunKey, stepStart, type StepTarget } from '../src/engine/drills/stepSession';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';
import { drillReturn, endsOnItsOwn, openerNow, type DrillFrom, type SessionOpener } from '../src/ui/drillReturn';
import { openGapTarget, setGapHere, setGapOpener } from '../src/ui/gapOpen';

const app = readFileSync('src/ui/App.tsx', 'utf8').replace(/\r\n/g, '\n');
const drills = readFileSync('src/ui/Drills.tsx', 'utf8').replace(/\r\n/g, '\n');
const at = (route: string, hash = `#/${route}`, y = 340): SessionOpener => ({ route, hash, y });

/** [opened how, on which screen, back to, the session's end: 'page' = its result page, left by a button; 'own' = the next
 *  screen is its result]. */
const TABLE: [DrillFrom, SessionOpener, string, 'page' | 'own'][] = [
  // a named exercise: what is left for a level, a closed step's Harmony step, a plateau, the plan's exercise in its key
  ['step', at('skills'), '#/skills', 'page'],
  ['step', at('insights'), '#/insights', 'page'],
  ['step', at('diary'), '#/diary', 'page'],
  ['step', at('home', ''), '', 'page'],
  ['step', at('pieces', '#/repertoire/play/lib%3Aminuet'), '#/repertoire/play/lib%3Aminuet', 'page'],
  ['step', at('drills'), 'drills', 'page'],
  // a skill in one key (Insights' keys table, a plateau's "another key" from Insights or the diary)
  ['skillkey', at('insights'), '#/insights', 'page'],
  ['skillkey', at('diary'), '#/diary', 'page'],
  ['chart', at('charts', '#/repertoire/chart/abc'), '#/repertoire/chart/abc', 'page'],
  ['depth', at('depth'), '#/depth', 'page'],
  ['improv', at('improv'), '#/improv', 'page'],
  ['styletaste', at('home', ''), '', 'page'],
  ['improvround', at('skills'), '#/skills', 'page'],
  ['improvround', at('drills'), 'drills', 'page'],
  ['test', at('me'), '#/me', 'page'],
  ['test', at('lesson', '#/play'), 'home', 'page'],
  // the plan's own screens
  ['path', at('skills'), 'path', 'own'],
  ['assign', at('classes'), 'home', 'own'],
  ['taste', at('coursestart'), 'home', 'own'],
  ['check', at('skills'), 'path', 'own'],
  ['workout', at('workoutrun'), 'workoutrun', 'own'],
];

describe('where a drills session returns to', () => {
  it.each(TABLE)('%s opened on %o returns to %s (%s)', (from, opener, back, end) => {
    const r = drillReturn(from, opener);
    expect(r.to === 'route' ? r.route : r.opener.hash).toBe(back);
    // the scroll place goes with the screen
    if (r.to === 'opener') expect(r.opener.y).toBe(340);
    expect(endsOnItsOwn(from)).toBe(end === 'own');
  });
  it('only a session opened on Insights returns to Insights, whatever opened it', () => {
    for (const [from] of TABLE) for (const o of [at('skills'), at('drills'), at('home', ''), at('diary'), null]) expect(JSON.stringify(drillReturn(from, o)), from).not.toContain('insights');
  });
  it('a block of the workout goes on with the workout', () => {
    for (const f of ['workout', 'path', 'check', 'assign'] as const) expect(drillReturn(f, at('home', ''), true)).toEqual({ to: 'route', route: 'workoutrun' });
  });
  it('a session opened from inside another goes back to where that one was opened', () => {
    const first = openerNow('skills', '#/skills', 900, null);
    expect(openerNow('drills', '#/drills', 0, { opener: first })).toEqual(first);
    expect(openerNow('drills', '#/drills', 55, null)).toEqual({ route: 'drills', hash: '#/drills', y: 55 });
  });
  it('every opener of the app is in the table, and there is no default one', () => {
    const used = new Set([...app.matchAll(/drillFrom: '(\w+)'/g)].map((m) => m[1]));
    const own = new Set(['repertoire']); // the piece page it was opened from (backToRep)
    expect([...used].filter((f) => !own.has(f) && !TABLE.some(([x]) => x === f))).toEqual([]);
    expect(app).not.toMatch(/openDrillItem|from: '[a-z]+' \| '[a-z]+' = /);
    const done = app.slice(app.indexOf('const drillQueueDone ='), app.indexOf('// ---- How a course starts'));
    expect(done).not.toMatch(/go\('(insights|diary|depth|improv|arcade|charts)'\)/);
    expect(done).toContain('leaveSession(from, run)');
  });
});

const ORDER = 'fifths-up' as const;
const famOf = (id: string) => families('piano').find((f) => f.levels.some((l) => l.id === id))!;
const levelOf = (id: string) => famOf(id).levels.find((l) => l.id === id)!;
const clean = (bpm: number): TakeMetrics => ({ verdict: 'clean', accuracy: 1, bpm, timingSD: 12, ioiCV: 0.02, meanOffset: 0, perNote: [], extras: 0, missed: 0, wrong: 0 }) as unknown as TakeMetrics;
/** The learner that night: the exercise clean at ♩30, its goal ♩50. */
const OWNER: Record<string, ItemState> = {
  'k-sharm:hl-ta:0:R:op0': { itemId: 'k-sharm:hl-ta:0:R:op0', family: 'k-sharm', key: 0, hands: 'R', takes: 4, streak: 0, fails: 0, goalBpm: 50, cleanBpm: 30, targetBpm: 90, last: '2026-12-20T09:33:24.469Z', lastQual: '2026-12-20T09:33:24.469Z', ewma: { acc: 1, sd: 25, cv: 0.04, vsd: 0, hands: 0 }, history: [{ at: '2026-12-20T09:31:41.204Z', bpm: 30, cv: 0.03 }], passLog: [], rubato: { free: 2, quarters: 1 } } as unknown as ItemState,
};

describe('a named exercise opens its step\'s own practice', () => {
  const start = (t: StepTarget, items: Record<string, ItemState> = {}) => {
    const fam = famOf(t.levelId);
    const s = stepStart(levelOf(t.levelId), t, ORDER)!;
    const c = coachStart(fam, items, ORDER, Date.parse('2026-12-22T21:18:00Z'), { gate: 'piano', spiral: true, startKey: s.key, startStep: s.levelId, startSpec: s.spec });
    return { fam, s, c, take: coachTake(fam, c, items, ORDER, () => true) };
  };
  it('his gap (Building chords, C): the coach starts on that exercise, and goes on after a clean take', () => {
    const { fam, c, take } = start({ levelId: 'k-sharm-7', key: 0, minor: false }, OWNER);
    expect(take.drill.itemId).toBe('k-sharm:hl-ta:0:R:op0');
    expect(c.steps[c.step]).toBe('k-sharm-7');
    let st = c;
    let t = take;
    for (let k = 0; k < 6; k++) {
      const n = coachAfter(fam, st, t, clean(t.bpm), OWNER, ORDER, Date.parse('2026-12-22T21:19:00Z') + k * 60_000);
      expect(n.end, `take ${k + 1} does not end the session`).toBeFalsy();
      st = n.state;
      t = coachTake(fam, st, OWNER, ORDER, () => true);
    }
  });
  it('any step, any key, never a level check or another step first — also with every step below it still open', () => {
    for (const id of ['k-sharm-7', 'k-sharm-65', 'cadences-1', 'arpeggios-4', 'scales-6']) {
      const lv = levelOf(id);
      for (const key of [0, 7, 1]) {
        const d = levelDrills({ ...lv, keys: [key] }, ORDER)[0];
        const minor = !!(d.tonic ? d.tonic.minor : d.spec.minor);
        const { c, take } = start({ levelId: id, key, minor });
        expect(c.probe, id).toBeNull();
        expect([take.level.id, ((take.drill.spec.key % 12) + 12) % 12], id).toEqual([id, key]);
      }
    }
  });
  it('the hand a gap misses, and the exact exercise of a plateau', () => {
    const two = families('piano').flatMap((f) => f.levels).find((l) => { const h = levelDrills({ ...l, keys: [0] }, ORDER).map((d) => d.spec.hands); return h[0] === 'R' && h.includes('L'); })!;
    const d = levelDrills({ ...two, keys: [0] }, ORDER);
    const minor = !!(d[0].tonic ? d[0].tonic.minor : d[0].spec.minor);
    expect(start({ levelId: two.id, key: 0, minor, hand: 'L' }).take.drill.spec.hands).toBe('L');
    const op3 = 'k-sharm:hl-ta:7:R:op3';
    const t = stepOfItemId(famOf('k-sharm-7'), op3, ORDER)!;
    expect(t).toMatchObject({ levelId: 'k-sharm-7', key: 7 });
    expect(start(t).take.drill.itemId).toBe(op3);
  });
  it('a key already passed is played all the same (the gap may miss one hand)', () => {
    const lv = levelOf('k-sharm-7');
    const items = Object.fromEntries(levelDrills({ ...lv, keys: [0] }, ORDER).map((d) => [d.itemId, { ...OWNER['k-sharm:hl-ta:0:R:op0'], itemId: d.itemId, cleanBpm: 90, goalBpm: 90 }]));
    const { c, take } = start({ levelId: 'k-sharm-7', key: 0, minor: false }, items);
    expect(c.passed).not.toContain(0);
    expect(take.drill.spec.key).toBe(0);
  });
  it('its place is kept for the day under the family (a reload can rebuild it)', () => {
    expect(stepRunKey('piano', 'k-sharm', { levelId: 'k-sharm-7', key: 0, spec: 0 }).split(':').slice(0, 3)).toEqual(['fam', 'piano', 'k-sharm']);
  });
  it('a step that offers nothing there opens nothing', () => {
    expect(stepStart(undefined, { levelId: 'x-1', key: 0, minor: false }, ORDER)).toBeNull();
  });
});

describe('the takes before an end', () => {
  it('a list of one exercise climbs, and is done only when clean at its target — never after one take', () => {
    const one = { itemId: 'scales:major:0:R', last: true, single: true, fresh: false, reading: false, timed: true };
    expect(stayAfterClean({ ...one, bpm: 30, target: 90, takes: 1 })).toBe('climb');
    expect(stayAfterClean({ ...one, bpm: 90, target: 90, takes: 1 })).toBe('again');
    expect(stayAfterClean({ ...one, bpm: 90, target: 90, takes: 2 })).toBe('done');
    for (const target of [0, 60, 90]) for (const bpm of [30, 60, 120]) expect(stayAfterClean({ ...one, bpm, target, takes: 1 })).not.toBe('done');
    // (no tempo to climb; the plan says how often; not the list's last)
    expect(stayAfterClean({ ...one, bpm: 30, target: 90, takes: 1, timed: false })).toBe('again');
    expect(stayAfterClean({ ...one, bpm: 30, target: 90, takes: 1, single: false })).toBeNull();
    expect(stayAfterClean({ ...one, bpm: 30, target: 90, takes: 1, last: false })).toBeNull();
  });
  it('every clean take climbs with new music too: improvisation without a ceiling, a call and a phrase up to the target; a page read at sight keeps its tempo', () => {
    // (2026-12-23, played: an improvisation stage stood at 86, 86, 86 and climbed only after the third clean take)
    const fresh = { last: true, single: false, fresh: true, reading: false, timed: true };
    const stage = families('piano').flatMap((f) => f.levels).find((l) => l.id === 'k-istage-1')!;
    const d = levelDrills(stage, ORDER)[0];
    let bpm = 86;
    for (let takes = 1; takes <= 8; takes++) {
      expect(stayAfterClean({ ...fresh, itemId: d.itemId, bpm, target: itemTargetBpm(d), takes }), `take ${takes} at ${bpm}`).toBe('climb');
      const next = climbFrom(bpm, { verdict: 'clean', bpm, nps: bpm / 30, accuracy: 1, wrong: 0, missing: 0 } as TakeMetrics, d, Infinity);
      expect(next).toBeGreaterThan(bpm);
      bpm = next;
    }
    expect(bpm).toBeGreaterThan(itemTargetBpm(d));
    for (const itemId of ['k-ear:call:0:R', 'k-phrase:p:0:R']) {
      expect(stayAfterClean({ ...fresh, itemId, bpm: 86, target: 120, takes: 1 })).toBe('climb');
      // (at the target: new music at that tempo)
      expect(stayAfterClean({ ...fresh, itemId, bpm: 120, target: 120, takes: 5 })).toBeNull();
      // (by ear, two whole calls clean there in a row: the next thing; under the target it climbs whatever came before)
      expect([1, 2].map((earCleans) => stayAfterClean({ ...fresh, itemId, bpm: 120, target: 120, takes: 5, earCleans }))).toEqual([null, 'done']);
      expect(stayAfterClean({ ...fresh, itemId, bpm: 86, target: 120, takes: 5, earCleans: 2 })).toBe('climb');
    }
    expect(stayAfterClean({ ...fresh, itemId: 'k-read:r:0:RL', reading: true, bpm: 60, target: 90, takes: 1 })).toBeNull();
  });
  it('the run asks this one rule for every list (no list of its own climbs otherwise)', () => {
    expect(drills).not.toMatch(/soloAfterClean/);
    expect(drills).toMatch(/const step = to === null \? stayOf\(bpm\) : null;/);
    expect(drills).toMatch(/fresh: isFreshCall\(drill\.spec\), reading: isReadingCall\(drill\.spec\)/);
  });
  it('a list ends on its result page; only a run whose next screen is its result goes on by itself', () => {
    expect(drills).toMatch(/count\.current\.takes > 0 && \(!ownEnd \|\| reviewShown\([^\n]*return setListEnd\(true\)/);
    expect(drills).toMatch(/if \(!listEnd \|\| !ownEnd\) return;/);
    expect(app).toContain('ownEnd={endsOnItsOwn(drillFrom.current)}');
  });
  it('no note leaves a result page: its button does', () => {
    expect(drills).not.toMatch(/useAnyNote\([^\n]*onEnd\(/);
  });
});

describe('a gap tapped inside Drills opens there', () => {
  it('the Drills screen on takes it; without it (or in a session another screen opened) the app does', () => {
    const got: string[] = [];
    setGapOpener(() => got.push('app'));
    const off = setGapHere(() => got.push('here'));
    openGapTarget({ levelId: 'k-sharm-7', key: 0, minor: false });
    off();
    openGapTarget({ levelId: 'k-sharm-7', key: 0, minor: false });
    setGapOpener(null);
    expect(got).toEqual(['here', 'app']);
    expect(drills).toMatch(/useEffect\(\(\) => \(appRun \? undefined : setGapHere\(/);
  });
});
