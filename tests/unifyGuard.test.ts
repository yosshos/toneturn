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

// ── the instrument concern (W6): a branch on an instrument's name, in every form it takes ──
const I_ID = "'(?:piano|organ|keys|guitar|bass|upright|drums|voice)'";
/** `inst === 'bass'`: a value named after an instrument (the 2026-12-22 pattern; its 301 are the audit's number). */
const I_NAME = /\b\w*(?:inst|Inst|instrument|Instrument)\w*\s*[!=]==\s*'(?:piano|keys|guitar|bass|drums|voice|upright)'/;
/** The same branch written another way (2026-12-24): */
const I_DODGES: RegExp[] = [
  // a call or a default in brackets: `(s.instrument ?? 'piano') === 'piano'`, `drillInst(d) !== 'piano'`, `profile(x).id === 'guitar'`
  new RegExp(`\\)(?:\\??\\.id)?\\s*[!=]==\\s*${I_ID}`),
  // the course standing in for its instrument: `course === 'bass'`, `c === 'drums'`
  new RegExp(`\\b(?:\\w*[cC]ourse(?:Id)?|activeC|cid|co|c|ci)(?:\\??\\.id)?\\s*[!=]==\\s*${I_ID}`),
  // a list or a set asked for the name: `plays.includes('guitar')`, `['guitar', 'bass'].includes(inst)`
  new RegExp(`\\b(?:\\w*[iI]nstruments?|plays|forPlays|\\w*[cC]ourses)\\)?\\.(?:includes|has|indexOf)\\(${I_ID}\\)`),
  new RegExp(`\\[(?:${I_ID},?\\s*){2,}\\]\\s*(?:as [^)]*\\))?\\.includes\\(`),
  // a registry reader given the name: `specStoredAs(s, 'bass')`, `familyPrefixIs(f, 'guitar')`
  new RegExp(`\\b(?:specStoredAs|familyStoredAs|familyPrefixIs)\\([^;]*?,\\s*${I_ID}\\)`),
  // a predicate named after an instrument, where it is written and wherever it is called: `isBassDrill(d)`, `isGuitarCustom(c)`
  /\b(?:is|on)(?:Piano|Organ|Guitar|Bass|Upright|Drum|Drums|Voice|Keys)(?:Tech)?(?:Drill|Custom|Course|Inst|Instrument|Family)?(?:\(|\s*=\s*\()/,
];
/** `switch (instrument) { case 'guitar': … }`: the case labels of a switch on an instrument or a course. */
function switchHits(t: string): number {
  let n = 0;
  for (const m of t.matchAll(/\bswitch\s*\(([^\n]*)\)\s*\{/g)) {
    if (!/inst|course|\bc\b/i.test(m[1])) continue;
    let depth = 1;
    let i = m.index + m[0].length;
    for (; i < t.length && depth; i++) depth += t[i] === '{' ? 1 : t[i] === '}' ? -1 : 0;
    n += count(new RegExp(`\\bcase\\s+${I_ID}`), t.slice(m.index, i));
  }
  return n;
}
/** A table keyed by instrument names, one hit each: `Record<LadderInst, …> = {`, `{ guitar: 19, bass: 17 }`, or one line per
 *  instrument. A table with a `keys` or an `ear` row is keyed by COURSE: a course's own content, total by its type and
 *  counted by courseWiring.test.ts (courseKeyedLiteral). A `bass` + `drums` pair alone is a drill's own band, no table. */
function tableHits(t: string): number {
  const lines = t.split(/\r?\n/);
  const typed = /\bRecord<(?:'(?:piano|guitar|bass|drums|voice)' \| '(?:piano|guitar|bass|drums|voice)'|\w*Inst(?:rument(?:Id)?)?\b|IdsIn<)[^=]*=\s*(?:\{|Object)|\bRecord<(?:'(?:piano|guitar|bass|drums|voice)' \| '(?:piano|guitar|bass|drums|voice)'|\w*Inst(?:rument(?:Id)?)?\b|IdsIn<).*>\s*=\s*\{/;
  const literal = /\{\s*(?:piano|guitar): [^{}]*?[,}]\s*(?:piano|guitar|bass|drums|voice): /;
  const row = /^(\s+)'?(piano|guitar|bass|drums|voice)'?: /;
  const byCourse = (i: number, pad: string) => lines.slice(Math.max(0, i - 8), i + 9).some((x) => new RegExp(`^${pad}'?(?:keys|ear)'?: `).test(x));
  let n = 0;
  let open = -1; // the last line that belongs to a counted table
  lines.forEach((l, i) => {
    if (typed.test(l)) {
      n++;
      open = i + 12; // its rows follow
      return;
    }
    if (literal.test(l) && !/\b(?:keys|ear): /.test(l) && i > open) n++;
    const a = row.exec(l);
    const b = row.exec(lines[i + 1] ?? '');
    if (a && b && a[1] === b[1] && i > open && (a[2] === 'piano' || a[2] === 'guitar') && !byCourse(i, a[1])) {
      n++;
      open = i + 12;
    }
  });
  return n;
}
/** Every hit of the concern in a file. */
const instrumentHits = (t: string): number => count(I_NAME, t) + I_DODGES.reduce((a, re) => a + count(re, t), 0) + switchHits(t) + tableHits(t);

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
    rule: 'instrument differences come from the profile (engine/registry INSTRUMENT_DEFS, read through owner.ts profileOf / specProfile / courseProfile; piece/instrument.ts), never a branch on an instrument\'s name in any form: a compare, a switch, a list, a table, a named predicate',
    canonical: (f) => f.startsWith('engine/registry/') || f === 'engine/piece/instrument.ts',
    detect: (_f, t) => instrumentHits(t),
    exempt: {
      'ui/dev/LessonGallery.tsx': 'dev gallery, not shipped to learners',
      'audio/piano.ts': 'the sampler: "bass" here is a sample bank and a voice a note event asks for, whatever the learner plays',
      'audio/mixer.ts': 'the mixer desk: its channels (piano & instruments, bass, drums, cues) are sound sources, not the learner\'s instrument',
      'engine/measure/readingRef.ts': 'generated measurements (tests/readingTier.test.ts writes it), one measured row per instrument with reading items; an instrument without one reads the piano\'s',
      'engine/measure/sim/realCatalogue.ts': 'simulation harness',
    },
    // engine/ and storage/ are empty since 2026-12-24 (W6, engine half); what is left is the screens'
    debt: {
      'partner/Depth.tsx': 1, 'ui/App.tsx': 86, 'ui/Arcade.tsx': 5, 'ui/axisWriters.ts': 1, 'ui/Call5432.tsx': 1,
      'ui/CaseShell.tsx': 3, 'ui/ChordBuilder.tsx': 3, 'ui/ClassicalLibrary.tsx': 1, 'ui/CoachTilt.tsx': 3,
      'ui/CompCaller.tsx': 2, 'ui/dailyPlan.ts': 4, 'ui/drillAreas.ts': 1, 'ui/DrillCreator.tsx': 3, 'ui/Drills.tsx': 67,
      'ui/drillSettings.ts': 2, 'ui/DrillTake.tsx': 25, 'ui/EarVocab.tsx': 1, 'ui/EnclosureTarget.tsx': 1,
      'ui/encore/AudioRecord.tsx': 4, 'ui/encore/Challenge.tsx': 1, 'ui/encore/Encore.tsx': 1, 'ui/encore/EncoreToday.tsx': 1,
      'ui/fakeTake.ts': 2, 'ui/Flight.tsx': 1, 'ui/GuideToneRunner.tsx': 1, 'ui/HearDrill.tsx': 1, 'ui/HearPlay.tsx': 6,
      'ui/Highway.tsx': 1, 'ui/ImprovTranscript.tsx': 1, 'ui/Instrument.tsx': 6, 'ui/itemRoutes.ts': 1,
      'ui/keyIndexStore.ts': 1, 'ui/Lesson.tsx': 5, 'ui/levelTestMigrate.ts': 2, 'ui/LevelTestSummary.tsx': 1,
      'ui/levelTestUnits.ts': 7, 'ui/levelTestWrite.ts': 5, 'ui/LevelUp.tsx': 1, 'ui/lickShared.tsx': 4, 'ui/LineIcon.tsx': 1,
      'ui/LookPage.tsx': 1, 'ui/MySong.tsx': 4, 'ui/notationPrefs.ts': 1, 'ui/noteViewPref.ts': 5, 'ui/Opener.tsx': 1,
      'ui/Path.tsx': 3, 'ui/pieceLinks.ts': 2, 'ui/Pieces.tsx': 2, 'ui/PracticeKeys.tsx': 6, 'ui/ProgressOverTime.tsx': 1,
      'ui/ProgressOverview.tsx': 1, 'ui/recKeep.ts': 7, 'ui/ReharmStudio.tsx': 6, 'ui/Repertoire.tsx': 4, 'ui/RiffEcho.tsx': 3,
      'ui/RubatoTake.tsx': 3, 'ui/Rush.tsx': 5, 'ui/ScaleRotation.tsx': 3, 'ui/SettingsScreen.tsx': 10, 'ui/SingAlong.tsx': 1,
      'ui/SkillMap.tsx': 10, 'ui/snapshotInputs.ts': 1, 'ui/StyleChips.tsx': 1, 'ui/StyleTaster.tsx': 2, 'ui/TakeStaff.tsx': 1,
      'ui/TeacherLoop.tsx': 1, 'ui/TeachPhrase.tsx': 2, 'ui/todayTech.ts': 14, 'ui/TranscribeCoach.tsx': 4, 'ui/Tuner.tsx': 2,
      'ui/TuneUp.tsx': 3, 'ui/VocabLicks.tsx': 5, 'ui/Vocal.tsx': 1,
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
if (process.env.UNIFY_DUMP) {
  const by = (f: (t: string) => number) => {
    const n = { ui: 0, engine: 0, storage: 0, other: 0 };
    const c = CONCERNS.find((x) => x.id === 'instrument')!;
    for (const { file, text } of FILES) if (!c.canonical(file) && c.exempt[file] === undefined) n[file.startsWith('ui/') ? 'ui' : file.startsWith('engine/') ? 'engine' : file.startsWith('storage/') ? 'storage' : 'other'] += f(text);
    return JSON.stringify(n);
  };
  console.log('instrument, by form:', '\nname', by((t) => count(I_NAME, t)), ...I_DODGES.map((re, i) => `\ndodge ${i} ${by((t) => count(re, t))}`), '\nswitch', by(switchHits), '\ntable', by(tableHits));
}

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
  it('instrument: the engine and the storage hold none of it (W6, engine half: closed 2026-12-24)', () => {
    const c = CONCERNS.find((x) => x.id === 'instrument')!;
    expect(Object.keys(hitsOf(c)).filter((f) => /^(?:engine|storage)\//.test(f))).toEqual([]);
  });
  it('instrument: every form of the branch is caught (a renamed one too)', () => {
    const bad = [
      "if (inst === 'bass') x();", "if ((s.instrument ?? 'piano') === 'piano') x();", "if (drillInst(d) !== 'piano') x();", "if (course === 'guitar') x();",
      "if (plays.includes('bass')) x();", "if (['guitar', 'bass'].includes(inst)) x();", "if (specStoredAs(s, 'bass')) x();", "const isBassDrill = (d) => true;", "if (isGuitarCustom(c)) x();",
      "switch (inst) {\n  case 'guitar':\n    return 1;\n}", "const F: Record<LadderInst, number> = { piano: 1 };", "const F = { guitar: 19, bass: 17 };", "const F = {\n  guitar: a,\n  bass: b,\n};",
    ];
    expect(bad.filter((t) => instrumentHits(t) === 0)).toEqual([]);
    const fine = ["const p = profileOf(inst); if (p.bassLine) x();", "band: { style: 'swing', bass: true }, drums: { groove: 'swing' }", "if (clef === 'bass') x();", "switch (kind) {\n  case 'keys':\n    return 1;\n}"];
    expect(fine.filter((t) => instrumentHits(t) > 0)).toEqual([]);
  });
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
