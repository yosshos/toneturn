// Engine unification guard (docs/AUDIT-UNIFY-FINAL.md, 2026-12-22). ONE check per concern over ALL of src/ — not a
// named file list, so a new module that opens its own path fails here the day it lands.
//
// Each concern has:
//   canonical — the ONE path (files where the pattern is the implementation, not a copy);
//   exempt    — permanent, reasoned non-violations (a tool, a display clamp). Adding one needs a reason and the
//               owner-facing audit line; never to make a red run green;
//   debt      — today's known violations, file → hit count; `item` names the work-list item that empties it.
// RATCHET: a file not on the lists, or a count above its debt, fails ("a second path"). A count BELOW its debt also
// fails until the entry is lowered or deleted, so the list can only shrink. DONE = every debt list is empty.
//
// Dump today's hits: UNIFY_DUMP=1 npx vitest run tests/unifyGuard.test.ts
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..', 'src');
function walk(dir: string): string[] {
  const out: string[] = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx)$/.test(f) && !/\.d\.ts$/.test(f)) out.push(p);
  }
  return out;
}
/** Code only: whole-line comments are dropped so a comment naming the old rule is no hit. */
const code = (t: string) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
const FILES = walk(SRC).map((p) => ({ file: relative(SRC, p).replace(/\\/g, '/'), text: code(readFileSync(p, 'utf8')) }));
const count = (re: RegExp, t: string) => (t.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')) || []).length;

type Hits = Record<string, number>;
interface Concern {
  id: string;
  /** the work-list item in docs/AUDIT-UNIFY-FINAL.md §4 that empties this debt */
  item: string;
  /** what "one path" means for this concern */
  rule: string;
  canonical: (f: string) => boolean;
  detect: (f: string, t: string) => number;
  exempt: Record<string, string>;
  debt: Hits;
}

/** A screen that captures a take (pitch or MIDI input) but mounts none of the shared take frames. */
const CAPTURE = /BrowserPitchCapture|instCapture|useMidiInput|onMidiNote|startCapture/;
const SHARED_FRAME = /<DrillTake|<TakeShell|<GameFrame|<WaitMode/;
/** A run screen with its own end state and none of the shared end frames. */
const OWN_END = /(?:phase|stage|step|mode|view|screen)\s*===\s*'(?:done|over|result|end|summary|finished)'|function\s+(?:LevelTestResultView|LevelTestSummary)\b/;
const SHARED_END = /SessionFrame|GameDebrief|LessonDebrief|summaryFrame|gameFrame/;

const CONCERNS: Concern[] = [
  {
    id: 'tempo',
    item: 'W2',
    rule: 'every tempo start / step / drop / grid comes from src/engine/tempo/ (step.ts tempoStep, start.ts, warm.ts, MAELZEL)',
    canonical: (f) => f.startsWith('engine/tempo/'),
    detect: (_f, t) => count(/\b\w*(?:bpm|Bpm|BPM|nps|Nps|pct|Pct)\b\s*(?:\*\s*(?:0\.\d+|1\.\d+)|[+-]\s*(?:[1-9]\d?)(?![\d.]))/, t) + count(/\bSPIRAL_MARKS\b\s*=/, t),
    exempt: {
      'ui/Metronome.tsx': 'user tool: the learner sets the click, no learning step (12-06 audit)',
      'engine/measure/sim/fingeringG3.ts': 'simulation harness',
      'engine/measure/sim/pieceSim.ts': 'simulation harness',
    },
    debt: {
      'engine/clicks.ts': 1, 'engine/drills/coach.ts': 2, 'engine/drills/custom.ts': 1, 'engine/drills/itemStatus.ts': 1,
      'engine/drills/keyCoach.ts': 10, 'engine/drills/ladder.ts': 12, 'engine/drills/load.ts': 1, 'engine/drills/measure.ts': 1,
      'engine/drills/spiral.ts': 1, 'engine/drills/stages.ts': 2, 'engine/encore/community.ts': 1, 'engine/encore/connect.ts': 1,
      'engine/fingering/fingerFlags.ts': 2, 'engine/fingering/fingerLadder.ts': 3, 'engine/fingering/marks.ts': 2,
      'engine/fingering/trainRun.ts': 1, 'engine/memory.ts': 1, 'engine/piece/bps.ts': 1, 'engine/piece/passageFigures.ts': 1,
      'engine/piece/rubato.ts': 1, 'engine/practice/unconfirmedOf.ts': 1, 'engine/progressView.ts': 1, 'engine/roundRun.ts': 1,
      'engine/runCatcher.ts': 1, 'engine/runs.ts': 1, 'engine/transcribe.ts': 1, 'engine/voiceAudit7.ts': 1,
      'engine/voiceFamilies.ts': 1, 'storage/drillMerge.ts': 1, 'storage/progress.ts': 1, 'ui/encore/Encore.tsx': 1,
    },
  },
  {
    id: 'verdict',
    item: 'W3',
    rule: 'errors are counted and clean / almost / not decided in engine/verdict/ (count.ts, bar.ts: docs/SPEC-TAKE-VERDICT.md); drills/analyze.ts analyzeTake measures the take, tempo/step.ts takeQuality sizes the step; no own verdictOf, no inline score cut-off',
    canonical: (f) => f.startsWith('engine/verdict/') || f === 'engine/drills/analyze.ts' || f === 'engine/tempo/step.ts',
    detect: (_f, t) => count(/(?:function|const)\s+\w*[vV]erdict(?:Of)?\s*[=(]|\b(?:score|acc|accuracy|quality|q)\s*>=\s*0\.[5-9]\d?\b|\bRC_CLEAN\b|\bREAD_CLEAN_ACC\b|\beasyTake\s*\(/, t),
    exempt: {
      'engine/takes/read.ts': 'read model: maps a stored verdict, decides none',
      'engine/measure/sim/repReadSim.ts': 'simulation harness',
    },
    debt: {
      'engine/answerFormat.ts': 1, 'engine/challenge.ts': 3, 'engine/drills/axisGrade.ts': 1,
      'engine/drills/coach.ts': 3, 'engine/drills/keyCoach.ts': 3, 'engine/drills/offerLevel.ts': 1,
      'engine/drumAcoustic.ts': 1, 'engine/gameTiers.ts': 2, 'engine/improvEvidence.ts': 1, 'engine/mySong.ts': 1,
      'engine/offer/subScan.ts': 1, 'engine/path.ts': 2, 'engine/perform.ts': 1, 'engine/piece/coach.ts': 1,
      'engine/piece/feedback.ts': 1, 'engine/piece/stages.ts': 3, 'engine/piece/touchLayer.ts': 1, 'engine/rotationSheet.ts': 1,
      'engine/runCatcher.ts': 3, 'engine/sessionFrame/summary.ts': 1, 'engine/singLine.ts': 2, 'engine/strumChanges.ts': 1,
      'engine/tabRhythm.ts': 1, 'engine/transcribe.ts': 1, 'engine/voiceTime.ts': 1, 'storage/progress.ts': 1, 'ui/App.tsx': 1,
      'ui/BeginnerShell.tsx': 1, 'ui/Drills.tsx': 1, 'ui/DrillTake.tsx': 1, 'ui/Online.tsx': 1, 'ui/RecCompare.tsx': 1,
      'ui/RunCatcher.tsx': 8, 'ui/SingInterval.tsx': 1, 'ui/SingLine.tsx': 1, 'ui/Tournament.tsx': 1, 'ui/Vocal.tsx': 9,
      'ui/VoiceTimed.tsx': 3,
    },
  },
  {
    id: 'planner',
    item: 'W0a+W1',
    rule: 'what comes next (key, cell, due item, day plan) comes from drills/select.ts (pickSet, pickBudget, nextVisit) via dailyAllocation.ts / ui/dailyPlan.ts',
    canonical: (f) => ['engine/drills/select.ts', 'engine/dailyAllocation.ts', 'ui/dailyPlan.ts'].includes(f),
    detect: (_f, t) => count(/(?:function|const)\s+(?:nextKey|nextLickKey|dueLicks|duePhrases|dueClosed|suggestWorkout|todayTechPlan|srcKeysOf|reviewKey|weekKeyFromMatrix)\b/, t),
    exempt: {},
    debt: {
      'engine/drills/coach.ts': 1, 'engine/drills/todayPlan.ts': 3, 'engine/encore/connect.ts': 1, 'engine/encore/phrase.ts': 1,
      'engine/licks.ts': 3, 'engine/workout2.ts': 1,
    },
  },
  {
    id: 'nextStep',
    item: 'piano audit #7',
    rule: 'the one next step comes from engine/nextStep.ts nextSteps (the working level and the tracks), named by ui/NextStepName.tsx; the path\'s list (ui/WhatsNext.tsx) serves only the courses without tracks',
    canonical: (f) => ['engine/nextStep.ts', 'engine/practice/keyGaps.ts', 'ui/NextStepName.tsx', 'ui/WhatsNext.tsx'].includes(f),
    // an own pick of what comes next (by name), an own "next step / next goal / next to work on / closest" pointer in words, or
    // an own order of the gaps of several areas
    detect: (_f, t) => count(/(?:function|const)\s+(?:nextToWork|nextGoal|trackNextOf|stepsAhead|whatsNext|nextGap)\b|'(?:Next goal|Next to open: |Next to work on: |Closest:|היעד הבא|הבא לפתוח: |הבא לעבודה: |הכי קרובים:)'|\bkeyGaps\((?!\[)|<WhatsNext\b(?![^\n]*!hasTracks\()/, t),
    exempt: { 'ui/Repertoire.tsx': 'the next tune-style goal inside the Repertoire page (repStyleGoal.ts), not the learner\'s next step' },
    debt: {},
  },
  {
    id: 'xp',
    item: 'W4',
    rule: 'XP is computed only in engine/xp.ts (booked by storage/xpShadow.ts bookTake); the legacy calculators are frozen in oneXpSource.test.ts',
    canonical: (f) => f === 'engine/xp.ts' || f.startsWith('storage/xpShadow'),
    detect: (_f, t) => count(/\bxp\s*[:=]\s*Math\.(?:min|round|max)\(/, t),
    exempt: {
      'cloud/cloud.ts': 'clamp of a synced row, no formula',
      'engine/stats.ts': 'merge of two stored totals',
      'storage/progress.ts': 'clamp of a booked payload',
      'engine/repertoire.ts': 'rounding of a passed-in value',
      'storage/openRun.ts': 'tally subtraction, not XP',
    },
    debt: {
      'engine/bingo.ts': 1, 'engine/encore/difficulty.ts': 3, 'engine/mySong.ts': 1, 'engine/scoring.ts': 1, 'ui/Vocal.tsx': 1,
      'ui/VoiceTimed.tsx': 1,
    },
  },
  {
    id: 'evidence',
    item: 'W5',
    rule: 'a take is written through ONE writer (target: engine/credit.ts creditOf, today zero callers); no module writes a take store directly',
    canonical: (f) => f === 'engine/credit.ts',
    detect: (_f, t) => count(/\bstore\.record\w*\(|\baddGameKeyTakes\(|\brecordRep\(|\brecordTake\(|\bbookImprovResult\(|\bphraseTake\(/, t),
    exempt: { 'engine/measure/sim/pieceSim.ts': 'simulation harness' },
    debt: {
      'engine/drills/rbrCycle.ts': 1, 'engine/earLevelTest.ts': 1, 'engine/encore/connect.ts': 1, 'engine/gameKeys.ts': 1,
      'engine/levelTest/run.ts': 1, 'engine/mySong.ts': 1, 'engine/piece/bps.ts': 3, 'engine/piece/coach.ts': 1,
      'engine/piece/stages.ts': 1, 'storage/progress.ts': 1, 'ui/App.tsx': 49, /* the seventh: a sub-area's level-up marked as shown (§2.8a), no take in it */ 'ui/axisWriters.ts': 7, 'ui/ChartTake.tsx': 1,
      'ui/dayCreditStore.ts': 2, 'ui/Drills.tsx': 1, 'ui/EarRound.tsx': 3, 'ui/Games.tsx': 2, 'ui/Lesson.tsx': 1,
      'ui/MySong.tsx': 2, 'ui/Pieces.tsx': 1, 'ui/Tournament.tsx': 4, 'ui/TrueFalse.tsx': 2, 'ui/Vocal.tsx': 2,
      'ui/VoiceLevelTest.tsx': 2, 'ui/VoiceTimed.tsx': 1,
    },
  },
  {
    id: 'takeFrame',
    item: 'W0b+W7',
    rule: 'a screen that captures a take mounts the shared frame (DrillTake / TakeShell / GameFrame / WaitMode): listen, notes, ready, count-in',
    canonical: (f) => ['ui/DrillTake.tsx', 'ui/TakeShell.tsx', 'ui/WaitMode.tsx'].includes(f),
    detect: (f, t) => (f.startsWith('ui/') && f.endsWith('.tsx') && CAPTURE.test(t) && !SHARED_FRAME.test(t) ? 1 : 0),
    exempt: {
      'ui/Tuner.tsx': 'tool, not a take', 'ui/LatencyCalibrate.tsx': 'device calibration', 'ui/Drone.tsx': 'tool, not a take',
      'ui/Instrument.tsx': 'input setup', 'ui/VoiceCheck.tsx': 'range check, not a take', 'ui/Intake.tsx': 'onboarding input check',
      'ui/CourseStart.tsx': 'course entry input check', 'ui/Online.tsx': 'live duel transport',
    },
    debt: {
      'ui/BeginnerShell.tsx': 1, 'ui/Charts.tsx': 1, 'ui/ChartTake.tsx': 1, 'ui/ChordPlayChoice.tsx': 1, 'ui/CompCaller.tsx': 1,
      'ui/DrumViews.tsx': 1, 'ui/encore/AudioRecord.tsx': 1, 'ui/Flight.tsx': 1, 'ui/GuideToneRunner.tsx': 1,
      'ui/HarmonyHold.tsx': 1, 'ui/Highway.tsx': 1, 'ui/lickShared.tsx': 1, 'ui/NewGameBits.tsx': 1, 'ui/Perform.tsx': 1,
      'ui/RiffEcho.tsx': 1, 'ui/RubatoTake.tsx': 1, 'ui/RunCatcher.tsx': 1, 'ui/SingAlong.tsx': 1, 'ui/SingInterval.tsx': 1,
      'ui/SingLine.tsx': 1, 'ui/Vocal.tsx': 1, 'ui/VoiceTimed.tsx': 1,
    },
  },
  {
    id: 'debrief',
    item: 'W8',
    rule: 'a run ends on the shared frame (SessionFrame / GameDebrief / LessonDebrief via engine/sessionFrame)',
    canonical: (f) => f.startsWith('ui/session/'),
    detect: (f, t) => (f.startsWith('ui/') && f.endsWith('.tsx') && (OWN_END.test(t) || /className=\{?[`'"]ms-result/.test(t)) && !SHARED_END.test(t) ? 1 : 0),
    exempt: {
      'ui/App.tsx': 'router: mounts the module screens, draws no end',
      'ui/CourseStart.tsx': 'course entry, not a run',
      'ui/FingerReport.tsx': 'report page, not a run end',
    },
    debt: { 'ui/DrumViews.tsx': 1, 'ui/LevelTestSummary.tsx': 1, 'ui/MiniLesson.tsx': 1, 'ui/MySong.tsx': 1, 'ui/SingAlong.tsx': 1 },
  },
  {
    id: 'feedback',
    item: 'W9',
    rule: 'feedback lines come from drills/coachPhrases.ts, drills/takeSpots.ts, diagnose/missWhy.ts and handsFree lines in one place',
    canonical: (f) => ['engine/drills/coachPhrases.ts', 'engine/drills/takeSpots.ts', 'engine/diagnose/missWhy.ts'].includes(f),
    detect: (f, t) => count(/(?:function|const)\s+(?:takeLine|remarksFor|phrasingReport|feedbackMelody|composeTake|hfStep)\b/, t) + (f === 'ui/Drills.tsx' ? count(/\bhfSchedule\b/, t) : 0),
    exempt: {},
    debt: {
      'engine/feedback.ts': 1, 'engine/improvPhrasing.ts': 1, 'engine/piece/judge.ts': 1, 'speech/takeSpeech.ts': 1,
      'ui/Drills.tsx': 16, 'ui/handsFree.tsx': 1,
    },
  },
  {
    id: 'resume',
    item: 'W10',
    rule: 'one resume store (target: storage/resume.ts saveSlot); no module keeps its own run/plan key',
    canonical: (f) => f === 'storage/resume.ts',
    detect: (_f, t) => count(/\bsaveCoachRun\w*\(|\bPLAN_KEY\b|\bRESUME_MS\b|\bresumeRound\b|\bsaveTestState\w*\(/, t),
    exempt: {},
    debt: {
      'engine/earLevel.ts': 1, 'engine/piece/summary.ts': 2, 'storage/coachRun.ts': 1, 'ui/Drills.tsx': 1,
      'ui/EarRound.tsx': 2, 'ui/todayTech.ts': 4,
    },
  },
  {
    id: 'instrument',
    item: 'W6',
    rule: 'instrument differences come from the profile (engine/registry INSTRUMENT_DEFS, piece/instrument.ts), never an instrument-name branch',
    canonical: (f) => f.startsWith('engine/registry/') || f === 'engine/piece/instrument.ts',
    detect: (_f, t) => count(/\b\w*(?:inst|Inst|instrument|Instrument)\w*\s*[!=]==\s*'(?:piano|keys|guitar|bass|drums|voice|upright)'/, t),
    exempt: { 'ui/dev/LessonGallery.tsx': 'dev gallery, not shipped to learners' },
    debt: {
      'audio/piano.ts': 2, 'engine/badgeCatalog.ts': 2, 'engine/channelPlan.ts': 1, 'engine/diagnose/notes.ts': 1,
      'engine/drills/analyze.ts': 1, 'engine/drills/bassNiche.ts': 1, 'engine/drills/coach.ts': 1,
      'engine/drills/custom.ts': 4, 'engine/drills/generate.ts': 2, 'engine/drills/guitar.ts': 1,
      'engine/drills/guitarAnalyze.ts': 1, 'engine/drills/keyIndex.ts': 17, 'engine/drills/ladderAreas.ts': 1,
      'engine/drills/lickRungs.ts': 1, 'engine/drills/micTouch.ts': 2, 'engine/drills/offerLevel.ts': 4,
      'engine/drills/phraseDrills.ts': 4, 'engine/drills/plan.ts': 12, 'engine/drills/soloDrills.ts': 1,
      'engine/drills/songDrills.ts': 2, 'engine/drills/stages.ts': 7, 'engine/drills/taskBrief.ts': 2,
      'engine/drills/tierBounds.ts': 1, 'engine/drills/topLadder.ts': 2, 'engine/drills/touch.ts': 2,
      'engine/encore/assign.ts': 2, 'engine/encore/connect.ts': 1, 'engine/encore/difficulty.ts': 7,
      'engine/encore/library.ts': 3, 'engine/encore/musicxml.ts': 3, 'engine/encore/phrase.ts': 20,
      'engine/fingering/cell.ts': 1, 'engine/gameKeys.ts': 4, 'engine/heads.ts': 1, 'engine/instGames.ts': 4,
      'engine/ladderFacts.ts': 1, 'engine/library/excerpts.ts': 1, 'engine/library/importScore.ts': 1,
      'engine/library/schema.ts': 5, 'engine/library/techSpans.ts': 2, 'engine/library/validate.ts': 1,
      'engine/licks.ts': 10, 'engine/measure/readingTier.ts': 7, 'engine/path.ts': 3, 'engine/piece/drillLink.ts': 1,
      'engine/piece/passageFigures.ts': 2, 'engine/repertoireArea.ts': 1, 'engine/repertoireDrills.ts': 2,
      'engine/riffEcho.ts': 1, 'engine/rotationNeck.ts': 4, 'engine/rush.ts': 1, 'engine/tuneLadder.ts': 3,
      'engine/tuneUp.ts': 4, 'ui/App.tsx': 5, 'ui/ClassicalLibrary.tsx': 1, 'ui/dailyPlan.ts': 1,
      'ui/DrillCreator.tsx': 2, 'ui/Drills.tsx': 29, 'ui/DrillTake.tsx': 7, 'ui/EarVocab.tsx': 1,
      'ui/encore/AudioRecord.tsx': 4, 'ui/encore/Challenge.tsx': 1, 'ui/encore/Encore.tsx': 1,
      'ui/encore/EncoreToday.tsx': 1, 'ui/Flight.tsx': 1, 'ui/HearPlay.tsx': 4, 'ui/Instrument.tsx': 5,
      'ui/keyIndexStore.ts': 1, 'ui/Lesson.tsx': 1, 'ui/levelTestUnits.ts': 3, 'ui/lickShared.tsx': 4,
      'ui/noteViewPref.ts': 2, 'ui/Path.tsx': 2, 'ui/Pieces.tsx': 1, 'ui/PracticeKeys.tsx': 5, 'ui/recKeep.ts': 4,
      'ui/ReharmStudio.tsx': 6, 'ui/RiffEcho.tsx': 3, 'ui/ScaleRotation.tsx': 3, 'ui/SettingsScreen.tsx': 5,
      'ui/SingAlong.tsx': 1, 'ui/SkillMap.tsx': 1, 'ui/StyleTaster.tsx': 1, 'ui/TeacherLoop.tsx': 1,
      'ui/TeachPhrase.tsx': 2, 'ui/todayTech.ts': 9, 'ui/TranscribeCoach.tsx': 3, 'ui/TuneUp.tsx': 2,
      'ui/VocabLicks.tsx': 5, 'ui/Vocal.tsx': 1,
    },
  },
  {
    id: 'level',
    item: 'W11',
    rule: 'level and credit come from progressView.ts (axisRankStageA, earAreaLevel by owner decision) and promotion.ts; no side rank, no dead rank code',
    canonical: (f) => f === 'engine/progressView.ts' || f === 'engine/promotion.ts',
    detect: (_f, t) => count(/(?:function|const)\s+(?:lickStars|phraseRank|updateRanks|earCheckpointMet|areaCeiling)\b/, t),
    exempt: {},
    debt: {
      'engine/encore/phrase.ts': 1, 'engine/licks.ts': 1, 'engine/offer/gate.ts': 1, 'engine/pathLadder.ts': 1,
      'engine/ranks.ts': 1,
    },
  },
  {
    id: 'passage',
    item: 'W12',
    rule: 'drills are built by drills/generate.ts + plan.ts (and the content registry); no module builds its own drill',
    canonical: (f) => f === 'engine/drills/generate.ts' || f === 'engine/drills/plan.ts',
    detect: (_f, t) => count(/(?:function|const)\s+(?:lickDrill|phraseDrill|callPhrase|phraseToVary)\b/, t),
    exempt: {},
    debt: {
      'engine/drills/variation.ts': 1, 'engine/encore/phrase.ts': 1, 'engine/improvPhrasing.ts': 1, 'engine/licks.ts': 1,
      'ui/ImprovStudio.tsx': 1,
    },
  },
];

function hitsOf(c: Concern): Hits {
  const out: Hits = {};
  for (const { file, text } of FILES) {
    if (c.canonical(file) || c.exempt[file] !== undefined) continue;
    const n = c.detect(file, text);
    if (n) out[file] = n;
  }
  return out;
}

if (process.env.UNIFY_DUMP) for (const c of CONCERNS) console.log(c.id, JSON.stringify(hitsOf(c)));

describe('one engine per concern (AUDIT-UNIFY-FINAL)', () => {
  for (const c of CONCERNS) {
    it(`${c.id} [${c.item}]: no second path beyond the known debt (${c.rule})`, () => {
      const hits = hitsOf(c);
      const grew = Object.entries(hits).filter(([f, n]) => n > (c.debt[f] ?? 0)).map(([f, n]) => `${f}: ${n} > ${c.debt[f] ?? 0}`);
      expect(grew, `new ${c.id} path — route it through the canonical module (see docs/AUDIT-UNIFY-FINAL.md)`).toEqual([]);
    });
    it(`${c.id}: the debt list only shrinks (a fixed entry must be lowered or deleted)`, () => {
      const hits = hitsOf(c);
      const stale = Object.entries(c.debt).filter(([f, n]) => (hits[f] ?? 0) < n).map(([f, n]) => `${f}: ${hits[f] ?? 0} < ${n}`);
      expect(stale).toEqual([]);
    });
    it(`${c.id}: exemptions name a real file and a reason`, () => {
      for (const [f, why] of Object.entries(c.exempt)) {
        expect(FILES.some((x) => x.file === f), f).toBe(true);
        expect(why.length).toBeGreaterThan(5);
      }
    });
  }
  it('canonical modules exist', () => {
    for (const f of ['engine/tempo/step.ts', 'engine/drills/analyze.ts', 'engine/drills/select.ts', 'engine/xp.ts', 'engine/credit.ts', 'storage/resume.ts', 'ui/DrillTake.tsx', 'ui/session/SessionFrame.tsx', 'engine/registry/index.ts', 'engine/drills/coachPhrases.ts', 'engine/drills/generate.ts', 'engine/progressView.ts']) {
      expect(FILES.some((x) => x.file === f), f).toBe(true);
    }
  });
  it('progress toward done (informational): total debt', () => {
    const total = CONCERNS.reduce((a, c) => a + Object.values(c.debt).reduce((x, y) => x + y, 0), 0);
    expect(total).toBeGreaterThanOrEqual(0); // DONE = 0
  });
});
