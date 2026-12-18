// Owner 2026-12-09 (one time engine): every timed activity takes its count-in and click from one place, the click plan
// (drills/timeline.ts), and the rules are enforced there, not per screen:
//   1. the count-in length is the engine's (owner 2026-12-18: whole bars, at least 4 counted beats, the same at every tempo), for every drill of every family;
//   2. a take whose click doesn't cover every counted beat carries a one-line notice (clickNotice), shown before the take;
//   3. a clean take through the silence of such a click credits the Time area's inner clock (timing/gap).
// A principle sweep over every activity kind that builds a click plan, plus a source guard.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { activityInnerClock, clickIsFull, clickNotice, clickPlan, countInBarsFor, countInBeats, hasTimeline, inSilence, innerClockHeld, NO_COUNT_IN, setCountInPref, type ClickMode } from '../src/engine/drills/timeline';
import { rhythmReadQuestion, type Question, type RhythmReadQuestion } from '../src/engine/lesson';
import type { RhythmLevel } from '../src/engine/rhythm';
import { countInPulses, echoTimeline, meterOf, pulseBeats, readCountIn, readTimeline } from '../src/engine/rhythm';
import { applyClicks, readClick, tempoTimeline } from '../src/engine/clicks';
import { rhythmTimeline } from '../src/engine/memory';
import { makeRiff, riffClicks } from '../src/engine/riffEcho';
import { keepBeatQuestion } from '../src/engine/basics';
import { seqPulse, sungCountIn } from '../src/engine/singPulse';
import { bCountIn, lapClicks } from '../src/engine/beginnerRun';
import { resultFromSession } from '../src/storage/progress';
import { clickTimeline, JAZZ_CLICK } from '../src/ui/NewGameBits';
import { darkCountIn } from '../src/engine/darkSide';
import { gtCountIn } from '../src/engine/guideTone';
import { euclidCountIn } from '../src/engine/euclid';
import { chartBacking, parseChart } from '../src/engine/charts';
import { styledBacking } from '../src/engine/styleBand';
import { backingTrack, clockPlan } from '../src/engine/perform';
import { backing as bhBacking } from '../src/engine/bhInTime';
import { rejoinAt } from '../src/engine/voiceP2';
import { gameEvents } from '../src/engine/gameRating';
import { LADDER, DEFAULT_RANGE } from '../src/engine/vocal';
import { NEW_LEVELS } from '../src/engine/voiceFamilies';
import { timeClick, timeClicks, timeCountIn, timeLead } from '../src/engine/voiceGrade';
import { songBacking, songPlan } from '../src/engine/voiceSongs';
import { VOICE_SONGS } from '../src/content/voiceSongs';
import { clickLadder, clickThinnable, withClick } from '../src/engine/drills/expr';
import { drillEvents } from '../src/engine/drills/events';
import { LICKS, LICK_KEYS, lickDrill } from '../src/engine/licks';
import { phraseDrill } from '../src/engine/encore/phrase';
import { timeLockRound, DYN_NAMES } from '../src/engine/drumGames';
import { parseMusicXml } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { TOPIC_GEN } from '../src/engine/topicKit';
import type { Drill, NoteResult, TakeMetrics } from '../src/engine/drills/types';
import type { DrillSettings } from '../src/engine/drills/types';

type Inst = NonNullable<DrillSettings['instrument']>;
const INSTS: Inst[] = ['piano', 'guitar', 'bass', 'drums', 'voice'] as Inst[];

/** Every family's drills: each level, each spec, the first key (the click does not depend on the key). */
function catalogDrills(): { site: string; d: Drill }[] {
  const out: { site: string; d: Drill }[] = [];
  const seen = new Set<string>();
  for (const inst of INSTS)
    for (const f of families(inst))
      for (const lv of f.levels)
        lv.specs.forEach((_, k) => {
          let d: Drill | undefined;
          try {
            d = specDrills(lv, k, 'fifths-up')[0];
          } catch {
            d = undefined;
          }
          if (!d || seen.has(d.itemId)) return;
          seen.add(d.itemId);
          out.push({ site: `${inst}:${f.id}:${lv.id ?? lv.level}:${k}`, d });
        });
  return out;
}

const CATALOG = catalogDrills();

/** Every activity kind that builds a click plan: catalog drills (drills hub, key session, by topic, workout, path, level
 *  test steps — all serve these items), the key coach's thinned clicks, licks, Encore phrases, piece chunks, drum games. */
function allTakes(): { site: string; d: Drill }[] {
  const out = [...CATALOG];
  // the key coach thins the click at the target (expr.ts withClick), both ladders
  for (const { site, d } of CATALOG.filter((x) => clickThinnable(x.d)).slice(0, 60))
    for (const jazz of [false, true]) for (const k of clickLadder({ jazz })) out.push({ site: `${site}+thin:${k}`, d: withClick(d, k) });
  for (const l of LICKS.slice(0, 40)) {
    out.push({ site: `lick:${l.id}`, d: lickDrill(l, LICK_KEYS[0]) });
    out.push({ site: `encore:${l.id}`, d: phraseDrill(l, 0) });
  }
  for (const f of ['behr-in-may', 'minuet-g-anh114']) {
    const p = parseMusicXml(fs.readFileSync(`src/content/library/${f}.musicxml`, 'utf8'));
    out.push({ site: `piece:${f}`, d: chunkDrill(p, `lib:${f}`, 0, Math.min(3, p.bars.length - 1), 50) });
  }
  for (const tier of DYN_NAMES) for (let r = 0; r < 5; r++) out.push({ site: `game:time-lock:${tier}:${r}`, d: timeLockRound(tier, r, 7).drill });
  return out;
}

describe('one time engine: the click plan', () => {
  const takes = allTakes();
  it('sweeps a real breadth of activities', () => {
    expect(CATALOG.length).toBeGreaterThan(500);
    expect(takes.filter((t) => !clickIsFull(t.d)).length).toBeGreaterThan(50);
  });

  it('every take: the click covers every counted beat, or the take carries a one-line notice', () => {
    const bad: string[] = [];
    for (const { site, d } of takes) {
      if (d.untimed) continue;
      for (const bpm of [d.startBpm || 80, 50]) {
        let act, full;
        try {
          act = clickPlan(d, bpm);
          full = clickPlan({ ...d, click: undefined, gap: undefined }, bpm);
        } catch {
          continue; // a drill the grid can't hold is another test's business
        }
        const missing = full.clicks.some((c, i) => i >= full.countIn && !c.silent && act.clicks[i]?.silent);
        const notice = clickNotice(d);
        if (missing && !notice) bad.push(`${site} ♩${bpm} click=${d.click} gap=${d.gap}`);
        if (notice) {
          for (const l of ['en', 'he'] as const) {
            const s = notice[l];
            if (!s || s.length > 60 || /\n|undefined|NaN/.test(s)) bad.push(`${site} notice ${l}: "${s}"`);
          }
          if (!/click/i.test(notice.en) || !/קליק/.test(notice.he)) bad.push(`${site} notice does not name the click: ${notice.en} / ${notice.he}`);
        }
        // the engine says "full" only when nothing is left out
        if (clickIsFull(d) && missing) bad.push(`${site} ♩${bpm}: clickIsFull but beats are silent`);
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
  }, 240_000);

  it('every non-full click mode has its notice (the record is exhaustive), gap ratios included', () => {
    const modes: ClickMode[] = ['13', '24', 'and', 'one', 'fade', 'gap'];
    const base = CATALOG.find((x) => clickThinnable(x.d))!.d;
    for (const m of modes)
      for (const gap of [undefined, [1, 1], [2, 2], [1, 3], [2, 4]] as ([number, number] | undefined)[]) {
        const d = { ...base, click: m, ...(gap ? { gap } : {}) } as Drill;
        if (clickIsFull(d)) {
          expect(m === 'gap' && !gap, `${m} ${gap}`).toBe(true);
          continue;
        }
        const n = clickNotice(d)!;
        expect(n.en.length, `${m} ${gap}`).toBeGreaterThan(5);
        expect(n.he.length, `${m} ${gap}`).toBeGreaterThan(5);
      }
    // a family's own line wins
    expect(clickNotice({ ...base, click: '24', clickNotice: { en: 'X click', he: 'X קליק' } })?.en).toBe('X click');
  });

  it('every take: the count-in is whole bars, at least 4 counted beats, the same at every tempo (owner 2026-12-18)', () => {
    const bad: string[] = [];
    for (const { site, d } of takes) {
      if (d.untimed || hasTimeline(d)) continue; // timeline drills: pickups keep their own count (progEngine / piece tests)
      // the counted beats a bar: the groups of an odd meter, else the meter's beats
      const want = d.meter * Math.max(1, Math.ceil(4 / (d.groups?.length ?? d.meter)));
      for (const bpm of [40, 59, 60, 61, 100, 160]) {
        const got = clickPlan(d, bpm).countIn;
        if (got !== want) bad.push(`${site} ♩${bpm}: ${got} ≠ ${want}`);
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
    // the rule by meter: 4/4 one bar, 3/4 and 2/4 two bars, 6/8 (two dotted-quarter beats) two bars, 12/8 one bar
    expect([4, 3, 2, 6, 12, 5, 7].map((per) => countInBarsFor(per))).toEqual([1, 2, 2, 1, 1, 1, 1]);
    expect([4, 3, 2, 6].map((per) => countInBeats(per))).toEqual([4, 6, 4, 6]);
    expect(countInBarsFor(1)).toBe(4);
    expect(countInBarsFor(2)).toBe(2);
  });

  // Owner 2026-12-14: ONE device setting (Settings.countInBars: 'auto' | 1 | 2), read only by countInBarsFor — every take
  // follows it; 'auto' is the meter rule above. The plan's `bars` says it (the take's count-in tag).
  for (const pref of ['auto', 1, 2] as const)
    it(`every take follows the count-in setting: ${pref}`, () => {
      setCountInPref(pref);
      try {
        const bad: string[] = [];
        for (const { site, d } of takes) {
          if (d.untimed) continue;
          // ('auto' on a timeline drill: its counted beat is the first group at the tempo map's tempo — progEngine / piece tests)
          if (pref === 'auto' && hasTimeline(d)) continue;
          for (const bpm of [40, 59, 60, 61, 100, 160]) {
            const want = pref === 'auto' ? Math.max(1, Math.ceil(4 / (d.groups?.length ?? d.meter))) : pref;
            const p = clickPlan(d, bpm);
            if (p.bars !== want) bad.push(`${site} ♩${bpm}: bars ${p.bars} ≠ ${want}`);
            // a constant-grid drill counts exactly those bars; a timeline drill keeps its pickup on top (never fewer)
            if (!hasTimeline(d) && p.countIn !== d.meter * want) bad.push(`${site} ♩${bpm}: ${p.countIn} ≠ ${d.meter * want}`);
            if (hasTimeline(d) && p.countIn < want) bad.push(`${site} ♩${bpm}: timeline count-in ${p.countIn} < ${want} bars`);
            // the take starts where the count-in ends
            if (Math.abs(p.responseAt - p.at(0)) > 1e-9) bad.push(`${site} ♩${bpm}: responseAt off`);
          }
        }
        expect(bad.slice(0, 20)).toEqual([]);
        // the helpers outside the drill model follow the same setting
        expect(countInBeats()).toBe(4 * (pref === 'auto' ? 1 : pref));
        expect(countInBeats(3)).toBe(3 * (pref === 'auto' ? 2 : pref));
      } finally {
        setCountInPref('auto');
      }
    });

  it('the click-offset users at 2 bars: the riff echo, the rhythm memory and the rhythm echo start the answer after the count-in', () => {
    setCountInPref(2);
    try {
      const r = makeRiff(7, 3, 'keys');
      const rc = riffClicks(r, 100);
      const counted = rc.clicks.filter((c) => c.count);
      expect(counted.length).toBe(2 * r.bars[0].groups.length);
      expect(rc.startAt).toBeGreaterThan(counted[counted.length - 1].t);
      const echo = echoTimeline({ cells: ['q', 'q', 'q', 'q'] } as never, 100);
      expect(echo.countIn).toBe(2 * echo.perBar);
      const answerIn = echo.clicks.filter((c) => (c as { count?: boolean }).count);
      expect(answerIn.length).toBe(echo.countIn);
      expect(echo.responseAt).toBeCloseTo((echo.countFrom + echo.countIn) * (echo.clicks[1].t - echo.clicks[0].t), 6);
      // the rhythm memory's grouped count-in (7/8 as 2+2+3): twice the 1-bar count, and the answer after its second count-in
      const g = rhythmTimeline({ bpm: 120, beats: 7, onsets: [0, 2, 4], groups: [2, 2, 3] } as unknown as Parameters<typeof rhythmTimeline>[0]);
      setCountInPref(1);
      const g1 = rhythmTimeline({ bpm: 120, beats: 7, onsets: [0, 2, 4], groups: [2, 2, 3] } as unknown as Parameters<typeof rhythmTimeline>[0]);
      // two count-ins (before the demo and before the answer), each one 7-eighth bar longer at 2 bars: 2 × 7 × 0.5 s
      expect(g.responseAt - g1.responseAt).toBeCloseTo(7, 6);
      expect(g.clicks.length - g1.clicks.length).toBe(14);
    } finally {
      setCountInPref('auto');
    }
  });

  it('lessons: a tap item whose click thins or stops says so in its prompt (shown before the take)', () => {
    const bad: string[] = [];
    let thinned = 0;
    for (const [id, t] of Object.entries(TOPIC_GEN))
      for (let lv = 1; lv <= t.levels.length; lv++)
        for (const seed of [1, 2]) {
          let q: unknown;
          try {
            q = t.gen(seed, lv, `${id}:${lv}:${seed}`);
          } catch {
            continue;
          }
          const r = q as { kind?: string; clicks?: { kind: string }; silentAfterBars?: number; prompt?: { en: string; he: string } };
          if (r.kind !== 'rhythm-read') continue;
          const thin = (r.clicks && r.clicks.kind !== 'beats' && r.clicks.kind !== 'modulate') || r.silentAfterBars !== undefined;
          if (!thin) continue;
          thinned++;
          const p = r.prompt;
          if (!p || !/click|silen/i.test(p.en) || !/קליק|שקט|בלי/.test(p.he)) bad.push(`${id} L${lv}: ${p?.en}`);
        }
    expect(thinned).toBeGreaterThan(5);
    expect(bad).toEqual([]);
  });
});

describe('one time engine: inner-clock credit', () => {
  const take = (d: Drill, ok: (r: NoteResult) => boolean, verdict: TakeMetrics['verdict'] = 'clean'): TakeMetrics =>
    ({ verdict, bpm: d.startBpm, nps: 2, accuracy: 1, perNote: d.notes.map((n) => { const r = { exp: n, played: { pitch: n.pitch, on: 0, vel: 64 }, dev: 0, ok: true } as unknown as NoteResult; return { ...r, ok: ok(r) }; }) }) as unknown as TakeMetrics;
  const base = CATALOG.find((x) => clickThinnable(x.d) && x.d.notes.length >= 16 && x.d.beats >= 8)!.d;

  it('a clean take through the silence of a thinned click credits timing/gap; a full click or a miss in the silence does not', () => {
    for (const k of ['13', '24', 'one', 'gap'] as const) {
      const d = withClick(base, k);
      const silent = inSilence(d, d.startBpm);
      expect(d.notes.some((n) => silent(n.beat)), k).toBe(true);
      expect(innerClockHeld(d, take(d, () => true)), k).toBe(true);
      const ev = drillEvents(d, take(d, () => true), '2026-12-09T10:00:00Z', 's', 0)[0];
      expect(ev.tags?.some((t) => t.sub === 'timing/gap'), k).toBe(true);
      expect(Math.round(ev.tags!.reduce((a, t) => a + t.w, 0) * 10) / 10, k).toBe(1);
      // a note missed in the silence: no inner-clock credit
      expect(innerClockHeld(d, take(d, (r) => !silent(r.exp.beat))), k).toBe(false);
      expect(innerClockHeld(d, take(d, () => true, 'almost')), k).toBe(false);
    }
    expect(innerClockHeld(base, take(base, () => true))).toBe(false);
    expect(drillEvents(base, take(base, () => true), '2026-12-09T10:00:00Z', 's', 0)[0].tags?.some((t) => t.sub === 'timing/gap') ?? false).toBe(false);
  });

  it('the drums gap drills keep their own timing/gap tag (no double credit)', () => {
    const gapDrill = CATALOG.find((x) => x.d.spec.family === 'd-time' && x.d.click === 'gap' && x.d.gap)?.d;
    expect(gapDrill).toBeTruthy();
    const ev = drillEvents(gapDrill!, take(gapDrill!, () => true), '2026-12-09T10:00:00Z', 's', 0)[0];
    expect(ev.tags!.filter((t) => t.sub === 'timing/gap').length).toBe(1);
  });
});

// ───────────────────────── lessons, games, sung and voice items (owner 2026-12-09: the whole app, not only drills) ─────────────────────────

/** Every lesson item a click plays under: each topic generator's rhythm-read / sing-seq / sing-run items (two seeds a
 *  level), plus the basics' keep-the-beat items (clicks that stop). */
function lessonItems(): { site: string; q: Question }[] {
  const out: { site: string; q: Question }[] = [];
  for (const [id, t] of Object.entries(TOPIC_GEN))
    for (let lv = 1; lv <= t.levels.length; lv++)
      for (const seed of [1, 2]) {
        let q: Question | undefined;
        try {
          q = t.gen(seed, lv, `${id}:${lv}:${seed}`) as Question;
        } catch {
          continue;
        }
        if (q && (q.kind === 'rhythm-read' || q.kind === 'sing-seq' || q.kind === 'sing-run')) out.push({ site: `${id} L${lv} s${seed}`, q });
      }
  for (const [bars, silent] of [[2, undefined], [3, 1], [4, 0], [4, 2]] as [number, number | undefined][])
    for (const bpm of [50, 80]) out.push({ site: `basics-beat ${bars}/${silent} ♩${bpm}`, q: keepBeatQuestion('kb', bpm, bars, silent) });
  // the rhythm-reading course's own items, every level
  for (let lv = 1; lv <= 8; lv++) for (const seed of [1, 2]) out.push({ site: `rhythm-reading L${lv} s${seed}`, q: rhythmReadQuestion(`rr${lv}`, lv as RhythmLevel, 2, seed, 'notation') });
  return out;
}
const LESSON = lessonItems();
const READS = LESSON.filter((x): x is { site: string; q: RhythmReadQuestion } => x.q.kind === 'rhythm-read');

/** The notice rule over a click: missing counted beats after the count-in → a one-line notice that names the click. */
function noticeProblems(site: string, n: { en: string; he: string } | null, missing: boolean): string[] {
  const bad: string[] = [];
  if (missing && !n) bad.push(`${site}: the click leaves beats out and has no notice`);
  if (n) {
    for (const l of ['en', 'he'] as const) if (!n[l] || n[l].length > 60 || /\n|undefined|NaN/.test(n[l])) bad.push(`${site} notice ${l}: "${n[l]}"`);
    if (!/click/i.test(n.en) || !/קליק/.test(n.he)) bad.push(`${site} notice does not name the click: ${n.en} / ${n.he}`);
  }
  return bad;
}

describe('one time engine: lessons', () => {
  it('sweeps every timed lesson topic', () => {
    expect(READS.length).toBeGreaterThan(80);
    expect(new Set(READS.map((x) => x.site.split(' ')[0])).size).toBeGreaterThan(10);
    expect(LESSON.filter((x) => x.q.kind !== 'rhythm-read').length).toBeGreaterThan(8);
  });

  it('every rhythm-read item: the count-in is the engine rule (or explicitly none: tempo from memory), at its tempo and when slow', () => {
    const bad: string[] = [];
    for (const { site, q } of READS) {
      if (q.tempoGoal) {
        // tempo from memory: no reference is the exercise (clicks.ts tempoTimeline, countIn NO_COUNT_IN)
        if (tempoTimeline(q.tempoGoal).countIn !== NO_COUNT_IN) bad.push(`${site}: tempo-memory has a count-in`);
        continue;
      }
      const m = meterOf(q.rhythm);
      const per = countInPulses(m);
      for (const bpm of [q.bpm, 40, 59, 61, 100]) {
        const pulseS = (60 / bpm) * pulseBeats(m);
        const want = per * Math.max(1, Math.ceil(4 / per));
        const tl = q.byEar ? echoTimeline(q.rhythm, bpm) : readTimeline(q.rhythm, bpm, q.silentAfterBars);
        if (tl.countIn !== want) bad.push(`${site} ♩${bpm}: count-in ${tl.countIn} ≠ ${want}`);
        if (Math.abs(tl.responseAt - (q.byEar ? (tl as ReturnType<typeof echoTimeline>).countFrom + want : want) * pulseS) > 1e-6) bad.push(`${site} ♩${bpm}: the answer does not start after the count-in`);
        if (readCountIn(m) !== want) bad.push(`${site} ♩${bpm}: readCountIn`);
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it('every rhythm-read item whose click leaves beats out carries the engine notice (readClick → clickNotice)', () => {
    const bad: string[] = [];
    let thinned = 0;
    for (const { site, q } of READS) {
      const n = clickNotice(readClick(q));
      let missing = false;
      if (q.tempoGoal) missing = !!q.tempoGoal.withClicks;
      // metric modulation moves the click to a new pulse — it never falls silent (the prompt names the change): full
      else if (!q.byEar && q.clicks?.kind !== 'modulate') {
        const tl = readTimeline(q.rhythm, q.bpm, q.silentAfterBars);
        const full = readTimeline(q.rhythm, q.bpm);
        const per = countInPulses(meterOf(q.rhythm));
        const heard = q.clicks ? applyClicks(tl.clicks, q.clicks, per, tl.countIn) : tl.clicks;
        const at = new Set(heard.map((c) => c.t.toFixed(4)));
        missing = full.clicks.slice(full.countIn).some((c) => !at.has(c.t.toFixed(4)));
      }
      if (missing) thinned++;
      bad.push(...noticeProblems(site, n, missing));
      // a full click never shows a notice
      if (!missing && n && !q.tempoGoal) bad.push(`${site}: notice on a full click (${n.en})`);
    }
    expect(thinned).toBeGreaterThan(8);
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it('every sung lesson item (sing-seq / sing-run on a grid): the count-in is the engine rule', () => {
    const bad: string[] = [];
    let n = 0;
    for (const { site, q } of LESSON) {
      if (q.kind !== 'sing-seq' && q.kind !== 'sing-run') continue;
      const p = seqPulse(q);
      if (!p) continue;
      n++;
      if (p.countIn !== 4) bad.push(`${site}: ${p.countIn} ≠ 4`);
    }
    expect(n).toBeGreaterThan(5);
    expect(sungCountIn()).toBe(4);
    expect(bad).toEqual([]);
  });

  it('rhythm memory (call and response) and the beginner laps take the engine count-in', () => {
    for (const bpm of [50, 59, 61, 90]) {
      const b = 60 / bpm;
      const tl = rhythmTimeline({ bpm, beats: 4, onsets: [0, 1, 2, 3] } as unknown as Parameters<typeof rhythmTimeline>[0]);
      expect(Math.round(tl.responseAt / b), `memory ♩${bpm}`).toBe(2 * 4 + 4);
      for (const meter of [3, 4]) expect(lapClicks(bpm, 8, meter).countIn, `lap ♩${bpm} ${meter}`).toBe(meter * Math.ceil(4 / meter));
    }
  });

  it('a lesson item passed first try through a click that is not full writes the inner clock (timing/gap) on its timing event', () => {
    const q = READS.find((x) => x.q.clicks?.kind === 'gaps')!.q;
    const full = READS.find((x) => !x.q.clicks && !x.q.silentAfterBars && !x.q.tempoGoal && !x.q.byEar)!.q;
    const tagOf = (qq: RhythmReadQuestion) => {
      const s = { lesson: { questions: [qq] }, records: [{ outcome: 'correct', attempts: [{ answer: 'accurate', correct: true, timeMs: 1000, precision: 0.9 }], replays: 0 }], timed: false } as unknown as Parameters<typeof resultFromSession>[0];
      return (resultFromSession(s, 's1', new Date('2026-12-09T10:00:00Z')).items ?? []).find((x) => x.id.endsWith(':timing'))?.tags;
    };
    expect(tagOf(q)?.some((t) => t.sub === 'timing/gap')).toBe(true);
    expect(tagOf(full)?.some((t) => t.sub === 'timing/gap') ?? false).toBe(false);
  });
});

describe('one time engine: games, backings and voice', () => {
  it('every game and backing count-in is the engine rule (whole bars, at least 4 beats, the same at every tempo)', () => {
    const bad: string[] = [];
    const eq = (site: string, got: number, want: number) => got !== want && bad.push(`${site}: ${got} ≠ ${want}`);
    for (const bpm of [40, 59, 60, 61, 92, 140]) {
      const b = 60 / bpm;
      eq(`clickTimeline ♩${bpm}`, clickTimeline(bpm, 16).countIn, 4);
      eq(`darkside ♩${bpm}`, darkCountIn(), 4);
      eq(`guidetone ♩${bpm}`, gtCountIn(), 4);
      eq(`beginner ♩${bpm}`, bCountIn(3), 6);
      eq(`chartBacking ♩${bpm}`, chartBacking(parseChart('C | F | G | C'), 'swing', bpm, 1).startBeat, 4);
      eq(`chartBacking waltz ♩${bpm}`, chartBacking(parseChart('C | F | G | C', 3), 'waltz', bpm, 1, 3).startBeat, 6);
      eq(`chartBacking none ♩${bpm}`, chartBacking(parseChart('C | F'), 'swing', bpm, 1, 4, { countIn: NO_COUNT_IN }).startBeat, 0);
      eq(`styledBacking ♩${bpm}`, styledBacking(parseChart('C | F | G | C'), 'samba' as never, bpm, 1).startBeat, 4);
      eq(`backingTrack ♩${bpm}`, backingTrack('blues', 0, bpm, 1).startBeat, 4);
      eq(`clockPlan ♩${bpm}`, clockPlan(bpm, 2).silent[0], 4 + 4);
      eq(`bhInTime ♩${bpm}`, Math.round(bhBacking({ bpm, bars: [] } as unknown as Parameters<typeof bhBacking>[0]).startSec / b), 4);
      eq(`rejoinAt ♩${bpm}`, Math.round((rejoinAt(0, 1, b, 4).downbeat - rejoinAt(0, 1, b, 4).count) / b), 4);
    }
    for (const ppm of [60, 100, 120, 220]) eq(`euclid ${ppm}`, euclidCountIn(), 4);
    expect(bad).toEqual([]);
  });

  it('the take games whose click is 2 and 4 carry the notice; their clean takes credit the inner clock', () => {
    const n = clickNotice(JAZZ_CLICK)!;
    expect(noticeProblems('jazz click', n, true)).toEqual([]);
    // clickTimeline really leaves 1 and 3 out after the count-in
    const tl = clickTimeline(120, 8);
    expect(tl.clicks.filter((c) => !c.count).length).toBe(4);
    expect(activityInnerClock(JAZZ_CLICK, true)).toBe(true);
    expect(activityInnerClock(JAZZ_CLICK, false)).toBe(false);
    expect(activityInnerClock({}, true)).toBe(false);
    const ev = gameEvents('call5432', 300, { accuracy: 92, takes: 6, rounds: 6, innerClock: 3 }, '2026-12-09T10:00:00Z', 's')[0];
    expect(ev.tags?.some((t) => t.sub === 'timing/gap')).toBe(true);
    expect(Math.round(ev.tags!.reduce((a, t) => a + t.w, 0) * 100) / 100).toBe(1);
    const plain = gameEvents('call5432', 300, { accuracy: 92, takes: 6, rounds: 6 }, '2026-12-09T10:00:00Z', 's')[0];
    expect(plain.tags?.some((t) => t.sub === 'timing/gap') ?? false).toBe(false);
    // time-lock already rates the gap: no second share
    const tl2 = gameEvents('time-lock', 300, { accuracy: 92, rounds: 4, innerClock: 2 }, '2026-12-09T10:00:00Z', 's')[0];
    expect(tl2.tags!.filter((t) => t.sub === 'timing/gap').length).toBe(1);
  });

  it('every voice time item: the count-in is the engine rule, and a click that leaves beats out carries the notice', () => {
    const bad: string[] = [];
    let items = 0;
    let thinned = 0;
    for (const lv of [...LADDER, ...NEW_LEVELS])
      for (const it of lv.items) {
        if (it.kind !== 'time' || !it.time) continue;
        items++;
        const ts = it.time;
        const beat = 60 / ts.bpm;
        for (const bpm of [ts.bpm, 50]) {
          const t2 = { ...ts, bpm };
          const want = ts.meter * Math.max(1, Math.ceil(4 / ts.meter));
          if (timeCountIn(t2) !== want) bad.push(`${it.id} ♩${bpm}: ${timeCountIn(t2)} ≠ ${want}`);
          const ev = timeClicks({ ...it, time: t2 });
          const lead = timeLead(t2);
          // the counted clicks: a slow beat's half-beat ('sub', clickRun) is not a counted beat
          if (ev.filter((e) => e.perc !== 'sub' && e.start < lead - 1e-6).length !== want) bad.push(`${it.id} ♩${bpm}: count-in clicks`);
        }
        // missing beats after the count-in: every beat of the bars vs the clicks heard
        const lead = timeLead(ts);
        const heard = new Set(timeClicks(it).filter((e) => e.perc !== 'sub' && e.start >= lead - 1e-6).map((e) => Math.round((e.start - lead) / beat)));
        const groups = ts.meter % 2 === 1 || ts.meter > 4;
        const missing = groups ? !!ts.silent || (ts.clickOn?.length === 1 && ts.clickOn[0] === 0) : Array.from({ length: ts.bars * ts.meter }, (_, k) => k).some((k) => !heard.has(k));
        if (missing) thinned++;
        bad.push(...noticeProblems(it.id, clickNotice(timeClick(ts)), missing));
      }
    expect(items).toBeGreaterThan(20);
    expect(thinned).toBeGreaterThan(5);
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it('voice songs: the band counts in by the engine rule, then a bar of the first chord (band or unaccompanied)', () => {
    const bad: string[] = [];
    for (const s of VOICE_SONGS.slice(0, 12))
      for (const bpm of [50, s.bpm])
        for (const band of [true, false]) {
          const p = songPlan(s, DEFAULT_RANGE, bpm);
          const ci = p.meter * Math.max(1, Math.ceil(4 / p.meter));
          const b = songBacking(p, { band });
          if (Math.abs(b.lead - (ci + p.meter) * p.beat) > 1e-6) bad.push(`${s.id} ♩${bpm} band=${band}: lead ${b.lead}`);
          const counts = b.events.filter((e) => e.perc && e.perc !== 'sub' && e.start < ci * p.beat - 1e-6).length;
          if (counts !== ci) bad.push(`${s.id} ♩${bpm} band=${band}: ${counts} count-in clicks ≠ ${ci}`);
        }
    expect(bad.slice(0, 10)).toEqual([]);
  });
});

describe('one time engine: source guard', () => {
  const files = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [path.join(dir, e.name)] : []));
  const SRC = files('src').map((f) => f.replace(/\\/g, '/'));
  const ENGINE = 'src/engine/drills/timeline.ts';

  it('no count-in length outside the click engine: no countInBars, withCountIn or per-screen slow-count constant', () => {
    const bad: string[] = [];
    for (const f of SRC) {
      if (f === ENGINE) continue;
      const s = fs.readFileSync(f, 'utf8');
      s.split('\n').forEach((line, i) => {
        // (owner 2026-12-14: `countInBars` is the player's device setting — stored, shown in Settings, applied to the engine —
        // never a length a screen computes; only those uses of the name pass)
        const setting = /\bs\.countInBars\b|countInBars\?:|'countInBars'|\{ countInBars(:| \})|\(countInBars\) =>/.test(line);
        if (!setting && /\bcountInBars\b|\bwithCountIn\b|\bSLOW_COUNT_BPM\b/.test(line)) bad.push(`${f}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it('the drill-take modules read the count-in from the click plan (never a bar of `meter` of their own)', () => {
    const TAKE = SRC.filter((f) => /^src\/engine\/(drills|piece|encore)\/|^src\/engine\/licks\.ts$|^src\/ui\/(DrillTake|Pieces|Drills|LickTrainer|takeClock)\.tsx?$|^src\/ui\/encore\//.test(f) && f !== ENGINE);
    const bad: string[] = [];
    for (const f of TAKE) {
      const s = fs.readFileSync(f, 'utf8');
      s.split('\n').forEach((line, i) => {
        if (/\bcountIn\w*\s*[:=](?!=)[^,;]*\bmeter\b/.test(line) && !/clickPlan\(/.test(line)) bad.push(`${f}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(bad).toEqual([]);
  });

  /**
   * The whole app (owner 2026-12-09): no module outside timeline.ts computes a count-in length. A count-in written as a
   * number (`countIn: 4`, `COUNT_IN = 4`, `startBeat = … : 4`), as one bar of the meter (`countIn = meter`,
   * `lead = ts.meter * beat`), or as a fixed loop of count clicks (`k < 4 … count: true`, `[0, 1, 2, 3].map(…count`)
   * fails; the engine's helpers (countInBarsFor / countInBeats / countInAt / clickPlan and the per-module wrappers built
   * on them) pass, and so does a deliberate no-count-in marked NO_COUNT_IN with its reason.
   */
  it('no count-in length computed outside the engine, anywhere in src', () => {
    const ENGINE_CALL = /countInBarsFor|countInBeats|countInAt|clickPlan\(|readCountIn|sungCountIn|timeCountIn|timeLead|bCountIn|gtCountIn|darkCountIn|euclidCountIn|NO_COUNT_IN/;
    const RULES: [string, RegExp][] = [
      ['a number', /\b(countIn|COUNT_IN|countN|startBeat|countBeats|ciBeats)\w*\s*(:|=)(?!=)\s*([1-9]\d*(\.\d+)?\s*([,;})]|$)|[^,;{}]*\?\s*0\s*:\s*[1-9]\d*\s*[,;)])/],
      ['a bar of the meter', /\b(countIn|COUNT_IN|countN|startBeat|lead)\w*\s*(:|=)(?!=)\s*[^,;]*?(\b\w*\.?meter\b\s*\*\s*\w*beat|\?\s*0\s*:\s*\w*\.?meter\b)/i],
      ['a fixed count loop', /(k|i) < [2-8]; \1\+\+\)[^;]*count: true|\[0, 1, 2, 3\]\.map\([^)]*\)[^;]*count/],
      ['a constant', /\b\w*COUNT_IN\w*\s*=\s*\d/],
    ];
    const bad: string[] = [];
    for (const f of SRC) {
      if (f === ENGINE || f.startsWith('src/engine/measure/sim/')) continue; // the simulators model a learner, not a take
      fs.readFileSync(f, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (ENGINE_CALL.test(line) || /^\s*(\/\/|\*|\/\*)/.test(line)) return;
          for (const [what, re] of RULES) if (re.test(line)) bad.push(`${f}:${i + 1} (${what}): ${line.trim().slice(0, 140)}`);
        });
    }
    expect(bad).toEqual([]);
  });

  it('every `countIn: false` (a deliberate no-count-in) is written NO_COUNT_IN, with its reason', () => {
    const bad: string[] = [];
    for (const f of SRC) {
      const lines = fs.readFileSync(f, 'utf8').split('\n');
      lines.forEach((line, i) => {
        if (/\bcountIn\??\s*:\s*false\b/.test(line) && !/\/\/|\/\*|\*/.test(line)) bad.push(`${f}:${i + 1}: ${line.trim()}`);
        if (/countIn:\s*NO_COUNT_IN/.test(line) && !/\/\/|\/\*/.test(line + (lines[i - 1] ?? '') + (lines[i - 2] ?? ''))) bad.push(`${f}:${i + 1}: NO_COUNT_IN without a reason`);
      });
    }
    expect(bad).toEqual([]);
  });
});
