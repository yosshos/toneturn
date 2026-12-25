// W6 (docs/AUDIT-UNIFY-FINAL.md): the before / after sweep of a change to the instrument profile. Generated drills, verdicts,
// tempo steps, phrases, key sessions, games, ladders and paths of every instrument, one digest per part × instrument × family.
// A tool, not a pinned golden (content changes every week): it writes digests, and compares only when told to.
//   INST_SWEEP_OUT=<file>  npx vitest run tests/instrumentSweep.test.ts --maxWorkers=1   (on the tree before)
//   INST_SWEEP_BASE=<file> npx vitest run tests/instrumentSweep.test.ts --maxWorkers=1   (on the tree after: must be equal)
import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import '../src/engine/topics';
import type { Drill, FamilyId, ItemState, PlayedNote, TakeMetrics } from '../src/engine/drills/types';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';
import { cachedDrill, families, hiddenBassLevels, levelDrills, levelKeys, shownFamilies, withBassTuning } from '../src/engine/drills/plan';
import { analyzeTake, notesPerBeat } from '../src/engine/drills/analyze';
import { analyzeGuitarTake, captureOptsFor, onsetOptsFor } from '../src/engine/drills/guitarAnalyze';
import { analyzeDrumTake } from '../src/engine/drills/drumAnalyze';
import { drillEvents, isDrumDrill, isGuitarDrill } from '../src/engine/drills/events';
import { micTouchGoal } from '../src/engine/drills/micTouch';
import { notMeasuredLine } from '../src/engine/drills/notMeasured';
import { taskBriefOf, variantParts } from '../src/engine/drills/taskBrief';
import { drillInst, materialFactor, tierOfNps } from '../src/engine/drills/tierBounds';
import { benchNps, keySessionLadder, probeNps, rungTargetNps, speedNps } from '../src/engine/drills/stages';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { newItem } from '../src/engine/drills/ladder';
import { stepCtx, tempoStep } from '../src/engine/tempo/step';
import { cadPrereqOf, harrisPrereqOf, hsPrereqOf, keyScaleOf, ladderRungs, laterRungs, openKeyRungs } from '../src/engine/drills/keyIndex';
import { topRungs } from '../src/engine/drills/topLadder';
import { instAreaOf } from '../src/engine/drills/ladderAreas';
import { chordToneTarget, fretTarget } from '../src/engine/rush';
import { TUNINGS } from '../src/engine/fretboard';
import { LICKS, lickDrill, lickPitches, lickSound, windowOf, type LickInstrument } from '../src/engine/licks';
import { instKeyCost, keyCost, keyOrder, keysNeeded, forInstrument, phraseDrill, phrasePitches } from '../src/engine/encore/phrase';
import { badge, difficultyOf, phraseInput, xpPreview } from '../src/engine/encore/difficulty';
import { phraseMusicXml } from '../src/engine/encore/musicxml';
import { assignmentOf, encodePhraseRef, lickFromAssignment, decodePhraseRef } from '../src/engine/encore/assign';
import { lickToPhrase } from '../src/engine/encore/library';
import { phraseEvent } from '../src/engine/encore/connect';
import { callSound } from '../src/engine/drills/phraseDrills';
import { headIn } from '../src/engine/heads';
import { HEADS } from '../src/content/heads';
import { hearDrill, hearEvents, playbackItem } from '../src/engine/instGames';
import { makeRiff, riffEvents } from '../src/engine/riffEcho';
import { chordRound, harmonicOk, makeRounds, openOf, roundFor, stringNamesOf } from '../src/engine/tuneUp';
import { maxFretOf, neckShapesFor } from '../src/engine/rotationNeck';
import { ladderInstOf, stepSpec, TUNE_LADDERS } from '../src/engine/tuneLadder';
import { readingFeatures, readingNpb, npsRef } from '../src/engine/measure/readingTier';
import { keyTakesOf } from '../src/engine/gameKeys';
import { SONGBOOK } from '../src/content/songbook';
import { songCustom, songDrill } from '../src/engine/drills/songDrills';
import { customFromDrill, customIncluded, customProblems, handsModeOf, PRESETS, presetDrill } from '../src/engine/drills/custom';
import { improvCaptureOpts } from '../src/engine/drills/bassNiche';
import { sightDrill } from '../src/engine/channelPlan';
import { COURSE_IDS } from '../src/engine/courses';
import { DYN_NAMES } from '../src/engine/courseSocial';
import { GAME_TIERS } from '../src/engine/gameTiers';
import { measurePlan } from '../src/engine/mySong';
import { doseKinds, gameBlockMinutes, presetsOf } from '../src/engine/dailyAllocation';
import { gradeHint, topOf } from '../src/engine/progressModel';
import { dailyQuests } from '../src/engine/quests';
import { legacyFocus, legacyJazzInstrument, unchosen } from '../src/engine/styleFocus';
import { setupNeeded } from '../src/engine/courseStart';
import { coursesFromProfile, playsKeys } from '../src/engine/courses';
import { keyInstOf } from '../src/engine/newGamesKit';
import { wayLabel } from '../src/engine/repertoire';
import { libraryFor, pieceActions, pieceDrillCourse } from '../src/engine/repLibrary';
import { sungRule } from '../src/engine/sungRule';
import { proposeTilt } from '../src/engine/aiTilt';
import { improvMode } from '../src/engine/workout2';
import { intakeSettings } from '../src/engine/intake';
import { lookSeconds } from '../src/engine/reading/preview';
import { ownerEdges } from '../src/engine/offer/ownerEdges';
import { itemInputOf } from '../src/speech/inputSource';
import { reportLabel } from '../src/content/openers';
import { depthCounts } from '../src/partner/counts';
import { bassTuningOf, courseInstrumentOf, migrateBassTuning, neckTuningOf } from '../src/storage/progress';
import { ladderFamiliesFor, ladderHiddenFor, techDifficulty } from '../src/engine/ladderFacts';

const OUT = process.env.INST_SWEEP_OUT;
const BASE = process.env.INST_SWEEP_BASE;
const NOW = Date.parse('2026-12-24T10:00:00.000Z');
const INST = ['piano', 'guitar', 'bass', 'drums'] as const;
const LADDER = ['piano', 'guitar', 'bass'] as const;
const LICK: LickInstrument[] = ['piano', 'guitar', 'bass', 'voice'];

/** What threw inside the sweep (a sweep that only compares errors proves nothing): printed when it writes. */
const thrown = new Map<string, number>();
const safe = <T,>(f: () => T): T | string => {
  try {
    return f();
  } catch (e) {
    const m = `throws: ${(e as Error).message.slice(0, 80)}`;
    thrown.set(m, (thrown.get(m) ?? 0) + 1);
    return m;
  }
};
const rows: Record<string, string> = {};
const detail = process.env.INST_SWEEP_DETAIL;
const put = (id: string, x: unknown): void => {
  const s = JSON.stringify(x, (_k, v) => (v instanceof Map ? [...v] : v instanceof Set ? [...v] : typeof v === 'number' && !Number.isFinite(v) ? String(v) : typeof v === 'function' ? 'fn' : v)) ?? 'undefined';
  if (detail && id.startsWith(detail)) console.log(id, s.slice(0, 4000));
  rows[id] = createHash('sha1').update(s).digest('hex').slice(0, 16);
};

/** A take of a drill: `sloppy` 0 = as written; else late notes, a wrong one, a missing one. Deterministic. */
function played(d: Drill, bpm: number, sloppy: number): PlayedNote[] {
  const beat = 60000 / bpm;
  return d.notes.flatMap((n, i): PlayedNote[] => {
    if (sloppy && i % 11 === 7) return [];
    const on = n.beat * beat + (sloppy ? ((i * 37) % 17) * sloppy : 0);
    return [{ pitch: n.pitch + (sloppy && i % 13 === 5 ? 1 : 0), on, off: on + Math.max(40, n.dur * beat * 0.9), vel: 64 + (n.accent ? 24 : 0) + ((i * 7) % 5) }];
  });
}
/** As ui/DrillTake.tsx picks the grader. */
function grade(d: Drill, bpm: number, sloppy: number, mic: boolean): TakeMetrics {
  const ns = played(d, bpm, sloppy);
  if (isDrumDrill(d)) return analyzeDrumTake(d, bpm, ns.map((n) => ({ voice: mic ? null : ((d.notes.find((x) => x.pitch === n.pitch) as { voice?: string } | undefined)?.voice ?? null), pitch: n.pitch, on: n.on, vel: n.vel })) as never, { mic });
  const frames = mic ? ns.flatMap((n) => Array.from({ length: 6 }, (_, k) => ({ t: n.on + k * 20, hz: 440 * 2 ** ((n.pitch - 69) / 12), conf: 0.95, rms: 0.2 * 0.9 ** k }))) : [];
  if (isGuitarDrill(d)) return analyzeGuitarTake(d, bpm, ns, undefined, frames);
  return analyzeTake(d, bpm, ns, undefined, { mic, voice: !!d.sung });
}

const run = !!(OUT || BASE);
describe.skipIf(!run)('instrument sweep: the same drills, verdicts, tempo steps and plans', () => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });

  it('drills, takes, tempo steps', () => {
    for (const inst of INST) {
      for (const f of families(inst)) {
        const drills: unknown[] = [];
        const takes: unknown[] = [];
        for (const l of f.levels) {
          const ds = safe(() => {
            const keys = levelKeys(l, 'fifths-up');
            const pick = [...new Set([keys[0], keys[Math.floor(keys.length / 2)]])];
            return l.specs.flatMap((s) => pick.map((key) => cachedDrill({ ...s, key } as never)));
          });
          if (typeof ds === 'string') {
            drills.push([l.id, ds]);
            continue;
          }
          drills.push([l.id, ds]);
          for (const d of [ds[0], ds[ds.length >> 1]]) {
            if (!d) continue;
            const bpm = d.startBpm || 60;
            for (const [sl, mic] of [[0, false], [1, false], [3, false], [0, true], [2, true]] as const) {
              const m = safe(() => grade(d, bpm, sl, mic));
              if (typeof m === 'string') {
                takes.push([d.itemId, m]);
                continue;
              }
              const st = safe(() => newItem(d));
              takes.push([
                d.itemId, m,
                safe(() => applyDrillTake({}, st as ItemState, m, bpm, '2026-12-24T10:00:00.000Z', DEFAULT_DRILL_SETTINGS)),
                safe(() => tempoStep(m, stepCtx({ cleanBpm: bpm } as never, { npb: notesPerBeat(d), now: NOW, targetBpm: bpm * 1.6 }) as never)),
                safe(() => drillEvents(d, m, '2026-12-24T10:00:00.000Z', 's', 0)),
              ]);
            }
            takes.push([d.itemId, drillInst(d), materialFactor(d), safe(() => captureOptsFor(d)), safe(() => captureOptsFor(d, 'bass5')), onsetOptsFor(d), micTouchGoal(d), notMeasuredLine(d, 'mic'), notMeasuredLine(d, 'midi'), safe(() => taskBriefOf(d)), safe(() => variantParts(d.spec, l.specs as never)), safe(() => customFromDrill(d, 'x', 'now'))]);
            for (const ri of ['piano', 'guitar', 'bass', 'drums', 'voice'] as const) takes.push([safe(() => readingFeatures(d, ri)), safe(() => readingNpb(d, ri))]);
          }
        }
        put(`drills|${inst}|${f.id}`, drills);
        put(`takes|${inst}|${f.id}`, takes);
      }
    }
  }, 1_200_000);

  it('families, speeds, key sessions, ladders', () => {
    for (const inst of INST) {
      put(`families|${inst}`, families(inst).map((f) => [f.id, f.levels.length]));
      for (const bassTuning of [undefined, 'bass5', 'bass6', 'bass-fretless', 'upright'])
        for (const drumMic of [undefined, 'pad', 'acoustic'] as const) for (const pianoMicOnly of [false, true])
          put(`shown|${inst}|${bassTuning}|${drumMic}|${pianoMicOnly}`, shownFamilies({ instrument: inst, bassTuning, drumMic, pianoMicOnly }).map((f) => [f.id, f.levels.map((l) => l.id)]));
    }
    put('hiddenBass', [undefined, 'bass', 'bass5', 'bass6', 'bass-drop-d', 'bass-fretless', 'upright', 'standard'].map((t) => hiddenBassLevels(t)));
    for (const inst of LADDER) {
      put(`speed|${inst}`, Array.from({ length: 9 }, (_, t) => [benchNps(t, inst), speedNps(t, inst), probeNps(t, inst), rungTargetNps(t, inst, 0.8)]));
      put(`tierOfNps|${inst}`, Array.from({ length: 80 }, (_, i) => tierOfNps(i / 10, inst)));
      put(`top|${inst}`, topRungs(inst));
      put(`area|${inst}`, ['line-jazz', 'arp-nomax', 'harmony', 'scales', 'walking'].map((a) => instAreaOf(inst, a as never)));
      const fams = shownFamilies({ instrument: inst });
      for (const g of ['major', 'minor'] as const) {
        const rs = [...ladderRungs(g, inst), ...laterRungs(g, inst)];
        put(`rungs|${inst}|${g}`, rs);
        put(`prereq|${inst}|${g}`, rs.map((r) => {
          const l = fams.find((f) => f.id === r.fam)?.levels.find((x) => x.id === r.id);
          return [r.id, cadPrereqOf(inst, r, g), l?.specs.map((sp) => [harrisPrereqOf(inst, r, sp), hsPrereqOf(inst, r, sp)])];
        }));
        put(`keyScale|${inst}|${g}`, Array.from({ length: 9 }, (_, t) => keyScaleOf(inst, g === 'minor', t)));
        for (const t of [0, 1, 2, 4, 6, 8]) for (const root of [0, 6]) {
          put(`open|${inst}|${g}|${t}|${root}`, safe(() => openKeyRungs(fams, root, g, t, { instrument: inst, licks: LICKS.slice(0, 30), jazz: t > 3 })));
          put(`session|${inst}|${g}|${t}|${root}`, safe(() => keySessionLadder(fams, root, g, t, {}, { instrument: inst, now: NOW })));
        }
      }
    }
  }, 1_200_000);

  it('licks, phrases, games, heads, songs', () => {
    for (const inst of LICK) {
      put(`window|${inst}`, [windowOf(inst), windowOf(inst, { low: 48, high: 70 })]);
      LICKS.forEach((l, i) => {
        if (i % 3 && !l.lh) return;
        const p = lickToPhrase(l, `enc-${i}`, 'piano', 'now');
        const two = { ...p, lh: l.notes.slice(0, 3).map((n) => [n[0] - 12, n[1], n[2]] as const) } as never as typeof p;
        put(`lick|${inst}|${l.id}`, [0, 5].map((k) => {
          const d = lickDrill(l, k, inst, { band: k === 5 });
          return [d, lickPitches(l, k, inst), lickSound(d, 90), badge(l, inst)];
        }));
        put(`phrase|${inst}|${l.id}`, [p, two].map((x) => [
          [2, 9].flatMap((k) => (['R', 'L', 'RL'] as const).map((h) => safe(() => phraseDrill(x, k, h, { inst })))),
          safe(() => phrasePitches(x, 4, inst)), safe(() => keyCost(x, 4, inst)), safe(() => keyOrder(x, undefined, inst)), safe(() => keysNeeded(x, inst)), forInstrument(x, inst), safe(() => instKeyCost(x, 4, inst, phrasePitches(x, 4, inst).rh)),
          safe(() => phraseInput(x, 4, undefined, inst)), safe(() => difficultyOf(phraseInput(x, 4, undefined, inst), 100, inst)), safe(() => xpPreview(x, inst)),
          safe(() => phraseMusicXml(x, { inst, key: 3 })),
          safe(() => {
            const a = assignmentOf(x, { startBpm: 60, goalBpm: 90, keys: 'all', order: 'easiest', hands: 'R-then-RL' } as never, { inst });
            const ref = encodePhraseRef(a);
            return [ref, decodePhraseRef(ref), lickFromAssignment(a, 'abc', 'T', 'now')];
          }),
          safe(() => phraseEvent(x, 3, 400, { verdict: 'clean', accuracy: 1 }, 'now', 's', 0, inst)),
        ]));
      });
      put(`keyTakes|${inst}`, keyTakesOf({ keyInst: inst, inst, keyTakes: [{ key: 0, acc: 1, bpm: 80, clean: true }] }));
    }
    for (const inst of ['piano', 'guitar'] as const) put(`heads|${inst}`, HEADS.flatMap((h) => [0, 4, 9].map((k) => safe(() => headIn(h, k, inst)))));
    for (const c of ['keys', 'guitar', 'bass'] as const)
      for (let lv = 1; lv <= 9; lv++) {
        const its = [1, 77, 4021].map((s) => playbackItem(s, lv, c));
        put(`playback|${c}|${lv}`, its.map((it) => [it, hearEvents(it, 90), safe(() => hearDrill(it, 90, c === 'keys' ? 'piano' : c))]));
        put(`riff|${c}|${lv}`, [1, 9].map((s) => { const r = makeRiff(s, Math.min(4, lv), c); return [r, riffEvents(r, 90, c)]; }));
      }
    for (const inst of ['guitar', 'bass'] as const) put(`tuneup|${inst}`, [Array.from({ length: 8 }, (_, s) => harmonicOk(s, inst)), openOf(inst), stringNamesOf(inst), [1, 2, 3].map((s) => [makeRounds(s, 8, inst), makeRounds(s, 8, inst, { lo: 5, hi: 9 }, true)]), [1, 2, 3, 4].flatMap((s) => [safe(() => roundFor(s, 9, 'fret', inst)), safe(() => roundFor(s, 9, 'harmonic', inst)), chordRound(s, 9, true, false, inst)])]);
    for (const t of TUNINGS) put(`neck|${t.id}`, [maxFretOf(t), neckShapesFor(t), ...Array.from({ length: 9 }, (_, lv) => [safe(() => fretTarget(7, lv + 1, t)), safe(() => chordToneTarget(5, lv + 1, t))])]);
    for (const inst of LADDER) {
      put(`tunes|${inst}`, TUNE_LADDERS[inst].map((s) => [ladderInstOf(s.family as FamilyId), stepSpec(s, inst, 2, 5)]));
      put(`songs|${inst}`, SONGBOOK.flatMap((s) => (['melody', 'chords', 'both'] as const).map((p) => [safe(() => songCustom(s, p, inst)), safe(() => songDrill(s, p, inst))])));
      put(`presets|${inst}`, PRESETS.map((p) => { const c = presetDrill(p, 'id', 'now', inst); return [c, customProblems(c), handsModeOf(c), customIncluded(c, 'today', inst), customIncluded(c, 'today')]; }));
    }
    put('callSound', families('bass').filter((f) => f.id === 'b-phrase').concat(families('piano').filter((f) => f.id === 'k-phrase')).flatMap((f) => f.levels.map((l) => safe(() => callSound(levelDrills(l, 'fifths-up')[0], 90)))));
    put('retuned', ['bass5', 'upright', 'standard', undefined, 'bass'].map((t) => safe(() => withBassTuning(families('bass')[0].levels.flatMap((l) => levelDrills(l, 'fifths-up').slice(0, 2)), t))));
    put('improvCapture', ['bass', 'guitar', undefined, 'keys'].flatMap((activeCourse) => ['bass', 'piano'].flatMap((instrument) => ['bass', 'bass5', 'bass6', 'upright', undefined].map((bassTuning) => improvCaptureOpts({ activeCourse, instrument, bassTuning })))));
    for (const inst of ['piano', 'guitar', 'bass', 'drums', 'voice'] as const) put(`npsRef|${inst}`, Array.from({ length: 9 }, (_, t) => npsRef(t, inst)));
    for (const inst of INST) put(`sight|${inst}`, [null, 0, 4, 8].map((tier) => safe(() => sightDrill({ instrument: inst, items: {}, order: 'fifths-up', tier, key: 2, day: '2026-12-24' }))));
  }, 1_200_000);

  it('path levels and hidden levels (the paths themselves: tests/registryGolden.test.ts)', () => {
    for (const c of COURSE_IDS) {
      put(`ladderFams|${c}`, [undefined, 'bass5', 'upright', 'bass-fretless'].map((t) => [ladderFamiliesFor(c, DEFAULT_DRILL_SETTINGS, t), safe(() => ladderHiddenFor(c, t, 'pad', true)), safe(() => ladderHiddenFor(c, t))]));
    }
    for (const inst of INST) put(`techDiff|${inst}`, families(inst).flatMap((f) => f.levels.map((l) => [l.id, techDifficulty(l.id)])));
  }, 1_200_000);

  it('course by course', () => {
    const PLAYS = [[], ['keys'], ['piano'], ['guitar'], ['bass'], ['guitar', 'bass'], ['bass', 'keys'], ['voice'], ['drums'], ['voice', 'guitar', 'drums']];
    const sec = { start: 0, end: 30 };
    const beats = { bpm: 100, times: Array.from({ length: 60 }, (_, i) => i * 0.6), conf: 0.9, confidence: 0.9, offset: 0 };
    const line = { notes: Array.from({ length: 40 }, (_, i) => ({ midi: 40 + (i % 5), start: i * 0.6, dur: 0.5, end: i * 0.6 + 0.5 })), confidence: 0.9 };
    const chords = { segs: Array.from({ length: 12 }, (_, i) => ({ start: i * 3, end: i * 3 + 3, sym: 'C', conf: 0.9 })), coverage: 0.9 };
    const songs = [[beats, line, 0.9, line, chords], [beats, null, 0, null, chords], [beats, null, 0, line, null], [beats, line, 0.9, null, null], [null, line, 0.9, line, chords], [null, null, 0, null, null], [beats, null, 0, null, null]].map(([b, m, mc, bs, ch]) => ({ v: 3, duration: 36, analysedSec: 36, beats: b, melody: m, melodyConf: mc, bass: bs, sections: [sec], chords: ch, key: null }));
    for (const c of COURSE_IDS) {
      put(`course|games|${c}`, Object.values(GAME_TIERS).map((g) => [g.game, g.source(c), DYN_NAMES.length]));
      put(`course|song|${c}`, songs.map((a) => safe(() => measurePlan(a as never, c))));
      put(`course|day|${c}`, [undefined, 'jazz', 'pop', 'classical'].map((r) => presetsOf(c, r)).concat([doseKinds(c), [20, 30, 45].flatMap((T) => [4, 5, 6, 9].map((s) => gameBlockMinutes(c, T, s)))] as never[]));
      put(`course|top|${c}`, [topOf(c), ...[null, 0, 1, 4, 7, 7.5, 8, 9].flatMap((l) => [gradeHint(c, l), gradeHint(c, l, { syllabus: true, reliable: true })])]);
      put(`course|quests|${c}`, ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'].map((day) => safe(() => dailyQuests({ course: c, day, events: [{ id: 'g:1', at: `${day}T10:00:00.000Z`, skill: 'instrument', score: 1, correct: true, difficulty: 700, tags: [{ skill: 'timing', w: 1 }] }], sessions: ['tech1'], minutesToday: 12, stepsToday: 1, tierRuns: [] } as never))));
      const olds = [{}, { emphasis: 'classical' }, { emphasis: 'both' }, { emphasis: 'jazz' }, { bassTrack: 'prog' }, { bassTrack: 'jazz' }, { guitarAddOns: ['jazz'] }, { guitarAddOns: ['flamenco', 'prog', 'x'] }, { guitarAddOns: [] }];
      put(`course|styles|${c}`, olds.map((drills) => [legacyFocus({ drills } as never, c), legacyJazzInstrument({ drills } as never, c), unchosen({ drills } as never, c)]));
      put(`course|setup|${c}`, [{}, { midiInput: true }, { drumKit: { done: true } }, { voiceRange: {} }, { headphones: false }, { courseStart: { [c]: { setupAt: 'x' } } }].map((s) => setupNeeded(c, s as never)));
      put(`course|misc|${c}`, [PLAYS.map((p) => keyInstOf(c, p)), sungRule(c, 900), improvMode(c), improvMode(c, false), (['bit', 'well', 'new'] as const).map((r) => reportLabel(c, r)), pieceDrillCourse(c, 'guitar'), pieceDrillCourse('x', c), courseInstrumentOf({ activeCourse: c, instrument: 'voice' } as never), neckTuningOf({ activeCourse: c, tuning: 'drop-d' } as never), neckTuningOf({ activeCourse: c, tuning: 'bass6' } as never), safe(() => proposeTilt({ course: c, today: '2026-12-24', snaps: {} } as never))]);
      put(`course|ways|${c}`, safe(() => libraryFor(c).slice(0, 400).map((e) => [(e.item?.ways ?? []).map((w) => wayLabel(w, c)), pieceActions(e, c, true, { melody: true }), pieceActions(e, c, false)])));
    }
    put('course|profile', ['sing', 'guitar', 'jazz', 'exam', 'all', undefined].flatMap((g) => PLAYS.map((p) => [coursesFromProfile(g, p), playsKeys(p)])));
    put('course|intake', PLAYS.map((plays) => safe(() => intakeSettings({ plays } as never))));
    put('course|tunings', ['bass', 'bass5', 'bass-dropd', 'upright', 'standard', 'open-g', undefined, 'violin'].map((tuning) => [bassTuningOf({ tuning } as never), migrateBassTuning({ tuning } as never)]));
    put('course|look', ['piano', 'guitar', 'bass', 'drums', 'voice', undefined, null].map((instrument) => ([0, 4, 8] as const).map((level) => lookSeconds({ bars: 8, together: true, maxChord: 3, onsetsPerBar: 7, figures: true, keyAcc: 4, accPerBar: 1, clefOr8va: true } as never, { level, stage: 'c', instrument }))));
    put('course|edges', ownerEdges());
    put('course|inputs', INST.map((i) => families(i).map((f) => itemInputOf(levelDrills(f.levels[0], 'fifths-up')[0]))).concat([[itemInputOf({ sung: true, spec: { family: 'licks' } } as never)]]));
    put('course|depth', depthCounts());
  }, 600_000);

  it('writes / compares', () => {
    if (OUT) writeFileSync(OUT, JSON.stringify(rows, null, 1));
    if (thrown.size) console.log('threw', [...thrown.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25));
    if (BASE) {
      const base = JSON.parse(readFileSync(BASE, 'utf8')) as Record<string, string>;
      expect(Object.keys(rows).sort()).toEqual(Object.keys(base).sort());
      expect(Object.keys(base).filter((k) => base[k] !== rows[k])).toEqual([]);
    }
    expect(Object.keys(rows).length).toBeGreaterThan(400);
  });
});
