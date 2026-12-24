// Owner 2026-11-29: the key session thins the click at the target. Once a speed item's climb reaches its target with a
// clean take, the next takes on it hold the target and thin the click (coach.ts's ladders; 2 & 4 first when jazz is the
// main style), one step per clean take — the raise is the thinner click (isRaise). A miss steps back one level; another
// item enters one level below the one reached; a teacher's "!" (exact) never thins; the ladder done, the item moves on.
// Owner 2026-12-09 (both, in this order): a non-rotating stage that reaches its target first climbs the stretch run
// (STRETCH_RUN takes, each a step faster), then the thinned click runs back at the goal tempo, one rung per clean take
// (a miss: one rung back, not tempo), at most THIN_TAKES takes or to the last rung, then the next form.
// The REAL ladder (keySessionLadder) and the REAL coach (coachStart / coachTake / coachAfter) with scripted players.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync, writeFileSync } from 'fs';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { clickLadder } from '../src/engine/drills/expr';
import { coachAfter, coachStart, coachTake, type CoachState, type CoachTake, type ThinClick } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { withCeiling } from '../src/engine/drills/itemStatus';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder, MAELZEL, STRETCH_RUN, subDrill } from '../src/engine/drills/stages';
import { CLICK_PHRASE, clickLine, isRaise, THIN_TAKES } from '../src/engine/drills/keyCoach';
import { coachPhraseList, PHRASES } from '../src/engine/drills/coachPhrases';
import { voiceKey } from '../src/speech/voice/manifest';
import { clickNotice, clickPlan, innerClockHeld } from '../src/engine/drills/timeline';
import type { NoteResult } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';

const fams = families('piano');
const T0 = Date.parse('2026-11-29T10:00:00');
// Date-safe (failed locally just after midnight): the wall clock follows the scripted session's own clock, so code that
// stamps a take with the real time (rubato.ts withStageTake, the coach's Date.now() defaults) sees the same day and
// hour as the takes' `at`, whatever the machine's date, time of day or time zone.
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(T0);
});
afterAll(() => {
  vi.useRealTimers();
});
type Grade = 'perfect' | 'tight' | 'almost' | 'miss';
type Player = (t: CoachTake, n: number) => Grade;

function metrics(t: CoachTake, g: Grade): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  const sd = g === 'perfect' ? 0.3 * th.sd : g === 'tight' ? 0.7 * th.sd : 1.4 * th.sd;
  const verdict = g === 'almost' ? 'almost' : g === 'miss' ? 'not' : 'clean';
  return { verdict, bpm: t.bpm, nps: t.nps ?? 0, accuracy: verdict === 'clean' ? 1 : 0.85, wrong: verdict === 'clean' ? 0 : 2, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

interface Row {
  n: number;
  code: string;
  kind: string;
  item: string;
  per: number | null;
  bpm: number | null;
  nps: number;
  click: ThinClick;
  grade: Grade;
  probe: boolean;
  closing: boolean;
  chal: boolean;
  said: string;
  line: string;
  sayHe: string;
  take: CoachTake;
}

function run(o: { tier: number; root: number; player: Player; jazz?: boolean; exact?: boolean; minutes?: number; maxTakes?: number }) {
  const items: Record<string, ItemState> = {};
  const fam = keySessionLadder(fams, o.root, 'major', o.tier, items, { instrument: 'piano', now: T0, ...(o.jazz ? { jazz: true } : {}) } as never) as FamilyDef;
  let now = T0;
  vi.setSystemTime(now);
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true, ...(o.jazz ? { jazz: true } : {}), ...(o.exact ? { exact: true } : {}), ...(o.minutes ? { minutes: o.minutes } : {}) });
  const rows: Row[] = [];
  for (let n = 1; n <= (o.maxTakes ?? 400); n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const g = o.player(t, n);
    const m = metrics(t, g);
    const d = t.drill;
    const st0 = items[d.itemId] ?? newItem(d);
    if (t.stage === 'free') items[d.itemId] = withStageTake(st0, 'free', m);
    else items[d.itemId] = applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    const played = t.play ? subDrill(d, t.play.per) : d;
    now += ((t.stage === 'free' ? played.beats * 1.1 : ((played.beats + 4) * 60) / (t.play?.bpm ?? t.bpm)) + 6) * 1000;
    vi.setSystemTime(now);
    const probe = !!c.ks?.probe;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) {
      const { ceil: _c, ...cur } = items[x.itemId] ?? x;
      items[x.itemId] = { ...cur, stages: x.stages, ...(x.ceil ? { ceil: x.ceil } : {}) } as ItemState;
    }
    if (nx.ceiling && items[nx.ceiling.itemId]) items[nx.ceiling.itemId] = withCeiling(items[nx.ceiling.itemId], nx.ceiling.bpm, '2026-11-29');
    const s = t.stageInfo!;
    rows.push({ n, code: s.code, kind: s.kind, item: d.itemId, per: t.stage === 'free' ? null : (t.play?.per ?? null), bpm: t.stage === 'free' ? null : (t.play?.bpm ?? t.bpm), nps: t.stage === 'free' ? 0 : (t.nps ?? 0), click: t.thin ?? 'all', grade: g, probe, closing: !!s.closing, chal: !!t.challenge, said: (nx.line.say ?? []).join(' '), line: nx.line.en, sayHe: (nx.line.sayHe ?? []).join(' '), take: t });
    c = nx.state;
    if (nx.end) break;
  }
  return { rows, c };
}

const SUB: Record<number, string> = { 1: 'quarters', 2: 'eighths', 3: 'triplets', 4: '16ths' };
const fmtRow = (r: Row) => `#${String(r.n).padStart(3)} ${r.code.padEnd(5)} ${r.item.padEnd(28)} ${r.per === null ? 'free time' : `${SUB[r.per] ?? r.per} ♩${r.bpm}`} click=${r.click.padEnd(3)} ${r.grade.padEnd(7)} "${r.line}"`;

/** The thin phases: runs of takes on one item at one tempo that start with the take after "Target reached". */
function phases(rows: Row[]): Row[][] {
  const out: Row[][] = [];
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].click === 'all' || (i > 0 && rows[i - 1].click !== 'all' && rows[i - 1].item === rows[i].item)) continue;
    // the phase: from the reaching take (full click) through the last take of the item at that tempo
    const ph: Row[] = [rows[i - 1]];
    for (let j = i; j < rows.length && rows[j].item === rows[i].item && Math.abs(rows[j].nps - rows[i].nps) < 1e-6; j++) ph.push(rows[j]);
    out.push(ph);
  }
  return out;
}

describe('the key session thins the click at the target (owner 2026-11-29)', () => {
  it('the phrases are expr.ts clickSay, sentence-cased (he / en)', () => {
    for (const k of ['all', '13', '24', 'one', 'gap', 'bar2', 'bar4'] as ThinClick[]) {
      expect(PHRASES[CLICK_PHRASE[k]].en).toBe(clickLine(k).en);
      expect(PHRASES[CLICK_PHRASE[k]].he).toBe(clickLine(k).he);
    }
    // spoken in English from the recorded files (the voice inventory; rendered with Kokoro af_heart); Hebrew is shown
    const inv = new Set(coachPhraseList());
    const files = (JSON.parse(readFileSync('public/voice/en/manifest.json', 'utf8')) as { files: Record<string, number> }).files;
    for (const id of [...Object.values(CLICK_PHRASE), 'sameTempo'] as const) {
      expect(inv.has(PHRASES[id].en)).toBe(true);
      expect(files[voiceKey(PHRASES[id].en)], id).toBeGreaterThan(0);
    }
  });

  it('E major, T5, jazz the main style: after "Target reached" the same tempo with 2 & 4, then 1 & 3, 1 only (THIN_TAKES)', () => {
    const { rows } = run({ tier: 5, root: 4, jazz: true, player: () => 'perfect' });
    const ph = phases(rows);
    // KS_TRACE=<file>: the session take by take (tempo and click per take)
    if (process.env.KS_TRACE) writeFileSync(process.env.KS_TRACE, rows.map(fmtRow).join('\n') + '\n');
    expect(ph.length).toBeGreaterThan(0);
    const first = ph[0];
    // the take before: the target reached, with the full click; the coach names the click change
    expect(first[0].click).toBe('all');
    // (after a stretch climb the change back to the goal tempo is said by the tempo itself)
    expect(first[0].line).toMatch(/(Target reached\. Same tempo\.|^\S+\.) The click only on 2 and 4\./);
    expect(first[0].sayHe).toMatch(/הקליק רק על 2 ו־4/);
    expect(THIN_TAKES).toBe(3);
    expect(first.slice(1).map((r) => r.click)).toEqual(['24', '13', 'one']);
    // the same tempo throughout (no climb past the target), each one a raise by the extended rule
    for (let k = first[0].bpm === first[1].bpm ? 1 : 2; k < first.length; k++) {
      expect(first[k].bpm).toBe(first[1].bpm);
      expect(first[k].per).toBe(first[1].per);
      expect(isRaise({ nps: first[k - 1].nps, thin: first[k - 1].click }, { nps: first[k].nps, thin: first[k].click }, true)).toBe(true);
    }
    // the ladder done: the next take is another item / stage with the full click, which the line says
    const after = rows[first[first.length - 1].n];
    expect(after.item === first[0].item && after.code === first[0].code).toBe(false);
    // (owner 2026-12-24, practice/handTurn.ts: a hand whose turn ended at its target plays its thinner click after the other hand's:
    // then the line says the hand and its click)
    if (after.click === 'all') expect(first[first.length - 1].line).toMatch(/The click on every beat\./);
    else {
      expect(after.code).toBe(first[1].code);
      expect(first[first.length - 1].line).toMatch(/(Left|Right) hand\. The click only on/);
    }
    // the count-in stays full on a sparse click (the timing cue rule)
    const t = first[1].take;
    const plan = clickPlan(subDrill(t.drill, t.play!.per), t.play!.bpm);
    expect(plan.clicks.slice(0, plan.countIn).every((x) => !x.silent)).toBe(true);
    expect(plan.clicks.slice(plan.countIn, plan.countIn + 4).map((x) => x.silent)).toEqual([true, false, true, false]);
  });

  it('not jazz: the regular order (1 & 3 first)', () => {
    const { rows } = run({ tier: 5, root: 4, player: () => 'perfect' });
    const ph = phases(rows);
    expect(ph.length).toBeGreaterThan(0);
    expect(ph[0].slice(1).map((r) => r.click)).toEqual(['13', '24', 'one']);
    expect(ph[0][0].line).toMatch(/The click only on 1 and 3\./);
  });

  it('another item enters one level below the level reached on the item before', () => {
    // (the stretch climb is on: the thinning runs after it, so a perfect run thins on every stage it reaches)
    for (const jazz of [true, false]) {
      const lad = clickLadder({ jazz });
      const { rows } = run({ tier: 5, root: 4, jazz, player: () => 'perfect' });
      // (a variation take between two thinned ones splits no phase)
      const ph = phases(rows.filter((r) => !r.take.variation));
      expect(ph.length).toBeGreaterThan(1);
      for (let k = 1; k < ph.length; k++) {
        const last = lad.indexOf(ph[k - 1][ph[k - 1].length - 1].click);
        const ent = lad.indexOf(ph[k][1].click);
        expect(ent, `phase ${k}`).toBe(ph[k][1].item === ph[k - 1][1].item ? Math.max(1, last) : Math.max(1, last - 1));
      }
    }
  });

  it('owner 2026-12-09: a perfect run on a non-rotating stage — stretch climb, then the thinned click at the goal tempo, then the next form', () => {
    for (const jazz of [true, false]) {
      const lad = clickLadder({ jazz });
      const { rows } = run({ tier: 5, root: 4, jazz, player: () => 'perfect' });
      // the thin phases that follow a stretch climb (the row before the first thinned take is a stretch take)
      const after = phases(rows).filter((ph) => ph[0].take.stretch);
      expect(after.length, `jazz ${jazz}`).toBeGreaterThan(0);
      for (const ph of after) {
        const thin = ph.slice(1);
        const item = thin[0].item;
        const i0 = thin[0].n - 1;
        // the stretch: STRETCH_RUN takes on the item (variation takes between them aside), each a step faster, all above
        // the goal tempo; the take before them reached the goal at the tempo the click then thins at
        const own = rows.slice(0, i0).filter((r) => r.item === item);
        const climb = own.slice(-STRETCH_RUN);
        expect(climb.every((r) => r.take.stretch), `#${thin[0].n}`).toBe(true);
        // (each a step faster — up to the metronome's top mark: an improvisation stage, which has no target ceiling, can
        // reach ♩208 in its stretch, build item 6's closer)
        const top = MAELZEL[MAELZEL.length - 1];
        for (let k = 1; k < climb.length; k++) if ((climb[k - 1].take.play?.bpm ?? climb[k - 1].take.bpm) < top) expect(climb[k].nps).toBeGreaterThan(climb[k - 1].nps);
        const goal = own[own.length - STRETCH_RUN - 1];
        expect(goal.take.stretch).toBeFalsy();
        expect(goal.nps).toBeCloseTo(thin[0].nps, 6);
        expect(climb[0].nps).toBeGreaterThan(thin[0].nps);
        // the thinned click: one rung per clean take at the goal tempo, at most THIN_TAKES, no stretch flag, one phrase
        // for the change back (the click line, the tempo shown)
        expect(thin.length).toBeLessThanOrEqual(THIN_TAKES);
        for (let k = 0; k < thin.length; k++) {
          expect(thin[k].nps).toBeCloseTo(thin[0].nps, 6);
          expect(thin[k].take.stretch).toBeFalsy();
          if (k) expect(lad.indexOf(thin[k].click)).toBe(lad.indexOf(thin[k - 1].click) + 1);
        }
        expect(ph[0].line).toMatch(new RegExp(`^\\S+\\. ${clickLine(thin[0].click).en.replace(/[.&]/g, (x) => `\\${x}`)} ♩`));
        // the ladder done or THIN_TAKES used: the next take is the next form, with the full click (or the session's time
        // is up: the closer, last before the closing, hands over to the closing return to the scale — build item 6)
        const next = rows[thin[thin.length - 1].n];
        const timeUp = !!thin[0].take.stageInfo?.closer && !!next?.take.stageInfo?.closing;
        expect(timeUp || thin.length === THIN_TAKES || thin[thin.length - 1].click === lad[lad.length - 1], `${item} ${thin.map((x) => x.click).join(',')}`).toBe(true);
        // (or the other hand's thinner click, put off by its turn: practice/handTurn.ts)
        if (next.click !== 'all') expect([next.code, next.item === item]).toEqual([thin[0].code, false]);
        expect(next.item === item && Math.abs(next.nps - thin[0].nps) < 1e-6).toBe(false);
      }
    }
  });

  it('thinned takes carry the click notice and earn inner-clock credit', () => {
    const { rows } = run({ tier: 5, root: 4, jazz: true, player: () => 'perfect' });
    const thinned = rows.filter((r) => r.click !== 'all');
    expect(thinned.length).toBeGreaterThan(3);
    for (const r of thinned) {
      const d = r.take.drill;
      expect(clickNotice(d), `#${r.n}`).not.toBeNull();
      // (an improvisation stage writes no note since 2026-12-22 — the right hand's own line, no left hand — so its silence is not
      // measured against one: no inner-clock credit from it)
      if (!d.notes.length) continue;
      const perNote = d.notes.map((n) => ({ exp: n, played: { pitch: n.pitch, on: 0, vel: 64 }, dev: 0, ok: true }) as unknown as NoteResult);
      expect(innerClockHeld(d, { verdict: 'clean', bpm: r.take.bpm, perNote }), `#${r.n} ${r.click}`).toBe(true);
    }
  });

  it('a miss steps back one level; the next clean take climbs the ladder again', () => {
    let missed = false;
    const p: Player = (t) => {
      if (!missed && t.thin === '13') {
        missed = true;
        return 'miss';
      }
      return 'perfect';
    };
    const { rows } = run({ tier: 5, root: 4, jazz: true, player: p });
    const i = rows.findIndex((r) => r.click === '13' && r.grade === 'miss');
    expect(i).toBeGreaterThan(0);
    // owner rule 2026-12-11: the measured diagnosis in place of the bare "Not yet."
    expect(rows[i].line).toMatch(/^(?!Not yet).*\. The click only on 2 and 4\./);
    // one rung back, not tempo
    expect(rows[i + 1]).toMatchObject({ item: rows[i].item, bpm: rows[i].bpm, click: '24' });
    // the third thinned take (THIN_TAKES) done: the next form, the full click
    // (or the other hand's own thinner click, put off by its turn)
    if (rows[i + 2].item === rows[i].item) expect(rows[i + 2].click).toBe('all');
    expect(rows[i + 2].item === rows[i].item && rows[i + 2].bpm === rows[i].bpm).toBe(false);
  });

  it('a miss on a thinned rung after the stretch climb drops back one rung at the goal tempo, not the stretched one', () => {
    let missed = false;
    let stretched = false;
    const p: Player = (t) => {
      if (t.stretch) stretched = true;
      if (!missed && stretched && !t.stretch && t.thin && t.thin !== 'all') {
        missed = true;
        return 'miss';
      }
      return 'perfect';
    };
    const { rows } = run({ tier: 5, root: 4, player: p });
    const i = rows.findIndex((r) => r.grade === 'miss');
    expect(i).toBeGreaterThan(0);
    const lad = clickLadder(undefined);
    const back = lad[lad.indexOf(rows[i].click) - 1];
    // (the harness's miss — 2 wrong, 85 % — is a small one: at the Level 5 goal tempo since CALIBRATION-PIANO-GRADES (♩116,
    // was over ♩144) the miss-by-severity rule holds the click instead of stepping it back; either way the goal tempo)
    expect(rows[i + 1]).toMatchObject({ item: rows[i].item, bpm: rows[i].bpm, per: rows[i].per });
    expect([back, rows[i].click]).toContain(rows[i + 1].click);
    expect(rows[i + 1].take.stretch).toBeFalsy();
  });

  it('a teacher\'s "!" (exact, as the calibration assignments are) never thins', () => {
    const { rows } = run({ tier: 5, root: 4, jazz: true, exact: true, player: () => 'perfect' });
    expect(rows.some((r) => /Target reached/.test(r.line))).toBe(true);
    expect(rows.every((r) => r.click === 'all')).toBe(true);
    expect(rows.some((r) => /click/i.test(r.line))).toBe(false);
  });

  it('the probe, free time, warm-ups and the closing keep the full click; nothing climbs past a thinned target', () => {
    const { rows } = run({ tier: 5, root: 4, jazz: true, player: () => 'perfect' });
    for (const r of rows) if (r.probe || r.closing || r.per === null || r.kind !== 'speed') expect(r.click, `#${r.n}`).toBe('all');
    // no challenge take while an item holds its target
    for (let k = 1; k < rows.length; k++) if (rows[k - 1].click !== 'all' && rows[k].item === rows[k - 1].item) expect(rows[k].chal).toBe(false);
  });
});
