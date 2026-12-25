// Technique drills (spec AI): the hub (today's items, families, the technique map), a family's levels with the
// 12-key heat map, the run loop with the tempo ladder, drills settings, calibration and the drill creator.

import { RunGuard, WaitingScreen } from './ErrorBoundary';
import { HeldBack } from './HeldBack';
import { areaHold } from '../engine/areaHold';
import { handsServed, lineOnly } from '../engine/drills/handsServed';
import { subGapShares } from '../engine/practice/subGate';
import { activeSteps } from '../engine/practice/planStep';
import { takeComponents, type TakeComponents } from '../engine/tunes/components';
import { SessionOffNote } from './CrossCredit';
import { endSitting, lastSoundingOf, noteAudience } from './dayCreditStore';
import { glueTempo, tempoMark } from '../engine/drills/isoLatin';
import { RUN_TITLE_STEPS, titleLen } from './titleFit';
import { rowTexts } from './rowText';
import { sigSays } from '../engine/drills/briefMeaning';
import { takeSig, type ExerciseSig } from '../engine/drills/exerciseSig';
import { Bar, Button, Chip, ExerciseSignature, IconButton, longName, Row, RowIcon, Rows, TakeLine as TakeTop, TakeToggle, Tap, TF, TF_KEEP, Toggle, type ResultInput, type ResultNext } from './kit';
import { leftOver, nextAsk, ON_WITH_WORKOUT, SESSION_SUM, type Ask, type NextAsk } from '../engine/resultWords';
import { StartClock } from '../engine/startClock';
import { holdTaking, useMenuAway, useTakeFrame } from './takeFrame';
import { useWide } from './pageRoom';
import type { Starts } from '../storage/testRows';
import { legacyStarts, startsMirror } from '../storage/drillStarts';
import { areasOf, channelOfArea } from '../engine/areaMap';
import { isOwn } from '../engine/drills/ownFingering';
import { pianoTouch } from '../engine/drills/touch';
import { KeysSoundButton } from './KeysSound';
import { TalkToggle } from './TalkToggle';
import { dailyMinutesOf } from '../engine/practiceSession';
import { SONGBOOK } from '../content/songbook';
import { COMMON_CHORDS, keyName as songKeyName, songFit } from '../engine/songChords';
import { recordTakeAnalysis } from '../storage/analysis';
import { consumeFreshCall, drawsAnew, freshSaltFor, isFreshCall, newSalt, withFreshCall } from '../storage/freshCall';
import { isReadingCall, saltOfShowing, servedReading } from './freshReading';
import { readsLibraryOn } from '../engine/reading/ladder';
import { servedReadingDrill } from '../engine/reading/stages';
import { useReadingSources } from './useReadingSources';
import { lhCompTake, soloCompFamily, stageScaleLine, withLickPool } from '../engine/improv/stageGen';
import { withTodayLick, type TodayHold } from '../engine/improv/todayLick';
import { lhStepDown, PIANO_LH, type LhLearner, type LhTakeCtx } from '../engine/improv/lhRung';
import { stageChips, stageShadowRecord } from '../engine/improv/stageMeasure';
import { stageOfStep } from '../engine/improv/stageLadder';
import { RULE_CARDS } from '../engine/ruleCards';
import { StageShadowChips } from './StageShadowChips';
import { SoloShadowLine } from './SoloShadowLine';
import { soloReadingOf, soloShadowRecord } from '../engine/soloEvidence';
import { logSoloShadow } from '../storage/soloShadow';
import { StageConstraintChips } from './StageConstraintChips';
import { ChartRuleResult, RulePickButton, type RulePick } from './StageRules';
import { ImproTake } from './ImproTake';
import { takeLandings } from '../engine/landingTake';
import { passKept, taskSentence } from '../engine/improv/stageTask';
import { axisDrill, pickedRulesDrill, plainStageDrill, type ConId } from '../engine/drills/variationAxes';
import { withCloser } from '../engine/improv/closer';
import { logStageShadow } from '../storage/stageShadow';
import { keepCleanLine } from '../storage/stageLines';
import { diagTraceOf, patchTrace, recordDiagTrace, recordTrace, withDiagTrace, withLabel, type DiagTrace } from '../storage/takeTraces';
import { labelAllowed, orderQuestions, poolable, rubatoOnlyDone, stampLate } from './diagPolicy';
import { ASKS_PER_SESSION, clickBpmOf, diagnose, withDiag, type DiagResult, type DiagSite } from '../engine/diagnose';
import { askOf } from '../engine/diagnose/lines';
import { noteMatcherScope } from '../engine/diagnose/notes';
import { DiagLabel, type TakeFrames } from './DiagLabel';
import { DiagReview, type ReviewAnswer } from './DiagReview';
import { addCand, answerRow, releaseRow, reviewCandOf, reviewRows, reviewShown, takeEvents, type ReviewRow } from './diagEndReview';
import { shadowDiag } from './diagSite';
import { evidenceNow, loadEvidence, recordFingerEvidence } from '../storage/fingerEvidence';
import { countSideCredit, countVoid, loadFgDay, lookedToday, markLookedDay, markSounded, patchFgDay, sideCreditsLeft, soundedToday, voidsLeft } from '../storage/fgDay';
import { fastPath, type FastFire } from '../engine/diagnose/fast';
import { lineShown } from '../engine/diagnose/cases';
import { heardShare } from '../engine/diagnose';
import { soundMark } from '../engine/diagnose/void';
import type { Line as DiagLineT } from '../engine/diagnose/lines';
import { shownResult, spotLine, spotsApply, spotWhy, takeSpots, type TakeSpots } from '../engine/drills/takeSpots';
import { diagHead, fastOutcome, fastPolicy, markShown, shownLine, siblingSpecOf, takeSinks, voidLad, voidWrites, type DiagOp } from './diagFast';
import { DiagLine, showMe } from './DiagLine';
import { cellKeyOfId } from '../engine/fingering/cell';
import { fgTrainDev, loadShadow, loadZones, logStopShadow, saveShadow } from '../storage/fgZones';
import { addTrace, evidenceEligible } from '../engine/fingering/evidence';
import { shadowStep } from '../engine/fingering/shadowRun';
import { addLabel } from '../engine/fingering/shadow';
import { answerZones, rangeFor, type Rep, type Zones } from '../engine/fingering/reportInput';
import { keyLabel, LINE, slipNoted, stopHeld, stopLine, stopLineManual, TRAIN, trainAgain, trainClean, trainEnd, trainFaster, trainHow, trainSlower, type T2 as FgT2 } from '../engine/fingering/copy';
import { breakStop, clampToStop, FINGER_TRAIN_LIVE, heldByStop, resumeBpm, startTrain, stopDecision, trainDrill, trainNext, type FingerStop, type TrainState } from '../engine/fingering/trainRun';
import { ReportLine, SlipWatch } from './FingerReport';
import { notesPerBeat as npbOf } from '../engine/drills/analyze';
import { drumTrace } from '../engine/fingering/drums';
import { fingerCellKey, fingerSigs, inFingerScope } from '../engine/fingering/cell';
import { cellLastTake, interimCold } from '../engine/fingering/cold';
import { calibEnabled, calibSentAt, holdCalib, syncCalibTraces, traceKey } from '../cloud/calibUpload';
import { setLastCoachLine } from '../storage/lastCoachLine';
import { NOTHING, sessionTendency, takeTrace, vyOf, type TakeKind, type TakeTrace } from '../engine/drills/tendency';
import { CAL_PRESSES, calFromPresses, checkLevels, refineCal } from '../engine/drills/velCal';
import { MT } from '../i18n/measureText';
import { NOTE_BAND_NAME, PHRASE_BAND_NAME } from '../engine/phraseOrg';
import { refreshProfile } from '../storage/profile';
import { coachRunPlayable, clearCoachRun, clearOpenRun, clearQueueAt, hasCoachRun, loadCoachRun, loadOpenRun, lastTakeOf, loadQueueAt, queueRunKey, resumedState, saveCoachRun, saveOpenRun, saveQueueAt, type CoachSave, type RunBack } from '../storage/coachRun';
import { keyList, skillKeysOf, type KeyCell } from '../engine/analysis/keyMastery';
import { familyDirect, useHubCards } from './hubCards';
import { runSliced } from './idleWork';
import { KeyMap12 } from './KeyMap12';
import { liveMarksOn, type LiveMarksPref, type LiveTake } from '../engine/drills/liveGrade';
import { drillCells, noteRoles, rulesKept } from '../engine/drills/chartCells';
import { ChartLegend, ChordChart } from './ChordChart';
import { ChartPrefsProvider, ExtSwitch, NotesSwitch, useChartExt, useShowNotes, useTxColours } from './ChartPrefs';
import { isFreeRole, isFromSymbols, showNotesDefault, stepOfDrill, symbolCells } from '../engine/drills/symbolsView';
import { INSTRUCTION_FADE, instructionText, type DrillInstruction } from '../engine/drills/typeInstruction';
import { BACK_TO_RUBATO, hasRubato, QUARTERS_BPM, quartersDrill, RUBATO_CLEAN, rubatoStage, skipRubato, tempoChipSteps, withStageTake, type RubatoStage } from '../engine/drills/rubato';
import { RubatoTake } from './RubatoTake';
import { RUBATO_OFF } from './rubatoOff';
import { hearable, playDrill } from './HearDrill';
import { devBpm, devFade, devMode } from './fakeTake';
import { useAnyNote } from './anyNote';
import { lineOnScreen, usePainted } from './painted';
import { namedOnce } from './coachBar';
import { RESULT_READ_MIN_MS } from '../speech/talk';
import { piano, store, tts } from './services';
import { spokenMs, toniSays, useToniReady } from './takeVoice';
import { verdictSaid, type TakeVerdict } from '../speech/spokenTake';
import { HF_OFF, HF_REVIEW_MS, listTail, useHandsFree } from './handsFree';
import { pauseActivity, resumeActivity } from './activity';
import { afterLineGapMs, untilRead, type LineOnScreen } from '../engine/piece/between';
import { writeLevelTest, keptLevels, placedRecsOf, retestAreasOf } from './levelTestWrite';
import { SELF_REPORT_WELL_TIER } from '../engine/testPlacement';
import type { IconKey } from './icons';
import type { Progress } from '../storage/progress';
import { gateDrills, hubFamilyLevel, inKeyDrills } from '../engine/drills/offerLevel';
import { takeSiblings } from '../engine/drills/bothHands';
import { withOtherHand } from '../engine/drills/otherHand';
import { SESSION_MIN, planPlace, sessionStartOf, shiftedBy, announce, climbFrom, shownCoachTake, takeCondition, coachable, coachAfter, coachFamOf, coachOwnTake, easyTake, missLine, coachSkip, coachStage, coachStart, coachStopBreak, coachTake, rubatoDoneByCoach, summary as coachSummary, takeKindOf, measureOf, coldOkOf, type CoachBackground, type CoachState, type CoachTake } from '../engine/drills/coach';
/** SPEC-COACH-2 §3: the course self-report ("some" / "a lot") or a level-test start past level 1 → past the basics. */
/** Rule-card items: the rules of the take as numbered chips (the number also marks a bar that broke the rule on the chart, slice 8). */
/** Solo piano's comping row (LhCompSteps): its run of the improvisation stages, the one place they are played over a left hand. */
const LH_COMP_ROW = 'lh-comp';
/** Today's lick per improvisation item, held through the session (improv/todayLick.ts): practice and the level test share it. */
const todayHold: TodayHold = new Map();
/** A free-time or slow-lead take's XP: half a graded take's, at least 1 (the one place the rule lives). */
const halfTakeXp = (m: TakeMetrics): number => Math.max(1, Math.floor(drillXp(m) / 2));
function RuleChips({ drill, lang }: { drill: Drill; lang: Lang }) {
  const cards = drill.goal.improv?.cards;
  if (!cards?.length) return null;
  return (
    <ul className={`rule-chips ${TF_KEEP}`} aria-label={lang === 'he' ? 'כללים' : 'rules'} data-rule-chips={cards.length}>
      {cards.map((c, k) => (
        <li key={c} data-rule-n={k + 1}>
          {cards.length > 1 && (
            <i className="rc-n" aria-hidden="true">
              {k + 1}
            </i>
          )}
          {RULE_CARDS[c]?.name[lang] ?? c}
        </li>
      ))}
    </ul>
  );
}
/** B5 §5.3 (RBI, memory rbi-rotation): the scale over each chord this take, one line (wraps between chords, a chord with its scale stays whole). */
function StageScales({ drill, lang }: { drill: Drill; lang: Lang }) {
  const line = drill.goal.stage ? stageScaleLine(drill.goal.stage, lang) : [];
  if (!line.length) return null;
  return (
    <p className={`stage-scales ${TF_KEEP}`} data-stage-scales={line.length}>
      {line.map((x, k) => (
        <Fragment key={x.sym + x.name}>
          {k > 0 ? ' ' : ''}
          <span>
            <bdi dir="ltr">{x.sym}</bdi> {x.name}
            {k < line.length - 1 ? ' ·' : ''}
          </span>
        </Fragment>
      ))}
    </p>
  );
}

/**
 * SPEC-COACH-2 §7 (AI decisions 2026-11-14: Haiku cards): after a coach session, one or two sentences from the
 * session's measured numbers — what went well, the next step. Signed-in players only; without a session, offline or over
 * the daily cap nothing shows (the app works as before). Decisions (tempo, level) stay in the coach.
 */
function CoachDebrief({ lang, c, fam }: { lang: Lang; c: CoachState; fam: FamilyDef; /** PM §6.28: not sent to the AI (no tier strings). */ tier: number }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const step = fam.levels.find((l) => l.id === c.steps[c.step]);
    const weak = c.weak.map((w) => fam.levels.find((l) => l.id === c.steps[w.step])?.title.en ?? '').filter(Boolean);
    void askAi('card', {
      lang,
      context: { session: 'technique coach', skill: fam.title.en, takes: c.takes, clean: c.clean, stepsUp: c.promoted, nowAt: step?.title.en ?? '', weakSpots: weak.slice(0, 3), pastBasics: c.skilled, minutes: Math.round((Date.now() - c.startedAt) / 60000) },
    }).then((r) => live && 'text' in r && setText(r.text));
    return () => void (live = false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!text) return null;
  return (
    <p className="coach-debrief" data-coach-debrief="1">
      {text}
    </p>
  );
}

/** SPEC-VARIATION-LOAD §2: the coach's per-sub-area working levels are the piano sub-area gates (one source). */
const subWOf = (g: import('../engine/practice/subGate').SubGates | undefined): Pick<CoachBackground, 'subW' | 'subGap'> => {
  if (!g) return {};
  const { byTrack: _t, levels: _l, ...plain } = g;
  // the level-gap term (owner 2026-12-17 late): the variation selector's per-sub-area share, from the measured levels
  const gap = subGapShares(g);
  return { subW: plain as CoachBackground['subW'], ...(Object.keys(gap).length ? { subGap: gap } : {}) };
};

export function coachBackground(settings: Settings, ds: DrillSettings, fam: FamilyId, tier = -1, starts: Starts = {}, tested = false): CoachBackground {
  const inst = ds.instrument ?? 'piano';
  const course = inst === 'piano' ? 'keys' : inst;
  const startOf = (settings.courseStart as Record<string, { report?: string; startChoice?: string } | undefined> | undefined)?.[course];
  // a learner who began from zero ("New to this", or "From the beginning") has no level to find: the intro's level check starts unticked (first-run audit S12)
  const { report, startChoice } = startOf ?? {};
  const from = starts[fam];
  // SPEC-LEVEL-TEST §5.2: after a test a family it did not place has no start — no probe, level 1 (never the self-report's)
  if (from === undefined && tested) return { skilled: report === 'bit' || report === 'well' || tier >= 2, from: 1, noProbe: true };
  return { skilled: report === 'bit' || report === 'well' || tier >= 2, from, ...(report === 'new' || startChoice === 'zero' ? { fromZero: true } : {}) };
}
import { levelRecord } from '../engine/drumRecords';
import { drillPaceOf } from '../engine/mastery/rateEvents';
import { areaOf as itemAreaOf } from '../engine/snapshot';
import { SoloChorusEditor } from './SoloChorus';
import { PART_NAME, songDrill } from '../engine/drills/songDrills';
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { theoryForDrill } from './TheoryHelp';
import { useLessonLink } from './LessonLink';
import { drillTakeMs } from './takeClock';
import { bassTuningOf, type Settings } from '../storage/progress';
import type { RatingEvent } from '../engine/rating';
import type { CustomDrill, Drill, DrillCalibration, DrillSettings, DrillSpec, FamilyId, ItemState, KeyOrder, PlayedNote, TakeMetrics } from '../engine/drills/types';
// load speed 2: the settings helpers live in drillSettings.ts (Today and the path need them without this screen)
import { calOf, DEFAULT_CAL, drillSettingsOf } from './drillSettings';
export { DEFAULT_CAL, drillSettingsOf };
import { keyName } from '../engine/drills/generate';
import { isoLatin } from '../engine/drills/isoLatin';
import { countNoun } from '../engine/plural';
import type { FamilyDef, LevelDef } from '../engine/drills/generate';
import { drillKeyOf, drillMinorOf, itemPass, newItem, noCeiling, stopBreak, withStageVary, type LadderResult } from '../engine/drills/ladder';
import { freshSessionBook, shortTitle, type DrillSumTake } from '../engine/drills/sessionEnd';
import { facetGroup } from '../engine/drills/keyFacet';
import { customKeys, customToDrill } from '../engine/drills/custom';
import { DrillCreator } from './DrillCreator';
import { closedSteps, needsLine, needLevel, stepOfItem } from '../engine/needs'; // SPEC-LH-FOUNDATIONS v0.2 §14.5
import { families as familiesOf, levelDone, levelProgress, levelKeys, shownFamilies, specDrills, levelSig, levelDrills, withBassTuning, itemTargetBpm, levelOfDrill } from '../engine/drills/plan';
import { levelLadder } from '../engine/statusLadder';
import { AssignMark, PieceMark, StatusLadder, TodayMark, type WhereChip } from './ItemHead';
import { assignedKeys, useMyAssigns } from './itemAssigns';
import type { WayIn } from './practiceRoutes';
import { rungKeyIfBuilt } from './itemRoutes';
import { drawVary, generate, hasDrawTable, itemIdOf, withVary } from '../engine/drills/generate';
import { passiveSeverity } from '../engine/levelTest/passive';
import { readingBehind } from '../engine/levelTest/result';
import { loadSavedTest, partWriter, saveTest, type PartWrite } from './levelTestSaved';
import { LevelTestScopeSheet } from './LevelTestSummary';
import { checkOf as ltCheckOf, knownFresh, nextProbe as ltNextProbe, variantsMet as ltVariantsMet, nextSitting as ltNextSitting, onCatalogue as ltOnCatalogue, openLevelTest, progressOf as ltProgress, recordTake as ltRecordTake, resultsOf as ltResults, stopHere as ltStopHere, testSeed as ltSeed, type Move as LtMove, type PassiveObs as LtPassiveObs, type TestCtx as LtCtx, type TestState as LtState } from '../engine/levelTest/run';
import type { Outcome as LtOutcome, Scope as LtScope, TestUnit as LtUnit } from '../engine/levelTest/types';
import { isPlacedHow, unitsRun, type UnitsRun } from '../engine/levelTest/write';
import { stepKeys, stepKeysAt, testEdges, unitStarts } from '../engine/testUnits';
import { levelProbeBpm, probeSize } from '../engine/levelTest/fit';
import { echoesBefore, echoProbeDrill } from '../engine/levelTest/echo';
import { probeLickIds, probeOutcome, probeRuleMet, probeRuleOf, stageProbeDrill } from '../engine/improv/testProbe';
import { IMPROV_TEST_TX, ImprovProbeCard, ImprovProbeNote, ImprovTestOffer, improvSomethingClosed, isImprovScope } from './ImprovTest';
import { answerLine, isEchoCall } from '../engine/drills/echoFree';
import { placedT } from '../engine/placedRec';
import { TEST_XP, testBonusDue } from '../storage/progress';
import { micUnmeasurable, sightVerdict } from '../engine/drills/analyze';
import { testHeaderLine } from '../engine/levelTest/estimateText';
import { levelTestUnitsFromSettings, levelTestUnitsOf, stepDrillOf } from './levelTestUnits';
import { type GuitarLevelDef } from '../engine/drills/guitar';
import { inJazz, planRecordOf, tracksOf } from '../engine/trackRecord';
import { levelsInTracks, TRACK_FILTERS, trackFilterOf, type TrackFilter } from '../engine/tracks';
import { keptSteps } from '../engine/practice/keptSteps';
import { hasTracks } from '../engine/styles';
import type { TrackId } from '../engine/styles';
import { FAMILY_LESSON } from '../content/mini/guitar';
import { MINI_LESSONS } from '../content/miniStore';
import { MiniLessonPlayer, useMiniGate } from './MiniLesson';
import { firstTakeLessonKey } from '../engine/drills/firstTakeLesson';
import { STRINGS } from '../i18n/strings';
import { isGuitarDrill } from '../engine/drills/events';
import { drillEvents, drillXp, earRated, type EarTake } from '../engine/drills/events';
import { ChartView, DrillTab, DrillTake, EarCard, MarkLegend } from './DrillTake';
import { byPlayer, stopRunningTake, type StopHost } from './useStops';
import { freshReadingTake, TOO_HARD, type LookCtx } from './LookPage';
import { clearBurns } from '../storage/lookStore';
import { BidiText, HeText, plainText } from './BidiText';
import { OwnTempo, useOwnSteps } from './OwnTempo';
import { roundMeasOf, type RoundMeas } from '../engine/roundMiss';
import { TakeReview } from './TakeReview'; // COURSE-FEEDBACK-UI slice 2: the one-screen review
import { hasFingering, shownDrill, type OwnFingerings } from '../engine/drills/ownFingering';
import { OwnFingeringLink } from './OwnFingering';
import { NotationSettings } from './NotationSettings';
import { pianoReadingLevel } from './notationPrefs';
import { readFactsOf } from '../engine/measure/readingTier';
import { excerptDrill, pickExcerpt } from '../engine/library/excerpts';
import { LIBRARY, loadLibraryPiece } from '../content/classicalLibrary';
import { pieceInstrument } from '../engine/piece/instrument';
import { readingArea } from '../engine/progressView';
import { readingTierOf } from './courseProgress';
import { loadPieces as loadStoredPieces } from '../storage/pieceStore';
import { KeysDiagram, NamedKeys, ModeEarCard, NameCard, DiagramLegend, EarModeLegend, ModeWord, earPromptDrill, CauseLine, ModeChip } from './KeysDiagram';
import { modeCause, type ModeCause } from '../engine/modeCause';
import type { Mode } from '../engine/presentationMode';
import { itemLevelOf, modeHash, playedFromNotation, stepModesOf, subOfDrill, symbolTaught, takeModeOf } from '../engine/drills/takeMode';
import { measuredOf, probeMeasured, takeAids, type Measured } from '../engine/drills/takeAids';
import { NewBestTempo, newBestOf } from './studio/NewBestTempo';
import { syncOwnFingering } from '../storage/analysis';
import { ErrorMap, barMarks, worstBar } from './ErrorMap'; // slice 3: loop the spot
import { barOfBeat, drillBars, LOOP_MAX, LOOP_PASSES, loopBpm, sliceDrill, touchBars } from '../engine/drills/slice';
import { reachedOf } from '../engine/drills/reached';
// Voice leading (AUDIT-CONTENT-THEORY §ה.2): the chord symbols + first voicing, the voices as lanes, the stage lessons.
import { VoiceLeadLessons, VoiceLeadScore } from './VoiceLeadScore';
import { ReharmStudio } from './ReharmStudio'; // AUDIT-DEPTH-3 C3: your own reharm of a head
import { TuneLadder } from './TuneLadder'; // AUDIT-DEPTH-3 C4: one tune, step by step
import { RoadMapStrip } from './RoadMap';
import { TranscribeWrite } from './BassWrite';
import { DrumWrite } from './DrumWrite';
import { withDrumWrite } from '../engine/drills/drumEar';
import { withWritten } from '../engine/drills/bassEar';
import { midi } from '../speech/midi';
import { inputSource, midiOnPatch, type ItemInput } from '../speech/inputSource';
import { keepPhrase } from '../engine/encore/takeSource';
import { phraseTake } from '../engine/encore/connect';
import { badge } from '../engine/encore/difficulty';
import { planOf, type Hand as PhraseHand } from '../engine/encore/phrase';
import { phraseRun } from '../engine/drills/lickRungs';
import { postPhraseYours } from '../cloud/community';
import { LatencyCalibrate } from './LatencyCalibrate';
import { DrumSongCard } from './DrumSongCard';
import { DrumScore, KitCard, KitSetup } from './DrumViews';
import { jazzOpenIn } from '../engine/jazzFold';
import { drumMicOf, type KitKind } from '../engine/drumKit';
import { isDrumDrill } from '../engine/drills/events';
import { LickShareButton } from './LickShare';
import { PASS_SHARE } from '../engine/drills/ladder';
import { applyDrillTake } from '../engine/drills/exerciseGroup';
import { harmonyItemOf, hasLeftHand, notesLine, notesToHarmony, rightHandNotes, stampNotes } from '../engine/drills/notesShown';
import { standardIdOfSpec, standardOfSpec } from '../engine/drills/standardRef';
import { ListenOriginal } from './ListenOriginal';
import { referenceOf } from '../content/references';
import { Icon } from './icons';
import { LineIcon } from './LineIcon';
import { GROUP_NAME, KeyGrid, KeyPage, ViewSwitch, type PracticeView } from './PracticeKeys';
import { closedKeys, lickPool, lickPoolIds } from '../engine/vocab';
import { lineLicksSteps } from '../engine/licks';
import { PlaceSpark } from './PlaceSpark';
import type { CourseId } from '../engine/courses';
import { courseHasLicks } from './courseRows';
import { VocabLicks, vocabRunEnd, type VocabAt, type VocabRun } from './VocabLicks';
import { bookAfterTake, lickById, lickDrill, LICKS, lickStars, type Lick, type LickBook, type LickInstrument } from '../engine/licks';
import { lickInstrumentOf } from './lickInstrument';
import type { MyChart, VocabCtx } from './Charts';
import type { WhereChip as VocabWhere } from './ItemHead';
import type { RatingEvent as VocabEvent } from '../engine/rating';
import { itemTier } from '../engine/drills/tiers';
import { TakeLine, type TakeTip } from './TakeLine';
import { xpV2Live } from '../engine/xp';
import { getGradeTier, setGradeTier } from '../engine/drills/analyze';
import { askAi } from '../cloud/ai';
import { byEarDrill, chartOnlyHidden, chartStep, defaultChannel, hiddenHeard, READ_FAMILIES } from '../engine/drills/channel';
import { LhCompSteps } from './LhCompSteps';
import { type HeardNote, TakeTranscript, encoreSender, txSourceOf, usePhraseBook, type TranscriptActions } from './ImprovTranscript';
import { lhTakeResult, type LhTakeResult } from '../engine/alsoEvidence';
import { encoreSrcOf } from '../engine/improv/sendToEncore';
import type { CapturedNote } from '../engine/improv/stageMeasure';
import { aboveClosedTempo, channelOfMode, courseOfInstrument, fadeable, memoryOpenOf, readingStep, READING_FAMILY, rhythmDrill, sightForToday, staffFade, type GateInput } from '../engine/channelPlan';
import type { Fade } from '../engine/presentation'; // phase 6: channels, visible
import { FadedScore, ShowNotesButton } from './FadedScore';
import { TakeStaff } from './TakeStaff';
import { topDirection } from '../engine/drills/leadMarks';
import { CompactScore } from './ScoreView';
import { ChannelStrip, type RunChan } from './ChannelStrip';
import { keyMatrix, matrixShapeSteps, matrixSummary, type MatrixCell, type MatrixView } from '../engine/drills/keyMatrix';
import { planFamily, rungMinutes, weekKeyFromMatrix, whyCounts, type PlanCell } from '../engine/drills/todayPlan';
import { learnerAt, startBpm } from '../engine/tempo/firstTempo';
import { floorBpm, missBars, missBpm, missGrade, missGradeLine, nextMissRun, retryStep, slowerBpm, slowerOffer, type MissGrade, type MissRun, type RetryRun } from '../engine/tempo/step';
import { coreTier, coreTierJob, dayKeyIfKept, provisionalTier, improvRootOf, keptWeekKey, matrixInst, pianoGatesOf, matrixTierFrom, selfTier, noteMatrixSeen, readMatrixView, saveMatrixView, setPlanAt, todayTech, type TodayTech } from './todayTech';
import { coolingDown, heatLevel, itemStatus, withCeiling, type ItemStatus } from '../engine/drills/itemStatus';
import { askedBpm, keySessionLadder, subDrill, takePlay } from '../engine/drills/stages';
import { withKeyLead, withKeyRound } from '../engine/practice/keyRound';
import { hearingAllowance, overHearings } from '../engine/practice/hearings';
import { callSize, chunkedFor, isChunkTake } from '../engine/drills/earChunks';
import { keyPreferOf } from './courseProgress';
import { linkOpenSides } from '../engine/drills/switchFamily';
import { KS_MINUTES, ksPlan, stageView, startLine } from '../engine/drills/keyCoach';
import { PHRASES, retryLine, RUN_LINES, UNIT } from '../engine/drills/coachPhrases';
import { setCoachQuiet } from './coachQuiet';
import { StageStrip } from './StageStrip';
import { keySession, narrowKeyIndex, pickWeekKey, type KeyIndex, placedHidden } from '../engine/drills/keyIndex';
import { ensureKeyIndex, keyIndexKey, keyIndexState, subscribeKeyIndex } from './keyIndexStore';
import { keysInOrder } from '../engine/drills/generate';
import { levelTempoOf } from '../engine/drills/levelTempo';
import type { FocusTarget } from '../engine/workout2';
import { FAMILY_FACETS, type FacetGroup } from '../engine/drills/keyFacet';
import { demoHeardRecently, recalledBriefs, rememberDemo, taskBriefOf, taskKindOf, type SiblingSpec, type TaskBrief } from '../engine/drills/taskBrief';
import { BriefLine, useBriefGate, type BriefProp } from './TaskBrief';
import { axisNameText } from './AxisName';
import { drillsBlurb, drillAreaName, drillAreaOf, drillAreaOrder, drillCourseOf, type DrillInst } from './drillAreas';
import { countLabel, keptBeforeLabel, levelLabel, lw } from '../engine/levelLabel';
import { ReportButton } from './ReportProblem';
import { hubItemInput } from '../engine/registry/owner';
import { rowSteps, subTree, type TreeExercise } from '../engine/practice/subTree';
import { isoRuns, LevelPill, LevelTitle, levelSpan, levelText, PlacedMark, StepMeta, stepMarks, TopicTree, TrackLabel, TreeLegend, treeText, TREE_ROWS_SHOWN as TREE_ROWS_FOLD } from './TopicTree';
import { areaRowsByTrack } from '../engine/practice/trackScope';
import { trackLevelsOf } from './courseProgress';
import { unconfirmedOf } from '../engine/practice/unconfirmedOf';
import type { PlacedState } from '../engine/practice/unconfirmed';
import { keySubGates, knownLevelsNow, practiceLevelsOf, useCourseView } from './courseProgress';
import { known, knownLearner, knownLinesLevel, knownVocabLevel, lickChoices, lhLearnerOf, stageAcquired } from '../engine/known'; // SPEC-CONTENT-PREREQ A: the one "learned" rule
import { playedKey } from '../engine/drills/playedKey';
import { stepBand, subMarksOf, type StepBand, type SubMarks } from '../engine/practice/subMarks';
import { AreaBarCard } from './LevelBar';
import { LockIcon, NeedsLine, openStep, RunOpens } from './ClosedStep';
import { openGapTarget, setGapHere } from './gapOpen';
import { stayAfterClean, stepRunKey, stepStart, type StepTarget } from '../engine/drills/stepSession';
import { LIB_KIND } from '../engine/measure/readingPool';
import { DrillEntryBar, DrillExitBar } from './LevelBarContexts';
import { KeyEntryBlocks, KeyExit } from './ByKey';
import { SessionFrame } from './session/SessionFrame';
import { summaryFrame } from '../engine/sessionFrame/summary';
import { drillFrame, keyCells, keyPlanLead, keySessionSub, keyTitle, keyTitleIso, topicCells } from '../engine/sessionFrame/drills';
import { isPianoSub, SUB_AREA, subOf as subOfStep, type PianoSubId } from '../engine/subAreas';
import { aria } from './ariaWords';
/** The sub-area a By topic session practises: its row's steps' sub-area (the most steps; a warm-up take is not it). */
const mainSubOf = (f: FamilyDef | undefined): PianoSubId | null => {
  const n = new Map<PianoSubId, number>();
  for (const l of f?.levels ?? []) {
    const s = subOfStep(l.id);
    if (s) n.set(s, (n.get(s) ?? 0) + 1);
  }
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};
/** Key-neutral families (rhythm, independence, mechanics): General technique under the key cards. */
const GENERAL_FAMILY = (id: string): boolean => FAMILY_FACETS[id]?.scope === 'neutral';
/** Polish 2026-12-08 (the approved chrome preview): a hub group shows its first families (4 on a computer's two columns,
 *  3 on a phone: studio-chrome.css hides the 4th), the rest behind "Show all", so the first screen holds the start
 *  points. A group opened with "Show all" stays open on this device (localStorage DRILL_GROUPS_KEY). */
const HUB_GROUP_SHOWN = 4;
export const DRILL_GROUPS_KEY = 'toneturn.drillgroups';
/** SPEC-ETUDES §8.2: the Drills track filter chip, stored per device. */
export const DRILL_TRACK_KEY = 'toneturn.drilltrackfilter';
const TRACK_FILTER_NAME: Record<TrackFilter, { en: string; he: string }> = {
  all: { en: 'All', he: 'הכול' },
  classical: { en: 'Classical', he: 'קלאסי' },
  jazz: { en: 'Jazz', he: 'ג׳אז' },
  shared: { en: 'Shared', he: 'משותף' },
};

/** Phase 8 (share after a clean tempo): a clean take at ≥ 95 % of the item's target tempo, on a pitched drill. */
export const atTargetTempo = (res: { m: TakeMetrics; lad: { state: ItemState } }, drill: Drill): boolean => {
  const target = res.lad.state.targetBpm ?? 0;
  return res.m.verdict === 'clean' && target > 0 && (res.m.bpm || 0) >= PASS_SHARE * target - 1e-9 && !isDrumDrill(drill) && !drill.sung;
};

type Lang = 'he' | 'en';
const T = {
  en: {
    title: 'Drills', today: 'Today', start: 'Start', families: 'Drills', mine: 'My drills', create: 'Create a drill', settings: 'Drill settings', calib: 'Calibrate', level: 'Stage', keys: 'Keys', done: 'done',
    noMidi: 'Connect a MIDI keyboard for the full analysis (velocity, hands, legato). The microphone works for pitch and timing.',
    fingering: 'Show fingering', order: 'Key order', inPath: 'Drills in my path', inWorkout: 'Drills in the daily workout',
    orders: { 'fifths-up': 'Circle of fifths ↑', 'fifths-down': 'Circle of fifths ↓', 'chromatic-up': 'Chromatic ↑', 'chromatic-down': 'Chromatic ↓', difficulty: 'Easiest first', fingering: 'By fingering' } as Record<string, string>,
    emph: { both: 'Both', classical: 'Classical', jazz: 'Jazz' } as Record<string, string>,
    latency: 'Latency (ms)', softest: 'Play your softest note', loudest: 'Play your loudest note', range: 'Velocity range', save: 'Save', cancel: 'Cancel', del: 'Delete',
    name: 'Name', scale: 'Scale', pattern: 'Degrees (1 = tonic, 8 = octave, b3 / #4 for altered)', seq: 'Sequence steps up the scale', hands: 'Hands', record: 'Record on MIDI (in C)', recording: 'Playing… press stop when done', stop: 'Stop', preview: 'Preview in C',
    allKeys: 'Run through all keys', keyDone: 'All keys done!', listDone: 'List done', backToLevel: 'Back',
    instrument: 'Instrument', insts: { piano: 'Piano', guitar: 'Guitar', bass: 'Bass', drums: 'Drums' } as Record<string, string>, gStyle: 'Style', gView: 'Show', gViews: { tab: 'Tab', staff: 'Notation', both: 'Both' } as Record<string, string>, picking: 'Show picking (↓ ↑, p i m a) instead of fingers',
    gStyles: { all: 'All', rock: 'Rock', blues: 'Blues', metal: 'Metal', pop: 'Pop', funk: 'Funk', country: 'Country', jazz: 'Jazz', classical: 'Classical', fingerstyle: 'Fingerstyle', flamenco: 'Flamenco', reggae: 'Reggae', latin: 'Latin' } as Record<string, string>,
    test: 'Find my playing level', ltRun: 'Level test', testIntro: 'Short takes, one per step: a clean take gets one faster try, a miss simply moves on to the next step. This sets where every drill family starts and at what tempo.', testDone: 'Your playing level is set', skip: 'Skip', bestTempo: 'Clean up to',
  },
  he: {
    title: 'תרגילים', today: 'היום', start: 'להתחיל', families: 'תרגילים', mine: 'התרגילים שלי', create: 'ליצור תרגיל', settings: 'הגדרות תרגילים', calib: 'כיול', level: 'שלב', keys: 'סולמות', done: 'הושלם',
    noMidi: 'חברו מקלדת MIDI לניתוח המלא (עוצמה, ידיים, לגאטו). המיקרופון מספיק לגובה ולתזמון.',
    fingering: 'להציג אצבוע', order: 'סדר הסולמות', inPath: 'תרגילים במסלול שלי', inWorkout: 'תרגילים באימון היומי',
    orders: { 'fifths-up': 'מעגל הקווינטות ↑', 'fifths-down': 'מעגל הקווינטות ↓', 'chromatic-up': 'כרומטי ↑', 'chromatic-down': 'כרומטי ↓', difficulty: 'מהקל לקשה', fingering: 'לפי אצבוע' } as Record<string, string>,
    emph: { both: 'שניהם', classical: 'קלאסי', jazz: 'ג׳אז' } as Record<string, string>,
    latency: 'השהיה (מ״ש)', softest: 'נגנו את התו הכי שקט', loudest: 'נגנו את התו הכי חזק', range: 'טווח עוצמה', save: 'שמירה', cancel: 'ביטול', del: 'מחיקה',
    name: 'שם', scale: 'סולם', pattern: 'דרגות (1 = טוניקה, 8 = אוקטבה, b3 / #4 לשינויים)', seq: 'צעדי סקוונצה במעלה הסולם', hands: 'ידיים', record: 'להקליט ב-MIDI (בדו)', recording: 'מנגנים… לחצו עצירה בסוף', stop: 'עצירה', preview: 'תצוגה בדו',
    allKeys: 'לעבור בכל הסולמות', keyDone: 'כל הסולמות הושלמו!', listDone: 'הרשימה הושלמה', backToLevel: 'חזרה',
    instrument: 'כלי', insts: { piano: 'פסנתר', guitar: 'גיטרה', bass: 'בס', drums: 'תופים' } as Record<string, string>, gStyle: 'סגנון', gView: 'תצוגה', gViews: { tab: 'טאבים', staff: 'תווים', both: 'שניהם' } as Record<string, string>, picking: 'להציג פריטה (↓ ↑, p i m a) במקום אצבעות',
    gStyles: { all: 'הכול', rock: 'רוק', blues: 'בלוז', metal: 'מטאל', pop: 'פופ', funk: 'פאנק', country: 'קאנטרי', jazz: 'ג׳אז', classical: 'קלאסי', fingerstyle: 'פינגרסטייל', flamenco: 'פלמנקו', reggae: 'רגאיי', latin: 'לטיני' } as Record<string, string>,
    test: 'בדיקת רמה בנגינה', ltRun: 'מבחן רמה', testIntro: 'נגינות קצרות, אחת לכל שלב: נגינה נקייה מקבלת עוד ניסיון אחד מהיר יותר, וטעות פשוט עוברת לשלב הבא. כך נקבע מאיפה כל משפחת תרגילים מתחילה ובאיזה טמפו.', testDone: 'רמת הנגינה שלך נקבעה', skip: 'דילוג', bestTempo: 'נקי עד',
  },
};

/** What the take adapter (engine/improv/blockAdapter.ts) reads of a ladder chart take. */
export interface ChartTakeFacts {
  n: number;
  key: number;
  choruses: number;
  notes: { beat: number; midi: number; dur: number }[];
}
const chartFacts = (d: Drill, m: TakeMetrics): ChartTakeFacts | undefined => {
  const b = d.goal.stage?.block;
  return b ? { n: b.n, key: b.key, choruses: b.choruses, notes: (m.captured ?? []).map((c) => ({ beat: c.beat, midi: c.midi, dur: c.dur })) } : undefined;
};
const takeInfo = (d: Drill, m: TakeMetrics, band?: Omit<TakeFacts, 'bpm'>): TakeInfo => {
  const chart = chartFacts(d, m);
  const cvs = [m.cvR, m.cvL].filter((x): x is number => x !== null);
  // an improvisation writes no notes: what was graded is the line played (the XP's real-playing gate reads it)
  const line = !!m.stage && lineOnly(d);
  // SPEC-STANDARDS-LIBRARY §13.5: a take's components (LH, RH melody or improvisation) from this one measurement
  return { ...(chart ? { chart } : {}), verdict: m.verdict, hands: handsServed(d), cv: cvs.length ? Math.max(...cvs) : null, ...(m.improvLine ? { improvLine: m.improvLine } : {}), ...(m.bpm ? { bpm: m.bpm } : {}), ...(band ?? {}), ...(m.perNote ? { comp: takeComponents(d, m) } : {}), ...(line ? {} : { acc: m.accuracy }), graded: line ? m.stage!.notes : (d.notes?.length ?? 0), beats: d.beats };
};
/** SPEC-PRACTICE-SESSION §11.3: what the take's stretch band reads that only the drill knows (the rest is in the item). */
export interface TakeFacts {
  /** The take's tempo. */
  bpm?: number;
  /** The coach's stage: free time and quarters are the method (rubato-then-tempo), not comfort. */
  stage?: 'rubato' | 'slow' | 'tempo';
  /** The item's status before the take (against its start and target tempo). */
  status?: ItemStatus;
  /** drills/tiers.ts itemTier. */
  tier?: number;
  /** coach.ts easyTake: clean with room to spare. */
  easy?: boolean;
}
export type TakeInfo = { /** SPEC-IMPROV-FOLD §6.2: a take over a ladder chart (goal.stage.block): its notes from the form's first beat, for the take adapter. */ chart?: ChartTakeFacts; verdict: string; hands: string; cv: number | null; /** SPEC-XP §1.8: notes right ÷ graded, the notes graded and the take's beats (the slow-tempo cap). */ acc?: number; graded?: number; beats?: number; improvLine?: TakeMetrics['improvLine']; /** §13.5 the take's components (a tune Role take reads them). */ comp?: TakeComponents; /** A level-test take (A-PM-3 step 3): no XP, no session tally, booked under clock kind `test`. */ test?: boolean } & TakeFacts;
/** The band facts of a take at tempo. */
const tempoFacts = (d: Drill, st0: ItemState, m: TakeMetrics): Omit<TakeFacts, 'bpm'> => ({ stage: 'tempo', status: itemStatus(st0.takes ? st0 : undefined, d.startBpm, itemTargetBpm(d)), tier: itemTier(d), easy: easyTake(m, d) });
/** The drill calibration with the input's calibrated delay (MIDI when a keyboard is connected, else the microphone). */
// B7: in the guitar / bass course with the microphone chosen over a connected MIDI device, the mic's latency applies.
/** SPEC-INPUT-SOURCE: an instrument's input kind for the one input decision. */
const inputKindOf = (inst: string | undefined): ItemInput => hubItemInput(inst);

/**
 * A drill's notes: tab for guitar / bass (and / or notation by the setting), the staff for piano. Bass (0.64): reading
 * drills force notation (B10); free-choice drills show only the chord chart, with an opt-in model line (B3); ear drills
 * show what to do until the result (B11). `beat` = the running take's beat, for the moving window (B2).
 */
const NO_NOTES: CapturedNote[] = [];
/** How long the take frame outlives a hands-free result while the next take counts in (its audio may take a moment). */
const FRAME_LINGER_MS = 1500;
/** An improvisation stage on the keys whose right hand is all the learner's own: its result is the line written out (a quick
 *  study's written bars keep the staff with their marks). */
export const transcriptTake = (d: Drill): boolean => !!d.goal.stage && !isGuitarDrill(d) && !d.notes.some((n) => n.hand === 'R');

export function DrillScore({ drill, ds, result, beat = -1, lang = 'en', bpm, live, loop, cue = false, prior, heard, rhythmOnly = false, mode, autoDemo = false, onReveal, revealCost = null, tx, lhRes, lickOnce, held = false }: { /** Between two takes of a run that goes on by itself: an improvisation keeps its take screen, with what was played. */ held?: boolean; /** The level test: today's lick is heard once before the take. */ lickOnce?: boolean; /** SPEC-LH-COMP-AXIS B4: what the take's left hand counted for (the transcript's heading and credit row). */ lhRes?: LhTakeResult | null; /** drills/takeAids.ts: what Show notes costs this take (its one line by the button). */ revealCost?: Measured; /** Owner 2026-12-21 (the improvisation line written out): the transcript's actions — Send to Encore, and a touch that pauses a flowing run. */ tx?: TranscriptActions; /** Owner 2026-12-22 (drills/takeAids.ts): Show notes in every view without the notation (the diagram, the name, by ear); a heard call has none. */ onReveal?: () => void; /** §7.2 / §8 in a list run: the diagram shows itself once, the ear prompt plays once, on open (a coach run plays them as its demo). */ autoDemo?: boolean; /** SPEC-PRESENTATION-MODES §6: the take's presentation mode (drills/takeMode.ts takeModeOf, or a level-test probe's); absent = the step's own (stepModesOf). The renderer is chosen by the mode only. */ mode?: Mode; /** Owner 2026-12-14: the rhythm-only view (rhythmDrill) — always the one-line percussion staff, whatever the instrument. */ rhythmOnly?: boolean; drill: Drill; ds: DrillSettings; result?: TakeMetrics | null; beat?: number; lang?: Lang; /** The take's tempo (phrases by ear: the call's replay). */ bpm?: number; /** Slice 5: the running take's settled notes (live marks). */ live?: LiveTake | null; /** Slice 8: bars picked on the error map, hatched on a chart. */ loop?: [number, number] | null; /** Slice 5: the count-in is running — the first note head pulses once. */ cue?: boolean; /** Slice 5: the last take of this item, its ticks faded under the review's ("Last take"). */ prior?: TakeMetrics | null; /** Slice 8: the improvised notes heard so far (rule-card items) — note-role dots on the chart; an improvisation stage's live lead sheet. */ heard?: { beat: number; midi: number; dur?: number }[] | null }) {
  const [txColours, setTxColours] = useTxColours();
  // owner 2026-12-22 (mockup A): every improvisation stage's take is one screen — the task, the bars, the keys, "To pass"
  const stageTake = !!drill.goal.stage && !isGuitarDrill(drill);
  // coordinator 2026-12-22: a call-and-response item on the staff (Show notes on a heard call, in practice and in the
  // level test) draws only the notes to play, round after round (echoFree.ts answerLine): no lead-in or listening
  // bars of rests; no cursor (the take's beats are the timed item's, not this line's)
  if (mode === 'staff' && !result && !stageTake && isEchoCall(drill)) {
    drill = answerLine(drill);
    beat = -1;
  }
  const roles = useMemo(() => (heard && !result && drill.goal.improv ? noteRoles(drill, heard) : null), [heard, result, drill]);
  const [model, setModel] = useState(false);
  // (what became of the notes to land on, as the rule cards read it: engine/landing.ts)
  const landed = useMemo(() => (stageTake && result ? takeLandings(drill, result) : null), [stageTake, result, drill]);
  if (stageTake && held && transcriptTake(drill)) return <ImproTake drill={drill} heard={result?.captured ?? NO_NOTES} landed={landed} beat={-1} lang={lang} colours={txColours} onColours={setTxColours} held />;
  if (stageTake && !result) return <ImproTake drill={drill} heard={heard ?? null} beat={beat} lang={lang} colours={txColours} onColours={setTxColours} lickOnce={lickOnce} />;
  if (rhythmOnly) return <TakeStaff drill={drill} rhythmOnly result={result} beat={beat} live={live} lang={lang} cue={cue} />;
  // Owner 2026-12-20/21 (docs/mockups/improv-transcript.html): an improvisation take over a chart is a lead sheet — the
  // played line written on it live in ink (the page turns by itself, the chord table a strip under it), coloured by the
  // take's rules when it ends, with its bar map, Listen back and Send to Encore
  if (result && transcriptTake(drill))
    return (
      <TakeTranscript key={`${drill.itemId}:${result.captured?.length ?? 0}:${result.bpm}`} src={txSourceOf(drill)} notes={result.captured ?? NO_NOTES} bpm={result.bpm || bpm || drill.startBpm} lang={lang} actions={tx} lh={lhRes} say={result.verdict === 'clean' ? undefined : result.say?.bars} landed={landed} compOut={!!result.compOut} />
    );
  // SPEC-PRESENTATION-MODES §6: one renderer per mode, chosen by the take's mode only. After the take every mode shows
  // the staff with its marks (what happened), as the ear card's reveal always did.
  // the bars only (an improvisation, a tune: no call to hear, no notes to read) is the chord chart in every mode; it is a
  // symbol take (drills/takeMode.ts stepModesOf), never an ear one, and the notes stay hidden until the result
  if (!result && chartOnlyHidden(drill)) return <EarCard drill={drill} beat={beat} lang={lang} bpm={bpm} roles={roles} />;
  if (!result && mode === 'diagram' && !isGuitarDrill(drill) && !isDrumDrill(drill)) return (
      <>
        <KeysDiagram drill={drill} beat={beat} lang={lang} live={live} labels={!!drill.chart?.length} autoDemo={autoDemo} bpm={bpm} />
        <DiagramLegend drill={drill} lang={lang} />
        {onReveal && beat < 0 && (
          <div className="fs-actions" data-diagram-show="1">
            <ShowNotesButton lang={lang} onShow={onReveal} cost={revealCost} />
          </div>
        )}
      </>
    );
  if (!result && mode === 'symbol' && !drill.chart?.length && !isGuitarDrill(drill)) return <NameCard drill={drill} lang={lang} bpm={bpm} reason onReveal={onReveal} revealCost={revealCost} />;
  // the ear mode (PM8: one mode system — the step's own list when no take mode is given). A heard call (the ear families,
  // bass B11, the drummer's ear, a melody by ear: `listen` / `phrase`) keeps its card; a written item heard first gets the
  // ear prompt's card. The answer stays hidden until the result.
  const m = mode ?? stepModesOf(drill)?.[0] ?? 'staff';
  if (!result && m === 'ear')
    return drill.listen || drill.phrase || isDrumDrill(drill) || (isGuitarDrill(drill) && !earRated(drill)) ? (
      <>
        <EarCard drill={drill} beat={beat} lang={lang} bpm={bpm} roles={roles} />
        {/* owner 2026-12-22 (drills/takeAids.ts): a heard call can be seen as notes too (the take then does not count for the ear) */}
        {onReveal && drill.notes.length > 0 && (
          <div className="fs-actions" data-ear-show="1">
            <ShowNotesButton lang={lang} onShow={onReveal} cost={revealCost} />
          </div>
        )}
      </>
    ) : (
      <>
        <ModeEarCard drill={drill} beat={beat} lang={lang} bpm={bpm} autoPlay={autoDemo} onReveal={onReveal} {...(revealCost ? { revealCost } : {})} />
        <EarModeLegend drill={drill} lang={lang} />
      </>
    );
  // Drums (0.65): a percussion staff (reading always), or lanes by the setting.
  if (isDrumDrill(drill)) return <DrumScore drill={drill} view={drill.show === 'staff' ? 'staff' : (ds.drumView ?? 'staff')} result={result} beat={beat} lang={lang} live={live} cue={cue} prior={prior} />;
  // PIANO_JAZZ P2: trading fours — after the result, a model line for your bars on request (it replaces the landings
  // staff, so the card still fits one screen).
  const tradeModel = !isGuitarDrill(drill) && result ? drill.goal.free?.model : undefined;
  // Slice 8: a rule-card take's result is the chart — a corner tab per bar (kept / the rules broken) and the note landed
  // on under each chord — in place of the landings staff; the model line stays one tap away.
  const ruleChart = result && drill.goal.improv && drill.chart?.length ? <ChordChart cells={drillCells(drill, result)} meter={drill.meter || 4} lang={lang} maxRows={4} size="compact" loop={loop} attrs={{ 'data-rule-chart': 1 }} /> : null;
  if (tradeModel?.length)
    return (
      <>
        {model ? <TakeStaff drill={{ ...drill, notes: tradeModel.map((n) => ({ pitch: n.pitch, beat: n.beat, dur: n.dur, hand: 'R' as const })) }} lang={lang} /> : (ruleChart ?? <TakeStaff drill={drill} fingering={ds.showFingering} result={result} lang={lang} />)}
        <Button size="sm" variant="ghost" className="model-toggle" onClick={() => setModel(!model)} aria-pressed={model} data-model-line={model ? 'on' : 'off'}>
          {model ? (lang === 'he' ? 'בחזרה לנחיתות שלכם' : 'Back to your landings') : lang === 'he' ? 'להציג קו לדוגמה' : 'Show a model line'}
        </Button>
      </>
    );
  if (!isGuitarDrill(drill) && drill.goal.vl)
    return (
      <>
        <TopDirection drill={drill} lang={lang} />
        <VoiceLeadScore drill={drill} result={result} beat={beat} lang={lang} />
      </>
    );
  // Owner 2026-12-18 (SPEC-LH-FOUNDATIONS Q3, mock-from-symbols.html): a step played from chord symbols shows the chart,
  // with the Extensions and Show notes switches
  // the symbol mode of a chart item: the chord chart with Extensions and Show notes (a from-symbols step, or a written
  // Harmony item given as names: its notes start hidden)
  if (isFromSymbols(drill) || (mode === 'symbol' && drill.chart?.length && !isGuitarDrill(drill) && !chartOnlyHidden(drill))) return <SymbolsScore drill={drill} ds={ds} result={result} beat={beat} lang={lang} live={live} loop={loop} cue={cue} prior={prior} hidden={mode === 'symbol' && !isFromSymbols(drill)} />;
  // the staff (owner Q8, 2026-12-18: the keyboard under the staff is gone; the fingering shows on the staff): technique and
  // sight-reading alike on the one shared staff renderer, ScoreView, as pieces use it (staff parts 3 and 4)
  if (!isGuitarDrill(drill)) {
    return (
      <>
        <TopDirection drill={drill} lang={lang} />
        <TakeStaff drill={drill} fingering={ds.showFingering} result={result} beat={beat} live={live} lang={lang} cue={cue} prior={prior} roles={roles} />
        {drill.keyNames && !result && <NamedKeys drill={drill} beat={beat} lang={lang} />}
      </>
    );
  }
  // AUDIT-6 TAB reading: show 'tab' draws TAB only, whatever the player's view.
  const view = drill.show === 'staff' ? 'staff' : drill.show === 'tab' ? 'tab' : (ds.guitarView ?? 'tab');
  // The guitar trade (g-impro 7), like the piano's: after the result, a model line for your bars on request — in the
  // player's view (tab and / or staff), in place of the landings, so the card still fits one screen.
  const guitarModel = result ? drill.goal.free?.model : undefined;
  if (guitarModel?.length) {
    const md: Drill = { ...drill, notes: guitarModel.map((n) => ({ pitch: n.pitch, beat: n.beat, dur: n.dur, hand: 'R' as const, ...(n.string ? { string: n.string, fret: n.fret ?? 0 } : {}) })) };
    return (
      <>
        {model ? (
          <>
            {view !== 'staff' && <DrillTab leftHanded={ds.leftHanded} drill={md} lang={lang} />}
            {view !== 'tab' && <TakeStaff drill={md} lang={lang} />}
          </>
        ) : (
          (ruleChart ?? (
            <>
              {view !== 'staff' && <DrillTab leftHanded={ds.leftHanded} drill={drill} fingering={ds.showFingering} picking={!!ds.showPicking} result={result} lang={lang} />}
              {view !== 'tab' && <TakeStaff drill={drill} result={result} lang={lang} />}
            </>
          ))
        )}
        <Button size="sm" variant="ghost" className="model-toggle" onClick={() => setModel(!model)} aria-pressed={model} data-model-line={model ? 'on' : 'off'}>
          {model ? (lang === 'he' ? 'בחזרה לנחיתות שלכם' : 'Back to your landings') : lang === 'he' ? 'להציג קו לדוגמה' : 'Show a model line'}
        </Button>
      </>
    );
  }
  const chartOnly = chartStep(drill) && !model;
  const upTo = chartOnly ? (drill.freeFrom ?? 0) : undefined;
  const written = upTo === undefined || upTo > 0;
  return (
    <>
      {written && <TopDirection drill={drill} lang={lang} />}
      {written && view !== 'staff' && <DrillTab leftHanded={ds.leftHanded} drill={drill} fingering={ds.showFingering} picking={!!ds.showPicking} result={result} beat={beat} upTo={upTo} live={live} cue={cue} prior={prior} lang={lang} />}
      {written && view !== 'tab' && <TakeStaff drill={drill} result={result} beat={beat} upTo={upTo} live={live} lang={lang} cue={cue && view === 'staff'} prior={prior} roles={roles} />}
      {chartOnly && <ChartView drill={drill} beat={beat} fromBeat={drill.freeFrom ?? 0} result={result} loop={loop} lang={lang} compact={written} roles={roles} />}
      {chartStep(drill) && <NotesSwitch on={model} onChange={setModel} lang={lang} />}
    </>
  );
}

/** A melody inside one hand's chords: the direction a score writes once at the start, never a mark on every note. Over every view of the
 *  drill (staff, chords, tab): what a take asks is on the page it is played from. */
function TopDirection({ drill, lang }: { drill: Drill; lang: Lang }) {
  const top = topDirection(drill);
  return top ? (
    <p className="sv-voicing sv-direction" data-direction="top">
      {top[lang]}
    </p>
  ) : null;
}

/**
 * A step played from chord symbols (owner 2026-12-18: mock-from-symbols.html + mock-voicing-marks.html, approved with
 * their defaults, and the Extensions switch): the chord chart with "Extensions" on top (the names with the extensions of
 * the voicing asked or played: voicing engine), "Show notes" under it (the staff: the model while playing; after the
 * take, what was played with its marks), one tab per chord after the take and one legend for the marks on screen.
 */
function SymbolsScore({ drill, ds, result, beat, lang, live, loop, cue, prior, hidden = false }: { drill: Drill; ds: DrillSettings; result?: TakeMetrics | null; beat: number; lang: Lang; live?: LiveTake | null; loop?: [number, number] | null; cue: boolean; prior?: TakeMetrics | null; /** SPEC-PRESENTATION-MODES: a written item given in the symbol mode — its notes start hidden (Show notes makes it a staff take). */ hidden?: boolean }) {
  const step = useMemo(() => stepOfDrill(drill), [drill]);
  const free = isFreeRole(drill);
  const [ext] = useChartExt();
  const [notes, setNotes] = useShowNotes(step, (items) => (hidden ? false : showNotesDefault(drill, items)));
  // after the take the staff starts hidden (mockup choice 9); the switch shows what was played
  const [after, setAfter] = useState(false);
  const done = !!result;
  // owner 2026-12-18: the switch is the LEFT hand's — the right hand (a melody, a pattern) is always on the staff; a step
  // with no left hand has no switch
  // (a written item in the symbol mode: every note is the answer, so the switch hides both hands)
  const lh = hidden || hasLeftHand(drill);
  const rh = useMemo(() => (hidden ? [] : rightHandNotes(drill)), [drill, hidden]);
  const shown = !lh || (done ? after : notes);
  const cells = useMemo(() => symbolCells(drill, result, ext), [drill, result, ext]);
  const meter = drill.meter || 4;
  // the played voicings of a free take, as notes on the staff (the chart's tabs carry the verdict)
  const played = useMemo((): Drill | null => {
    if (!done || !free || !result?.vx) return null;
    const hits = result.vx.hits;
    return { ...drill, notes: hits.flatMap((h, i) => h.notes.map((x) => ({ pitch: x.pitch, beat: h.beat, dur: Math.max(0.5, Math.min(2, (hits[i + 1]?.beat ?? h.beat + 1) - h.beat)), hand: 'L' as const }))) };
  }, [done, free, result, drill]);
  return (
    <div className="symbols-view" data-symbols-view={free ? 'free' : 'written'}>
      {/* SPEC-LH-FOUNDATIONS Q8 (owner 2026-12-19): the voicing the take grades, faded by the level */}
      {drill.instruction && (
        <p className="sv-voicing" data-instruction={drill.instruction.mode}>
          {lang === 'he' ? 'פריסה: ' : 'Voicing: '}
          <b>
            <BidiText text={instructionText(drill.instruction)[lang]} />
          </b>
        </p>
      )}
      <TopDirection drill={drill} lang={lang} />
      <ExtSwitch lang={lang} />
      {/* coordinator 2026-12-22 (one screen): with the notes shown the staff carries the chord names, so the chart steps
          aside until the take is done (then its tabs carry the verdict) */}
      {(!shown || !lh || done) && <ChordChart cells={cells} meter={meter} beat={done ? -1 : beat} lang={lang} maxRows={4} nums wide fill={shown ? false : !rh.length} loop={loop} attrs={{ 'data-chart-only': 1 }} />}
      {lh && <NotesSwitch on={shown} onChange={done ? setAfter : setNotes} lang={lang} lh />}
      {!shown && rh.length > 0 && <TakeStaff drill={{ ...drill, notes: rh }} beat={done ? -1 : beat} lang={lang} cue={cue && !done} />}
      {shown &&
        (done ? (
          played ? (
            <TakeStaff drill={played} lang={lang} />
          ) : (
            // (the staff of a result brings the legend of its own marks)
            <TakeStaff drill={drill} fingering={ds.showFingering} result={result} lang={lang} />
          )
        ) : (
          <>
            <TakeStaff drill={drill} fingering={ds.showFingering} beat={beat} live={live} lang={lang} cue={cue} prior={prior} />
            {free && <p className="cap">{lang === 'he' ? 'דוגמה. כל פריסה שמתאימה לאקורד נחשבת.' : 'A model. Any voicing that fits the chord counts.'}</p>}
          </>
        ))}
      {(!shown || !lh || done) && <ChartLegend cells={cells} lang={lang} exact={!free} noNow={done} formType={drill.instruction?.mode === 'exact' ? drill.instruction.forms?.[0]?.type : undefined} />}
      {drill.instruction && <FadeLadder ins={drill.instruction} lang={lang} />}
    </div>
  );
}

/** SPEC-LH-FOUNDATIONS Q8 (owner 2026-12-19, mock-lh-foundations-pending.html): how the instruction fades with the level,
 *  the take's own row lit (a wide screen; a phone has the Voicing line). */
function FadeLadder({ ins, lang }: { ins: DrillInstruction; lang: Lang }) {
  const he = lang === 'he';
  const ab = !!ins.forms?.length || ins.type === 'rootless' || ins.type === 'two-hand';
  const { exactTo: e, familyTo: f } = INSTRUCTION_FADE;
  const rows: [DrillInstruction['mode'], string, string, string][] = [
    ['exact', he ? `רמות \u2068${1}–${e}\u2069` : `Levels 1–${e}`, he ? 'כל אקורד מציין את הפריסה שלו' : 'Each chord names its voicing', ab ? (he ? '\u2068A\u2069 או \u2068B\u2069 מעל האקורד' : 'A or B over the chord') : he ? 'הסוג שהשלב מציין' : 'The type the step names'],
    ['family', he ? `רמות \u2068${e + 1}–${f}\u2069` : `Levels ${e + 1}–${f}`, he ? 'רק המשפחה' : 'The family only', ab ? (he ? '\u2068A\u2069 וגם \u2068B\u2069 נחשבות' : 'A and B both count') : he ? 'כל מיקום של הסוג נחשב' : 'Any position of the type counts'],
    ['free', he ? `רמה \u2068${f + 1}\u2069 ומעלה` : `Level ${f + 1} and up`, he ? 'כל פריסה' : 'Any voicing', he ? 'כל פריסה נכונה נחשבת' : 'Any correct voicing counts'],
  ];
  return (
    <div className="sv-fade" data-fade={ins.mode}>
      <p>{he ? 'איך ההנחיה מתרופפת עם הרמה' : 'How the instruction fades with the level'}</p>
      <ul>
        {rows.map(([m, a, b, c]) => (
          <li key={m} className={m === ins.mode ? 'on' : ''} data-fade-row={m}>
            <b>
              <BidiText text={a} />
            </b>
            <span>
              {b}
              <small>
                <BidiText text={c} />
              </small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Where Vocabulary opens from outside Drills (App's lick links: an assignment, a path step, today's review, a style). */
export interface VocabOpen {
  at?: Partial<VocabAt>;
  pathLevel?: number;
  wayIn?: WayIn;
  today?: boolean;
  /** Owner 2026-12-20: an Encore phrase's run (its page's Practise, Today's phrase, a teacher's phrase) starts here: the phrase's
   *  keys as one shared run. `key` = the key to start in (else the next to learn). */
  run?: { lick: string; key?: number; hand: PhraseHand; inst: LickInstrument };
}

export interface DrillsProps {
  /** SPEC-LEVEL-TEST §5.2: the level test's start per family (App's `drillStartOf(progress)`; Drills has no Progress). */
  starts: Starts;
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: the steps the level test played clean (`placedlv` ids): with `starts`, the placed
   *  steps' "Not yet checked" state (practice/unconfirmedOf.ts). */
  testClean?: readonly string[];
  /** §5.2 (rounds 7–9): Drills' own course has a finished level test (`testsDone[courseOfInstrument(ds.instrument)]`):
   *  an unplaced family gets no placement probe and starts at level 1. */
  tested?: boolean;
  /** SPEC-LICKS-IN-IMPROV §5.4: the key page's "now improvise with it" after a lick closes in the key. */
  onImproviseLick?: (l: import('../engine/licks').Lick, key: number) => void;
  /** Owner 2026-12-19: open on Improvisation › Vocabulary's licks (a lick's page, the review, a path step's level, a
   *  teacher's assignment) — licks have no screen of their own. */
  openVocab?: VocabOpen | null;
  /** Leaving Vocabulary when it was opened from outside Drills (a path step's stars). */
  onVocabBack?: (stars: number | null) => void;
  /** Vocabulary's ear challenges: a recognition result (rated events + XP). */
  onLickUsed?: (evs: VocabEvent[], xp: number) => void;
  /** The usage log and today's lick (SPEC-LICKS-IN-IMPROV). */
  vocabCtx?: () => VocabCtx;
  /** "Use it in improvisation": the chart player with the lick. */
  onVocabImprovise?: (c: MyChart) => void;
  /** "Where it sits" of a lick level. */
  lickWhereOf?: (level: number) => VocabWhere | null;
  /** The Encore tile (capture a phrase). */
  onEncore?: () => void;
  /** A captured phrase's page in Encore (My phrases). */
  onPhrase?: (id: string) => void;
  /** Vocabulary's licks are on show (the pane or one of its runs): App labels the session's takes `licks`. */
  onVocabMode?: (on: boolean) => void;
  lang: Lang;
  settings: Settings;
  onSettings: (p: Partial<Settings>) => void;
  items: Record<string, ItemState>;
  /** One take: the item's new state, its rated events and XP. */
  /** A take: its state, rating events, base XP and facts. Returns the take's stretch band (§11.3) to show in one line. */
  onTake: (state: ItemState, evs: RatingEvent[], xp: number, m?: TakeInfo) => TakeTip | void;
  onBack: () => void;
  /** Start straight in a run (path step / workout block). */
  queue?: Drill[];
  /** Called when a queued run (path / workout) ends. */
  onQueueDone?: (takes: number, clean: number) => void;
  /** Owner 2026-12-22: open straight in a step's own practice (a named gap, a plateau, the plan's exercise in its key:
   *  engine/drills/stepSession.ts), its family's coach session on that step and key; its end calls onQueueDone. */
  openStep?: StepTarget | null;
  /** The screen after this run is its result (App: drillReturn.ts endsOnItsOwn): no result page of the list's own. */
  ownEnd?: boolean;
  /** The plan sets how often an exercise is played (App: drillReturn.ts planCounts): a list of one is not stretched. */
  planCounts?: boolean;
  /** SPEC-PATH-ROLE §4: the queue is a checkpoint's technique part — every item starts at its level's target tempo. */
  atTarget?: boolean;
  /** Open on the technique level test (after Find my level). */
  startTest?: boolean;
  /** SPEC-LEVEL-TEST-ADAPTIVE §2.3: what the opened test covers (default the whole course). */
  testScope?: LtScope;
  onTestDone?: () => void;
  /** TV §4.2 step 5: the instrument test's one end call, from its unmount (complete = Done pressed; 0 takes: never). */
  onTestEnd?: (complete: boolean, counts: { takes: number; clean: number }, course: CourseId) => void;
  /** Step 6: the test screen is open (the clock books its time under kind `test`). */
  onTestActive?: (on: boolean) => void;
  /** SPEC-LEVEL-TEST §4.4–§6.1: the level test wrote its placement rows (the new progress). */
  onProgress?: (p: Progress) => void;
  /** TV §4.2.2: a custom drill's run started (true) or left (false) — its takes are a `technique-custom` session. */
  onCustomRun?: (on: boolean) => void;
  /** Open on the songbook (Practice → Songs, 0.44). */
  songs?: boolean;
  /** "Sing a song" on the songbook page. */
  onSing?: () => void;
  /** Voice is an instrument here too (owner 2026-11-08): opens vocal training. */
  onVoice?: () => void;
  /** My pieces — learn a whole piece from a score (SPEC-PIECE). */
  onPieces?: () => void;
  /**
   * BUILD-PLAN phase 2 ("one today"): today's technique block — its minutes, the minutes left in it, the local day.
   * The technique screen's "part of today's workout" runs the same cells as the workout's block.
   */
  today?: { minutes: number; left: number; day: string };
  /** Open straight in today's technique run (the workout's technique block); its end calls onQueueDone. */
  startToday?: boolean;
  /** "Part of today's workout" links to Today (SPEC-PATH-TODAY-PRACTICE §3.4). */
  onTodayScreen?: () => void;
  /** An item's state changed without a take (the coach's "ceiling for now" after a plateau, BUILD-PLAN §0.2). */
  onItem?: (state: ItemState) => void;
  /** Phase 3 (SPEC-PATH-TODAY-PRACTICE §3.1): open on a key's page (a piece's key) or a family (a path step's full
   *  practice); its Back then leaves Technique, back to where it was opened from. */
  openKey?: number | null;
  /** The rows the key page opens on (a minor piece's key: the minor rows); absent: the remembered tab. */
  openGroup?: 'major' | 'minor' | null;
  openFamily?: FamilyDef | null;
  /** SPEC-PATH-TODAY-PRACTICE §2/§3.1: the key page opened on one rung (a technique level) — its item page, lit. */
  openLevel?: string | null;
  /** The way in (the rung's main button): the path, Today, the teacher or Practice. */
  wayIn?: WayIn;
  /** "Where it sits": a technique level's path node, and the chip's tap. */
  whereOf?: (levelId: string) => WhereChip | null;
  onWhere?: () => void;
  /** §3.1: a path step's run — "the full practice of the step" (the key page with the rung lit). */
  onFullPractice?: () => void;
  /** §4.4: the step requires a channel — the run plays it that way (by ear: notation hidden; from memory: nothing shown). */
  channel?: 'ear' | 'memory';
  /** SPEC-PRACTICE-SESSION §12: open straight in a workout block's coach run (a key, an exercise, an item, a family,
   *  the warm-up), as long as the block (`walk`: cell by cell, in order); its end calls onQueueDone. */
  startCoach?: { fam: FamilyDef; minutes: number; walk?: boolean; startStep?: string; /** A teacher's timed assignment: its end page waits for the player (no auto-advance). */ assign?: boolean; /** The teacher's note on the assignment: shown on the session's start page and under the coach's line. */ note?: string | null; /** The teacher's "exactly this exercise": the click stays on every beat. */ exact?: boolean; /** A family block asks the offer gate for its level (the improvisation stages). */ gate?: true; /** The block's key for the day (the session and the block): stopped, it continues there. */ resumeKey?: string } | null;
  /** §12 "Practise this · N min": today's focus for the active course, and the session starts. */
  onPractiseThis?: (t: FocusTarget) => void;
  /** The session's length the action names (the daily length). */
  practiseMin?: number;
  /** Owner 2026-11-25: a daily-session block's list run — its place (and the list itself) kept for the day under this key. */
  queueKey?: string | null;
  /** SPEC-DIAGNOSTIC-FEEDBACK §5.3 / §5.5: a void, a sounding without a take, the looked mark (the store writes them). */
  onDiag?: (op: DiagOp) => void;
  /** SPEC-REPERTOIRE-READING §2.9 (c): the drill levels used in the learner's pieces in progress (level id → piece title). */
  pieceLevels?: Map<string, string> | null;
  /** SKILLS-FIX §1.4 (K7): one step of a promotion round (the queue's one item): one take at the runner's tempo with its
   *  writer opts (no rubato, no Again), reported at once, one short line, then `onNext`. */
  round?: RoundTakeStep | null;
  /** SKILLS-FIX §1.5 rule 1 (K7): a By key / By topic session start asks for the session's round first (App's
   *  `roundFirst`): a served round opens with its brief, then `start` runs; none: `start` at once. A run resumed in its
   *  session (RESUME_POLICY) is no session start: it continues without asking. */
  roundGate?: (module: 'by-key' | 'by-topic' | 'licks', start: () => void, o?: { family?: string; keyName?: string }) => void;
}

/** SKILLS-FIX §1.4 (K7): a promotion round's step as the take screen plays it (App's round host, roundRun.ts). */
export interface RoundTakeStep {
  kind: 'warm' | 'take' | 'lead-in';
  /** The step's tempo (the warm-up's `warmUnder`, the counted take's target); null = the item's target. */
  bpm: number | null;
  /** The writer opts (`kind: 'warm'` / `coldOk` + `round: rid`; none for a fresh item: its salted take is the round). */
  opts: { kind?: 'warm'; coldOk?: true; round?: string };
  /** The run header's line ("Light warm-up", "Check 2 of 3"); empty = the item's own round title. */
  label: string;
  /** The take as written: its verdict, the item's new state and its time (ms). */
  onTake: (verdict: TakeMetrics['verdict'], st: ItemState, at: number, meas?: RoundMeas) => void;
  /** After the one short line: the next step. */
  onNext: () => void;
  /** Owner 2026-12-20: a folded round's line on the take's brief ("These first takes are your Level 3 check"). */
  note?: { en: string; he: string };
}

/** The run header's details line ("I–IV–I6/4–V7–I · root on top · HT"): each part keeps together and moves to the next
 *  line whole (2026-12-11 screenshot review: at 320 px the chord chain broke inside itself and, in Hebrew, its pieces
 *  changed sides); a part wider than the line still wraps inside itself (studio-screens.css .st-part). */
function RunSub({ text }: { text: string }) {
  const parts = text.split(' · ');
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="st-part">
            {/[֐-׿]/.test(p) ? <BidiText text={p} /> : <bdi dir="ltr">{p.replace(/[⁦⁧⁨⁩]/g, '')}</bdi>}
            {i < parts.length - 1 && ' ·'}
          </span>
        </Fragment>
      ))}
    </>
  );
}

/** Owner 2026-12-10 (jump between axes): the small text button on a By key session ("All 12 keys" → By topic) and on a
 *  By topic session ("Only in G major" → By key); `can`: the take has a place on the other axis. `label` is the full
 *  meaning (tooltip, screen reader); `short(t)` the button's own words (design review 2026-12-10: an unlabelled squiggle
 *  icon said nothing) — the Hebrew key's Latin letters in isolates (isoLatin, drawn by BidiText). */
type DrillJump = { kind: 'topic' | 'key'; label: { en: string; he: string }; short: (t: CoachTake | null) => { en: string; he: string }; can: (t: CoachTake | null) => boolean; go: (t: CoachTake | null) => void };
const JUMP_LABEL = {
  topic: { en: 'This exercise in all 12 keys', he: 'התרגיל הזה בכל 12 הסולמות' },
  key: { en: 'More in this key', he: 'עוד בסולם הזה' },
} as const;

type View = { k: 'test'; /** §2.3: an area or sub-area test (the level card's Level check). */ scope?: LtScope; /** SPEC-CONTENT-PREREQ B (mockup frame 7): started from an offer that already said what the test is — the first probe at once. */ begin?: true } | { k: 'hub' } | { k: 'songs' } | { k: 'family'; f: FamilyDef; /** A By topic row (SPEC-PRACTICE-BY-SUBAREA §2): `f` holds only its steps, under its name. */ row?: string; /** The row's sub-area: its name and its marks then (subMarks.ts: the step list's bands and "above your level"). */ sub?: { name: { en: string; he: string }; marks: SubMarks | null } } | { k: 'run'; queue: Drill[]; i: number; from: View; /** The practice coach on this family (coach.ts). */ coach?: FamilyDef; /** The coach over a key's ladder (no placement probe). */ ladder?: boolean; /** §12: a workout block's coach run — its minutes, and walked step by step in order. */ block?: { minutes: number; walk?: boolean; assign?: boolean; note?: string; exact?: boolean; gate?: true }; /** Today's technique plan (walked cell by cell, resumed where it stopped, as long as the block). */ today?: { at: number; minutes: number }; /** Owner 2026-11-25: the run's key for the day (storage/coachRun.ts) — stopped, it continues there. */ rk?: string; /** Reopened after a reload: `coach` is the saved ladder (Start over builds it afresh). */ reopened?: boolean; /** Owner 2026-12-10 (jump between axes): the session this run was jumped to from (its run key, saved where it stopped) — the "Back to …" chip resumes it. */ back?: RunBack; /** By topic opened from a key session, or a step's own session: the run starts in that key. */ startKey?: number; /** Owner 2026-12-22: a step's own session (stepSession.ts): the step and its exercise it starts on. */ startStep?: string; startSpec?: number; /** When a step's session was opened: the same one opened again (its end page's "Still left") starts afresh. */ openedAt?: number; /** Opened from outside Drills: its end and its Back leave Drills, to where it was opened (App's drillReturn.ts). */ ext?: true; /** Owner 2026-12-19: a run of Improvisation › Vocabulary's licks (their ids, a review, by ear): its end books the lick review. */ vocab?: VocabRun } | { k: 'vocab'; at: VocabAt; /** Opened from outside Drills (Back leaves Drills). */ ext?: boolean } | { k: 'settings' } | { k: 'calib' } | { k: 'creator'; edit?: CustomDrill } | { k: 'kit'; then?: 'test'; start?: KitKind } | { k: 'keypage'; root: number; /** SPEC-PATH-TODAY-PRACTICE §2: the rung's item page lit on the key page, and how it was reached. */ rung?: { id: string; wayIn: WayIn }; /** Where Back goes (a family's level row, Today's cells). */ from?: View };

/**
 * L-024: a key page's rows are still being built (in slices, keyIndexStore.ts): how far the build is, as a bar and a
 * percent; the 12 keys and the key's practice never wait for it. Only this line follows the progress (the screen itself renders once, when it is done).
 */
function KeysLoading({ lang, k }: { lang: Lang; k: string | null }) {
  const pct = useSyncExternalStore(subscribeKeyIndex, () => keyIndexState(k)?.pct ?? 0);
  const label = lang === 'he' ? 'מכינים את רשימת התרגילים' : 'Getting the list of exercises ready';
  return (
    <div className="keys-loading" role="status" data-keys-loading="1" data-keys-pct={pct}>
      <div className="keys-loading-l">
        <span>{label}</span>
        <span className="keys-loading-pct" dir="ltr">{pct}%</span>
      </div>
      <Bar value={pct / 100} label={label} />
    </div>
  );
}

/** Drills, with the chord chart's switches remembered on this device (ChartPrefs). */
export function Drills(props: DrillsProps) {
  return (
    <ChartPrefsProvider settings={props.settings} onSettings={props.onSettings} items={props.items}>
      <DrillsScreen {...props} />
    </ChartPrefsProvider>
  );
}
function DrillsScreen({ starts, testClean, tested = false, lang, settings, onSettings, items, onTake, onBack, queue, onQueueDone, startTest, testScope, onTestDone, onTestEnd, onTestActive, onProgress, onCustomRun, songs, onSing, onVoice, onPieces, atTarget, today, startToday, onItem, openKey, openGroup, openFamily, onTodayScreen, openLevel, wayIn, whereOf, onWhere, onFullPractice, channel, onImproviseLick, startCoach, onPractiseThis, practiseMin, queueKey: queueKeyIn, onDiag, pieceLevels, round, roundGate, openVocab, onVocabBack, onLickUsed, vocabCtx, onVocabImprovise, lickWhereOf, onEncore, onPhrase, onVocabMode, openStep: openStepIn, ownEnd, planCounts }: DrillsProps) {
  /** §1.5 rule 1: a session start through the round gate (no gate, or a run resumed in its session: at once). */
  const gateRound = (m: 'by-key' | 'by-topic' | 'licks', resumed: boolean, start: () => void, o?: { family?: string; keyName?: string }) => (roundGate && !resumed ? roundGate(m, start, o) : start());
  const tx = T[lang];
  const ds = drillSettingsOf(settings);
  const inst = ds.instrument ?? 'piano';
  /** Today's technique run (one source for the workout block and the technique screen's button). */
  const todayView = (tt: TodayTech | null, from: View): View | null =>
    tt && tt.plan.length && today ? { k: 'run', queue: [], i: 0, from, coach: planFamily(tt.plan, { en: "Today's drills", he: 'התרגילים של היום' }, tt.reserve), ladder: true, today: { at: tt.at, minutes: today.left >= 2 ? Math.round(today.left) : today.minutes }, rk: `today:${inst}` } : null;
  // the level test runner's progress line, shown as the header's subtitle (mockup head)
  const [ltHead, setLtHead] = useState<string | null>(null);
  // §2.3: the scope sheet (opened from a level's check), the tapped area preselected
  const [ltSheet, setLtSheet] = useState<{ area: string; level: number | null } | null>(null);
  /** An Encore phrase's run as a Drills run (owner 2026-12-20): its keys in the plan's order, each taken by the shared take. */
  const phraseRunView = (r: NonNullable<VocabOpen['run']>): View | null => {
    const l = lickById(r.lick, settings.lickBook?.own ?? []);
    if (!l) return null;
    const queue = phraseRun(l, items, r.inst, r.hand, r.key);
    return { k: 'run', queue, i: 0, from: { k: 'vocab', at: { tab: 'phrases' }, ext: true }, vocab: { queue, ids: [l.id], title: l.name[lang], phrase: { id: l.id, hand: r.hand, inst: r.inst } } };
  };
  /** Owner 2026-12-22: a step's own practice — the coach session of its family (By topic's: its tempo climb, its end page)
   *  started on that step in that key. A step the coach cannot run (call and response, a sung or written one): its
   *  exercises in that key as a list. null = the step offers nothing there. */
  const stepView = (t: StepTarget, from: View, ext?: true): View | null => {
    const f0 = familiesOf(inst).find((x) => x.levels.some((l) => l.id === t.levelId));
    const st = stepStart(f0?.levels.find((l) => l.id === t.levelId), t, ds.keyOrder);
    if (!f0 || !st) return null;
    const d = st.drills[0];
    if (!coachable(f0, ds.keyOrder) || d.sung || d.write || d.listen) return { k: 'run', queue: st.drills, i: 0, from, ...(ext ? { ext } : {}) };
    // the learner's own tracks, as the family's row in By topic (the named step always stays)
    const mine = hasTracks(drillCourseOf(ds.instrument)) ? tracksOf(settings, drillCourseOf(ds.instrument)).tracks : undefined;
    const levels = levelsInTracks(f0.levels, mine, new Set([...keptSteps(items, mine, ds.keyOrder), t.levelId]));
    return { k: 'run', queue: [], i: 0, from, coach: { ...f0, levels }, rk: stepRunKey(inst, f0.id, st), startKey: st.key, startStep: st.levelId, startSpec: st.spec, openedAt: Date.now(), ...(ext ? { ext } : {}) };
  };
  const [view, setViewNow] = useState<View>(() =>
    openStepIn
      ? (stepView(openStepIn, { k: 'hub' }, true) ?? { k: 'hub' })
      : startCoach
      ? { k: 'run', queue: [], i: 0, from: { k: 'hub' }, coach: startCoach.fam, ladder: true, block: { minutes: startCoach.minutes, ...(startCoach.walk ? { walk: true } : {}), ...(startCoach.assign ? { assign: true, ...(startCoach.note ? { note: startCoach.note } : {}) } : {}), ...(startCoach.exact ? { exact: true } : {}), ...(startCoach.gate ? { gate: true as const } : {}) }, ...(startCoach.startStep ? { startStep: startCoach.startStep } : {}), ...(startCoach.resumeKey ? { rk: startCoach.resumeKey } : {}) }
      : startTest
      ? ds.instrument === 'drums' && !settings.drumKit?.done
        ? { k: 'kit' }
        : { k: 'test' }
      : startToday && today
        ? (todayView(todayTech({ settings, starts, ds, items, minutes: today.minutes, day: today.day }), { k: 'hub' }) ?? (queue?.length ? { k: 'run', queue, i: 0, from: { k: 'hub' } } : { k: 'hub' }))
        : queue?.length
          ? { k: 'run', queue, i: 0, from: { k: 'hub' } }
          : openVocab?.run
            ? (phraseRunView(openVocab.run) ?? { k: 'hub' })
          : openVocab
            ? { k: 'vocab', at: { tab: openVocab.today ? 'review' : 'all', ...openVocab.at }, ext: true }
          : songs
            ? { k: 'songs' }
            : typeof openKey === 'number'
              ? { k: 'keypage', root: ((openKey % 12) + 12) % 12, ...(openLevel ? { rung: { id: openLevel, wayIn: wayIn ?? 'practice' } } : {}) }
              : openFamily
                ? { k: 'family', f: openFamily }
                : (reopenRun() ?? { k: 'hub' }),
  );
  // Owner 2026-12-05 ("after choosing the scale I had to scroll UP to find Start"): a new screen of Drills opens at its
  // top — a key picked low in the key grid opened its key page scrolled half-way, its Practise button out of sight. Back
  // to the hub lands where the hub was left.
  const viewScroll = useRef<{ k: View['k']; hubY: number; y: number }>({ k: view.k, hubY: 0, y: 0 });
  // (where the page stood is read as the screen is left: once the next one is drawn, a shorter page has moved it)
  const setView = (v: View) => ((viewScroll.current.y = window.scrollY), setViewNow(v));
  // Owner 2026-12-19: a Vocabulary run's takes per lick (clean or not), for its end (the lick review, vocabRunEnd)
  const vocabTakes = useRef<Record<string, boolean>>({});
  // an Encore phrase's run books through phraseTake: the latest book (several takes can follow before the settings come back)
  const phraseBook = useRef<LickBook | undefined>(settings.lickBook);
  useEffect(() => {
    phraseBook.current = settings.lickBook;
  }, [settings.lickBook]);
  const phraseSession = useRef(Date.now().toString(36));
  // the improvisation transcript's Send to Encore: the phrase into the book (the one phrase-book hook, as in Play-along)
  const txPhrases = usePhraseBook(settings.lickBook, onSettings, phraseBook);
  const phraseIdx = useRef(0);
  const vocabOn = view.k === 'vocab' || (view.k === 'run' && !!view.vocab);
  useEffect(() => void onVocabMode?.(vocabOn), [vocabOn]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const was = viewScroll.current;
    if (was.k === 'hub' && view.k !== 'hub') was.hubY = was.y;
    const y = view.k === 'hub' && was.k !== 'hub' ? was.hubY : view.k === 'hub' ? null : 0;
    was.k = view.k;
    if (y !== null) window.scrollTo(0, y);
  }, [view]);
  // TV §4.2.2: playing a custom drill (DrillCreator's Try, the hub's custom list) is a session start of its own label
  const customRun = view.k === 'run' && view.queue.length > 0 && view.queue.every((d) => d.spec.family === 'custom');
  const customCb = useRef(onCustomRun);
  customCb.current = onCustomRun;
  useEffect(() => {
    customCb.current?.(customRun);
  }, [customRun]);
  const opened = typeof openKey === 'number' || !!openFamily;
  // SPEC-PRESENTATION-MODES PM8: the weekly channel mix is gone (the take's mode comes from the one picker); a run passes
  // only the day and a channel a step or an assignment requires.
  const chDay = today?.day ?? localDayOf();
  const chan: RunChan = { day: chDay, ...(channel ? { force: channel } : {}) };
  // Learner rate (2026-12-08, second-order adaptation): the coach's skill area's pace from the items' own evidence
  // (mastery/rateEvents.ts: cold gain, acquisition, retention), joined into the synced book once per run. Above 1 it
  // moves only the structure (drillKnobs); with no evidence it is 1 - today's coach exactly. Nothing new is shown.
  const rateFam = view.k === 'run' && view.coach ? (view.coach.levels[0]?.specs[0]?.family ?? view.coach.id) : null;
  const rate = useMemo(() => (rateFam ? drillPaceOf(settings.learnerRates, items, `drill:${itemAreaOf({ family: rateFam as FamilyId, itemId: '' })}`, chDay, (st) => itemAreaOf(st)) : null), [rateFam, chDay]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (rate && rate.book !== settings.learnerRates) onSettings({ learnerRates: rate.book });
  }, [rate]); // eslint-disable-line react-hooks/exhaustive-deps
  const sight = useMemo(() => {
    const inst = ds.instrument ?? 'piano';
    return sightForToday(settings.sightDose, { instrument: inst, items, order: ds.keyOrder, start: starts[READING_FAMILY[inst]], tier: readingTierOf(courseOfInstrument(inst), items), key: inst === 'drums' ? null : ((k) => (k ? improvRootOf(k) : null))(dayKeyIfKept(inst)), day: chDay, ...readingStep(activeSteps(settings.planStep, courseOfInstrument(inst), items, Date.now())) });
  }, [settings.sightDose, items, ds.instrument, ds.keyOrder, chDay, starts]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (sight?.keep) onSettings({ sightDose: sight.keep });
  }, [sight?.keep?.day, sight?.drill.itemId]); // eslint-disable-line react-hooks/exhaustive-deps
  // SPEC-REPERTOIRE-READING §3.1 source 2 (P5): a page of a library piece never opened, at the learner's reading level
  // (one above every third day), read at sight — real music, a fresh reading attempt of the secondary pool
  const [openedLib, setOpenedLib] = useState<ReadonlySet<string> | null>(null);
  useEffect(() => {
    let live = true;
    void loadStoredPieces().then((ps) => live && setOpenedLib(new Set(ps.map((x) => x.libId).filter((x): x is string => !!x)))).catch(() => live && setOpenedLib(new Set()));
    return () => void (live = false);
  }, []);
  const excerpt = useMemo(() => {
    const inst = ds.instrument ?? 'piano';
    if ((inst !== 'piano' && inst !== 'guitar') || !openedLib) return null;
    const tier = readingArea(courseOfInstrument(inst), { items })?.level ?? 0;
    const played = new Set(Object.keys(items).filter((k) => (items[k]?.takes ?? 0) > 0));
    return pickExcerpt({ inst, tier, library: LIBRARY, opened: openedLib, played, day: chDay });
  }, [items, ds.instrument, chDay, openedLib]);
  const openExcerpt = async () => {
    if (!excerpt) return;
    const inst = excerpt.item.instrument === 'guitar' ? 'guitar' : 'piano';
    try {
      const p = await loadLibraryPiece(excerpt.item, lang === 'he' ? 'he' : 'en');
      setView({ k: 'run', queue: [excerptDrill(p, excerpt, inst, pieceInstrument(inst).drill)], i: 0, from: { k: 'hub' } });
    } catch {
      /* the score didn't load: the button stays */
    }
  };

  // A 5- / 6-string or drop-D bass (Settings → tuning): the bass-course drills are placed on that neck.
  // B12 (0.64): the bass has its own tuning setting (Settings → bassTuning), apart from the guitar's.
  const bassTuning = bassTuningOf(settings);
  const runQueue = useMemo(() => (view.k === 'run' ? withBassTuning(view.queue, bassTuning) : []), [view, bassTuning]);
  /** The item the run is on now (DrillRun reports it), for the header; reset with every new run. */
  const [runIdx, setRunIdx] = useState<number | null>(null);
  const [coachTitle, setCoachTitle] = useState<{ t: string; id?: string; sig?: ExerciseSig } | null>(null);
  /** SPEC-PRESENTATION-MODES (mockup choice 1): the running take's mode, for the header's mode word. */
  const [runMode, setRunMode] = useState<Mode | 'name' | null>(null);
  // SPEC-COACH-2 §1/§5: the player's technique tier from the core skills (scales, arpeggios) — it sets the timing
  // tolerance of every take and tells the coach the player is past the basics.
  // Practice by key (SPEC-PRACTICE-KEYS): the view and the scale-family tab, remembered on this device.
  const [pView, setPViewState] = useState<PracticeView>(() => lsGet('toneturn.practiceView') === 'key' ? 'key' : 'topic');
  const setPView = (v: PracticeView) => (setPViewState(v), lsSet('toneturn.practiceView', v));
  // Drills perf (cold open): before the plan is ready, on the hub by topic nothing shown reads the tier, so it waits for
  // the slices below (exact, read level by level: tierJob). Review 1 (B1): once the plan is ready, and on every other
  // view, it is read at once for the snapshot on screen — the matrix, today's plan and the "new exercises" note are only
  // built after the plan is ready, so never from a provisional tier (a snapshot from a cloud sync is read afresh).
  const [planReady, setPlanReady] = useState(false);
  type TierRead = { items: Record<string, ItemState>; inst: DrillSettings['instrument']; order: DrillSettings['keyOrder']; tier: number };
  const [tierJob, setTierJob] = useState<TierRead | null>(null);
  // review 2 (N-c, N-d): the last tier read at once on any view is kept too, so the hub (back from a page) and the run
  // view (a tap on the hub) reuse whichever exact reading of this snapshot exists
  const tierRead = useRef<TierRead | null>(null);
  const sameRead = (r: TierRead | null): r is TierRead => !!r && r.items === items && r.inst === ds.instrument && r.order === ds.keyOrder;
  const tierKnown = sameRead(tierJob) || sameRead(tierRead.current);
  const tierCold = provisionalTier({ planReady, hub: view.k === 'hub', keyView: pView === 'key', known: tierKnown });
  const techTier = useMemo(() => {
    if (tierCold) return -1;
    if (sameRead(tierJob)) return tierJob.tier;
    if (sameRead(tierRead.current)) return tierRead.current.tier;
    const tier = coreTier(ds.instrument, ds.keyOrder, items);
    tierRead.current = { items, inst: ds.instrument, order: ds.keyOrder, tier };
    return tier;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ds.instrument, ds.keyOrder, items, tierCold, tierJob]);
  const [kGroup, setKGroupState] = useState<FacetGroup>(() => (typeof openKey === 'number' && openGroup ? openGroup : (lsGet('toneturn.keyGroup') as FacetGroup | null) ?? 'major'));
  const setKGroup = (g: FacetGroup) => (setKGroupState(g), lsSet('toneturn.keyGroup', g));
  // the advanced tabs (melodic / harmonic-minor modes) for a player past the basics: the course answers or the level test
  const keysAdvanced = coachBackground(settings, ds, 'scales', -1, starts).skilled || Object.values(starts).some((x) => (x ?? 1) > 1);
  // SPEC-DAILY-WORKOUT: the key × exercise matrix (piano; phase 7: guitar and bass too), its summary and the projection at the player's minutes a day
  // SPEC-KEY-SESSION-2 §4.1: unmeasured — the self-report / level test (new T0, a bit T2, well T4)
  const matrixTier = matrixTierFrom(techTier, settings, ds, starts);
  // Owner 2026-12-06 (L-153: a ±35 ms take at ♩88 with every head green failed as "Not yet"): before any measured tier the
  // takes are graded by the starting tier (the course answers / level test, else T0) — never by the tempo band's limits,
  // which held a beginner to tighter timing than the top tier's (30 ms SD and 5 % IOI spread at any slow tempo).
  // (never by a placement above a measured tier: the grading rule reads the measured tier once there is one, as before)
  const gradeTier = techTier >= 0 ? techTier : matrixTier;
  useEffect(() => setGradeTier(gradeTier), [gradeTier]);
  // Phase 2: the hub's "part of today's workout" shows today's cells too — built a moment after the hub paints (planReady)
  // the matrix's options (block G (phase 4): the lick pool's licks are rungs of every key, piano)
  const matrixMi = matrixInst(ds.instrument);
  const matrixOptsOf = () => (matrixMi ? { jazz: inJazz(settings, courseOfInstrument(ds.instrument)), instrument: matrixMi, ...(matrixMi === 'piano' ? { licks: lickPool(items, settings.lickBook), gates: pianoGatesOf(settings, ds, items, starts) } : {}), tracks: planRecordOf(settings, courseOfInstrument(ds.instrument)) } : null);
  const onHub = view.k === 'hub';
  useEffect(() => {
    // Drills perf (cold open): after the hub paints, between frames: the tier (the core levels, read level by level),
    // the lick pool, then the matrix's shape (every key's rungs and their drills); then the plan is ready (a warm
    // session: at once). Review 1 (S1): only while the hub is open — left, the job stops; back, it goes on from there.
    if (planReady || !onHub) return;
    if (!matrixMi) {
      const id = window.setTimeout(() => setPlanReady(true), 30);
      return () => window.clearTimeout(id);
    }
    const inst = ds.instrument;
    const order = ds.keyOrder;
    const snap = items;
    function* steps(): Generator<() => void> {
      let tier = -1;
      yield* coreTierJob(inst, order, snap, (t) => {
        tier = t;
        setTierJob({ items: snap, inst, order, tier: t });
      });
      let opts: ReturnType<typeof matrixOptsOf> = null;
      let at = 0;
      if (matrixMi === 'piano') yield* lineLicksSteps();
      yield () => void (opts = matrixOptsOf());
      yield () => void (at = matrixTierFrom(tier, settings, ds, starts));
      if (opts) yield* matrixShapeSteps(familiesOf(matrixMi!), at, opts);
    }
    const job = runSliced(steps(), () => setPlanReady(true), { sliceMs: 16 });
    return () => job.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onHub, planReady]);
  const keyMatrixSum = useMemo(() => {
    // built only when the key screen, a key page or (with a technique block today) the hub is open (the first build
    // takes a moment; later ones are cheap)
    const mi = matrixMi;
    if (!mi || !(pView === 'key' || view.k === 'keypage' || (planReady && !!today && view.k === 'hub'))) return null;
    const cells = keyMatrix(familiesOf(mi), matrixTier, items, { ...matrixOptsOf()!, ...(today ? { day: today.day } : {}) });
    return { ...matrixSummary(cells), cellsList: cells };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, matrixTier, ds.instrument, settings.lickBook, settings.styleFocus, settings.courseTracks, pView, view.k, today?.day, planReady]);
  // SPEC-LEVEL-TEST-ADAPTIVE §6.6: the placed steps' states ("Placed" / "Not yet checked") on this instrument
  // (the matrix instruments: piano, guitar, bass — the levels the level test places)
  const uc = useMemo(() => (matrixMi ? unconfirmedOf({ inst: matrixMi, starts, items, order: ds.keyOrder, mic: !settings.midiInput, ...(testClean ? { testClean } : {}) }) : null), [matrixMi, starts, items, ds.keyOrder, testClean, settings.midiInput]);
  const miniGate = useMiniGate(); // SPEC-LESSONS-PASS R1: the one lesson gate (App)
  // SPEC-DAILY-WORKOUT §5: "+N new exercises opened" when the tier rose (kept per instrument, shown for 3 days)
  const gainedCells = useMemo(() => {
    const mi = matrixInst(ds.instrument);
    return mi && keyMatrixSum ? noteMatrixSeen(mi, matrixTier, keyMatrixSum.cellsList.filter((c) => c.tier !== 'exposure').length, chDay) : 0;
  }, [keyMatrixSum, matrixTier, ds.instrument, chDay]);
  // The order of the rest of today's cells (the player's view, remembered): one plan with the workout's block.
  const [mv, setMvState] = useState<MatrixView>(readMatrixView);
  const setMv = (v: MatrixView) => (saveMatrixView(v), setMvState(v));
  const todayPlan = useMemo(
    () => (keyMatrixSum && today ? todayTech({ settings, starts, ds, items, minutes: today.minutes, day: today.day, cells: keyMatrixSum.cellsList }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [keyMatrixSum, today?.minutes, today?.day, mv],
  );
  /**
   * §3.4: today's technique levels for the marks in the topic view (the families and their levels) — the same plan as
   * the workout's technique block (built once per day and minutes; the takes of the day don't move the marks).
   */
  const hubMatrix = view.k === 'hub' && !!matrixInst(ds.instrument);
  const todayTopicLevels = useMemo(() => {
    if (!today || pView !== 'topic' || (view.k !== 'hub' && view.k !== 'family')) return null;
    // Drills perf (2026-12-04): on the hub the marks come with the matrix built a moment after the hub paints (the same
    // cells todayTech would build: tier, jazz, licks, day and focus as above) — no second matrix on the first render
    if (hubMatrix && !keyMatrixSum) return null;
    const tt = todayTech({ settings, starts, ds, items, minutes: today.minutes, day: today.day, ...(hubMatrix && keyMatrixSum ? { cells: keyMatrixSum.cellsList } : {}) });
    return tt ? new Set(tt.plan.map((p) => p.cell.level.id)) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today?.day, today?.minutes, pView, view.k, ds.instrument, hubMatrix && !!keyMatrixSum]);
  // §5.1: the levels the teacher assigned (the marks)
  const assignedLv = assignedKeys(useMyAssigns());
  /** Today's items (the marks in the key grid and on the key page). */
  const todayMarks = useMemo(() => {
    if (!todayPlan) return null;
    const byKey = new Map<string, number>();
    for (const p of todayPlan.plan) byKey.set(`${p.cell.group}-${p.cell.root}`, (byKey.get(`${p.cell.group}-${p.cell.root}`) ?? 0) + 1);
    const ids = new Set(todayPlan.plan.flatMap((p) => p.cell.level.specs.flatMap((_, k) => specDrills(p.cell.level, k, ds.keyOrder).map((d) => d.itemId))));
    return { byKey, ids };
  }, [todayPlan, ds.keyOrder]);
  // L-024 (acceptance 2026-12-08, follow-up 2026-12-09): the key pages come from one shared job (keyIndexStore.ts) —
  // started in idle time after the app starts, read from the device's save, else built in slices and saved — never on
  // one blocked main thread (13 s cold on the piano: "By key" froze the app). Asked for on the hub and the key pages
  // (urgently while By key shows), never during a run; leaving the screen never throws the progress away.
  const keyIdxKey = keyIndexKey(ds, bassTuning);
  const keyIdxShown = pView === 'key' || view.k === 'keypage';
  const keyIdxWanted = !!keyIdxKey && (view.k === 'hub' || view.k === 'keypage');
  useEffect(() => {
    if (keyIdxWanted && keyIdxKey) ensureKeyIndex(keyIdxKey, { fams: () => shownFamilies({ ...ds, bassTuning }), order: ds.keyOrder }, keyIdxShown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyIdxKey, keyIdxWanted, keyIdxShown]);
  const keyIdxBuilt = useSyncExternalStore(subscribeKeyIndex, () => keyIndexState(keyIdxKey)?.idx ?? null);
  // owner 2026-12-19: the learner's own tracks decide the key pages too (keyIndex.ts narrowKeyIndex, the rule of By topic)
  const ownTracks = hasTracks(drillCourseOf(ds.instrument)) ? tracksOf(settings, drillCourseOf(ds.instrument)).tracks : undefined;
  const keyIdx: KeyIndex | null = keyIdxKey && keyIdxShown ? narrowKeyIndex(keyIdxBuilt, ownTracks, keptSteps(items, ownTracks, ds.keyOrder)) : null;
  const keyIdxLoading = !!keyIdxKey && !keyIdx && keyIdxShown;
  // a layout effect: the reset runs before the run's own effects report the item (a resumed list run's title, the coach's)
  useLayoutEffect(() => (setRunIdx(null), setCoachTitle(null)), [view]);
  /** A run's ladder built afresh from its key (a run reopened after a reload: Start over, or a save no longer playable). */
  const rebuildCoach = (rk: string): FamilyDef | null => {
    const [kind, ri, a, b] = rk.split(':');
    const mi = ri === 'piano' || ri === 'guitar' || ri === 'bass' ? ri : null;
    try {
      if (kind === 'fam') {
        const f = familiesOf(ds.instrument ?? 'piano').find((x) => x.id === (a === LH_COMP_ROW ? 'k-istage' : a));
        return f ? (a === LH_COMP_ROW ? soloCompFamily(f) : f) : null;
      }
      if (kind === 'key' && mi && (a === 'major' || a === 'minor')) return keySessionLadder(familiesOf(mi), Number(b), a, matrixTier, items, { jazz: inJazz(settings, courseOfInstrument(ds.instrument)), instrument: mi, ...(mi === 'piano' ? { licks: lickPool(items, settings.lickBook), gates: pianoGatesOf(settings, ds, items, starts) } : {}), tracks: planRecordOf(settings, courseOfInstrument(ds.instrument)), keyRound: ds.keyRound, keyLead: ds.keyLead, closerN: ds.keyCloser?.n ?? 0, ...(uc?.covers.size ? { unconfirmed: uc.covers } : {}) });
      if (kind === 'today' && today) {
        const v = todayView(todayTech({ settings, starts, ds, items, minutes: today.minutes, day: today.day }), { k: 'hub' });
        return v && v.k === 'run' ? (v.coach ?? null) : null;
      }
    } catch {
      return null;
    }
    return null;
  };
  // Owner 2026-11-25: the practice run open on this screen is remembered for the day — a reload lands back on it (its intro
  // says "Continue where you stopped"); leaving it, or the screen, forgets it. A run of today's session reopens through the
  // session (App: a reload goes to its run screen).
  useEffect(() => {
    // a run opened by the session (a block, today's technique from Today) reopens through the session; today's technique
    // opened here reopens here
    if (view.k === 'run' && view.coach && view.rk) saveOpenRun({ key: view.rk, ...(view.ladder ? { ladder: true } : {}), ...(view.block || (view.today && startToday) ? { session: true } : view.today ? { today: true } : {}), ...(view.from.k === 'keypage' ? { backKey: view.from.root } : {}), ...(view.back ? { back: view.back } : {}), ...(view.startKey !== undefined ? { startKey: view.startKey } : {}), ...(view.startStep ? { startStep: view.startStep, startSpec: view.startSpec } : {}) });
    else clearOpenRun();
  }, [view]);
  useEffect(() => () => clearOpenRun(), []);
  const modeW = view.k === 'run' && runMode ? <ModeWord mode={runMode} lang={lang} /> : null;
  // SPEC-EXERCISE-GLYPHS: the run's header says what to play in glyphs beside the key; its details keep only what no glyph says
  const headItem = view.k === 'run' ? (runQueue[runIdx ?? view.i] ?? view.queue[view.i]) : undefined;
  const headSig = view.k === 'run' ? ((view.coach || coachTitle?.id === headItem?.itemId ? coachTitle?.sig : undefined) ?? headItem?.sig) : undefined;
  const headRest = (title: string): string => title.split(' · ').slice(1).filter((p) => !headSig || !sigSays(headSig, p)).join(' · ');
  const head = (title: React.ReactNode, back: () => void, spark?: React.ReactNode) => (
    <header className="screen-head">
      <IconButton icon={<Icon k="back" />} label={aria('back', lang)} onClick={back} />
      <h1 title={typeof title === 'string' ? plainText(title) : undefined}>{view.k === 'run' && typeof title === 'string' && title.includes(' · ') ? (<><span className="st-title fit-title" data-title-len={titleLen(title.slice(0, title.indexOf(' · ')), RUN_TITLE_STEPS)}><BidiText text={title.slice(0, title.indexOf(' · '))} /></span>{(headRest(title) || modeW) && <small className="st-sub">{headRest(title) && <RunSub text={headRest(title)} />}{modeW && <span className="mode-word-tail">{modeW}</span>}</small>}</>) : view.k === 'run' && typeof title === 'string' ? (
        // one-screen fit: a run title with no subtitle is clamped to two lines too (the h1 is a flex column in the studio
        // look, so the h1's own line clamp never held — k-sharm-41's four-line name took 129 px at 320×720)
        <><span className="st-title fit-title" data-title-len={titleLen(title, RUN_TITLE_STEPS)}><BidiText text={title} /></span>{modeW && <small className="st-sub">{modeW}</small>}</>
      ) : typeof title === 'string' ? <BidiText text={title} /> : title}</h1>
      <ExerciseSignature sig={headSig} lang={lang} size="take" />
      {spark}
      {/* L-147 (acceptance 2026-12-08): reading mode at the top of a practice run, as in lessons and games */}
      {view.k === 'run' && <TalkToggle compact lang={lang === 'he' ? 'he' : 'en'} />}
      {settings.midiInput && settings.activeCourse !== 'drums' && <KeysSoundButton on={settings.midiSound !== false} toggle={() => onSettings({ midiSound: settings.midiSound === false, midiSoundAsked: true })} lang={lang === 'he' ? 'he' : 'en'} />}
      <ReportButton />
    </header>
  );
  const setDs = (p: Partial<DrillSettings>) => onSettings({ drills: { ...ds, ...p } });
  // SPEC-PRACTICE-BY-SUBAREA §3.4 (B3): a key session that opens a new key round stores the round's start in the drills
  // settings (synced: a reload or another device keeps the round). A resumed run never moves a newer start back.
  const runRound = view.k === 'run' ? view.coach?.keyRound : undefined;
  useEffect(() => {
    if (!runRound?.fresh) return;
    const cur = ds.keyRound?.[runRound.key];
    if (cur !== undefined && cur >= runRound.start) return;
    setDs({ keyRound: withKeyRound(ds.keyRound, runRound) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runRound?.key, runRound?.start, runRound?.fresh]);
  // Owner 2026-12-10 (jump between axes): a By key session (rk key:…) offers its exercise in all 12 keys (By topic, that
  // key first); a By topic run (rk fam:…) offers more in its key (that key's By key session). Not on today's walk, a
  // block or a teacher's run. The run left is saved where it stopped; the new one carries a "Back to …" chip.
  const runJump: DrillJump | undefined = (() => {
    if (view.k !== 'run' || !view.coach || !view.rk || view.today || view.block) return undefined;
    const left = view;
    const rk = view.rk;
    const back = (label: RunBack['label']): RunBack => ({ rk, ...(left.ladder ? { ladder: true } : {}), label });
    if (rk.startsWith('key:') && view.ladder) {
      const [, , g, r] = rk.split(':');
      const root = Number(r);
      const fams = familiesOf(inst);
      const famOf = (t: CoachTake | null) => (t ? fams.find((f) => f.id === t.drill.spec.family && f.levels.length > 0) : undefined);
      return {
        kind: 'topic',
        label: JUMP_LABEL.topic,
        short: () => ({ en: 'All 12 keys', he: 'בכל 12 הסולמות' }),
        can: (t) => !!famOf(t),
        go: (t) => {
          const f = famOf(t);
          if (!f) return;
          const k = t ? ((drillKeyOf(t.drill) % 12) + 12) % 12 : root;
          const title = keyPageTitle(root, g as FacetGroup, 'en');
          const titleHe = keyPageTitle(root, g as FacetGroup, 'he');
          setView({ k: 'run', queue: [], i: 0, from: left.from, coach: f, rk: `fam:${inst}:${f.id}:k${k}`, startKey: k, ...(left.ext ? { ext: left.ext } : {}), back: back({ en: `Back to ${title}`, he: `חזרה ל־${isoLatin(titleHe)}` }) });
        },
      };
    }
    const mi = matrixInst(ds.instrument);
    if (rk.startsWith('fam:') && mi) {
      const fam = view.coach;
      return {
        kind: 'key',
        label: JUMP_LABEL.key,
        short: (t) => {
          if (!t) return { en: 'This key only', he: 'רק בסולם הזה' };
          const root = ((drillKeyOf(t.drill) % 12) + 12) % 12;
          const g: FacetGroup = drillMinorOf(t.drill) ? 'minor' : 'major';
          return { en: `Only in ${keyPageTitle(root, g, 'en')}`, he: `רק ב־${isoLatin(keyPageTitle(root, g, 'he'))}` };
        },
        can: (t) => !!t,
        go: (t) => {
          if (!t) return;
          const root = ((drillKeyOf(t.drill) % 12) + 12) % 12;
          const g: FacetGroup = drillMinorOf(t.drill) ? 'minor' : 'major';
          const lad = keySessionLadder(familiesOf(mi), root, g, matrixTier, items, { jazz: inJazz(settings, courseOfInstrument(ds.instrument)), instrument: mi, ...(mi === 'piano' ? { licks: lickPool(items, settings.lickBook), gates: pianoGatesOf(settings, ds, items, starts) } : {}), tracks: planRecordOf(settings, courseOfInstrument(ds.instrument)), keyRound: ds.keyRound, keyLead: ds.keyLead, closerN: ds.keyCloser?.n ?? 0, ...(uc?.covers.size ? { unconfirmed: uc.covers } : {}) });
          if (!lad) return;
          setView({ k: 'run', queue: [], i: 0, from: left.from, coach: lad, ladder: true, rk: `key:${inst}:${g}:${root}`, ...(left.ext ? { ext: left.ext } : {}), back: back({ en: `Back to ${fam.title.en}`, he: `חזרה ל${isoLatin(fam.title.he)}` }) });
        },
      };
    }
    return undefined;
  })();
  const runBack = view.k === 'run' && view.back ? view.back : undefined;
  /** The run belongs to the screen that opened it (a queue, a workout block, today's technique, a step from outside): its
   *  end and its Back go through App, to that screen. Every other run is this screen's own, and comes back here. */
  const appRun = view.k === 'run' && (!!queue?.length || (!!startToday && !!view.today) || !!view.block || !!view.ext);
  // Owner 2026-12-22: a gap tapped here (the level bar of an area's tab, a coach's intro or end page, a closed step) opens
  // that step's practice in place, so its end is this very screen, its topic and its scroll place.
  const gapHere = useRef<(t: StepTarget) => void>(() => undefined);
  gapHere.current = (t) => {
    const v = stepView(t, view.k === 'run' ? view.from : view);
    if (!v || v.k !== 'run') return;
    gateRound('by-topic', !!v.rk && hasCoachRun(v.rk), () => setView(v), { family: v.coach?.id ?? String(v.queue[0]?.spec.family) });
  };
  useEffect(() => (appRun ? undefined : setGapHere((t) => gapHere.current(t))), [appRun]);
  const goBackRun = (b: RunBack) => {
    if (view.k !== 'run') return;
    const saved = loadCoachRun(b.rk);
    const coach = saved?.fam ?? rebuildCoach(b.rk);
    if (!coach) return setView(view.from);
    setView({ k: 'run', queue: [], i: 0, from: view.from, coach, rk: b.rk, ...(b.ladder ? { ladder: true } : {}), ...(view.ext ? { ext: view.ext } : {}), ...(saved ? { reopened: true } : {}) });
  };

  // Owner 2026-12-19: Improvisation › Vocabulary's licks (no lick screen of their own): the pane; its runs are this screen's
  // shared run below (DrillRun: the shared drill take, the session frame, the one tempo engine)
  if (view.k === 'vocab') {
    const v = view;
    return (
      <VocabLicks
        lang={lang}
        settings={settings}
        items={items}
        onSettings={onSettings}
        at={v.at}
        onAt={(at) => setView({ ...v, at })}
        onBack={(stars) => (v.ext && onVocabBack ? onVocabBack(stars) : setView({ k: 'hub' }))}
        onRun={(r) => ((vocabTakes.current = {}), setView({ k: 'run', queue: r.ear ? r.queue.map(byEarDrill) : r.queue, i: 0, from: v, vocab: r }))}
        onUsed={(evs, xp) => onLickUsed?.(evs, xp)}
        vocab={vocabCtx?.()}
        onImprovise={onVocabImprovise}
        pathLevel={v.ext ? openVocab?.pathLevel : undefined}
        wayIn={v.ext ? openVocab?.wayIn : undefined}
        today={v.ext ? openVocab?.today : undefined}
        whereOf={lickWhereOf}
        onWhere={onWhere}
        onEncore={onEncore}
        onPhrase={onPhrase}
      />
    );
  }
  /** A Vocabulary run's take: noted per lick (its review), then the shared take path. An Encore phrase's take books through
   *  phraseTake (its own XP and daily cap, its rank, its review, "yours") on the same take. */
  const vocabTake = (r: VocabRun): DrillsProps['onTake'] => (st, evs, xp, m) => {
    const id = r.ids.find((x) => st.itemId.startsWith(`lick:${x}:`)) ?? (r.ids.length === 1 ? r.ids[0] : null);
    if (id && m?.verdict) vocabTakes.current[id] = !!vocabTakes.current[id] || m.verdict === 'clean';
    const p = r.phrase;
    const l = p && m && m.verdict !== 'skip' ? lickById(p.id, phraseBook.current?.own ?? []) : undefined;
    if (!p || !m || !l) return onTake(st, evs, xp, m);
    const now = new Date().toISOString();
    const out = phraseTake({ l, key: Number(st.itemId.split(':')[3]), hand: p.hand, inst: p.inst, stage: m.stage === 'rubato' ? 'free' : m.stage === 'slow' ? 'quarters' : 'tempo', m: { verdict: m.verdict as TakeMetrics['verdict'], accuracy: m.acc ?? (m.verdict === 'clean' ? 1 : m.verdict === 'almost' ? 0.8 : 0.4) }, bpm: m.bpm ?? 0, before: items, after: { ...items, [st.itemId]: st }, book: phraseBook.current, now, sessionId: phraseSession.current, index: phraseIdx.current++ });
    phraseBook.current = out.book;
    onSettings({ lickBook: out.book });
    const tip = onTake(st, out.events, out.xp, m);
    if (out.yours) {
      // friends' activity (flagged until the server migration is applied: postPhraseYours), then the "yours" moment in Encore
      const b = badge(l, p.inst);
      void postPhraseYours(l.id, { grade: b.grade, bpm: planOf(l).goalBpm, inst: p.inst }).catch(() => {});
      window.setTimeout(() => (location.hash = `/encore/yours/${encodeURIComponent(l.id)}`), 900);
    }
    return tip;
  };
  /** Leaving a run: a phrase's run goes back to its page in Encore, any other Vocabulary run to the pane it started from. */
  const leaveRun = (from: View) => (view.k === 'run' && view.vocab?.phrase && onPhrase ? onPhrase(view.vocab.phrase.id) : setView(from));
  /** A Vocabulary run's end: the lick review booked (a review's passes, a lick now known), then back to the pane. */
  const vocabEnd = (r: VocabRun, from: View) => {
    if (r.phrase) {
      vocabTakes.current = {};
      return leaveRun(from);
    }
    const inst = lickInstrumentOf(settings);
    const own = settings.lickBook?.own ?? [];
    const known = (id: string) => {
      const l: Lick | undefined = lickById(id, own);
      return !!l && lickStars(l, inst, items) >= 3;
    };
    const played = vocabTakes.current;
    vocabTakes.current = {};
    if (Object.keys(played).length || r.ids.some(known)) onSettings({ lickBook: vocabRunEnd(settings.lickBook, r, played, known, bookAfterTake) });
    setView(from);
  };

  // §5.6: a phrase planned with fingering shows its numbers, whatever the drills' own "show fingering" switch says
  const phraseLick = view.k === 'run' && view.vocab?.phrase ? lickById(view.vocab.phrase.id, settings.lickBook?.own ?? []) : undefined;
  const phraseDs = phraseLick && view.k === 'run' && view.vocab?.phrase && !isGuitarDrill(view.vocab.queue[0]) && !view.vocab.queue[0].sung && planOf(phraseLick).fingering ? { ...ds, showFingering: true } : undefined;
  if (view.k === 'run')
    return (
      <main className={`drills-screen ${TF}`} data-drills="run" data-run-item={(runQueue[runIdx ?? view.i] ?? view.queue[view.i])?.itemId}>
        {head((view.coach ? (coachTitle?.t ?? view.coach.title[lang]) : coachTitle?.id !== undefined && coachTitle.id === (runQueue[runIdx ?? view.i] ?? view.queue[view.i])?.itemId ? coachTitle.t : null) ?? runQueue[runIdx ?? view.i]?.title[lang] ?? view.queue[view.i]?.title[lang] ?? tx.title, () => (appRun ? onBack() : leaveRun(view.from)))}
        {/* docs/mock-closed-step.html: a Harmony step's run says what it opens; its first clean take, what opened */}
        {!view.coach && <RunOpens key={`opens:${view.queue[view.i]?.itemId ?? ''}`} items={items} stepId={(() => { const d = runQueue[runIdx ?? view.i] ?? view.queue[view.i]; return d ? stepOfItem(d.spec) : null; })()} lang={lang} />}
        {onFullPractice && !view.coach && (
          // SPEC-PATH-TODAY-PRACTICE §3.1: a technique step's full practice — the key page with this rung lit
          <Button size="sm" variant="ghost" className="ex-full drill-full" onClick={onFullPractice} data-brief-full="tech">
            {lang === 'he' ? 'התרגול המלא של הצעד' : 'The full practice of the step'}
          </Button>
        )}
        {channel && (
          <p className="step-channel" data-step-channel={channel}>
            {channel === 'ear' ? (lang === 'he' ? 'הצעד הזה מהאוזן: התווים מוסתרים עד שמנגנים נכון.' : 'This step is by ear: the notes stay hidden until you play it right.') : lang === 'he' ? 'הצעד הזה מהזיכרון: בלי תווים.' : 'This step is from memory: no notation.'}
          </p>
        )}
        <RunGuard
          key={`guard:${view.rk ?? ''}`}
          onError={() => {
            // a run that cannot be played (a saved place from older content): its save goes, and the screen goes back
            if (view.rk) clearCoachRun(view.rk);
            clearOpenRun();
            if (onQueueDone && appRun) onQueueDone(0, 0);
            else setView(view.from.k === 'run' ? { k: 'hub' } : view.from);
          }}
        >
        <DrillRun
          subW={subWOf(pianoGatesOf(settings, ds, items, starts)).subW}
          lickIds={lickPoolIds(items, settings.lickBook)}
          lickBook={settings.lickBook}
          // SPEC-CONTENT-PREREQ A.4: the closed group's test — the improvisation area's level test (the existing area
          // scope; stage B builds its rule probes); only on the jazz track, where the lines and vocabulary units exist (the
          // stage takes that show the picker are the keyboard's)
          onImprovTest={inJazz(settings, courseOfInstrument(ds.instrument)) ? () => setView({ k: 'test', scope: { kind: 'area', areas: ['improv'] } }) : undefined}
          phrases={txPhrases}
          onLeave={() => (appRun ? onBack() : leaveRun(view.from))}
          key={view.coach ? `coach:${view.coach.id}:${view.rk ?? ''}:${view.today ? 'today' : ''}${view.openedAt ?? ''}` : 'run'}
          freshCoach={view.reopened && view.rk ? () => rebuildCoach(view.rk!) : undefined}
          coach={view.coach}
          coachBg={view.coach ? { ...coachBackground(settings, ds, view.coach.id, techTier, starts, tested), ...subWOf(pianoGatesOf(settings, ds, items, starts)), ...(rate && rate.pace > 1 ? { pace: rate.pace } : {}), ...(view.ladder ? { noProbe: true, skilled: techTier >= 2 || keysAdvanced, minutes: dailyMinutesOf(settings) } : {}), ...(view.today ? { noProbe: true, walk: true, resumeAt: view.today.at, minutes: view.today.minutes } : {}), ...(view.block ? { noProbe: true, block: true, minutes: view.block.minutes, ...(view.block.walk ? { walk: true, resumeAt: 0 } : {}), ...(view.block.exact ? { exact: true } : {}), ...(view.block.assign ? { allForms: true } : {}) } : {}), ...(inJazz(settings, courseOfInstrument(ds.instrument)) ? { jazz: true } : hasTracks(courseOfInstrument(ds.instrument)) ? { noJazz: true } : {}), ...(ds.variations === false ? { noVary: true } : {}), ...((view.block ? !!view.block.gate : !view.ladder && !view.today) && ds.instrument !== 'drums' ? { gate: ds.instrument ?? 'piano' } : {}), ...(!view.ladder && !view.today && !view.block && view.rk?.startsWith('fam:') ? { spiral: true } : {}), ...(view.block?.walk && !view.block.exact ? { spiral: true } : {}), ...(view.startKey !== undefined ? { startKey: view.startKey } : {}), ...(view.startStep ? { startStep: view.startStep, startSpec: view.startSpec } : {}) } : undefined}
          onCoachStep={view.today && today ? (step) => setPlanAt(today.day, step) : undefined}
          jump={runJump}
          backTo={runBack ? { label: runBack.label, go: () => goBackRun(runBack) } : undefined}
          resumeKey={view.coach ? view.rk : undefined}
          queueKey={!view.coach && runQueue.length > 1 ? (queueKeyIn && view.queue === queue ? queueKeyIn : queueRunKey(inst, runQueue.map((d) => d.itemId))) : undefined}
          autoEnd={!!((view.block && !view.block.assign) || view.today)}
          teacherNote={view.block?.note}
          onItem={onItem}
          onDiag={onDiag}
          onKeyOrder={(keyOrder) => setDs({ keyOrder })}
          onKeyLead={view.coach?.keyRound ? (r, at, a) => { const kr = view.coach?.keyRound; if (!kr) return; const next = withKeyLead(ds.keyLead, kr.key, { r, at, ...(a ? { a } : {}) }); if (next !== ds.keyLead) setDs({ keyLead: next }); } : undefined}
          onCloser={view.coach?.keyRound ? (at) => { const next = withCloser(ds.keyCloser, at); if (next !== ds.keyCloser) setDs({ keyCloser: next }); } : undefined}
          onTitle={(t, id, sig) => setCoachTitle({ t, ...(id !== undefined ? { id } : {}), ...(sig ? { sig } : {}) })}
          onMode={setRunMode}
          onIndex={setRunIdx}
          chan={chan}
          lang={lang}
          ds={phraseDs ?? ds}
          headphones={settings.headphones}
          onHeadphones={(h) => onSettings({ headphones: h })}
          cal={calOf(settings)}
          onCalRefine={(c) => onSettings({ drillCal: { ...(settings.drillCal ?? DEFAULT_CAL), velMin: c.velMin, velMax: c.velMax } })}
          queue={runQueue}
          kit={settings.drumKit}
          start={view.i}
          items={items}
          atTarget={atTarget}
          fgOffer={settings.fingeringOffer !== false}
          onTake={view.vocab ? vocabTake(view.vocab) : onTake}
          onEnd={(takes, clean) => (view.vocab ? vocabEnd(view.vocab, view.from) : onQueueDone && appRun ? onQueueDone(takes, clean) : setView(view.from))}
          own={settings.ownFingering}
          onOwn={(ownFingering) => (onSettings({ ownFingering }), void syncOwnFingering(ownFingering))}
          round={round}
          // (a lick run's result is its pane: the review is booked as the run ends)
          ownEnd={ownEnd || !!view.vocab}
          planCounts={planCounts}
          lessonFirst={(lv, fam, go, cancel) => miniGate(firstTakeLessonKey(lv, fam, { starts, testClean, items, order: ds.keyOrder, check: !!round || !!atTarget }), go, cancel)}
        />
        </RunGuard>
      </main>
    );
  if (view.k === 'songs')
    return (
      <main className="drills-screen songs-screen" data-drills="songs">
        {head(lang === 'he' ? 'שירים' : 'Songs', onBack)}
        <p className="field-hint">{lang === 'he' ? 'שירים מוכרים מנחלת הכלל: לנגן את המנגינה, את האקורדים או את שניהם — או לשיר.' : 'Well-known public-domain songs: play the melody, the chords or both — or sing.'}</p>
        {onPieces && (
          <Tap className="pc-entry" onClick={onPieces} data-pieces-open="1">
            <b>{lang === 'he' ? 'השיר שלי' : 'My song'}</b>
            <small>{lang === 'he' ? 'הביאו תווים או הקלטה משלכם, והאפליקציה תבנה תוכנית אימון' : 'Bring your own score or recording, and the app builds the practice plan'}</small>
          </Tap>
        )}
        {onSing && (
          <Button size="md" variant="tonal" className="songs-sing" onClick={onSing} data-song-sing="1">
            {lang === 'he' ? 'לשיר שיר' : 'Sing a song'}
          </Button>
        )}
        <SongList lang={lang} ds={ds} onRun={(q) => setView({ k: 'run', queue: q, i: 0, from: { k: 'songs' } })} known={settings.knownChords} onKnown={(k) => onSettings({ knownChords: k })} />
      </main>
    );
  if (view.k === 'test')
    return (
      <main className="drills-screen" data-drills="test">
        {head(
          ltHead ? (
            <>
              <span className={`st-title${isImprovScope(view.scope) ? ' lt2-ititle' : ''}`}>{isImprovScope(view.scope) ? IMPROV_TEST_TX.title[lang] : tx.ltRun}</span>
              <small className="st-sub" data-lt-progress="1">
                {ltHead}
              </small>
            </>
          ) : isImprovScope(view.scope) ? (
            IMPROV_TEST_TX.title[lang]
          ) : (
            tx.test
          ),
          () => (startTest && onTestDone ? onTestDone() : setView({ k: 'hub' })),
        )}
        <TechLevelTest
          lang={lang}
          ds={ds}
          lickBook={settings.lickBook}
          noJazz={!!settings.activeCourse && !jazzOpenIn(settings, settings.activeCourse)}
          tracks={tracksOf(settings, courseOfInstrument(ds.instrument)).tracks}
          cal={calOf(settings)}
          items={items}
          onTake={onTake}
          onDiag={onDiag}
          midiOctave={settings.midiOctave ?? 0}
          onOctave={(o) => onSettings({ midiOctave: o })}
          bassTuning={bassTuning}
          kit={settings.drumKit}
          onTestEnd={onTestEnd}
          onTestActive={onTestActive}
          legacyStarts={legacyStarts(settings)}
          report={(settings.courseStart as Record<string, { report?: 'new' | 'bit' | 'well' } | undefined> | undefined)?.[courseOfInstrument(ds.instrument)]?.report ?? null}
          scope={view.scope ?? testScope}
          autoBegin={view.begin}
          onHead={setLtHead}
          onPart={(result) => {
            // §4.4–§6.1: placedTier, the start outcomes (a lower start only when confirmed) and the mark days; the
            // folded starts mirror into the settings blob until the ax: rows sync (drillStarts.ts)
            return writeLevelTest(store, result, legacyStarts(settings), localDayOf()).then(({ progress, starts: folded }) => {
              onSettings(startsMirror(folded, settings));
              onProgress?.(progress);
            });
          }}
          onDone={() => {
            if (startTest && onTestDone) onTestDone();
            else setView({ k: 'hub' });
          }}
        />
      </main>
    );
  if (view.k === 'kit')
    return (
      <main className="drills-screen" data-drills="kit">
        {head(lang === 'he' ? 'הגדרת המערכת' : 'Set up your kit', () => setView({ k: 'hub' }))}
        <KitSetup
          key={view.start ?? 'connect'}
          start={view.start}
          lang={lang}
          kit={settings.drumKit}
          latency={settings}
          onSave={(k) => onSettings({ drumKit: k, ...(k.mic ? {} : midiOnPatch()) })}
          onLatency={(p) => onSettings(p)}
          onDone={() => setView({ k: 'hub' })}
          onTest={() => setView({ k: 'test' })}
        />
      </main>
    );
  if (view.k === 'settings')
    return (
      <main className="drills-screen" data-drills="settings">
        {head(tx.settings, () => setView({ k: 'hub' }))}
        <DrillSettingsView
          lang={lang}
          ds={ds}
          onChange={setDs}
          onCalib={() => setView(ds.instrument === 'drums' ? { k: 'kit' } : { k: 'calib' })}
          notation={<NotationSettings lang={lang === 'he' ? 'he' : 'en'} s={settings} onChange={onSettings} readingLevel={ds.instrument === 'piano' || !ds.instrument ? pianoReadingLevel(items) : null} />}
        />
      </main>
    );
  if (view.k === 'calib')
    return (
      <main className="drills-screen" data-drills="calib">
        {head(tx.calib, () => setView({ k: 'settings' }))}
        <LatencyCalibrate lang={lang} values={settings} onSave={(p) => onSettings(p)} sources={['midi', 'mic']} />
        <Calibration lang={lang} cal={calOf(settings)} onSave={(c) => (onSettings({ drillCal: c }), setView({ k: 'settings' }))} />
      </main>
    );
  if (view.k === 'creator')
    return (
      <main className="drills-screen" data-drills="creator">
        {head(tx.create, () => setView({ k: 'hub' }))}
        <DrillCreator
          lang={lang}
          edit={view.edit}
          instrument={ds.instrument === 'drums' ? 'piano' : (ds.instrument ?? 'piano')}
          settings={ds}
          onSave={(c) => {
            const list = (settings.customDrills ?? []).filter((x) => x.id !== c.id);
            onSettings({ customDrills: [...list, c] });
            setView({ k: 'hub' });
          }}
          onDelete={
            view.edit
              ? () => {
                  onSettings({ customDrills: (settings.customDrills ?? []).filter((x) => x.id !== view.edit!.id) });
                  setView({ k: 'hub' });
                }
              : undefined
          }
          onTry={(c) => setView({ k: 'run', queue: customKeys(c, ds.keyOrder).map((k) => customToDrill(c, k)), i: 0, from: { k: 'creator', edit: c } })}
        />
      </main>
    );
  // a rung's item page is read from the index; the key's own page opens at once and its rows follow
  if (view.k === 'keypage' && view.rung && !keyIdx && keyIdxLoading)
    return (
      <main className="drills-screen" data-drills="keypage">
        {head(keyHeadTitle(view.root, kGroup, lang), () => (view.from ? setView(view.from) : opened ? onBack() : setView({ k: 'hub' })))}
        <KeysLoading lang={lang} k={keyIdxKey} />
      </main>
    );
  if (view.k === 'keypage' && (keyIdx || keyIdxLoading))
    return (
      <main className="drills-screen" data-drills="keypage">
        {head(keyHeadTitle(view.root, kGroup, lang), () => (view.from ? setView(view.from) : opened ? onBack() : setView({ k: 'hub' })))}
        <KeyPage gained={gainedCells} onRung={(id) => setView({ k: 'keypage', root: view.root, rung: { id, wayIn: view.rung?.wayIn === 'today' ? 'today' : 'practice' }, ...(view.from ? { from: view.from } : {}) })} rung={view.rung ? { id: view.rung.id, wayIn: view.rung.wayIn, where: whereOf?.(view.rung.id) ?? null, onWhere } : undefined} tracks={planRecordOf(settings, courseOfInstrument(ds.instrument))} jazz={inJazz(settings, courseOfInstrument(ds.instrument))} today={todayMarks ? { n: todayMarks.byKey.get(`${kGroup}-${view.root}`) ?? 0, ids: todayMarks.ids } : undefined} matrix={keyMatrixSum} idx={keyIdx} loading={<KeysLoading lang={lang} k={keyIdxKey} />} root={view.root} group={kGroup} items={items} lang={lang} ds={ds} onGroup={setKGroup} advanced={keysAdvanced} onOpenKey={(root, g) => (setKGroup(g), setView({ k: 'keypage', root }))} tier={techTier >= 0 ? matrixTier : techTier} prior={matrixTier} gatePrior={selfTier(settings, ds)} onCoach={(f, g) => gateRound('by-key', hasCoachRun(`key:${inst}:${g}:${view.root}`), () => setView({ k: 'run', queue: [], i: 0, from: view, coach: f, ladder: true, rk: `key:${inst}:${g}:${view.root}` }), { keyName: keyPageTitle(view.root, g, lang) })} resumable={(g) => hasCoachRun(`key:${inst}:${g}:${view.root}`)} onRun={(q) => setView({ k: 'run', queue: q, i: 0, from: view })} licks={lickPool(items, settings.lickBook)} onImproviseLick={onImproviseLick} onPractise={onPractiseThis} practiseMin={practiseMin} />
      </main>
    );
  if (view.k === 'family')
    return (
      <main className="drills-screen" data-drills="family">
        {head(view.f.title[lang], () => (opened ? onBack() : setView({ k: 'hub' })))}
        {coachable(view.f, ds.keyOrder) && (() => {
          // Owner 2026-11-25: practice IS continuous — the family's main action is simply to practise it (the coach: from
          // where you are, each take following by itself); stopped earlier today, it continues there. The levels below
          // play one level on its own.
          const rk = `fam:${inst}:${view.row ?? view.f.id}`;
          const again = hasCoachRun(rk);
          return (
            <Tap className="coach-entry" onClick={() => gateRound('by-topic', again, () => setView({ k: 'run', queue: [], i: 0, from: view, coach: view.f, rk }), { family: view.f.id })} data-coach-open={view.f.id} data-coach-resume={again ? '1' : undefined}>
              <Icon k="play" size={20} />
              <span>
                <b>{again ? (lang === 'he' ? 'להמשיך מאיפה שעצרתם' : 'Continue where you stopped') : lang === 'he' ? 'לתרגל' : 'Practice'}</b>
                <small>{lang === 'he' ? 'מתחילים איפה שאתם והקושי עולה; כל נגינה ממשיכה לבד לבאה' : 'From where you are, climbing; each take flows into the next by itself'}</small>
              </span>
            </Tap>
          );
        })()}
        <FamilyLesson family={view.f.id} settings={settings} />
        <VoiceLeadLessons family={view.f.id} settings={settings} />
        <ReharmStudio family={view.f.id} lang={lang} onRun={(q) => setView({ k: 'run', queue: q, i: 0, from: view })} />
        <TuneLadder family={view.f.id} lang={lang} items={items} onRun={(q) => setView({ k: 'run', queue: q, i: 0, from: view })} />
        {onPractiseThis && practiseMin ? (
          // SPEC-PRACTICE-SESSION §12: today's session on this family, at the daily length
          <Button size="sm" variant="ghost" className="practise-this" onClick={() => onPractiseThis({ kind: 'family', family: view.f.id })} data-practise-this="family">
            {lang === 'he' ? `לתרגל את זה · ${practiseMin} דק׳` : `Practice this · ${practiseMin} min`}
          </Button>
        ) : null}
        <FamilyView placedState={uc?.state} row={view.row ? { sub: view.sub ?? null } : undefined} lang={lang} ds={ds} f={view.f} items={items} start={starts[view.f.id]} todayLevels={todayTopicLevels} assigned={assignedLv} pieceLevels={pieceLevels} bassTuning={bassTuning} onRun={(q, i) => setView({ k: 'run', queue: q, i, from: view })} onPage={(id, root) => setView({ k: 'keypage', root, rung: { id, wayIn: todayTopicLevels?.has(id) ? 'today' : 'practice' }, from: view })} />
      </main>
    );
  // Phase 2 ("one today"): the hub's default view shows the shared plan (the workout block's cells), not a private list
  const todayPart = today ? (
    <TodayPart
      lang={lang}
      plan={todayPlan?.plan ?? null}
      cells={keyMatrixSum?.cellsList ?? null}
      minutes={today.minutes}
      left={today.left}
      gained={gainedCells}
      matrix={!!matrixInst(ds.instrument)}
      week={(() => {
        const mi = matrixInst(ds.instrument);
        return mi ? dayKeyIfKept(mi, `${today.day}T12:00:00`) : null;
      })()}
      onRun={() => {
        const v = todayView(todayPlan, { k: 'hub' });
        if (v) setView(v);
      }}
      onToday={onTodayScreen}
      resumable={hasCoachRun(`today:${inst}`)}
      onCell={(p) => {
        // SPEC-PATH-TODAY-PRACTICE §2: a cell of today's plan opens its rung's page in that key ("Today's dose")
        setKGroup(p.cell.group as FacetGroup);
        setView({ k: 'keypage', root: p.cell.root, rung: { id: p.cell.rung, wayIn: 'today' }, from: { k: 'hub' } });
      }}
    />
  ) : null;
  return (
    <>
      {ltSheet && (
        <LevelTestScopeSheet
          lang={lang}
          course={courseOfInstrument(ds.instrument)}
          units={levelTestUnitsFromSettings(settings)}
          area={ltSheet.area}
          check={{ level: ltSheet.level }}
          onClose={() => setLtSheet(null)}
          onStart={(sc) => (setLtSheet(null), setView({ k: 'test', scope: sc as LtScope }))}
        />
      )}
    <Hub
      // Vocabulary's licks are a module start like the Licks tile was (§1.5 rule 1): the served round first, then the pane
      onVocab={(tab) => gateRound('licks', false, () => setView({ k: 'vocab', at: { tab } }))}
      starts={starts}
      lang={lang}
      ds={ds}
      settings={settings}
      items={items}
      todayPart={todayPart}
      head={head(tx.title, onBack, <PlaceSpark place="technique" course={(settings.activeCourse ?? 'keys') as CourseId} lang={lang} />)}
      channelStrip={<ChannelStrip lang={lang} sight={sight ? { drill: sight.drill, done: sight.done } : null} onSight={(d) => setView({ k: 'run', queue: [d], i: 0, from: { k: 'hub' } })} excerpt={excerpt ? { composer: excerpt.item.composer, bars: excerpt.w.to - excerpt.w.from + 1 } : null} onExcerpt={() => void openExcerpt()} />}
      onFamily={(f, row, sub) => setView({ k: 'family', f, ...(row ? { row, ...(sub ? { sub } : {}) } : {}) })}
      onFamilyPractise={(f, row) => gateRound('by-topic', hasCoachRun(`fam:${inst}:${row ?? f.id}`), () => setView({ k: 'run', queue: [], i: 0, from: { k: 'hub' }, coach: row === LH_COMP_ROW ? soloCompFamily(f) : f, rk: `fam:${inst}:${row ?? f.id}` }), { family: f.id })}
      todayLevels={todayTopicLevels}
      onRun={(q) => setView({ k: 'run', queue: q, i: 0, from: { k: 'hub' } })}
      onSettings={() => setView({ k: 'settings' })}
      onCreate={(edit) => setView({ k: 'creator', edit })}
      onImprovTest={() => setView({ k: 'test', scope: { kind: 'area', areas: ['improv'] }, begin: true })}
      onTest={(scope, level) =>
        ds.instrument === 'drums' && !settings.drumKit?.done
          ? setView({ k: 'kit' })
          : // §2.3 (mockup lt-check): a level's check opens the scope sheet, the area preselected
            scope?.kind === 'area' && scope.areas.length === 1 && level !== undefined
            ? setLtSheet({ area: scope.areas[0], level })
            : setView({ k: 'test', ...(scope ? { scope } : {}) })
      }
      onInstrument={(i) => setDs({ instrument: i })}
      onVoice={onVoice}
      onKit={(start) => setView({ k: 'kit', start })}
      onKitSave={(k) => onSettings({ drumKit: k })}
      pView={pView}
      onPView={setPView}
      keyGrid={
        keyIdx || keyIdxLoading ? (general: React.ReactNode) => <KeyGrid jazz={inJazz(settings, courseOfInstrument(ds.instrument))} today={todayPlan ? { plan: todayPlan.plan, view: mv, onView: setMv, byKey: todayMarks?.byKey } : undefined} idx={keyIdx} items={items} lang={lang} ds={ds} group={kGroup} onGroup={setKGroup} advanced={keysAdvanced} weekRoot={weekKey(keyIdx, kGroup, items, ds, keyMatrixSum?.cellsList)} onWeek={(root, g) => {
          const mi = matrixInst(ds.instrument);
          const lad = mi ? keySessionLadder(familiesOf(mi), root, g, matrixTier, items, { jazz: inJazz(settings, courseOfInstrument(ds.instrument)), instrument: mi, ...(mi === 'piano' ? { licks: lickPool(items, settings.lickBook), gates: pianoGatesOf(settings, ds, items, starts) } : {}), tracks: planRecordOf(settings, courseOfInstrument(ds.instrument)), keyRound: ds.keyRound, keyLead: ds.keyLead, closerN: ds.keyCloser?.n ?? 0, ...(uc?.covers.size ? { unconfirmed: uc.covers } : {}) }) : null;
          setView(lad ? { k: 'run', queue: [], i: 0, from: { k: 'hub' }, coach: lad, ladder: true, rk: `key:${inst}:${g}:${root}` } : { k: 'run', queue: !keyIdx ? [] : keySession(keyIdx, root, g, items, 6, 2, (d) => gateDrills([d], 'key.tab', ds.instrument ?? 'piano', items).length > 0), i: 0, from: { k: 'hub' } });
        }} weekResumable={(root, g) => hasCoachRun(`key:${inst}:${g}:${root}`)} todayResumable={hasCoachRun(`today:${inst}`)} onToday={() => {
          // BUILD-PLAN phase 2: the same cells as today's workout technique block (one plan), resumed where it stopped;
          // the takes count toward today's workout (App: counting from anywhere)
          const v = todayView(todayPlan, { k: 'hub' });
          if (v) setView(v);
        }} onKey={(root) => setView({ k: 'keypage', root })} general={general} /> : null
      }
    />
    </>
  );
}

/** After a reload on the technique screen: the practice run that was open, still kept for today, opens again on its intro. */
function reopenRun(): View | null {
  const o = loadOpenRun();
  const v = o && !o.session ? loadCoachRun(o.key) : null;
  return o && v ? { k: 'run', queue: [], i: 0, from: typeof o.backKey === 'number' ? { k: 'keypage', root: o.backKey } : { k: 'hub' }, coach: v.fam, ...(o.ladder ? { ladder: true } : {}), ...(o.today ? { today: { at: 0, minutes: 0 } } : {}), rk: o.key, reopened: true, ...(o.back ? { back: o.back } : {}), ...(typeof o.startKey === 'number' ? { startKey: o.startKey } : {}), ...(o.startStep ? { startStep: o.startStep, startSpec: o.startSpec } : {}) } : null;
}
/** The local day ('YYYY-MM-DD'). */
const localDayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const lsGet = (k: string): string | null => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const lsSet = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* fine */
  }
};
/**
 * The key of the week for this instrument and tab: picked once a week and kept on this device (todayTech.ts — the
 * workout's technique block reads the same value). On the piano's major / minor tabs it comes from the matrix (BUILD-PLAN
 * §0.2: one per-key model); other tabs and instruments keep the key index's measure.
 */
function weekKey(idx: KeyIndex | null, g: FacetGroup, items: Record<string, ItemState>, ds: DrillSettings, cells?: MatrixCell[]): number | null {
  const order = keysInOrder(ds.keyOrder, g === 'minor');
  return keptWeekKey(g, ds.instrument ?? 'piano', () => (cells && (g === 'major' || g === 'minor') ? weekKeyFromMatrix(cells, g, order, (ds.instrument ?? 'piano') === 'piano' ? keyPreferOf(items, g === 'minor') : undefined) : !idx ? null : pickWeekKey(idx, g, items, order, Date.now(), (d) => gateDrills([d], 'today.week', ds.instrument ?? 'piano', items).length > 0)));
}
/** "C major" / "C minor" / "C: melodic & harmonic minor modes" / "C: symmetric". */
function keyPageTitle(root: number, g: FacetGroup, lang: Lang): string {
  const he = lang === 'he';
  if (g === 'major' || g === 'minor') return keyTitle(root, g === 'minor')[lang];
  return `${keyName(root)}: ${g === 'mmhm' ? (he ? 'מודים של מינור מלודי והרמוני' : 'melodic & harmonic minor modes') : he ? 'סימטריים' : 'symmetric'}`;
}


/** The key page's header: the same title with its Latin key isolated (the one pattern of the By key screens, keyTitleIso). */
const keyHeadTitle = (root: number, g: FacetGroup, lang: Lang): string => (g === 'major' || g === 'minor' ? keyTitleIso(root, g === 'minor', lang) : lang === 'he' ? isoLatin(keyPageTitle(root, g, lang)) : keyPageTitle(root, g, lang));

/** The hub's topic chips (owner 2026-12-01, ANALYSIS-TECHNIQUE-NAME): the skill-map areas (drillAreas.ts), then the
 *  songbook and my drills. */
type DrillTopic = string;
const TOPIC_NAME: Record<'all' | 'songs' | 'mine', { en: string; he: string }> = {
  all: { en: 'All', he: 'הכול' },
  songs: { en: 'Songs', he: 'שירים' },
  mine: { en: 'My drills', he: 'התרגילים שלי' },
};
const topicName = (k: DrillTopic, inst: DrillInst | undefined): { en: string; he: string } => TOPIC_NAME[k as keyof typeof TOPIC_NAME] ?? drillAreaName(inst, k);
/** A topic chip / group label: a skill-map area name stays English in every language (owner 2026-11-29), in <bdi>; the
 *  other topics (All, Songs, My drills, More) are translated. Repertoire is an area: English too (SKILLS-FIX K2). */
function TopicLabel({ k, inst, lang }: { k: DrillTopic; inst: DrillInst | undefined; lang: Lang }) {
  const n = topicName(k, inst);
  return n.en === n.he ? (
    <bdi translate="no" data-axis="1">
      {n.en}
    </bdi>
  ) : (
    <>{n[lang]}</>
  );
}

/**
 * BUILD-PLAN phase 2 ("one today"): the technique screen's default view no longer keeps its own "Today" list — it shows
 * part of today's workout: the same cells as the workout's technique block (half from the key of the week, the rest
 * weakest first, reviews due), each with how long the exercise takes through its 12 keys, a Start that runs them (the
 * takes count toward the workout) and a link to Today. On the drums (no keys) the block's minutes and the link.
 */
function TodayPart({ lang, plan, cells, minutes, left, gained, matrix, week, onRun, onToday, onCell, resumable }: { /** Owner 2026-11-25: today's technique stopped earlier today — its button continues it. */ resumable?: boolean; /** Open a cell's rung page (its key page, the rung lit). */ onCell?: (p: PlanCell) => void; lang: Lang; plan: PlanCell[] | null; cells: MatrixCell[] | null; minutes: number; left: number; gained: number; matrix: boolean; week: { root: number; group: 'major' | 'minor' } | null; onRun: () => void; onToday?: () => void }) {
  const he = lang === 'he';
  const mins = Math.max(0, Math.round(left));
  const w = plan ? whyCounts(plan) : null;
  const parts = w ? [w.week ? (he ? `${w.week} בסולם השבוע` : `${w.week} in the key of the week`) : '', w.strengthen ? (he ? `${w.strengthen} לחיזוק` : `${w.strengthen} to strengthen`) : '', w.review ? (he ? `${w.review} חזרה` : `${w.review} review`) : '', w.style ? (he ? `${w.style} בסגנונות שלי` : `${w.style} in my styles`) : ''].filter(Boolean) : [];
  const wkName = week ? `${keyName(week.root, week.group === 'minor')}${week.group === 'minor' ? 'm' : ''}` : null;
  return (
    <section className="drill-today-part card" aria-label={he ? 'חלק מהאימון של היום' : "Part of today's workout"} data-today-part="1" data-today-plan={plan?.length ?? 0}>
      <div className="drills-head">
        <h2>{he ? 'חלק מהאימון של היום' : "Part of today's workout"}</h2>
        {onToday && (
          <IconButton icon={<Icon k="fwd" size={18} />} label={he ? 'להיום' : 'To Today'} onClick={onToday} data-to-today="1" />
        )}
      </div>
      <p className="field-hint" dir="auto">
        {he ? `תרגילים · נשארו ${mins} מתוך ${minutes} דק׳` : `Drills · ${mins} of ${minutes} min left`}
        {wkName && (
          <>
            {' · '}
            {he ? 'סולם השבוע ' : 'key of the week '}
            <bdi dir="ltr">{wkName}</bdi>
          </>
        )}
      </p>
      {gained > 0 && (
        <p className="field-hint today-gained" dir="auto" data-gained={gained}>
          {he ? (gained === 1 ? 'תרגיל חדש אחד נפתח' : `+${gained} תרגילים חדשים נפתחו`) : `+${gained} new ${gained === 1 ? 'exercise' : 'exercises'} opened`}
        </p>
      )}
      {matrix && plan && plan.length > 0 && (
        <>
          <small className="field-hint" dir="auto">
            {he ? `${countNoun(plan.length, 'תרגילים', 'he')}: ${parts.join(' · ')}` : `${countNoun(plan.length, 'exercises', 'en')}: ${parts.join(' · ')}`}
          </small>
          <ol className="drill-levels today-cells">
            {plan.slice(0, 4).map((p) => {
              const through = cells ? Math.round(rungMinutes(cells, p.cell.rung, p.cell.group)) : null;
              return (
                <li key={`${p.cell.group}:${p.cell.root}:${p.cell.rung}`} data-today-cell={p.why}>
                  <Tap className="drill-level today-cell-open" onClick={() => onCell?.(p)} disabled={!onCell} data-today-cell-open={p.cell.rung}>
                    <span className="n">
                      <bdi dir="ltr">{`${keyName(p.cell.root, p.cell.group === 'minor')}${p.cell.group === 'minor' ? 'm' : ''}`}</bdi>
                    </span>
                    <span dir="auto"><LevelTitle l={p.cell.level} lang={lang} /></span>
                    <ExerciseSignature plain sig={levelSig(p.cell.level, 'fifths-up')} lang={lang} className="lvl-sig" />
                    {through !== null && through > 0 && (
                      <small dir="auto" data-through-keys={through}>
                        {he ? `ב־12 הסולמות ≈ ${through} דק׳` : `12 keys ≈ ${through} min`}
                      </small>
                    )}
                  </Tap>
                </li>
              );
            })}
          </ol>
          <Button size="md" variant="primary" onClick={onRun} data-today-part-run="1" data-coach-resume={resumable ? '1' : undefined}>
            <Icon k="play" /> {resumable ? (he ? 'להמשיך מאיפה שעצרתם' : 'Continue where you stopped') : he ? 'להתחיל' : 'Start'}
          </Button>
        </>
      )}
      {matrix && !plan && <small className="field-hint">…</small>}
      {!matrix && onToday && (
        <Button size="md" variant="primary" onClick={onToday} data-today-part-run="1">
          <Icon k="play" /> {he ? 'לאימון של היום' : "To today's workout"}
        </Button>
      )}
    </section>
  );
}

function Hub({ starts, lang, ds, settings, items, head, channelStrip, onFamily, onFamilyPractise, onRun, onSettings, onCreate, onTest, onImprovTest, onInstrument, onVoice, onKit, onKitSave, pView, onPView, keyGrid, todayPart, todayLevels, onVocab }: { /** Owner 2026-12-19: open Improvisation › Vocabulary's licks (its Licks or My phrases tab). */ onVocab?: (tab: 'all' | 'phrases') => void; /** SPEC-LEVEL-TEST §5.2: the starts (drillStartOf). */ starts: Starts; /** Phase 2: part of today's workout (replaces the old private "Today"). */ todayPart?: React.ReactNode; /** §3.4: today's technique levels (the family cards' mark). */ todayLevels?: Set<string> | null; /** By topic / by key (SPEC-PRACTICE-KEYS). */ pView?: PracticeView; onPView?: (v: PracticeView) => void; keyGrid?: ((general: React.ReactNode) => React.ReactNode) | null; /** Phase 6: the week's channel mix and today's sight dose. */ channelStrip?: React.ReactNode; onAddOns?: (v: NonNullable<DrillSettings['guitarAddOns']>) => void; onKit?: (start?: KitKind) => void; onKitSave?: (k: NonNullable<Settings['drumKit']>) => void; onVoice?: () => void; lang: Lang; ds: DrillSettings; settings: Settings; items: Record<string, ItemState>; head: React.ReactNode; /** A family, or a By topic row (its family with the row's name and steps; `row` = its id). */ onFamily: (f: FamilyDef, row?: string, sub?: { name: { en: string; he: string }; marks: SubMarks | null }) => void; /** Owner 2026-11-25: a family whose page holds nothing beyond its levels starts at once (brief, then practice). */ onFamilyPractise?: (f: FamilyDef, row?: string) => void; onRun: (q: Drill[]) => void; onSettings: () => void; onCreate: (edit?: CustomDrill) => void; onTest: (scope?: LtScope, /** From a level's check: the level it leads to (opens the scope sheet). */ level?: number | null) => void; /** SPEC-CONTENT-PREREQ B: the improvisation test's offer starts it at once. */ onImprovTest?: () => void; onInstrument: (i: 'piano' | 'guitar' | 'bass' | 'drums') => void }) {
  const tx = T[lang];
  // N10: the bass tuning hides the low-B levels on a bass without a low B.
  const bassTuning = bassTuningOf(settings);
  const drums = ds.instrument === 'drums';
  const drumMic = drums && drumMicOf(settings.drumKit);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fams = useMemo(() => shownFamilies({ ...ds, bassTuning, drumMic }), [JSON.stringify(ds), bassTuning, drumMic]);
  const [topicRaw, setTopicState] = useState<DrillTopic>(() => {
    try {
      return (sessionStorage.getItem('toneturn.drilltopic') as DrillTopic | null) ?? 'all';
    } catch {
      return 'all';
    }
  });
  const setTopic = (x: DrillTopic) => {
    setTopicState(x);
    try {
      sessionStorage.setItem('toneturn.drilltopic', x);
    } catch {
      /* fine */
    }
  };
  // the groups opened with "Show all" (remembered on this device)
  const [openGroups, setOpenGroups] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(DRILL_GROUPS_KEY) ?? '[]') as string[];
    } catch {
      return [];
    }
  });
  const openGroup = (k: string) => {
    const next = [...new Set([...openGroups, k])];
    setOpenGroups(next);
    try {
      localStorage.setItem(DRILL_GROUPS_KEY, JSON.stringify(next));
    } catch {
      /* fine */
    }
  };
  // SPEC-PRACTICE-BY-SUBAREA v2 §2 (B2): a course with a sub-area tree (the piano) shows By topic as that tree — area
  // chips, sub-areas, named exercise rows; families are library containers only there. A course without one keeps the
  // family groups until it gets its tree (SPEC §9). One layer per course: never both.
  // SPEC-ETUDES §8.2: the track filter (All · Classical · Jazz · Shared) over the steps' tags, one function for the By topic
  // tree and the step lists; per device, default All; it narrows what is offered and never locks anything
  // owner 2026-12-19: a learner's own tracks come first (tracks.ts stepInTracks, the same step tags): a classical-only learner's
  // lists hold no jazz step, and with one track there is nothing to choose between, so the chips show for two tracks
  const trackCourse = !drums && hasTracks(drillCourseOf(ds.instrument));
  const myTracks = trackCourse ? tracksOf(settings, drillCourseOf(ds.instrument)).tracks : undefined;
  const tfShown = trackCourse && (myTracks?.length ?? 0) > 1;
  // (a step of another track the learner already passed stays listed: keptSteps.ts)
  const kept = useMemo(() => keptSteps(items, myTracks, ds.keyOrder), [items, myTracks?.join(), ds.keyOrder]); // eslint-disable-line react-hooks/exhaustive-deps
  const keptSig = [...kept].join();
  const ownFams = useMemo(() => (myTracks?.length ? fams.map((f) => ({ ...f, levels: levelsInTracks(f.levels, myTracks, kept) })).filter((f) => f.levels.length) : fams), [fams, myTracks?.join(), keptSig]); // eslint-disable-line react-hooks/exhaustive-deps
  const [tfRaw, setTfState] = useState<TrackFilter>(() => {
    try {
      const v = localStorage.getItem(DRILL_TRACK_KEY) as TrackFilter | null;
      return v && TRACK_FILTERS.includes(v) ? v : 'all';
    } catch {
      return 'all';
    }
  });
  const tf: TrackFilter = tfShown ? tfRaw : 'all';
  const setTf = (v: TrackFilter) => {
    setTfState(v);
    try {
      localStorage.setItem(DRILL_TRACK_KEY, v);
    } catch {
      /* fine */
    }
  };
  const tfFams = useMemo(() => (tf === 'all' ? ownFams : ownFams.map((f) => ({ ...f, levels: f.levels.filter((l) => trackFilterOf(l.id, tf)) })).filter((f) => f.levels.length)), [ownFams, tf]);
  // owner 2026-12-19: études live in Repertoire (Classical), never in Drills: no topic, no card, no pointer
  const tree = useMemo(() => (drums ? null : subTree(tfFams, myTracks, kept)), [tfFams, drums, myTracks?.join(), keptSig]); // eslint-disable-line react-hooks/exhaustive-deps
  const famTopics = tree ? [] : drillAreaOrder(ds.instrument).filter((k) => fams.some((f) => drillAreaOf(ds.instrument, f.id) === k));
  const treeTopics = tree ? [...tree.areas.map((a) => a.id), ...(tree.loose.length ? ['other'] : [])] : [];
  // Drums: no songbook or drill creator (melody / chords) — the course's own families only.
  const topics: DrillTopic[] = drums ? ['all', ...famTopics] : ['all', ...famTopics, ...treeTopics, 'songs', 'mine'];
  const topic: DrillTopic = topics.includes(topicRaw) ? topicRaw : 'all';
  // SPEC-CONTENT-PREREQ B (frame 7): the improvisation test's offer (jazz track, a rule still closed, not put off here)
  const [improvOfferOff, setImprovOfferOff] = useState(() => lsGet(IMPROV_OFFER_KEY) === '1');
  const improvOffer = topic === 'improv' && !improvOfferOff && fams.some((f) => f.id === 'k-istage') && inJazz(settings, courseOfInstrument(ds.instrument)) && improvSomethingClosed(knownLinesLevel(knownLearner(items, knownLevelsNow(items))));
  // Drills perf (2026-12-04): the cards' numbers, read once per item snapshot, only for the cards on screen and, on a cold
  // start, filled in card by card between frames (hubCards.ts) — the hub paints at once
  const keyView = !drums && pView === 'key' && !!keyGrid;
  const groupFams = (k: string) => fams.filter((f) => drillAreaOf(ds.instrument, f.id) === k);
  const folded = (k: string) => topic === 'all' && !openGroups.includes(k) && groupFams(k).length > HUB_GROUP_SHOWN + 1;
  const shownOf = (k: string) => (folded(k) ? groupFams(k).slice(0, HUB_GROUP_SHOWN) : groupFams(k));
  // a sub-area opened with "N more exercises" stays open on this device; an area opened with the old "Show all" opens its
  // sub-areas (one list, DRILL_GROUPS_KEY)
  const openSubs = useMemo(() => (tree ? tree.areas.flatMap((a) => a.subs.filter((s) => openGroups.includes(`sub:${s.id}`) || openGroups.includes(a.id)).map((s) => s.id)) : []), [tree, openGroups]);
  const treeRows = useMemo(() => {
    if (!tree) return [] as TreeExercise[];
    const all = topic === 'all';
    const out: TreeExercise[] = [];
    for (const a of tree.areas) if (all || a.id === topic) for (const s of a.subs) out.push(...(all && !openSubs.includes(s.id) && s.exercises.length > TREE_ROWS_FOLD + 1 ? s.exercises.slice(0, TREE_ROWS_FOLD) : s.exercises));
    if (all || topic === 'other') out.push(...tree.loose);
    return out;
  }, [tree, topic, openSubs]);
  const famById = useMemo(() => new Map(fams.map((f) => [f.id, f])), [fams]);
  const onScreen = keyView ? fams.filter((f) => GENERAL_FAMILY(f.id)) : tree ? [...new Set(treeRows.map((r) => r.family))].map((id) => famById.get(id as FamilyId)!).filter(Boolean) : famTopics.filter((k) => topic === 'all' || topic === k).flatMap(shownOf);
  const cards = useHubCards(fams, onScreen, items, ds, ds.instrument ?? 'piano', starts, drums, !!onFamilyPractise);
  // the learner's level per area ("above your level"): the Progress area rows (one engine). The promotion chunk swaps
  // in the sub-area's own level (progressView.ts subLevel) once progressView ranks sub-areas.
  const cview = useCourseView((tree ? drillCourseOf(ds.instrument) : 'keys') as CourseId, { drillItems: tree ? items : undefined, vocal: undefined });
  const areaLevel = (area: string): number | null => (tree ? (cview.areas.find((r) => r.def.id === area)?.level ?? null) : null);
  // docs/mock-drills-levels.html (owner 2026-12-18): each sub-area's own level (progressView subLevel, the area rows' subs)
  // and the session gate's level (keySubGates): the pill, "Now", "above your level", the row bar and the step bands
  const pianoTree = !!tree; // the sub-area ids are the piano's (isPianoSub below): another tree reads no marks
  const gates = useMemo(() => (pianoTree ? keySubGates(items, selfTier(settings, ds)) : undefined), [pianoTree, items, settings, ds, starts]);
  const subLv = useMemo(() => new Map(cview.areas.flatMap((r) => Object.entries(r.subs ?? {}))), [cview]);
  const subMarks = (sub: string): SubMarks | null => (pianoTree && gates && isPianoSub(sub) ? subMarksOf(sub, gates[sub] ?? 0, subLv.get(sub) ?? null) : null);
  // the selected area chip in view (Hebrew: a chip past the frame's edge stayed hidden)
  const chipsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = chipsRef.current?.querySelector<HTMLElement>('.k-chip.on');
    if (on && typeof on.scrollIntoView === 'function') on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [topic]);
  const areaRow = tree && topic !== 'all' ? cview.areas.find((r) => r.def.id === topic && r.levelBar) : undefined;
  // AUDIT-TRACK-SUBAREAS items 9-10: a learner of two tracks reads each track's own ranks (the tree's per-track lines, the area page's
  // card per track); one track reads the course view as before
  const trackView = useMemo(() => (tree && tfShown ? trackLevelsOf(drillCourseOf(ds.instrument), { drillItems: items, vocal: undefined }) : null), [tree, tfShown, items, ds.instrument]); // eslint-disable-line react-hooks/exhaustive-deps
  const areaCards = areaRow && trackView ? areaRowsByTrack(trackView, areaRow.def.id) : null;
  // SPEC-LH-COMP-AXIS B4: the comping hand's ladder, one row under LH harmony where the tree shows Improvisation; a tap
  // starts the improvised line over the comping hand: the stages as a run of Solo piano (owner 2026-12-22 — in Improvisation
  // the same stages have no left hand)
  const lhRow = (sub: string) => {
    const f = famById.get('k-istage');
    if (sub !== PIANO_LH.rhythmSub || !f || !treeTopics.includes('improv')) return null;
    const kl = knownLearner(items, knownLevelsNow(items));
    return <LhCompSteps items={items} learner={lhLearnerOf(kl)} stageLevel={knownLinesLevel(kl) ?? 0} lang={lang} onPractise={() => (onFamilyPractise ? onFamilyPractise(f, LH_COMP_ROW) : onFamily(f))} />;
  };
  /** A row as a family the screens already run: the family's id (its lessons, its coach), the row's name, its steps. */
  const rowFamily = (r: TreeExercise): FamilyDef => ({ ...famById.get(r.family as FamilyId)!, title: { en: r.name.en, he: isoRuns(r.name.he) }, levels: r.steps.map((s) => s.def) });
  const famCard = (f: FamilyDef) => {
    const cd = cards.get(f.id)!;
    const lv = cd.lv;
    // Drums: no keys and no tempo bands — the level worked on of the family's levels, and a pip per level done.
    // Bass / guitar (final bass check): their families have 4–18 levels, not the piano's 7 — same card. Piano too
    // (PIANO_AUDIT I6: its families have 7–17 levels; "level 2.3 / 7" was the tempo band), with its key heat row.
    {
      const cur = cd.cur;
      // Owner 2026-11-25: when the family's page has nothing but its levels, the card itself starts practice (the brief,
      // then the coach from where the player is; stopped earlier today, it continues there). A small button beside it
      // still opens the levels.
      const direct = !!onFamilyPractise && !!cd.direct;
      // review 1 (S2): a card still being read answers a tap at once (its "starts practice" test, one drill)
      const tap = () => (onFamilyPractise && (cd.direct ?? familyDirect(f, ds)) ? onFamilyPractise(f) : onFamily(f));
      // review 2 (SF1): a card still being read says so — `data-family-direct="pending"` until its "starts practice" test is
      // known (a selector for a non-direct card, :not([data-family-direct]), waits for the answer), and aria-busy
      const loading = !!onFamilyPractise && cd.direct === undefined;
      // Polish 2026-12-08 (the approved chrome preview): a tile is the name and one quiet hint line (stage, keys) over a
      // thin bar in the one accent; no play circle, no pips, no heat row. One tap opens it (a family whose page holds only
      // its levels starts practice, owner 2026-11-25); its levels stay one small quiet icon away.
      const keysOk = !drums && lv > 0 ? (cd.cells ?? []).filter((c) => c.status === 'ok' || c.status === 'strong').length : 0;
      const doneN = (cd.done ?? []).filter(Boolean).length;
      const card = (
        <Tap key={f.id} className="drill-family c2-fam" onClick={tap} data-family={f.id} data-steps={f.levels.map((l) => l.id).join(' ')} data-family-direct={direct ? '1' : loading ? 'pending' : undefined} data-family-loading={loading ? '1' : undefined} aria-busy={loading || undefined}>
          <span className="c2-txt">
            <b title={f.title[lang]} dir="auto">
              <BidiText text={f.title[lang]} />
              {todayLevels && f.levels.some((l) => todayLevels.has(l.id)) && <TodayMark lang={lang} short />}
            </b>
            <small>
              {tx.level} <span className="lvl">{cur ? f.levels.indexOf(cur) + 1 : '…'}</span> / {f.levels.length}
              {keysOk > 0 && (
                <>
                  {' · '}
                  {tx.keys} <bdi dir="ltr">{keysOk}/12</bdi>
                </>
              )}
            </small>
            <span className="c2-bar c2-fam-bar" aria-hidden="true">
              <i style={{ width: `${Math.min(92, (100 * doneN) / Math.max(1, f.levels.length))}%` }} />
            </span>
          </span>
          {direct && <span className="sr-only">{lang === 'he' ? 'מתחיל תרגול' : 'Starts practice'}</span>}
          {!direct && <LineIcon k="chev" size={16} className="c2-chev" />}
        </Tap>
      );
      if (!direct) return card;
      return (
        <div key={f.id} className="drill-family-wrap c2-fam-wrap">
          {card}
          <Tap className="drill-family-levels c2-fam-levels" onClick={() => onFamily(f)} aria-label={lang === 'he' ? `השלבים של ${f.title[lang]}` : `${f.title[lang]}: stages`} title={lang === 'he' ? 'השלבים' : 'Stages'} data-family-levels={f.id} data-steps={f.levels.map((l) => l.id).join(' ')}>
            <LineIcon k="level" size={18} />
          </Tap>
        </div>
      );
    }
  };
  const show = (x: DrillTopic) => topic === 'all' || topic === x;
  return (
    <main className="drills-screen c2-drills" data-drills="hub">
      {head}
      {/* Polish 2026-12-08: the By topic / By key switch first (the owner practises by key); the week's mix, the blurb and
          the MIDI hint move under the groups */}
      {!drums && onPView && <ViewSwitch view={pView ?? 'topic'} onView={onPView} lang={lang} />}
      {/* (GUITAR_DEEPENING §5's first add-on picker gave way to the style chips at the course start — SPEC-STYLE-FOCUS §3.) */}
      {/* 0.64 (owner): in an instrument course technique is that instrument's only — no switching to another one here. */}
      {!['keys', 'guitar', 'bass', 'drums'].includes(settings.activeCourse ?? 'ear') && (
      <div className="chips drill-inst" role="radiogroup" aria-label={tx.instrument}>
        {(['piano', 'guitar', 'bass', 'drums'] as const).map((i) => (
          <Chip role="radio" key={i} on={(ds.instrument ?? 'piano') === i} onClick={() => onInstrument(i)} data-inst={i}>
            {tx.insts[i]}
          </Chip>
        ))}
        {onVoice && (
          <Button size="sm" variant="ghost" role="radio" aria-checked={false} onClick={onVoice} data-inst="voice">
            {lang === 'he' ? 'קול' : 'Voice'}
          </Button>
        )}
      </div>
      )}
      {!drums && pView === 'key' && keyGrid ? (
        keyGrid(<div className="drill-families">{fams.filter((f) => GENERAL_FAMILY(f.id)).map(famCard)}</div>)
      ) : (
      <>
      {drums && onKit && <KitCard kit={settings.drumKit} lang={lang} onSetup={onKit} onKit={onKitSave} />}
      {/* DRUMS_NICHE_PLAN d-song L8: drum your own song's form over a typed chord chart. */}
      {drums && <DrumSongCard lang={lang} onRun={onRun} />}
      {/* two chip rows each start with a small label, so the two "All" chips are told apart (one row needs none) */}
      {tfShown && tree && (
        <div className="drill-chip-line">
          <span className="drill-chip-label" id="drill-track-label">
            {lang === 'he' ? 'מסלול' : 'Track'}
          </span>
          <div className="chips drill-tracks" role="radiogroup" aria-labelledby="drill-track-label" data-drill-track-filter={tf}>
            {TRACK_FILTERS.map((x) => (
              <Chip role="radio" key={x} on={tf === x} onClick={() => setTf(x)} data-track-filter={x}>
                {TRACK_FILTER_NAME[x][lang === 'he' ? 'he' : 'en']}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <div className={tfShown && tree ? 'drill-chip-line' : undefined} style={tfShown && tree ? undefined : { display: 'contents' }}>
      {tfShown && tree && (
        <span className="drill-chip-label" id="drill-topic-label">
          {lang === 'he' ? 'נושא' : 'Topic'}
        </span>
      )}
      <div ref={chipsRef} className="chips drill-topics" role="tablist" {...(tfShown && tree ? { 'aria-labelledby': 'drill-topic-label' } : { 'aria-label': lang === 'he' ? 'נושאים' : 'Topics' })}>
        {topics.map((x) => (
          <Chip role="tab" key={x} on={topic === x} onClick={() => setTopic(x)} data-topic={x}>
            {tree && x !== 'other' && treeTopics.includes(x) ? (
              // an area name stays English in every language (owner 2026-11-29), Repertoire and Études included
              <>
                <bdi translate="no" data-axis="1">
                  {tree.areas.find((a) => a.id === x)!.name}
                </bdi>
                {/* the area's level, lighter; none yet = the name alone, never "0" */}
                {levelText(areaLevel(x), lang) && <span className="tt-cl" data-topic-level={areaLevel(x)!}>{` · ${levelText(areaLevel(x), lang)}`}</span>}
              </>
            ) : (
              <TopicLabel k={x} inst={ds.instrument} lang={lang} />
            )}
          </Chip>
        ))}
      </div>
      </div>
      {topic === 'all' && todayPart}
      {/* SPEC-CONTENT-PREREQ B (mockup frame 7): the improvisation level test's offer at the top of Improvisation — the jazz
          track only, only while a rule is closed above the known Lines level; Not now hides it on this device */}
      {topic === 'improv' && improvOffer && (
        <ImprovTestOffer lang={lang} units={2} onStart={() => onImprovTest?.()} onNotNow={() => (lsSet(IMPROV_OFFER_KEY, '1'), setImprovOfferOff(true))} />
      )}
      {/* one area's tab: its level bar (the approved card, ui/LevelBar.tsx), never on "All" */}
      {areaRow && !areaCards && <AreaBarCard row={areaRow} lang={lang} open={{ drill: openGapTarget, closed: (id) => closedSteps(items).get(id) ?? null }} onCheck={() => onTest({ kind: 'area', areas: [areaRow.def.id] }, areaRow.bar?.next ?? null)} />}
      {areaRow && areaCards && (
        <div className="tt-trackcards" data-area-track-cards={areaRow.def.id}>
          {[...(areaCards.shared ? [{ track: 'shared' as const, row: areaCards.shared }] : []), ...areaCards.byTrack].filter((x) => x.row.levelBar).map((x) => (
            <div key={x.track} className="tt-trackcard" data-area-track-card={x.track}>
              <p className="tt-trackcard-h">
                <TrackLabel t={x.track} lang={lang} />
              </p>
              <AreaBarCard row={x.row} lang={lang} open={{ drill: openGapTarget, closed: (id) => closedSteps(items).get(id) ?? null }} onCheck={() => onTest({ kind: 'area', areas: [x.row.def.id] }, x.row.bar?.next ?? null)} />
            </div>
          ))}
        </div>
      )}
      {tree && (topic === 'all' || treeTopics.includes(topic)) ? (
        <TopicTree
          tree={tree}
          trackView={trackView}
          lang={lang}
          topic={topic}
          items={items}
          areaLevel={areaLevel}
          subMarks={subMarks}
          progressOf={(s) => levelProgress(s.def, items, ds.keyOrder)}
          directOf={(r) => (onFamilyPractise ? cards.get(r.family)?.direct : false)}
          todayOf={todayLevels ? (r) => r.steps.some((s) => todayLevels.has(s.id)) : undefined}
          todayMark={<TodayMark lang={lang} short />}
          openSubs={openSubs}
          onOpenSub={(s) => openGroup(`sub:${s}`)}
          onRow={(r, steps) => {
            const rf = rowFamily(r);
            // review 1 (S2): a row still being read answers a tap at once (its "starts practice" test, one drill)
            if (!steps && onFamilyPractise && (cards.get(r.family)?.direct ?? familyDirect(rf, ds))) onFamilyPractise(rf, r.id);
            else {
              const sub = tree.areas.flatMap((a) => a.subs).find((x) => x.id === r.sub);
              onFamily(rf, r.id, sub ? { name: sub.name, marks: subMarks(sub.id) } : undefined);
            }
          }}
          onExtra={(k) => {
            if (k === 'licks') onVocab?.('all');
            else if (k === 'phrases') onVocab?.('phrases');
          }}
          lead={lhRow}
        />
      ) : null}
      {famTopics.filter(show).map((k) => (
        <section key={k} className={`drill-topic ${folded(k) ? 'c2-folded' : ''}`} data-drill-topic={k}>
          {topic === 'all' && (
            <h2 className="c2-gt">
              <TopicLabel k={k} inst={ds.instrument} lang={lang} />
            </h2>
          )}
          <div className="drill-families">{shownOf(k).map(famCard)}</div>
          {folded(k) && (
            <Tap className="c2-link c2-more" onClick={() => openGroup(k)} data-topic-more={k}>
              {lang === 'he' ? `להציג הכל (${groupFams(k).length})` : `Show all (${groupFams(k).length})`}
            </Tap>
          )}
        </section>
      ))}
      {/* IA 2026-12-07 / owner 2026-12-19: licks are Drills content (Improvisation › Vocabulary) — the Licks topic and My
          phrases (what was captured in Encore) open the Vocabulary pane here; a course without the topic tree lists them here. */}
      {topic === 'all' && !drums && !tree && !!settings.activeCourse && courseHasLicks(settings.activeCourse) && (
        <section className="drill-topic drill-licks" data-drill-topic="licks">
          <h2 className="c2-gt">{lang === 'he' ? 'ליקים' : 'Licks'}</h2>
          <div className="drill-families">
            <Tap className="drill-family drill-songs-link" onClick={() => onVocab?.('all')} data-topic-link="licks">
              <b>{lang === 'he' ? 'ליקים' : 'Licks'}</b>
              <small>{lang === 'he' ? <>ליקי גישה, כיתורים, ליקים על <bdi dir="ltr">ii–V</bdi></> : 'Approach licks, enclosures, licks over ii–V'}</small>
            </Tap>
            <Tap className="drill-family drill-songs-link" onClick={() => onVocab?.('phrases')} data-topic-link="phrases">
              <b>{lang === 'he' ? 'הפראזות שלי' : 'My phrases'}</b>
              <small>{lang === 'he' ? 'מה שתפסת בהדרן' : 'What you captured in Encore'}</small>
            </Tap>
          </div>
        </section>
      )}
      {/* Songs (owner 2026-11-07): public-domain songs to play — the melody, the chords, or both hands. */}
      {topic === 'all' && !drums && (
        <Tap className="drill-family drill-songs-link" onClick={() => setTopic('songs')} data-topic-link="songs">
          <b>{TOPIC_NAME.songs[lang]}</b>
          <small>{lang === 'he' ? `${SONGBOOK.length} שירים מוכרים — מנגינה ואקורדים` : `${SONGBOOK.length} well-known songs — melody and chords`}</small>
        </Tap>
      )}
      {topic === 'songs' && (
        <section className="drill-songs" data-drill-songs="1">
          <h2>{TOPIC_NAME.songs[lang]}</h2>
          <small className="field-hint">{lang === 'he' ? 'מנגינות ואקורדים משירים מוכרים (נחלת הכלל)' : 'Melodies and chords of well-known songs (public domain)'}</small>
          <SongList lang={lang} ds={ds} onRun={onRun} />
        </section>
      )}
      {show('mine') && !drums && (
        <>
          <h2 className="c2-gt c2-mine">{tx.mine}</h2>
          <div className="drill-levels">
        {(settings.customDrills ?? []).filter((c) => (c.instrument ?? 'piano') === (ds.instrument ?? 'piano')).map((c) => (
          <div key={c.id} className="drill-level">
            <span className="n">✎</span>
            <Button size="sm" variant="ghost" onClick={() => onCreate(c)}>
              {c.name}
            </Button>
            <Button size="sm" variant="tonal" onClick={() => onRun(customKeys(c, ds.keyOrder).map((k) => customToDrill(c, k)))}>
              <Icon k="play" /> {tx.allKeys}
            </Button>
          </div>
        ))}
        <Button size="md" variant="ghost" onClick={() => onCreate()} data-drills-create="1">
          <Icon k="plus" /> {tx.create}
        </Button>
          </div>
        </>
      )}
      </>
      )}
      {!(pView === 'key' && keyGrid) && channelStrip}
      <p className="c2-note drills-sub" dir="auto" data-drills-sub="1">{drillsBlurb(drillCourseOf(ds.instrument), myTracks)[lang]}</p>
      {inputSource('keys').src !== 'midi' && (ds.instrument ?? 'piano') === 'piano' && <p className="c2-note">
          <HeText text={tx.noMidi} lang={lang} />
        </p>}
      <div className="drill-actions">
        <Button size="md" variant="ghost" onClick={onSettings} data-drills-settings="1">
          {tx.settings}
        </Button>
      </div>
      {/* SPEC-DESIGN-PASS §6.4: the level test is a quiet row at the end (Me holds its main door), never a full-width primary */}
      <Rows className="drills-test-row">
        <Row icon={<RowIcon k="find" />} name={tx.test} onClick={() => onTest()} data-drills-test="1" />
      </Rows>
    </main>
  );
}

/** Owner 2026-11-21: on a topic card, in how many of the 12 keys the skill is played well (fine or strong). */
export function KeysCount({ cells, lang }: { cells?: KeyCell[] | null; lang: Lang }) {
  const n = (cells ?? []).filter((c) => c.status === 'ok' || c.status === 'strong').length;
  // Owner 2026-11-29 (no discouraging zeros): before the first key is played well, say where it stands, never "0 / 12".
  const begun = (cells ?? []).filter((c) => c.takes > 0).length;
  if (n === 0) return <small data-keys-count={0}>{lang === 'he' ? (begun ? `סולמות: התחלתם ב-${begun}` : 'סולמות: עוד לא התחלתם') : begun ? `Keys: begun in ${begun}` : 'Keys: not started yet'}</small>;
  return <small data-keys-count={n}>{lang === 'he' ? `סולמות: ${n} / 12` : `Keys: ${n} / 12`}</small>;
}

/** The family card's key strip (key mastery): 12 thin cells in fifths order, a marker under weak keys. Piano, guitar and bass. */
export function HeatRow({ cells }: { cells?: KeyCell[] | null }) {
  return <KeyMap12 cells={cells} lang="en" label="" compact />;
}

/** A skill's 12-key map (key mastery): tap a key to practice the skill in it; weak keys named under the map. */
function SkillKeyMap({ lang, ds, f, items, start, onRun }: { lang: Lang; ds: DrillSettings; f: FamilyDef; items: Record<string, ItemState>; start?: number; onRun: (q: Drill[], i: number) => void }) {
  const sk = useMemo(() => skillKeysOf(f.id, items), [f.id, items]);
  const avail = useMemo(() => new Set(f.levels.flatMap((l) => levelKeys(l, ds.keyOrder))), [f, ds.keyOrder]);
  if (avail.size < 2) return null;
  const he = lang === 'he';
  const weak = sk?.weak ?? [];
  const line = weak.length ? (
    <>
      {he ? 'חלשים: ' : 'Weak: '}
      <bdi dir="ltr">{keyList(weak.slice(0, 4))}</bdi>
    </>
  ) : sk?.tried ? (
    he ? 'אין סולם חלש כרגע' : 'No weak key right now'
  ) : he ? (
    'עוד לא נמדד'
  ) : (
    'Not measured yet'
  );
  return (
    <div className="km-block" data-key-map-skill={f.id}>
      <div className="km-head">
        <b>{he ? 'סולמות' : 'Keys'}</b>
        <small>{line}</small>
      </div>
      <KeyMap12
        cells={sk?.cells}
        lang={lang}
        label={he ? `${f.title.he}: סולמות` : `${f.title.en}: keys`}
        has={(k) => avail.has(k)}
        onKey={(k) => {
          const q = inKeyDrills(f, items, ds.keyOrder, k, start, ds.instrument ?? 'piano');
          if (q.length) onRun(q, 0);
        }}
      />
    </div>
  );
}

// familyDirect (owner 2026-11-25: a family card that starts practice at once) lives with the hub's cards (hubCards.ts)
export { familyDirect };

/** GUITAR_DEEPENING: the quick lesson behind a new guitar family (ear, comping, Barry Harris, prog), opened on demand. */
function FamilyLesson({ family, settings }: { family: string; settings: Settings }) {
  const [open, setOpen] = useState(false);
  const id = FAMILY_LESSON[family];
  const lesson = id ? MINI_LESSONS[id] : undefined;
  if (!lesson) return null;
  const lang = settings.uiLang;
  return (
    <>
      <Button size="md" variant="ghost" className="family-lesson" onClick={() => setOpen(true)} data-family-lesson={lesson.id}>
        {lang === 'he' ? 'שיעור קצר' : 'Quick lesson'}: {lesson.title[lang]}
      </Button>
      {open && <MiniLessonPlayer t={STRINGS[lang]} settings={settings} lesson={lesson} name={null} onFinish={() => setOpen(false)} />}
    </>
  );
}

/** The steps shown closed on this device (the step shows opened, edged in the accent, once when it opens; docs/mock-closed-step.html). */
const CLOSED_SEEN_KEY = 'toneturn.closedSeen';
/** SPEC-CONTENT-PREREQ B: the improvisation test's offer was put off on this device ("Not now"). */
const IMPROV_OFFER_KEY = 'toneturn.improvTestOfferOff';
function readClosedSeen(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLOSED_SEEN_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}
function writeClosedSeen(s: ReadonlySet<string>): void {
  try {
    localStorage.setItem(CLOSED_SEEN_KEY, JSON.stringify([...s]));
  } catch {
    /* private mode */
  }
}

export function FamilyView({ lang, ds, bassTuning, f, items, start, onRun, todayLevels, assigned, onPage, pieceLevels, row, placedState }: { /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: a placed step no take has played — confirmed ("Placed") or not yet ("Not yet checked"). */ placedState?: ReadonlyMap<string, PlacedState>; /** The bass's tuning (the key index's settings key). */ bassTuning?: string; /** A By topic row's step list (SPEC-PRACTICE-BY-SUBAREA §2.1): each step's level, keys and marks, with their legend; its sub-area's level and bands (docs/mock-drills-levels.html). */ row?: { sub: { name: { en: string; he: string }; marks: SubMarks | null } | null }; /** SPEC-REPERTOIRE-READING §2.9 (c): levels used in a piece in progress (level id → the piece's title). */ pieceLevels?: Map<string, string> | null; /** A level's item page (its rung on the key page; the week's key first). */ onPage?: (levelId: string, root: number) => void; lang: Lang; ds: DrillSettings; f: FamilyDef; items: Record<string, ItemState>; start?: number; onRun: (q: Drill[], i: number) => void; /** §3.4 / §5.1: the marks — part of today, assigned. */ todayLevels?: Set<string> | null; assigned?: Set<string> }) {
  const cur = hubFamilyLevel(f, items, ds.keyOrder, start, ds.instrument ?? 'piano');
  const [open, setOpen] = useState<string>(cur.id);
  // SPEC-PRACTICE-KEYS §3: the family split by scale family (major · minor · melodic/harmonic modes · symmetric) where
  // it has more than one; a level shows under every group one of its items is in.
  // Technique gaps 2026-12-07: the scales list's scale-type tabs (major / minor / symmetric) — its Symmetric tab also
  // lists the symmetric scales of the modes family (whole-tone, diminished), so the tab holds every symmetric scale.
  const symExtra = useMemo(() => {
    if (f.id !== 'scales') return [] as LevelDef[];
    const mm = familiesOf(ds.instrument ?? 'piano').find((x) => x.id === 'k-mmhm');
    return (mm?.levels ?? []).filter((l) => l.specs.some((_, k) => specDrills(l, k, ds.keyOrder).slice(0, 1).some((d) => facetGroup(d) === 'symmetric')));
  }, [f.id, ds.instrument, ds.keyOrder]);
  const pool = useMemo(() => [...f.levels, ...symExtra], [f, symExtra]);
  const levelGroups = useMemo(() => new Map(pool.map((l) => [l.id, new Set(symExtra.includes(l) ? ['symmetric' as FacetGroup] : l.specs.flatMap((_, k) => specDrills(l, k, ds.keyOrder).slice(0, 1).map((d) => facetGroup(d))))])), [pool, symExtra, ds.keyOrder]);
  const famGroups = (['major', 'minor', 'mmhm', 'symmetric'] as FacetGroup[]).filter((g) => pool.some((l) => levelGroups.get(l.id)?.has(g)));
  const [grp, setGrp] = useState<FacetGroup | 'all'>('all');
  const levels = grp === 'all' ? f.levels : pool.filter((l) => levelGroups.get(l.id)?.has(grp));
  // drills perf: each level's "done" and status ladder, read once per item snapshot (not on every open / close of a row)
  const status = useMemo(() => new Map(pool.map((l) => [l.id, { done: levelDone(l, items, ds.keyOrder), ladder: levelLadder(l, items, ds.keyOrder) }])), [pool, items, ds.keyOrder]);
  const treeSteps = useMemo(() => (row ? new Map((rowSteps(f) ?? []).map((s) => [s.id, s])) : null), [row, f, ds.instrument]);
  const sm = row?.sub?.marks ?? null;
  // the closed steps (docs/mock-closed-step.html), the piano's only; a step shown closed here and open now is edged once (no "New" word)
  const closedMap = closedSteps(items); // piano step ids only: another instrument's steps are never in it
  const anyClosed = !!closedMap && levels.some((l) => closedMap.has(l.id));
  const newlyOpen = useMemo(() => {
    const seen = readClosedSeen();
    return new Set(f.levels.filter((l) => seen.has(l.id) && !closedMap?.has(l.id)).map((l) => l.id));
  }, [f, closedMap]);
  useEffect(() => {
    const seen = readClosedSeen();
    for (const l of f.levels) {
      if (closedMap?.has(l.id)) seen.add(l.id);
      else seen.delete(l.id);
    }
    writeClosedSeen(seen);
  }, [f, closedMap]);
  const [showRev, setShowRev] = useState(false);
  const [showUp, setShowUp] = useState(false);
  // §6.6: the placed marks on the rows drawn (a closed step keeps its lock), each with its legend entry
  const placedShown = new Set(levels.filter((l) => !closedMap?.has(l.id)).map((l) => placedState?.get(l.id)).filter((x): x is PlacedState => !!x));
  return (
    <div className="drill-levels">
      {ds.instrument !== 'drums' && <SkillKeyMap lang={lang} ds={ds} f={f} items={items} start={start} onRun={onRun} />}
      {famGroups.length > 1 && (
        <div className="chips key-groups" role="tablist" aria-label={lang === 'he' ? 'משפחת סולמות' : 'Scale family'}>
          {(['all', ...famGroups] as const).map((g) => (
            <Chip role="tab" key={g} on={grp === g} onClick={() => setGrp(g)} data-family-group={g}>
              {g === 'all' ? (lang === 'he' ? 'הכל' : 'All') : GROUP_NAME[g][lang]}
            </Chip>
          ))}
        </div>
      )}
      {(() => {
      const levelRow = (l: LevelDef, band?: StepBand) => {
        const { done, ladder } = status.get(l.id)!;
        // docs/mock-closed-step.html: a step waiting for its Harmony step keeps its place, dimmed, the lock in the
        // ladder's slot and one "Needs:" line; the whole row opens that Harmony step (the one gate, needs.ts)
        const c = closedMap?.get(l.id);
        if (c)
          return (
            <div key={l.id} className="drill-level-block">
              <Tap className={`drill-level cs-closed ${band === 'now' ? 'tt-now' : ''}`} onClick={() => openStep(c.open)} data-level={l.id} data-step-band={band} data-closed-open={c.open}>
                <span className="n">{treeSteps ? f.levels.indexOf(l) + 1 || l.level : l.level}</span>
                <span>
                  <LevelTitle l={l} lang={lang} />
                  <LevelMeta l={l} lang={lang} />
                  {treeSteps?.get(l.id) && <StepMeta step={treeSteps.get(l.id)!} marks={sm} lang={lang} />}
                  <NeedsLine c={c} lang={lang} />
                </span>
                <ExerciseSignature plain sig={levelSig(l, ds.keyOrder)} lang={lang} className="lvl-sig" />
                <span className="lvl-ladder cs-ladder" aria-label={lang === 'he' ? 'סגור' : 'closed'}>
                  <LockIcon />
                </span>
              </Tap>
            </div>
          );
        const fresh = newlyOpen.has(l.id);
        return (
          <div key={l.id} className="drill-level-block">
            <Tap className={`drill-level ${done ? 'done' : ''} ${l.id === cur.id ? 'current' : ''} ${band === 'now' ? 'tt-now' : ''} ${fresh ? 'cs-opened' : ''}`} onClick={() => setOpen(open === l.id ? '' : l.id)} aria-expanded={open === l.id} data-level={l.id} data-step-band={band} data-opened-new={fresh ? '1' : undefined}>
              <span className="n">{treeSteps ? f.levels.indexOf(l) + 1 || l.level : l.level}</span>
              <span>
                <LevelTitle l={l} lang={lang} />
                {todayLevels?.has(l.id) && <TodayMark lang={lang} short />}
                {assigned?.has(`level:${l.id}`) && <AssignMark lang={lang} />}
                {pieceLevels?.has(l.id) && <PieceMark lang={lang} title={pieceLevels.get(l.id)} />}
                <LevelMeta l={l} lang={lang} />
                {treeSteps?.get(l.id) && <StepMeta step={treeSteps.get(l.id)!} marks={sm} lang={lang} />}
              </span>
              <ExerciseSignature plain sig={levelSig(l, ds.keyOrder)} lang={lang} className="lvl-sig" />
              {/* BUILD-PLAN D4: the one status ladder (the five stars stay internal: badges, XP, the path's seal); §6.6 a placed
                  step no take has played shows "Placed" or "Not yet checked" in its place */}
              <span className="lvl-ladder" data-level-status={placedState?.get(l.id) ? `placed-${placedState.get(l.id)}` : ladder.top}>
                {placedState?.get(l.id) ? <PlacedMark state={placedState.get(l.id)!} lang={lang} /> : <StatusLadder ladder={ladder} lang={lang} compact />}
              </span>
            </Tap>
            {open === l.id && onPage && <LevelPageLink lang={lang} ds={ds} bassTuning={bassTuning} levelId={l.id} onPage={onPage} />}
            {open === l.id && <LevelGrid lang={lang} ds={ds} level={l} items={items} onRun={onRun} />}
          </div>
        );
      };
      // docs/mock-drills-levels.html (owner 2026-12-18): a By topic row's steps in three bands by the SUB-AREA's level —
      // Review (folded to one line), Now (the level worked toward, open, edged in the accent), Above (two, then "N more")
      if (!treeSteps || !sm || sm.now === null) return levels.map((l) => levelRow(l));
      const lvOf = (l: LevelDef) => treeSteps.get(l.id)?.level ?? null;
      const by = (b: StepBand) => levels.filter((l) => stepBand(lvOf(l), sm.now) === b);
      const rev = by('review');
      const nowL = by('now');
      const up = by('above');
      const upShown = showUp ? up : up.slice(0, 2);
      const revLv = rev.map(lvOf).filter((x): x is number => x !== null);
      const revLo = revLv.length ? Math.min(...revLv) : 0;
      const revHi = revLv.length ? Math.max(...revLv) : 0;
      const he = lang === 'he';
      return (
        <>
          {row?.sub && sm?.level != null && (
            <div className="tt-sub-h tt-steps-sub" data-steps-sub-level={sm.level}>
              <span dir="auto">
                <BidiText text={treeText(row.sub.name, lang)} />
              </span>
              <LevelPill n={sm.level} lang={lang} />
            </div>
          )}
          {rev.length > 0 && (
            <>
              <div className="tt-band" data-band="review"><b>{he ? 'חזרה' : 'Review'}</b></div>
              {showRev ? (
                rev.map((l) => levelRow(l, 'review'))
              ) : (
                <Tap className="tt-fold" onClick={() => setShowRev(true)} data-band-fold="review">
                  <span>
                    {levelSpan(revLo, revHi, lang)}
                    {` · ${he ? (rev.length === 1 ? 'שלב אחד' : countNoun(rev.length, 'שלבים', 'he')) : rev.length === 1 ? '1 step' : countNoun(rev.length, 'steps', 'en')}`}
                  </span>
                  <span className="tt-fold-go">{he ? 'להציג' : 'Show'}</span>
                  <LineIcon k="down" size={16} />
                </Tap>
              )}
            </>
          )}
          {nowL.length > 0 && (
            <>
              <div className="tt-band tt-band-now" data-band="now"><b>{he ? `עכשיו · לקראת ${levelLabel(sm.now, lang)}` : `Now · toward ${levelLabel(sm.now, lang)}`}</b></div>
              {nowL.map((l) => levelRow(l, 'now'))}
            </>
          )}
          {up.length > 0 && (
            <>
              <div className="tt-band" data-band="above"><b>{he ? 'מעל הרמה שלך' : 'Above your level'}</b></div>
              {upShown.map((l) => levelRow(l, 'above'))}
              {up.length > upShown.length && (
                <Tap className="c2-link c2-more" onClick={() => setShowUp(true)} data-band-more="above">
                  {he ? `עוד ${countNoun(up.length - upShown.length, 'שלבים', 'he')}` : up.length - upShown.length === 1 ? '1 more step' : `${up.length - upShown.length} more steps`}
                </Tap>
              )}
            </>
          )}
        </>
      );
      })()}
      {(treeSteps || anyClosed || placedShown.size > 0) && <TreeLegend marks={new Set([...(treeSteps ? stepMarks([...treeSteps.values()], sm) : []), ...(treeSteps && sm?.level != null ? (['pill'] as const) : []), ...(treeSteps && sm && sm.now !== null ? (['bandRev', 'bandNow'] as const) : []), ...(anyClosed ? (['closed'] as const) : []), ...(placedShown.has('confirmed') ? (['placed'] as const) : []), ...(placedShown.has('unconfirmed') ? (['unchecked'] as const) : [])])} lang={lang} />}
    </div>
  );
}

/** A family's level row → the level's item page (its rung on the key page, the week's key first); none for key-free levels. */
function LevelPageLink({ lang, ds, bassTuning, levelId, onPage }: { lang: Lang; ds: DrillSettings; bassTuning?: string; levelId: string; onPage: (levelId: string, root: number) => void }) {
  // the link needs the key index: the app's one shared job (keyIndexStore.ts) — asked for in idle time, never built on this
  // render's thread (an open level's row drew it at the page's first frame: the page froze for the whole build)
  const key = keyIndexKey(ds, bassTuning);
  useEffect(() => {
    if (key) ensureKeyIndex(key, { fams: () => shownFamilies({ ...ds, bassTuning }), order: ds.keyOrder });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const ready = useSyncExternalStore(subscribeKeyIndex, () => keyIndexState(key)?.idx ?? null);
  const root = ready ? rungKeyIfBuilt(levelId, ds, bassTuning) : null;
  if (root === null || root === undefined) return null;
  return (
    <Button size="sm" variant="ghost" className="level-page-open" onClick={() => onPage(levelId, root)} data-level-page={levelId}>
      {lang === 'he' ? 'הדף של השלב' : "The stage's page"}
    </Button>
  );
}

/** Bass levels (0.64): the level's tempo (start → target) and its exam / bagrut tags (B14), small and quiet. */
const GRADE_HE: Record<string, string> = { 'session: playback': 'מיומנויות סשן: חיקוי', 'session: improvising': 'מיומנויות סשן: אלתור', 'walking core': 'ליבת הבס המהלך', reading: 'קריאה', 'time & groove': 'זמן וגרוב', transcription: 'תמלול', 'pieces with a band': 'יצירות עם להקה', '2-chorus solo': 'סולו של שני סבבים', 'sight-read improvisation': 'אלתור מקריאה ראשונה', improvisation: 'אלתור', ballad: 'בלדה', blues: 'בלוז' };
function LevelMeta({ l, lang }: { l: LevelDef; lang: Lang }) {
  const g = l as GuitarLevelDef;
  const tempo = levelTempoOf(l);
  if (!tempo && !g.exam?.length) return null;
  return (
    // docs/mock-drills-levels.html: the line runs in the page's direction (Hebrew from the right), the tempo range alone
    // in its own LTR isolate
    <small className="level-meta" data-level-exam={g.exam?.map((e) => `${e.board} ${e.grade}`).join(', ') || undefined}>
      {tempo && (
        <bdi dir="ltr" className="lm-tempo">
          {g.sub?.startsWith('♪') ? '♪' : '♩'} {tempo[0]}→{tempo[1]}
        </bdi>
      )}
      {g.exam?.map((e) => (
        <span key={`${e.board}${e.grade}`} className="lm-exam">
          {e.board === 'Bagrut' && lang === 'he' ? 'בגרות' : e.board} {lang === 'he' ? (GRADE_HE[e.grade] ?? e.grade) : e.grade}
        </span>
      ))}
    </small>
  );
}

/** A guitar / bass variant's short name: its title without the key, tempo or progression parts. */
export function variantName(d: Drill | undefined, lang: Lang): string {
  if (!d) return '';
  return d.title[lang].split(' · ')[0];
}

function LevelGrid({ lang, ds, level, items, onRun }: { lang: Lang; ds: DrillSettings; level: LevelDef; items: Record<string, ItemState>; onRun: (q: Drill[], i: number) => void }) {
  const tx = T[lang];
  const keys = levelKeys(level, ds.keyOrder);
  if (ds.instrument === 'drums') {
    // Drums: no keys — the level's variants (stickings, grooves, fills), one cell each, shaded by the tempo reached.
    const row = levelDrills(level, ds.keyOrder);
    // The personal speed record (DRUMS_NICHE_PLAN): the level's fastest clean take, against its tempo.
    const rec = levelRecord(row, items, itemTargetBpm);
    return (
      <div className="drill-opts">
        <Button size="md" variant="primary" onClick={() => onRun(row, 0)} data-level-start={level.id}>
          <Icon k="play" /> {lang === 'he' ? 'כל הווריאציות' : 'All variations'}
        </Button>
        <small className="field-hint drum-record" data-drum-record={rec?.bpm ?? 0}>
          {rec ? (
            <>
              {lang === 'he' ? 'שיא אישי' : 'Personal record'} <bdi dir="ltr">♩{rec.bpm}</bdi>
              {lang === 'he' ? ` · וריאציה ${rec.variant} · טמפו השלב ` : ` · variation ${rec.variant} · stage tempo `}
              <bdi dir="ltr">♩{rec.target}</bdi>
              {rec.day ? <> · <bdi dir="ltr">{rec.day}</bdi></> : null}
            </>
          ) : lang === 'he' ? (
            'שיא אישי: עוד אין ביצוע נקי.'
          ) : (
            'Personal record: no clean take yet.'
          )}
        </small>
        {row.some((d) => d.goal.drum?.splash) && (
          <small className="field-hint" data-splash-note="1">
            {lang === 'he' ? 'ספלאש מול צ׳יק נמדד ב-MIDI בלבד: לפי צליל הספלאש של הערכה או לפי פתיחת הפדל (CC4). ערכה שלא שולחת אף אחד מהם נמדדת רק על התזמון. במיקרופון זה לא נשמע באמינות.' : 'Splash vs chick is measured by MIDI only: the kit’s splash note or the pedal’s openness (CC4). A kit that sends neither is judged on timing only. A microphone can’t hear it reliably.'}
          </small>
        )}
        {(level as { needsTeacherCheck?: boolean }).needsTeacherCheck && (
          <small className="field-hint teacher-check" data-teacher-check="1">
            {lang === 'he' ? 'התבנית עוד לא נבדקה בידי מורה.' : 'Pattern not yet teacher-checked.'}
          </small>
        )}
        <div className="heat drum-variants">
          {row.map((d, i) => {
            const st = items[d.itemId];
            const lvl = heatLevel(st);
            return (
              <Tap key={d.itemId} className={`heat-cell l${lvl}`} onClick={() => onRun(row, i)} title={d.title[lang]} aria-label={`${d.title[lang]} ${st?.cleanBpm ? `♩${st.cleanBpm}` : ''}`} data-variant={i + 1}>
                {i + 1}
              </Tap>
            );
          })}
        </div>
      </div>
    );
  }
  const texts = rowTexts(level.specs.map((_, si) => specDrills(level, si, ds.keyOrder)[0]), lang);
  return (
    <div className="drill-opts">
      <Button size="md" variant="primary" onClick={() => onRun(levelDrills(level, ds.keyOrder), 0)} data-level-start={level.id}>
        <Icon k="play" /> {tx.allKeys}
      </Button>
      <LevelRefs level={level} lang={lang} />
      <div className="heat" dir="ltr">
        {level.specs.map((_, si) => {
          const row = specDrills(level, si, ds.keyOrder);
          // Guitar / bass rows are variants, not hands: a caption names each one (the key cells follow).
          const piano = (ds.instrument ?? 'piano') === 'piano';
          return (
            <div key={si} className="heat-row" style={{ ['--cols' as string]: piano ? keys.length : row.length }}>
              {/* SPEC-EXERCISE-GLYPHS: a piano row says what it plays in glyphs and one text line (they replace its RH / LH / HT) */}
              {piano ? (
                <div className="heat-sig" dir={lang === 'he' ? 'rtl' : 'ltr'}>
                  <ExerciseSignature sig={row[0]?.sig} lang={lang} />
                  <small><BidiText text={texts[si]} /></small>
                </div>
              ) : (
                <>
                  <small className="heat-cap">{variantName(row[0], lang)}</small>
                  <span title={row[0]?.title[lang]}>{si + 1}</span>
                </>
              )}
              {row.map((d, i) => {
                const st = items[d.itemId];
                const lvl = heatLevel(st);
                return (
                  <Tap key={d.itemId} className={`heat-cell l${lvl}`} onClick={() => onRun(row, i)} aria-label={`${d.title[lang]} ${st?.cleanBpm ? `♩${st.cleanBpm}` : ''}`}>
                    {keyName(drillKeyOf(d), drillMinorOf(d) || facetGroup(d) === 'minor').replace('b', '♭').replace('#', '♯')}
                  </Tap>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The reference recordings of the standards a level is built on (owner 2026-11-11): one or two shown, more folded. */
function LevelRefs({ level, lang }: { level: LevelDef; lang: Lang }) {
  const ids = [...new Set(level.specs.map((s) => standardIdOfSpec(s)).filter((x): x is string => !!x && !!referenceOf(x)))];
  if (!ids.length) return null;
  if (ids.length <= 2)
    return (
      <div className="drill-refs" data-level-refs={ids.length}>
        {ids.map((id) => (
          <ListenOriginal key={id} id={id} lang={lang} />
        ))}
      </div>
    );
  return (
    <details className="drill-refs" data-level-refs={ids.length}>
      <summary>
        {lang === 'he' ? 'הקלטות מקור' : 'Original recordings'} <small dir="ltr">({ids.length})</small>
      </summary>
      {ids.map((id) => (
        <div key={id}>
          <p className="dr-tune" dir="ltr">
            {referenceOf(id)?.title}
          </p>
          <ListenOriginal id={id} lang={lang} compact />
        </div>
      ))}
    </details>
  );
}

/** Chords heard by a microphone can't be followed note by note: those items keep the timed take. */
const micChordsOf = (d: Drill): boolean => inputSource(d).src !== 'midi' && d.notes.some((n, k) => d.notes.some((o, j) => j !== k && Math.abs(o.beat - n.beat) < 1e-4));
/** No free-time step for this item: mic chords, a goal the microphone can't measure (loudness, pedal — it waits for a MIDI
 *  keyboard in the timed take), a checkpoint at target tempo, or automated runs (e2e) without ?rubato in the address. */
const noRubatoFor = (d: Drill, atTarget?: boolean): boolean => micChordsOf(d) || (inputSource(d).src !== 'midi' && micUnmeasurable(d).length > 0) || RUBATO_OFF || !!atTarget;

/**
 * Owner 2026-11-27: "I didn't know when it would end" — a coach session shows, all the time, how much of it is left and
 * how it is going (the same clock that ends it: its minutes from its start).
 */
export function CoachClock({ startedAt, minutes, takes, clean, lang, paused }: { startedAt: number; minutes: number; takes: number; clean: number; lang: Lang; /** Pause stops the clock: it neither ticks nor counts the pause once it ends (the run moves `startedAt` on). */ paused?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (paused) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, [paused]);
  const total = minutes * 60_000;
  const done = Math.max(0, Math.min(1, (now - startedAt) / total));
  const left = Math.max(0, Math.ceil((total - (now - startedAt)) / 60_000));
  const he = lang === 'he';
  const leftTx = left <= 0 ? (he ? 'זאת הנגינה האחרונה' : 'Last take') : left === 1 ? (he ? 'נשארה דקה' : '1 min left') : he ? `נשארו ${left} דק׳` : `${left} min left`;
  // owner 2026-11-27: "11 of 15" read as a goal that kept moving away — the takes are a running score, not a target
  const pct = takes ? Math.round((clean / takes) * 100) : 0;
  // owner (no discouraging zeros): after real practice never "0 clean (0%)" — the takes played until the first clean one
  const takesTx = !takes ? '' : clean > 0 ? (he ? ` · ${countNoun(clean, 'נקיות', 'he')} (${pct}%)` : ` · ${clean} clean (${pct}%)`) : he ? ` · ${countNoun(takes, 'נגינות', 'he')}` : ` · ${countNoun(takes, 'takes', 'en')}`;
  return (
    <div className="coach-clock" data-coach-clock={left}>
      <span className="coach-clock-bar" aria-hidden="true">
        <span style={{ width: `${Math.round(done * 100)}%` }} />
      </span>
      <span className="coach-clock-tx">
        {leftTx}
        {takesTx}
      </span>
    </div>
  );
}

function DrillRun({ onMode, subW, lang, ds, cal, queue, start, items, onTake, onEnd, headphones, onHeadphones, kit, onIndex, atTarget, fgOffer = true, onCalRefine, own, onOwn, coach: coachIn, coachBg, onKeyOrder, onTitle, onCoachStep, onItem, onDiag, chan, resumeKey, queueKey, autoEnd, freshCoach, teacherNote, jump, backTo, onKeyLead, onCloser, lickIds, lickBook, onImprovTest, onLeave, round, lessonFirst, phrases, ownEnd, planCounts }: { /** The next screen is the run's result: a list goes on to it by itself. */ ownEnd?: boolean; planCounts?: boolean; /** SPEC-CONTENT-PREREQ A.3: the learner's lick book (own licks are "Mine" in the rule picker's lick list). */ lickBook?: LickBook; /** A.4: the improvisation level test from the picker's closed group (the jazz track only). */ onImprovTest?: () => void; /** Owner 2026-12-21 (improvisation transcript): Send to Encore saves the selected bars as the learner's own phrase (save) and Fix notes takes it back before Encore's note fixing (drop). */ phrases?: { save: (l: Lick) => void; drop: (id: string) => void }; /** SPEC-LESSONS-PASS R1 (bug 2026-12-19): the run's one lesson gate before its session's first take (DrillsScreen: firstTakeLessonKey → App's gate). */ lessonFirst?: (lv: LevelDef | undefined, family: string, go: () => void, cancel: () => void) => void; /** SPEC-PRESENTATION-MODES: the running take's mode (the header's mode word; 'name' = a pattern's name, no chord). */ onMode?: (m: Mode | 'name' | null) => void; /** The tempo engine: the learner's working level per piano sub-area (a fresh item's first timed tempo reads it). */ subW?: CoachBackground['subW']; /** SKILLS-FIX §1.4 (K7): a promotion round's step. */ round?: RoundTakeStep | null; /** Build item 6: a key session's improvisation closer was played — the screen counts it (every third is unseen). */ onCloser?: (at: number) => void; /** SPEC-SESSION-FRAME: the frame's Back before the first take (the screen's own Back: its header is hidden under the frame). */ onLeave?: () => void; /** Lead rotation (owner 2026-12-12): a key session's planned lead was played — the screen stores it as the key's last lead. */ onKeyLead?: (rung: string, at: number, area?: string) => void; /** B5 W5: the learner's lick pool (ids) for the improvisation stages' lick cards. */ lickIds?: readonly string[]; /** Owner 2026-12-10 (jump between axes): the small icon button on a By key / By topic session that opens the other
   *  axis for the take's exercise / key (the session left is kept where it stopped). */ jump?: DrillJump; /** The session
   *  this one was jumped to from: the "Back to …" chip resumes it exactly. */ backTo?: { label: { en: string; he: string }; go: () => void }; /** SPEC-FINGERING (0.182): Settings → Fingering coach → Suggest fingering work (the in-run stop and train run). */ fgOffer?: boolean; /** SPEC-DIAGNOSTIC-FEEDBACK §5.3 / §5.5: the store's diagnosis writes. */ onDiag?: (op: DiagOp) => void; /** A teacher's assignment note (owner 2026-11-27: the homework's instructions were nowhere in the session). */ teacherNote?: string; /** Owner 2026-11-25 (storage/coachRun.ts): the run's place kept for the day — the coach's state after every take, a list's item; opening it again the same day continues it. */ resumeKey?: string; queueKey?: string; /** The run's ladder built afresh (a run reopened after a reload holds the saved one): Start over, or a save that can no longer be played. */ freshCoach?: () => FamilyDef | null; /** Inside the daily session: the coach's natural end goes back to the session by itself (no tap; the between-blocks card follows). */ autoEnd?: boolean; /** BUILD-PLAN phase 6: presentation by mastery (channelPlan.ts) — the strong channel, this week's mix, the day. */ chan?: RunChan; /** The coach moved to a step (today's plan keeps it: resume at the cell). */ onCoachStep?: (step: number) => void; /** An item changed without a take (the plateau's ceiling). */ onItem?: (st: ItemState) => void; /** The order of keys in a topic session (owner 2026-11-21: chromatic, or the circle of fifths up / down). */ onKeyOrder?: (o: KeyOrder) => void; /** SPEC-COACH-2 §3: where the player stands (self-report, level test) — the coach's start. */ coachBg?: CoachBackground; /** The practice coach (coach.ts): one family as a continuous, climbing, hands-free session; `queue` is unused. */ coach?: FamilyDef; /** The coach reports the item being played (the screen's title). */ /** The header's title: the take on the screen as it is drawn (a drawn item names the keys it plays); `id` = a plain run's item. */ onTitle?: (t: string, id?: string, sig?: ExerciseSig) => void; /** "I use a different fingering": the player's own numbers per item, and the change. */ own?: OwnFingerings; onOwn?: (o: OwnFingerings) => void; /** B7: the velocity range widened from a real MIDI take. */ onCalRefine?: (c: DrillCalibration) => void; atTarget?: boolean; onIndex?: (i: number) => void; lang: Lang; ds: DrillSettings; cal: DrillCalibration; queue: Drill[]; start: number; items: Record<string, ItemState>; onTake: DrillsProps['onTake']; onEnd: (takes: number, clean: number) => void; headphones?: boolean; onHeadphones?: (h: boolean) => void; kit?: Settings['drumKit'] }) {
  const [beat, setBeat] = useState(-1);
  const tx = T[lang];
  // Owner 2026-11-25: stopped mid-way, the run continues the same day where it stopped — the coach's saved state over the
  // ladder it walked (storage/coachRun.ts); "Start over" on the intro drops it.
  const [saved0, setSaved0] = useState<CoachSave | null>(() => {
    if (!coachIn || !resumeKey) return null;
    // the daily session's runs stay resumable all day (owner 2026-12-14); a Practice run ends with its session (2 h after its last take)
    const v = loadCoachRun(resumeKey, localDayOf(), Date.now(), autoEnd ? { as: 'day' } : {});
    if (!v) return null;
    // a saved run the app can no longer play (content changed since): dropped, a fresh session starts — never a blank screen
    if (coachRunPlayable(v, items, ds.keyOrder)) return v;
    clearCoachRun(resumeKey);
    return null;
  });
  // a run reopened after a reload carries the saved ladder: without a playable save (or on Start over) it is built afresh
  const [fresh0] = useState<FamilyDef | null>(() => (!saved0 && freshCoach ? freshCoach() : null));
  const coach = saved0 ? saved0.fam : (fresh0 ?? coachIn);
  const [i, setI] = useState(() => {
    if (coachIn || !queueKey || start !== 0) return start;
    const at = loadQueueAt(queueKey, undefined, queue.map((d) => d.itemId));
    return at !== null && at < queue.length ? at : start;
  });
  // The screen's header names the item being played (owner 2026-11-12: it kept the first item's title — "C major" over G).
  useEffect(() => void onIndex?.(i), [i]); // eslint-disable-line react-hooks/exhaustive-deps
  // AUDIT-DEPTH-3 C6: a solo chorus rewritten in the editor replaces its item in the queue (same item id).
  const [edited, setEdited] = useState<Record<number, Drill>>({});
  const [chorusEd, setChorusEd] = useState(false);
  const local = useRef<Record<string, ItemState>>({});
  // SPEC-DIAGNOSTIC-FEEDBACK §6.1: the run's looked marks (a void, Show me, Listen first); §5.3: the take right after a
  // void is traced as a normal take (never a probe, retention or review)
  const lookedIds = useRef<Set<string>>(new Set());
  const afterVoid = useRef<string | null>(null);
  // The practice coach: its state, the take it asks for, its line after a take, pause, and the session's end.
  const coachRef = useRef<CoachState | null>(coach ? (saved0 ? resumedState(saved0, Date.now(), { warmUp: !!autoEnd, lastSounding: lastSoundingOf(drillCourseOf(ds.instrument) as CourseId) }) : coachStart(coach, items, ds.keyOrder, Date.now(), coachBg)) : null);
  const freeOk = (d: Drill) => !noRubatoFor(d, atTarget || !!round);
  const [cTake, setCTake] = useState<CoachTake | null>(() => (coach && coachRef.current ? coachTake(coach, coachRef.current, items, ds.keyOrder, freeOk) : null));
  // SPEC-PRACTICE-LOOP §3.7: the learner's own tempo — marks above / below the coach's ask, kept until "Coach's tempo";
  // every take the coach asks for goes through the one resolver (coachOwnTake) as it starts (hands-free: no click needed)
  const [ownSteps, setOwnSteps0] = useOwnSteps('drills');
  const ownRef = useRef(ownSteps);
  const setOwnSteps = (n: number) => {
    ownRef.current = n;
    setOwnSteps0(n);
  };
  const withOwn = (t: CoachTake): CoachTake => (coachRef.current ? coachOwnTake(coachRef.current, t, ownRef.current, { ...items, ...local.current }).take : t);
  /** The coach's ask for the take now on the screen, before the learner's tempo (the control's base while it runs). */
  const cRaw = useRef<CoachTake | null>(null);
  // SPEC-CLIMB-SYNC §9.2a: `showMe` — a reset take: the bar OFFERS Show me (never played by itself; the next count-in skips it)
  const [cLine, setCLine] = useState<{ line: { en: string; he: string }; end: boolean; /** The session's last take: its result is read, then the end. */ last?: boolean; clean: boolean | null; showMe?: boolean; /** §9.2a the spot fix's bar (0-based): the loop on it follows the line by itself. */ spot?: number; /** The line's reading time, from its painting. */ read?: LineOnScreen } | null>(null);
  usePainted(cLine?.read ?? null);
  // SPEC-KEY-SESSION-2 §6: the stage strip as it was when the take began (it never runs ahead of the score on the result)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const svAtTake = useMemo(() => (coach && coachRef.current && cTake ? stageView(coach, coachRef.current, { ...items, ...local.current }, cTake) : null), [cTake]);
  const [cStarted, setCStarted] = useState(false);
  /** The session's brief is being said after Start: the first take's count-in holds until it ends. */
  const [cBriefing, setCBriefing] = useState(false);
  // The key order picked on the intro: the session is laid out again (before it starts only).
  // SPEC-COACH-2 §3.2: the placement probe on a first session — the intro can skip it.
  // A run whose level is already decided (the daily workout's block and today's plan, a key ladder, a level-tested start) never
  // offers the check (walk 2026-12-20: "a short level check first" inside the daily workout); `coachBg.noProbe` says so.
  const probeFixed = !!coachBg?.noProbe;
  const [noProbe, setNoProbe] = useState(() => !!coachBg?.fromZero || probeFixed);
  useEffect(() => {
    // a resumed run keeps its laid-out session (the intro hides the order and the check)
    if (!coach || cStarted || saved0) return;
    coachRef.current = coachStart(coach, items, ds.keyOrder, Date.now(), { ...coachBg, noProbe });
    setCTake(coachTake(coach, coachRef.current, items, ds.keyOrder, freeOk));
  }, [ds.keyOrder, noProbe]); // eslint-disable-line react-hooks/exhaustive-deps
  const [cPaused, setCPaused] = useState(false);
  // Pause is no practice time: the block's active time stops with it (activity.ts, the 15 s input grace included) and the coach's
  // own clock (CoachClock, the session's end) is moved on by the pause when it ends — the walk of 2026-12-20 counted a 20 s pause
  const [, setClockRev] = useState(0);
  useEffect(() => {
    if (!cPaused) return;
    const t0 = Date.now();
    pauseActivity(t0);
    return () => {
      resumeActivity();
      if (coachRef.current) (coachRef.current = shiftedBy(coachRef.current, Date.now() - t0)), setClockRev((n) => n + 1);
    };
  }, [cPaused]);
  // owner 2026-12-11: the take's start/stop control lives in the coach strip's row (TakeButton, drawn there by the take)
  const [ctlSlot, setCtlSlot] = useState<HTMLElement | null>(null);
  const [cDemo, setCDemo] = useState(false);
  const cXp = useRef(saved0?.xp ?? 0);
  // B3 (review 2026-11-25): no pop-ups inside a coach run — its new best tempi are collected and shown once at the end
  const cBests = useRef<{ title: string; bpm: number; unit: string }[]>(saved0?.bests ?? []);
  // SPEC-PRACTICE-INTELLIGENCE P1: this session's take traces (its end line pools them; each is also kept in shadow mode)
  const cTraces = useRef<TakeTrace[]>(saved0?.traces ?? []);
  // S-151: the session's takes for the shared end-of-session summary, and each item's state when the session first met it
  const cSum = useRef<DrillSumTake[]>(saved0?.sum ?? []);
  const cStartSt = useRef<Record<string, ItemState>>({});
  /** SPEC-SESSION-FRAME: the item the session's plan started on (ENTRY's outline and goal row; EXIT answers the same). */
  const cFocus = useRef<string[] | null>(null);
  /** The run ended by itself (time up / all done): nothing left to continue. Stopped by the player: kept for the day. */
  const cEnded = useRef(false);
  /** When the run's last take was played (storage/coachRun.ts: a Practice run ends 2 h after it, whenever it was saved). */
  const cLastTake = useRef<number | undefined>(saved0 ? lastTakeOf(saved0) : undefined);
  const cStopped = useRef(false);
  /** Keep the coach run for the day — after every take only: its state changes there, and the time of the save is the time
   *  played (idle time after a Stop, a pause or leaving is never charged to the session). */
  const persistCoach = () => {
    if (!coach || !resumeKey || !coachRef.current || cEnded.current || count.current.takes === 0) return;
    // resumed but not started again: the saved place stays exactly as it was
    if (saved0 && !cStarted) return;
    saveCoachRun({ key: resumeKey, day: localDayOf(), ...(cLastTake.current !== undefined ? { lastTakeAt: cLastTake.current } : {}), fam: coach, state: coachRef.current, xp: cXp.current, takes: count.current.takes, clean: count.current.clean, bests: cBests.current, traces: cTraces.current.slice(-120), sum: cSum.current.slice(-200) });
  };
  // Inside the daily session: a run that reached its end shows its summary a moment, then goes back by itself (the
  // between-blocks card follows) — no tap between blocks. Stopped by the player, the end page waits.
  useEffect(() => {
    if (!autoEnd || !cLine?.end || cStopped.current) return;
    // §9.3: a calibration account's end-of-session review gets a little longer (it still goes on by itself)
    const ms = reviewShown(calibOn, reviewRows(revRef.current, diagAsked.current)) ? DIAG_REVIEW_MS : COACH_END_MS;
    const id = window.setTimeout(() => onEnd(count.current.takes, count.current.clean), ms);
    return () => window.clearTimeout(id);
  }, [cLine?.end]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!coach) return;
    setCoachQuiet(true);
    return () => setCoachQuiet(false);
  }, [coach]);
  const cTimer = useRef<number | null>(null);
  const cSpeech = useRef<AbortController | null>(null);
  /** The strip's countdown to the coach's next take, and what it starts ("now": a key, the pedal, a tap). */
  const cClock = useRef<StartClock | null>(null);
  const cNow = useRef<() => void>(() => {});
  /** The take's line was read: the screen turns to the next take, a breath before its count-in (as the piece coach does). */
  const [cTurned, setCTurned] = useState(false);
  useEffect(() => () => (cTimer.current && window.clearTimeout(cTimer.current), cSpeech.current?.abort()), []);
  // the dynamics lens (owner 2026-11-21) on the coach's takes too: the same exercise with a shape or touch, picked on the intro
  const [take, setTake] = useState(0);
  // SPEC-SCALE-SWITCHING §4.2: an item with a draw table plays the line drawn at the take's start (drawVary over its
  // vyN), frozen with its `vary` until the next take starts: the result screen, "Why?", replay and the diagnosis show the
  // line just played, never one re-derived from the advanced vyN; "Again" draws the next one before Ready. P2: only the
  // open partner sides are drawn (§6.1: the neighbour's scale at its key-session stage; none open = every side)
  const vyFreeze = useRef<{ k: string; vary: number | undefined } | null>(null);
  const vyDrill = useRef<{ base: Drill; vary: number; d: Drill } | null>(null);
  const withDraw = (base: Drill): Drill => {
    if (!base || base.spec.vary !== undefined || !hasDrawTable(base.spec)) return base;
    const k = `${base.itemId}|${take}`;
    if (vyFreeze.current?.k !== k) vyFreeze.current = { k, vary: drawVary(base.spec, (local.current[base.itemId] ?? items[base.itemId])?.vyN ?? 0, linkOpenSides(base.spec, { ...items, ...local.current }, placedHidden(items))) };
    const v = vyFreeze.current.vary;
    if (!v) return base;
    if (vyDrill.current?.base === base && vyDrill.current.vary === v) return vyDrill.current.d;
    const d = withVary(base, v);
    vyDrill.current = { base, vary: v, d };
    return d;
  };
  // AUDIT-BY-EAR G1 (no memorisable items): a by-ear item's call is generated afresh for every take — salted when the
  // take is put on the screen (frozen with it, like the draw above: the result, replay and "Why?" show the call just
  // heard). The salt is kept on the device until the take ends, so a reload inside the take replays the same call.
  // B5 W5: an improvisation stage's lick cards count the learner's own pool (frozen per drill: the result and replay agree)
  const poolFreeze = useRef<{ base: Drill; d: Drill; pick: RulePick | null; lh: string } | null>(null);
  // SPEC-IMPROV-FOLD §2 (owner 2026-12-20): the learner's own extra rules for the take (null: the engine's choice); the
  // rule that counts stays the stage's. "A lick every N bars" counts the one lick picked.
  const [rulePick, setRulePick] = useState<RulePick | null>(null);
  // SPEC-CONTENT-PREREQ A.2 / A.3: the one "learned" rule for the picker — rules open up to max(stage level, the known
  // lines level); texture rules once the plain stage is acquired (sessions) or its level is known; the lick list: the
  // learner's known licks, then library licks up to the known vocabulary level with "Learn this lick"
  const knownL = useMemo(() => knownLearner(items, knownLevelsNow(items), lickBook), [items, lickBook]);
  const libUpTo = knownVocabLevel(knownL);
  const pickLicks = useMemo(() => {
    const pool = (lickIds ?? []).flatMap((id) => { const l = lickById(id); return l ? [l] : []; });
    return lickChoices(pool, LICKS, knownL, libUpTo).map((c) => ({ id: c.lick.id, name: c.lick.name, state: c.state }));
  }, [lickIds, knownL, libUpTo]);
  // SPEC-CONTENT-PREREQ A.2: the picker reads the one "learned" rule — rules open up to max(stage level, the known lines
  // level); texture rules once the plain stage is acquired (sessions) or its level is known (placement / practice)
  // A.3 the quick learn: the lick in C (as the library holds it), one untimed take through the run's one take path (a
  // free-time stage take: withStageTake + onTake, as stageDone records one); a clean one makes the lick known
  const lickLearn = {
    cal,
    drillOf: (id: string) => {
      const l = lickById(id, lickBook?.own ?? []);
      return l ? lickDrill(l, 0, 'piano') : null;
    },
    onTake: (d: Drill, m: TakeMetrics) => {
      const before = stateOf(d);
      const next = withStageTake(before, 'free', m);
      local.current[d.itemId] = next;
      count.current.takes++;
      setBandTip(onTake(next, [], halfTakeXp(m), takeInfo(d, { ...m, bpm: 0 }, { stage: 'rubato', status: itemStatus(before.takes ? before : undefined, d.startBpm, itemTargetBpm(d)), tier: itemTier(d) })) || null);
    },
  };
  const ruleOpts = (d: Drill) => {
    const p = plainStageDrill(d);
    return { licks: true, acquired: stageAcquired(items, p.itemId, p.goal.stage, knownL, Date.now()), known: knownLinesLevel(knownL) };
  };
  // SPEC-LH-COMP-AXIS v0.2 §3.1: the take's comping rung — the learner's (lhRungFor at the one seam, stageGen lhCompTake),
  // frozen with the take until the next one starts (the result, "Why?" and the replay show the left hand just played). A
  // round serves the at-level rung, the microphone the rung by level (no frontier); the session step-down reads this
  // run's own takes of the item (lhParts: the comping part clean or not, nothing stored)
  const lhParts = useRef<Record<string, (boolean | null)[]>>({});
  const lhFreeze = useRef<{ k: string; learner: LhLearner; ctx: LhTakeCtx } | null>(null);
  const soloRun = !!resumeKey?.endsWith(`:${LH_COMP_ROW}`);
  const lhCtxOf = (d: Drill): LhTakeCtx => ({ kind: round ? 'round' : 'take', ...(soloRun ? { solo: true } : {}), mic: inputSource(d).src !== 'midi', stepDown: lhStepDown(lhParts.current[d.itemId] ?? []) });
  const withLh = (d: Drill): Drill => {
    if (!d || d.spec.family !== 'k-istage' || d.spec.kind !== 'is-stage') return d;
    const k = `${d.itemId}|${take}`;
    if (lhFreeze.current?.k !== k) lhFreeze.current = { k, learner: lhLearnerOf(knownL), ctx: lhCtxOf(d) };
    return lhCompTake(d, lhFreeze.current.learner, lhFreeze.current.ctx);
  };
  const withPool = (base: Drill): Drill => {
    if (!base || base.spec.family !== 'k-istage') return base;
    if (poolFreeze.current?.base === base && poolFreeze.current.pick === rulePick && poolFreeze.current.lh === `${base.itemId}|${take}`) return poolFreeze.current.d;
    const picked = rulePick && base.goal.stage ? pickedRulesDrill(base, rulePick.ids, ruleOpts(base)) : base;
    const pool = rulePick?.lick && picked.goal.stage?.constraints?.some((c) => c.id === 'duty-lick') ? [rulePick.lick] : (lickIds ?? []);
    // lick-new-key: each pool lick's closed keys (the learner's items, as Play-along's vocab.closed was)
    let d = withLickPool(picked, pool, Object.fromEntries(pool.map((id) => [id, closedKeys(items, id)])));
    d = withTodayLick(d, { own: lickIds ?? [], book: lickBook, items, hold: todayHold });
    // B11 dev preview (never in a build): `?con=steps,density` opens the stage as a round under those constraints, for
    // the design review's screenshots of the entry and the debrief
    if (import.meta.env.DEV) {
      const con = new URLSearchParams(location.search).get('con');
      if (con) for (const id of con.split(',')) d = axisDrill(d, { kind: 'con', id: id as ConId }) ?? d;
    }
    d = withLh(d);
    poolFreeze.current = { base, d, pick: rulePick, lh: `${base.itemId}|${take}` };
    return d;
  };
  // SPEC-SIGHT-READING-LADDER §4 / §8: a reading item is served as the learner's current stage in its key (a, b, then c;
  // reading/stages.ts) — never in a round (its takes are salted stage-c takes) or at the target (a checkpoint)
  // (dev preview, never in a build: `window.__readStageC` serves the timed stage at once, for the reading screenshots and e2e)
  const devStageC = import.meta.env.DEV && typeof window !== 'undefined' && !!(window as unknown as { __readStageC?: boolean }).__readStageC;
  const staged = (d: Drill): Drill => (!d || atTarget ? d : devStageC ? (d.spec.stage ? generate({ ...d.spec, stage: undefined }) : d) : servedReadingDrill(d, { ...items, ...local.current }));
  const freshRun = useRef(Date.now().toString(36));
  const freshFreeze = useRef<{ k: string; base: Drill; d: Drill } | null>(null);
  // SPEC-SIGHT-READING-LADDER §1.3: a salted reading take shows a library excerpt in its key when one is left (never an
  // own piece or a source seen before), else its own generated passage (engine/reading/itemPassage.ts)
  const readSrc = useReadingSources(readsLibraryOn(ds.instrument), lang === 'he' ? 'he' : 'en');
  const withFresh = (base: Drill): Drill => {
    if (!base || !isFreshCall(base.spec)) return base;
    // owner 2026-12-22: a reading passage once shown is never shown again (ui/freshReading.ts) — a promotion round's take,
    // salted by the day, is re-salted per showing too; a by-ear or improvisation take already salted stays as it is
    const reading = isReadingCall(base.spec);
    if (base.spec.salt && !reading) return base;
    const k = `${base.itemId}|${take}`;
    const same = freshFreeze.current?.k === k ? freshFreeze.current : null;
    if (same && same.base === base) return same.d;
    // the same take (the base rebuilt: a click or tempo change) keeps its call even after the take consumed the salt; a
    // by-ear call left unplayed replays after Back or a reload, a reading passage never (a new showing, a new salt)
    const salt =
      same?.d.spec.salt ?? (base.spec.salt ? `${base.spec.salt}.${freshRun.current}.${take}` : freshSaltFor(base.itemId, () => newSalt(freshRun.current, take), Date.now(), reading ? saltOfShowing(freshRun.current) : undefined));
    let d = reading ? servedReading(base, salt, { sources: readSrc, items }) : withFreshCall(base, salt, generate);
    // owner 2026-12-20 (earChunks.ts, AUDIT-BY-EAR §7.4): a long by-ear call grows in chunks — the first notes, then one or two
    // more per clean take, the whole call last; a checkpoint at the target tempo is always the whole call
    if (!atTarget) d = chunkedFor(d, { ...items, ...local.current }[d.itemId]);
    freshFreeze.current = { k, base, d };
    return d;
  };
  const drill = withPool(coach ? withFresh(withDraw(cTake!.drill)) : (edited[i] ?? withFresh(staged(withDraw(queue[i])))));
  // L-142 (AUDIT-THEORY-HELP): the concept's "About" on the coach's result screen too (the take screen has its own) — on a
  // wide screen the result stays up while Toni speaks, and the help was missing there. Opening it pauses the run.
  const resHelp = useLessonLink(useMemo(() => (coach && drill ? theoryForDrill(drill) : null), [coach, drill?.itemId]), lang, () => {
    setCPaused(true);
    if (cTimer.current) window.clearTimeout(cTimer.current);
    cTimer.current = null;
    cSpeech.current?.abort();
  });
  // Owner 2026-12-21 (docs/mockups/improv-transcript.html): the transcript's actions. A touch on it (turning a page,
  // selecting, listening back) pauses a flowing coach run like the theory link; Send to Encore stores the take as an Encore
  // take and saves the selected bars as the learner's own phrase (Encore's own draft), Fix notes hands it to Encore's
  // note fixing, Practise now opens its run.
  const txActs = (coachRun: boolean): TranscriptActions => ({
    ...(coachRun
      ? {
          onTouch: () => {
            setCPaused(true);
            if (cTimer.current) window.clearTimeout(cTimer.current);
            cTimer.current = null;
            cSpeech.current?.abort();
          },
        }
      : {}),
    ...(phrases && drill?.goal.stage ? { onSend: encoreSender(encoreSrcOf(drill), phrases) } : {}),
  });
  // Hands-free (owner 2026-11-21, app-wide): a list of items (a path step, the workout, a level) moves on by itself too —
  // after a take, one line (spoken / shown), then again / slower / the next stage / the next item, no button. Pause
  // holds it; any button of the review takes over. Singing and writing items keep their buttons.
  const hfOn = !coach && !!drill && !drill.sung && !drill.write && !drill.drumWrite && !HF_OFF;
  const count = useRef({ takes: saved0?.takes ?? 0, clean: saved0?.clean ?? 0, voids: 0 });
  /** Owner 2026-12-22: a list of ONE exercise goes on by itself (stepSession.ts stayAfterClean) — never over after a single
   *  take. Not where the plan says one take: a check at its tempo, a round's step, a page read at sight, a new passage
   *  every time. */
  const solo = !coach && !round && !atTarget && !planCounts && queue.length === 1 && !!drill && !isFreshCall(drill.spec) && drill.spec.kind !== LIB_KIND;
  /** What a clean take at `b` is followed by on this exercise (null: the next one, or another passage at the same tempo). */
  const stayOf = (b: number) =>
    !drill || coach || round || atTarget
      ? null
      : stayAfterClean({ itemId: drill.itemId, bpm: b, target: itemTargetBpm(drill), takes: count.current.takes, last: i >= queue.length - 1, single: solo, fresh: isFreshCall(drill.spec), reading: isReadingCall(drill.spec), timed: !drill.untimed, ...(drill.listen ? { earCleans: earRun.current.id === drill.itemId ? earRun.current.n : 0 } : {}) });
  /** By ear: whole calls clean at the target, in a row (stepSession.ts EAR_CLEANS). */
  const earRun = useRef<{ id: string; n: number }>({ id: '', n: 0 });
  const hfMiss = useRef(0);
  // SPEC-CLIMB-SYNC §9.2a: a list run's miss memory (misses in a row, the bars) and today's last clean speed per item
  const runMiss = useRef<MissRun | null>(null);
  const runClean = useRef<Record<string, number>>({});
  /** §9.2a: the run's first timed tempo per item (nps) — a "reset" with no clean take today goes back to it. */
  const runStart = useRef<Record<string, number>>({});
  /** The one retry rule's memory for the hands-free list run (tempoRule retryStep, as in Licks and Encore). */
  const hfRun = useRef<RetryRun | null>(null);
  // §9.2a: the take (its `take` number) after which a reset OFFERS Show me — the next take (take + 1) skips it
  const [runShowAt, setRunShowAt] = useState(-1);
  // ONE-ENGINE item 2: the hands-free line, pause, rest and take-over are the shared loop (handsFree.tsx), as in Licks and
  // Encore; only the hold of an open fingering report window (SPEC-FINGERING §8.2) is this screen's
  const { hf, paused: hfPaused, schedule: hfSchedule, stop: hfStop, takeOver: hfTakeOver, clock: hfClock, go: hfGo, toggle: hfToggle } = useHandsFree(lang, {
    defer: (go) => (fgHold.current.open ? ((fgHold.current.pending = go), true) : false),
  });
  // SPEC-FINGERING (0.182): where a fingering broke this run (item → stop; the ladder never rises above it), the open
  // train run (the broken spot alone, fingering shown: free time, then up the tempo ladder to the stop), and the manual
  // offer (a run with the hands-free flow off)
  const fgStops = useRef<Record<string, FingerStop>>({});
  const fgShadowed = useRef(new Set<string>());
  const [fgTrain, setFgTrain] = useState<{ st: TrainState; d: Drill; m: TakeMetrics | null } | null>(null);
  const [fgOfferStop, setFgOfferStop] = useState<FingerStop | null>(null);
  // SPEC-FINGERING F2 / F3 shadow mode (§16.2): on a calibration account only (the server's flag), a neutral label
  // question at the top straight take when its tempo is in a shadow unit's band, and the any-time slip mark. The take's
  // trace is recorded once the window closes (with the answer). Every other account: nothing changes.
  const [calibOn, setCalibOn] = useState(false);
  useEffect(() => {
    let live = true;
    void calibEnabled().then((on) => {
      if (!live || !on) return;
      setCalibOn(true);
      void loadEvidence();
    });
    return () => void (live = false);
  }, []);
  type FgAsk = { mode: 'shadow' | 'mark'; trace: TakeTrace; units: string[]; ht: boolean; hand?: 'R' | 'L'; zones: Zones; cell: string; key: number; minor: boolean; id: number };
  const [fgAsk, setFgAsk] = useState<FgAsk | null>(null);
  const [fgNote, setFgNote] = useState<{ line: FgT2; trace: TakeTrace } | null>(null);
  /** The next count-in waits while a report window is open (§8.2) or a slip double press is under way. */
  const fgHold = useRef<{ open: boolean; pending: (() => void) | null }>({ open: false, pending: null });
  const fgRelease = () => {
    fgHold.current.open = false;
    const p = fgHold.current.pending;
    fgHold.current.pending = null;
    p?.();
  };
  /** §9.3: end-of-session review answers by trace key — a trace recorded after its row was answered still carries it. */
  const revLabels = useRef(new Map<string, 'right' | 'wrong'>());
  const fgRecord = (t: TakeTrace) => {
    const l = revLabels.current.get(traceKey(t));
    void recordTrace(l ? withLabel(t, l) : t).then(() => syncCalibTraces());
  };
  /** The answer (or none): label the shadow units and the trace, then record it. */
  const fgClose = (a: FgAsk, rep: Rep | null, mark = false) => {
    setFgAsk(null);
    const t: TakeTrace = rep ? { ...a.trace, fg: { ...(a.trace.fg ?? { s: 'straight' }), rep, tp: mark ? 'mark' : 'shadow' } } : a.trace;
    if (rep && !mark && a.units.length) saveShadow(addLabel(loadShadow(), a.units, { at: a.trace.at, rep, nps: a.trace.ioi > 0 ? 1000 / a.trace.ioi : 0 }));
    if (!rep && !mark) patchFgDay((d) => ({ ...d, unanswered: d.unanswered + 1 }));
    if (mark && rep) {
      patchFgDay((d) => ({ ...d, marks: { ...d.marks, [a.cell]: true } }));
      setFgNote({ line: slipNoted(rep === 'sR' ? 'R' : rep === 'sL' ? 'L' : null, keyLabel(a.key, a.minor)), trace: t });
    }
    fgRecord(t);
    fgRelease();
  };
  // a pending trace is never lost when the run closes mid-window
  const fgAskRef = useRef<FgAsk | null>(null);
  fgAskRef.current = fgAsk;
  useEffect(() => () => void (fgAskRef.current && fgRecord(fgAskRef.current.trace)), []); // eslint-disable-line react-hooks/exhaustive-deps
  /** After a take on a calibration account: the shadow step, then a question, a slip watch, or nothing. */
  const fgPlan = (t: TakeTrace, d: Drill): FgAsk | null => {
    if (!t.fs || !t.cell || t.src !== 'midi' || t.vr || t.kind === 'fingering') return null;
    const ev = evidenceNow();
    if (!ev) return null;
    const now = Date.now();
    const fd = loadFgDay(now);
    const st = shadowStep({ trace: t, store: addTrace(ev, t), state: loadShadow(), per: npbOf(d), day: fd.day, topToday: fd.top[t.cell] ?? 0, askedToday: !!fd.shadow[t.cell], rnd: Math.random });
    saveShadow(st.state);
    if (st.fired) t.fgShadow = st.fired;
    const nps = t.ioi > 0 ? 1000 / t.ioi : 0;
    if (t.verdict === 'clean' && evidenceEligible(t) && nps > (fd.top[t.cell] ?? 0)) patchFgDay((x) => ({ ...x, top: { ...x.top, [t.cell!]: nps } }), now);
    const pitches = d.notes.map((n) => n.pitch);
    const zones = answerZones(rangeFor(loadZones(), midi.opts.only ?? midi.devices[0] ?? 'MIDI', midi.opts.octave), { lo: Math.min(...pitches), hi: Math.max(...pitches) });
    const base = { trace: t, ht: d.spec.hands === 'RL', hand: d.spec.hands === 'RL' ? undefined : d.spec.hands, zones, cell: t.cell, key: d.tonic?.key ?? d.spec.key, minor: !!(d.tonic?.minor ?? d.spec.minor), id: now };
    if (st.ask.length) {
      patchFgDay((x) => ({ ...x, asked: x.asked + 1, shadow: { ...x.shadow, [t.cell!]: true } }), now);
      return { ...base, mode: 'shadow', units: st.ask };
    }
    if (!fd.marks[t.cell]) return { ...base, mode: 'mark', units: [] };
    return null;
  };
  // SPEC-DIAGNOSTIC-FEEDBACK §9.3 (calibration accounts only): "You played X?" Yes / No, written as `wv.label` /
  // `wvN.label`. Coordinator M5: never in hands-free practice (a coach run, a flowing list — those traces are recorded
  // unlabelled, nothing is held), only for gate passes and near misses close to their gate, at most 3 a session. The
  // label only shows in a review that waits for a tap, so it holds nothing; a fingering question waits behind it (M6).
  type DiagAsk = { id: number; ask: { en: string; he: string }; trace?: TakeTrace; rec?: DiagTrace; fa?: FgAsk; done?: boolean };
  const [diagAsk, setDiagAsk] = useState<DiagAsk | null>(null);
  const diagAskRef = useRef<DiagAsk | null>(null);
  diagAskRef.current = diagAsk;
  const diagAsked = useRef(0);
  const diagAskOf = (r: DiagResult | null, o: { trace?: TakeTrace; rec?: DiagTrace }, played?: readonly PlayedNote[]): DiagAsk | null => {
    if (!r) return null;
    if (!labelAllowed({ calibOn, handsFree: !!coach || hfOn, asked: diagAsked.current, r })) {
      // §9.3: never mid-run in hands-free practice — the take waits for the end-of-session review instead
      if (calibOn && (!!coach || hfOn)) revCollect(r, o, played);
      return null;
    }
    const line = r.diag?.line ?? r.nearLine;
    if (!line) return null;
    return { id: Date.now(), ask: askOf(line), ...o };
  };
  /** Record an ask's take (labelled or not), re-stamped past the upload watermark when it came late (M1). */
  const diagKeep = (a: DiagAsk, label: 'right' | 'wrong' | null) => {
    const sent = calibSentAt();
    if (a.trace) fgRecord(stampLate(label ? withLabel(a.trace, label) : a.trace, sent));
    if (a.rec) void recordDiagTrace(label ? withLabel(a.rec, label) : a.rec);
  };
  const diagOpen = (a: DiagAsk) => {
    // a question still open is closed (its take recorded) before the next one replaces it
    const cur = diagAskRef.current;
    if (cur && !cur.done) {
      cur.done = true;
      diagKeep(cur, null);
    }
    diagAsked.current++;
    diagAskRef.current = a;
    setDiagAsk(a);
  };
  /** The label closed: answered, timed out (the queued fingering question follows), or unmounted (Again / Next). */
  const diagClose = (a: DiagAsk, label: 'right' | 'wrong' | null, how: 'answer' | 'timeout' | 'unmount') => {
    if (a.done) return;
    a.done = true;
    setDiagAsk((cur) => (cur === a ? null : cur));
    if (a.fa && how !== 'unmount' && a.trace) {
      const t = stampLate(label ? withLabel(a.trace, label) : a.trace, calibSentAt());
      if (a.fa.mode === 'shadow') fgHold.current.open = true;
      setFgAsk({ ...a.fa, trace: t });
      return;
    }
    diagKeep(a, label);
  };
  // a pending label never loses its record when the run closes
  useEffect(
    () => () => {
      const a = diagAskRef.current;
      if (a && !a.done) {
        a.done = true;
        diagKeep(a, null);
      }
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // §9.3 (owner 2026-11-29): the end-of-session review. A hands-free take worth a label is recorded at once as always,
  // but its trace is held back from the upload until its row is answered or dropped (calibUpload.ts holdCalib), so the
  // labelled trace goes up once under its own time. The best ASKS_PER_SESSION (less the mid-run asks) are kept.
  const [revCands, setRevCands] = useState<ReviewRow[]>([]);
  const revRef = useRef<ReviewRow[]>([]);
  const revDone = useRef(new Set<string>());
  const revRelease = (row: ReviewRow) => void releaseRow(row);
  const revCollect = (r: DiagResult, o: { trace?: TakeTrace; rec?: DiagTrace }, played?: readonly PlayedNote[]) => {
    const t = o.trace ?? o.rec;
    if (!t) return;
    const c = reviewCandOf(r, { take: count.current.takes + 1, store: o.trace ? 'trace' : 'diag', id: t.id, at: t.at, ...(played ? { played } : {}) });
    if (!c) return;
    const { list, dropped } = addCand(revRef.current, c, ASKS_PER_SESSION - diagAsked.current);
    if (c.store === 'trace' && list.includes(c)) holdCalib(c);
    for (const d of dropped) if (d !== c) revRelease(d);
    revRef.current = list;
    setRevCands(list);
  };
  /** An answer: Yes / No patch the recorded trace by its key (then it uploads); Not sure leaves it unlabelled. */
  const revAnswer = (row: ReviewRow, a: ReviewAnswer) => {
    if (revDone.current.has(row.key)) return;
    revDone.current.add(row.key);
    void answerRow(row, a, revLabels.current);
  };
  // the run closes (or the review is left): every row not answered goes up unlabelled — nothing waits on the review
  useEffect(
    () => () => {
      for (const row of revRef.current) if (!revDone.current.has(row.key)) revRelease(row);
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const revHear = useRef<AbortController | null>(null);
  useEffect(() => () => revHear.current?.abort(), []);
  const revPlay = (row: ReviewRow) => {
    if (!row.played?.length) return;
    revHear.current?.abort();
    const a = new AbortController();
    revHear.current = a;
    const { events, length } = takeEvents(row.played);
    void piano
      .unlock()
      .then(() => piano.play(events, length, a.signal))
      .catch(() => {});
  };
  const revRows = reviewRows(revCands, diagAsked.current);
  const revEl = reviewShown(calibOn, revRows) ? <DiagReview lang={lang} rows={revRows} onAnswer={revAnswer} onHear={revPlay} /> : null;
  /** A list run's end (owner 2026-12-22: every session ends on its result, left by a button, never by a jump). Only a run
   *  whose next screen is its result (`ownEnd`) goes on by itself — at once, or after a calibration account's review. */
  const [listEnd, setListEnd] = useState(false);
  useEffect(() => {
    if (!listEnd || !ownEnd) return;
    const id = window.setTimeout(() => onEnd(count.current.takes, count.current.clean), DIAG_REVIEW_MS);
    return () => window.clearTimeout(id);
  }, [listEnd]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Phase 1a (shadow): one take's diagnosis — never throws; nothing it returns changes the take. */
  const diagTake = (d: Drill, td: Drill, m: TakeMetrics, played: PlayedNote[], o: { site: DiagSite; clickBpm: number; timed: boolean; frames?: TakeFrames }): DiagResult | null => {
    try {
      const cs = coachRef.current;
      const rot = cs && !cs.ks && cs.keyIdx > 0 ? cs.keys[cs.keyIdx - 1] : null;
      const st0 = stateOf(d);
      return diagnose({ site: o.site, drill: d, takeDrill: td, played, verdict: m.verdict, src: m.src ?? inputSource(d).src, clickBpm: o.clickBpm, timed: o.timed, prevSpec: diagPrev.current.id === d.itemId ? diagPrev.current.prev : null, rotationKey: rot, d4: { channel: channelOf(d, st0), hiddenHeard: hiddenHeard(d), briefNamesHands: noteMatcherScope(d.spec) }, ...(o.frames ? { frames: o.frames } : {}) });
    } catch {
      return null;
    }
  };
  /** SPEC-DIAGNOSTIC-FEEDBACK §5.5 (Phase 1b′): the exact-match fast path of a `done()` take — never throws. */
  const fastTake = (m: TakeMetrics, played: PlayedNote[], o: { clickBpm: number; timed: boolean; frames?: TakeFrames; dOf?: Map<string, number> }): { r: DiagResult; fire: FastFire | null; soundTo: boolean } | null => {
    try {
      const d = drill;
      const src = m.src ?? inputSource(d).src;
      const st0 = stateOf(d);
      const cs = coachRef.current;
      const rot = cs && !cs.ks && cs.keyIdx > 0 ? cs.keys[cs.keyIdx - 1] : null;
      // R6(a): the run-time note value — the key session's, else the take drill's own
      const per = ksPlay ? ksPlay.per : npbOf(takeDrill);
      const t0 = performance.now();
      const pol = fastPolicy({ atTarget, probe: cTake?.probe, challenge: cTake?.challenge || cTake?.own?.kind === 'fast', closing: cs?.ks?.closing, bpm, goalBpm: st0.goalBpm, voidsLeft: voidsLeft(d.itemId) });
      const out = fastPath({
        drill: d,
        m,
        played,
        per,
        clickBpm: o.clickBpm,
        cal,
        src,
        timed: o.timed,
        site: 'drill',
        prevSpec: diagPrev.current.id === d.itemId ? diagPrev.current.prev : null,
        rotationKey: rot,
        d4: { channel: channelOf(d, st0), hiddenHeard: hiddenHeard(d), briefNamesHands: noteMatcherScope(d.spec) },
        heard: src === 'mic' ? heardShare(takeDrill, o.clickBpm, o.frames) : null,
        hasState: (id) => !!(local.current[id] ?? items[id]),
        ...pol,
        creditCapLeft: (id) => sideCreditsLeft(id),
        // the mic runs in shadow while MIC_FAST_LIVE is off (fastOutcome): computed, traced, never shown
        micLive: true,
        now: () => performance.now(),
        deadline: t0 + 50,
        ...(o.dOf ? { dOf: o.dOf } : {}),
      });
      return fastOutcome(out, d.itemId, src, Math.round((performance.now() - t0) * 10) / 10);
    } catch {
      return null;
    }
  };
  /** §6.1 the looked mark: per run, the device's day, and the persisted state (when one exists). */
  const lookNow = (d: Drill) => {
    const at = new Date().toISOString();
    lookedIds.current.add(d.itemId);
    markLookedDay(d.itemId);
    const cur = local.current[d.itemId] ?? items[d.itemId];
    if (cur) {
      local.current[d.itemId] = { ...cur, lookedAt: at };
      onDiag?.({ k: 'looked', id: d.itemId, at });
    }
  };
  // SPEC-SCALE-SWITCHING §4.2: a DiagTrace of a take that drew a line carries it (`vy`, v6)
  const diagRec = (d: Drill, r: DiagResult, site: DiagTrace['site'], src: 'midi' | 'mic'): DiagTrace => diagTraceOf({ id: d.itemId, fam: d.spec.family, at: new Date().toISOString(), src, site, vy: vyOf(d.spec) }, r);
  const diagEl = diagAsk ? <DiagLabel key={diagAsk.id} lang={lang} ask={diagAsk.ask} onDone={(l, how) => diagClose(diagAsk, l, how)} /> : null;
  const stateOf = (d: Drill) => local.current[d.itemId] ?? items[d.itemId] ?? newItem(d);
  // A checkpoint's technique part plays every item at its level's target tempo (SPEC-PATH-ROLE §4).
  // Owner 2026-12-05 (one shared achievement memory): a list run opens an item a notch under the tempo reached on it in
  // ANY module (achievement.ts startBpm) — never the ladder's own goal, which another module's takes leave behind
  const bpmOf = (d0: Drill) => {
    const d = staged(d0);
    return round ? (round.bpm ?? itemTargetBpm(d)) : atTarget ? itemTargetBpm(d) : startBpm({ ...items, ...local.current }, d, itemTargetBpm(d), undefined, learnerAt(subW ?? coachBg?.subW, d));
  };
  const [bpm, setBpm] = useState(() => devBpm() ?? (coach && cTake ? cTake.bpm : drill ? bpmOf(drill) : 60));
  // Toni's phrases after a take are ready before it ends, the output awake (one way in every module: takeVoice.ts)
  const nextIn = coach ? undefined : queue[i + 1];
  const nextInBpm = useMemo(() => (nextIn ? askedBpm(nextIn, bpmOf(nextIn)) : null), [nextIn?.itemId]); // eslint-disable-line react-hooks/exhaustive-deps
  useToniReady('en', bpm, true, nextInBpm);
  const [res, setRes] = useState<{ m: TakeMetrics; lad: LadderResult; voided?: boolean; played?: PlayedNote[]; /** SPEC-LH-COMP-AXIS B4: the take's left hand. */ lh?: LhTakeResult | null; /** Owner 2026-12-05: the result view's marks (takeSpots: where and what; the grade is `m`). */ shown?: TakeMetrics } | null>(null);
  // owner 2026-12-22: a session that goes on by itself keeps the side menu away between its takes (until Pause or its end);
  // on a wide screen the whole take frame is held with it, so the music keeps its place and size from take to take
  // (coordinator 2026-12-22) — an improvisation stage too, from its take's end to the next one (played run 2026-12-23: the sheet
  // shrank to a card and the keyboard went away); before its first take its rules stand over its lead sheet
  const flowOn = !!coach && cStarted && !cPaused && !cLine?.end;
  useMenuAway(flowOn);
  const wideRun = useWide();
  useTakeFrame(wideRun && flowOn && (!cTake?.drill.goal.stage || !!cLine));
  const session = useRef(Date.now().toString(36));
  // SPEC-PRESENTATION-MODES §3 (PM8: the weekly channel mix and its by-ear / memory draws are gone): the take's mode comes
  // from the one picker (drills/takeMode.ts takeModeOf), fixed per take; inside the staff mode the display gate shows the
  // rhythm only for an item closed here (channelPlan.staffFade, owner 2026-12-14). "Show notes" (kept for the item in this
  // run) makes the take a staff take.
  const [shownIds, setShownIds] = useState<Set<string>>(() => new Set());
  const missedIds = useRef<Record<string, boolean>>({});
  const gateOf = (d: Drill, takeBpm?: number): GateInput => ({ drill: d, items: { ...items, ...local.current }, targetBpm: itemTargetBpm(d), takeBpm, missedLast: missedIds.current[d.itemId], now: Date.now() });
  const modeSess = useRef<Record<string, { takes: number; weak: number; sinceHome: number }>>({});
  /** The mode of the next take of `d`. The draw is keyed by the item's own take count (spec §16 #14), so a demonstration
   *  before the take (which is no take) never changes it. */
  const modeOfTake = (d: Drill, takeBpm: number | undefined): Mode => {
    const dev = devFade();
    if (dev && fadeable(d)) return dev === 'none' ? 'memory' : dev === 'name' ? 'symbol' : 'staff';
    const all = { ...items, ...local.current };
    const sub = subOfDrill(d);
    return takeModeOf(d, {
      items: all,
      subW: subW ?? coachBg?.subW,
      bpm: d.untimed ? null : (takeBpm ?? null),
      session: sub ? modeSess.current[sub] : undefined,
      hash: modeHash(`${d.itemId}|${session.current}|${all[d.itemId]?.takes ?? 0}`),
      force: devMode() ?? chan?.force ?? null,
      memoryOpen: !!chan && !atTarget && memoryOpenOf(gateOf(d, takeBpm)),
      // §3.1 rules 1, 2, 4: a new item, a round, a take at the target or above the closed tempo use the strongest mode
      strongestOnly: !all[d.itemId]?.takes || !!round || !!atTarget || aboveClosedTempo(takeBpm, itemTargetBpm(d)),
    });
  };
  /** What the take's mode shows of the staff: in full, the rhythm of an item closed here (staff), nothing (memory). */
  const fadeOf = (d: Drill, m: Mode, takeBpm: number | undefined): Fade => {
    if (m === 'memory') return 'none';
    if (m !== 'staff') return 'full';
    if (devFade() === 'rhythm' && fadeable(d)) return 'rhythm';
    return chan && !atTarget ? staffFade(gateOf(d, takeBpm)) : 'full';
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mode = useMemo((): Mode | undefined => (drill ? modeOfTake(drill, bpm) : undefined), [drill?.itemId, take, bpm]);
  const fade: Fade = drill && mode ? fadeOf(drill, mode, bpm) : 'full';
  /** The take brief's words for a faded staff or a memory take; by ear (owner 2026-12-14). */
  const briefModeOf = (m: Mode | undefined, f: Fade): { mode?: 'ear' | 'memory'; fade?: 'rhythm' | 'none' } => (m === 'ear' ? { mode: 'ear' } : f !== 'full' ? { mode: 'memory', fade: f } : {});
  useEffect(() => {
    // (a name take whose notes were revealed is a staff take: the header says so)
    onMode?.(!drill || !mode ? null : mode === 'symbol' && !drill.chart?.length ? (shownIds.has(drill.itemId) ? 'staff' : 'name') : mode);
  }, [mode, drill?.itemId, shownIds]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onMode?.(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  /** After a take: the session's tally of the sub-area's modes (pickMode's caps). */
  const noteMode = (d: Drill, m: Mode) => {
    const sub = subOfDrill(d);
    if (!sub) return;
    const cur = modeSess.current[sub] ?? { takes: 0, weak: 0, sinceHome: 0 };
    const home = SUB_AREA[sub].modes.home;
    modeSess.current[sub] = { takes: cur.takes + 1, weak: cur.weak + (m !== home ? 1 : 0), sinceHome: m === home ? 0 : cur.sinceHome + 1 };
  };
  const shownNow = !!drill && shownIds.has(drill.itemId);
  const showNotes = () => drill && setShownIds((s) => new Set(s).add(drill.itemId));
  // Owner 2026-11-14 (by ear, every drill that can be taken by ear): a take in the ear mode of a written item is rated as a
  // dictation take (events.ts); "Show the notes" before it makes it a staff take that counts less. The card shows the staff then.
  const earOn = !!drill && mode === 'ear' && earRated(drill);
  const earNow: EarTake | undefined = earOn ? { revealed: shownNow } : undefined;
  // SPEC-DIAGNOSTIC-FEEDBACK §6.1: the looked mark (per run, today on the device, or persisted)
  const lookedOf = (d: Drill, st0: ItemState) => lookedIds.current.has(d.itemId) || lookedToday(d.itemId) || !!st0.lookedAt;
  // Owner 2026-12-22 (drills/takeAids.ts, the ONE rule): every passage can be heard (Listen) and shown as notes (Show notes)
  // in every mode — the diagram, the name, by ear, from memory. Show notes makes the take a staff take (shownNow); Listen
  // marks it looked (a sight take is then a known-page take); a memory take heard is a staff take. The line by each button
  // says what it costs before the press.
  const st1 = drill ? stateOf(drill) : null;
  const aids = drill && mode && st1 ? takeAids(drill, mode, measuredOf(mode, channelOfMode({ drill, st: st1.takes ? st1 : undefined, mode, looked: lookedOf(drill, st1) }))) : null;
  const viewMode: Mode | undefined = aids?.show && shownNow ? 'staff' : mode;
  const onReveal = aids?.show && !shownNow ? showNotes : undefined;
  /** The take's channel, from its mode (Show notes, or the left-hand notes seen: a staff take). */
  const channelOf = (d: Drill, st0: ItemState, staff = false) => (mode && d.itemId === drill?.itemId ? channelOfMode({ drill: d, st: st0.takes ? st0 : undefined, mode: staff || shownNow ? 'staff' : mode, looked: lookedOf(d, st0) }) : defaultChannel(d, st0, lookedOf(d, st0)));
  /** After a take: a miss brings the full notation back next time (and the diagram's demonstration, §7.2 step 4). */
  const notePresented = (d: Drill, clean: boolean) => {
    missedIds.current[d.itemId] = !clean;
  };
  const diagramShown = useRef<Set<string>>(new Set());
  /** The last take's cause line (§4.1), shown under its verdict. */
  const causeRef = useRef<{ id: string; take: number; cause: ModeCause | null } | null>(null);
  const causeEl = (d: Drill) => (causeRef.current?.id === d.itemId && causeRef.current.take === take && causeRef.current.cause ? <CauseLine cause={causeRef.current.cause} lang={lang} /> : null);
  /** §8 step 1 / §7.2 steps 1 and 4: a take that plays by itself first — an ear take of a written item (its prompt, once,
   *  before the count-in), a diagram take (the item's first in this session, or after a miss: the demonstration). */
  const demoWanted = (d: Drill, m: Mode): boolean => (m === 'ear' ? !d.listen && !d.phrase && !chartOnlyHidden(d) : m === 'diagram' && (!diagramShown.current.has(d.itemId) || !!missedIds.current[d.itemId]));
  const autoDemoOf = (d: Drill, m: Mode): boolean => {
    const w = demoWanted(d, m);
    if (w && m === 'diagram') diagramShown.current.add(d.itemId);
    return w;
  };
  // a list run shows the diagram / plays the ear prompt by itself on open (the coach plays them as its demo)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const listDemo = useMemo(() => !coach && !!drill && !!mode && demoWanted(drill, mode), [drill?.itemId, take, mode]);
  useEffect(() => {
    if (listDemo && drill && mode === 'diagram') diagramShown.current.add(drill.itemId);
  }, [listDemo, drill?.itemId, take]); // eslint-disable-line react-hooks/exhaustive-deps
  /** The next take is a repeat (Again / Slower / the next tempo): it starts at once. */
  const [again, setAgain] = useState(false);
  const [writing, setWriting] = useState<{ m: TakeMetrics; p: PlayedNote[] } | null>(null);
  // Rubato first (owner 2026-11-14): a new item is played in free time, then in quarters at ♩60, then at its tempo.
  // A free-time / quarter take is measured but never moves the ladder or the level. `oneFree`: a single free take
  // asked for after a badly missed timed take.
  const [oneFree, setOneFree] = useState(false);
  const [stageRes, setStageRes] = useState<{ m: TakeMetrics; stage: RubatoStage; shown?: TakeMetrics } | null>(null);
  /** §11.3: the last take's stretch band — one small line under the verdict (never hidden; comfort says how to stretch). */
  const [bandTip, setBandTip] = useState<TakeTip | null>(null);
  // SPEC-FINGERING §8.2 / §3.4 (calibration accounts only): the report line under the verdict, or the slip watch, or the
  // slip mark's end-line clause with Undo
  const fgEl = fgAsk ? (
    fgAsk.mode === 'shadow' ? (
      <ReportLine key={fgAsk.id} lang={lang} ht={fgAsk.ht} hand={fgAsk.hand} zones={fgAsk.zones} midiOn={midi.enabled} onDone={(r) => fgClose(fgAsk, r)} />
    ) : (
      <SlipWatch
        key={fgAsk.id}
        zones={fgAsk.zones}
        onMark={() => fgClose(fgAsk, fgAsk.ht ? 's?' : fgAsk.hand === 'R' ? 'sR' : 'sL', true)}
        onEnd={() => fgClose(fgAsk, null, true)}
        onBottom={(on) => (on ? (fgHold.current.open = true) : fgRelease())}
      />
    )
  ) : fgNote ? (
    <p className="fg-note" data-fg-note="1">
      <span>{fgNote.line[lang]}</span>{' '}
      <Button size="sm" variant="ghost"
        
        onClick={() => {
          const t = fgNote.trace;
          patchFgDay((d) => ({ ...d, marks: { ...d.marks, [t.cell ?? '']: false } }));
          void patchTrace(t.at, t.id, (x) => {
            const { fg: _fg, ...rest } = x;
            return rest;
          });
          setFgNote(null);
        }}
        data-fg-undo="1"
      >
        {LINE.undo[lang]}
      </Button>
    </p>
  ) : null;
  const bandEl = bandTip ? <TakeLine tip={bandTip} live={xpV2Live()} lang={lang} /> : null;
  // Loop the spot (COURSE-FEEDBACK-UI slice 3): bars picked on the error map, played at −10 % until 2 clean passes.
  // Loop takes are practice: they never move the item's ladder or level.
  const [sel, setSel] = useState<[number, number] | null>(null);
  const [loop, setLoop] = useState<{ from: number; to: number; passes: number; takes?: number } | null>(null);
  const [loopRes, setLoopRes] = useState<TakeMetrics | null>(null);
  // Owner 2026-12-23: after every take the screen stays the take's — the staff with its marks, the take's line with Pause, the
  // result strip in the place of Play / Stop — whatever comes next, so the music never moves
  // (an improvisation that stopped going on shows its written transcript, with its own actions: a page of its own)
  const resultOn = !coach && (loop ? !!loopRes : !!stageRes || (!!res && !(drill?.goal.stage && (!hf || hfPaused))));
  /** The item's next take is another passage (eight draws are compared: once an item, never on a render). */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const anewNext = useMemo(() => !!drill && isFreshCall(drill.spec) && drawsAnew(drill, generate), [drill?.itemId]);
  // (the next take holds the frame itself from its count-in: the hold lasts until then, so nothing between them is laid out afresh)
  const resNow = useRef(resultOn);
  resNow.current = resultOn;
  useEffect(() => {
    if (!resultOn) return;
    const off = holdTaking();
    return () => void (resNow.current ? off() : window.setTimeout(off, FRAME_LINGER_MS));
  }, [resultOn]);
  // S-100 / S-129 in the hands-free coach: a loop take counts the next one in by itself; 2 clean passes (or LOOP_MAX
  // takes) and the session carries on where it was (no button between takes)
  const loopTimer = useRef<number | null>(null);
  const loopNext = useRef<() => void>(() => {});
  const loopClock = useRef<StartClock | null>(null);
  const exitLoopRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!coach || !loop || !loopRes) return;
    const over = loop.passes >= LOOP_PASSES || (loop.takes ?? 0) >= LOOP_MAX;
    loopNext.current = () => (over ? exitLoopRef.current() : (setLoopRes(null), setAgain(true), setTake((t) => t + 1)));
    const ms = Math.max(HF_REVIEW_MS, RESULT_READ_MIN_MS);
    loopClock.current = new StartClock({ takeEndedAt: performance.now(), gapMs: ms, lineMs: 0, hadLine: false });
    loopTimer.current = window.setTimeout(() => loopNext.current(), ms);
    return () => {
      if (loopTimer.current) window.clearTimeout(loopTimer.current);
      loopTimer.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loopRes]);
  // Slice 5: the running take's settled notes, drawn on the score while it is played (practice; calm = none).
  const [live, setLive] = useState<LiveTake | null>(null);
  // Slice 5: the count-in is running (the first head pulses); slice 8: the improvised notes heard (note-role dots).
  const [counting, setCounting] = useState(false);
  // Owner rule 2026-12-18 (notesShown.ts): Show notes on at any moment of a take of a step played from chord symbols (the
  // count-in included) makes it practice only. `taking` = the count-in or the take is running (DrillTake's phase).
  const [taking, setTaking] = useState(false);
  const [notesOn] = useShowNotes(drill && isFromSymbols(drill) ? stepOfDrill(drill) : undefined, (its) => (drill ? showNotesDefault(drill, its) : true));
  const notesSeen = useRef(false);
  const wasTaking = useRef(false);
  useEffect(() => {
    if (taking && !wasTaking.current) notesSeen.current = false;
    wasTaking.current = taking;
    if (taking && notesOn) notesSeen.current = true;
  }, [taking, notesOn]);
  const [heard, setHeard] = useState<{ beat: number; midi: number }[] | null>(null);
  // Slice 5, take overlay: the previous take of the same item; "Last take" draws its ticks faded under this one's.
  const lastTake = useRef<{ id: string; m: TakeMetrics } | null>(null);
  const [prior, setPrior] = useState<TakeMetrics | null>(null);
  const [ghost, setGhost] = useState(false);
  // §6.1 Show me: the intended version plays over the result with its playhead
  const [showing, setShowing] = useState(false);
  // Owner 2026-12-10 ("brief before task": the screen matches the words): between takes the coach's line already names
  // the next take — the staff, its fingering, the header, the stage chip and the tempo show that take (coach.ts
  // shownCoachTake, one rule for every coach run). The next take is read without moving the coach (coachTake is pure:
  // the take coachGo will start, and the own-tempo control's ask).
  const cNextRaw = coach && cTake && cLine && !cLine.end && !cLine.last && coachRef.current ? coachTake(coach, coachRef.current, { ...items, ...local.current }, ds.keyOrder, freeOk) : null;
  const cStageOf = (t: CoachTake): RubatoStage | null => (noRubatoFor(t.drill, atTarget) ? null : t.stage);
  const cShown = coach && cTake ? shownCoachTake({ ...cTake, stage: cStageOf(cTake) }, cNextRaw ? { ...cNextRaw, stage: cStageOf(cNextRaw) } : null, { announced: !!cLine, end: cLine?.end, hold: showing || cLine?.spot !== undefined || !!loop || !cTurned }) : null;
  const cAhead = cShown?.ahead ? cShown.take : null;
  // the next take's line as its count-in will draw it (withDraw's draw, read without freezing it: the take just played
  // keeps its own frozen line for Why? / Show me / the diagnosis)
  const aheadDraw = useRef<{ id: string; vyN: number; d: Drill } | null>(null);
  const aheadDrill = ((): Drill | null => {
    if (!cAhead) return null;
    const base = cAhead.drill;
    let d = base;
    if (base.spec.vary === undefined && hasDrawTable(base.spec)) {
      const vyN = (local.current[base.itemId] ?? items[base.itemId])?.vyN ?? 0;
      if (aheadDraw.current?.id === base.itemId && aheadDraw.current.vyN === vyN) d = aheadDraw.current.d;
      else {
        d = withVary(base, drawVary(base.spec, vyN, linkOpenSides(base.spec, { ...items, ...local.current }, placedHidden(items))));
        aheadDraw.current = { id: base.itemId, vyN, d };
      }
    }
    // (its left hand as the take will serve it: withLh's rung, read without freezing it)
    return d.goal.stage ? lhCompTake(d, lhLearnerOf(knownL), lhCtxOf(d)) : d;
  })();
  const aheadTakeDrill = cAhead && aheadDrill ? (cAhead.play && !cAhead.stage ? subDrill(aheadDrill, cAhead.play.per) : cAhead.stage === 'quarters' ? quartersDrill(aheadDrill) : aheadDrill) : null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const aheadStrip = useMemo(() => (coach && coachRef.current && cAhead ? stageView(coach, coachRef.current, { ...items, ...local.current }, cAhead) : null), [cAhead?.drill.itemId, cAhead?.stageInfo?.code, cAhead?.stage, cLine]);
  /** The signature of the take on screen: the item's, with what this take adds (free time). */
  const takeSigOf = (d: Drill): ExerciseSig | undefined => d.sig && takeSig(d.sig, { untimed: (d === aheadDrill ? (cAhead?.stage ?? null) : stageNow()) === 'free' });
  /** The take's stage (free time, quarters, at tempo) — read by the header's signature and the take below. */
  const stageNow = (): RubatoStage | null => {
    if (!drill) return null;
    const none = noRubatoFor(drill, atTarget || !!round);
    if (coach) return none ? null : (cTake?.stage ?? null);
    if (drill.rubatoOnly && !micChordsOf(drill)) return 'free';
    return none ? null : oneFree && hasRubato(drill) ? 'free' : rubatoStage(stateOf(drill), drill);
  };
  const titleDrill = aheadDrill ?? drill;
  useEffect(() => void (coach && titleDrill && onTitle?.(titleDrill.title[lang], undefined, takeSigOf(titleDrill))), [coach, titleDrill?.itemId, titleDrill?.title[lang], cTake?.stage, cAhead?.stage, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  // a plain run (a Train list, a path step) names the take it plays too: an item with a draw (SPEC-SCALE-SWITCHING §4.2: the
  // partner side, the start degree) plays the line drawn at the take's start, so its header takes the drawn drill's title,
  // never the queue's base drill (it said "C and G major" over a take in C and F)
  const runDrawn = !coach && queue[i] ? withDraw(queue[i]) : null;
  useEffect(() => void (runDrawn && onTitle?.(runDrawn.title[lang], runDrawn.itemId, takeSigOf(runDrawn))), [runDrawn?.itemId, runDrawn?.title[lang], runDrawn ? stageNow() : null, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  // Encore (SPEC-PHRASE-STUDIO §4.1): the last take's notes, for "Keep this phrase".
  const lastPlayed = useRef<PlayedNote[]>([]);
  // Rule B1 (SPEC-DIAGNOSTIC-FEEDBACK §7.1): the item the last take was on, and the one the current item's brief compares
  // against (fixed when the item changes) — the session's order is dynamic, so defaults are named against what was played.
  const playedSpec = useRef<SiblingSpec | null>(null);
  const briefPrev = useRef<{ id: string; prev: SiblingSpec | null }>({ id: '', prev: null });
  // SPEC-DIAGNOSTIC-FEEDBACK §3.1 (Phase 1a, shadow): the full spec of the item played last, and the one the current
  // item's diagnosis compares against (its previous item, fixed when the item changes).
  const playedFull = useRef<DrillSpec | null>(null);
  const diagPrev = useRef<{ id: string; prev: DrillSpec | null }>({ id: '', prev: null });
  // The new-best-tempo moment, over the review; any tap closes it.
  const [best, setBest] = useState<{ bpm: number; prev: number; title: string } | null>(null);
  const bestPop = best ? <NewBestTempo lang={lang} bpm={best.bpm} prev={best.prev} title={best.title} onClose={() => setBest(null)} /> : null;
  // Owner 2026-11-24 (taskBrief.ts): a new task kind (another family, level, hand, reading / ear) opens with a short brief and
  // its count-in waits for Ready — the coach's next take no longer counts in by itself after a line read for ≤ 3 s.
  // FIXES-FROM-PRACTICE 18: a run opened again for the same exercise (the daily session's next block) flows on
  /** SPEC-LESSONS-PASS R1–R3 (bug 2026-12-19): every technique run, however it was opened (a path step, a family level,
   *  a By topic row, a key session, today's plan, a workout block), puts the level's new lesson in front of its session's
   *  first take here, and only here: a coach run on its Start, a list run before its first item shows. */
  const lessonGate1 = (d: Drill | undefined, go: () => void, cancel: () => void) => (lessonFirst && d ? lessonFirst(levelOfDrill(d), String(d.spec.family), go, cancel) : go());
  const [lessonHeld, setLessonHeld] = useState(() => !coachIn && !!lessonFirst && !!queue[start]);
  useLayoutEffect(() => {
    if (lessonHeld) lessonGate1(queue[start], () => setLessonHeld(false), () => (onLeave ? onLeave() : onEnd(0, 0)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const gate = useBriefGate(null, { recall: true });
  // The coach's one press (start): a note does it too. Its end page waits for its button (owner 2026-12-22): a note still
  // being played never leaves the result.
  useAnyNote(!!coach && !cStarted, () => document.querySelector<HTMLButtonElement>('[data-coach-start]')?.click());
  // the list run's end on the one session frame (engine unification wave 1): "All keys done" and the run's takes; a
  // calibration account's review is its block
  if (lessonHeld) return <div className="drill-run" data-lesson-hold="1" />;
  if (!drill || listEnd) {
    const end = () => onEnd(count.current.takes, count.current.clean);
    // what was played: one exercise by its name and best clean tempo, the keys of one exercise, or a list
    const one = queue.length === 1 ? queue[0] : null;
    const best = one ? stateOf(one).cleanBpm : 0;
    const allKeys = queue.length > 1 && new Set(queue.map((d) => d.spec.key)).size === queue.length;
    const done = allKeys ? tx.keyDone.replace(/!$/, '') : tx.listDone;
    const headline = one ? [{ en: shortTitle(one.title.en), he: shortTitle(one.title.he) }, ...(best > 0 ? [{ en: `♩${best}`, he: `♩${best}` }] : [])] : [{ en: done, he: done }];
    const frame = summaryFrame({ module: 'key', title: { en: 'Drills', he: 'תרגילים' }, head: headline, effort: { minutes: 0, takes: count.current.takes, clean: count.current.clean } });
    return <SessionFrame mode="exit" frame={frame} lang={lang} onBack={end} onDone={end} doneLabel={{ en: tx.backToLevel, he: tx.backToLevel }} doneData={{ 'data-run-end-back': '1' }} data={{ 'data-run-end': listEnd ? 'review' : 'done', 'data-debrief': 'drills' }} extra={listEnd ? revEl : undefined} />;
  }
  const go = (j: number, auto = false) => {
    hfStop();
    hfMiss.current = 0;
    hfRun.current = null;
    // a void's retake marks belong to its item: another item starts clean
    afterVoid.current = null;
    gate.clearReopen();
    setRes(null);
    if (j >= queue.length) {
      if (queueKey) clearQueueAt(queueKey);
      // §9.3: a calibration account's review at the list's end is a block of the page
      if (count.current.takes > 0 && (!ownEnd || reviewShown(calibOn, reviewRows(revRef.current, diagAsked.current)))) return setListEnd(true);
      return onEnd(count.current.takes, count.current.clean);
    }
    // the list's place for the day (opening the same list again continues at this item)
    if (queueKey) saveQueueAt(queueKey, j, undefined, queue.map((d) => d.itemId));
    setI(j);
    setBpm(bpmOf(queue[j]));
    // hands-free (owner 2026-11-25): the next item counts in by itself — unless it opens a new kind of task (its brief
    // waits for Ready)
    setAgain(auto);
    setTake((t) => t + 1);
  };
  /** Owner 2026-12-05: a missed take read again for display (takeSpots) — null for a clean one. */
  // (owner 2026-12-06: an octave-only take has its one line — never dozens of marks for notes played right an octave off)
  const readSpots = (m: TakeMetrics, played: readonly PlayedNote[], clickBpm: number): TakeSpots | null => (m.verdict === 'clean' || m.octave?.only || isDrumDrill(takeDrill) || takeDrill.sung || !spotsApply(takeDrill) ? null : takeSpots(withOtherHand(takeDrill), m, played, clickBpm));
  /** The take with its first fault named (display only: missLine and the coach's line read it). */
  const withMistake = (m: TakeMetrics, sp: TakeSpots | null, clickBpm: number): TakeMetrics => {
    const l = sp ? spotLine(takeDrill, sp.spots, clickBpm) : null;
    // the voicing engine's Why? (SPEC-VOICING-ENGINE §8.2): the first voicing fault's type, rule and fix, in the Why? sheet
    const why = sp && l ? spotWhy(takeDrill, sp.spots) : [];
    return l ? { ...m, mistake: l, ...(why.length ? { mistakeWhy: why } : {}) } : m;
  };
  /** The goal a take is "slower" against: under a fingering stop, never above one mark below the stop (§9.2.3). */
  const fgGoal = (id: string, goal: number) => (fgStops.current[id] ? Math.min(goal, resumeBpm(fgStops.current[id].stopBpm)) : goal);
  /**
   * Owner rule 2026-12-18 (notesShown.ts): a take of a step played from chord symbols with the left-hand notes shown counts
   * for Harmony — a take of the Harmony item of that voicing (harmonyItemOf) in that key at this tempo, through the writers
   * a Harmony take uses (applyDrillTake, drillEvents, the host's take) — and for nothing of the from-symbols item: its state,
   * analysis, trace, tally and coach plan are not touched. The result says so in one line; the same item is played again
   * (the review is the void's: neither a pass nor a miss of this item).
   */
  const notesDone = (m0: TakeMetrics, played: PlayedNote[]) => {
    const m = stampNotes(m0);
    const h = harmonyItemOf(drill, ds.keyOrder);
    const line = notesLine(drill, h);
    const st0 = h ? stateOf(h.drill) : stateOf(drill);
    let st = st0;
    if (h) {
      const hd = h.drill;
      const at = new Date().toISOString();
      const slower = bpm < fgGoal(hd.itemId, st0.goalBpm ?? 0) * 0.99;
      const lad = applyDrillTake({ ...items, ...local.current }, st0, m, bpm, at, ds, { targetBpm: itemTargetBpm(hd), slower, channel: defaultChannel(hd, st0), activeMs: drillTakeMs(hd, bpm), vary: hasDrawTable(hd.spec), ...((!hd.click || hd.click === 'all') && !slower && hd.spec.family !== 'licks' ? { coldOk: true } : {}) });
      st = lad.state;
      local.current[hd.itemId] = st;
      const n = count.current.takes++;
      if (m.verdict === 'clean') count.current.clean++;
      const info: TakeInfo = { verdict: m.verdict, hands: handsServed(hd), cv: null, bpm: m.bpm || bpm, stage: 'tempo', status: itemStatus(st0.takes ? st0 : undefined, hd.startBpm, itemTargetBpm(hd)), tier: itemTier(hd) };
      setBandTip(onTake(st, drillEvents(hd, m, at, session.current, n), drillXp(m), info) || null);
    } else setBandTip(null);
    afterVoid.current = null;
    setSel(null);
    setRes({ m, lad: voidLad(st, bpm, line), voided: true, played });
    gate.reopen(briefFor().brief.kind);
    if (coach) return coachNext(m, 0, { voidLine: line });
    if (hfOn) return hfSchedule({ he: line.he, en: line.en }, null, () => (setRes(null), setAgain(true), setTake((t) => t + 1)));
  };
  const done = (m00: TakeMetrics, _played: PlayedNote[], frames?: TakeFrames, diagPlayed?: PlayedNote[]) => {
    // AUDIT-BY-EAR G1 / G3: the take used up its fresh call (the next take draws a new one) and keeps its hearings and salt
    const fc = drill.spec.salt ? consumeFreshCall(drill.itemId) : null;
    // (the notes of the call it played: a whole short call too, so its misses are counted, earChunks.ts)
    const earLen = drill.chunk?.len ?? callSize(drill);
    const m0: TakeMetrics = drill.spec.salt ? { ...m00, salt: drill.spec.salt, hearings: fc && fc.salt === drill.spec.salt ? fc.hearings : 1, ...(earLen !== null ? { ck: earLen } : {}) } : m00;
    // SPEC-AREA-MEASURE §3.11: a take read at sight (its item's first contact) is judged by the sight profile, so the
    // fresh attempt the Sight-reading rank reads (ladder.ts c0) is REP §3.4's clean, not a drill's 100 %
    const sightTake = channelOf(drill, stateOf(drill)) === 'page-sight';
    const m: TakeMetrics = sightTake && !m0.stopped ? { ...m0, verdict: sightVerdict(m0) } : m0;
    lastPlayed.current = _played;
    playedSpec.current = drill.spec;
    // SPEC-LH-COMP-AXIS §3.1 step 5: this run's comping parts of the item (the session step-down's input)
    if (drill.goal.stage?.lh) (lhParts.current[drill.itemId] ??= []).push(m.parts ? Object.values(m.parts).every(Boolean) : drill.goal.stage.lhFree && !m.lhAcc ? false : null);
    // §5.2 the bridge: a take with the left-hand notes seen at any moment is a staff take (what was read)
    const toHarmony = notesToHarmony(drill, notesSeen.current || shownNow ? 'staff' : (mode ?? 'staff'));
    notesSeen.current = false;
    if (toHarmony) return notesDone(m0, diagPlayed ?? _played);
    // SPEC-DIAGNOSTIC-FEEDBACK Phase 1a (shadow): what was played, when it was another known task. The beat is the click's
    // tempo (§3.1): the key session's call site has already put the item's own tempo in `m.bpm`.
    const clickBpm = clickBpmOf(ksPlay, m);
    const timed = !drill.untimed && !rubatoOnly && stage !== 'free';
    // SPEC-STOPPED-TAKES: a take made of stops is this item's take that was not clean and nothing more: its stops are kept as they are
    // (recKeep.ts keepStop), so no trace, no diagnosis and no analysis reads the part of it as a take
    const whole = !m.stopped;
    const dg0 = whole ? diagTake(drill, takeDrill, m, diagPlayed ?? _played, { site: 'drill', clickBpm, timed, frames }) : null;
    // §5.5 (Phase 1b′): the exact-match fast path — live at once on MIDI; the matcher's line only at its Line stage
    const fx = !whole ? null : fastTake(m, diagPlayed ?? _played, { clickBpm, timed, frames, dOf: dg0?.dOf });
    const dg = fx ? fx.r : markShown(dg0);
    const fire = fx?.fire ?? null;
    const voided = fire?.cls === 'void';
    const sk = takeSinks(voided ? 'void' : fire ? 'fast-graded' : 'normal');
    const dLine = shownLine(dg);
    // Owner 2026-12-05 (said several times: "it says I'm wrong but never where or what"): the take read again for
    // display — the faults marked on the staff and the first one named in the line. The grade (`m`) is untouched.
    const spots = whole ? readSpots(m, diagPlayed ?? _played, clickBpm) : null;
    const mLine = withMistake(m, spots, clickBpm);
    // §5.5: `playedFull` stays the presented item (the next diagnosis's previous item); `playedSpec` (the brief's contrast)
    // is what was actually played
    if (fire) playedSpec.current = siblingSpecOf(fire.sibSpec);
    playedFull.current = drill.spec;
    // MEASUREMENT-AUDIT B7: a real piano MIDI take refines the velocity range (only ever wider, a quarter step).
    if (onCalRefine && (m.src ?? inputSource(drill).src) === 'midi' && !isDrumDrill(drill) && drill.spec.instrument !== 'guitar' && drill.spec.instrument !== 'bass' && !drill.sung) {
      const r = refineCal(cal, _played.map((p) => p.vel));
      if (r) onCalRefine(r);
    }
    // The take also moves the player profile's timeline (SPEC-AI §8). A void is no take of the item (§5.5).
    if (whole && sk.recordTakeAnalysis) void recordTakeAnalysis(drill, m, bpm, own).then(() => refreshProfile(undefined, undefined, { ...items, ...local.current })).catch(() => {});
    // B2 / B3 (shadow): an improvisation stage's new measures, logged for the 2027-01-08 review; they never touch the verdict
    if (sk.recordTakeAnalysis && m.stage && drill.goal.stage) logStageShadow(stageShadowRecord(m.stage, drill.goal.stage, m.bpm || bpm, m.verdict, new Date().toISOString(), m.captured));
    // the improvisation novelty check's memory: a clean take's line joins its step's last ten (storage/stageLines.ts), so the same line again is practice only
    if (whole && sk.recordTakeAnalysis && m.stage && drill.goal.stage) keepCleanLine(drill, m.verdict, m.bpm || bpm, _played);
    // SPEC-SOLO-PIANO §5.2 (shadow): the two-role independence check of a Solo take, logged for the 2027-01-08 review with
    // the `solo:` record it would write; it never touches the verdict
    if (sk.recordTakeAnalysis && m.indep) {
      const sr = soloReadingOf(drill, m);
      if (sr) logSoloShadow(soloShadowRecord(sr, drill.itemId, { verdict: m.verdict, bpm: m.bpm || bpm }, new Date().toISOString()));
    }
    // SPEC-PRACTICE-INTELLIGENCE P1 (shadow mode): the take's tendencies, kept on the device; a coach session pools them
    // §5.3: a known rung's first takes of the day are its cold open (no tendencies); a review at a reached tempo counts
    const ksNow = coachRef.current?.ks;
    // §5.3: the retake right after a void is a warm take of a just-sounded cell — traced as 'normal'
    const wasVoid = afterVoid.current === drill.itemId || !!cTake?.afterVoid;
    afterVoid.current = null;
    const kind: TakeKind = wasVoid ? 'normal' : coach && cTake
      ? cTake.challenge || cTake.own?.kind === 'fast' ? 'challenge' : cTake.probe ? 'probe' : (ksNow?.warmLeft ?? 0) > 0 ? (ksNow?.review ? 'review' : 'retention') : cTake.kind === 'warmup' ? 'retention' : cTake.kind === 'review' ? 'review' : 'normal'
      : bpm < fgGoal(drill.itemId, stateOf(drill).goalBpm ?? 0) * 0.99 ? 'slow' : 'normal';
    // drums and voice never (their notes are not a pitched line); the input as it really was
    // SPEC-FINGERING F1b (trace v4): the cell, the fingering signature and the cell's cold take (today's rule plus the
    // interim sounding mark); recorded only — nothing in practice reads them yet
    const fCell = fingerCellKey(drill);
    const fSig = inFingerScope(drill) ? fingerSigs(drill, isOwn(own, drill.itemId) ? own?.[drill.itemId] : null) : null;
    const fCold = interimCold({ lastTakeAt: cellLastTake({ ...items, ...local.current }, fCell), now: Date.now(), soundedToday: soundedToday(fCell) });
    const trace0 = !whole || isDrumDrill(drill) || drill.sung ? null : takeTrace(drill, m, { at: new Date().toISOString(), src: m.src ?? inputSource(drill).src, ...(m.nc ? { nc: true } : {}), kind, piano: pianoTouch(drill), ownFingering: isOwn(own, drill.itemId), ownFingers: own?.[drill.itemId], cell: fCell, cold: fCold, ...(fSig ? { fs: fSig.fs } : {}) });
    // §8: the trace v5 carries the diagnosis (a gate pass `wv`, a near miss `wvN`)
    const trace = trace0 ? withDiagTrace(trace0, dg) : null;
    let dgKept = false;
    // SPEC-FINGERING (0.182): a break at a crossing that makes T2 fire stops the ladder here (list runs; never in a coach,
    // a checkpoint, with the setting off, or twice for one item in a run). Read before this take joins the store.
    // Shadow until the owner's precision check (§16.2): FINGER_TRAIN_LIVE off → only a log of what would have stopped.
    const fgSeen = !!trace && (!!fgStops.current[drill.itemId] || fgShadowed.current.has(drill.itemId));
    // a fault in the fingering check never breaks a take: it falls back to no stop
    let fgDec: ReturnType<typeof stopDecision> = { live: null, shadow: null };
    try {
      fgDec = stopDecision(trace && !coach && !atTarget && !fgSeen && inFingerScope(drill) && poolable(trace) ? breakStop({ trace, store: evidenceNow(), per: npbOf(drill), takeBpm: bpm }) : null, { live: FINGER_TRAIN_LIVE, dev: fgTrainDev(), offer: fgOffer, at: new Date().toISOString() });
    } catch { /* keep the no-stop default */ }
    if (fgDec.shadow && trace) {
      fgShadowed.current.add(drill.itemId);
      logStopShadow(fgDec.shadow);
      trace.fgStopShadow = { hand: fgDec.shadow.hand, group: fgDec.shadow.group, sitePc: fgDec.shadow.sitePc, stopBpm: fgDec.shadow.stopBpm };
    }
    const fgStop = fgDec.live;
    const fgTd = fgStop ? trainDrill(drill, fgStop, isOwn(own, drill.itemId) ? own?.[drill.itemId] : null) : null;
    if (fgStop) fgStops.current[drill.itemId] = fgStop;
    // SPEC-FINGERING F9: a MIDI drum sticking take gets its own v4 trace (the drum per-note log; never pooled)
    if (whole && isDrumDrill(drill)) {
      const dt = drumTrace(drill, m, { at: new Date().toISOString(), src: m.src ?? inputSource(drill).src, kind, bpm });
      if (dt) {
        const dtt = withDiagTrace(dt, dg);
        const dda = diagAskOf(dg, { trace: dtt });
        if (dda) diagOpen(dda);
        else fgRecord(dtt);
        dgKept = true;
      }
    }
    if (trace) {
      // the fingering evidence store (device only, eligible takes only); a void-class diagnosis keeps the trace out of it
      // and out of the session pool (SPEC-DIAGNOSTIC-FEEDBACK §5.3, §8)
      if (poolable(trace)) void recordFingerEvidence(trace);
      if (coach && poolable(trace)) cTraces.current.push(trace);
      // SPEC-FINGERING shadow mode (calibration accounts only): a label question or the slip watch first, then the record
      setFgNote(null);
      // §9.3: on a diagnosis (a gate pass or a near miss) the calibration account's label question takes the fingering
      // question's place; the trace is recorded with the answer
      // M6: the fingering plan's bookkeeping always runs; only its question waits behind the label
      // §5.5: a fast-path take asks no label question; a fast-path void skips the fingering plan (fgRecord still sends)
      const da = sk.diagAsk ? diagAskOf(dg, { trace }, diagPlayed ?? _played) : null;
      const fa0 = calibOn && sk.fgPlan ? fgPlan(trace, drill) : null;
      const q = orderQuestions(da, fa0);
      const fa = q.show === 'fg' ? fa0 : null;
      if (da) diagOpen(q.queued ? { ...da, fa: q.queued } : da);
      else if (fa) {
        if (fa.mode === 'shadow') fgHold.current.open = true;
        setFgAsk(fa);
      }
      // a calibration account sends it to the server too (a no-op for every other account)
      else fgRecord(trace);
    }
    // §8: a take with no take trace (a voice take, a short take) keeps its diagnosis as a DiagTrace
    else if (dg && (dg.wv || dg.wvN) && !dgKept) {
      const rec = diagRec(drill, dg, drill.sung ? 'voice' : 'drill', m.src ?? inputSource(drill).src);
      const da = diagAskOf(dg, { rec }, drill.sung || isDrumDrill(drill) ? undefined : (diagPlayed ?? _played));
      if (da) diagOpen(da);
      else void recordDiagTrace(rec);
    }
    const st0 = stateOf(drill);
    // §5.5 sounding, both classes: the sibling was certainly played — its cell (fgDay.sounded) and its states' lastSoundAt
    const at = new Date().toISOString();
    if (fire && fx?.soundTo) {
      markSounded(fire.toCell);
      const ids = Object.keys({ ...items, ...local.current }).filter((id) => cellKeyOfId(id) === fire.toCell);
      for (const id of ids) {
        const cur = local.current[id] ?? items[id];
        if (cur) local.current[id] = soundMark(cur, at);
      }
      if (ids.length) onDiag?.({ k: 'sound', ids, at });
    }
    if (voided && fire) {
      // §5.5 the minimal void: no applyTake, onTake, analysis, fingering, bests, counts or tempo change; the intended item's
      // sounding and looked marks (recordVoid), the day's void count (R7), the sibling's side credit (R6)
      markSounded(fCell);
      lookedIds.current.add(drill.itemId);
      markLookedDay(drill.itemId);
      countVoid(drill.itemId);
      const vw = voidWrites({ fire, intendedId: drill.itemId, intended: local.current[drill.itemId] ?? items[drill.itemId], sibling: fire.credit ? (local.current[fire.credit.itemId] ?? items[fire.credit.itemId]) : undefined, at });
      if (vw.intended) local.current[drill.itemId] = vw.intended;
      for (const op of vw.ops) onDiag?.(op);
      count.current.voids++;
      if (vw.sibling) {
        local.current[vw.sibling.itemId] = vw.sibling;
        countSideCredit(vw.sibling.itemId);
        onItem?.(vw.sibling);
      }
      afterVoid.current = drill.itemId;
      setBandTip(null);
      setSel(null);
      const line = dLine!;
      setRes({ m: withDiag(m, dg), lad: voidLad(st0, bpm, line), voided: true, played: diagPlayed ?? _played });
      // the brief reopens for the retake and waits for Ready (V12: never auto-starts)
      gate.reopen(briefFor().brief.kind);
      if (coach) return coachNext(m, 0, { voidLine: line });
      if (hfOn) return hfSchedule({ he: line.he, en: line.en }, null, () => (setRes(null), setAgain(true), setTake((t) => t + 1)));
      return;
    }
    // BASS_AUDIT A4: a take counts toward the level only at the item's goal / the level's target tempo, never a "Slower" one.
    // SPEC-SPIRAL-PRACTICE §4.1: a qualifying take is measured cold (the coach's working takes; a list run's pulsed take
    // with the full click, never after "Slower"; licks keep today's rule)
    // SPEC-FINGERING §9.2.3 (0.182): under the run's fingering stop, "slower" is read against min(goal, the stop's T_S)
    const slowerTake = bpm < fgGoal(drill.itemId, st0.goalBpm ?? 0) * 0.99;
    // SKILLS-FIX §1.4 (K7): a round step's writer opts are the runner's (a warm-up is never coldOk; a counted take is)
    const coldOk = round ? !!round.opts.coldOk : coach ? coldOkOf(cTake, !!coachRef.current?.probe) : (!drill.click || drill.click === 'all') && !slowerTake && drill.spec.family !== 'licks';
    // the one take path (owner 2026-12-08 retention across keys: exerciseGroup.ts applyDrillTake stamps retainFrom)
    // SPEC-REPERTOIRE-READING §3.3 (P5): a fresh reading take stores its excerpt's tier and the credited R (tempo factor)
    const chNow = channelOf(drill, st0, !!m.notesShown);
    // AUDIT-BY-EAR §6.1 Q4 (owner 2026-12-12): a by-ear take over its stage's hearings allowance is practice, never measuring
    // owner 2026-12-20: a take of a shortened call (a chunk) is practice too: only the whole call is a measuring take
    const hearOver = !!drill.spec.salt && (overHearings(m.hearings, hearingAllowance(drill.spec)) || isChunkTake(drill));
    const readF = chNow === 'page-sight' && READ_FAMILIES.has(String(drill.spec.family)) ? { read: readFactsOf(drill, ds.instrument ?? 'piano') } : {};
    // SPEC-PRESENTATION-MODES §3.1: the take's mode (Show notes at any moment makes it a staff take: what was read)
    const takeMode: Mode = m.notesShown || shownNow ? 'staff' : (mode ?? 'staff');
    noteMode(drill, takeMode);
    // §4.1 (PM6): a miss names its cause when another mode of the item was clean in the window (read before this take)
    const takeAt = new Date().toISOString();
    causeRef.current = { id: drill.itemId, take, cause: m.verdict === 'clean' ? null : modeCause({ mode: takeMode, log: st0.modeLog, now: takeAt, reading: (subW ?? coachBg?.subW)?.reading ?? null, level: itemLevelOf(drill), sub: subOfDrill(drill) }) };
    const appliedAt = new Date().toISOString();
    const lad = applyDrillTake({ ...items, ...local.current }, st0, m, bpm, appliedAt, ds, { ...readF, mode: { m: takeMode, ...(subOfDrill(drill) ? { sub: subOfDrill(drill) } : {}) }, targetBpm: itemTargetBpm(drill), slower: slowerTake, channel: chNow, activeMs: drillTakeMs(drill, bpm), vary: hasDrawTable(drill.spec), ...takeKindOf(coach ? cTake : null), ...measureOf(coach ? cTake : null), ...(coldOk ? { coldOk: true } : {}), ...(hearOver ? { own: 'slow' as const, channel: 'ear-known' as const } : {}), ...(round?.opts.kind ? { kind: round.opts.kind } : {}), ...(round?.opts.round ? { round: round.opts.round } : {}) });
    notePresented(drill, m.verdict === 'clean');
    // Studio look: a ladder step cleared above the previous best tempo is the moment (one tap continues).
    const nb = newBestOf(st0.cleanBpm, lad.state.cleanBpm, m.verdict === 'clean');
    // a key-session take: the best shown at the note value it was played in (♩116 in quarters, not the item's ♩58 in eighths)
    const kq = ksPlay ? playBpm / Math.max(1, bpm) : 1;
    if (coach) {
      // S-151: the take for the end-of-session summary — tempos as shown (the note value played), the item's clean tempo
      // when the session first met it, whether this take passed the item, what a miss missed
      const s0 = (cStartSt.current[drill.itemId] ??= st0);
      const tgt = itemTargetBpm(drill);
      const passedNow = tgt > 0 && !itemPass(s0, drill.startBpm, tgt).target && itemPass(lad.state, drill.startBpm, tgt).target;
      const src = m.src ?? inputSource(drill).src;
      cSum.current.push({
        at,
        durMs: drillTakeMs(drill, bpm),
        src,
        unit: drill.itemId,
        tempo: Math.round((m.bpm || bpm) * kq),
        clean: m.verdict === 'clean',
        ...(m.verdict === 'almost' ? { almost: true } : {}),
        acc: src === 'mic' || lineOnly(drill) ? null : m.accuracy,
        title: { en: shortTitle(drill.title.en), he: shortTitle(drill.title.he) },
        ...(ksPlay && UNIT[ksPlay.per] ? { per: UNIT[ksPlay.per] } : {}),
        before: Math.round(s0.cleanBpm * kq),
        ...(passedNow ? { passed: true as const } : {}),
        ...(m.verdict !== 'clean' ? { why: missLine(mLine) } : {}),
        ...(cTake?.challenge ? { chal: true } : {}),
      });
    }
    if (nb && coach) {
      const unit = ksPlay ? (UNIT[ksPlay.per]?.[lang] ?? '') : '';
      cBests.current = [...cBests.current.filter((b) => b.title !== drill.title[lang]), { title: drill.title[lang], bpm: Math.round(nb.bpm * kq), unit }];
    } else if (nb) setBest({ ...nb, bpm: Math.round(nb.bpm * kq), prev: Math.round(nb.prev * kq), title: drill.title[lang] });
    local.current[drill.itemId] = lad.state;
    const n = count.current.takes++;
    if (m.verdict === 'clean') count.current.clean++;
    setBandTip(onTake(lad.state, drillEvents(drill, m, new Date().toISOString(), session.current, n, earNow), drillXp(m, earNow), takeInfo(drill, { ...m, bpm: m.bpm || bpm }, tempoFacts(drill, st0, m))) || null);
    // owner 2026-12-18 (bothHands.ts): a one-hand step played with both hands, both clean — the same take passes the step's
    // other-hand and hands-together items, through the take's own writer (applyDrillTake + onTake; no extra XP, no extra minutes)
    if (m.both?.clean)
      for (const sb of takeSiblings(m.both.id)) {
        const s0 = stateOf(sb.drill);
        const l2 = applyDrillTake({ ...items, ...local.current }, s0, sb.m, bpm, new Date().toISOString(), ds, { targetBpm: itemTargetBpm(sb.drill), channel: channelOf(sb.drill, s0), activeMs: 0, vary: hasDrawTable(sb.drill.spec), ...(coldOk ? { coldOk: true } : {}) });
        local.current[sb.drill.itemId] = l2.state;
        onTake(l2.state, drillEvents(sb.drill, sb.m, new Date().toISOString(), session.current, n), 0, takeInfo(sb.drill, { ...sb.m, bpm: sb.m.bpm || bpm }));
      }
    setPrior(lastTake.current?.id === drill.itemId ? lastTake.current.m : null);
    lastTake.current = { id: drill.itemId, m };
    setSel(null);
    // the diagnosis rides on the result; its line shows when it is a fast-path one or its case is at the Line stage
    // SPEC-LH-COMP-AXIS B4: what the take's left hand counted for, read from what was written to the item
    const tgtL = itemTargetBpm(drill);
    const goalL = st0.goalBpm || bpm;
    const warmL = !!(round?.opts.kind || takeKindOf(coach ? cTake : null).kind || takeKindOf(coach ? cTake : null).own || hearOver);
    const lhRes = drill.goal.stage
      ? lhTakeResult(drill, m, {
          wrote: (lad.state.partLog ?? []).some((e) => e.at === appliedAt),
          log: lad.state.partLog,
          others: Object.values({ ...items, ...local.current }).flatMap((s) => (s.itemId !== drill.itemId && s.partLog ? [s.partLog] : [])),
          ...(warmL ? {} : { countFrom: Math.ceil(tgtL > 0 ? Math.min(goalL, PASS_SHARE * tgtL) : goalL) }),
        })
      : null;
    setRes({ m: withDiag(m, dg), lad, played: diagPlayed ?? _played, lh: lhRes, ...(spots ? { shown: shownResult(withDiag(mLine, dg), spots) } : {}) });
    if (coach) return coachNext(mLine, drillXp(m), dLine ? { gradedLine: dLine } : undefined);
    if (round) {
      // SKILLS-FIX §1.4 (K7): one take per round step — reported at once (the record is written), one short line, then the
      // next step (never Again: a warm-up is never redone, a counted take is the check)
      round.onTake(m.verdict, lad.state, Date.now(), roundMeasOf(m, round.bpm ?? m.bpm ?? bpm));
      const rl = round.kind === 'warm' ? { en: lw('roundWarmDone', 'en'), he: lw('roundWarmDone', 'he') } : m.verdict === 'clean' ? { en: lw('roundClean', 'en'), he: lw('roundClean', 'he') } : missLine(mLine);
      return hfSchedule(rl, m.verdict === 'clean', () => round.onNext());
    }
    // SPEC-CLIMB-SYNC §9.2a (tempoRule missGrade): a list run sizes the drop by the miss as the coaches do
    const rNpb = Math.max(0.25, npbOf(drill));
    const rNps = (bpm * rNpb) / 60;
    if (runStart.current[drill.itemId] === undefined) runStart.current = { ...runStart.current, [drill.itemId]: rNps };
    const rBars = m.verdict === 'not' && m.perNote?.length ? missBars(m, (b) => barOfBeat(drill, b)) : null;
    const rg: MissGrade | null = m.verdict === 'not'
      ? missGrade(m, { nps: rNps, best: st0.cleanBpm ? (st0.cleanBpm * rNpb) / 60 : undefined, lastClean: runClean.current[drill.itemId], reliable: (reachedOf(st0) * rNpb) / 60 || undefined, run: runMiss.current?.id === drill.itemId ? runMiss.current : null, bars: rBars, start: runStart.current[drill.itemId] })
      : null;
    runMiss.current = nextMissRun(runMiss.current, drill.itemId, m.verdict, rg, rBars, rNps);
    if (m.verdict === 'clean') runClean.current = { ...runClean.current, [drill.itemId]: rNps };
    // the same bar twice: the spot fix on it — the error map's loop picks that bar (Loop the spot), the tempo holds
    if (rg?.spot !== undefined) setSel([rg.spot, rg.spot]);
    if (rg?.showMe) setRunShowAt(take);
    const rHold = m.verdict === 'almost' || (m.verdict === 'not' && (!rg || rg.grade === 'hold'));
    const rNext = (b: number) => (rHold || !rg ? b : Math.max(floorBpm(b, drill.startBpm), missBpm(b, rNpb, rg)));
    if (fgStop && !hfOn) setFgOfferStop(fgTd ? fgStop : null);
    if (drill.listen) earRun.current = m.verdict === 'clean' && !isChunkTake(drill) && bpm >= itemTargetBpm(drill) - 0.5 ? { id: drill.itemId, n: (earRun.current.id === drill.itemId ? earRun.current.n : 0) + 1 } : { id: '', n: 0 };
    if (hfOn) {
      const nextD = queue[i + 1];
      const earOver = m.verdict === 'clean' && !!drill.listen && stayOf(bpm) === 'done';
      // owner 2026-12-20: a fresh item at the end of its list goes on with a new passage by itself (listTail), no end-of-list line
      const { tail: nextTx, passage, same } = listTail(nextD?.title, isFreshCall(drill.spec), !!nextD || (!earOver && drawsAnew(drill, generate)));
      const goNext = () => {
        if (!passage) return go(i + 1, true);
        hfMiss.current = 0;
        hfRun.current = null;
        setRes(null);
        setAgain(true);
        setTake((t) => t + 1);
      };
      // SPEC-FINGERING (0.182): it caught at a crossing — one line, then the train run counts in by itself (no click)
      if (fgStop && fgTd) {
        hfMiss.current = 0;
        return hfSchedule(stopLine(fgStop.sitePc, fgStop.down, fgStop.hand, fgStop.stopBpm), m.verdict === 'clean', () => openTrain(fgStop, fgTd));
      }
      if (m.verdict === 'clean') {
        hfMiss.current = 0;
        hfRun.current = null;
        // the run's fingering stop: held there, on to the next item (never the same tempo again)
        if (lad.next.action === 'raise' && heldByStop(drill.itemId, lad.next.bpm, fgStops.current)) {
          const sb = fgStops.current[drill.itemId].stopBpm;
          // below the stop: up to the stop itself; at the stop: held, on to the next item
          if (bpm < sb) return hfSchedule(trainFaster(askedBpm(drill, sb)), true, () => (setRes(null), setBpm(sb), setAgain(true), setTake((t) => t + 1)), { bpm: sb });
          const nt = nextD ? { he: `עכשיו: ${nextD.title.he}.`, en: `Now: ${nextD.title.en}.` } : { he: 'זה הכול לרשימה.', en: 'That is the list.' };
          return hfSchedule(stopHeld(sb, nt), true, () => go(i + 1, true));
        }
        // practice flows by default (owner 2026-11-25: no "continuous" switch): the ladder's raise climbs at once
        const raised = lad.next.action === 'raise';
        let to: number | null = raised ? lad.next.bpm : null;
        const step = to === null ? stayOf(bpm) : null;
        if (step) {
          const up = step === 'climb' ? clampToStop(drill.itemId, climbFrom(bpm, m, drill, noCeiling(drill.itemId) ? Infinity : itemTargetBpm(drill)), fgStops.current) : bpm;
          // (held at a fingering stop: nowhere to climb, once more and done)
          if (step === 'again' || up > bpm || count.current.takes < 2) to = up;
        }
        if (to !== null) {
          const next = to;
          return hfSchedule(raised || next > bpm ? RUN_LINES.faster(askedBpm(drill, next)) : RUN_LINES.onceMore(), true, () => (setRes(null), setBpm(next), setAgain(true), setTake((t) => t + 1)), { bpm: next, next: { again: true, ...(next !== bpm ? { bpm: askedBpm(drill, next), from: askedBpm(drill, bpm) } : {}) } });
        }
        return hfSchedule(RUN_LINES.clean(nextTx), true, goNext, { ...(passage ? { bpm } : {}), ...saidGoOn(nextD, passage, same) });
      }
      // the one retry rule (tempoRule retryStep, as in Licks and Encore): a counted miss drops by its grade, a hold plays
      // again and the third hold at one tempo steps back one mark, the third not-clean take in a row moves on; a spot fix
      // or a break is its own hold (never a move-on)
      const rr = rg?.spot !== undefined || rg?.rest ? null : retryStep(hfRun.current, drill.itemId, bpm, m.verdict, rg, { npb: rNpb, start: drill.startBpm });
      if (rr) hfRun.current = rr.run;
      // §6.1: the diagnosis line in place of the miss line (graded as any failed take)
      const ml = dLine ? { he: dLine.he.replace(/[.]$/, ''), en: dLine.en.replace(/[.]$/, '') } : missLine(mLine);
      // one tempo rule (tempoRule.ts): the drop follows the size of the miss (§9.2a), never up after a miss; "almost" holds
      const almost = m.verdict === 'almost';
      const gl = rg ? missGradeLine(rg, rr ? askedBpm(drill, rr.bpm) : undefined) : null;
      // a break suggested: the run pauses before the next count-in (Resume continues)
      if (!rr || rr.step !== 'next') return hfSchedule(retryLine(ml, { from: bpm, to: rr ? rr.bpm : bpm, grade: rg?.grade, almost, gl }), false, () => (setRes(null), setAgain(true), setBpm(rr ? rr.bpm : bpm), setTake((t) => t + 1)), { almost, rest: !!rg?.rest, bpm: rr ? rr.bpm : bpm, ...(rg?.rest || rg?.spot !== undefined ? {} : { next: { again: true, ...(rr && rr.bpm !== bpm ? { bpm: askedBpm(drill, rr.bpm), from: askedBpm(drill, bpm) } : {}) } }) });
      // (the same chart comes again: nothing to come back to)
      return hfSchedule(same ? retryLine(ml, { from: bpm, to: bpm, grade: rg?.grade, almost, gl }) : RUN_LINES.comeBack(nextTx), false, goNext, { almost, ...(passage ? { bpm } : {}), ...saidGoOn(nextD, passage, same) });
    }
    // (the same rule by hand: a clean take never lowers the tempo, a miss drops by the measured amount, "almost" holds)
    setBpm((b) => (m.verdict === 'clean' ? clampToStop(drill.itemId, Math.max(b, lad.next.bpm), fgStops.current) : rNext(b)));
  };
  /** The list goes on: another passage of the item, or the next item and its tempo (the end of the list: its own line says so). */
  const saidGoOn = (d: Drill | undefined, passage: boolean, same: boolean): Pick<TakeVerdict, 'next'> => (passage ? { next: { again: same } } : d ? { next: { again: false, bpm: listAsk(d, bpmOf(d)).bpm } } : {});
  /** SPEC-STOPPED-TAKES: what a stop of this run's take may count for. Rule 5 for a round's counted take (its warm-up is no take of
   *  the round); else practice: the item's and the session's runs of clean takes start again, and the same take comes again. */
  const stops: StopHost = {
    kind: round ? (round.opts.coldOk ? 'test' : 'free') : 'practice',
    onStop: (s) => {
      if (s.effect === 'break' && !stage) {
        const cur = stateOf(drill);
        const ns = stopBreak(cur, bpm, new Date().toISOString());
        local.current[drill.itemId] = ns;
        // (an item no take has played has no record yet: this run's memory of it is enough)
        if (cur.takes > 0) onItem?.(ns);
        if (coach && cTake && coachRef.current) {
          coachRef.current = coachStopBreak(coachRef.current, cTake);
          persistCoach();
        }
      }
      // rule 5: a passage read at sight was seen: another one comes, when the player is ready
      if (byPlayer(s) && freshReadingTake(drill)) {
        consumeFreshCall(drill.itemId);
        setBeat(-1);
        setAgain(false);
        setTake((t) => t + 1);
      }
    },
  };
  /** A take beside the item's own ladder (the loop on a few bars, the fingering run): its stops count together, no run of clean takes. */
  const stopsBeside: StopHost = { kind: 'practice' };
  /** SPEC-FINGERING (0.182): the train run opens on the broken spot (its first take in free time). */
  const openTrain = (stop: FingerStop, d: Drill) => {
    setFgOfferStop(null);
    setRes(null);
    setFgTrain({ st: startTrain(stop), d, m: null });
    setAgain(true);
    setTake((t) => t + 1);
  };
  /** Leave the run: the item again, one mark below the stop (it never rises above the stop this run). */
  const closeTrain = (stop: FingerStop) => {
    setFgTrain(null);
    setRes(null);
    setBpm(resumeBpm(stop.stopBpm));
    setAgain(true);
    setTake((t) => t + 1);
  };
  /** A train-run take: the run's own ladder only — never applyTake, onTake, the take analysis or any item record
   *  (§9.8); one short line, then the next take counts in by itself. */
  const trainDone = (m: TakeMetrics) => {
    if (!fgTrain) return;
    const { st } = fgTrain;
    const r = trainNext(st, m.verdict);
    setFgTrain({ ...fgTrain, st: r.state, m });
    const fault = missLine(m);
    if (!r.next) {
      const stop = st.stop;
      return hfSchedule(trainEnd(r.state.end ?? 'top', stop.stopBpm, resumeBpm(stop.stopBpm)), m.verdict === 'clean', () => closeTrain(stop));
    }
    const nx = r.next;
    const line = nx.kind === 'free' ? trainAgain(fault) : m.verdict === 'clean' ? (st.step === 'free' ? trainClean(nx.bpm) : trainFaster(nx.bpm)) : nx.bpm === st.bpm ? trainAgain(fault) : trainSlower(fault, nx.bpm);
    hfSchedule(line, m.verdict === 'clean', () => (setFgTrain((x) => (x ? { ...x, m: null } : x)), setAgain(true), setTake((t) => t + 1)));
  };
  const std = standardOfSpec(drill.spec);
  // Chords heard by a microphone can't be followed note by note: those items keep the timed take.
  const micChords = micChordsOf(drill);
  const noRubato = noRubatoFor(drill, atTarget || !!round);
  // Siskind's stop-start rubato ballad (Drill.rubatoOnly): always in free time — unless the microphone can't follow its chords.
  const rubatoOnly = !!drill.rubatoOnly && !micChords;
  const stage = stageNow();
  /** A coach take as the strip names it: its stage (free time, quarters) or its tempo in the note value played. */
  const askOfTake = (t: CoachTake): Ask => {
    const st = cStageOf(t);
    return askAt(t.drill, st === 'free' ? null : st === 'quarters' ? QUARTERS_BPM : t.bpm, st === 'quarters' ? { bpm: QUARTERS_BPM, per: 1 } : st ? null : (t.play ?? null));
  };
  // The coach after a take: its line (spoken / shown), then the next take starts by itself — no button (owner 2026-11-21).
  const coachNext = (m: TakeMetrics, xp: number, dl?: { voidLine?: DiagLineT; gradedLine?: DiagLineT }) => {
    if (!coach || !coachRef.current || !cTake) return;
    cXp.current += xp;
    const after = { ...items, ...local.current };
    // §5.3: a void takes the coachAfter void branch (the state held); a graded + line take shows the line for "Not yet"
    // owner 2026-12-05 / L-127 (2026-12-06): a key session says the take's diagnosis in place of "Not yet." inside its one
    // short line (keyCoach ksAfter: the run-away, the octave, the first fault on the staff — `m.mistake`); a diagnosis
    // line from the catalogue is that diagnosis
    const ks = !!coachRef.current.ks;
    const mk = ks && dl?.gradedLine && !dl.voidLine ? { ...m, mistake: { en: dl.gradedLine.en, he: dl.gradedLine.he } } : m;
    const nx0 = coachAfter(coach, coachRef.current, { ...cTake, stage }, mk, after, ds.keyOrder, Date.now(), freeOk, dl?.voidLine ? { line: { en: dl.voidLine.en, he: dl.voidLine.he, ...(dl.voidLine.say ? { say: dl.voidLine.say } : {}), quietHe: true } } : undefined);
    const nx = !ks && dl?.gradedLine && !dl.voidLine ? { ...nx0, line: diagHead(nx0.line, dl.gradedLine) } : nx0;
    // lead rotation (owner 2026-12-12): the session's planned lead, once played, is the key's last lead (synced)
    const ksNow = coachRef.current.ks;
    if (ksNow?.lead && cTake.stageInfo?.rung === ksNow.lead && !cTake.stageInfo.closing) onKeyLead?.(ksNow.lead, Date.now(), cTake.stageInfo.area);
    // build item 6: the session's improvisation closer, once played, counts (every third closer is the unseen stage)
    if (ksNow && cTake.stageInfo?.closer) onCloser?.(sessionStartOf(coachRef.current));
    coachRef.current = nx.state;
    onCoachStep?.(nx.state.step);
    // The limit rule fired (BUILD-PLAN §0.2): "a ceiling for now" on the item — the matrix rests it for a few days.
    if (nx.ceiling) {
      const cur = after[nx.ceiling.itemId];
      if (cur && !coolingDown(cur, localDayOf())) {
        const ns = withCeiling(cur, nx.ceiling.bpm, localDayOf());
        local.current[ns.itemId] = ns;
        onItem?.(ns);
      }
    }
    // SPEC-KEY-SESSION-2 §4.3: the stages passed are saved on their items (per key)
    for (const st of nx.items ?? []) {
      const cur = local.current[st.itemId] ?? items[st.itemId];
      // the stages passed and (SPEC-CLIMB-SYNC §2.4) the ceiling noted or cleared by a challenge
      const ns = cur ? (({ ceil: _c, ...rest }) => ({ ...rest, stages: st.stages, ...(st.ceil ? { ceil: st.ceil } : {}) }))(cur) : st;
      local.current[ns.itemId] = ns;
      onItem?.(ns);
    }
    // SPEC-VARIATION-STEPS §2.6: a step-down return left owed (or paid) is saved on its item, so the next session finds it
    for (const o of nx.owedItems ?? []) {
      const cur = local.current[o.itemId] ?? items[o.itemId];
      if (!cur) continue;
      const { owed: _o, ...rest } = cur;
      const ns: ItemState = o.owed ? { ...rest, owed: o.owed } : rest;
      local.current[ns.itemId] = ns;
      onItem?.(ns);
    }
    // (the last take's strip shows how it went only: read as long as that takes, not the session's sum)
    const read = lineOnScreen(nx.end && !dl?.voidLine && m.verdict === 'clean' ? RUN_LINES.onceMore()[lang] : nx.end && !dl?.voidLine ? missLine(mk)[lang] : nx.line[lang]);
    // (the session's last take too is seen and heard before the end: played run 2026-12-23, the end came at once and Toni was silent)
    setCLine({ line: nx.line, end: false, read, clean: dl?.voidLine ? null : m.verdict === 'clean', ...(nx.end ? { last: true } : {}), ...(nx.showMe ? { showMe: true } : {}), ...(nx.spot !== undefined ? { spot: nx.spot } : {}) });
    if (nx.end) setLastCoachLine(nx.line);
    // the run's place for the day: kept after every take; a run that reached its end has nothing left to continue
    if (nx.end) {
      cEnded.current = true;
      if (resumeKey) clearCoachRun(resumeKey);
    } else {
      cLastTake.current = Date.now();
      persistCoach();
    }
    cSpeech.current?.abort();
    const stop = new AbortController();
    cSpeech.current = stop;
    const t0 = performance.now();
    setCTurned(false);
    cNow.current = () => {
      cSpeech.current?.abort();
      if (cTimer.current) window.clearTimeout(cTimer.current);
      cTimer.current = null;
      setCPaused(false);
      if (nx.end) endAfterLast();
      else if (nx.spot !== undefined) startCoachLoop(nx.spot, nx.spot);
      else coachGo();
    };
    // Owner 2026-12-06 (Q47): ONE spoken line after a take, in English (whatever the screen's language), never silent —
    // its fixed phrases played back to back inside that one utterance (speakTake), then the count-in
    const clean = dl?.voidLine ? null : m.verdict === 'clean';
    // (the last take: how it went; the session's sum is on its closing screen, and a workout's hand-over says what follows)
    const says = nx.end
      ? [...(dl?.voidLine ? (dl.voidLine.say ?? [dl.voidLine.en]) : [clean ? PHRASES.clean.en : `${missLine(mk).en.replace(/[.]$/, '')}.`]), ...(autoEnd ? [] : [PHRASES.done.en])]
      : nx.line.say?.length ? nx.line.say : nx.line.en.split(/(?<=[.!?])\s+/).filter((x) => x.trim());
    const v = verdictSaid(dl?.voidLine ? null : m.verdict);
    const said: TakeVerdict = nx.end ? { ...v, ...(autoEnd ? { last: true } : {}) } : { ...v, ...(nx.rest || nx.spot !== undefined ? {} : saidNextOf(cTake, coachTake(coach, nx.state, { ...items, ...local.current }, ds.keyOrder, freeOk))) };
    const clock = new StartClock({ takeEndedAt: t0, gapMs: nx.spot !== undefined ? HF_REVIEW_MS : HF_REVIEW_MS + 300, read, lineMs: spokenMs('en', says, said), chained: true });
    cClock.current = nx.rest && !nx.end ? null : clock;
    // (ONE-ENGINE item 2: capped, as the shared hands-free loop — a speech that never settles cannot hold the count-in)
    void toniSays('en', { feedback: says }, stop.signal, said)
      // owner 2026-12-23: the line stays until it can be read, from the moment it is painted (the voice's own cut aside)
      .then(() => (clock.lineOver(performance.now()), untilRead(read, stop.signal)))
      .then(() => {
        if (stop.signal.aborted) return;
        if (nx.end) {
          cTimer.current = window.setTimeout(endAfterLast, afterLineGapMs({ gapMs: HF_REVIEW_MS, takeEndedAt: t0, now: performance.now(), hadLine: true }));
          return;
        }
        setCTurned(true);
        // §9.2a fatigue: a short-break suggestion — the coach pauses here; Resume (the bar's play button) counts in
        if (nx.rest) {
          setCPaused(true);
          return;
        }
        // §9.2a the same bar twice (S-129): the spot fix the line names is played — that bar looped at about −10 % until
        // 2 clean passes, then the session carries on (hands-free; the loop's own button leaves it sooner)
        if (nx.spot !== undefined) {
          const sb = nx.spot;
          cTimer.current = window.setTimeout(() => startCoachLoop(sb, sb), afterLineGapMs({ gapMs: HF_REVIEW_MS, takeEndedAt: t0, now: performance.now(), hadLine: says.length > 0 }));
          return;
        }
        // The result stays on the score a moment (at least ~1.8 s), then the next take counts in.
        cTimer.current = window.setTimeout(() => coachGo(), afterLineGapMs({ gapMs: HF_REVIEW_MS + 300, takeEndedAt: t0, now: performance.now(), hadLine: says.length > 0 }));
      });
  };
  /** The last take's result was read: the session's closing screen (in a workout the next block follows it by itself). */
  const endAfterLast = () => {
    cTimer.current = null;
    setCPaused(false);
    setCLine((l) => (l?.last ? { ...l, end: true } : l));
  };
  /** What the coach asks after a take, for the spoken line: the same take again or another one, and its tempo when it is news. */
  const saidNextOf = (now: CoachTake, raw: CoachTake): Pick<TakeVerdict, 'next'> => {
    const [a, b] = [askOfTake({ ...now, stage }), askOfTake(withOwn(raw))];
    const again = a.id === b.id;
    // (the same exercise in another note value, ♩60 after ♩60: "Shorter notes" on the screen, never "Faster")
    const value = again && !!a.pace && !!b.pace && a.pace !== b.pace && (b.pace - a.pace) * ((b.bpm ?? 0) - (a.bpm ?? 0)) <= 0;
    return { next: { again, ...(value ? { value: true as const } : {}), ...(!again && now.level.id === raw.level.id ? { more: true as const } : {}), ...(again && a.bpm === b.bpm && a.pace === b.pace ? {} : { bpm: b.bpm, ...(again && a.unit === b.unit ? { from: a.bpm } : {}) }) } };
  };
  /** S-100 / S-129: the coach steps aside into the loop (bars `from`…`to` of the take, about −10 %); its timer and voice
   *  stop until the loop ends (exitLoop resumes the session). */
  const startCoachLoop = (from: number, to: number) => {
    setCPaused(true);
    if (cTimer.current) window.clearTimeout(cTimer.current);
    cTimer.current = null;
    cSpeech.current?.abort();
    setLoop({ from, to, passes: 0, takes: 0 });
    setLoopRes(null);
    setAgain(true);
    setTake((k) => k + 1);
  };
  const coachGo = () => {
    if (!coach || !coachRef.current) return;
    cTimer.current = null;
    // SPEC-FINGERING §8.2: the next count-in waits until the report window closes or is answered
    if (fgHold.current.open) {
      fgHold.current.pending = coachGo;
      return;
    }
    const t0 = coachTake(coach, coachRef.current, { ...items, ...local.current }, ds.keyOrder, freeOk);
    cRaw.current = t0;
    const t = withOwn(afterVoid.current === t0.drill.itemId ? { ...t0, afterVoid: true } : t0);
    setCTake(t);
    setBpm(t.bpm);
    setRes(null);
    setStageRes(null);
    setCLine(null);
    setLive(null);
    // SPEC-PRESENTATION-MODES §7.2 / §8: an ear take plays its prompt once before the count-in; a diagram take is shown
    // once (the item's first diagram take in the session, or after a miss), even when the coach planned no demo
    const demo = ((t.demo && !demoHeardRecently(t.drill.itemId)) || autoDemoOf(t.drill, modeOfTake(t.drill, t.bpm))) && hearable(t.drill);
    setCDemo(demo);
    setAgain(!demo);
    setTake((k) => k + 1);
  };
  /** The reading look's "Too hard, next": the list's next item; a session's own next one (none open: no such action). */
  const lookSkip: LookCtx = { fingers: ds.showFingering, ...(!freshReadingTake(drill)
    ? {}
    : coach
      ? (() => {
          const next = coachRef.current ? coachSkip(coach, coachRef.current, { ...items, ...local.current }, ds.keyOrder) : null;
          return next ? { onSkip: () => ((coachRef.current = next), coachGo()) } : {};
        })()
      : { onSkip: () => go(i + 1, true) }) };
  // SPEC-KEY-SESSION-2 §3: a key-session take is played at its own note value (quarters below 2 notes a second, triplet
  // eighths on the speed stage) and ♩; the item's ladder still records its own tempo (`bpm`)
  // (owner 2026-12-18: ONE note-value rule - a list run's take is shown in the card's note value too, stages.ts takePlay)
  const listPlay = coach ? undefined : takePlay(drill, bpm);
  const ksPlay = stage ? null : coach ? cTake?.play ?? null : listPlay ?? null;
  const takeDrill = ksPlay ? subDrill(drill, ksPlay.per) : stage === 'quarters' ? quartersDrill(drill) : drill;
  const playBpm = ksPlay ? ksPlay.bpm : stage === 'quarters' ? QUARTERS_BPM : bpm;
  // The take's brief: the coach's step (its level), or the run's item; by ear while its notation is hidden.
  if (briefPrev.current.id !== drill.itemId) briefPrev.current = { id: drill.itemId, prev: playedSpec.current };
  if (diagPrev.current.id !== drill.itemId) diagPrev.current = { id: drill.itemId, prev: playedFull.current };
  // a round step: the header carries "Check 1 of 4"; the brief names only the exercise (no step label twice)
  const unstep = (t: string) => (round?.label && t.startsWith(`${round.label} · `) ? t.slice(round.label.length + 3) : t);
  const briefDrill = round ? { ...drill, title: { en: unstep(drill.title.en), he: unstep(drill.title.he) } } : drill;
  // SPEC-LH-FOUNDATIONS v0.2 §14.5: the steps this one needs that are not yet clean (piano: the coach's step, or the item's)
  const needsFor = (): { en: string; he: string } | null => {
    // (the NEEDS table holds piano steps only: another instrument's step has no line)
    const id = coach && cTake ? cTake.level.id : stepOfItem(drill.spec);
    const kl = knownLearner(items, knownLevelsNow(items));
    return id ? needsLine(id, (n) => !needLevel(n) || known({ kind: 'step', id: n }, kl).known) : null;
  };
  const briefFor = (): BriefProp => gate.prop(taskBriefOf(briefDrill, { needs: needsFor(), prev: briefPrev.current.prev, ...(coach && cTake ? { level: cTake.level.id } : {}), ...(coach && cTake?.stageInfo ? { stage: { code: cTake.stageInfo.code, what: cTake.stageInfo.brief } } : {}), ...(ksPlay ? { per: ksPlay.per, why: startLine(coachRef.current?.ks?.startWhy, ksPlay.per) } : {}), ...(round?.note ? { why: round.note } : {}), bpm: playBpm, free: stage === 'free', ...(shownIds.has(drill.itemId) ? {} : briefModeOf(mode, fade)) }));
  /** Review 28a65dab B1/S3: while Toni says the session's brief, its text stays on screen (also when the line is read,
   *  not heard), and Ready/Play stops the speech cleanly — the take started by hand is the only count-in. */
  const coachBriefFor = (): BriefProp => {
    const b = briefFor();
    if (!cBriefing) return b;
    return { ...b, open: true, noAuto: true, onReady: () => (cSpeech.current?.abort(), b.onReady?.()) };
  };
  /** The staff as the take's mode allows: in full, its rhythm (an item closed here) or nothing (memory); Show notes opens it. */
  const fadedOn = !shownNow && fade !== 'full';
  // the result's Show me / Listen first (§6.1) stay off where hearing the model spoils a measured channel (a faded staff, by
  // ear, a sight take); Listen BEFORE a take is the aids' rule below (owner 2026-12-22: always offered, its cost said)
  const noHear = fadedOn || mode === 'ear' || READ_FAMILIES.has(String(drill.spec.family)) || defaultChannel(drill, stateOf(drill).takes ? stateOf(drill) : undefined) === 'page-sight';
  /** Listen before the take (drills/takeAids.ts): offered in every mode but the ear card (its Hear again), its cost said by it. */
  const listenAid = { hear: !!aids?.listen, hearCost: aids?.listenCosts, onHear: () => (lookNow(drill), fadedOn || mode === 'memory' ? showNotes() : undefined) };
  const faded = (full: React.ReactNode, o: { result?: boolean; clean?: boolean; autoListen?: boolean } = {}) =>
    fade !== 'full' ? (
      <FadedScore drill={drill} fade={fade} shown={shownNow} onShow={showNotes} beat={beat} lang={lang} full={full} rhythm={<DrillScore drill={rhythmDrill(takeDrill)} ds={ds} beat={beat} lang={lang} bpm={bpm} cue={counting} rhythmOnly />} result={o.result} />
    ) : (
      full
    );
  // Practice or calm (§4.1): live marks while the item is learned (free / quarters steps, its first clean takes at tempo).
  /** §6.1: Show me / Listen first on the result — not where hearing the model spoils a measured channel (noHear: faded
   *  notation, a sight take; the level test has its own screen). A/B on MIDI, the intended version on the mic. */
  const resLine = res ? (res.m.notesShown ? notesLine(drill, harmonyItemOf(drill, ds.keyOrder)) : shownLine({ diag: res.m.diag, ms: 0 })) : null;
  const resMidi = (res?.m.src ?? inputSource(drill).src) === 'midi';
  const showOffer = !!cLine?.showMe || runShowAt === take;
  const onShow = res && (resLine || showOffer) && !noHear && hearable(takeDrill)
    ? async (signal: AbortSignal, onPart: (p: 'a' | 'b' | null) => void) => {
        lookNow(drill);
        // the coach waits while it plays; S-110 (owner 2026-12-08): then it returns to the take by itself — the next take
        // counts in as planned (after a reset: the same item at the last clean tempo), its demo not played again
        const wasPaused = cPaused;
        if (coach) {
          setCPaused(true);
          if (cTimer.current) window.clearTimeout(cTimer.current);
          cTimer.current = null;
          cSpeech.current?.abort();
        }
        await showMe({ played: resMidi ? (res.played ?? null) : null, drill: takeDrill, bpm: playBpm, signal, onBeat: setBeat, onPart: (p) => (setShowing(p === 'b'), onPart(p)) });
        rememberDemo(drill.itemId);
        if (coach && !wasPaused && !cEnded.current && !cStopped.current) {
          setCPaused(false);
          coachGo();
        } else if (!coach && !hf && !signal.aborted) {
          // a list run: back to the same take (as Again)
          setRes(null);
          setAgain(true);
          setTake((t) => t + 1);
        }
      }
    : undefined;
  // while the hands-free bar shows the line, the review keeps only its Show me (the line once on screen)
  const diagLineEl = res && (resLine || showOffer) ? <DiagLine line={resLine ?? { en: 'Back to your last clean tempo.', he: 'חוזרים לטמפו הנקי האחרון.' }} lang={lang} onShow={onShow} ab={resMidi} bare listenFirst={!voidsLeft(drill.itemId)} /> : null;
  const liveOn = liveMarksOn(ds.liveMarks, { learningStep: stage !== null, cleanTakes: stateOf(drill).passLog?.length ?? (stateOf(drill).cleanBpm > 0 ? 2 : 0) });
  const stageDone = (m: TakeMetrics, st: RubatoStage, p: PlayedNote[] = []) => {
    playedSpec.current = drill.spec;
    // A rubato-only item: the free take is the take (it counts; its target is its start tempo, off the ladder).
    if (rubatoOnly) {
      // M4: as before for the take ([] notes); the notes reach the diagnosis only
      const r = rubatoOnlyDone(m, bpm, p);
      return done(r.m, r.played, undefined, r.diagPlayed);
    }
    // SPEC-DIAGNOSTIC-FEEDBACK Phase 1a (shadow): a free / quarters stage take is diagnosed too (its rhythm only when timed,
    // in quarters); the record is a DiagTrace (stage takes keep no take trace)
    const sdg = diagTake(drill, takeDrill, m, p, { site: 'stage', clickBpm: st === 'quarters' ? QUARTERS_BPM : m.bpm, timed: st === 'quarters' });
    playedFull.current = drill.spec;
    if (sdg && (sdg.wv || sdg.wvN)) {
      const rec = diagRec(drill, sdg, 'stage', m.src ?? inputSource(drill).src);
      const da = diagAskOf(sdg, { rec }, drill.sung || isDrumDrill(drill) ? undefined : p);
      if (da) diagOpen(da);
      else void recordDiagTrace(rec);
    }
    const before = stateOf(drill);
    let next = oneFree ? before : withStageTake(before, st, m);
    // SPEC-SCALE-SWITCHING §4.2: a free / quarters stage take (oneFree included) draws the next line (the other of the two
    // places that advance vyN; stage takes never reach applyTake)
    next = withStageVary(next, drill.spec);
    // The coach's shorter rubato for a further key (coach.ts coachStage): one clean free take, then its tempo.
    // Past the basics (coach.ts skilledFree): the one free take of a new item finishes its rubato too.
    if (coach && cTake && st === 'free' && m.verdict === 'clean' && rubatoStage(next, drill) && ((coachRef.current?.skilled && !coachRef.current.ks) || !coachStage(cTake.level, cTake.spec, drill, { ...items, ...local.current, [drill.itemId]: next }, ds.keyOrder))) next = rubatoDoneByCoach(next, drill);
    local.current[drill.itemId] = next;
    count.current.takes++;
    // S-151: a free / quarters stage take counts in the summary's minutes, takes and accuracy (untimed: no tempo mark)
    if (coach) {
      const src = m.src ?? inputSource(drill).src;
      cSum.current.push({ at: new Date().toISOString(), durMs: drillTakeMs(drill, st === 'quarters' ? QUARTERS_BPM : drill.startBpm), src, unit: drill.itemId, tempo: 0, clean: m.verdict === 'clean', ...(m.verdict === 'almost' ? { almost: true } : {}), acc: src === 'mic' ? null : m.accuracy, title: { en: shortTitle(drill.title.en), he: shortTitle(drill.title.he) }, before: before.cleanBpm, ...(m.verdict !== 'clean' ? { why: missLine(m) } : {}) });
    }
    // Measured practice: it shows on the profile and earns a little XP, but no rating events (no tempo was measured).
    if (st === 'quarters') void recordTakeAnalysis(takeDrill, m, QUARTERS_BPM, own).catch(() => {});
    setBandTip(onTake(next, [], halfTakeXp(m), takeInfo(drill, { ...m, bpm: st === 'quarters' ? QUARTERS_BPM : 0 }, { stage: st === 'free' ? 'rubato' : 'slow', status: itemStatus(before.takes ? before : undefined, drill.startBpm, itemTargetBpm(drill)), tier: itemTier(drill) })) || null);
    setOneFree(false);
    // owner 2026-12-05: a timed (quarters) stage take is marked and named like any take
    const sSpots = st === 'quarters' ? readSpots(m, p, QUARTERS_BPM) : null;
    const smLine = withMistake(m, sSpots, QUARTERS_BPM);
    setStageRes({ m: withDiag(m, sdg), stage: st, ...(sSpots ? { shown: shownResult(withDiag(smLine, sdg), sSpots) } : {}) });
    if (coach) coachNext(smLine, halfTakeXp(m));
    else if (hfOn) {
      const redo = () => (setStageRes(null), setAgain(true), setTake((t) => t + 1));
      if (m.verdict === 'clean') {
        hfMiss.current = 0;
        const ns = rubatoStage(next, drill);
        const line = ns === null ? RUN_LINES.nowAtTempo(askedBpm(drill, bpm)) : ns === 'quarters' ? RUN_LINES.nowQuarters() : RUN_LINES.onceMoreFree();
        return hfSchedule(line, true, redo, { next: { again: true, ...(ns === null ? { bpm: askedBpm(drill, bpm) } : {}) } });
      }
      const n = ++hfMiss.current;
      const ml = missLine(smLine);
      const almost = m.verdict === 'almost';
      if (n < 3) return hfSchedule(RUN_LINES.noRush(ml), false, redo, { almost, next: { again: true } });
      // the move-on of a free stage too (staff part 3: sight-reading hands-free): a fresh item at the end of its list goes
      // on with another passage by itself (listTail), never "that is the list" and a Play click
      const { tail: stageTail, passage: stagePassage, same } = listTail(queue[i + 1]?.title, isFreshCall(drill.spec), !!queue[i + 1] || drawsAnew(drill, generate));
      return hfSchedule(same ? RUN_LINES.noRush(ml) : RUN_LINES.comeBack(stageTail), false, stagePassage ? () => ((hfMiss.current = 0), redo()) : () => go(i + 1, true), { almost, ...saidGoOn(queue[i + 1], stagePassage, same) });
    }
  };
  // Piano fingering on the score: the review's "Other fingering?" and (the switch on) the next-key finger.
  const pianoFingered = !isGuitarDrill(drill) && !isDrumDrill(drill) && !drill.sung && hasFingering(drill);
  const freeN = Math.min(RUBATO_CLEAN, (stateOf(drill).rubato?.free ?? 0) + 1);
  const he = lang === 'he';
  // SPEC-SIGHT-READING-LADDER §4 stage a (a reading item in free time): read it through, no click
  const readA = rubatoOnly && drill.spec.stage === 'a';
  const stageTx = readA ? (he ? 'בלי קליק — קוראים ברצף, בקצב שלכם' : 'No click — read it through at your own pace') : rubatoOnly ? (he ? 'רובאטו: אקורד, עצירה, ואז המנגינה — בלי קצב' : 'Rubato: a chord, a stop, then the melody — no pulse') : stage === 'free' ? (he ? `בלי קצב — הצלילים בלבד (${freeN}/${RUBATO_CLEAN})` : `Free time — the notes only (${freeN}/${RUBATO_CLEAN})`) : stage === 'quarters' ? (he ? `ברבעים, ${tempoMark(60, 'he')} — צליל על כל פעמה` : 'In quarters, ♩60 — a note on every beat') : null;
  // ── The result strip (owner-approved 2026-12-23): what is asked next, read from the take that will start; how it starts ──
  const resInput: ResultInput = drill.sung || inputSource(drill).src === 'mic' ? 'mic' : isDrumDrill(drill) ? 'drums' : isGuitarDrill(drill) ? 'strings' : 'keys';
  const askAt = (d: Drill, at: number | null, play?: { bpm: number; per: number } | null): Ask => ({ id: d.itemId, title: { en: shortTitle(d.title.en), he: shortTitle(d.title.he) }, hand: d.spec.hands ?? null, bpm: d.untimed ? null : (play?.bpm ?? at), unit: d.pulse === 8 ? '♪' : '♩', ...(at !== null ? { pace: play ? play.bpm * play.per : at * npbOf(d) } : {}) });
  /** A list run's take of `d` as its next one would start: its free or quarters stage, else its tempo (in the note value played). */
  const listAsk = (d: Drill, at: number): Ask => {
    const st = noRubatoFor(d, atTarget || !!round) ? null : rubatoStage(stateOf(d), d);
    return st === 'free' || (d.rubatoOnly && !micChordsOf(d)) ? askAt(d, null) : st === 'quarters' ? askAt(d, QUARTERS_BPM, { bpm: QUARTERS_BPM, per: 1 }) : askAt(d, at, takePlay(d, at));
  };
  /** The list run's take just played, and the one after it. */
  const listNext = (): NextAsk | null => {
    if (round || fgTrain) return null;
    const cur: Ask = stageRes || drill.rubatoOnly ? askAt(drill, stageRes?.stage === 'quarters' ? QUARTERS_BPM : null, stageRes?.stage === 'quarters' ? { bpm: QUARTERS_BPM, per: 1 } : null) : askAt(drill, Math.round(res?.m.bpm || bpm), takePlay(drill, Math.round(res?.m.bpm || bpm)));
    // (the run says its next tempo with the line when the same item comes again; none said: the list goes on)
    const same = !!hf && (res ? !!res.voided || hf.bpm !== undefined : stageRes ? stageRes.m.verdict === 'clean' || hfMiss.current < 3 : true);
    if (same) return nextAsk(cur, listAsk(drill, hf!.bpm ?? bpm), { passage: !res?.voided && anewNext });
    if (res?.voided) return nextAsk(cur, listAsk(drill, bpm));
    const d2 = queue[i + 1];
    return d2 ? nextAsk(cur, listAsk(d2, bpmOf(d2))) : null;
  };
  /** Hands-free: the next take by itself with its countdown, or held by Pause. Null: the result waits for the learner. */
  const hfFlow = (): ResultNext | null => (hf ? { ask: hf.last ? ON_WITH_WORKOUT : listNext(), how: hfPaused ? 'paused' : 'auto', input: fgAsk ? 'mic' : resInput, onGo: hfGo, clock: hfClock } : null);
  /** What the coach's line says beyond the strip's own words. */
  const restOf = (l: { en: string; he: string } | null | undefined, m: TakeMetrics | null | undefined): string | null => (l ? leftOver(l[lang], lang, [m ? missLine(m)[lang] : null, resLine?.[lang]]) : null);
  /** The take's line on top while its result shows: what was played, the tempo, Pause in its place. */
  const resultTop = (at: number | null) => (
    <TakeTop
      sig={<ExerciseSignature sig={takeSigOf(drill)} lang={lang} size="take" />}
      what={drill.title[lang]}
      bpm={at}
      target={at ? itemTargetBpm(drill) : null}
      unit={drill.pulse === 8 ? '♪' : '♩'}
      toggle={hf ? <TakeToggle paused={hfPaused} lang={lang} onToggle={hfToggle}/> : undefined}
      data-take-line="hf"
    />
  );
  // Loop the spot / Slower (S-100, S-129): ONE view for the list run and the hands-free coach — the bars picked (or the
  // whole item) at about −10 % (slice.ts loopBpm) until 2 clean passes. Loop takes are practice: they never move the
  // item's ladder or level. In the coach they flow by themselves and end back in the session.
  const exitLoop = () => {
    if (loopTimer.current) window.clearTimeout(loopTimer.current);
    loopTimer.current = null;
    setLoop(null);
    setLoopRes(null);
    if (coach && cTake) {
      setCPaused(false);
      coachGo();
      return;
    }
    setRes(null);
    setAgain(false);
    setTake((t) => t + 1);
  };
  exitLoopRef.current = exitLoop;
  const loopSrc = coach ? takeDrill : drill;
  const loopEl = loop
    ? (() => {
        const ld = sliceDrill(loopSrc, loop.from, loop.to);
        const lb = loopBpm(coach ? playBpm : bpm, npbOf(loopSrc), drill.startBpm);
        const label = loop.from === loop.to ? `${loop.from + 1}` : `${loop.from + 1}–${loop.to + 1}`;
        const whole = coach ? (he ? 'חזרה לסשן' : 'Back to the session') : he ? 'כל התרגיל' : 'Whole item';
        const passed = loop.passes >= LOOP_PASSES;
        const nextTx = passed ? (he ? `${LOOP_PASSES} נקיים — בחזרה לכל התרגיל` : `${LOOP_PASSES} clean — back to the whole item`) : he ? `נקי ${loop.passes}/${LOOP_PASSES} ב־${tempoMark(lb, 'he', ' ')}` : `Clean ${loop.passes}/${LOOP_PASSES} at ♩ ${lb}`;
        return (
          <div className={`drill-run ${TF} ${TF_KEEP}`} data-drill={drill.itemId} data-loop={label} data-loop-passes={loop.passes} {...(coach ? { 'data-coach-loop-run': '1' } : {})}>
            <p className="loop-bar" data-loop-bar="1">
              <b>{he ? 'לולאה' : 'Loop'}</b>
              <span>
                {loop.from === loop.to ? (he ? 'תיבה' : 'bar') : he ? 'תיבות' : 'bars'} <bdi dir="ltr">{label}</bdi> · <bdi dir="ltr">♩ {lb}</bdi>
              </span>
              <span className="loop-passes" aria-label={he ? `${loop.passes} מתוך ${LOOP_PASSES} נקיים` : `${loop.passes} of ${LOOP_PASSES} clean`}>
                {Array.from({ length: LOOP_PASSES }, (_, k) => (
                  <i key={k} className={k < loop.passes ? 'on' : ''} />
                ))}
              </span>
              <Button size="sm" variant="ghost" onClick={exitLoop} data-loop-exit="1">
                {whole}
              </Button>
            </p>
            <DrillScore drill={ld} ds={ds} result={loopRes} beat={loopRes ? -1 : beat} lang={lang} bpm={lb} live={loopRes ? null : live} cue={!loopRes && counting} />
            {!loopRes && (
              <DrillTake
                stops={stopsBeside}
                key={`loop:${loop.from}-${loop.to}:${take}`}
                autoStart={again}
                drill={ld}
                bpm={lb}
                lang={lang}
                cal={cal}
                onDone={(m) => (setBeat(-1), setLoopRes(m), setLoop((l) => (l ? { ...l, passes: l.passes + (m.verdict === 'clean' ? 1 : 0), takes: (l.takes ?? 0) + 1 } : l)))}
                onBeat={setBeat}
                drumsOk={headphones}
                onDrums={onHeadphones}
                kit={kit}
                liveMarks={ds.liveMarks !== 'never'}
                onLive={setLive}
                onCount={setCounting}
              />
            )}
            {loopRes && (
              <TakeReview drill={ld} cal={cal}
                m={loopRes}
                lang={lang}
                note={nextTx.replace(/^(נקי|Clean) (?=\d)/, '')}
                input={resInput}
                data-loop-line="1"
                {...(coach
                  ? { flow: { ask: null, how: 'auto' as const, input: resInput, onGo: () => loopNext.current(), clock: (now: number) => loopClock.current?.left(now) ?? null } }
                  : { onAgain: () => (setLoopRes(null), setAgain(true), setTake((t) => t + 1)), onNext: exitLoop, nextLabel: whole })}
              />
            )}
          </div>
        );
      })()
    : null;
  if (coach && cTake) {
    if (loopEl) return loopEl;
    const cs = coachRef.current!;
    const ksInfo = cs.ks ? cTake.stageInfo : undefined;
    // owner 2026-11-27: "step 1 of 1" said nothing in a one-step session (a teacher's assignment) — the clock below says it
    const place = planPlace(cs);
    const stepTx = ksInfo ? `${ksInfo.title[lang]} · ${ksInfo.name[lang]}` : !place ? '' : countLabel(place.at, place.of, lang);
    /** Where the session stands (the next take's step and tempo): the same after a stop and a resume (e2e). */
    const atTx = `${cs.step}:${cs.keyIdx}:${cs.spec}:${cs.ks ? `${cs.ks.nps.toFixed(3)}:${cs.ks.per}:${cs.ks.passed.length}` : `${cs.up}:${cs.slower}`}`;
    // Owner 2026-12-10 (jump between axes): only between takes — never while a take counts in or is played; the session
    // left is saved where it stopped (after its last take) before the other one opens
    const switchOk = (!!res || !!stageRes || cPaused) && !counting && beat < 0 && !cBriefing;
    const leaveFor = (go: () => void) => {
      if (cTimer.current) window.clearTimeout(cTimer.current);
      cTimer.current = null;
      cSpeech.current?.abort();
      persistCoach();
      go();
    };
    const backEl = backTo ? (
      <Chip className="coach-back-to" disabled={cStarted && !switchOk} onClick={() => leaveFor(backTo.go)} title={plainText(backTo.label[lang])} data-coach-back-to="1">
        <Icon k="back" size={14} />
        {(() => {
          // the verb ("Back to", "חזרה ל־") apart from the place: a narrow phone keeps the chevron and the place only, so
          // the chip and the jump share one row (the full words stay the tooltip)
          const m = /^(Back to |חזרה ל־?)([\s\S]*)$/.exec(backTo.label[lang]);
          return m ? (
            <span>
              <span className="cb-verb">{m[1]}</span>
              <BidiText text={m[2]} />
            </span>
          ) : (
            <span><BidiText text={backTo.label[lang]} /></span>
          );
        })()}
      </Chip>
    ) : null;
    const jumpEl =
      jump && jump.can(cTake) ? (
        <Chip className="coach-jump" disabled={!switchOk} onClick={() => leaveFor(() => jump.go(cTake))} label={jump.label[lang]} title={jump.label[lang]} data-coach-jump={jump.kind}>
          <span><BidiText text={jump.short(cTake)[lang]} /></span>
        </Chip>
      ) : null;
    const endNow = () => {
      if (cTimer.current) window.clearTimeout(cTimer.current);
      cSpeech.current?.abort();
      // stopped by the player: the run stays kept for the day as saved after the last take (opening it again continues there)
      cStopped.current = true;
      setCLine({ line: coachSummary(coach, cs, { he: '', en: '' }), end: true, clean: true });
      setLastCoachLine(coachSummary(coach, cs, { he: '', en: '' }));
    };
    // SPEC-SESSION-FRAME chunk 3: the drills adapter in the one frame — By key = the key's ladder (sub-areas × hands), By
    // topic = the current level (specs × keys); the same chart, map and "left" at the session's ENTRY and its EXIT
    const frameOf = (mode: 'entry' | 'exit') => {
      const all = { ...items, ...local.current };
      const kr = { pc: drillKeyOf(cTake.drill), minor: drillMinorOf(cTake.drill) };
      const lvl = coach.levels.find((l) => l.id === cs.steps[cs.step]) ?? cTake.level;
      const grid = cs.ks ? keyCells(coach) : topicCells(lvl);
      const title = cs.ks ? keyTitle(kr.pc, kr.minor) : coach.title;
      const scope = { en: `${title.en} at level target`, he: `${title.he} ביעד הרמה` };
      const focus = cFocus.current ?? (cSum.current[0] ? [cSum.current[0].unit] : [cTake.drill.itemId]);
      return drillFrame({ module: cs.ks ? 'key' : 'topic', mode, title, scope, grid, items: all, now: Date.now(), takes: cSum.current, since: sessionStartOf(cs), plan: mode === 'entry' ? entryPlan(all) : null, focus, noGoals: !!cs.ks && !!coach.keyRound });
    };
    /** ENTRY's lead: By key = the session's lead exercise (it rotates, owner 2026-12-12), how many follow and the
     *  session's length, with the numbered steps under it (owner Q5 2026-12-14); By topic = the first item and its level
     *  tempo, and where the session stands. */
    const entryPlan = (all: Record<string, ItemState>): { text: { en: string; he: string }; brief: { en: string; he: string }; steps?: { en: string; he: string }[] } => {
      if (cs.ks) return keyPlanLead(ksPlan(coach, cs, all), withDraw(cTake.drill).title);
      const head = (x: string) => x.split(' · ')[0];
      const tgt = itemTargetBpm(cTake.drill);
      const warm = cTake.kind === 'warmup';
      const lvTitle = cTake.level.title;
      const step = !place ? null : { en: countLabel(place.at, place.of, 'en'), he: countLabel(place.at, place.of, 'he') };
      return {
        text: { en: `${warm ? 'Warm-up: ' : ''}${head(withDraw(cTake.drill).title.en)} · to ♩${tgt}`, he: `${warm ? 'חימום: ' : ''}${head(withDraw(cTake.drill).title.he)} · עד ♩${tgt}` },
        brief: { en: [step?.en, lvTitle.en].filter(Boolean).join(' · '), he: [step?.he, lvTitle.he].filter(Boolean).join(' · ') },
      };
    };
    // The session's end: the frame's EXIT (today's point on the same chart, the map's moved cells); the coach's own line,
    // the tendency and the debrief behind "Details" (§5 item 3); the key round's filled chips and the level bar under it
    if (cLine?.end) {
      const st = sessionTendency(cTraces.current);
      // SPEC-CROSS-MODULE-CREDIT §4: the session's off-plan note is shown once; the next session is a new sitting
      const done = () => (endSitting('drills'), onEnd(count.current.takes, count.current.clean));
      return (
        <SessionFrame
          mode="exit"
          frame={frameOf('exit')}
          lang={lang}
          onBack={done}
          onDone={done}
          offPlan={<SessionOffNote module="drills" lang={lang} show={noteAudience()} />}
          data={{ 'data-coach-end': '1', 'data-coach-xp': String(cXp.current) }}
          doneData={{ 'data-coach-back': '1' }}
          extra={
            <>
              {/* B8 (SPEC-PRACTICE-BY-SUBAREA §3.8): the key round's chips this session filled, and "counts for Level N+1" */}
              {cs.ks && coach.keyRound && cs.takes > 0 && <KeyExit course={drillCourseOf(ds.instrument) as CourseId} fam={coach} items={{ ...items, ...local.current }} stamp={cLine} lang={lang} keyRef={{ pc: drillKeyOf(cTake.drill), minor: drillMinorOf(cTake.drill) }} minutes={Math.round(cs.minutes ?? KS_MINUTES)} since={sessionStartOf(cs)} />}
              {/* owner 2026-12-12 (docs/mock-level-progress.html): what this session advanced toward the next level; By
                  key: the line here, the course bar and "By area" behind Details (owner Q6 2026-12-14) */}
              {!autoEnd && cs.takes > 0 && <DrillExitBar course={drillCourseOf(ds.instrument) as CourseId} items={{ ...items, ...local.current }} stamp={cLine} lang={lang} sub={cs.ks ? null : mainSubOf(coach)} inKey={cs.ks ? { pc: drillKeyOf(cTake.drill), minor: drillMinorOf(cTake.drill) } : null} since={sessionStartOf(cs)} part={cs.ks ? 'line' : 'all'} />}
              {revEl}
              {autoEnd && !cStopped.current && (
                <p className="muted sf-note" data-coach-auto="1">
                  {he ? 'האימון של היום ממשיך מיד…' : "Today's session goes on in a moment…"}
                </p>
              )}
            </>
          }
          details={
            cs.takes > 0 ? (
              <>
                {!autoEnd && cs.ks && <DrillExitBar course={drillCourseOf(ds.instrument) as CourseId} items={{ ...items, ...local.current }} stamp={cLine} lang={lang} inKey={{ pc: drillKeyOf(cTake.drill), minor: drillMinorOf(cTake.drill) }} since={sessionStartOf(cs)} part="cards" />}
                <p className="coach-end-line" data-coach-end-line="1">
                  <BidiText text={cLine.line[lang].trim()} />
                </p>
                {/* SPEC-PRACTICE-INTELLIGENCE §4.3 (P1): the strongest tendency over ≥ 10 takes, or "nothing consistent" */}
                {st.enough && (
                  <p className="coach-tendency" data-coach-tendency={st.top?.cell ?? 'none'}>
                    {(st.top?.line ?? NOTHING)[lang]}
                  </p>
                )}
                {coachRef.current && <CoachDebrief lang={lang} c={coachRef.current} fam={coachFamOf(coach, coachRef.current)} tier={getGradeTier()} />}
              </>
            ) : null
          }
        />
      );
    }
    // Before the first take: the one press (or any note) that starts the session — it is the session's brief, and it
    // opens the sound. A run stopped earlier today continues where it stopped (owner 2026-11-25), its time left named.
    if (!cStarted) {
      const leftMin = saved0 && cs.minutes ? Math.max(1, Math.round((cs.minutes * 60_000 - Math.max(0, saved0.savedAt - saved0.state.startedAt)) / 60_000)) : null;
      const startSession = () => lessonGate1(cTake.drill, startNow, () => undefined);
      const startNow = () => {
          void piano.unlock();
          tts.unlock();
          // a resumed run: the time on the intro is not counted either (its clocks move on to now)
          if (saved0) coachRef.current = resumedState(saved0, Date.now(), { warmUp: !!autoEnd, lastSounding: lastSoundingOf(drillCourseOf(ds.instrument) as CourseId) });
          setCStarted(true);
          // the frame's ENTRY: the item the plan starts on (EXIT's goal row answers it)
          cFocus.current = [cTake.drill.itemId];
          // the intro named the first take: it counts as its brief
          const kind0 = taskKindOf(cTake.drill, { level: cTake.level.id, ...(cTake.stageInfo ? { stage: { code: cTake.stageInfo.code, what: cTake.stageInfo.brief } } : {}), ...briefModeOf(modeOfTake(cTake.drill, cTake.bpm), fadeOf(cTake.drill, modeOfTake(cTake.drill, cTake.bpm), cTake.bpm)) });
          // FIXES-FROM-PRACTICE 18: briefed minutes ago (a run the daily session opened again for the same exercise):
          // not read out again. A run the player opened (a key, a family, a level) is a session start: its brief is
          // always said (owner 2026-12-05, "brief before task": Toni gave no instructions and the click started)
          const briefedAlready = !!autoEnd && recalledBriefs().seen.has(kind0);
          gate.seen(kind0);
          // FIXES-FROM-PRACTICE 18: a demo heard minutes ago (the same exercise, a run opened again) is not replayed
          const demo = ((cTake.demo && !demoHeardRecently(cTake.drill.itemId)) || autoDemoOf(cTake.drill, modeOfTake(cTake.drill, cTake.bpm))) && hearable(cTake.drill);
          const go1 = () => {
            // owner 2026-12-11: the session's first take goes through the one resolver too (the learner's own tempo
            // was ignored until the second take)
            if (cTake && !cTake.own && coachRef.current) {
              cRaw.current = cTake;
              const t = withOwn(cTake);
              if (t !== cTake) (setCTake(t), setBpm(t.bpm));
            }
            setCDemo(demo);
            setAgain(!demo);
            setTake((k) => k + 1);
          };
          // fix list 2026-12-02 item 9 (owner: "an exercise often starts with no speech"): the session's brief is
          // spoken on Start, as every later change of task is in the coach's line; the first take (its demo or its
          // count-in) waits for it. Reading mode: it starts at once.
          // Owner 2026-12-05: the brief was skipped whenever the voice had not finished loading at the press
          // (`speaking` is false until then) — the click started at once. A wanted voice is waited for (speak()
          // waits a moment for a loading voice, and reads the line when none comes); the count-in holds meanwhile.
          cSpeech.current?.abort();
          if (!tts.wantsVoice('en') || briefedAlready) return go1();
          const sp = new AbortController();
          cSpeech.current = sp;
          // review 28a65dab B1: the hold ends on every path — an abort (Play/Ready during the brief, a later line,
          // End, unmount) clears it at once, so no later take of the run stays held
          sp.signal.addEventListener('abort', () => setCBriefing(false), { once: true });
          setCBriefing(true);
          // Q47: the brief is one English utterance too
          void toniSays('en', { next: startBrief(announce(cTake, 'en')) }, sp.signal)
            .then(() => {
              setCBriefing(false);
              // aborted = the take was started by hand (Play/Ready) or the run moved on: no second count-in
              if (sp.signal.aborted) return;
              go1();
            });
      };
      const freshBtn = saved0 ? (
  <Button size="sm" variant="ghost"
          className="coach-fresh"
          onClick={() => {
            // start over today: a new session from where the player stands now (the stages passed stay on their items)
            if (resumeKey) clearCoachRun(resumeKey);
            const fam = freshCoach?.() ?? coachIn ?? saved0.fam;
            const c0 = coachStart(fam, { ...items, ...local.current }, ds.keyOrder, Date.now(), coachBg);
            coachRef.current = c0;
            cXp.current = 0;
            cBests.current = [];
            // the new session's summary starts empty: the saved run's takes, traces and first-met item states are the old session's
            const book = freshSessionBook();
            cTraces.current = book.traces;
            cSum.current = book.sum;
            cStartSt.current = book.startSt;
            cFocus.current = book.focus;
            count.current = { takes: 0, clean: 0, voids: 0 };
            setSaved0(null);
            setCTake(coachTake(fam, c0, { ...items, ...local.current }, ds.keyOrder, freeOk));
          }}
          data-coach-fresh="1"
        >
          {he ? 'להתחיל מחדש' : 'Start over'}
        </Button>
      ) : null;
      // B8 (SPEC-PRACTICE-BY-SUBAREA §3.8, mockups p4 / d3): a key session's entry lists its plan, the key round and
      // what the key means for the learner's level; Start under it
      const kEntry = !!cs.ks && !!coach.keyRound;
      const entryF = frameOf('entry');
      const kRef = { pc: drillKeyOf(cTake.drill), minor: drillMinorOf(cTake.drill) };
      const probeRow =
        !saved0 && !probeFixed && (coachRef.current?.probe || noProbe) ? (
          <Toggle className="coach-probe" checked={!noProbe} onChange={(on) => setNoProbe(!on)} label={he ? 'בדיקת רמה קצרה בהתחלה (כ־4 נגינות)' : 'A short level check first (about 4 takes)'} data-coach-probe={noProbe ? 'off' : 'on'} />
        ) : null;
      // SPEC-SESSION-FRAME chunk 3: the session's ENTRY is the frame (its lead is the brief gate: nothing plays until
      // Start, or a note after 2.5 s); the key round (B8) and the session's options sit under the map
      return (
        <SessionFrame
          mode="entry"
          frame={entryF}
          sub={cs.ks ? keySessionSub(entryF.session, Math.round(cs.minutes ?? KS_MINUTES)) : undefined}
          lang={lang}
          onBack={() => (backTo ? leaveFor(backTo.go) : onLeave ? onLeave() : onEnd(0, 0))}
          onStart={startSession}
          startLabel={saved0 ? { en: 'Continue', he: 'להמשיך' } : undefined}
          data={{ 'data-coach-intro': '1', 'data-coach-key-entry': kEntry ? '1' : undefined, 'data-coach-resume': saved0 ? '1' : undefined, 'data-coach-at': atTx }}
          startData={{ 'data-coach-start': '1' }}
          extra={
            <div className="sf-extra">
              {teacherNote && (
                <p className="coach-teacher-note" data-coach-teacher-note="1">
                  <b>{he ? 'מהמורה: ' : 'From your teacher: '}</b>
                  {teacherNote}
                </p>
              )}
              {saved0 && (
                <p className="coach-resume-line" data-coach-resume-takes={saved0.takes}>
                  {/* a run stopped earlier today (owner 2026-11-25): where it stands and the time left; Start over stays small */}
                  <b>{he ? 'ממשיכים מאיפה שעצרתם' : 'Continue where you stopped'}</b>
                  {' · '}
                  {he ? `${countNoun(saved0.takes, 'נגינות', 'he')} כבר היום` : `${countNoun(saved0.takes, 'takes', 'en')} so far today`}
                  {leftMin !== null ? (he ? ` · נשארו כ־${leftMin} דק׳` : ` · about ${leftMin} min left`) : ''}
                  {freshBtn && ' · '}
                  {freshBtn}
                </p>
              )}
              {/* owner 2026-12-14: the daily session resumed after a break (2 h or more): one short warm-up first, said here */}
              {saved0 && cTake.resumeWarm && (
                <p className="coach-resume-warm" data-coach-resume-warm="1">
                  {he ? 'חזרת אחרי הפסקה: חימום קצר קודם' : 'Back after a break: short warm-up first'}
                </p>
              )}
              {/* B8 (SPEC-PRACTICE-BY-SUBAREA §3.8): this key for the learner's level and the key round */}
              {kEntry && <KeyEntryBlocks course={drillCourseOf(ds.instrument) as CourseId} fam={coach} c={cs} items={items} lang={lang} keyRef={kRef} minutes={Math.round(cs.minutes ?? KS_MINUTES)} />}
              {/* owner 2026-12-12: the bar to the next level (By topic: this sub-area's area) */}
              {!autoEnd && !kEntry && <DrillEntryBar course={drillCourseOf(ds.instrument) as CourseId} items={items} lang={lang} sub={cs.ks ? null : mainSubOf(coach)} byKey={!!cs.ks} />}
              {onKeyOrder && !cs.ks && !saved0 && (
                <div className="chips coach-order" role="radiogroup" aria-label={he ? 'סדר הסולמות' : 'Key order'}>
                  {(['fifths-up', 'fifths-down', 'chromatic-up', 'chromatic-down', 'fingering'] as KeyOrder[]).map((o) => (
                    <Chip role="radio" key={o} on={ds.keyOrder === o} onClick={() => onKeyOrder(o)} data-coach-order={o}>
                      {tx.orders[o]}
                    </Chip>
                  ))}
                </div>
              )}
              {probeRow}
            </div>
          }
        />
      );
    }
    const shownRes = res?.m ?? stageRes?.m ?? null;
    // owner 2026-12-05: the staff marks where (takeSpots), kept until the next count-in clears the result
    const markRes = res ? (res.shown ?? res.m) : stageRes ? (stageRes.shown ?? stageRes.m) : null;
    // Owner 2026-12-06 (no blank boxes): while the brief card is open the card says the task, so the coach's line is not
    // repeated — the bar then collapses to its clock and buttons (one row), never an empty grey box
    // (a result's words are the strip's, at the bottom: the bar on top says what is on the staff)
    const barText = cLine ? '' : cDemo ? (he ? 'מקשיבים קודם…' : 'Listen first…') : cs.ks && briefFor().open ? '' : announce({ ...cTake, stage }, lang);
    // S-100 / S-129: after a missed timed take the result's "Why?" offers the whole item slower (about −10 %) or the worst bar
    // looped — never played by themselves (not once the screen shows the next take — cAhead)
    const cBars = res && !res.voided && !stage && !cAhead && cLine && cLine.clean === false && !cLine.end && !cLine.last && cLine.spot === undefined ? drillBars(takeDrill).length : 0;
    const cWorst = cBars > 1 && res ? worstBar(barMarks(takeDrill, res.m), touchBars(takeDrill, res.m)) : null;
    // SPEC-PRACTICE-LOOP §3.7: the own-tempo control for the next take (between takes; disabled while one runs) — the
    // coach's next ask is read without moving the coach (coachTake is pure), then the one resolver
    // Owner 2026-12-11 (the control was locked most of a session): it is there before the first take, through the
    // count-in, the take and the result — between takes it reads the coach's next ask; while a take runs (or before the
    // start) the ask on the screen, and a tap shows "next ♩88" at once (it applies when the next take starts: coachGo)
    const ownRaw = cNextRaw ?? (cLine?.end || cLine?.last ? null : (cRaw.current && cTake?.drill.itemId === cRaw.current.drill.itemId ? cRaw.current : cTake?.own ? { ...cTake, bpm: cTake.own.ask, own: undefined } : cTake));
    const ownPlan = ownRaw && coachRef.current ? coachOwnTake(coachRef.current, ownRaw, ownSteps, { ...items, ...local.current }).plan : null;
    const ownEl = ownRaw && ownPlan ? <OwnTempo lang={lang} plan={ownPlan} coach={ownRaw.play?.bpm ?? ownRaw.bpm} steps={ownSteps} onSteps={setOwnSteps} running={!cLine && cStarted} className="coach-own" /> : null;
    /** The take's own line while it plays (the header steps aside): the key, large, and the signature. */
    const sigDrill = cAhead && aheadDrill ? aheadDrill : drill;
    const takeSigEl = (
      <span className="coach-sig" data-coach-sig="1">
        <ExerciseSignature sig={takeSigOf(sigDrill)} lang={lang} size="take" />
        <b className={longName(sigDrill.title[lang].split(' · ')[0]) ? 'coach-key k-long' : 'coach-key'} title={plainText(sigDrill.title[lang])}><BidiText text={sigDrill.title[lang].split(' · ')[0]} /></b>
      </span>
    );
    // (the header names the exercise once: in the take frame the announcement keeps only what the name and the tempo control don't say)
    const once = !cLine && barText ? namedOnce(barText, drill.title[lang]) : null;
    /** The result strip of the coach's take, in the take block's place (owner-approved 2026-12-23). */
    const cM = res?.m ?? stageRes?.m ?? null;
    const cNextOwn = cNextRaw ? withOwn(cNextRaw) : null;
    const strip = cLine && !cLine.end && cM ? (
      <TakeReview
        drill={drill}
        data-coach-line="1"
        cal={cal}
        m={res?.shown?.mistake ? { ...cM, mistake: res.shown.mistake } : stageRes?.shown?.mistake ? { ...cM, mistake: stageRes.shown.mistake } : cM}
        free={stageRes?.stage === 'free'}
        lang={lang}
        voided={!!res?.voided}
        fault={resLine}
        note={cLine.last ? null : restOf(cLine.line, res?.shown?.mistake ? { ...cM, mistake: res.shown.mistake } : cM)}
        cause={causeEl(drill)}
        flow={{ ask: cLine.last ? (autoEnd ? ON_WITH_WORKOUT : SESSION_SUM) : cLine.spot !== undefined || !cNextOwn ? null : nextAsk(askOfTake({ ...cTake, stage }), askOfTake(cNextOwn), { passage: cNextOwn.drill.itemId === drill.itemId && anewNext }), how: cPaused ? 'paused' : 'auto', input: fgAsk ? 'mic' : resInput, onGo: () => cNow.current(), clock: (now) => cClock.current?.left(now) ?? null }}
        acts={
          <>
            {(resLine || cLine.showMe) && res && <DiagLine line={resLine ?? cLine.line} lang={lang} onShow={onShow} ab={resMidi} bare listenFirst={!voidsLeft(drill.itemId)} />}
            {fgEl}
            {diagEl}
          </>
        }
        // S-100: at the item's start tempo nothing is slower — no "Slower" that would loop the same tempo
        onSlower={cBars && slowerOffer(playBpm, npbOf(takeDrill), drill.startBpm) !== null ? () => startCoachLoop(0, cBars - 1) : undefined}
        onLoop={cWorst !== null ? () => startCoachLoop(cWorst, cWorst) : undefined}
        loopLabel={cWorst !== null ? `${cWorst + 1}` : undefined}
        onWhy={() => {
          // (reading the details holds the run; Resume or the Next card goes on)
          setCPaused(true);
          if (cTimer.current) window.clearTimeout(cTimer.current);
          cTimer.current = null;
          cSpeech.current?.abort();
        }}
      >
        {bandEl}
        {bandTip?.chart && <ChartRuleResult v={bandTip.chart} lang={lang} />}
      </TakeReview>
    ) : null;
    const navEl =
      (backEl || jumpEl) && (switchOk || !cStarted) ? (
        <span className="coach-nav" data-coach-nav="1">
          {backEl}
          {jumpEl}
        </span>
      ) : null;
    const bar = (
      <div className={`coach-bar ${TF_KEEP} ${barText ? '' : ' no-line'}`} data-coach-bar="1" data-coach-at={atTx} data-coach-takes={count.current.takes}>
        {takeSigEl}
        {barText ? (
          <p className={`coach-line${once && !once.before && !once.after ? ' named' : ''}`} aria-live="polite" data-coach-line={cLine ? '1' : '0'} {...(cLine && resLine ? { 'data-diag-line': 'bar' } : {})}>
            {once ? (
              <>
                {once.before && `${glueTempo(once.before)} `}
                <span className="coach-named">{glueTempo(once.name)}</span>
                {once.after && ` ${glueTempo(once.after)}`}
              </>
            ) : (
              glueTempo(barText)
            )}
          </p>
        ) : null}
        {ownEl}
        <span className="coach-meta">{stepTx}</span>
        {/* design review 2026-12-10: the "Back to …" chip and the axis jump side by side on one row (small chrome chips,
            never the big take buttons), the Back chip gives way, the jump stays whole. 2026-12-11 screenshot review:
            only between takes (a disabled jump during the count-in and the take read as an empty dark card), and on the
            buttons' row (start side; the buttons keep the end side) */}
        {navEl}
        <span className="coach-btns">
          {cLine && !cLine.end && resHelp.icon}
          {cLine && !cLine.end && (
            <IconButton
              onClick={() => {
                if (cPaused) {
                  setCPaused(false);
                  if (cLine.last) endAfterLast();
                  else coachGo();
                } else {
                  setCPaused(true);
                  if (cTimer.current) window.clearTimeout(cTimer.current);
                  cTimer.current = null;
                  cSpeech.current?.abort();
                }
              }}
              label={cPaused ? (he ? 'להמשיך' : 'Resume') : he ? 'השהיה' : 'Pause'}
              data-coach-pause={cPaused ? 'paused' : 'running'}
              icon={<Icon k={cPaused ? 'play' : 'pause'} size={18} />}
            />
          )}
          <span className="coach-take-slot" ref={setCtlSlot} data-coach-take-slot="1" />
          {/* × — the take's own Stop (TakeButton, beside it in this row) keeps the square */}
          <IconButton icon={<Icon k="close" size={18} />} label={he ? 'לסיים את הסשן' : 'End session'} onClick={endNow} data-coach-stop="1" />
        </span>
        <CoachClock paused={cPaused} startedAt={cs.startedAt} minutes={cs.minutes ?? (cs.ks ? KS_MINUTES : SESSION_MIN)} takes={cs.takes} clean={cs.clean} lang={lang} />
      </div>
    );
    // SPEC-KEY-SESSION-2 §6: the stage strip (and the speed stage's tempo bar) above the music
    // (between takes, once the line names the next take, its stage: shownCoachTake)
    const stripView = cAhead ? aheadStrip : svAtTake;
    // (a wide screen holds the take frame between the takes: the strip keeps its row all the way)
    const stages = stripView ? <StageStrip view={stripView} lang={lang} className={wideRun ? TF_KEEP : undefined} /> : null;
    // owner 2026-12-10 (drills no-stall rec 6): the take's condition line — the measuring take says it is one
    const condTx = takeCondition(stage ? { ...cTake, stage } : cTake);
    const condEl = condTx ? (
      <p className="coach-cond" data-coach-cond="measure">
        {condTx[lang]}
      </p>
    ) : null;
    // Owner 2026-12-10: the line names the next take (another hand, key or stage) — the screen shows that take, as its
    // count-in will (no marks: they belong to the take just played; its notation hidden if the next take is by ear)
    if (shownRes && cAhead && aheadTakeDrill && aheadDrill) {
      const aMode = modeOfTake(aheadDrill, cAhead.bpm);
      const aFade = shownIds.has(aheadDrill.itemId) ? 'full' : fadeOf(aheadDrill, aMode, cAhead.bpm);
      // (one score per item from its announcement through its takes: the same key, so nothing is drawn afresh between them)
      const aStaff = <DrillScore key={`score:${aheadDrill.itemId}`} drill={shownDrill(aheadTakeDrill, own)} ds={ds} beat={-1} lang={lang} bpm={cAhead.play?.bpm ?? cAhead.bpm} mode={aMode} />;
      return (
        <div className={`drill-run coach-run ${TF} ${TF_KEEP}`} data-drill={drill.itemId} data-coach="result" data-coach-shown={aheadDrill.itemId} data-coach-ahead="1">
          {bar}
          {stages}
          {aFade !== 'full' ? <FadedScore drill={aheadDrill} fade={aFade} shown={false} onShow={() => setShownIds((x) => new Set(x).add(aheadDrill.itemId))} beat={-1} lang={lang} full={aStaff} rhythm={<DrillScore drill={rhythmDrill(aheadTakeDrill)} ds={ds} beat={-1} lang={lang} bpm={cAhead.bpm} rhythmOnly />} /> : aStaff}
          {/* (the take block's room, kept while the line names the next take) */}
          <div className={`coach-res ${TF_KEEP}`}>{strip}</div>
          {bestPop}
          {resHelp.sheet}
        </div>
      );
    }
    if (shownRes)
      return (
        <div className={`drill-run coach-run ${TF} ${TF_KEEP}`} data-drill={drill.itemId} data-coach="result" data-coach-shown={drill.itemId}>
          {bar}
          {stages}
          {faded(<DrillScore key={`score:${drill.itemId}`} drill={stageRes?.stage === 'quarters' ? quartersDrill(drill) : ksPlay ? takeDrill : drill} ds={ds} held={!showing && !cPaused && !!cLine && !cLine.end} result={res?.voided || showing ? null : markRes} beat={showing ? beat : -1} lang={lang} tx={txActs(true)} lhRes={res?.lh} />, { result: true, clean: shownRes.verdict === 'clean' })}
          <div className={`coach-res ${TF_KEEP}`}>
            {strip}
            {bestPop}
          </div>
          {resHelp.sheet}
        </div>
      );
    if (cDemo)
      return (
        <div className={`drill-run coach-run ${TF} ${TF_KEEP}`} data-drill={drill.itemId} data-coach="demo">
          {bar}
          {stages}
          {faded(<DrillScore key={`score:${drill.itemId}`} drill={takeDrill} ds={ds} beat={beat} lang={lang} bpm={playBpm} mode={fadedOn ? undefined : viewMode} onReveal={onReveal} revealCost={aids?.showCosts ?? null} />, { autoListen: false })}
          {/* owner 2026-12-06: the demo is the item about to be played — keyed by it (a demo never plays on into the next
              item) and labelled with the same brief line the take shows, so the sound, the staff and the words agree */}
          <CoachDemo key={`${drill.itemId}:demo:${take}`} drill={mode === 'ear' ? earPromptDrill(takeDrill, ksPlay ? ksPlay.bpm : cTake.bpm) : takeDrill} brief={briefFor().brief} bpm={ksPlay ? ksPlay.bpm : stage === 'quarters' ? QUARTERS_BPM : cTake.bpm} lang={lang} onBeat={setBeat} onDone={() => (rememberDemo(drill.itemId), setBeat(-1), setCDemo(false), setAgain(true), setTake((k) => k + 1))} />
        </div>
      );
    return (
      <div className={`drill-run coach-run ${TF} ${TF_KEEP}`} data-drill={drill.itemId} data-coach="take" data-coach-stage={stage ?? 'tempo'}>
        {bar}
        {stages}
        {condEl}
        {/* SPEC-IMPROV-FOLD §2 (frame 2): a stage take's rules, the extra ones with the picker, above the lead sheet */}
        {drill.goal.stage && !cLine && !taking && !counting && <RulePickButton d={drill} lang={lang} pick={rulePick} onPick={setRulePick} licks={pickLicks} libUpTo={libUpTo} opts={ruleOpts(drill)} onTest={onImprovTest} learn={lickLearn} />}
        {/* Q47 (c): while Toni speaks the brief, the cursor and the bar highlight already stand on the take's first note */}
        {faded(<DrillScore key={`score:${drill.itemId}`} drill={shownDrill(takeDrill, own)} ds={ds} beat={cBriefing && beat < 0 && !drill.goal.stage ? 0 : beat} lang={lang} bpm={playBpm} live={live} cue={counting} heard={drill.goal.stage ? heard : null} mode={fadedOn ? undefined : viewMode} onReveal={onReveal} revealCost={aids?.showCosts ?? null} />, { autoListen: false })}
        {stage === 'free' && <RubatoTake stops={stops} look={lookSkip} ctlSlot={ctlSlot} key={`${drill.itemId}:free:${take}`} autoStart={again} brief={briefFor()} briefAutoMs={COACH_BRIEF_MS} hold={cBriefing} drill={drill} lang={lang} cal={cal} onDone={(m, p) => (setBeat(-1), stageDone(m, 'free', p))} onBeat={setBeat} {...listenAid} />}
        {stage === 'quarters' && <DrillTake stops={stops} look={lookSkip} ctlSlot={ctlSlot} key={`${drill.itemId}:q:${take}`} autoStart={again} brief={coachBriefFor()} briefAutoMs={COACH_BRIEF_MS} hold={cBriefing} drill={takeDrill} bpm={QUARTERS_BPM} lang={lang} cal={cal} onDone={(m, p) => (setBeat(-1), stageDone(m, 'quarters', p))} onBeat={setBeat} drumsOk={headphones} onDrums={onHeadphones} kit={kit} liveMarks={liveOn} onLive={setLive} onCount={setCounting} {...listenAid} />}
        {!stage && <DrillTake stops={stops} look={lookSkip} ctlSlot={ctlSlot} key={`${drill.itemId}:${take}`} autoStart={again} brief={coachBriefFor()} briefAutoMs={COACH_BRIEF_MS} hold={cBriefing} drill={takeDrill} bpm={playBpm} lang={lang} cal={cal} onDone={(m, p, f) => (setBeat(-1), done(ksPlay ? { ...m, bpm } : m, p, f))} onBeat={setBeat} drumsOk={headphones} onDrums={onHeadphones} kit={kit} liveMarks={liveOn} onLive={setLive} onCount={setCounting} onTaking={setTaking} {...listenAid} onHeard={drill.goal.stage ? setHeard : undefined} />}
      </div>
    );
  }
  if (stageRes) {
    const nextStage = rubatoStage(stateOf(drill), drill);
    // the one phrase source (coachPhrases RUN_LINES), as in Encore
    const line = (stageRes.m.verdict !== 'clean' ? RUN_LINES.noRushAgain() : nextStage === null ? RUN_LINES.readyForTempo(askedBpm(drill, bpm)) : nextStage === 'quarters' ? RUN_LINES.quartersNext() : RUN_LINES.oneMoreFree())[lang];
    return (
      <div className={`drill-run ${TF} ${TF_KEEP}`} data-drill={drill.itemId} data-rubato-result={stageRes.stage} onClickCapture={hfTakeOver}>
        {resultTop(stageRes.stage === 'free' ? null : QUARTERS_BPM)}
        <DrillScore drill={stageRes.stage === 'quarters' ? quartersDrill(drill) : drill} ds={ds} result={stageRes.shown ?? stageRes.m} beat={-1} lang={lang} />
        <TakeReview drill={drill} cal={cal}
          m={stageRes.m}
          free={stageRes.stage === 'free'}
          next={line}
          lang={lang}
          flow={hfFlow()}
          ask={queue[i + 1] ? nextAsk(askAt(drill, null), listAsk(queue[i + 1], bpmOf(queue[i + 1]))) : null}
          input={resInput}
          note={hf?.last ? null : restOf(hf?.line, stageRes.m)}
          acts={diagEl}
          onAgain={() => (setStageRes(null), setAgain(stageRes.m.verdict === 'clean' || stageRes.stage !== 'free'), setTake((t) => t + 1))}
          onSlower={() => (setStageRes(null), setTake((t) => t + 1))}
          onNext={() => (hfStop(), setStageRes(null), go(i + 1))}
        >
          {bandEl}
        </TakeReview>
      </div>
    );
  }
  // SPEC-FINGERING (0.182): the train run — the broken spot alone, the fingering shown, free time then the tempo ladder
  if (fgTrain) {
    const { st, d: td, m: tm } = fgTrain;
    const free = st.step === 'free';
    const tBrief: BriefProp = { brief: { kind: `fg-train:${td.itemId}`, mode: 'play', what: TRAIN.what, how: trainHow(st.stop.hand, free ? null : st.bpm), hideMaterial: false }, open: st.takes === 0 };
    return (
      <div className={`drill-run ${TF} ${TF_KEEP}`} data-drill={drill.itemId} data-fg-train={st.step} data-fg-train-bpm={free ? 0 : st.bpm} onClickCapture={hfTakeOver}>
        <p className="loop-bar" data-fg-train-bar="1">
          <b>{TRAIN.title[lang]}</b>
          <span>
            <bdi dir="ltr">{free ? TRAIN.free[lang] : `♩ ${st.bpm}`}</bdi> · <bdi dir="ltr">{`♩ ${st.stop.stopBpm}`}</bdi>
          </span>
          <Button size="sm" variant="ghost" onClick={() => (hfStop(), closeTrain(st.stop))} data-fg-train-exit="1">
            {TRAIN.back[lang]}
          </Button>
        </p>
        <DrillScore drill={td} ds={{ ...ds, showFingering: true }} result={hf ? tm : null} beat={hf ? -1 : beat} lang={lang} bpm={free ? undefined : st.bpm} live={hf ? null : live} cue={!hf && counting} />
        {hf && tm && <TakeReview drill={td} cal={cal} m={tm} lang={lang} free={free} flow={hfFlow()} note={hf.last ? null : restOf(hf.line, tm)} />}
        {!hf && free && <RubatoTake stops={stopsBeside} key={`${td.itemId}:fgfree:${take}`} autoStart={again} brief={tBrief} briefAutoMs={COACH_BRIEF_MS} drill={td} lang={lang} cal={cal} onDone={(m) => (setBeat(-1), trainDone(m))} onBeat={setBeat} {...listenAid} help={null} />}
        {!hf && st.step === 'timed' && <DrillTake stops={stopsBeside} key={`${td.itemId}:fg:${st.bpm}:${take}`} autoStart={again} brief={tBrief} briefAutoMs={COACH_BRIEF_MS} drill={td} bpm={st.bpm} lang={lang} cal={cal} onDone={(m) => (setBeat(-1), trainDone(m))} onBeat={setBeat} drumsOk={headphones} onDrums={onHeadphones} kit={kit} liveMarks={ds.liveMarks !== 'never'} onLive={setLive} onCount={setCounting} {...listenAid} help={null} />}
      </div>
    );
  }
  if (loopEl) return loopEl;
  // The error map of the last take (one cell a bar) and the bars Loop plays: the picked ones, or the worst bar.
  const bm = res ? barMarks(takeDrill, res.m) : [];
  const bt = res ? touchBars(takeDrill, res.m) : undefined;
  const wb = worstBar(bm, bt);
  const loopSel: [number, number] | null = sel ?? (wb !== null ? [wb, wb] : null);
  const pickBar = (i: number) => setSel((cur) => (cur && cur[0] === cur[1] && cur[0] !== i ? [Math.min(cur[0], i), Math.max(cur[0], i)] : [i, i]));
  return (
    <div className={`drill-run ${TF} ${TF_KEEP}`} data-drill={drill.itemId} onClickCapture={hfTakeOver} data-res-on={res ? '1' : undefined}>
      {res && resultTop(drill.rubatoOnly || drill.untimed ? null : (takePlay(drill, Math.round(res.m.bpm || bpm))?.bpm ?? Math.round(res.m.bpm || bpm)))}
      <div className="drill-goal tempo-ladder" data-tempo-step={stage ?? 'tempo'}>
        <span className="tl-count">
          <bdi dir="ltr">
            {i + 1}/{queue.length}
          </bdi>
        </span>
        {/* COURSE-FEEDBACK-UI §4.1: the tempo steps as chips — free → quarters → tempo (current ink, passed ✓). */}
        <ol className="tl-chips" aria-label={he ? 'שלבי טמפו' : 'tempo steps'}>
          {tempoChipSteps(drill, { rubatoOnly, noRubato }).map((k, j, all) => {
            const cur = (stage ?? 'tempo') === k;
            const passed = all.indexOf(stage ?? 'tempo') > j;
            return (
              <li key={k} className={`tl-chip ${cur ? 'cur' : ''} ${passed ? 'passed' : ''}`} aria-current={cur ? 'step' : undefined} data-step={k}>
                {passed && <span aria-hidden="true">✓ </span>}
                {k === 'free' ? (
                  he ? (rubatoOnly && !readA ? 'רובאטו' : 'חופשי') : rubatoOnly && !readA ? 'Rubato' : 'Free'
                ) : (
                  <bdi dir="ltr">
                    {k === 'tempo' && drill.pulse === 8 ? '♪' : '♩'} {k === 'quarters' ? QUARTERS_BPM : listPlay?.bpm ?? bpm}
                  </bdi>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      {/* Rule-card items: the rules on screen (they were only in the truncated title). A stage's debrief keeps them behind its
          "Details" fold (with the scales), so the review fits one screen. */}
      {!(res && drill.goal.stage) && !drill.goal.stage && <RuleChips drill={drill} lang={lang} />}
      {/* SPEC-IMPROV-FOLD §2: a stage take's rules in two titled groups, the extra ones with the picker (frame 2) */}
      {!res && drill.goal.stage && !taking && !counting && <RulePickButton d={drill} lang={lang} pick={rulePick} onPick={setRulePick} licks={pickLicks} libUpTo={libUpTo} opts={ruleOpts(drill)} onTest={onImprovTest} learn={lickLearn} />}
      {/* B5 §5.3 (RBI, memory rbi-rotation): the scale over each chord this take — the rotation's choice, named; never on a
          Barry Harris stage (no mode names). One line, the first chorus's distinct chords. */}
      {!drill.goal.stage && <StageScales drill={drill} lang={lang} />}
      {std && <ListenOriginal id={std.ref.id} lang={lang} practiceKey={std.key} compact />}
      {/* BASS_NICHE_PLAN J4: a drill with a form shows its road map (sections, the bar being played, a cue a bar ahead). */}
      {drill.form && <RoadMapStrip drill={drill} beat={res ? -1 : beat} bpm={bpm} lang={lang} />}
      {stageTx && !res && (
        <p className="drill-stage" data-rubato-stage={stage}>
          <b>{stageTx}</b>
          {!oneFree && !rubatoOnly && (
            <Button size="sm" variant="ghost"
              
              onClick={() => {
                const next = skipRubato(stateOf(drill));
                local.current[drill.itemId] = next;
                onTake(next, [], 0);
                setTake((t) => t + 1);
              }}
              data-rubato-skip="1"
            >
              {he ? 'לדלג לטמפו' : 'Skip to tempo'}
            </Button>
          )}
        </p>
      )}
      {faded(<DrillScore drill={shownDrill(takeDrill, own)} ds={ds} held={!!res && !!hf && !hfPaused} result={res?.voided ? null : (res?.shown ?? res?.m)} beat={res && !showing ? -1 : beat} lang={lang} bpm={playBpm} live={res ? null : live} loop={res ? loopSel : null} cue={!res && counting} prior={res && ghost ? prior : null} heard={res ? null : heard} mode={fadedOn ? undefined : viewMode} onReveal={onReveal} revealCost={aids?.showCosts ?? null} autoDemo={!res && listDemo} tx={txActs(false)} lhRes={res?.lh} />, { result: !!res, clean: res?.m.verdict === 'clean' })}
      {drill.spec.kind === 'sl-chorus' && !res && (
        <p className="drill-stage">
          <Button size="sm" variant="ghost" onClick={() => setChorusEd(true)} data-chorus-open="1">
            {he ? 'לכתוב את הכורוס' : 'Write your chorus'}
          </Button>
        </p>
      )}
      {chorusEd && (
        <SoloChorusEditor
          lang={lang}
          inst={drill.spec.instrument === 'guitar' || drill.spec.instrument === 'bass' ? drill.spec.instrument : 'piano'}
          form={drill.spec.option ?? 0}
          keyPc={drill.spec.key}
          onClose={(saved) => {
            setChorusEd(false);
            if (saved) {
              setEdited((e) => ({ ...e, [i]: generate(drill.spec) }));
              setTake((t) => t + 1);
            }
          }}
        />
      )}
      {!res && !writing && stage === 'free' && <RubatoTake stops={stops} look={lookSkip} line={{ sig: takeSigOf(drill), what: drill.title[lang] }} key={`${drill.itemId}:free:${take}`} autoStart={again} brief={briefFor()} drill={drill} lang={lang} cal={cal} onDone={(m, p) => (setBeat(-1), stageDone(m, 'free', p))} onBeat={setBeat} {...listenAid} />}
      {!res && !writing && stage === 'quarters' && <DrillTake stops={stops} look={lookSkip} line={{ sig: takeSigOf(drill), what: drill.title[lang], target: QUARTERS_BPM }} key={`${drill.itemId}:q:${take}`} autoStart={again} brief={briefFor()} drill={takeDrill} bpm={QUARTERS_BPM} lang={lang} cal={cal} onDone={(m, p) => (setBeat(-1), stageDone(m, 'quarters', p))} onBeat={setBeat} drumsOk={headphones} onDrums={onHeadphones} kit={kit} liveMarks={liveOn} onLive={setLive} onCount={setCounting} {...listenAid} />}
      {!res && !writing && !stage && <DrillTake stops={stops} look={lookSkip} line={{ sig: takeSigOf(drill), what: drill.title[lang], target: itemTargetBpm(drill) }} key={`${drill.itemId}:${take}`} autoStart={again} brief={briefFor()} drill={takeDrill} bpm={playBpm} lang={lang} cal={cal} onDone={(m, p, f) => (setBeat(-1), (drill.write || drill.drumWrite) && !m.stopped ? setWriting({ m, p }) : done(ksPlay ? { ...m, bpm } : m, p, f))} onBeat={setBeat} drumsOk={headphones} onDrums={onHeadphones} kit={kit} liveMarks={liveOn} onLive={setLive} onCount={setCounting} onTaking={setTaking} {...listenAid} onHeard={setHeard} />}
      {/* Ear L7: write the line after playing it; the written grade joins the take's verdict. */}
      {!res && writing && !drill.drumWrite && <TranscribeWrite drill={drill} lang={lang} onDone={(g) => (setWriting(null), done(withWritten(writing.m, g), writing.p))} />}
      {!res && writing && drill.drumWrite && <DrumWrite drill={drill} lang={lang} onDone={(g) => (setWriting(null), done(withDrumWrite(writing.m, g, drill), writing.p))} />}
      {res && (
        <>
          <TakeReview drill={drill} cal={cal}
            flow={hfFlow()}
            ask={listNext()}
            input={fgAsk ? 'mic' : resInput}
            fault={resLine}
            note={hf?.last ? null : restOf(hf?.line, res.shown?.mistake ? { ...res.m, mistake: res.shown.mistake } : res.m)}
            acts={
              <>
                {diagLineEl}
                {/* SPEC-FINGERING: the broken spot alone, offered where the run does not go there by itself */}
                {!hf && fgOfferStop?.itemId === drill.itemId && (
                  <Button size="sm" variant="ghost" title={stopLineManual(fgOfferStop.sitePc, fgOfferStop.down, fgOfferStop.hand, fgOfferStop.stopBpm)[lang]} onClick={() => ((td) => td && openTrain(fgOfferStop, td))(trainDrill(drill, fgOfferStop, isOwn(own, drill.itemId) ? own?.[drill.itemId] : null))} data-fg-train-open="1">
                    {TRAIN.button[lang]}
                  </Button>
                )}
                {fgEl}
                {diagEl}
              </>
            }
            voided={!!res.voided}
            cause={causeEl(drill)}
            m={res.shown?.mistake ? { ...res.m, mistake: res.shown.mistake } : res.m}
            lang={lang}
            next={res.lad.message[lang]}
            onLoop={!res.voided && loopSel && bm.length > 1 && !stage ? () => (setLoop({ from: loopSel[0], to: loopSel[1], passes: 0 }), setLoopRes(null), setAgain(true), setTake((t) => t + 1)) : undefined}
            loopLabel={loopSel ? (loopSel[0] === loopSel[1] ? `${loopSel[0] + 1}` : `${loopSel[0] + 1}–${loopSel[1] + 1}`) : undefined}
            onAgain={() => (setRes(null), setAgain(true), setTake((t) => t + 1))}
            onSlower={() => (setRes(null), setAgain(true), setBpm((b) => slowerBpm(b, npbOf(drill), drill.startBpm)), setTake((t) => t + 1))}
            onNext={() => (res.voided ? (hfStop(), setRes(null), setAgain(true), setTake((t) => t + 1)) : go(i + 1, true))}
            lastTake={prior && !res.voided ? { on: ghost, onToggle: () => setGhost((g) => !g) } : undefined}
            share={atTargetTempo(res, drill) ? <LickShareButton compact lang={lang} info={{ what: 'exercise', title: drill.title[lang].split(' · ')[0], key: keyName(drill.spec.key, false).replace('b', '♭').replace('#', '♯'), bpm: Math.round(res.m.bpm || bpm), drill }} /> : undefined}
            fingering={onOwn && pianoFingered ? <OwnFingeringLink lang={lang} drill={drill} own={own} onChange={onOwn} /> : undefined}
            onKeep={lastPlayed.current.length >= 3 && !isDrumDrill(drill) && !transcriptTake(drill) ? () => keepPhrase({ kind: 'drill', instrument: drill.spec.instrument === 'guitar' || drill.spec.instrument === 'bass' ? drill.spec.instrument : 'piano', title: drill.title, source: res.m.src ?? inputSource(drill).src, notes: lastPlayed.current.map((p) => ({ pitch: p.pitch, on: p.on, off: p.off, vel: p.vel })), bpm: res.m.bpm || bpm, t0: 0, meter: drill.meter, graded: true, itemId: drill.itemId, ...(drill.chart?.length ? { chart: drill.chart.join(' | ') } : {}) }, loopSel ? { from: loopSel[0] * drill.meter, to: (loopSel[1] + 1) * drill.meter } : null) : undefined}
            // S-100: a badly missed take, or a miss at the item's start tempo (nothing slower exists): one take in free time
            onFree={hasRubato(drill) && !noRubato && (res.m.accuracy < BACK_TO_RUBATO || (res.m.verdict !== 'clean' && slowerOffer(res.m.bpm || bpm, npbOf(drill), drill.startBpm) === null)) ? () => (setRes(null), setOneFree(true), setAgain(false), setTake((t) => t + 1)) : undefined}
          >
          {!res.voided && !transcriptTake(drill) && <ErrorMap marks={bm} touch={bt} sel={loopSel} onPick={pickBar} lang={lang} />}
          {bandEl}
          {res.m.stage && drill.goal.stage && (
            <>
              <RuleChips drill={drill} lang={lang} />
              <StageScales drill={drill} lang={lang} />
            </>
          )}
          {/* AUDIT-DEPTH-3 C5 + slice 8: the rule cards of an improvised take, one compact line. With the chart on screen:
              "Rules kept in 6/8 bars" (its corner tabs counted), then each rule by its number (the chips name them). */}
          {/* SPEC-IMPROV-FOLD §3: a ladder chart's take — its rules' verdict (and the announced round so far) under "The rule" */}
          {bandTip?.chart && <ChartRuleResult v={bandTip.chart} lang={lang} />}
          {res.m.improv &&
            res.m.improv.length > 0 &&
            (() => {
              const rk = drill.goal.improv && drill.chart?.length ? rulesKept(drillCells(takeDrill, res.m)) : null;
              const cards = drill.goal.improv?.cards ?? [];
              return (
                <p className="drill-rh" data-improv-cards={res.m.improv.filter((c) => c.pass).length} {...(rk ? { 'data-rules-kept': `${rk.kept}/${rk.of}` } : {})}>
                  {rk && (
                    <span className="rules-kept">
                      {he ? 'הכללים נשמרו ב־' : 'Rules kept in '}
                      <bdi dir="ltr">
                        {rk.kept}/{rk.of}
                      </bdi>{' '}
                      {he ? 'תיבות' : 'bars'}
                    </span>
                  )}
                  {res.m.improv.map((c, k) => (
                    <span key={c.card} className={c.pass ? 'ok' : 'miss'} data-card={c.card} data-card-pass={c.pass ? '1' : '0'}>
                      {k > 0 || rk ? ' · ' : ''}
                      {rk && cards.length > 1 ? (
                        <i className="rc-n" aria-label={RULE_CARDS[c.card]?.name[lang] ?? c.card}>
                          {cards.indexOf(c.card) + 1}
                        </i>
                      ) : (
                        <>{RULE_CARDS[c.card]?.name[lang] ?? c.card} </>
                      )}
                      <b dir="ltr">
                        {c.ok}/{c.total}
                      </b>
                    </span>
                  ))}
                </p>
              );
            })()}
          {/* B5 (SPEC-PRACTICE-BY-SUBAREA §5.2): an improvisation stage's measures, one compact line of chips — what was
              played against the target (the worst one is the result's own "why" line above). */}
          {res.m.stage && drill.goal.stage && (
            <p className="drill-rh stage-chips" data-stage-chips={drill.goal.stage.code}>
              {stageChips(res.m.stage, drill.goal.stage, res.m.bpm || bpm, drill.goal.improv?.cards ?? []).map((c, k) => (
                <span key={c.id} className={c.ok ? 'ok' : 'miss'} data-stage-chip={c.id} data-chip-ok={c.ok ? '1' : '0'}>
                  {k > 0 ? ' · ' : ''}
                  {c[lang]}
                </span>
              ))}
            </p>
          )}
          {/* B2 / B3 (shadow until the 2027-01-08 review): density, eighths, gap, bars and swing against the level's row. A miss is a
              neutral trial mark with its fix, never a result; the legend is the first words of the line. */}
          {res.m.stage && drill.goal.stage && <StageShadowChips m={res.m.stage} g={drill.goal.stage} bpm={res.m.bpm || bpm} lang={lang} />}
          {/* B11 (shadow until the 2027-01-08 review): the round's constraints, each with its result, after the legend */}
          {res.m.stage?.constraints?.length && drill.goal.stage ? <StageConstraintChips m={res.m.stage} g={drill.goal.stage} bpm={res.m.bpm || bpm} lang={lang} /> : null}
          {/* SPEC-SOLO-PIANO §5.5 (shadow until the 2027-01-08 review): the two-role independence line of a Solo take, after the legend */}
          {(() => {
            const sr = res.m.indep ? soloReadingOf(drill, res.m) : null;
            return sr ? <SoloShadowLine r={sr} lang={lang} /> : null;
          })()}
          {/* Siskind / MTNA rubric (phraseOrg.ts): phrasing and note choice of an improvised take, one line; the tip only at the two unacceptable ends. */}
          {res.m.phraseOrg && (
            <p className="drill-rh" data-phrase-band={res.m.phraseOrg.band} data-note-band={res.m.phraseOrg.noteBand ?? undefined}>
              <span className={res.m.phraseOrg.band === 'organized' || res.m.phraseOrg.band === 'varied' ? 'ok' : 'miss'}>
                {lang === 'he' ? 'משפטים' : 'Phrasing'}: {PHRASE_BAND_NAME[res.m.phraseOrg.band][lang]}
              </span>
              {res.m.phraseOrg.noteBand && (
                <span className={res.m.phraseOrg.noteBand === 'colourful' ? 'ok' : 'miss'}>
                  {' · '}
                  {lang === 'he' ? 'צלילים' : 'Notes'}: {NOTE_BAND_NAME[res.m.phraseOrg.noteBand][lang]}
                </span>
              )}
              {(res.m.phraseOrg.band === 'monotonous' || res.m.phraseOrg.band === 'random') && <small> — {res.m.phraseOrg.tip[lang]}</small>}
            </p>
          )}
          </TakeReview>
        </>
      )}
      {bestPop}
    </div>
  );
}

/** The coach's pause on the result before the next take counts in (plus the spoken line). */
/** Fix list 2026-12-02 item 9: the coach session's spoken brief on Start — its first take named, sentence by sentence
 *  (each sentence a recording where one exists, the voice otherwise). */
export function startBrief(line: string): string[] {
  return line.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
}
/** Owner 2026-11-26 (continuous practice): a new stage's brief in a coach run is read for this long, then the count-in starts
 *  by itself (Ready or a note starts it sooner). */
const COACH_BRIEF_MS = 4000;
/** Inside the daily session: how long a run's end summary stays before the session goes on by itself. */
const COACH_END_MS = 4000;
/** §9.3: how long an end page with the calibration review stays before it goes on by itself. */
const DIAG_REVIEW_MS = 12000;

/** A new step: the coach plays it once (cursor running), then the take counts in. Skippable. */
function CoachDemo({ drill, brief, bpm, lang, onBeat, onDone }: { drill: Drill; /** The item's brief: its line shows while the demo plays. */ brief?: TaskBrief; bpm: number; lang: Lang; onBeat: (b: number) => void; onDone: () => void }) {
  const fin = useRef(onDone);
  fin.current = onDone;
  const ac = useRef<AbortController | null>(null);
  const skip = useRef<() => void>(() => {});
  useEffect(() => {
    const a = new AbortController();
    ac.current = a;
    let done = false;
    const end = () => void (!done && ((done = true), window.clearTimeout(guard), fin.current()));
    // Skip ends the demo at once, whatever the sound is doing (0.110.2: it waited on a sound that never started).
    skip.current = () => (a.abort(), end());
    // And a demo that runs far past its length (no sound) ends by itself (the preview may first wait up to 4 s for the grand).
    const guard = window.setTimeout(end, (Math.max(drill.beats, 1) * 60) / Math.max(30, bpm) * 1000 + 9000);
    void playDrill(drill, bpm, a.signal, onBeat)
      .catch(() => {})
      .then(() => window.setTimeout(end, a.signal.aborted ? 0 : 500));
    return () => (a.abort(), window.clearTimeout(guard));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`drill-take coach-demo ${TF_KEEP}`} data-coach-demo="1" data-demo-item={drill.itemId}>
      {brief && <BriefLine brief={brief} lang={lang} />}
      <Button size="sm" variant="ghost" onClick={() => skip.current()} data-coach-skip-demo="1">
        {lang === 'he' ? 'לדלג ולנגן' : 'Skip and play'}
      </Button>
    </div>
  );
}

function DrillSettingsView({ lang, ds, onChange, onCalib, notation }: { lang: Lang; ds: DrillSettings; onChange: (p: Partial<DrillSettings>) => void; onCalib: () => void; /** L-092: the notation engine's cursor + bar highlight (the same control as Settings → Display). */ notation?: React.ReactNode }) {
  const tx = T[lang];
  const seg = <K extends keyof DrillSettings>(key: K, opts: Record<string, string>) => (
    <div className="chips" role="radiogroup">
      {Object.entries(opts).map(([v, label]) => (
        <Chip role="radio" key={v} on={ds[key] === v} onClick={() => onChange({ [key]: v } as Partial<DrillSettings>)}>
          {label}
        </Chip>
      ))}
    </div>
  );
  const toggle = (key: 'showFingering' | 'inPath' | 'inWorkout', label: string) => (
    <Toggle checked={ds[key]} onChange={(on) => onChange({ [key]: on })} label={label} />
  );
  if (ds.instrument === 'drums')
    return (
      <div className="drill-opts card">
        <div className="row">
          <span>{lang === 'he' ? 'תצוגה' : 'Show'}</span>
          <div className="chips" role="radiogroup">
            {(['staff', 'lanes'] as const).map((v) => (
              <Chip role="radio" key={v} on={(ds.drumView ?? 'staff') === v} onClick={() => onChange({ drumView: v })} data-drum-view-pick={v}>
                {v === 'staff' ? (lang === 'he' ? 'תווים' : 'Notation') : lang === 'he' ? 'מסלולים' : 'Lanes'}
              </Chip>
            ))}
          </div>
        </div>
        <div className="row" data-live-marks-row="1">
          <span>{lang === 'he' ? 'סימונים בזמן הנגינה' : 'Live marks'}</span>
          <div className="chips" role="radiogroup">
            {(['always', 'learning', 'never'] as LiveMarksPref[]).map((v) => (
              <Chip role="radio" key={v} on={(ds.liveMarks ?? 'learning') === v} onClick={() => onChange({ liveMarks: v })} data-live-marks={v}>
                {v === 'always' ? (lang === 'he' ? 'תמיד' : 'Always') : v === 'learning' ? (lang === 'he' ? 'בזמן הלמידה' : 'While learning') : lang === 'he' ? 'אף פעם' : 'Never'}
              </Chip>
            ))}
          </div>
        </div>
        {notation}
        {toggle('inPath', tx.inPath)}
        {toggle('inWorkout', tx.inWorkout)}
        <Button size="md" variant="ghost" onClick={onCalib} data-kit-open="1">
          {lang === 'he' ? 'המערכת: מיפוי, עוצמות, השהיה' : 'Kit: mapping, velocity, latency'}
        </Button>
      </div>
    );
  return (
    <div className="drill-opts card">
      {toggle('showFingering', tx.fingering)}
      <div className="row">
        <span>{tx.order}</span>
        {seg('keyOrder', tx.orders)}
      </div>
      {/* owner 2026-11-25: practice flows on its own everywhere — no "continuous practice" switch here any more (L-001
          wins over L-067's button); the settings page still says what it does, so the learner knows where it went */}
      <div className="row row-col" data-drills-continuous="1">
        <span>{lang === 'he' ? 'תרגול רציף: תמיד פועל' : 'Continuous practice: always on'}</span>
        <small className="muted">
          {lang === 'he'
            ? 'אחרי ביצועים נקיים הטמפו עולה; ביעד עוברים לתרגיל או לסולם הבא, בסדר הסולמות שכאן.'
            : 'Clean takes raise the tempo; at the target it moves on to the next exercise or key, in the key order above.'}
        </small>
      </div>
      {notation}
      {(ds.instrument ?? 'piano') !== 'piano' && (
        <>
          <div className="row">
            <span>{tx.gView}</span>
            {seg('guitarView', tx.gViews)}
          </div>
          <Toggle checked={!!ds.showPicking} onChange={(on) => onChange({ showPicking: on })} label={tx.picking} />
        </>
      )}
      {ds.instrument === 'piano' && (
        // 0.67 (owner): a keyboard without MIDI — hide the levels the microphone can't measure.
        <Toggle checked={!!ds.pianoMicOnly} onChange={(on) => onChange({ pianoMicOnly: on })} label={lang === 'he' ? <>מיקרופון בלבד (בלי <bdi>MIDI</bdi>): להסתיר שלבים שצריכים <bdi>MIDI</bdi></> : 'Microphone only (no MIDI): hide stages that need MIDI'} data-piano-mic-only="1" />
      )}
      <div className="row" data-live-marks-row="1">
        <span>{lang === 'he' ? 'סימונים בזמן הנגינה' : 'Live marks'}</span>
        <div className="chips" role="radiogroup">
          {(['always', 'learning', 'never'] as LiveMarksPref[]).map((v) => (
            <Chip role="radio" key={v} on={(ds.liveMarks ?? 'learning') === v} onClick={() => onChange({ liveMarks: v })} data-live-marks={v}>
              {v === 'always' ? (lang === 'he' ? 'תמיד' : 'Always') : v === 'learning' ? (lang === 'he' ? 'בזמן הלמידה' : 'While learning') : lang === 'he' ? 'אף פעם' : 'Never'}
            </Chip>
          ))}
        </div>
      </div>
      {toggle('inPath', tx.inPath)}
      {toggle('inWorkout', tx.inWorkout)}
      <Toggle checked={ds.focusWeakKeys !== false} onChange={(on) => onChange({ focusWeakKeys: on })} label={lang === 'he' ? 'דגש על סולמות חלשים' : 'Focus on weak keys'} data-focus-weak-keys="1" />
      <Toggle checked={ds.variations !== false} onChange={(on) => onChange({ variations: on })} label={lang === 'he' ? 'וריאציות (דינמיקה, ליקים)' : 'Variations (dynamics, licks)'} data-variations="1" />
      <Button size="md" variant="ghost" onClick={onCalib}>
        {tx.calib}
      </Button>
      {/* SPEC-PRESENTATION-MODES (owner Q8, mock set-after): the "Show: Staff / Keyboard / Both" row is gone */}
      {(ds.instrument ?? 'piano') === 'piano' && (
        <p className="secnote drill-opts-note" data-keyboard-mode-note="1">
          {lang === 'he' ? 'האצבוע מופיע על התווים. המקלדת מופיעה כאופן משלה כשהיא עוזרת לך, אף פעם לא מתחת לתווים.' : 'Fingering shows on the staff. The keyboard appears as its own mode when it helps you, never under the staff.'}
        </p>
      )}
    </div>
  );
}

/**
 * MEASUREMENT-AUDIT B7: the velocity range from several presses at each end (their medians), then an optional p / mf /
 * f check that the three levels come out apart. One stray press no longer moves every band.
 */
function Calibration({ lang, cal, onSave }: { lang: Lang; cal: DrillCalibration; onSave: (c: DrillCalibration) => void }) {
  const tx = T[lang];
  const [c, setC] = useState(cal);
  const [listen, setListen] = useState<'min' | 'max' | 'p' | 'mf' | 'f' | null>(null);
  const [got, setGot] = useState<Record<'min' | 'max' | 'p' | 'mf' | 'f', number[]>>({ min: [], max: [], p: [], mf: [], f: [] });
  const off = useRef<(() => void) | null>(null);
  useEffect(() => () => off.current?.(), []);
  const capture = (which: 'min' | 'max' | 'p' | 'mf' | 'f') => {
    off.current?.();
    setListen(which);
    setGot((g) => ({ ...g, [which]: [] }));
    const vs: number[] = [];
    off.current = midi.onNote((_m, on, _at, vel) => {
      if (!on) return;
      vs.push(vel);
      setGot((g) => ({ ...g, [which]: [...vs] }));
      if (vs.length >= CAL_PRESSES) {
        setListen(null);
        off.current?.();
        off.current = null;
      }
    });
  };
  const range = calFromPresses(got.min, got.max);
  const cur = range ? { ...c, ...range } : c;
  if (range && (range.velMin !== c.velMin || range.velMax !== c.velMax)) setC(cur);
  const chk = got.p.length >= 3 && got.mf.length >= 3 && got.f.length >= 3 ? checkLevels(cur, got.p, got.mf, got.f) : null;
  return (
    <div className="drill-opts card" data-vel-cal="1">
      <div className="row">
        <span>{tx.range}</span>
        <b dir="ltr">
          {cur.velMin} – {cur.velMax}
        </b>
      </div>
      <p className="field-hint">{MT.velHow[lang]}</p>
      <div className="row">
        <Button size="md" variant={listen === 'min' ? 'primary' : 'tonal'} onClick={() => capture('min')} data-cal-soft={got.min.length}>
          {tx.softest} <bdi dir="ltr">{got.min.length}/{CAL_PRESSES}</bdi>
        </Button>
        <Button size="md" variant={listen === 'max' ? 'primary' : 'tonal'} onClick={() => capture('max')} data-cal-loud={got.max.length}>
          {tx.loudest} <bdi dir="ltr">{got.max.length}/{CAL_PRESSES}</bdi>
        </Button>
      </div>
      {range && (
        <>
          <p className="field-hint">{MT.velCheck[lang]}</p>
          <div className="row">
            {(['p', 'mf', 'f'] as const).map((l) => (
              <Button key={l} size="sm" variant={listen === l ? 'primary' : 'ghost'} onClick={() => capture(l)} data-cal-level={l}>
                <bdi dir="ltr">
                  {l} {got[l].length}/{CAL_PRESSES}
                </bdi>
              </Button>
            ))}
          </div>
          {chk && <p className={`field-hint ${chk.apart ? '' : 'warn'}`} data-cal-check={chk.apart ? 'ok' : 'bad'}>{(chk.apart ? MT.velCheckOk : MT.velCheckBad)[lang]}</p>}
        </>
      )}
      <Button size="md" variant="primary" onClick={() => (off.current?.(), onSave({ ...cur, velMax: Math.max(cur.velMax, cur.velMin + 10) }))}>
        {tx.save}
      </Button>
    </div>
  );
}

type LevelTestProps = { lang: Lang; ds: DrillSettings; /** SPEC-CONTENT-PREREQ B.2: the learner's phrases (an improvisation probe's own licks). */ lickBook?: LickBook; cal: DrillCalibration; items: Record<string, ItemState>; onTake: DrillsProps['onTake']; /** §5.5: the level test's fast-path take sounds toCell. */ onDiag?: (op: DiagOp) => void; /** A part (or the test) ended: its placement, written at once (levelTestSaved.ts partWriter). */ onPart: PartWrite; /** The test's screen is left (nothing is written here). */ onDone: () => void; /** §2.3: what the test covers (default the whole course). */ scope?: LtScope; /** §3.1: settings.drillStart (the legacy base of the starts fold). */ legacyStarts?: Partial<Record<FamilyId, number>>; /** The course's self-report ("well" is a prior). */ report?: 'new' | 'bit' | 'well' | null; midiOctave: number; onOctave: (o: number) => void; onBassTuning?: (t: string) => void; kit?: Settings['drumKit']; /** SPEC-JAZZ-FOLD: the jazz pack is closed in the course — no jazz sections or steps. */ noJazz?: boolean; /** SPEC-TRACKS: the learner's chosen tracks (tracksOf): the piano test asks only their sections. */ tracks?: readonly TrackId[]; /** The mockup's runner header: "Level test" with the part's progress as its subtitle (null off a probe). */ onHead?: (progress: string | null) => void; /** Begin at once (no intro; a saved run still offers Resume). */ autoBegin?: boolean };
/** The playing level test: piano runs the section test (SPEC-LEVEL-TEST); the other instruments their probes. */
function TechLevelTest({ onTestEnd, onTestActive, ...p }: LevelTestProps & { bassTuning?: string; onTestEnd?: DrillsProps['onTestEnd']; onTestActive?: DrillsProps['onTestActive'] }) {
  // TV §4.2 step 5 (build shape from BADGES v8): the counts, the complete flag, the course (captured at mount) and the
  // end prop live in refs; ONE effect with empty deps calls onTestEnd exactly once from the unmount cleanup, so every way
  // out (Done, header back, a menu or Android back) ends the same way. A reload gives no unmount: no row (D19).
  const counts = useRef({ takes: 0, clean: 0 });
  const complete = useRef(false);
  const course = useRef<CourseId>(courseOfInstrument(p.ds.instrument));
  const end = useRef(onTestEnd);
  end.current = onTestEnd;
  const active = useRef(onTestActive);
  active.current = onTestActive;
  useEffect(() => {
    active.current?.(true);
    return () => {
      active.current?.(false);
      const c = counts.current;
      if (c.takes > 0) end.current?.(complete.current, { ...c }, course.current);
    };
  }, []);
  // owner decision 2026-12-18 (SPEC-LEVEL-TEST-ADAPTIVE): a test take earns the per-take XP of any practice take; it
  // joins no session tally; its events are test events (placement data only)
  const onTake: LevelTestProps['onTake'] = (st, evs, xp, m) => {
    counts.current = { takes: counts.current.takes + 1, clean: counts.current.clean + (m?.verdict === 'clean' ? 1 : 0) };
    return p.onTake(st, evs.map((e) => ({ ...e, test: true as const })), xp, m ? { ...m, test: true } : m);
  };
  // `complete` (a whole-course test finished: its bonus) is set as its end is written, before any way out
  const onPart: PartWrite = (result, whole) => {
    if (whole) complete.current = true;
    return p.onPart({ ...result, takes: Math.max(counts.current.takes, result.takes), clean: Math.max(counts.current.clean, result.clean) }, whole);
  };
  return <SectionLevelTest {...p} onTake={onTake} onPart={onPart} />;
}

/** The level test's words (docs/mock-level-test.html W; SPEC-LEVEL-TEST-ADAPTIVE §6.3). Areas are English names in their
 *  own isolate; a unit's name is the registry's per language. */
export const LT_TX = {
  en: {
    areaNote: 'This test places the area. The next level itself opens by practice.',
    intro: 'One take per check, at the level’s own tempo. A clean take goes up, a miss comes down, until your level is found. About 20 minutes a part; it stops and resumes any time.',
    start: 'Start',
    resume: 'Continue the test',
    startOver: 'Start over',
    skip: 'Skip the test',
    tooHard: TOO_HARD.en,
    lvl: (n: number) => `Level\u00a0${n}`,
    prog: (d: number, g: number, m: number) => `${d === 1 ? 'One sub-area' : countNoun(d, 'sub-areas', 'en')} done\u00a0· ${g} to go\u00a0· ${m} min left`,
    progFirst: (n: number, m: number) => `${n === 1 ? 'One sub-area' : countNoun(n, 'sub-areas', 'en')} · ${testHeaderLine('en', { minutes: m, parts: 1 })}`,
    tempo: (n: number) => `· Level\u00a0${n} tempo`,
    major: 'major',
    minor: 'minor',
    lgFirst: 'What this take asks',
    lgNew: 'changed since the last take',
    check: 'One more check',
    stop: 'Stop here',
    mvUpRoom: (n: number) => `Clean with room — up to Level\u00a0${n}`,
    mvUp: (n: number) => `Clean — up to Level\u00a0${n}`,
    mvMiss: (a: number, b: number) => `Level\u00a0${a} missed — down to Level\u00a0${b}`,
    mvAlmost: (a: number, b: number) => `Almost at Level\u00a0${a} — down to Level\u00a0${b}`,
    mvConfirm: (n: number) => `Borderline — one more check at Level\u00a0${n}`,
    mvPlaced: 'Level',
    mvStart: 'just starting',
    mvAgree: (n: number) => `agrees at Level\u00a0${n} — the rest placed with it`,
    mvPassive: (n: number) => `Level\u00a0${n}, from your other takes`,
    mvDedicated: 'One check for what other takes cannot show',
    mvCapped: (n: number) => `up to Level\u00a0${n}, the level of what it builds on`,
    next: 'Next',
    noneYet: 'Every area starts at its beginning: practice opens the next level.',
    was: (n: number) => `was Level\u00a0${n}`,
    stays: (n: number) => `stays Level\u00a0${n}`,
    change: (a: number, b: number) => `Level\u00a0${a} → Level\u00a0${b}`,
    areaStartLine: 'is just starting',
    othersSame: 'Your other areas are unchanged.',
    asked: 'The task:',
    kept: 'Kept:',
    missed: 'Not kept:',
    saved: (n: number) => `Saved — part ${n} done`,
    // no discouraging zero: with nothing placed yet the line names only what is left
    savedSub: (d: number, g: number) => (d === 0 ? `${g} to go` : `${d === 1 ? 'One sub-area' : countNoun(d, 'sub-areas', 'en')} placed · ${g} to go`),
    savedNote: 'Placed areas count from now. The rest keep their current start; nothing is locked.',
    continueNow: 'Continue now',
    done: 'Done',
    yourLevels: 'Your levels',
    placedN: (n: number) => (n === 1 ? 'One sub-area placed' : `${countNoun(n, 'sub-areas', 'en')} placed`),
    takes: (n: number) => (n === 1 ? 'One take' : `${n} takes`),
    xpNote: '4 a clean take, 2 almost, 1 otherwise',
    bonus: 'Test bonus',
    placedArea: (n: number) => (n <= 0 ? 'Placed: First steps' : `Placed: Level\u00a0${n}`),
    placedSub: (n: number) => (n <= 0 ? 'First steps' : `Level\u00a0${n}`),
    areaStart: 'just starting',
    rep: 'Repertoire: measured by your pieces',
    practise: 'Start practicing',
    with: (a: string) => `with ${a}`,
    fromOther: 'from your other takes',
    ownTake: 'from your other takes + its own take',
    capped: (a: string) => `capped by ${a}`,
    preCap: (a: string) => `tested up to what ${a} needs`,
    lgPreCap: 'Tested only as high as the next topic needs. Its own test goes higher.',
    after: (a: string) => `comes after ${a}`,
    afterPre: 'comes after what it builds on',
    notMeasured: 'measured in practice',
    marks: 'What the marks mean',
    lgPlaced: 'Placed by this test. Practice confirms it; nothing is locked.',
    lgAgreed: 'Placed with two sub-areas of its area that agreed. Test it alone any time.',
    lgFromOther: 'Measured inside the takes of the other sub-areas (timing only from takes with every note right); no take of its own.',
    lgOwnTake: 'The baseline from the other takes, then one or two takes of its own for what they cannot show (swing, contrast, pedal).',
    lgCapped: 'Not tested above what it builds on proved. When that rises, test it again with one tap.',
    // the level number never wraps away from its word (a no-break space): "Level\u00a04." stays on one line
    readBehind: (r: number | null, all: boolean) => `${r === null || r <= 0 ? 'is just starting' : `is behind: Level\u00a0${r}`}; ${all ? 'every other area' : 'most other areas'} came out higher.`,
    lgAfter: 'Its exercises build on an area not proven yet; it joins when that area reaches its level.',
    lgStart: 'Its first level is still ahead; practice starts there.',
    lgPractice: 'One take cannot judge it; your practice measures it.',
  },
  he: {
    areaNote: 'המבחן הזה משבץ את התחום. הרמה הבאה עצמה נפתחת בתרגול.',
    intro: 'ניסיון אחד לכל בדיקה, בקצב של הרמה. ניסיון נקי עולה, טעות יורדת, עד שהרמה שלך נמצאת. כ־20 דקות לחלק; אפשר לעצור ולהמשיך מתי שרוצים.',
    start: 'להתחיל',
    resume: 'להמשיך את המבחן',
    startOver: 'להתחיל מחדש',
    skip: 'לדלג על המבחן',
    tooHard: TOO_HARD.he,
    lvl: (n: number) => `רמה\u00a0${n}`,
    prog: (d: number, g: number, m: number) => `${d === 1 ? 'תת־תחום אחד נעשה' : `${d} תת־תחומים נעשו`}\u00a0· עוד ${g}\u00a0· עוד ${m} דק׳`,
    progFirst: (n: number, m: number) => `${n === 1 ? 'תת־תחום אחד' : `${n} תת־תחומים`} · ${testHeaderLine('he', { minutes: m, parts: 1 })}`,
    tempo: (n: number) => `· קצב של רמה\u00a0${n}`,
    major: 'מז׳ור',
    minor: 'מינור',
    lgFirst: 'מה הניסיון הזה מבקש',
    lgNew: 'השתנה מאז הניסיון הקודם',
    check: 'עוד בדיקה',
    stop: 'לעצור כאן',
    mvUpRoom: (n: number) => `נקי עם מרווח — עולים לרמה\u00a0${n}`,
    mvUp: (n: number) => `נקי — עולים לרמה\u00a0${n}`,
    mvMiss: (a: number, b: number) => `רמה\u00a0${a} לא יצאה — יורדים לרמה\u00a0${b}`,
    mvAlmost: (a: number, b: number) => `כמעט ברמה\u00a0${a} — יורדים לרמה\u00a0${b}`,
    mvConfirm: (n: number) => `על הגבול — עוד בדיקה אחת ברמה\u00a0${n}`,
    mvPlaced: 'רמה',
    mvStart: 'בהתחלה',
    mvAgree: (n: number) => `מסכים על רמה\u00a0${n} — השאר ממוקם איתו`,
    mvPassive: (n: number) => `רמה\u00a0${n}, מהנגינה שלך עד עכשיו`,
    mvDedicated: 'בדיקה אחת למה שלא נשמע בשאר',
    mvCapped: (n: number) => `עד רמה\u00a0${n}, הרמה של מה שהוא בנוי עליו`,
    next: 'הבא',
    noneYet: 'כל תחום מתחיל מההתחלה: התרגול פותח את הרמה הבאה.',
    was: (n: number) => `היה רמה\u00a0${n}`,
    stays: (n: number) => `נשאר ברמה\u00a0${n}`,
    change: (a: number, b: number) => `רמה\u00a0${a} ← רמה\u00a0${b}`,
    areaStartLine: 'בהתחלה',
    othersSame: 'שאר התחומים לא השתנו.',
    asked: 'המשימה:',
    kept: 'נשמר:',
    missed: 'לא נשמר:',
    saved: (n: number) => `נשמר — חלק ${n} הסתיים`,
    savedSub: (d: number, g: number) => (d === 0 ? `עוד ${g}` : `${d === 1 ? 'תת־תחום אחד שובץ' : `${d} תת־תחומים שובצו`} · עוד ${g}`),
    savedNote: 'התחומים ששובצו נספרים מעכשיו. השאר נשארים בנקודת ההתחלה שלהם; שום דבר לא נעול.',
    continueNow: 'להמשיך עכשיו',
    done: 'סיום',
    yourLevels: 'הרמה שלך',
    placedN: (n: number) => (n === 1 ? 'תת־תחום אחד שובץ' : `${n} תת־תחומים שובצו`),
    takes: (n: number) => (n === 1 ? 'ניסיון אחד' : `${n} ניסיונות`),
    xpNote: '4 לניסיון נקי, 2 לכמעט, 1 לשאר',
    bonus: 'בונוס מבחן',
    placedArea: (n: number) => (n <= 0 ? 'שיבוץ: צעדים ראשונים' : `שיבוץ: רמה\u00a0${n}`),
    placedSub: (n: number) => (n <= 0 ? 'צעדים ראשונים' : `רמה\u00a0${n}`),
    areaStart: 'בהתחלה',
    rep: 'נמדד לפי היצירות שלך',
    practise: 'לתרגל',
    with: (a: string) => `עם ${a}`,
    fromOther: 'מהנגינה שלך עד עכשיו',
    ownTake: 'מהנגינה שלך ועוד ניסיון משלו',
    capped: (a: string) => `מוגבל בגלל ${a}`,
    preCap: (a: string) => `נבדק עד הנדרש ל־${a}`,
    lgPreCap: 'נבדק רק עד מה שהנושא הבא צריך. מבחן משלו בודק גבוה יותר.',
    after: (a: string) => `אחרי ${a}`,
    afterPre: 'אחרי מה שהוא בנוי עליו',
    notMeasured: 'נמדד בתרגול',
    marks: 'מה הסימנים אומרים',
    lgPlaced: 'שובץ במבחן הזה. התרגול מאשר אותו; שום דבר לא נעול.',
    lgAgreed: 'שובץ עם שני תת־תחומים של התחום שהסכימו. אפשר לבדוק אותו לבד מתי שרוצים.',
    lgFromOther: 'נמדד בתוך הניסיונות של תתי־התחומים האחרים (זמן רק מניסיונות בלי צליל שגוי); בלי ניסיון נפרד.',
    lgOwnTake: 'הבסיס מהניסיונות האחרים, ועוד ניסיון אחד או שניים משלו למה שהם לא מראים (סווינג, ניגוד, פדל).',
    lgCapped: 'לא נבדק מעל מה שהוא בנוי עליו. כשזה עולה, אפשר לבדוק אותו שוב בנגיעה.',
    readBehind: (r: number | null, all: boolean) => `${r === null || r <= 0 ? 'רק מתחילה' : `מאחור: רמה\u00a0${r}`}; ${all ? 'כל שאר התחומים יצאו' : 'רוב התחומים האחרים יצאו'} גבוהים יותר.`,
    lgAfter: 'התרגילים שלו בנויים על תחום שעוד לא הוכח; הוא נכנס כשהתחום הזה מגיע לרמה שלו.',
    lgStart: 'הרמה הראשונה שלו עוד לפניך; התרגול מתחיל שם.',
    lgPractice: 'ניסיון אחד לא מספיק כדי לשפוט אותו; התרגול שלך מודד אותו.',
  },
};

/** An English area name in its own isolate (CLAUDE.md: English area names go in a <bdi>). */
const AreaName = ({ course, area }: { course: CourseId; area: string }) => (
  <bdi dir="ltr" lang="en" translate="no" data-test-area={area}>
    {axisNameText(course, area)}
  </bdi>
);


/** §3.6: what a take shows the passive units — notes clean, notes played, the timing severity (1 = at its limit). */
function passiveObsOf(m: TakeMetrics, d: Drill): LtPassiveObs {
  return { notesClean: (m.accuracy ?? 0) >= 1, notes: d.notes.length, sev: passiveSeverity(m, d.goal.articulation) };
}
/** analyze.ts's verdict, named as the level test names it (a test take 'not' is a 'miss'). */
const LT_OF_VERDICT: Record<NonNullable<TakeMetrics['verdict']>, LtOutcome> = { clean: 'clean', almost: 'almost', not: 'miss' };
const outcomeOf = (m: TakeMetrics): LtOutcome => LT_OF_VERDICT[m.verdict];

/** The playing level test on the one engine (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4): units, bracket search, sittings. */
/** "Level 2" (the word for a level in Hebrew is רמה). */
const T_LEVEL = { en: (n: number) => `Level\u00a0${n}`, he: (n: number) => `רמה\u00a0${n}` };
function SectionLevelTest({ autoBegin, lang, ds, lickBook, cal, items, onTake, onDiag, onPart, onDone, midiOctave, onOctave, kit, bassTuning, noJazz, tracks, report, scope, onHead }: LevelTestProps & { bassTuning?: string }) {
  const tx = LT_TX[lang];
  // SPEC-CONTENT-PREREQ B: the improvisation level test (its header line, its note and Stop words; mockup frame 8)
  const improv = isImprovScope(scope);
  const inst = ds.instrument ?? 'piano';
  const course = courseOfInstrument(ds.instrument);
  // owner 2026-12-22: a reading probe shows a passage never shown before (ui/freshReading.ts) — this screen's showings are
  // salted by its own run id, so leaving the test and coming back (the test keeps its place) shows a new passage
  const ltRun = useRef(`lt${Date.now().toString(36)}`);
  const readSrc = useReadingSources(readsLibraryOn(ds.instrument), lang === 'he' ? 'he' : 'en');
  const byMic = inputSource(inputKindOf(inst)).src !== 'midi';
  // the main track: piano units carry a track whenever tracks exist (one chosen track too; testUnits defaults to classical first)
  const lane = inst === 'piano' ? (tracks?.[0] ?? 'classical') : '';
  const loaded = useRef<Progress | null>(null);
  const [progReady, setProgReady] = useState(false);
  useEffect(() => {
    let live = true;
    void store.loadProgress().then((p) => {
      if (live) (loaded.current = p), setProgReady(true);
    });
    return () => {
      live = false;
    };
  }, []);
  const cat = useMemo(() => familiesOf(inst), [inst]);
  const levelById = useMemo(() => new Map(cat.flatMap((f) => f.levels.map((l) => [l.id, { lv: l, fam: f }] as const))), [cat]);
  // the steps this player's setup shows (add-ons, the bass track and tuning, a pad or acoustic kit, the jazz pack, by
  // microphone only what a microphone can measure): the registry's stepOk
  const drillFor = (id: string, key?: number | null): Drill | null => stepDrillOf(levelById, inst, bassTuning, id, key);
  // §3.5 the learner's record per step x key (the item the step's spec makes in that key; -1: the keyless step)
  const keyTakesOf = (id: string, key: number): number => {
    const lv = levelById.get(id)?.lv;
    if (!lv) return 0;
    const k = key < 0 ? (Array.isArray(lv.keys) ? lv.keys[0] : 0) : key;
    return items[itemIdOf({ ...lv.specs[0], key: k })]?.takes ?? 0;
  };
  const units = useMemo(
    () => levelTestUnitsOf({ ds, bassTuning, kit, noJazz: !!noJazz, tracks, byMic }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cat, inst, tracks, bassTuning, kit, noJazz],
  );
  const edges = useMemo(() => testEdges(units), [units]);
  const unitAreaOf = (k: string): string => units.find((u) => u.key === k)?.area ?? '';
  // the size of a step's probe at a level (levelTest/fit.ts: no probe harder than the level above)
  const sizes = useRef(new Map<string, ReturnType<typeof probeSize> | null>());
  const sizeOf = (id: string, level: number) => {
    const k = `${id}|${level}`;
    if (!sizes.current.has(k)) {
      const d = drillFor(id);
      const area = units.find((u) => u.steps.some((s) => s.id === id))?.area ?? '';
      sizes.current.set(k, d ? probeSize(d, levelProbeBpm(d, area, level)) : null);
    }
    return sizes.current.get(k)!;
  };
  const catalogue = useMemo(() => String(units.reduce((h, u) => (h * 31 + u.steps.length + u.levels.length * 7) >>> 0, units.length)), [units]);
  const ctx = useRef<LtCtx | null>(null);
  const makeCtx = (p: Progress | null): LtCtx => {
    const placed = p ? placedRecsOf(p.axisRows, course) : {};
    // §5.4: a re-test leads with the areas flagged for re-test (practice ≥ 2 levels from the placed level)
    const flagged = new Set(p ? retestAreasOf(p, course, { byMic, tracks: tracks ?? undefined }).map((r) => r.area) : []);
    const takes: Record<string, number> = {};
    const last: Record<string, number> = {};
    for (const it of Object.values(items)) {
      if (!it) continue;
      takes[it.family] = (takes[it.family] ?? 0) + (it.takes ?? 0);
      const t = Date.parse(it.last ?? '');
      if (Number.isFinite(t)) last[it.family] = Math.max(last[it.family] ?? 0, t);
    }
    // owner 2026-12-20 (area-level-min-rule): the known level is the placed or the earned one, fresh when its unit's families were
    // practised within KNOWN_FRESH_DAYS (the test starts AT a fresh level, one below a stale one); sibling agreement needs the
    // unit's own practice level
    const prac = practiceLevelsOf(course, { drillItems: items, vocal: undefined });
    const unitOf = new Map(units.map((u) => [u.key, u]));
    const nowMs = Date.now();
    const lastOfUnit = (u: { steps: readonly { family: string }[] }): number | null => {
      const ls = [...new Set(u.steps.map((s) => s.family))].map((f) => last[f]).filter((x): x is number => x !== undefined);
      return ls.length ? Math.max(...ls) : null;
    };
    const best = (...xs: (number | null | undefined)[]): number | null => {
      const ys = xs.filter((x): x is number => typeof x === 'number');
      return ys.length ? Math.max(...ys) : null;
    };
    // SPEC-CONTENT-PREREQ B.2: the learner's takes of each rule (its `:con-<id>` items): the probe's rule is the least practised
    const conTakes: Record<string, number> = {};
    for (const it of Object.values(items)) if (it) for (const x of it.itemId.matchAll(/:con-([a-z0-9-]+?)(?=:con-|$)/g)) conTakes[x[1]] = (conTakes[x[1]] ?? 0) + (it.takes ?? 0);
    return {
      units,
      edges,
      known: (k) => {
        const u = unitOf.get(k);
        return u ? best(prac.subs[u.sub], (placed[u.area] as { subs?: Record<string, number> } | undefined)?.subs?.[u.sub]) : null;
      },
      knownArea: (a) => best(placedT(placed[a]), prac.areas[a]),
      practice: (k) => {
        const u = unitOf.get(k);
        return u ? (prac.subs[u.sub] ?? null) : null;
      },
      fresh: (k) => {
        const u = unitOf.get(k);
        if (!u) return false;
        // a unit with a level of its own is fresh by its own practice; one that falls back on its area's level, by any unit of the area
        const own = best(prac.subs[u.sub], (placed[u.area] as { subs?: Record<string, number> } | undefined)?.subs?.[u.sub]) !== null;
        return knownFresh(own ? lastOfUnit(u) : Math.max(0, ...units.filter((x) => x.area === u.area).map((x) => lastOfUnit(x) ?? 0)) || null, nowMs);
      },
      retest: (a) => flagged.has(a),
      // ("New to this" starts at the bottom: the first check is a Level 0 one)
      selfLevel: report === 'well' ? SELF_REPORT_WELL_TIER : report === 'new' ? 0 : null,
      cleanSteps: new Set(),
      use: { takes, last, sizeOf, keyTakesOf: keyTakesOf, stepTakesOf: (id) => stepKeys(id).reduce((n, k) => n + keyTakesOf(id, k), 0) || keyTakesOf(id, -1) },
      keysOf: (id, at) => (at ? stepKeysAt(id, at.level) : stepKeys(id)),
      secondsOf: () => 45,
      // SPEC-CONTENT-PREREQ B.2: an improvisation probe = the plain stage + one rule of its level (improv/testProbe.ts)
      variantOf: (id, key, _level, asked) => {
        const d = drillFor(id, key);
        return d?.goal.stage ? probeRuleOf(d, { inputs: { midi: !byMic }, licks: true, asked, takesOf: (r) => conTakes[r] ?? 0, seed: session.current }) : null;
      },
      stepModes: (id, key) => {
        const d = drillFor(id, key);
        return d ? stepModesOf(d) : null;
      },
      // owner 2026-12-21: a bare name (no chart on screen) only for a name taught and played from the notation
      symbolOk: (id, key) => {
        const d = drillFor(id, key);
        return !d || !!d.chart?.length || (symbolTaught(d, items) && playedFromNotation(d, items));
      },
      // the mode rule's item size (presentationMode.ts): distinct onsets and the octave span of the probe's drill
      stepShape: (id, key) => {
        const d = drillFor(id, key);
        if (!d || !d.notes.length) return null;
        const ps = d.notes.map((n) => n.pitch);
        return { notes: new Set(d.notes.map((n) => n.beat)).size, octaves: Math.ceil((Math.max(...ps) - Math.min(...ps) + 1) / 12) };
      },
    };
  };
  const [st, setSt0] = useState<LtState | null>(null);
  const setSt = (s: LtState) => {
    setSt0(s);
    saveTest(course, s);
  };
  const saved = useMemo(() => loadSavedTest(course, scope), [course]); // eslint-disable-line react-hooks/exhaustive-deps
  const begin = (resume: boolean) => {
    ctx.current = makeCtx(loaded.current);
    // SPEC-READ-PREVIEW: a new test forgets the burns of an earlier one (a resumed test keeps its own)
    if (!(resume && saved)) clearBurns(`lt:${course}:`);
    const s0 = resume && saved ? ltOnCatalogue(saved.sitting.ended ? ltNextSitting(saved) : saved, catalogue) : openLevelTest(scope ?? { kind: 'course' }, ctx.current, { seed: ltSeed(`${course}:${Date.now()}`), catalogue });
    setSt(s0);
  };
  // SPEC-CONTENT-PREREQ B: the offer said what the test is; its Start opens the first probe (a saved run shows Resume)
  const began = useRef(false);
  useEffect(() => {
    if (!autoBegin || !progReady || began.current || saved || st) return;
    began.current = true;
    begin(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoBegin, progReady, saved, st]);
  const [last, setLast] = useState<TakeMetrics | null>(null);
  const [take, setTake] = useState(0);
  const [result, setResult] = useState<{ run: UnitsRun; keep: Record<string, number>; takes: number; xp: number; complete: boolean; bonus: boolean; before?: Record<string, number | null> } | null>(null);
  // the reviewed take: its state after the engine recorded it (the move line reads its `last`), shown until the learner goes on
  const [review, setReview] = useState<LtState | null>(null);
  const session = useRef(`t${Date.now().toString(36)}`);
  const n = useRef(0);
  const gate = useBriefGate();
  const levelDiag = (d: Drill, m: TakeMetrics, played: PlayedNote[], channel: string, measured: boolean): DiagResult | null => shadowDiag({ site: 'level', drill: d, m, played, clickBpm: d.startBpm, timed: true, channel, measured });
  /** §5.5: a level-test step's exact-match fast path — graded + line; it sounds the sibling's cell (never the looked mark). */
  const levelFast = (d: Drill, m: TakeMetrics, played: PlayedNote[], channel: string, measured: boolean): DiagResult | null => {
    try {
      const src = m.src ?? inputSource(d).src;
      const t0 = performance.now();
      const out = fastPath({ drill: d, m, played, per: npbOf(d), clickBpm: d.startBpm, cal, src, timed: !d.untimed && !d.rubatoOnly, site: 'level', d4: { channel, measuredSection: measured, hiddenHeard: hiddenHeard(d), briefNamesHands: noteMatcherScope(d.spec) }, hasState: (id) => !!items[id], micLive: true, now: () => performance.now(), deadline: t0 + 50 });
      const fo = fastOutcome(out, d.itemId, src);
      if (!fo) return null;
      if (fo.fire && fo.soundTo) {
        const cell = fo.fire.toCell;
        const at = new Date().toISOString();
        markSounded(cell);
        const ids = Object.keys(items).filter((id) => cellKeyOfId(id) === cell);
        if (ids.length) onDiag?.({ k: 'sound', ids, at });
      }
      return fo.r;
    } catch {
      return null;
    }
  };
  const c = ctx.current;
  const nx = st && c && !result && !review ? ltNextProbe(st, c) : null;
  const shown = useRef<ReturnType<typeof ltNextProbe> | null>(null);
  if (nx) shown.current = nx;
  const view = review ? shown.current : nx;
  // the engine's pending probe is saved before it shows (§5.4)
  useEffect(() => {
    if (nx && st && nx.state !== st && nx.state.pending !== st.pending) saveTest(course, nx.state);
  });
  const probe = view?.kind === 'probe' ? view.probe : null;
  const unit = probe && c ? (c.units.find((u) => u.key === probe.unit) ?? null) : null;
  // §3.3: the probe's drill — its step in its key, at testProbeBpm of the level's target (the tempo engine's API)
  const drill = useMemo(() => {
    if (!probe) return null;
    const d2 = drillFor(probe.step, probe.key);
    if (!d2) return null;
    // a reading probe: a fresh passage of its step (level) in its key, noted as seen as it shows
    // (at Level 0 the app's own short passage, never a library excerpt: no dynamics, nothing but the notes)
    const d1 = isReadingCall(d2.spec) ? servedReading(d2, `${ltRun.current}.${take}`, { sources: probe.level > 0 ? readSrc : null, items }) : d2;
    // SPEC-LH-COMP-AXIS §3.1: an improvisation stage probe serves the learner's at-level comping rung (never the frontier;
    // the test does not grade the left hand: the verdict is the right hand's, §4)
    const d0 = lhCompTake(d1, lhLearnerOf(knownLearner(items, knownLevelsNow(items))), { kind: 'test', mic: inputSource(d1).src !== 'midi' });
    // SPEC-CONTENT-PREREQ B.2: an improvisation stage — its one rule, the library licks up to its level, the probe tempo (a free
    // first probe where the stage has a free stage; the borderline confirmation one tempo step up)
    if (d0.goal.stage) return stageProbeDrill(d0, { rule: (probe.variant as ConId | undefined) ?? null, first: !!probe.firstOfUnit, up: !!probe.tempoUp, licks: probeLickIds(probe.level, lickPoolIds(items, lickBook)), inputs: { midi: !byMic }, today: { book: lickBook, items, hold: todayHold } });
    if (d0.untimed || d0.rubatoOnly) return d0;
    // owner 2026-12-21 ("Echo timing"): a by-ear echo opens the unit in free time (own time, own pulse); its next echo probes
    // start at the engine's slow start and rise by its step, never past the probe tempo (tempo/start.ts echoProbeBpm)
    const prior = (view?.state ?? st)?.units[probe.unit]?.probes ?? [];
    const echo = echoProbeDrill(d0, echoesBefore(prior, (r) => { const x = drillFor(r.step, r.key); return !!x && isEchoCall(x); }), itemTargetBpm(d0));
    if (echo) return echo;
    return { ...d0, startBpm: levelProbeBpm(d0, unitAreaOf(probe.unit), probe.level) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [probe?.unit, probe?.step, probe?.key, probe?.level, probe?.variant, probe?.tempoUp, take]);
  const prevChips = useRef<{ key: string; bpm: number; mode?: string } | null>(null);
  // a part's placement is written as the part ends (its "Saved" screen, a stop, the test's end), never by a button after it
  const partRef = useRef(onPart);
  partRef.current = onPart;
  const [writePart] = useState(() => partWriter((r, whole) => partRef.current(r, whole)));
  const savePart = (s: LtState, whole: boolean): Promise<unknown> => {
    if (!c) return Promise.resolve();
    const run = unitsRun(c.units, s, lane);
    return writePart(s, () => ({ course, starts: unitStarts(course, run), runs: [run], setup: { byMic }, lowerAreas: [], takes: s.takes, clean: run.clean.length }), whole);
  };
  useEffect(() => {
    if (nx?.kind === 'sitting-end') void savePart(nx.state, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nx?.kind, nx?.kind === 'sitting-end' ? nx.state.sitting.n : 0]);
  const finish = (s: LtState, complete: boolean) => {
    if (!c) return;
    const run = unitsRun(c.units, s, lane);
    const whole = complete && (scope?.kind ?? 'course') === 'course';
    // (the saved test is dropped only once this is written: no moment holds neither; owner decision 2026-12-18 (2): only a finished
    // whole-course test is "complete", it alone carries the test bonus)
    const written = savePart(s, whole);
    const p = loaded.current;
    const placedBefore = p && !whole && (scope?.kind ?? 'course') !== 'course' ? placedRecsOf(p.axisRows, course) : null;
    const before = placedBefore ? Object.fromEntries(run.areas.map((a) => [a.area, placedT(placedBefore[a.area])])) : undefined;
    const keep = p ? keptLevels({ ...p, drillItems: items }, { course, runs: [run], setup: { byMic } }, new Date().toISOString(), (lane || undefined) as TrackId | undefined) : {};
    setResult({ run, keep, takes: s.takes, xp: s.xp ?? 0, complete, bonus: whole && (!p || testBonusDue(p, course, new Date().toISOString())), ...(before ? { before } : {}) });
    if (complete) void written.then(() => saveTest(course, null, s.scope), () => undefined);
    else saveTest(course, s, s.scope);
  };
  const advanceTo = (s: LtState) => {
    setReview(null);
    setStoppedRead(false);
    setSt(s);
    setLast(null);
    setTake((t) => t + 1);
  };
  const record = (o: LtOutcome, obs?: LtPassiveObs, variantOk?: boolean, tooHard?: boolean): LtState | null => {
    if (!st || !c) return null;
    // owner 2026-12-21: a peek at the notes makes the take a staff take (a miss is then not a name miss: no re-probe)
    const base = nx?.state ?? st;
    const peeked = peekRef.current;
    const heardIt = heardRef.current;
    peekRef.current = false;
    heardRef.current = false;
    // owner 2026-12-22 (drills/takeAids.ts): Listen on a Reading probe / Show notes on a By-ear probe — the take does not move its unit
    return ltRecordTake(peeked && base.pending ? { ...base, pending: { ...base.pending, presentation: 'staff' } } : base, c, o, obs, variantOk, { heard: heardIt, shown: peeked, ...(tooHard ? { tooHard } : {}) });
  };
  const peekRef = useRef(false);
  const heardRef = useRef(false);
  // owner 2026-12-22: while a take runs the probe's chips and their legend give the score their room (the next line in view)
  const [taking, setTaking] = useState(false);
  // SPEC-STOPPED-TAKES rule 5: a way out while a probe's take runs ends the take first — after errors it is the probe's try
  const ended = useRef<LtState | null>(null);
  const endProbe = (): LtState | null => {
    ended.current = null;
    stopRunningTake('leave');
    return ended.current;
  };
  /** Too hard: the probe's try as it was played so far, else a miss of its own. */
  const tooHard = () => {
    const s2 = endProbe() ?? record('miss', undefined, undefined, true);
    if (s2) advanceTo(s2);
  };
  // a stopped reading passage was seen: another one comes, when the player is ready (a clean stop is no try)
  const readStops: StopHost = { kind: 'test', probe: true, onStop: (s) => byPlayer(s) && drill && isReadingCall(drill.spec) && (setStoppedRead(true), setTake((t) => t + 1)) };
  const [stoppedRead, setStoppedRead] = useState(false);
  const done = (mTake: TakeMetrics, played: PlayedNote[] = []) => {
    if (!drill || !unit || !probe) return;
    // the one reading bar (analyze.ts sightVerdict): a passage read at sight is judged here as everywhere else
    const m: TakeMetrics = unit.channel === 'reading' && !mTake.stopped ? { ...mTake, verdict: sightVerdict(mTake) } : mTake;
    const d = drill;
    const stt = items[d.itemId] ?? newItem(d);
    const measured = unit.area === 'reading' || unit.area === 'byear';
    const ldg0 = levelDiag(d, m, played, defaultChannel(d, stt), measured);
    const lf = levelFast(d, m, played, defaultChannel(d, stt), measured);
    const ldg = lf ?? markShown(ldg0);
    if (d.rubatoOnly && isEchoCall(d)) {
      // a free echo (owner 2026-12-21): a stage take, never a take at a tempo — it counts as the item's free take and moves no tempo
      onTake(withStageTake(stt, 'free', m), [], halfTakeXp(m), takeInfo(d, { ...m, bpm: 0 }, { stage: 'rubato', status: itemStatus(stt.takes ? stt : undefined, d.startBpm, itemTargetBpm(d)), tier: itemTier(d) }));
    } else {
      const lad = applyDrillTake({}, stt, m, d.startBpm, new Date().toISOString(), ds, { targetBpm: itemTargetBpm(d), channel: defaultChannel(d, stt), activeMs: drillTakeMs(d, d.startBpm), vary: hasDrawTable(d.spec), test: true });
      onTake(lad.state, drillEvents(d, m, new Date().toISOString(), session.current, n.current++), drillXp(m), takeInfo(d, m));
    }
    setLast(withDiag(m, ldg));
    prevChips.current = { key: `${drillKeyOf(d)}`, bpm: d.startBpm, mode: probe?.presentation ?? 'staff' };
    // B.2: the rule's own measure is logged with the probe; the outcome is the stage take's (TEST_RULE_GATES)
    const met = probe.variant ? probeRuleMet(m, probe.variant) : undefined;
    const s = record(probeOutcome(outcomeOf(m), met), m.stopped ? undefined : passiveObsOf(m, d), met);
    if (!s) return;
    // (kept at once: the check is over, so leaving the test before the result is read is no way back to it)
    saveTest(course, s);
    ended.current = s;
    // owner 2026-12-22: the result stays until the learner goes on (the result strip: any key, the pedal or Next); Stop here stays open
    setReview(s);
  };
  // (the result keeps the take's frame: the music stays where it was played, the strip in the place of Stop)
  useTakeFrame(!!review);
  // the move line of the last take (§6.3)
  const moveLine = (mv: LtMove | null, s: LtState): ReactNode => {
    if (!mv || !c) return null;
    const nameOf = (k: string) => c.units.find((u) => u.key === k)?.name[lang] ?? k;
    if (mv.kind === 'up') return mv.room ? tx.mvUpRoom(mv.to) : tx.mvUp(mv.to);
    if (mv.kind === 'down') return mv.almost ? tx.mvAlmost(mv.from, mv.to) : tx.mvMiss(mv.from, mv.to);
    if (mv.kind === 'confirm') return tx.mvConfirm(mv.at);
    if (mv.kind === 'agree')
      return (
        <>
          <AreaName course={course} area={mv.area} /> {tx.mvAgree(mv.level)}
        </>
      );
    const name = nameOf(mv.unit);
    if (mv.level === null) return `${name}: ${tx.mvStart}`;
    if (mv.how === 'passive') return `${name}: ${tx.mvPassive(mv.level)}`;
    if (mv.capped) return `${name} ${tx.mvCapped(mv.level)}`;
    void s;
    return `${name}: ${tx.mvPlaced} ${mv.level}`;
  };
  // the header's subtitle (the mockup's head): the part's progress while a probe shows; no discouraging zero
  const headLine = (() => {
    if (!probe || !c || !st || result) return null;
    // the improvisation test (mockup frame 8): "Check 3 of about 6"
    if (improv) {
      const ck = ltCheckOf(view?.state ?? st);
      return IMPROV_TEST_TX.check[lang](ck.n, ck.about);
    }
    const pr = ltProgress(review ?? view?.state ?? st, c);
    return pr.first || pr.done === 0 ? tx.progFirst(pr.toGo, pr.minLeft) : tx.prog(pr.done, pr.toGo, pr.minLeft);
  })();
  useEffect(() => {
    onHead?.(headLine);
  }, [headLine, onHead]);
  useEffect(() => () => onHead?.(null), [onHead]);
  const moveIcon = (mv: LtMove | null): IconKey => (!mv ? 'next' : mv.kind === 'up' ? 'up' : mv.kind === 'down' ? 'down' : mv.kind === 'confirm' ? 'again' : mv.kind === 'agree' ? 'check' : 'check');
  if (result) return <LevelTestResultView lang={lang} course={course} units={c?.units ?? []} run={result.run} keep={result.keep} takes={result.takes} xp={result.xp} bonus={result.bonus} complete={result.complete} before={result.before} state={st} onDone={onDone} />;
  // the improvisation test's own intro (mockup frame 7) when it opens without the offer (the rule picker, a level check)
  if ((!st || !c) && improv && !saved && !autoBegin) return <ImprovTestOffer lang={lang} units={2} onStart={() => begin(false)} onNotNow={onDone} />;
  if (!st || !c)
    return (
      <div className="drill-opts card" data-level-test={inst} data-lt-scope={scope?.kind ?? 'course'}>
        {scope?.kind === 'area' && (
          <p className="lt2-scope">
            {scope.areas.map((a, i) => (
              <Fragment key={a}>
                {i > 0 && ', '}
                <AreaName course={course} area={a} />
              </Fragment>
            ))}
            {' · '}
            {tx.areaNote}
          </p>
        )}
        <p>{tx.intro}</p>
        <div className="drill-actions">
          {saved && (
            <Button size="md" variant="primary" onClick={() => begin(true)} data-test-resume="1">
              <Icon k="play" /> {tx.resume}
            </Button>
          )}
          <Button size="md" variant={saved ? 'ghost' : 'primary'} icon={<Icon k="play" />} onClick={() => begin(false)} data-test-start="1">
            {saved ? tx.startOver : tx.start}
          </Button>
          <Button size="md" variant="ghost" onClick={onDone}>
            {tx.skip}
          </Button>
        </div>
      </div>
    );
  if (nx?.kind === 'done') {
    window.setTimeout(() => finish(nx.state, (st.scope.kind === 'course')), 0);
    return null;
  }
  if (nx?.kind === 'sitting-end') {
    const res = ltResults(nx.state);
    const placedN = Object.values(res).filter((r) => isPlacedHow(r.how)).length;
    const run = unitsRun(c.units, nx.state, lane);
    return (
      <div className="lt2" data-test-sitting-end={nx.state.sitting.n}>
        <div className="lt2-saved">
          <p className="big">{tx.saved(nx.state.sitting.n)}</p>
          <p>{tx.savedSub(placedN, ltProgress(nx.state, c).toGo)}</p>
        </div>
        <div className="lt2-acard">
          {run.areas.map((a) => (
            <div key={a.area} className="lt2-srow">
              <span className="nm">
                <AreaName course={course} area={a.area} />
              </span>
              {a.t !== null ? <span className="lt2-plc">{tx.placedArea(a.t)}</span> : <span className="lt2-stag">{tx.areaStart}</span>}
            </div>
          ))}
        </div>
        <p className="lt2-note">{tx.savedNote}</p>
        <div className="drill-actions">
          <Button size="md" variant="ghost" onClick={() => setSt(ltNextSitting(nx.state))} data-test-continue="1">
            {tx.continueNow}
          </Button>
          <Button size="md" variant="primary" onClick={() => finish(nx.state, false)} data-test-part-done="1">
            {tx.done}
          </Button>
        </div>
      </div>
    );
  }
  if (!probe || !unit || !drill) return <WaitingScreen onHome={onDone} />;
  // what is played, by its own name ("C phrygian", "B♭ chromatic"), never the key read as major (playedKey.ts)
  const played = inst === 'drums' ? null : playedKey(drill);
  const keyTxt = played?.key ?? null;
  const pc = prevChips.current;
  const freshKey = !!pc && !!keyTxt && pc.key !== `${drillKeyOf(drill)}` && !probe.firstOfUnit;
  const freshBpm = !!pc && pc.bpm !== drill.startBpm && !probe.firstOfUnit;
  // SPEC-PRESENTATION-MODES (mockup choice 11): the probe's mode, first chip; changed since the last take on a re-probe
  const probeMode = probe.presentation ?? 'staff';
  const freshMode = !!pc && pc.mode !== undefined && pc.mode !== probeMode && !probe.firstOfUnit;
  const anyFresh = freshKey || freshBpm || freshMode;
  const mode = unit.area === 'reading' ? 'read' : unit.area === 'byear' ? 'ear' : undefined;
  // owner 2026-12-22: a probe says its task in ONE line (what, hands, tempo); the rest behind "More"
  const rb = { ...gate.prop(taskBriefOf(drill, { section: unit.sub, level: probe.step, ...(mode ? { mode: mode as 'read' | 'ear' } : {}), ...(drill.rubatoOnly && isEchoCall(drill) ? { free: true } : {}) })), oneLine: true };
  // the reviewed take's move: a step of the bracket (recordTake), or the unit's placement (set when the engine moves on)
  const after = review ? ltNextProbe(review, c) : null;
  const mv = review ? (review.last ?? after?.state.last ?? null) : null;
  const showMove = !!review && !!mv;
  // what the strip names as next: the level of the next check, and its unit (with its area) when another one starts (§6.3)
  const nextCheck = ((): NextAsk | null => {
    const p2 = after?.kind === 'probe' ? after.probe : null;
    const u2 = p2 ? c.units.find((u) => u.key === p2.unit) : null;
    if (!p2 || !u2) return null;
    const area = axisNameText(course, u2.area);
    const name = (l: 'en' | 'he') => [u2.key === unit.key ? null : u2.area !== unit.area && u2.name.en !== area ? area : null, u2.key === unit.key ? null : u2.name[l]].filter((x): x is string => !!x);
    // (no tempo: the check is drawn anew when it opens, its tempo with it)
    return { what: { en: [...name('en'), T_LEVEL.en(p2.level)].join(' · '), he: isoRuns([...name('he'), T_LEVEL.he(p2.level)].join(' · ')) }, bpm: null, unit: '♩', noClick: false };
  })();
  /** The move of the last take without the verdict word it opens with (the strip says that word). */
  const moveNote = (mv2: LtMove | null, s: LtState): ReactNode => {
    const x = moveLine(mv2, s);
    const cutTo = typeof x === 'string' && mv2 && (mv2.kind === 'up' || mv2.kind === 'down') ? x.split(' — ').pop()! : x;
    return typeof cutTo === 'string' ? <BidiText text={cutTo.charAt(0).toUpperCase() + cutTo.slice(1)} /> : cutTo;
  };
  const whyMv = !probe.firstOfUnit && !probe.reprobe && view?.state.last && (view.state.last.kind === 'up' || view.state.last.kind === 'down' || view.state.last.kind === 'confirm') ? view.state.last : null;
  // SPEC-CONTENT-PREREQ B (mockup frame 8): an improvisation stage's probe shows its card (the unit, the stage, level, tempo,
  // choruses and the one rule of this check) in place of the orientation line and the chips
  const stageCard = drill.goal.stage ? (stageOfStep(probe.step)?.stage ?? null) : null;
  // SPEC-READ-PREVIEW (owner 2026-12-22, Q2): a reading probe's look at its level (stage c); leaving during the look burns
  // the passage — the first burn of a step is free (a new passage), the second counts as that step's miss
  const probeLook: LookCtx = {
    onSkip: () => {
      const s2 = record('miss');
      if (s2) advanceTo(s2);
    },
    level: probe.level,
    stage: 'c',
    // (the very first check of someone new waits for him: no clock)
    ...(probe.level === 0 && (view?.state ?? st)?.takes === 0 ? { open: true } : {}),
    scope: `lt:${course}:${probe.step}`,
    onBurn: (burns, same) => {
      if (burns >= 2) {
        const s2 = record('miss');
        if (s2) advanceTo(s2);
      } else if (same) setTake((t) => t + 1);
    },
  };
  return (
    <div className={`drill-run lt2${improv ? ' lt2-improv' : ''}`} data-lt-taking={taking || review ? '1' : undefined} data-lt-read={unit.channel === 'reading' && !last ? '1' : undefined} data-lt-ear={unit.channel === 'byear' && !last ? '1' : undefined} data-test-probe={probe.level} data-test-unit={unit.key} data-test-step={probe.step} data-test-presentation={probe.presentation} data-test-reprobe={probe.reprobe ? 1 : undefined} data-test-brief={last ? 'done' : rb.open ? 'open' : 'line'}>
      {stageCard ? (
        <ImprovProbeCard lang={lang} unit={unit.name} stage={stageCard.name} level={probe.level} bpm={drill.rubatoOnly ? null : drill.startBpm} choruses={stageCard.choruses} />
      ) : (
      <>
      <div className={`lt2-orient${probe.firstOfUnit ? ' flash' : ''}`} data-lt-orient="1">
        <span className="ar">
          <AreaName course={course} area={unit.area} />
        </span>
        {/* a unit that is the whole area (Sight-reading, an instrument's area) names it once */}
        {unit.name.en !== axisNameText(course, unit.area) && (
          <>
            <span className="sep">·</span>
            <span>
              <BidiText text={unit.name[lang]} />
            </span>
          </>
        )}
        <span className="lt2-lvp">{tx.lvl(probe.level)}</span>
        {probe.confirm && <span className="lt2-chk">{tx.check}</span>}
        {/* SPEC-EXERCISE-GLYPHS: what to play, in the free end of the row that stays through the take */}
        <ExerciseSignature sig={drill.sig} lang={lang} size="take" className="lt2-sig" />
      </div>
      <div className="lt2-chips">
        <ModeChip mode={probeMode === 'symbol' && !drill.chart?.length ? 'name' : probeMode} lang={lang} fresh={freshMode} />
        {keyTxt && (
          <span className={`lt2-pc${freshKey ? ' new' : ''}`}>
            <bdi dir="ltr">{keyTxt}</bdi>
            {played?.name && ` ${played.name[lang]}`}
          </span>
        )}
        {!drill.untimed && !drill.rubatoOnly && (
          <span className={`lt2-pc${freshBpm ? ' new' : ''}`}>
            <bdi dir="ltr">♩{drill.startBpm}</bdi> <span className="dim">{tx.tempo(probe.level)}</span>
          </span>
        )}
      </div>
      <span className={`lt2-pclg${anyFresh ? '' : ' first'}`}>
        {anyFresh && <i />}
        {anyFresh ? tx.lgNew : tx.lgFirst}
      </span>
      </>
      )}
      {/* §6.3: every probe says why it is at this level (the move that brought the test here; a new unit's first probe
          is explained by its header and the line before it) */}
      {/* SPEC-PRESENTATION-MODES (owner 2026-12-18): the symbol-miss re-probe says what it is for */}
      {!last && !review && probe.reprobe && (
        <p className="lt2-move lt2-why" data-lt-reprobe={probe.presentation}>
          <span className="mi">
            <LineIcon k={probe.presentation === 'diagram' ? 'mkeys' : 'mstaff'} size={16} />
          </span>
          <span>
            {probe.presentation === 'diagram'
              ? lang === 'he' ? 'אותו דבר, על המקלדת: זה מראה מה חסר, השם או הנגינה. התוצאה לא משתנה.' : 'The same, on the keyboard: it shows what was missing, the name or the playing. The result stays.'
              : lang === 'he' ? 'אותו דבר, בתווים: זה מראה מה חסר, השם או הנגינה. התוצאה לא משתנה.' : 'The same, written out: it shows what was missing, the name or the playing. The result stays.'}
          </span>
        </p>
      )}
      {!last && !review && whyMv && (
        <p className="lt2-move lt2-why" data-lt-why={whyMv.kind}>
          <span className="mi">
            <Icon k={moveIcon(whyMv)} />
          </span>
          <span>{moveLine(whyMv, view!.state)}</span>
        </p>
      )}
      <ProbeTake key={`${probe.unit}:${take}`} mode={probe.presentation} drill={drill} ds={ds} last={last} bpm={drill.startBpm} lang={lang} cal={cal} kit={kit} stops={readStops} autoStart={!probe.firstOfUnit && take > 0 && !drill.goal.stage && !stoppedRead} brief={rb} unitChannel={unit?.channel} onTaking={setTaking} look={probeLook} onPeek={() => (peekRef.current = true)} onHeard={() => (heardRef.current = true)} onDone={(m, p) => done(m, p)} />
      {/* frame 8's note: once, on the test's first check (one screen: later checks need its room) */}
      {improv && !last && (view?.state ?? st)?.takes === 0 && <ImprovProbeNote lang={lang} />}
      {/* owner-approved 2026-12-23: the one result strip; it waits for the learner (a key, the pedal or Next), no countdown */}
      {last && review && (
        <TakeReview
          key={take}
          drill={drill}
          cal={cal}
          m={last}
          lang={lang}
          fault={last.diag && lineShown(last.diag) ? last.diag.line : null}
          note={showMove ? moveNote(mv, review) : undefined}
          data-lt-verdict={last.verdict}
          data-lt-move={showMove ? mv!.kind : undefined}
          input={byMic ? 'mic' : isDrumDrill(drill) ? 'drums' : isGuitarDrill(drill) ? 'strings' : 'keys'}
          ask={nextCheck}
          onNext={() => advanceTo(review)}
          acts={last.octaveShift !== undefined ? <OctaveFix lang={lang} shift={last.octaveShift} current={midiOctave} onFix={onOctave} /> : undefined}
        >
          {/* owner 2026-12-22: what was asked, and which of its conditions were kept */}
          <p className="lt2-asked" data-lt-asked="1">
            <b>{tx.asked}</b> {drill.goal.stage ? taskSentence(drill)[lang] : <BidiText text={drill.title[lang]} />}
          </p>
          {(() => {
            const pk = drill.goal.stage ? passKept(drill, last) : null;
            return pk ? ([['kept', pk.kept], ['missed', pk.missed]] as const).map(([k, xs]) => (xs.length ? (
              <p key={k} className="lt2-asked" data-lt-pass={k}>
                <b>{tx[k]}</b> {xs.map((x) => x[lang]).join(' · ')}
              </p>
            ) : null)) : null;
          })()}
        </TakeReview>
      )}
      <div className="drill-actions">
        {!last && (
          <Button size="md" variant="ghost" onClick={tooHard} data-test-too-hard="1">
            {tx.tooHard}
          </Button>
        )}
        <Button size="md" variant="ghost" onClick={() => { const s2 = endProbe(); finish(ltStopHere(s2 ?? review ?? view?.state ?? st), false); }} data-test-stop="1">
          {improv ? IMPROV_TEST_TX.pause[lang] : tx.stop}
        </Button>
      </div>
    </div>
  );
}

/** §6.1, §6.6: the result screen — per area the placed level (hollow marker) and each sub-area's level with its mark; a
 *  legend for every mark shown; XP per take and the test bonus line (whole course only). */
function LevelTestResultView({ lang, course, units, run, keep, takes, xp, bonus, complete, before, state, onDone }: { lang: Lang; course: CourseId; units: readonly LtUnit[]; run: UnitsRun; /** The areas this test placed lower than Progress goes on showing, with that level (levelTestWrite.ts keptLevels). */ keep: Readonly<Record<string, number>>; takes: number; xp: number; bonus: boolean; complete: boolean; state: LtState | null; /** §2.3 an area or sub-area test: each tested area's placed level before it (the change lines); absent = a whole-course test. */ before?: Readonly<Record<string, number | null>>; onDone: () => void }) {
  const tx = LT_TX[lang];
  const marks = new Set<string>();
  const byArea = new Map<string, UnitsRun['units']>();
  for (const u of run.units) byArea.set(u.area, [...(byArea.get(u.area) ?? []), u]);
  const nameOf = (k: string) => units.find((u) => u.key === k)?.name[lang] ?? k;
  const placedN = run.units.filter((u) => isPlacedHow(u.how) && u.level !== null).length;
  const wholeOf = new Map<string, { right: ReactNode; extra: ReactNode; key: string; how: string }>();
  const row = (u: UnitsRun['units'][number]) => {
    let right: ReactNode;
    let extra: ReactNode = null;
    const rowMarks = new Set<string>(); // this row's marks: they join the legend only if the row is drawn
    let plain = false;
    if (u.how === 'practice' || u.how === 'notMeasured') {
      right = <span className="lt2-stag">{tx.notMeasured}</span>;
      rowMarks.add('practice');
    } else if (u.how === 'notReached') {
      right = <span className="lt2-stag">{u.with?.[0] ? tx.after(nameOf(u.with[0])) : tx.afterPre}</span>;
      rowMarks.add('after');
    } else if (u.level === null || u.how === 'just') {
      right = <span className="lt2-stag">{tx.areaStart}</span>;
      rowMarks.add('start');
    } else if (u.how === 'agreed') {
      right = <span className="lt2-plc agreed">{tx.placedSub(u.level)}</span>;
      rowMarks.add('agreed');
      plain = true;
    } else {
      right = <span className="lt2-plc">{tx.placedSub(u.level)}</span>;
      if (u.how === 'passive') {
        extra = <small className="w">{tx.fromOther}</small>;
        rowMarks.add('passive');
      } else if (u.how === 'dedicated' || u.how === 'passive-low') {
        extra = <small className="w">{tx.ownTake}</small>;
        rowMarks.add('ownTake');
      } else if (u.capped && u.with?.[0]) {
        // a prerequisite asked first (§2.2) is bounded by what its dependent needs; any other cap names what it builds on
        extra = <small className="w">{u.pre ? tx.preCap(nameOf(u.with[0])) : tx.capped(nameOf(u.with[0]))}</small>;
        rowMarks.add(u.pre ? 'preCap' : 'capped');
      } else {
        rowMarks.add('placed');
        plain = true;
      }
    }
    // a unit that is the whole area (Sight-reading, an instrument's Technique) is already named by the area card's header
    // and its level is the header's: its row appears only for what the header cannot say (a mark, or a state)
    const whole = u.sub === u.area && (byArea.get(u.area)?.length ?? 0) === 1;
    rowMarks.forEach((m) => marks.add(m));
    if (whole) {
      // the header carries the level (a plain placement) or the state; a mark rides under it
      wholeOf.set(u.area, { right: plain ? null : right, extra, key: u.key, how: u.how });
      return null;
    }
    return (
      <div key={u.key} className="lt2-srow" data-lt-unit={u.key} data-lt-how={u.how}>
        <span className="nm">
          <BidiText text={nameOf(u.key)} />
          {extra}
        </span>
        {right}
      </div>
    );
  };
  // SPEC-CONTENT-PREREQ B.2: the improvisation card's line "Rules met: 4 of 5" (scored rules only; none met: no line)
  const rulesMet = state ? ltVariantsMet(state) : { met: 0, of: 0 };
  const cards = run.areas.map((a) => {
    const rows = (byArea.get(a.area) ?? []).map(row);
    const w = wholeOf.get(a.area);
    const rm = a.area === 'improv' && rulesMet.met > 0 ? <p className="lt2-rmet" data-lt-rules-met={`${rulesMet.met}/${rulesMet.of}`}>{IMPROV_TEST_TX.rulesMet[lang](rulesMet.met, rulesMet.of)}</p> : null;
    return (
      <div key={a.area} className="lt2-acard" data-lt-area={a.area} {...(w ? { 'data-lt-unit': w.key, 'data-lt-how': w.how } : {})}>
        <div className="ah">
          <AreaName course={course} area={a.area} />
          {w?.right ?? (a.t !== null ? <span className="lt2-plc big">{tx.placedArea(a.t)}</span> : <span className="lt2-stag">{tx.areaStart}</span>)}
          {before && a.t !== null && (before[a.area] ?? null) !== null && before[a.area] !== a.t && keep[a.area] === undefined && <span className="lt2-chg">{tx.was(before[a.area]!)}</span>}
        </div>
        {w?.extra && <p className="lt2-wmark">{w.extra}</p>}
        {keep[a.area] !== undefined && <p className="lt2-wmark" data-lt-kept={keep[a.area]}>{keptBeforeLabel(keep[a.area], lang)}</p>}
        <HeldBack hold={areaHold(a.t, (byArea.get(a.area) ?? []).map((u) => ({ id: u.key, level: isPlacedHow(u.how) && u.how !== 'agreed' ? u.level : (u.cap ?? null) })))} name={(k) => <BidiText text={nameOf(k)} />} lang={lang === 'he' ? 'he' : 'en'} className="lt2-wmark" />
        {rows}
        {rm}
      </div>
    );
  });
  const legend: [string, ReactNode, string][] = [
    ['placed', <span className="lt2-plc">{tx.lvl(5)}</span>, tx.lgPlaced],
    ['agreed', <span className="lt2-plc agreed">{tx.lvl(5)}</span>, tx.lgAgreed],
    ['passive', <small className="w">{tx.fromOther}</small>, tx.lgFromOther],
    ['ownTake', <small className="w">{tx.ownTake}</small>, tx.lgOwnTake],
    ['capped', <small className="w">{tx.capped('…')}</small>, tx.lgCapped],
    ['preCap', <small className="w">{tx.preCap('…')}</small>, tx.lgPreCap],
    ['after', <span className="lt2-stag">{tx.after('…')}</span>, tx.lgAfter],
    ['start', <span className="lt2-stag">{tx.areaStart}</span>, tx.lgStart],
    ['practice', <span className="lt2-stag">{tx.notMeasured}</span>, tx.lgPractice],
  ];
  const hasRep = areasOf(course).some((a) => a.repertoire);
  // owner decisions 2026-12-17 (late): the result notes when Reading is behind the other areas (the diagram kept a weak
  // reader from being placed low for reading alone)
  const readA = run.areas.find((a) => channelOfArea(a.area) === 'reading');
  const others = run.areas.filter((a) => !channelOfArea(a.area) && a.t !== null && !areasOf(course).find((d) => d.id === a.area)?.repertoire).map((a) => a.t!);
  const behind = readA ? readingBehind(readA.t, others) : null;
  const readBehind = readA && behind ? { r: readA.t, all: behind === 'all', area: readA.area } : null;
  return (
    <div className="lt2 lt2-result" data-lt-result={complete ? 'course' : 'part'}>
      <div className="lt2-rhead">
        {before ? (
          // §2.3 / mockup lt-partial: only what changed ("Level 4 → Level 5"; unchanged reads "… stays Level 5")
          run.areas.map((a) => {
            const b0 = before[a.area] ?? null;
            // (a lower result that changes nothing in Progress is no change: the card says what the test found and what stays)
            const kept = keep[a.area];
            return (
              <b key={a.area} data-lt-change={a.area}>
                <AreaName course={course} area={a.area} />
                {kept !== undefined ? ` ${tx.stays(kept)}` : a.t === null ? ` ${tx.areaStartLine}` : b0 === a.t ? ` ${tx.stays(a.t)}` : b0 === null ? `: ${tx.lvl(a.t)}` : `: ${tx.change(b0, a.t)}`}
              </b>
            );
          })
        ) : (
          // no discouraging zero: nothing placed reads as where every area starts
          <b>{placedN ? tx.placedN(placedN) : tx.noneYet}</b>
        )}
        <div className="lt2-xp">
          <span>
            {tx.takes(takes)} · <b>
              <bdi dir="ltr">+{xp} XP</bdi>
            </b>{' '}
            ({tx.xpNote})
          </span>
          {bonus && (
            <span>
              {tx.bonus} · <b>
                <bdi dir="ltr">+{TEST_XP} XP</bdi>
              </b>
            </span>
          )}
        </div>
      </div>
      {cards}
      {before && <p className="lt2-note">{tx.othersSame}</p>}
      {readBehind && (
        <p className="lt2-note" data-lt-read-behind="1">
          <AreaName course={course} area={readBehind.area} /> {tx.readBehind(readBehind.r, readBehind.all)}
        </p>
      )}
      {hasRep && (
        <div className="lt2-rep">
          {lang === 'he' ? (
            <>
              <bdi dir="ltr" lang="en">
                Repertoire
              </bdi>
              : {tx.rep}
            </>
          ) : (
            tx.rep
          )}
        </div>
      )}
      <dl className="lt2-legend">
        <p>{tx.marks}</p>
        {legend
          .filter(([k]) => marks.has(k) || k === 'placed')
          .map(([k, dt, dd]) => (
            <div key={k}>
              <dt>{dt}</dt>
              <dd>{dd}</dd>
            </div>
          ))}
      </dl>
      <div className="drill-actions">
        <Button size="md" variant="primary" onClick={onDone} data-test-done="1">
          {tx.practise}
        </Button>
      </div>
    </div>
  );
}

/** Does this drill's result bring the legend of its marks itself (TakeStaff; the chord symbols' view, with its chart's legend)? */
const staffResult = (d: Drill): boolean => !isGuitarDrill(d) && !isDrumDrill(d) && !d.goal.vl && !d.goal.free?.model?.length;

/** A placement probe's score and take, with the score's now-cue following the take. */
/** A probe is a check: a stop after errors is its try, a clean one is none (SPEC-STOPPED-TAKES rule 5). */
const TEST_STOPS: StopHost = { kind: 'test', probe: true };

function ProbeTake({ stops = TEST_STOPS, drill, ds, last, bpm, lang, cal, kit, onDone, autoStart = false, brief, mode, onPeek, onHeard, unitChannel, onTaking, look }: { /** A reading probe's own: a stopped passage was seen, another one comes. */ stops?: StopHost; /** SPEC-READ-PREVIEW: the probe's look (its level, its burn scope). */ look?: LookCtx; /** Owner 2026-12-22: the take runs (the probe screen gives the score its room). */ onTaking?: (on: boolean) => void; /** Owner 2026-12-22 (drills/takeAids.ts): Show notes opened in a view without the notation: the take is a staff take. */ onPeek?: () => void; /** Listen pressed before the take (a Reading probe then does not move its unit). */ onHeard?: () => void; /** What the probe's unit measures (TestUnit.channel). */ unitChannel?: 'reading' | 'byear' | null; /** SPEC-PRESENTATION-MODES §9: the probe's mode (levelTest/run.ts presentationFor: notes for a written item; a named item notes at or under the Reading level, else the keyboard picture, else its learned name). */ mode?: Mode; /** The step's brief (taskBrief.ts): open on a new kind — the count-in waits for Ready; a cold read hides the score until then. */ brief?: BriefProp; autoStart?: boolean; drill: Drill; ds: DrillSettings; last: TakeMetrics | null; bpm: number; lang: Lang; cal: DrillCalibration; kit?: Settings['drumKit']; onDone: (m: TakeMetrics, played: PlayedNote[]) => void }) {
  const [beat, setBeat] = useState(-1);
  const [peek, setPeek] = useState(false);
  // an improvisation take writes the line as it is played, as practice does
  const [heard, setHeard] = useState<HeardNote[] | null>(null);
  const taking = beat >= 0 && !last;
  useEffect(() => void onTaking?.(taking), [taking]); // eslint-disable-line react-hooks/exhaustive-deps
  // owner 2026-12-22: the ONE aids rule of every take (drills/takeAids.ts) — Listen and Show notes in every mode, the cost said by each
  const m0: Mode = mode ?? 'staff';
  const aids = takeAids(drill, m0, probeMeasured(unitChannel, m0));
  const listenAid = { hear: aids.listen, hearCost: aids.listenCosts, onHear: () => onHeard?.() };
  return (
    <>
      {/* coordinator 2026-12-22: a Reading probe's page is engraved compactly (ScoreView CompactScore) */}
      {!(brief?.open && brief.brief.hideMaterial && !last) && (
        <CompactScore.Provider value={unitChannel === 'reading'}>
          <DrillScore drill={drill} ds={unitChannel === 'reading' ? { ...ds, showFingering: false } : ds} result={last} beat={last ? -1 : beat} lang={lang} bpm={bpm} mode={peek ? 'staff' : mode} onReveal={aids.show && !peek && !last ? () => (setPeek(true), onPeek?.()) : undefined} revealCost={aids.showCosts} heard={drill.goal.stage ? heard : null} lickOnce />
        </CompactScore.Provider>
      )}
      {/* (one legend: the staff of a result names the marks it drew itself, TakeStaff; the transcript has its own) */}
      {last && !transcriptTake(drill) && !staffResult(drill) && <MarkLegend lang={lang} />}
      {/* owner 2026-12-21: the first echo probe of a by-ear unit is a free-time take (no click, no count-in: the call, then your own time) */}
      {!last && drill.rubatoOnly && isEchoCall(drill) && <RubatoTake stops={TEST_STOPS} {...listenAid} help={null} drill={drill} lang={lang} cal={cal} autoStart={autoStart} brief={brief} onBeat={setBeat} onDone={(m, played) => (setBeat(-1), onDone(m, played))} />}
      {!last && !(drill.rubatoOnly && isEchoCall(drill)) && <DrillTake stops={stops} {...listenAid} help={null} drill={drill} bpm={bpm} lang={lang} cal={cal} kit={kit} autoStart={autoStart} brief={brief} look={look} onBeat={setBeat} onHeard={drill.goal.stage ? setHeard : undefined} onDone={(m, played) => (setBeat(-1), onDone(m, played))} />}
    </>
  );
}

/** The keyboard plays an octave off (small MIDI keyboards): one tap shifts it the right way (Settings → MIDI → octave). */
function OctaveFix({ lang, shift, current, onFix }: { lang: Lang; shift: number; current: number; onFix: (o: number) => void }) {
  const [done, setDone] = useState(false);
  const next = Math.max(-2, Math.min(2, current - Math.round(shift / 12)));
  if (done) return <p className="field-hint">{lang === 'he' ? 'המקלדת הוזזה — נסו שוב.' : 'Keyboard shifted — try again.'}</p>;
  return (
    <Button size="sm" variant="primary" className="octave-fix" onClick={() => (onFix(next), setDone(true))} data-octave-fix={next}>
      {lang === 'he' ? `להזיז את המקלדת אוקטבה ${shift < 0 ? 'למעלה' : 'למטה'}` : `Shift my keyboard an octave ${shift < 0 ? 'up' : 'down'}`}
    </Button>
  );
}

/** The songbook: each public-domain song with its playable parts for the player's instrument. */
function SongList({ lang, ds, onRun, known, onKnown }: { lang: Lang; ds: DrillSettings; onRun: (q: Drill[]) => void; known?: string[]; onKnown?: (k: string[]) => void }) {
  // Songs are melody / chords: drums have none (the drums course has no Songs row).
  const inst = ds.instrument === 'drums' ? 'piano' : (ds.instrument ?? 'piano');
  const parts = inst === 'piano' ? (['melody', 'chords', 'both'] as const) : inst === 'bass' ? (['melody'] as const) : (['melody', 'chords'] as const);
  // Songbook by the chords you know (0.53): pick your chords; each song shows the key that fits them, or the one new chord.
  const he = lang === 'he';
  const [pick, setPick] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const kn = new Set(known ?? []);
  const pool = COMMON_CHORDS[inst === 'guitar' || inst === 'bass' ? 'guitar' : 'piano'];
  const fits = SONGBOOK.map((sg) => ({ sg, fit: kn.size ? songFit(sg, kn) : null }));
  const shown = onlyMine && kn.size ? fits.filter((x) => x.fit?.kind === 'playable') : fits;
  return (
    <>
      {onKnown && (
        <div className="known-chords" data-known-chords="1">
          <div className="kc-row">
            <Button size="sm" variant="ghost" onClick={() => setPick(!pick)} aria-expanded={pick}>
              {he ? 'האקורדים שאני מכיר' : 'Chords I know'}
              {kn.size ? ` (${kn.size})` : ''}
            </Button>
            {kn.size > 0 && (
              <Toggle checked={onlyMine} onChange={setOnlyMine} label={he ? 'רק שירים שאני יכול לנגן' : 'Only songs I can play'} data-only-mine="1" />
            )}
          </div>
          {pick && (
            <div className="chips kc-chips" dir="ltr">
              {pool.map((c) => (
                <Chip key={c} on={kn.has(c)} onClick={() => onKnown(kn.has(c) ? [...kn].filter((x) => x !== c) : [...kn, c])} data-known={c}>
                  {c}
                </Chip>
              ))}
            </div>
          )}
        </div>
      )}
      <ul className="song-drills">
        {shown.map(({ sg, fit }) => {
          const song = fit && fit.kind !== 'far' ? { ...sg, key: fit.key } : sg;
          return (
            <li key={sg.id}>
              <span className="sd-title">
                <b>{sg.title[lang]}</b>
                <small>
                  {sg.credit}
                  {fit?.kind === 'playable' && <span className="kc-fit ok"> · {he ? 'ניתן לנגן ב' : 'playable in '}{songKeyName(fit.key, !!sg.minor)}</span>}
                  {fit?.kind === 'one-new' && (
                    <span className="kc-fit new">
                      {' · '}
                      {he ? 'אקורד חדש אחד:' : 'one new chord:'} {fit.missing[0]} ({songKeyName(fit.key, !!sg.minor)})
                    </span>
                  )}
                </small>
              </span>
              <span className="sd-parts">
                {parts.map((p) => (
                  <Button size="sm" variant="ghost" key={p} data-song={sg.id} data-part={p} onClick={() => onRun([songDrill(song, p, inst)])}>
                    {PART_NAME[p][lang]}
                  </Button>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

