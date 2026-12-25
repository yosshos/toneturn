import { courseFamilies } from '../engine/areaMap';
import { countNoun } from '../engine/plural';
import { challengeFor } from '../engine/ranks';
import { SoundBlocked } from './SoundBlocked';
import { TodayAssigned } from './TodayCards';
import { libraryOrderOf, TodayRefreshCard } from './RepShelf';
import { courseView, compingLearner } from '../engine/progressView';
import { RoundResultLine } from './FreshRound';
import { openGapTarget, setGapOpener } from './gapOpen';
import { drillReturn, endsOnItsOwn, openerNow, planCounts, type DrillFrom, type SessionOpener } from './drillReturn';
import { stepOfItemId, stepRunKey, stepStart, type StepTarget } from '../engine/drills/stepSession';
import { drillMinorOf } from '../engine/drills/ladder';
import { COURSE_DEFS, COURSE_IDS, pieceInstOfCourse } from '../engine/registry';
import { commitEntry, instrumentOfCourse, pendingTracks, REAL_REGISTRY, tracksStepShown, type CourseEntryPending } from '../engine/courseEntry';
import { AddCourseCard, CommitNow, CourseSettingsSheet, EntryDotsContext, entryDots, StartChoiceStep, TracksStep } from './CourseEntry';
import { withCourseSet } from '../engine/registry/settings';
import { FingerCoachCard } from './FingerCoachCard';
import { courseStored } from '../engine/registry/owner';
import { RoundEndRowContext, RoundHostView, type RoundNote } from './RoundBrief';
import { addLater, checkNow, earOfferOf, earRoundWorld, endRowOf, endRowRound, loadLater, planBlockRound, planRound, type RoundModule, type RoundWorld } from './sessionRound';
import { roundMissLines, type RoundMeas } from '../engine/roundMiss';
import { MissLines } from './MissText';
import { axisNameText } from './AxisName';
import { LevelUpMoment, markLevelUpsSeen } from './LevelUp';
import { countableDrill, runExternalEnd, runLater, runLeave, runPlayed, runStart, runStep, startRun as startRoundRun, type RoundRun } from '../engine/roundRun';
import type { RoundCand } from '../engine/roundPlan';
import { roundRecordRow } from '../storage/axisRows';
import { areasOf } from '../engine/areaMap';
import type { Verdict } from '../engine/drills/types';
import type { RoundTakeStep } from './Drills';
import { GrooveEchoModes } from './lazyScreens';
import { qualityOf } from '../audio/quality';
import { techLevel, techQueue, workoutCreditsStep } from '../engine/ladderFacts';
import { CourseContext } from './courseContext';
import { CourseSheet } from './CourseSwitcher';
import { COURSE_AREAS, coursePlacementSkills, courseOf, switchCourse, type CourseId } from '../engine/courses';
import { asksVoice, voiceNeedsYes, VOICE_AGREED } from '../engine/answerMode';
import { bootSteps, runBoot } from './bootWarm';
import type { Scope as LtScope } from '../engine/levelTest/types';
import { CHALLENGES } from '../engine/improv/challenges';
import { InsightsScreen } from './lazyScreens';
import { Sidebar, type NavId } from './Sidebar';
import { navRoute, PROGRESS_LINKS, type ProgressLinkId } from './navRegistry';
import { Onboarding, onboardingIntake } from './Onboarding';
import { ACTIVE_PARTNER, allowedCourses, courseAllowed, defaultCourse, visibleCourses, type DepthLink } from '../partner';
import { DepthCard, DepthScreen } from '../partner/Depth';
import { CommandPalette, type PaletteHit } from './CommandPalette';
import { startComputerKeys } from '../speech/computerKeys';
import { ProgPuzzleScreen } from './lazyScreens';
import { ImprovStudioScreen } from './lazyScreens';
import { licksDue } from './EncoreHead';
import { encoreSectionOf, legacyLicksHash, notePendingVocab, takePendingVocab } from './licksHub';
import type { VocabOpen } from './Drills';
import { creditWorkout, detachRun, drillsGameStars, dropRunStep, endRunPlan, onRoute as runOnRoute, relabel, runRow, startRun as newActiveRun, type ActiveRun, type OwnedRef, type PendingResult, type TakeRoute } from '../engine/activeRun';
import { EncoreScreen } from './lazyScreens';
import { ChallengeScreen, PhrasePublicScreen } from './lazyScreens';
import { CHALLENGES_ON, challengesMockOn, mockSignedOut, sharerBonusesDue, syncChallengeResults } from '../cloud/challenges';
import { syncGifts } from '../cloud/gifts';
import { syncTakeNotes } from '../cloud/takeNotes';
import { SHARER_RESULT_ID } from '../engine/encore/sharerBonus';
import { isXpOnly, lastRealResult, realResultCount, realResults } from '../engine/xpOnly';
import { EX } from '../i18n/encoreText';
import { withAssignedPhrase } from '../engine/encore/assign';
import { TogetherChip } from './lazyScreens';
import { publicFromHash } from '../engine/encore/community';
import { TeachScreen } from './lazyScreens';
import { useTeacherPhrases, bookWithTeacherPhrases, phraseAssignsOf } from './teacherPhraseSync';
import { ensureTeacherPiece, reportTeacherPieces } from './teacherPieces';
import { isTeacherScoreRef } from '../engine/piece/teacherScore';
import { teacherMockOn } from '../cloud/teacher';
import { phrasesDueCount } from '../engine/encore/connect';
import { dueLicks, isMinorLick, LICKS, reviewAfter } from '../engine/licks';
import { phraseOfLick, phrasesOfMelody, type Phrase } from '../engine/transcribe';
import { takeKeyOf } from '../engine/improv/spelling';
import { bookTake, bookUses, closedKeys, todaysLick, vocabInUse, vocabPool, type ImprovLine } from '../engine/vocab';
import { lickTimingTol } from '../engine/lickDetect';
import { TranscribeCoachScreen } from './lazyScreens';
import { ExamsScreen, mockExamLesson } from './Exams';
import type { ExamDef } from '../content/bagrut';
import { AdminScreen, CoolDownSheet, PlansScreen } from './lazyScreens';
import { ScreenBoundary } from './ErrorBoundary';
import { coolDown, loadPricing, myPlan, type MyPlan, type Pricing } from '../cloud/pricing';
import { GrooveTrainerScreen } from './lazyScreens';
import { MixerScreen } from './lazyScreens';
import type { Drill, FamilyId, ItemState } from '../engine/drills/types';
import { starsOfShare, verdictOfStars } from '../engine/drills/analyze';
import { catalog, generate, type FamilyDef } from '../engine/drills/generate';
import { drumMicOf, VOICE_PERC } from '../engine/drumKit';
import { guitarCatalog } from '../engine/drills/guitar';
import { levelDrills, levelKeys } from '../engine/drills/plan';
import { listenCard, tuneSlotLevels } from '../engine/practiceMethod';
import { installTakeUpload, noteTakeDetail, resetCalibUpload } from '../cloud/calibUpload';
import { setDetailSink } from '../engine/takeDetail';
import { takeLastCoachLine } from '../storage/lastCoachLine';
import { currentLibraryPiece, loadPieces as loadStoredPieces, onPiecesSaved, piecesDue, retiredPieceRows, type StoredPiece } from '../storage/pieceStore';
import { pieceLevelsOf, pieceLinksOf, type PieceLinkOf } from './pieceLinks';
import { drillReach } from '../engine/piece/drillLink';
import { assignOptsFor, assignState, parseTopicRef, submitResult, type AssignItem, type AssignOpts } from '../cloud/teacher';
import { emptyTally, tallyTake, takeChannel, type ChannelTally } from '../engine/assignChannel';
import { activeSince, BLOCK_LAST_MS, holdPracticeScreen, installActivity, lastInputAt, noteActivity, setBlockClock, takeBusy } from './activity';
import { DigestScreen } from './TeacherLoop';
import { IMPROV_LEVELS } from '../engine/charts';
// load speed 2: the piece coach (and the classical library's catalogue) load on demand; the due count reads them once
import { PiecesScreen } from './lazyScreens';
import { ClassicalLibraryScreen } from './lazyScreens';
import { SlowDownScreen } from './lazyScreens';
import { MySongScreen } from './lazyScreens';
import { setPendingScore } from './pendingScore';
import { ChartsScreen } from './lazyScreens'; import type { MyChart, VocabCtx } from './Charts';
import { chartOfRulesRef } from './ImprovRules';
import { challengeStageTake } from '../engine/improv/challengeTake';
import { knownLearner, stageAcquired } from '../engine/known';
import { plainStageDrill } from '../engine/drills/variationAxes';
import { PracticeLogSheet } from './lazyScreens';
import { makeLogResult, type LogKind } from '../engine/practiceLog';
import { IntakeScreen } from './lazyScreens';
import { personalOrder, type Intake } from '../engine/intake';
import { catchUp, hasCatchUp } from '../engine/catchup';
import { CatchUpCard, ResumePlacementCard, ResumeSessionCard } from './CatchUp';
import { intakeDraftProgress } from './intakeDraft';
import { clearSlot, latestAnything, latestSession, setResumeCourse, clearPlacement, clearSession, loadPlacement, loadSession, PLACEMENT_KEY, placementProgressOf, saveSession, sessionProgressOf, type SavedSession } from '../storage/resume';
import { MiniGateContext, MiniLessonPlayer } from './MiniLesson';
import { CourseLearnCard, lessonSeenPatch, theoryForTerm, type TheoryTarget } from './TheoryHelp';
import { TheoryHelpContext, TheorySheet, type TheoryHelpApi } from './LessonLink';
import { LearnedScreen, learnedCount } from './Learned';
import { MeScreen } from './MeScreen';
import { LessonGate, type LessonGateSpec } from './LessonGate';
import { WhatsNext } from './WhatsNext';
import { closedOfPathStep } from './ClosedStep';
import { RepTabs, ReplaceHash, repHasClassical, type RepTab } from './RepTabs';
// load speed 2: the mini-lessons arrive in their own chunk (miniStore.ts); App re-renders when they are in
import { lessonFor, loadMini, miniLoaded, MINI_LESSONS, useMiniLoaded } from '../content/miniStore';
import { guitarVoiceOf } from '../engine/drills/guitarMeta';
import type { MiniLesson } from '../content/miniTypes';
import { PerformScreen } from './lazyScreens';
import { topicLesson, TOPIC_GEN } from '../engine/topics';
import { LESSON_META } from '../game/content';
import { displayNote, pc } from '../engine/pitch';
import { SingAlongScreen } from './lazyScreens';
import { absoluteLesson, modesLesson, MODE_ID_LEVELS, wrongNotesLesson } from '../engine/lesson';
import { TrueFalseScreen } from './lazyScreens';
import { FreezeToast, StreakSheet } from './Streak';
import { canBuy, canBuyCosmetic, metRestDays, streakState, weekStartOf } from '../engine/streak';
import { appearanceOf, resolvedTheme } from './themes';
import { modesLevelFor, recommendFor, workoutSkill } from '../engine/recommend';
import { activeSteps, saidTooHard, stepLine, stepsOf, withSteps } from '../engine/practice/planStep';
import { lastDayTakes } from '../engine/drills/played';
import { easySongRun, easySongTitle } from '../engine/easySongs';
import { PART_NAME } from '../engine/drills/songDrills';
import { Fragment, useCallback, useEffect, useRef, useState, useMemo, type ReactNode } from 'react';
import { LESSON_ORDER, runLevelFor, runsWorkshop, type LessonDef, type LessonId, type Question, type SkillId } from '../engine/lesson';
import type { SessionState } from '../engine/session';
import type { DomainId } from '../engine/rating';
import { adaptEarTest, earTestLesson, puzzleBand, reviewLesson, weekId, weeklyPuzzle } from '../engine/adaptive';
import { loadRunRungs } from './runRungStore';
import { SkillMap, openTracksSetting } from './SkillMap';
import { subWorking } from '../engine/workingLevel';
import { setHandLoadLearner } from '../storage/handLoadLog';
import { courseLevelsOf, courseLevelsPayloadOf, improvAreaOf, knownLevelsNow, readingTierOf, studioSubLevel, trackLevelsOf } from './courseProgress';
import { courseTrackViewsOf } from './CourseLevels';
import { NickPrompt } from './Profile';
import { shortName } from '../engine/pathNames';
import { MicIcon } from './bits';
import { STRINGS } from '../i18n/strings';
import { baseOf, isTranslated, localeInfo, LOCALES } from '../i18n/locales';
import { useLocale } from '../i18n/boot';
import { deviceRates, clearDeviceRates, migrateDeviceRates, mergeRateBooks } from '../engine/mastery/learnerRate';
import { bookWithChal, chalOfBook, mergeChalStored, type ChalStored } from '../engine/mastery/chalBook';
import { chalMem, chalMemListeners, chalMemSet } from '../engine/challenge';
import { bassTuningOf, dueReviews, gemsOf, streakDays, retirePerformEvents, testResult, lessonMastered, localDay, momentumOf, namingFor, ratingsOf, weeklyBonuses, withWeekGains, type Progress, type Settings, DEFAULT_SETTINGS, DEFAULT_SOUND, emptyProgress, mergeCloudSettings, withoutDeviceSettings } from '../storage/progress';
import { activeMidiDevice, midiExpectedOf, migrateMidiExpectation, reconcileDevices, settingsDiff } from '../storage/deviceProfiles';
import { enableMidiIfGranted, midiPrefOf, setInputPrefs } from '../speech/inputSource';
import { keepAdoptedRoutes, liveRouteMs, setLatencyEnv } from './latencyGate';
import { onDefaultOutput, watchDefaultOutput } from '../audio/outputDevice';
import { setCaptureEnv, setPracticeCaptureOn } from '../speech/practiceCapture';
import { setSpeechLog } from '../speech/tts';
import { onVoiceFault } from '../speech/voiceLog';
import { takeVocabulary } from '../speech/spokenTake';
import { reportError } from '../cloud/errlog';
import { CaptureIndicator } from './PracticeCaptureSettings';
import { freshStartIfNeeded, PROGRESS_CUTOFF, PROGRESS_EPOCH, remoteSettingsForEpoch } from '../storage/freshStart';
import { cloudConfigured, currentUser, signInWithGoogle, onAuthChange, pullSettings, pushSettings, syncProgress, uploadResults, type CloudUser } from '../cloud/cloud';
import { onResultSaved, setResultAccount } from '../storage/resultsDirty';
import { shortHash } from '../storage/sync';
import { stepSessionId, techSessionId } from '../engine/sessionIds';
import { setDated, streakInputsOf, unionSettingsLogs } from '../engine/datedLog';
import { drillSync } from '../cloud/drillSync';
import { markDrillDirty, onDrillDirty } from '../storage/drillDirty';
import { AccountCard, PathExtras } from './lazyScreens'; import type { SyncState } from './Account';
import { Home, lessonStates, TopBar } from './Home';
import { COMEBACK_LINE, comebackBlocks, comebackOf, lastPracticeBefore, RETURN_LINE, returnBlocks } from '../engine/comeback';
import { KeysSoundAsk, useMidiDevices, type KeysSoundProp } from './KeysSound';
import { LessonScreen } from './lazyScreens';
import { EarRoundScreen } from './lazyScreens';
import { axisDeviceId, openImprovRound, registerFromProgress, useAxisSessionWriter, writeBlockTake } from './axisWriters';
import { dayProgressOf, goalIsSet, recordTake, setDayCreditHost, sittingOf, writeDayPlan } from './dayCreditStore';
import { CrossCreditSummary } from './CrossCredit';
import { summaryOf } from './crossCreditModel';
import { atOf, itemShape, SITTING_GAP_MS, SKILL_ITEM, usedOf, type DayPlan, type OffLine, type PlanBlock, type TakeFact } from '../engine/dayCredit';
import { progressStores, registerProgressStores, sourcesOf } from './courseProgress';
import { formsInTracks, hasTracks, shownTracks } from '../engine/tracks';
import { dayRowsOf, ledgerFromDays, trackChoiceOf, trackFilterChips, withTrackChoice, type TrackChoice } from '../engine/leadTrack';
import { RepPicker, shortTitle } from './RepPicker';
import { pickerOf, type PickSub, type WorkoutPick } from '../engine/workoutPick';
import { tuneRoleName } from './tuneRoleName';
import { trackName as trackNameOf } from './trackName';
import { libraryItem as libItemOf } from '../content/classicalLibrary';
import { sharedAreas } from '../engine/trackLevels';
import { blockEntry, blockRoundItems, blockVerdict, practiceKey, type BlockItem, type ImprovLogEntry, studioSessionsOf } from '../engine/improvEvidence';
import { axisReaders } from '../storage/axisRows';
import { localDay as earLocalDay, type EarArea, type RoundOffer } from '../engine/earLevel';
import type { EarRoundOutcome } from './EarRound';
import { earRoundHousekeeping } from '../engine/earWriters';
import { roundKindOf } from '../engine/promotion';
import { earRoundRow } from '../storage/axisRows';
import { SettingsScreen } from './lazyScreens';
import { GameScreen, GameSetup } from './lazyScreens'; import type { GameSetupValue } from './Games';
import { VocalScreen } from './lazyScreens';
import { DailyScreen, DuelScreen, DuelSetup, GhostScreen } from './lazyScreens';
import { OnlineScreen } from './lazyScreens'; import { PENDING_ONLINE_KEY } from './onlineKeys';
import type { FactLevel, FactTopic } from '../engine/theoryFacts';
import { DroneScreen } from './lazyScreens';
import { AssignedCard, ClassesScreen } from './Classes';
import { assignsOfCourse, teacherWorkOfCourse } from '../engine/assignCourse';
import { myClasses, openAssignments, withAssignOpts } from '../cloud/classes';
import { CHANNEL_WORD } from '../engine/assignChannel';
import { ContinueStrip, TodayNextStep, WaitingAsk } from './TodayExtras';
import type { SetKind } from '../engine/tournament';
import type { GameKind } from '../game/memoryGame';
import { MenuSheet } from './lazyScreens';
import { GAMES2, PlayScreen, STYLES_LINE, TabBar, TAB_ROUTES, WhatsNewButton, type TabId } from './Arcade';
import { Tuner } from './lazyScreens';
import { ChordFinder } from './lazyScreens';
import { ChordBuilder } from './lazyScreens';
import { Metronome } from './lazyScreens';
import { Drills } from './lazyScreens';
import { drillSettingsOf } from './drillSettings';
import { earTestPriors, earTestRows, retestOffer } from './levelTestWrite';
import type { EarTestLessonDef } from '../engine/earLevelTest';
import { EAR_AREA_IDS } from '../engine/earAreas';
import { LevelTestScopeSheet, RetestCard, ReturnCard, TestResumeCard } from './LevelTestSummary';
import { loadSavedTest } from './levelTestSaved';
import { testUnits as ltTestUnits } from '../engine/testUnits';
import { levelTestEstimateFromSettings, levelTestUnitsFromSettings } from './levelTestUnits';
import { levelTestMigrationDue, levelTestMigrationRows, markLevelTestMigrated, markTickSeeded, tickSeedDue, tickSeedRows } from './levelTestMigrate';
import { ensureVoiceLegacy } from './voiceLegacy';
import { PLACEMENT_ORDER, ratingDrift, recalibration } from '../engine/placement';
import { mergePriors, tierPlacement } from '../engine/tierPlacement';
import { placementOfCourse } from '../engine/placement';
import { foldFromMemo } from '../engine/stats';
import { BadgeShelf, ChallengeCard, BadgeCard } from './lazyScreens';
import { domainTopic } from './labels';
import { TierStage } from './TierStage';
import { badgeLogAfter, challengeMonth, evaluateBadges, readLog } from '../engine/badgeEngine';
import { setPieceStyles } from '../engine/badgeCatalog';
import { migrateBadges } from '../engine/badgeMigrate';
import type { BadgeEval, EarnedBadge } from '../engine/badgeTypes';
import { withFacts } from '../engine/badgeFacts';
import { badgeCards, badgeEvidence, badgeQueue, markBadgesSeen, setBadgeCards, setBadgeQueue } from '../storage/badgeEvidence';
import { noteBadgeMerge, takeBadgeOrigin } from '../storage/badgeOrigin';
import { installFactsSender, syncBadgeFacts } from '../cloud/badgeFacts';
import { friendsSinceOf, FRIENDS_SINCE_EVENT } from '../storage/friendsSince';
import { setItemNames, setPieceTitles, setRuleNames } from '../engine/badgeText';
import { badgeCardShows, badgeHostAt, pickCard, queueAfter, queueLive, queueWithout, type SessionBadges } from '../engine/badgeMoment';
import { pieceTitle, rememberPieceTitle } from '../storage/pieceTitles';
import { clearFactsQueue, queueFacts } from '../storage/factsOutbox';
import { useCoachQuiet } from './coachQuiet';
import { familyById, itemTargetBpm } from '../engine/drills/plan';
import { hubTodayDrills, improvOffered, inKeyDrills, lickOffered, tasteBeyond } from '../engine/drills/offerLevel';
import { blockLabel, blockSubName, freshBlocks, FreshWorkoutContext, mapBlocksOf, setLabelCourse, WorkoutCard, WorkoutRunScreen, type DaCardInfo } from './Workout';
import { WorkoutMap } from './WorkoutMap';
import type { WorkoutDebriefProps } from './session/WorkoutDebrief';
import { addSession, endBlockEarly, reviewsDone, fillBlock, improvBlockTarget, isTodayTech, creditLive, markTried, noteRound, repeatsRound, roundSig, servedSteps, withConceptSkip, plusFive, areaMinutes, betweenNow, blockLeftMs, liveLeftMs, minutesOf, repertoireOpens, canRescale, clearBetween, contextSwap, extendLast, feedbackNudge, focusAreas, focusBlocks, focusIdOf, improvMode, markServed, parseFocus, reasonLine, rescale, sessionReason, targetFocusBlocks, total as blocksTotal, nextBlock, nextForBlock, nudgedRatings, runLeftMs, startRun, suggestWorkout, improvLevelToday, pieceWhyToday, teacherItems, teacherToday, openTeacherWork, teacherPick, workedToday, servedLesson, unitRemaining, unserved, waitingArea, withTeacher, type Block, type BlockTarget, type FocusMode, type FocusTarget, type RepPick, type SuggestInput, type WorkoutRun } from '../engine/workout2';
import { closeness, improvCloseOf, slippingItems, weekAreaMinutes } from '../engine/sessionNeed';
import { focusSheet, itemCells, rungCells, type CellState } from '../engine/drills/focusSheet';
import { cellDue, cellItemIds, cellKey, keyMatrix, type MatrixCell } from '../engine/drills/keyMatrix';
import { RUNG_TAG_NAME } from '../engine/drills/keyIndex';
import { keySessionLadder } from '../engine/drills/stages';
import { planFamily } from '../engine/drills/todayPlan';
import { coachable } from '../engine/drills/coach';
import { lickPool } from '../engine/vocab';
import { keysInOrder } from '../engine/drills/generate';
import { itemStatus, type ItemStatus } from '../engine/drills/itemStatus';
import type { SheetData, SheetWhich } from './Workout';
import { dayKeyIfKept, ensureDayKey, formCell, improvRootOf, keptPlan, matrixInst, matrixTierOf, pianoGatesOf, projectionInput, techBlockRuns, todayTech } from './todayTech';
import { drillXp } from '../engine/drills/events';
import { axisName, blockAxis, blockUnits, daOn, daPlan, loadCover, saveCover, sessionStamp, practisedAxes, vocalBlockRef, type DaPlan } from './dailyPlan';
import { readingStep, READING_FAMILY, sightForToday } from '../engine/channelPlan';
import { axesOf, daTiltLine, noteCover, paceOf, presetPace, streakTargetOf, weeklyCountOf } from '../engine/dailyAllocation';
import { weekStripOf } from '../engine/weekStrip';
import { WeekStrip } from './WeekStrip';
import { logAreaDay, readAreaLog, readDayCtx, saveDayCtx, waitAsked, setWaitAsked, noteStepInWorkout, type DayCtx } from './workoutLog';
import { CoachTilt } from './CoachTilt';
import { activeTilt } from '../engine/aiTilt';
import { rbiTier, type ImprovTake } from '../engine/rotationSheet';
import { keyName as keyNameOf } from '../engine/drills/generate';
import { DOMAINS, evidence, weakestSkill } from '../engine/rating';
import { useMotion } from './motion';
import { ICON_MOTION_ROUTES } from './paper/motion';
import { MonthReviewIcon, ProgressTabs, shareCanvas } from './Stats';
import { bumpCount } from '../engine/stats';
import { gameAccuracy } from '../engine/gameRating';
import '../tiers.css';
import { submitGameBest } from '../cloud/compete';
import { socialInfo, TIERS, clearsRun, isTier, tierStepStars, tierInfo, tierKey, type DynName, type TierInfo } from '../engine/gameTiers';
import { Flight } from './lazyScreens';
import { NameTune } from './lazyScreens';
import { TuneUp } from './lazyScreens';
import { Highway } from './lazyScreens';
import { DrumGame } from './lazyScreens';
import { GrooveOff } from './lazyScreens';
import { MelodyPuzzle } from './lazyScreens';
import { PitchMemory } from './lazyScreens';
import { PeakHunter } from './lazyScreens';
import { Rush } from './lazyScreens';
import { ReharmSpot } from './lazyScreens';
import { TranscribeRace } from './lazyScreens';
import { BhInTime } from './lazyScreens';
import { RiffEcho } from './lazyScreens';
// 0.76: instrument, voice and drum games (GAMES_TIERS_PLAN §3)
import { PlayItBack, RootsByEar } from './lazyScreens';
import { VoicingSprint } from './lazyScreens';
import { ChordChangeRace } from './lazyScreens';
import { WalkTheChanges } from './lazyScreens';
import { HarmonyHold } from './lazyScreens';
import { GuideToneRunner } from './lazyScreens';
import { StaffRunner } from './lazyScreens';
import { RootCatcher } from './lazyScreens';
import { StrumChanges } from './lazyScreens';
import { ReboundBall } from './lazyScreens';
import { SingBack } from './lazyScreens';
import { SingLine } from './lazyScreens';
import { SingLineTile } from './SingLineTile';
import { Call5432 } from './lazyScreens';
import { EnclosureTarget } from './lazyScreens';
import { ChangesCrossword } from './lazyScreens';
import { HoldTheNote } from './lazyScreens';
import { ThirdJump } from './lazyScreens';
import { DarkSide } from './lazyScreens';
import { EuclidGame } from './lazyScreens';
import { WhichPair } from './lazyScreens';
import { MirrorGame } from './lazyScreens';
import { Tonnetz } from './lazyScreens';
import { SingInterval } from './lazyScreens';
import { KitRead } from './lazyScreens';
import { NameGroove } from './lazyScreens';
import { BorderControl } from './lazyScreens';
import { WhichBrother } from './lazyScreens';
import { RunCatcher } from './lazyScreens';
import { CompCaller } from './lazyScreens';
import { Elevator } from './lazyScreens';
import { PolyLock } from './lazyScreens';
import { GameBoard } from './lazyScreens';
import { GAME_TITLES } from '../engine/gameBoard';
import { COURSE_GAMES, courseGames, improvInDrills } from './courseRows';
// The social round (SPEC-SOCIAL §8, 2026-11-12): milestone posts, challenge links.
import { ChallengeSheet } from './lazyScreens';
import { clearPendingChallenge, openChallenge, pendingChallenge, postMilestones, savePendingChallenge, type OpenedChallenge } from '../cloud/community';
import { challengeFromHash, learnedStandards, type MilestoneEvents } from '../engine/socialRound';
import { effectivePrivacy } from '../engine/privacy';
import { loadSlot, parsePathStepKey, pathStepKey, saveSlot } from '../storage/resume';
import { drillStartOf, legacyStarts, voiceDone, voiceKeptOpen, voiceStickyRefs } from '../storage/drillStarts';
import { voiceAxisPractiseRef } from '../engine/voiceTier';
import { assignRunKey, hasCoachRun, loadOpenRun, loadQueueIds, todayRunKey } from '../storage/coachRun';
import { addSessionRecord, clampDaily, dailyMinutesOf, legacyRunSlotKey, pickRun, practiceDaysOf, runSlotKey, sessionRecordOf, todayEditsFor, todayFocusFor, todayMinutesFor, weeklyGoalMin, withTodayEdits, withTodayMinutes, type SessionFocus } from '../engine/practiceSession';
import { AllLessons, newlyTicked, nodeTitle, stepTitle, useMasteryView, usePathView, useTickWriter } from './Path';
import { dayNumber, daysOf, daysRows, tickKey } from '../storage/testRows';
import { unconfirmedOf } from '../engine/practice/unconfirmedOf';
import { checkpointTech, checkTechStars, leadsTo, masteryLine, strengthenDrills, strengthenStep, unitMastery, UNIT_MASTERY_XP } from '../engine/pathMastery';
import { THEMES, checkpointParts, checkpointSession, quickCheckLesson, quickCheckSeed, recordStep, stepSession, stepStars, hasQuestions, testOutLeft, testOutPassed, testOutSession, type PathStep, type PathUnit, type UnitStep } from '../engine/path';
import { FriendsScreen } from './lazyScreens';
import { useWakeLock } from './useWakeLock';
import { clearPendingFriend, friendFromHash, pendingFriend, savePendingFriend, setFriendFlash } from '../engine/shareLinks';
import { addFriend, enablePush, refreshPush, reportGameBest, reportRating, reportStreakCover, reportStreakDays, setProfile, uploadAvatar, type CourseLevelRec } from '../cloud/social';
import { freshOf, loadSeen } from '../storage/classSeen';
import { BellButton, BellSheet, useClassInbox } from './ClassBell';
import { answerRetest, answerReturn, courseHasProgress, firstWeekDay, levelOfReport, levelTested, markRatings, markSetup, markStartChoice, markTasteDone, markTasteOpened, markWinSeen, migrateCourseStart, offerDue, pickProbes, reportCourse, sessionsSince, setPersonalGoal, setupNeeded, snoozeOffer, stageOf, goalById, tasteFor, type CourseStartMap, type ProgressFacts, type SelfReport } from '../engine/courseStart';
import { jazzFocusOn, jazzOpenIn } from '../engine/jazzFold';
import { coursePathMode, leftOut, optedOut } from '../engine/registry/settings';
import { logStyleMinutes, migrateStyleFocus, weakAreaOf } from '../engine/styleFocus';
import { improvModeOf, improvStyleOf, inJazz, migrateCourseTracks, planRecordOf, recordStyles, styleWeight, tracksOf, weightedFocus } from '../engine/trackRecord';
import { pickOne, type StyleId, type TrackId } from '../engine/styles';
import { StyleCards, styleRowLine } from './StyleTaster';
import { Sheet as KitSheet } from './kit';
import { focusSuggestions, myAssignments } from '../cloud/teacher';
import { tasteDrills, tasteLesson } from '../engine/tasteLessons';
import { realDrills } from '../engine/tasteLessons';
import { selfPriorsOf } from '../engine/selfPrior';
import { bandBars, entryTrackOf, markRealDone, markRealOpened, markRealSeen, realMusicCard, realMusicFor, skipReal } from '../engine/courseStart';
import { RealMusicCard, xpGoalOfMinutes } from './CourseStart';
import { Opener, type OpenerSpec } from './Opener';
import { stepGlyphOf } from './Path';
import { courseOpenerSeen, markCourseOpener, markUnitOpener, topUnitOf, unitOpenerDue, unitThemeOf } from '../content/openers';
import { BEGINNER_SELF, CourseGoalCard, CourseSetup, CourseStartHero, CourseWelcome, FirstWeekCard, FirstWin, LevelOfferCard, SelfRatings } from './CourseStart';
import { isCapped } from '../engine/privacy';
import { AgeGate } from './AgeGate';
import { useServerAge } from './useServerAge';
import { overallRating } from '../engine/rating';
import { APP_VERSION, unseenChanges } from '../version';
import { params, piano, SIMULATED, store, tts } from './services';
import { midi } from '../speech/midi';
import { installBugReportFlush, setEvidenceSource, setReportContext, setReportProbe } from '../cloud/bugReport';
import { collectEvidence, setEvidenceAudio } from '../cloud/evidence';
import { ReportHost, ReportTab } from './ReportProblem';
import { syncRepMarks } from './repMarksSync';
import { RepertoireScreen } from './lazyScreens';
import { engineArg, engineHash, isEngineRoute, legacyPracticeHash, practiceRouteOf, repHash, type RepView, type WayIn } from './practiceRoutes';
import { stepChannelOf, type StepChannel } from '../engine/stepChannel';
import { itemOfAssign, parseDrillRef, scaleFormsFor } from '../engine/itemAssign';
import { rungKeyOf, stepLickOf } from './itemRoutes';
import { chartOfLevel, chartOfPiece, libraryFor, parsePieceKey, pieceDrillCourse, pieceKey, repDueKey, whereInPath, type LibEntry, type PieceAction } from '../engine/repLibrary';
import { firstRootPc } from './chartRoot';
import { PlaceSpark } from './lazyScreens';
import { placeOfRoute, placeTitle, rememberPlace } from './continuePlace';
import { DrumImprovScreen } from './lazyScreens';
import type { LeadSheet } from '../engine/leadsheet';
import { irealStyle } from '../engine/leadsheet';
import type { ChartStyle } from '../engine/charts';
import { isRepLesson, repGoal, repItem, repResult, repResults, type RepCourse, type RepItem, type RepWay } from '../engine/repertoire';
import { repItemStyle } from '../engine/repStyleGoal';
import { isDrillWay, repDrills } from '../engine/repertoireDrills';
import { planRoleTake, playableRoles, tuneStart, type SoloSubId } from '../engine/tuneRoleTakes';
import { addTake, currentTuneOf, emptyTuneStore, makeTake, realisationResult, tunesTrackOf, tunesTracks, tuneStoreKey, withCurrentTune, type RealisationAsk, type TakeComponents, type TakeVariant, type TunesTrack } from '../engine/tunes';
/** SPEC-STANDARDS-LIBRARY v1.8: a tune page's Role take run (AppRun.tune). */
const EMPTY_TUNES = emptyTuneStore();

type TuneRun = { course: CourseId; track: TunesTrack['track']; tuneId: string; role: string; interval: number; variant: TakeVariant; level: number; itemId: string; /** A realisation take: what it asked (graded by components). */ ask?: RealisationAsk };
import { melodyByEar, melodyDrillOf } from '../engine/repMelody';
import { tuneBassSpec, tuneDrumText, tuneGuitarSpec } from '../engine/realTunes';
import { realTuneById } from '../content/realMusic';
import { ownSongKind } from '../engine/drills/drumSong';
import { chartKind } from '../engine/drills/chartDrills';
import { licksThatFit, lickImprovChart } from '../engine/lickImprov';
import { channelGroup, channelXp, courseOfInstrument, MEMORY_XP, noteChannelWeek, profileOf, strongOf, takeChannelOf } from '../engine/channelPlan';
import type { Channel } from '../engine/drills/channel';
import { setPreferredMic } from '../speech/mic';
import { PracticeDiaryScreen, DiaryEntryCard, plateausOf } from './PracticeDiary';
import { AllToolsScreen } from './AllTools';
import { ConsentBody, RecordingsEntryCard, RecordingsScreen } from './lazyScreens';
import { applySyncedMeta, putSyncedTake, runCleanup, setRecordingContext, setRecordingPrefs, setVocalMigrationSource, subscribeRecordings, syncCandidates } from '../storage/recordings';
import { listTakes as listOldVocalTakes } from '../storage/takes';
import { armGameTap, keepGameTake, setRecKindHint, setRecRoute } from './recKeep';
import { stopRunningTake } from './useStops';
import { kindOfRoute, measuredMsOn } from '../engine/practiceTime';
import { instrumentAreaOfKind, instrumentAreaStretch, takeInWeakerArea } from '../engine/areaStretch';
import { DAY_SHARES } from '../engine/workout2';
import { addBandMs, bumpTake, stretchXp, takeBand, type TakeBand, type TakeCounts, type T2 } from '../engine/stretch';
import { cellBonus, dayRecordBonus, keyBonus, sessionBonus, type Bonus } from '../engine/momentum';
import { MIN_GRADED, repeatKey, slowCapMs, untimedCapMs, xpV2Live, type XpResult } from '../engine/xp';
import { bookTake as bookXpTake, xp2DetailSink } from '../storage/xpShadow';
import { lastTakePlayMs } from './takeClock';
import type { TakeTip } from './TakeLine';
import type { ChartTakeFacts } from './Drills';
import { chartTake, roundBpm } from '../engine/improv/blockAdapter';
import { chartTakeSpec } from '../engine/improv/stageGen';
import { hm, milestoneText, sessionReward, type SessionReward } from '../engine/sessionReward';
import { installSnapshotRecorder, noteImprovTake } from '../storage/snapshots';
import { drumStyleBlock, DRUM_GROOVE_MINUTES } from '../engine/drills/drumStyleBlock';
import { STYLE_SHARE, weekKeyForLevel } from '../engine/drills/todayPlan';
import { families } from '../engine/drills/plan';
import { snapshotExtra } from './snapshotInputs';
import { addJournalNote, loadLedger, installPracticeClock, notePracticeInput, onMeasuredDay, recordPlateauTry, recoveredRunMs, setPracticeContext, subscribePractice } from '../storage/practice';
import { clearOpenRun, findOrphanRun, noteOpenRun, orphanRow, remainingTally, settleOrphanRun } from '../storage/openRun';
import { activityStore } from '../storage/activity';
import { installActivitySync } from '../cloud/activitySync';
import { installPieceSync } from '../cloud/pieceSync';
import { pieceSessionId } from '../engine/activity';
import { WithActivity } from './WithActivity';
import { noteSubject, setClockSubject } from '../storage/sessionSubjects';
import { otherKey, stepBack, type PlateauFinding } from '../engine/plateau';
import { Icon } from './icons';
import { LineIcon } from './LineIcon';
import { registerLangSetter } from './langSwitch';
import { rememberSplashPrefs } from './brand/splashDecision';
import { localDayOf } from '../engine/localDay';
import { applyNotationPrefs, notationPrefsOf, pianoReadingLevel } from './notationPrefs';
import { setCountInPref } from '../engine/drills/timeline';
import { bindCountInWriter } from './CountInTag';
import { standardById, chartText } from '../engine/standardsLib';
// badge facts that name a piece by id (P06) show the title kept on this device
setPieceTitles(pieceTitle);
// badge facts that name a drill item show its family's title, never the id
setItemNames((f, l) => familyById(f as FamilyId)?.title[l]);
// SPEC-BADGES §12.3: the rule names (D10) and the library's piece styles (F25) load only once such a record exists
const badgeLookups = { rules: false, styles: false };
function loadBadgeLookups(items: Record<string, unknown> | undefined): void {
  const ids = Object.keys(items ?? {});
  if (!badgeLookups.rules && ids.some((k) => k.includes(':con-'))) {
    badgeLookups.rules = true;
    void import('../engine/drills/variationAxes').then((V) =>
      setRuleNames((id, lang) => (V.CONSTRAINTS.some((c) => c.id === id) ? V.axisVarName({ kind: 'con', id: id as Parameters<typeof V.conById>[0] }, 0)[lang] : undefined)),
    );
  }
  if (!badgeLookups.styles && ids.some((k) => k.startsWith('pv:'))) {
    badgeLookups.styles = true;
    void import('../content/classicalLibrary').then((L) => setPieceStyles((id) => L.libraryItem(id)?.style));
  }
}

/** Screens that play the band (0.69: its sets load here, and only here on Lite / Standard). */
/** The Repertoire review block's screens (SPEC-PRACTICE-IA-3 §5): the piece and the practice opened from it. */
/** The screens a workout block hands the player to that carry the workout strip (the block's name and time left). */
/** The workout shows an item's brief page once a day: true when it was shown already (and notes it as shown otherwise). */
function briefSeenToday(key: string): boolean {
  const day = localDay(new Date());
  try {
    const o = JSON.parse(sessionStorage.getItem('toneturn.briefsSeen') ?? 'null') as { day: string; keys: string[] } | null;
    const keys = o?.day === day ? o.keys : [];
    if (keys.includes(key)) return true;
    sessionStorage.setItem('toneturn.briefsSeen', JSON.stringify({ day, keys: [...keys, key] }));
  } catch {
    /* private mode: shown every time */
  }
  return false;
}
const WORKOUT_STRIP_ROUTES: ReadonlySet<string> = new Set(['improv', 'pieces', 'groove-echo', 'odd-echo', 'vocal']);
const REP_REVIEW_ROUTES = ['repertoire', 'drills', 'charts', 'vocal', 'pieces', 'mysong', 'transcribe', 'transcribe-coach', 'improv', 'singalong', 'perform', 'lesson', 'game', 'slowdown', 'mixer'] as const;
const BAND_ROUTES = new Set<string>(['charts', 'improv', 'groove', 'metronome', 'mixer', 'slowdown', 'perform', 'highway', 'drills', 'workoutrun', 'land', 'groove-echo', 'odd-echo', 'time-lock', 'ghost-control', 'rudiment-rush', 'groove-off']);
/** Screens where an offer sheet (jump-ahead test) may open: never during practice, a run or a game. */
/** When a test-out was last taken from the offer or finished (kept beside the offers' snoozes): placement.ts DayForm.offerAfter. */
const TEST_OUT_AT = 'testout';
const RECAL_CALM = new Set<string>(['home', 'path', 'skills', 'insights', 'me']);

type Route = 'intake' | 'home' | 'path' | 'arcade' | 'lesson' | 'settings' | 'diagnostics' | 'games' | 'game' | 'friends' | 'skills' | 'daily' | 'duel' | 'duelplay' | 'online' | 'drone' | 'classes' | 'ghost' | 'truefalse' | 'vocal' | 'singalong' | 'perform' | 'learned' | 'tuner' | 'metronome' | 'songs' | 'repertoire' | 'drills' | 'workoutrun' | 'peakhunter' | 'rush-chord' | 'rush-note' | 'rush-fretboard' | 'rush-interval' | 'rush-keysig' | 'rush-progression' | 'rush-voicing' | 'rush-scale' | 'rush-standard' | 'reharm' | 'transcribe' | 'bhtime' | 'riffecho' | 'polylock' | 'gameboard' | 'flight' | 'pitchmemory' | 'nametune' | 'tuneup' | 'highway' | 'melodypuzzle' | 'charts' | 'slowdown' | 'pieces' | 'mixer' | 'insights' | 'groove' | 'welcome' | 'coursestart' | 'puzzle' | 'improv' | 'exams' | 'plans' | 'admin' | 'land' | 'groove-echo' | 'odd-echo' | 'time-lock' | 'ghost-control' | 'rudiment-rush' | 'groove-off' | 'transcribe-coach' | 'chordfinder' | 'mysong' | 'chordbuilder' | 'playback' | 'voicingsprint' | 'changerace' | 'walkchanges' | 'rootsear' | 'harmonyhold' | 'singinterval' | 'kitread' | 'namegroove' | 'depth' | 'guidetone' | 'call5432' | 'enclosure' | 'crossword' | 'holdnote' | 'bordercontrol' | 'whichbrother' | 'runcatcher' | 'compcaller' | 'elevator' | 'diary' | 'staffrunner' | 'rootcatch' | 'strumchange' | 'rebound' | 'singback' | 'singline' | 'thirdjump' | 'darkside' | 'recordings' | 'encore' | 'whichpair' | 'mirror' | 'tonnetz' | 'teach' | 'challenges' | 'euclid' | 'classical' | 'earround' | 'me' | 'alltools';
/** Invite links: #/online/CODE */
const onlineCodeFromHash = () => (/^#\/?online\/(\w+)/.exec(location.hash)?.[1] ?? '');
const PLAY_HASH = 'play';
/** Screens without the report edge tab: the first questionnaire, settings (the menu has the row) and lessons (own flag). */
const NO_REPORT_TAB = new Set<string>(['intake', 'welcome', 'coursestart', 'settings', 'admin', 'lesson', 'plans']);
/** The app (re)opened inside an exercise — the phone reloaded a tab it had closed in the background. */
const BOOT_IN_PLAY = typeof location !== 'undefined' && location.hash.replace(/^#\/?/, '') === PLAY_HASH;
const LESSON_TITLE_FALLBACK = { en: { wrong: 'Wrong notes' }, he: { wrong: 'תווים שגויים' } };
const enterPlay = () => {
  if (location.hash.replace(/^#\/?/, '') !== PLAY_HASH) location.hash = `/${PLAY_HASH}`;
};
const routeFromHash = (): Route => {
  // Owner 2026-12-19: licks are Drills › Improvisation › Vocabulary content — the old Licks addresses land in their new
  // places (the library on Drills' Vocabulary, Mine on Encore, the ear steps on #/ear-steps), rewritten in place.
  const legacy = legacyLicksHash(location.hash);
  if (legacy) {
    history.replaceState(history.state, '', `#${legacy.hash}`);
    if (legacy.vocab) notePendingVocab();
  }
  // Phase 3 (SPEC-PRACTICE-IA-3 §5): Charts, My pieces, My song and the songbook live in Repertoire, the transcription
  // coach in Licks › Transcribe — their old homes land there (practiceRoutes.ts).
  const legacyP = legacyPracticeHash(location.hash);
  if (legacyP) history.replaceState(history.state, '', `#${legacyP}`);
  const pr = practiceRouteOf(location.hash);
  if (pr) return pr;
  // IA 2026-12-07 (owner): the path screen is gone; its old address (bookmarks, tests, deep links) lands on Progress,
  // whose "What's next" carries the path's order. Rewritten in place, so Back never returns to it.
  // SPEC-DESIGN-PASS §7.3: Voice check became Settings › Instruments & devices; its old address lands there.
  if (/^#\/?diagnostics(\/|\?|$)/.test(location.hash)) {
    history.replaceState(history.state, '', '#/settings/devices');
    return 'settings';
  }
  if (/^#\/?path(\/|\?|$)/.test(location.hash)) {
    history.replaceState(history.state, '', '#/skills');
    try {
      sessionStorage.setItem('toneturn.progressTab', 'overview');
    } catch {
      /* private mode */
    }
    return 'skills';
  }
  const h = location.hash.replace(/^#\/?/, '').replace(/^online\/.*$/, 'online').replace(/^settings\/.*$/, 'settings').replace(/^recordings\/.*$/, 'recordings').replace(/^encore[/?].*$/, 'encore').replace(/^teach\/.*$/, 'teach').replace(/^challenges[/?].*$/, 'challenges').replace(/^friends\/class\/.*$/, 'friends').replace(/^classes\/.*$/, 'classes');
  return (['path', 'arcade', 'settings', 'diagnostics', 'games', 'friends', 'skills', 'daily', 'duel', 'online', 'drone', 'classes', 'ghost', 'truefalse', 'vocal', 'singalong', 'perform', 'learned', 'intake', 'tuner', 'metronome', 'songs', 'repertoire', 'drills', 'workoutrun', 'peakhunter', 'rush-chord', 'rush-note', 'rush-fretboard', 'rush-interval', 'rush-keysig', 'rush-progression', 'rush-voicing', 'rush-scale', 'rush-standard', 'reharm', 'transcribe', 'bhtime', 'riffecho', 'polylock', 'gameboard', 'flight', 'pitchmemory', 'nametune', 'tuneup', 'highway', 'melodypuzzle', 'charts', 'slowdown', 'pieces', 'mixer', 'insights', 'groove', 'welcome', 'coursestart', 'puzzle', 'improv', 'exams', 'plans', 'admin', 'land', 'groove-echo', 'odd-echo', 'time-lock', 'ghost-control', 'rudiment-rush', 'groove-off', 'transcribe-coach', 'chordfinder', 'mysong', 'chordbuilder', 'playback', 'voicingsprint', 'changerace', 'walkchanges', 'rootsear', 'harmonyhold', 'singinterval', 'kitread', 'namegroove', 'depth', 'bordercontrol', 'whichbrother', 'runcatcher', 'compcaller', 'elevator', 'guidetone', 'call5432', 'enclosure', 'crossword', 'holdnote', 'diary', 'staffrunner', 'rootcatch', 'strumchange', 'rebound', 'singback', 'singline', 'thirdjump', 'darkside', 'recordings', 'encore', 'whichpair', 'euclid', 'mirror', 'tonnetz', 'teach', 'challenges', 'classical', 'earround', 'me', 'alltools'] as Route[]).includes(h as Route) ? (h as Route) : 'home';
};

/** The level a generated modes lesson was made at (from its first question's pool size). */
const modesAgainLevel = (def: { questions: { choices: unknown[]; difficulty: number }[] }) => {
  const d = def.questions[0]?.difficulty ?? 900;
  const i = MODE_ID_LEVELS.findIndex((_, k) => d < (MODE_ID_LEVELS[k + 1]?.base ?? Infinity));
  return Math.max(1, i + 1);
};

/** What says a course was already played (SPEC-COURSE-START migration): path facts, results, technique, vocal levels. */
const courseFactsOf = (s: Settings, p: Progress): ProgressFacts => ({
  activeCourse: s.activeCourse,
  pathFacts: s.pathFacts,
  pathFactsBy: s.pathFactsBy,
  // Appendix A: an XP-only row (a bonus) never marks a course started: not by its course, nor by a missing course
  // (taken for the ear course), nor by its lesson entry.
  history: realResults(p.history),
  lessonsDone: Object.entries(p.lessons).filter(([id, l]) => !isXpOnly(id) && (l?.completions ?? 0) > 0).length,
  drillFamilies: [...new Set(Object.values(p.drillItems ?? {}).map((x) => x.family as string))],
  vocalPassed: p.vocal?.passed?.length ?? 0,
});

/** SPEC-CLIMB-SYNC §3.2: one drill sync for a signed-in player — pull and merge, then push (refused items are pulled
 *  and pushed once more). Returns the progress as saved and whether everything went out. */
async function drillSyncNow(userId: string, onMerged?: (p: import('../storage/progress').Progress) => void): Promise<{ progress: import('../storage/progress').Progress; ok: boolean }> {
  const ok = await drillSync({
    epoch: PROGRESS_EPOCH,
    userId,
    items: async () => (await store.loadProgress()).drillItems ?? {},
    merge: async (remote) => {
      const r = await store.mergeDrillItems(remote);
      // the screen's copy follows the merge at once (not only after the push): its next save builds on the merged items
      if (r.changed.length) (noteBadgeMerge(), onMerged?.(r.progress));
      return { items: r.progress.drillItems ?? {}, changed: r.changed };
    },
    // SM §4.8 phase 2b: the `ax:` rows (axis stores, Ear trials / rounds, level-ups, level-test starts and ticks)
    axis: {
      rows: async () => (await store.loadProgress()).axisRows ?? {},
      merge: async (remote) => {
        const r = await store.mergeAxisRowsRemote(remote);
        if (r.changed.length) (noteBadgeMerge(), onMerged?.(r.progress));
        return { rows: r.progress.axisRows ?? {}, changed: r.changed };
      },
    },
  }).catch(() => false);
  return { progress: await store.loadProgress(), ok };
}

/** The later of two ISO times. */
const maxIso = (a: string, b: string): string => (a > b ? a : b);
/** The month's challenge value (the monthly challenge card; ranks.ts challengeProgress). */
/** SPEC-BADGES P05: the card reads the same `challengeMonth` as the badge (rows + every device's `chal:` facts). */
const challengeValue = (p: Progress, month: string): number => challengeMonth(p, month).value;

// Per-take detail rows from the engines (piece coach, sung notes, drills) go to the upload queue (cloud/calibUpload.ts).
setDetailSink(xp2DetailSink(noteTakeDetail));

/** The learner's tracks as the progress screens' stores hold them. */
const trackStores = (st: Settings) => {
  const tracks = shownTracks(st);
  return { track: tracks?.[0], tracks };
};

/** "Voice answers" opened from Settings: nothing to go on to. */
const CHOSE_VOICE = () => {};

export function App() {
  useMiniLoaded();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [progress, setProgress] = useState<Progress>(emptyProgress());
  const [progressReady, setProgressReady] = useState(false);
  // SPEC-PROGRESS-CHARTS §1 (phase 1b): today's progress snapshot, a few seconds after progress settles; the past is
  // back-filled once. Feeds the over-time charts; nothing on screen yet.
  // §1: rewritten after every session end of any kind (each ledger booking: ear, games, repertoire, improvisation) and
  // after any change of progress or settings — debounced, reading the latest state (installSnapshotRecorder).
  const snapIn = useRef<{ s: Settings | null; p: Progress }>({ s: null, p: progress });
  snapIn.current = { s: settings, p: progress };
  const snapRec = useRef<ReturnType<typeof installSnapshotRecorder> | null>(null);
  useEffect(() => {
    if (!progressReady) return;
    const r = installSnapshotRecorder(subscribePractice, () => ({ today: localDay(new Date()), items: snapIn.current.p.drillItems ?? {}, ledgerDays: loadLedger().days, extra: snapIn.current.s ? snapshotExtra(snapIn.current.s, snapIn.current.p) : undefined }));
    snapRec.current = r;
    r.schedule();
    return () => r.stop();
  }, [progressReady]);
  useEffect(() => snapRec.current?.schedule(), [progress, settings?.lickBook, settings?.rotationStats, settings?.pathFacts]);
  // PM phase E0: the progress screens read the `ax:` rows (registered before this render's screens read them); the axis
  // write (high-waters, course level, level-up log) seeds at load and runs at each session end (the workout debrief, the Ear round)
  registerFromProgress(progress);
  // SPEC-SKILLS-FIX §3.1 rule 6: a device that has had a MIDI input is a block route (the improvisation round from
  // Level 2 is the announced unseen-blocks check here)
  const blockRouteNow = !!settings && (midiExpectedOf(settings).length > 0 || midi.devices.length > 0);
  if (settings && progressStores().blockRoute !== blockRouteNow) registerProgressStores({ blockRoute: blockRouteNow });
  // SPEC-TRACKS T2: every screen ranks the piano on the learner's first track until T4 shows both (engine/trackLevels.ts)
  const tracksNow = settings ? shownTracks(settings) : undefined;
  // SPEC-MULTI-TRACK: two or more tracks on the active course (a course with tracks has "What's next" as one card per track,
  // ProgressOverview; the path's list serves the courses without tracks)
  const tracksMulti = !!settings && hasTracks(settings.activeCourse) && (tracksNow?.length ?? 0) > 1;
  // §2.7 the course chip in the top bar: two or more tracks add their short form ("Classical 5 · Jazz 3") as a second line
  const topItems = progress.drillItems;
  const topCourse = settings?.activeCourse;
  const topTracks = useMemo(() => (tracksMulti && topCourse ? trackLevelsOf(topCourse, { drillItems: topItems, vocal: undefined }) : null), [tracksMulti, topCourse, topItems, progress.axisRows, tracksNow?.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  if (settings && (progressStores().tracks ?? []).join() !== (tracksNow ?? []).join()) registerProgressStores(trackStores(settings));
  // SPEC-STANDARDS-LIBRARY v1.8 §14.2: the tune take stores feed the `standards` sub-area (progressView standardsLevel)
  if (settings && progressStores().tunes !== settings.tunes) registerProgressStores({ tunes: settings.tunes ?? null });
  // owner 2026-12-23 (engine/selfPrior.ts): "I play well" without a level test is a prior start, read as the areas' placement
  const selfPriorNow = settings ? selfPriorsOf(settings.courseStart, (c) => levelTested(c, progress.testsDone, Object.keys(drillStartOf(progress, settings)))) : undefined;
  if (selfPriorNow && JSON.stringify(progressStores().selfPrior ?? {}) !== JSON.stringify(selfPriorNow)) registerProgressStores({ selfPrior: selfPriorNow });
  useAxisSessionWriter(settings?.activeCourse, progressReady, false, setProgress);
  // 2026-12-05 (never lose progress): a technique run the app closed in the middle of writes its row now, dated at its
  // last take, with the time its takes measured — so Progress, the streak and the teacher see the session. Its streak and
  // snapshot day is the last take's (`now` = lastAt; the streak's day is the row's own, so today is not marked practised). The
  // run leaves the store only after the write resolved; a failed write retries at the next start (deterministic id).
  useEffect(() => {
    if (!progressReady) return;
    const o = findOrphanRun();
    if (!o) return;
    void store
      .recordCompletion(orphanRow(o.run, recoveredRunMs(o.run.lastAt), o.tally), new Date(o.run.lastAt))
      .then((p) => {
        settleOrphanRun(o.run);
        setProgress(p);
      })
      .catch(() => {});
  }, [progressReady]);
  // SPEC-LEVEL-TEST §12 / SPEC-PLACEMENT §9.6: the level-test migration, once per device (idempotent rows)
  useEffect(() => {
    if (!progressReady || !settings || !levelTestMigrationDue()) return;
    markLevelTestMigrated();
    const rows = levelTestMigrationRows(progress, settings, localDay(new Date()));
    if (rows) void store.recordAxisRows(rows).then(setProgress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressReady, !!settings]);
  // SPEC-VOICE-2 §6 item 3: the voice course's one-time legacy pass records (vocal.passed), once per device
  useEffect(() => {
    if (!progressReady) return;
    // re-read after the write (never a progress object from before other writes that finished meanwhile)
    void ensureVoiceLegacy().then(async (changed) => {
      if (changed) setProgress(await store.loadProgress());
    });
  }, [progressReady]);
  // §6.3 / §12 step 3: the ticked rows seeded once from every course's view (the active course's live facts included)
  useEffect(() => {
    if (!progressReady || !settings || !tickSeedDue()) return;
    markTickSeeded();
    const rows = tickSeedRows(progress, settings, localDay(new Date()));
    if (rows) void store.recordAxisRows(rows).then(setProgress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressReady, !!settings]);
  // "mf cleared — f opens" (GAMES_TIERS_PLAN §2.3): one line for a few seconds after a run clears a tier.
  const [tierToast, setTierToast] = useState<{ tier: DynName; next: DynName | null } | null>(null);
  useEffect(() => {
    const c = progress.lastTierClear;
    if (!c) return;
    const i = TIERS.indexOf(c.tier);
    setTierToast({ tier: c.tier, next: i < TIERS.length - 1 ? TIERS[i + 1] : null });
    // review S3: the write reaches React state too (the badge pass no longer resyncs progress from storage)
    void store.consumeTierClear().then(setProgress);
  }, [progress.lastTierClear]);
  // review 2 B1: the hide timer lives on its own, so the consume write (lastTierClear → undefined) cannot cancel it
  useEffect(() => {
    if (!tierToast) return;
    const id = window.setTimeout(() => setTierToast(null), 3500);
    return () => clearTimeout(id);
  }, [tierToast]);
  const [vocalWarmup, setVocalWarmup] = useState(false);
  const [route, setRoute] = useState<Route>(routeFromHash());
  const [lessonKey, setLessonKey] = useState(0);
  const [lessonId, setLessonId] = useState<LessonId>('bflat-two-homes');
  const [autoStart, setAutoStart] = useState(false);
  const [user, setUser] = useState<CloudUser | null>(null);
  const [gameKind, setGameKind] = useState<GameKind>('melody');
  const [gameSetup, setGameSetup] = useState<GameSetupValue | null>(null);
  const [gameKey, setGameKey] = useState(0);
  const [onlineCode, setOnlineCode] = useState(onlineCodeFromHash);
  const [onlineKey, setOnlineKey] = useState(0);
  /** Truth or Bluff → online: the room starts with these topics and level. */
  const [onlineFacts, setOnlineFacts] = useState<{ topics: FactTopic[]; level: FactLevel } | null>(null);
  const [duel, setDuel] = useState<{ names: string[]; kind: SetKind; rounds: number; tier?: DynName } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [arcadeKey, setArcadeKey] = useState(0);
  // Pricing (0.54): public prices and the free tier's limit; my plan (signed in). The cool-down shows when a free
  // player starts a lesson after today's free minutes (only when the owner turned the limit on).
  const [pricing, setPricing] = useState<Pricing | null>(null);
  const [plan, setPlan] = useState<MyPlan | null>(null);
  const [cool, setCool] = useState(false);
  useEffect(() => {
    void loadPricing().then(setPricing);
  }, []);
  useEffect(() => {
    if (user) void myPlan().then(setPlan);
    else setPlan(null);
  }, [user]);
  /** Today's practice minutes (about 20 s an answered item). */
  const minutesToday = () => {
    const d = localDay(new Date());
    return Math.round(progress.history.filter((h) => !isXpOnly(h.lessonId) && localDay(new Date(h.completedAt)) === d).reduce((a, h) => a + h.total, 0) / 3);
  };
  /** The free tier's cool-down (off unless the owner turned the limit on): true = stopped here. */
  const cooled = () => {
    if (pricing && coolDown(pricing, plan, minutesToday())) {
      setCool(true);
      return true;
    }
    return false;
  };
  // The parent digest (#/digest/<token>, 0.52): readable without signing in.
  const [digestToken, setDigestToken] = useState<string | null>(() => /^#\/?digest\/([\w-]{20,64})/.exec(location.hash)?.[1] ?? null);
  // Encore v3 (SPEC-PHRASE-STUDIO §11.7): a shared phrase's public link (#/p/CODE[/BEAT]) — readable without an account.
  const [publicLink, setPublicLink] = useState(() => publicFromHash(location.hash));
  useEffect(() => {
    const on = () => {
      const p = publicFromHash(location.hash);
      if (p) setPublicLink(p);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  /** Generated session in progress (placement / review / weekly puzzle). */
  /** Voice-consent gate for sessions started outside the Practice button. */
  const [consentThen, setConsentThen] = useState<null | (() => void)>(null);
  /** The sheet was just answered: what it goes on to runs before the new settings render, and must not be asked again
   *  (the first workout asked twice). */
  const voiceAnswered = useRef(false);
  const [generated, setGenerated] = useState<{ def: LessonDef; adapt?: (s: SessionState) => Question[] | null } | null>(null);
  /** The running lesson's save slot (every lesson keeps its place after each answer; playtesting, 0.35.2). */
  const [dropTick, setDropTick] = useState(0);
  type Brief = { kicker: string; title: string; about: string; topic?: string; keepStep?: string; level?: number; pathStep?: string };
  const [slot, setSlot] = useState<{ key: string; title: string; seed?: number; resume?: SavedSession; brief?: Brief; briefSeen?: boolean; sessionId?: string } | null>(null);
  const [sync, setSync] = useState<SyncState>('idle');
  // SPEC-INPUT-SOURCE R1: MIDI first, automatically — enabled at start-up whenever the browser already granted it (and
  // when the grant appears later), whatever the preference says; the permission prompt itself only ever follows a tap.
  useEffect(() => {
    let stop: (() => void) | null = null;
    let alive = true;
    void enableMidiIfGranted().then((f) => (alive ? (stop = f) : f()));
    return () => {
      alive = false;
      stop?.();
    };
  }, []);
  // Class assignments for the Home card (signed in only).
  const [assigned, setAssigned] = useState<ReturnType<typeof openAssignments>>([]);
  /** SPEC-CLASS-NOTIFICATIONS §4.5: assignments with something new (a new assignment or a teacher reply). */
  const [assignFresh, setAssignFresh] = useState<Set<string>>(new Set());
  /** The student's assignments (every kind) for the Home card. */
  const [assignMine, setAssignMine] = useState<AssignItem[]>([]);
  // Course separation (owner 2026-12-05): Today's homework card (and its "Done (n)") lists only the active course's
  const assignHere = useMemo(() => assignsOfCourse(assignMine, courseOf(settings?.activeCourse).id), [assignMine, settings?.activeCourse]);
  /** Just back from a homework item: Home scrolls to the homework card and marks the next open one. */
  const afterAssign = useRef(false);
  const [nextMark, setNextMark] = useState(false);
  useEffect(() => {
    if (route !== 'home' || !afterAssign.current) return;
    afterAssign.current = false;
    setNextMark(true);
    const id = window.setTimeout(() => document.querySelector('[data-assigned-card]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400);
    return () => window.clearTimeout(id);
  }, [route]);
  // §4.9: the device's push subscription stored again for whoever is signed in (silent subscription death, shared devices)
  useEffect(() => {
    if (user && settings) void refreshPush(settings.uiLang, settings.reminderHour);
  }, [user?.id, !!settings]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!user || route !== 'home') return;
    void myAssignments()
      .then((as) => {
        const f = freshOf(as, loadSeen(user.id));
        setAssignFresh(new Set([...f.assigns, ...f.replies]));
        setAssignMine(as);
        // owner 2026-12-07: a teacher's score section practised since the last report goes back to the teacher (bars
        // at the target, the tempo the section holds); the list is read again when something was sent
        void reportTeacherPieces(as)
          .then((n) => (n ? myAssignments().then(setAssignMine) : undefined))
          .catch(() => {});
        // SPEC-REPERTOIRE-READING §2.10 (P7): the teacher's marks on my pieces (Confirm level, Mark learned, Set style)
        void syncRepMarks();
      })
      .catch(() => {});
  }, [user, route]);
  useEffect(() => {
    if (!user || route !== 'home') return;
    // §5.2: the teacher's options (channel, minutes a day, spread / all today) reach the student — read once the
    // migration is applied (ASSIGN_OPTS_SYNCED; until then assignOptsFor answers {} and the defaults stay)
    void myClasses()
      .then(async (c) => {
        const open = openAssignments(c);
        const opts = await assignOptsFor(open.map((a) => a.id)).catch(() => ({}));
        setAssigned(withAssignOpts(open, opts));
      })
      .catch(() => {});
  }, [user, route]);
  // W3: the player's inputs (taps, keys, MIDI) for the workout's active time.
  useEffect(() => installActivity(), []);
  // Report the overall rating (spec L.2) whenever it changes while signed in; silent if the server lacks it.
  const reported = useRef<string>('');
  useEffect(() => {
    if (!user) return;
    const o = overallRating(ratingsOf(progress));
    if (!o) return;
    const key = `${user.id}:${o.r}:${o.provisional}`;
    if (reported.current === key) return;
    reported.current = key;
    void reportRating(o.r, o.provisional).catch(() => {});
  }, [user, progress]);
  // Streak 2.0 & gems (spec N): derived from progress + the synced purchase list.
  const [streakOpen, setStreakOpen] = useState(false);
  // Practice log (SPEC-0.48 §P1): practice away from the app.
  const [logOpen, setLogOpen] = useState(false);
  // SPEC-DESIGN-PASS §6.2: the Practice page's Styles row opens the style card in a sheet
  const [stylesOpen, setStylesOpen] = useState(false);
  const saveLog = async (kind: LogKind, minutes: number, xpToday: number, note?: string, yesterday?: boolean) => {
    const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    // owner 2026-12-01: yesterday at most (noon local, so the day is unambiguous)
    const when = yesterday ? (() => { const d = new Date(); d.setDate(d.getDate() - 1); d.setHours(12, 0, 0, 0); return d; })() : new Date();
    setProgress(await store.recordCompletion({ ...makeLogResult(kind, minutes, xpToday, when, id), ...(note ? { note } : {}) }));
    setLogOpen(false);
  };
  // TV §4.2: the streak judged by the dated target and week start (with no log: the live target on Monday weeks, as before)
  const gems = useMemo(() => gemsOf(progress, settings?.purchases ?? [], new Date(), streakInputsOf(settings)), [progress, settings?.purchases, settings?.streakWeekly, settings?.streakWeeklyLog, settings?.weekStart, settings?.weekStartLog]);
  // AUDIT-5 #1: the practice clock (active, idle-trimmed time on practice screens), and #4: a day with 5 measured
  // minutes is a practice day even without a recorded take.
  useEffect(() => {
    // owner 2026-12-07: every session keeps a practice-activity record from its first take (storage/activity.ts)
    activityStore.live = true;
    return installPracticeClock();
  }, []);
  useEffect(() => onMeasuredDay(() => void store.markPracticeDay().then(setProgress)), []);
  const buyCosmetic = (item: string) => {
    const purchases = settings?.purchases ?? [];
    if (!canBuyCosmetic(item, gems.balance, purchases)) return;
    const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    updateSettings({ purchases: [...purchases, { id, kind: 'cosmetic', item, day: localDay(new Date()) }], avatarFrame: item.replace(/^frame-/, '') });
  };
  const pickCourse = (c: CourseId) => {
    setCourseSheet(false);
    if (!settings) return;
    // 0.61: technique follows the course's instrument (the registry row's stored instrument).
    updateSettings({ ...switchCourse(settings, c), ...instrumentPatch(settings, c) });
    // 0.64 (owner): stay where you are — the same screen of the other course (only a screen that belongs to one
    // exercise falls back to Today).
    if (!['home', 'arcade', 'skills', 'friends', 'me', 'insights'].includes(route)) go('home');
    // SPEC-COURSE-START: a course never started (and never played) opens with its own welcome card.
    if (c !== (settings.activeCourse ?? 'ear') && !settings.courseStart?.[c] && !courseHasProgress(c, courseFactsOf(settings, progress))) go('coursestart');
  };
  /** The drills instrument a course's technique follows (its registry row), as a settings patch. */
  const instrumentPatch = (st: Settings, c: CourseId): Partial<Settings> => {
    const inst = instrumentOfCourse(REAL_REGISTRY, c);
    return inst ? { drills: { ...drillSettingsOf(st), instrument: inst as ReturnType<typeof drillSettingsOf>['instrument'] } } : {};
  };
  /** SPEC-COURSE-ENTRY §2.1: a course not mine opens its entry (Tracks) as a pending entry; nothing else changes yet. */
  const addCourse = (c: CourseId) => {
    setCourseSheet(false);
    const e: CourseEntryPending = { kind: 'add', course: c, tracks: null, at: new Date().toISOString() };
    updateSettings({ courseEntry: e });
    go('coursestart');
  };
  /** E5: open a course's Course settings (`#/course/<id>/settings`; Back closes it). */
  const openCourseSettings = (c: CourseId) => {
    setCourseSheet(false);
    setCourseSettingsFor(c);
  };
  const closeCourseSettings = () => {
    setCourseSettingsFor(null);
    if (/^#\/?course\//.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  };
  useEffect(() => {
    const on = () => {
      const c = /^#\/?course\/(\w+)\/settings/.exec(location.hash)?.[1];
      if (c && (COURSE_IDS as readonly string[]).includes(c)) setCourseSettingsFor(c as CourseId);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  /** E5's values for a course: its record and its course-scope settings. */
  const courseSettingsValues = (c: CourseId) => {
    const st = settings ?? DEFAULT_SETTINGS;
    return { tracks: tracksOf(st, c), set: st.courseSet?.[c] ?? {}, examPrep: !!st.examPrep, self: st.channelSelf?.[c] ?? {} };
  };
  /** "Rebuild the next unit": the course's last unit is dropped and built again (the active course's path, or its stored one). */
  const rebuildNextUnit = (st: Settings, c: CourseId): Partial<Settings> => {
    const drop = (f: Settings['pathFacts']) => ({ ...(f ?? {}), units: (f?.units ?? []).slice(0, -1) });
    if (c === activeC) return { pathFacts: drop(st.pathFacts), pathKeep: [] };
    return { pathFactsBy: { ...(st.pathFactsBy ?? {}), [c]: drop(st.pathFactsBy?.[c]) }, pathKeepBy: { ...(st.pathKeepBy ?? {}), [c]: [] } };
  };
  /** "Where are you?" was answered before the tracks (D2, owner 2026-12-24): taken up as the course's report once it is committed. */
  const entryReport = useRef<{ course: CourseId; report: SelfReport } | null>(null);
  /** §2.1 commit (Continue on Tracks, or at once when the course has no Tracks step): the course joins, becomes active,
   *  gets its tracks and its start stamp, the drills instrument follows it; the pending entry is cleared. */
  const commitCourseEntry = (st: Settings): Partial<Settings> => {
    const e = st.courseEntry;
    if (!e?.course) return { courseEntry: null };
    const c = e.course;
    entryReport.current = e.report ? { course: c, report: e.report } : null;
    const done = commitEntry(st);
    const sw = e.kind === 'add' ? switchCourse(st, c) : {};
    return { ...sw, ...done, ...instrumentPatch(st, c) } as Partial<Settings>;
  };
  /** First-try results per skill (the answer ladder, 0.61): the last 60 rated items of each skill, oldest first. */
  const recentBySkill = (p: Progress): Partial<Record<string, boolean[]>> => {
    const out: Record<string, boolean[]> = {};
    for (const e of p.ratingEvents ?? []) {
      if (e.set !== undefined) continue;
      (out[e.skill] ??= []).push(e.score !== undefined ? e.score >= 0.5 : e.correct);
    }
    for (const k of Object.keys(out)) out[k] = out[k].slice(-60);
    return out;
  };
  const buy = (kind: 'freeze' | 'repair') => {
    const purchases = settings?.purchases ?? [];
    if (!canBuy(kind, gems.balance, gems.streak)) return;
    const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    updateSettings({ purchases: [...purchases, { id, kind, day: localDay(new Date()) }] });
  };
  const lastFreeze = gems.streak.freezeDays.at(-1) ?? null;
  const reportedDays = useRef('');
  useEffect(() => {
    if (!user) return;
    const days = [...gems.streak.freezeDays.map((day) => ({ day, kind: 'freeze' as const })), ...gems.streak.repairedDays.map((day) => ({ day, kind: 'repair' as const }))];
    const key = `${user.id}:${days.map((d) => d.day).join(',')}`;
    if (!days.length || reportedDays.current === key) return;
    reportedDays.current = key;
    void reportStreakDays(days).catch(() => {});
  }, [user, gems.streak.freezeDays, gems.streak.repairedDays]);
  // SPEC-SOCIAL §2.5: rest days of met weeks keep a partner's duet day alive (retried until acknowledged)
  useEffect(() => {
    if (!user) return;
    const rest = metRestDays(streakDays(progress), settings?.purchases ?? [], localDay(new Date()), streakInputsOf(settings));
    void reportStreakCover(user.id, rest).catch(() => {});
  }, [user, gems.streak.restDays?.join(','), gems.streak.count]); // eslint-disable-line react-hooks/exhaustive-deps
  // Testing round (owner 2026-11-19): after a fresh start, say so once, so it never looks like a bug.
  const [freshNotice, setFreshNotice] = useState(false);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  /** The route state as rendered (onHashRoute's fallback before the run rule has seen a route). */
  const routeNow = useRef(route);
  routeNow.current = route;

  useEffect(() => {
    // Once per epoch every device starts over (storage/freshStart.ts), before anything reads settings or progress.
    void freshStartIfNeeded(store)
      .catch(() => false)
      .then((wiped) => {
        if (wiped) setFreshNotice(true);
        // TV §4.2.2 (M2): the retired Perform tab's local events go once (a no-op write when none are left)
        void Promise.all([store.loadSettings().catch(() => DEFAULT_SETTINGS), store.updateProgress(retirePerformEvents).catch(() => null)]).then(async ([st, p]) => {
          // what the first render of an instrument course reads is built first, in slices (bootWarm.ts): never one long task
          if (p) registerFromProgress(p);
          registerProgressStores({ ...trackStores(st), tunes: st.tunes ?? null });
          await runBoot(bootSteps(st, p?.drillItems ?? {}, drillStartOf(p, st)));
          // read again: a sync may have written meanwhile
          setSettings(await store.loadSettings().catch(() => st));
          if (!p) return;
          setProgress(await store.loadProgress().catch(() => p));
          setProgressReady(true);
        });
      });
    // Back from Google sign-in that started on the online screen.
    try {
      const pending = sessionStorage.getItem(PENDING_ONLINE_KEY);
      if (pending) {
        sessionStorage.removeItem(PENDING_ONLINE_KEY);
        setOnlineCode(pending === '-' ? '' : pending);
        location.hash = pending === '-' ? '/online' : `/online/${pending}`;
        setRoute('online');
      }
    } catch {
      /* storage unavailable */
    }
    const onHash = () => {
      if (routeFromHash() === 'online') setOnlineCode(onlineCodeFromHash());
    };
    window.addEventListener('hashchange', onHash);
    // A lesson sits on its own history entry (#/play), so the back button or a swipe back returns home inside the
    // app instead of leaving it (playtesting, 0.35.2); Find my level keeps its place and offers to continue.
    const onHashRoute = () => {
      // TV §4.2.1: the run rule runs here, never inside a state updater (#/play keeps the play screen it is on)
      const r = routeRef.current ?? routeNow.current;
      const next: Route = location.hash.replace(/^#\/?/, '') === PLAY_HASH ? (r === 'lesson' || r === 'game' || r === 'duelplay' ? r : 'home') : routeFromHash();
      onRouteRef.current(next);
      setRoute(next);
    };
    window.addEventListener('hashchange', onHashRoute);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('hashchange', onHashRoute);
    };
  }, []);

  // ---- cloud: optional sign-in + sync (never blocks local play) ----
  const runSync = useCallback(async () => {
    if (!cloudConfigured || SIMULATED) return;
    setSync('syncing');
    try {
      const u = await currentUser().catch(() => null);
      const local = await store.loadProgress();
      // TV §4.2: the locked merge — a result recorded while the sync was in flight survives
      noteBadgeMerge();
      setProgress(await store.mergeSynced(await syncProgress(local, u?.id ?? null)));
      // SPEC-CLIMB-SYNC §3: the drill items (tempi, stages, history) across devices
      const d = u ? await drillSyncNow(u.id, setProgress) : null;
      // SPEC-BADGES §2.3: the badge facts pull (merged by key rule), then the reconcile; the next evaluation is 'sync'
      if (u) {
        noteBadgeMerge();
        const f = await syncBadgeFacts(u.id, (srv) => store.mergePulledFacts(srv)).catch(() => null);
        if (f) setProgress(f);
      }
      setSync(d && !d.ok ? 'error' : 'synced');
    } catch (e) {
      console.warn('[toneturn] sync failed', e);
      setSync('error');
    }
  }, []);

  useEffect(() => {
    if (!cloudConfigured || SIMULATED) return;
    // new results are tagged with the account signed in now (resultsDirty.ts): they upload only to that account
    const set = (u: CloudUser | null) => {
      setResultAccount(u?.id ?? null);
      setUser(u);
      installFactsSender(u?.id ?? null);
      // SPEC-BADGES §2.3: signed out, nothing queued for the last account is ever sent under another
      if (!u) clearFactsQueue();
    };
    void currentUser().then(set);
    return onAuthChange(set);
  }, []);

  // Report a problem (closed beta): how to read MIDI and sound for the technical details; queued reports go out when
  // the device is back online or the player signs in.
  useEffect(() => {
    setReportProbe(() => ({ midi: midi.enabled ? midi.devices.length > 0 : null, audio: piano.audioState() }));
    setEvidenceAudio(() => piano.audioState());
    onVoiceFault((m) => reportError(new Error(m)));
    setEvidenceSource(() => collectEvidence());
    // the silent hand-load log reads the learner's own bests (storage/handLoadLog.ts)
    setHandLoadLearner(() => ({ items: progressRef.current.drillItems ?? {}, readLevel: (inst) => readingTierOf(courseOfInstrument(inst), progressRef.current.drillItems) }));
    installBugReportFlush((cb) => onAuthChange((u) => u && cb()));
  }, []);

  // SPEC-CLIMB-SYNC §3.2: drill items — a sync (pull, merge, push) 15 s after the last change and when the page hides;
  // when it comes back after 5 minutes away too. A sync never blocks play; a failed push stays dirty for the next one.
  useEffect(() => {
    const uid = user?.id;
    if (!uid || !cloudConfigured || SIMULATED) return;
    let t: number | null = null;
    let hiddenAt = 0;
    let busy = false;
    let again = false;
    // merges reach the screen through onMerged (inside the store's turn); a sync asked for while one runs runs once more
    const sync = () => {
      if (busy) {
        again = true;
        return;
      }
      busy = true;
      void drillSyncNow(uid, setProgress)
        .catch(() => {})
        .finally(() => {
          busy = false;
          if (again) {
            again = false;
            sync();
          }
        });
    };
    const off = onDrillDirty(() => {
      if (t !== null) window.clearTimeout(t);
      t = window.setTimeout(() => ((t = null), sync()), 15_000);
    });
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        if (t !== null) window.clearTimeout(t);
        t = null;
        sync();
      } else if (hiddenAt && Date.now() - hiddenAt > 5 * 60_000) {
        hiddenAt = 0;
        sync();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      off();
      document.removeEventListener('visibilitychange', onVis);
      if (t !== null) window.clearTimeout(t);
    };
  }, [user?.id]);
  // Results upload soon after each finished session (5 s after the last save) and when the page hides, not only at the
  // next app start: upload only (no download, no rebuild), so it never races a local write. A failed upload leaves the
  // results on this device (pendingUploads sends them next time); the full two-way sync still runs at sign-in.
  useEffect(() => {
    const uid = user?.id;
    if (!uid || !cloudConfigured || SIMULATED) return;
    let t: number | null = null;
    let busy = false;
    let again = false;
    const upload = () => {
      if (busy) {
        again = true;
        return;
      }
      busy = true;
      void store
        .loadProgress()
        .then(async (p) => uploadResults(p, uid, undefined, undefined, (ok, refused) => void store.noteSettled(ok, refused), await store.refusedIds()))
        .then(() => setSync('synced'))
        .catch((e) => {
          console.warn('[toneturn] result upload failed', e);
          setSync('error');
        })
        .finally(() => {
          busy = false;
          if (again) {
            again = false;
            upload();
          }
        });
    };
    const off = onResultSaved(() => {
      if (t !== null) window.clearTimeout(t);
      t = window.setTimeout(() => ((t = null), upload()), 5_000);
    });
    const onVis = () => {
      if (document.visibilityState !== 'hidden') return;
      if (t !== null) window.clearTimeout(t);
      t = null;
      upload();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      off();
      document.removeEventListener('visibilitychange', onVis);
      if (t !== null) window.clearTimeout(t);
    };
  }, [user?.id]);
  // Owner 2026-12-07 ("practised on the computer, the phone's Progress showed nothing of today"): the practice-activity
  // records go up a few seconds after each take and when the page hides; coming back to the app (and opening Progress)
  // pulls the other devices' records, then the rows and the drill items — no time-away gate (a short throttle only).
  const actSync = useRef<ReturnType<typeof installActivitySync> | null>(null);
  const lastPullSync = useRef(0);
  useEffect(() => {
    const uid = user?.id;
    if (!uid || !cloudConfigured || SIMULATED) return;
    const a = installActivitySync(uid, {
      onPulled: (_n, why) => {
        if (why === 'start' || Date.now() - lastPullSync.current < 15_000) return;
        lastPullSync.current = Date.now();
        void runSync();
      },
    });
    actSync.current = a;
    // the piece coach's plan, flow, days and sessions too (the phone shows the piece, its streak, the open session)
    const ps = installPieceSync(uid);
    return () => {
      a.stop();
      ps.stop();
      actSync.current = null;
    };
  }, [user?.id, runSync]);
  // Owner 2026-12-18: Hanon left the piece library for Drills — a stored Hanon piece (kept, hidden) credits its takes to
  // its Drills steps, on start and whenever the piece sync brings a copy in (storage/hanonMove.ts; a merge, so idempotent)
  useEffect(() => {
    let alive = true;
    const run = () =>
      void import('../storage/hanonMove')
        .then(async (m) => {
          const changed = await m.creditRetiredHanon(store, await retiredPieceRows());
          if (!changed.length) return;
          markDrillDirty(changed);
          if (alive) setProgress(await store.loadProgress());
        })
        .catch(() => undefined);
    run();
    const off = onPiecesSaved(run);
    return () => {
      alive = false;
      off();
    };
  }, []);
  useEffect(() => {
    if (route === 'skills' || route === 'diary') void actSync.current?.pullNow('foreground');
  }, [route]);
  // Calibration accounts send the take traces kept on this device that the server doesn't have yet (owner 2026-11-27)
  useEffect(() => {
    resetCalibUpload();
    if (!user) return;
    // the take traces and the per-take detail queue (cloud/calibUpload.ts): now, when the connection comes back, when
    // the page is hidden or shown, and every few minutes while rows wait (failed rounds retry with back-off)
    return installTakeUpload();
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // The cloud copy is merged only once this device's own settings have loaded (else the local load replaced the merge,
  // or the merge landed on the defaults), and it never brings device keys (calibration, MIDI sound…: deviceProfiles).
  const localSettingsLoaded = !!settings;
  useEffect(() => {
    if (!user || !localSettingsLoaded) return;
    void (async () => {
      const raw = await pullSettings(user.id).catch(() => null);
      // A cloud copy from before the fresh start brings back only the person's settings.
      const stale = Boolean(raw) && raw!.progressEpoch !== PROGRESS_EPOCH;
      const remote = raw ? remoteSettingsForEpoch(raw) : null;
      if (remote)
        setSettings((prev) => {
          if (!prev) return prev;
          // Gem purchases are append-only: keep the union of both devices (by id).
          const all = [...(prev.purchases ?? []), ...((remote as Partial<Settings>).purchases ?? [])];
          const purchases = all.filter((x, i) => all.findIndex((y) => y.id === x.id) === i);
          // TV §4.2: the dated logs are unioned too (by from, minutes by from + course; the later at wins, the remote
          // entry on a tie); a union that added local entries pushes the merged object again
          const u = unionSettingsLogs(prev, remote as Partial<Settings>);
          const next = { ...mergeCloudSettings(prev, remote, purchases, PROGRESS_EPOCH), ...u.logs };
          noteBadgeMerge();
          // stored too, so the next start (even offline) begins from the merged copy
          void store.patchSettings(settingsDiff(prev, next));
          // the learning-rate book joined this device's events the cloud copy lacked: send the joined book back
          const ratesBack = JSON.stringify(next.learnerRates ?? null) !== JSON.stringify((remote as Partial<Settings>).learnerRates ?? null);
          if (stale || u.pushBack || ratesBack) void pushSettings(user.id, next).catch(() => {});
          return next;
        });
      await runSync();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, runSync, localSettingsLoaded]);

  // ?lang=he|en|es|… forces the interface language (shared links, tests); a translated locale runs on English.
  const qLang = params.get('lang');
  const forced = LOCALES.find((l) => l.code === qLang)?.code ?? null;
  const s00 = settings ?? DEFAULT_SETTINGS;
  // SPEC-INPUT-SOURCE: the device preference (auto / MIDI only / mic only) and the keyboards this device expects feed the
  // one input decision (speech/inputSource.ts); every screen's `midiInput` is the LIVE answer (a keyboard in use now),
  // never the old stored on/off label.
  const midiPref = midiPrefOf(s00);
  setInputPrefs({ pref: midiPref, expected: midiExpectedOf(s00), chosen: s00.midiDevice ?? null });
  // ZOOMOUT-B: the timing calibration per device route (latencyGate.ts) reads this device's settings; saves are patches.
  if (settings)
    setLatencyEnv({
      routes: s00.latencyRoutes,
      flat: { tap: s00.tapLatencyMs, midi: s00.midiLatencyMs, mic: s00.micLatencyMs },
      micId: s00.micDeviceId || 'default',
      outId: s00.audioOutput || 'default',
      perDevice: s00.perDevice,
      patch: (p) => updateSettings(p),
    });
  // the device behind the "default" output names the timing route (a new speaker / headphones: calibrate once)
  useEffect(() => {
    const off = onDefaultOutput(keepAdoptedRoutes);
    watchDefaultOutput();
    keepAdoptedRoutes();
    return off;
  }, [!settings]); // eslint-disable-line react-hooks/exhaustive-deps
  const midiLive = useMidiDevices(midiPref !== 'mic');
  const midiInUse = midiPref !== 'mic' && (midiLive.length > 0 || !!s00.computerKeys);
  const s0 = s00.midiInput === midiInUse ? s00 : { ...s00, midiInput: midiInUse };
  const s = forced ? { ...s0, uiLang: baseOf(forced), outputLang: baseOf(forced), locale: forced } : s0;
  // SPEC-LEVEL-TEST §5.2: every start read goes through drillStartOf (the starts rows' fold)
  const startsNow = (p: Progress = progress) => drillStartOf(p, s);
  // SPEC-LEVEL-TEST-ADAPTIVE §6.6: the steps the level test played clean (its `placedlv` days), for "Not yet checked"
  const testCleanNow = useMemo(() => Object.keys(daysOf(progress.axisRows, 'placedlv')), [progress.axisRows]);
  const t = STRINGS[s.uiLang];
  const loc = localeInfo(s.locale ?? s.uiLang);
  // Report a problem: where the player is goes with a report
  useEffect(() => {
    setReportContext({ route, course: courseOf(s.activeCourse).id, lang: s.uiLang });
  }, [route, s.activeCourse, s.uiLang]);
  // the class bell (SPEC-CLASS-NOTIFICATIONS §4.5): read again on the home screen and after the class page
  const [bellOpen, setBellOpen] = useState(false);
  const inbox = useClassInbox(user, s.uiLang, t, route === 'home' || route === 'classes' ? route : 'other');
  const bellBtn = <BellButton inbox={inbox} lang={s.uiLang} onOpen={() => setBellOpen(true)} />;
  /** SPEC-PRACTICE-SESSION §11.4: this week's Momentum, last week's score (the stretch boost) and the weeks behind. */
  const momentumNow = useMemo(() => {
    const goals = { daysGoal: practiceDaysOf(s), minutesGoal: weeklyGoalMin(s) };
    try {
      return { ...momentumOf(progress, loadLedger(), goals, localDay(new Date())), goals };
    } catch {
      return { now: null, last: 0, weeks: [], goals };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, s.dailyMinutes, s.practiceDays]);
  useLocale(loc.code, !forced);

  useEffect(() => {
    // 'he' / 'en' as before (screens read it), the full tag for a translated locale
    document.documentElement.lang = isTranslated(loc.code) ? loc.tag : loc.code;
    document.documentElement.dir = loc.dir;
    const osReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.dataset.motion = (s.reducedMotion ?? osReduce) ? 'reduced' : 'full';
  }, [loc.tag, loc.dir, s.reducedMotion]);
  // The opening animation shows before settings load: it reads the last language and motion setting from here.
  useEffect(() => {
    if (settings) rememberSplashPrefs({ lang: s.uiLang, reduced: s.reducedMotion ?? undefined });
  }, [settings, s.uiLang, s.reducedMotion]);
  // AUDIT-5 #1: the clock runs on practice screens only, and books time to the active course.
  // TV §4.2 step 6: every level-test screen (the instrument test, Find my level, the voice test) sets the clock kind `test`.
  const [testScreen, setTestScreen] = useState(false);
  const testClock = testScreen || (route === 'lesson' && lessonId === 'placement');
  useEffect(() => setPracticeContext(route, settings?.activeCourse, testClock ? 'test' : null), [route, settings?.activeCourse, testClock]);
  // Course separation (owner 2026-12-05): every saved session and screen is stamped with the course it was used in.
  useEffect(() => setResumeCourse(settings ? courseOf(settings.activeCourse).id : null), [settings?.activeCourse, !!settings]); // eslint-disable-line react-hooks/exhaustive-deps
  // My recordings (SPEC-PHRASE-STUDIO §6): takes know their screen, course and session; the settings' two switches; the
  // old vocal takes are copied in on first use; the retention policy runs once a little after start.
  const recFrom = useRef<Route>('home');
  const lastRoute = useRef<Route>(route);
  const recCourse = useRef<CourseId | null>(null);
  useEffect(() => {
    recCourse.current = (settings?.activeCourse ?? null) as CourseId | null;
    if (route === 'recordings' && lastRoute.current !== 'recordings') recFrom.current = lastRoute.current;
    lastRoute.current = route;
    setRecRoute(route, recCourse.current);
    setRecKindHint(route === 'drills' && drillFrom.current === 'test' ? 'level-test' : null);
  }, [route, settings?.activeCourse]); // eslint-disable-line react-hooks/exhaustive-deps
  // My recordings: a game that takes MIDI or microphone input keeps each run's notes (and audio) as a take; quiz games
  // (the rush family) and games that open no input keep nothing.
  // Session history names a game session by its game (storage/sessionSubjects.ts)
  useEffect(() => {
    const g = GAMES2.find((x) => x.id === route && x.id !== 'drills');
    setClockSubject(g ? { en: g.en[0], he: g.he[0] } : null);
  }, [route]);
  useEffect(() => {
    const g = GAMES2.find((x) => x.id === route);
    if (!g || g.id === 'drills' || route.startsWith('rush-')) return;
    return armGameTap(route, { en: g.en[0], he: g.he[0] });
  }, [route]);
  useEffect(() => setRecordingPrefs({ keepNotes: settings?.keepTakeNotes !== false, keepAudio: settings?.keepTakes !== false }), [settings?.keepTakeNotes, settings?.keepTakes]);
  useEffect(() => {
    setRecordingContext(() => ({ route: lastRoute.current, course: recCourse.current, measuredMs: measuredMsOn(loadLedger(), localDay(new Date())) }));
    setVocalMigrationSource(listOldVocalTakes);
    const id = window.setTimeout(() => void runCleanup(), 15_000);
    return () => window.clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Appearance (0.61): light / dark / high contrast, or automatic by the device. Old theme choices map to a mode.
  const appearance = appearanceOf(s.theme);
  const [prefersDark, setPrefersDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const on = () => setPrefersDark(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const themeId = resolvedTheme(appearance, prefersDark);
  // Courses (0.61, SPEC-COURSES): one active course; the chrome reads it from CourseContext.
  const [courseSheet, setCourseSheet] = useState<false | 'mine' | 'add'>(false);
  /** SPEC-COURSE-ENTRY E5: the course whose Course settings sheet is open (`#/course/<id>/settings`). */
  const [courseSettingsFor, setCourseSettingsFor] = useState<CourseId | null>(() => (/^#\/?course\/(\w+)\/settings/.exec(typeof location !== 'undefined' ? location.hash : '')?.[1] as CourseId) ?? null);
  const courseCtx = useMemo(
    () => {
      const active = courseAllowed(s.activeCourse ?? 'ear') ? s.activeCourse ?? 'ear' : defaultCourse();
      return {
        active,
        mine: allowedCourses(s.courses?.length ? s.courses : ['ear' as CourseId]),
        open: () => setCourseSheet('mine'),
        examPrep: !!s.examPrep,
        setExamPrep: (on: boolean) => updateSettings({ examPrep: on }),
        // SPEC-JAZZ-FOLD: the jazz pack and the jazz-focus switch of the active course.
        jazzOn: jazzOpenIn(s, active),
        jazzFocus: jazzFocusOn(s, active),
        // owner 2026-12-19: the learner's own tracks on the active course (tracks.ts): the one input of every track list
        tracks: hasTracks(active) ? tracksOf(s, active).tracks : undefined,
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.activeCourse, s.courses, s.examPrep, s.courseTracks, s.styleFocus, s.jazzOpen, s.track, s.courseSet, s.drills],
  );
  // A partner build offers only its courses (src/partner): a stored course outside them moves to the build's first.
  useEffect(() => {
    if (!ACTIVE_PARTNER || !settings) return;
    const mine = settings.courses?.length ? settings.courses : ['ear' as CourseId];
    const active = settings.activeCourse ?? 'ear';
    if (courseAllowed(active) && mine.every((c) => courseAllowed(c))) return;
    updateSettings({ courses: allowedCourses(mine), activeCourse: courseAllowed(active) ? active : allowedCourses(mine)[0] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!settings, settings?.activeCourse, settings?.courses]);

  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
    // The browser / phone status-bar colour follows the theme.
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#FBF7FF');
  }, [themeId]);

  // Sound, vibration, microphone and MIDI preferences (Settings audit, 0.41) apply to the shared services.
  useEffect(() => {
    piano.setVolume(s.volume ?? 0.9);
    piano.setMixer(s.mixer);
    piano.cuesOn = s.cues ?? true;
    tts.rate = s.ttsRate ?? 1;
    document.documentElement.dataset.haptics = s.haptics === false ? 'off' : 'on';
    setPreferredMic(s.micDeviceId);
    // 0.65: the drums course reads the e-kit in drum mode (raw notes, CC4 hi-hat, the learned kit map).
    midi.setOptions({ only: s.midiDevice ?? null, octave: s.midiOctave ?? 0, pedalInvert: !!s.midiPedalInvert, guitarChannels: s.midiGuitarChannels ?? 'auto', bendRange: s.midiBendRange ?? 2, drums: s.activeCourse === 'drums', ...(s.drumKit ? { kit: s.drumKit } : {}) });
    document.documentElement.style.fontSize = s.textScale && s.textScale !== 1 ? `${Math.round(s.textScale * 100)}%` : '';
  }, [s.mixer, s.textScale, s.volume, s.cues, s.ttsRate, s.haptics, s.micDeviceId, s.midiDevice, s.midiOctave, s.midiPedalInvert, s.midiGuitarChannels, s.midiBendRange, s.activeCourse, s.drumKit]);
  // Toni's phrases (small recordings) are ready before the first practice screen opens, a moment after the app's own start
  useEffect(() => {
    tts.warm(s.outputLang);
    const id = window.setTimeout(() => void tts.readyTake(takeVocabulary(), s.outputLang).catch(() => {}), 3000);
    return () => window.clearTimeout(id);
  }, [s.outputLang, s.ttsRate]);
  // Owner 2026-12-14: the count-in setting, applied to the one time engine (timeline.ts countInBarsFor reads it)
  useEffect(() => setCountInPref(s.countInBars ?? 'auto'), [s.countInBars]);
  // L-092 / S-072–S-078: the notation engine's cursor on/off and bar-highlight opacity, once on the document root (every
  // notation view reads them from there — notationPrefs.ts)
  useEffect(() => applyNotationPrefs(notationPrefsOf(s)), [s.notationCursor, s.notationBarAlpha]);
  // SPEC-PRACTICE-CAPTURE: the microphone beside MIDI takes — off by default; off = no microphone, no listener at all.
  const capDev = useRef({ headphones: false, audioOutput: null as string | null, midiSound: true });
  capDev.current = { headphones: !!s.headphones, audioOutput: s.audioOutput ?? null, midiSound: s.midiSound !== false };
  useEffect(() => {
    setCaptureEnv({
      outputLog: (fn) => piano.setOutputLog(fn),
      speechLog: setSpeechLog,
      outAnalyser: () => piano.outputAnalyser(),
      device: () => capDev.current,
      priorMs: () => {
        const mic = liveRouteMs('mic');
        const mid = liveRouteMs('midi', midi.opts.only ?? midi.devices[0] ?? null);
        return mic !== null && mid !== null ? mic - mid : null;
      },
    });
  }, []);
  useEffect(() => setPracticeCaptureOn(!!s.practiceCapture), [s.practiceCapture]);
  // MIDI keys sounded through the app (0.50), everywhere — on by default (most MIDI keyboards have no speakers).
  useEffect(() => {
    piano.setLiveOptions({ volume: s.midiVolume ?? 1, curve: s.midiCurve ?? 'normal' });
  }, [s.midiVolume, s.midiCurve]);
  // The chosen sound output (Settings → MIDI / Sound), applied now and whenever audio starts.
  useEffect(() => {
    void piano.setOutputDevice(s.audioOutput ?? null);
  }, [s.audioOutput]);
  useEffect(() => {
    // An e-kit's module plays its own drums: no piano notes for kit hits in the drums course.
    if ((!s.midiInput && !s.computerKeys) || s.midiSound === false || s.activeCourse === 'drums') return;
    // 0.69: the sound is the first listener (before any screen reacts), started from the key's own MIDI timestamp.
    const offN = midi.onNote((m, on, at, vel) => (piano.context ? piano.liveNote(m, on, vel, at) : void piano.unlock().then(() => piano.liveNote(m, on, vel), () => {})), { first: true, tag: 'live-sound' });
    const offC = midi.onCC((cc, v) => piano.liveControl(cc, v), { first: true });
    // A keyboard unplugged mid-note, or the app sent to the background: no note may keep sounding.
    const offS = midi.onState(() => piano.liveAllOff());
    const onVis = () => document.hidden && piano.liveAllOff();
    document.addEventListener('visibilitychange', onVis);
    // Browsers start sound only after a tap: the first tap or key anywhere opens it, so the first MIDI key already sounds
    // (and again after the phone suspended it), so every tap or key re-opens it while it is not running.
    const wake = () => {
      if (!piano.audioRunning) void piano.unlock().catch(() => {});
    };
    addEventListener('pointerdown', wake, true);
    addEventListener('keydown', wake, true); // typing-ok: not a shortcut (activity / wake)
    document.addEventListener('visibilitychange', wake);
    return () => {
      offN();
      offC();
      offS();
      document.removeEventListener('visibilitychange', onVis);
      removeEventListener('pointerdown', wake, true);
      removeEventListener('keydown', wake, true);
      document.removeEventListener('visibilitychange', wake);
      piano.liveAllOff();
    };
  }, [s.midiInput, s.midiSound, s.computerKeys, s.activeCourse]);
  // Owner 2026-11-20: the app's sound for MIDI keys, one tap away in the top bar while a keyboard is connected, and one
  // question when a keyboard first connects (a digital piano has its own speakers; the app's echo arrives late).
  const keysSound: KeysSoundProp | undefined = s.midiInput && s.activeCourse !== 'drums' ? { on: s.midiSound !== false, toggle: () => updateSettings((cur) => ({ midiSound: cur.midiSound === false, midiSoundAsked: true })), lang: s.uiLang } : undefined;
  const midiNames = useMidiDevices(!!s.midiInput && s.activeCourse !== 'drums');
  // Owner 2026-11-24: each MIDI keyboard keeps its own sound choice, latency and touch (storage/deviceProfiles.ts).
  const activeMidi = activeMidiDevice(s.midiDevice, midiNames);
  const activeMidiRef = useRef<string | null>(activeMidi);
  activeMidiRef.current = activeMidi;
  // Automated runs (e2e, stub keyboards) are asked only with ?keysask in the address — the sheet would cover every MIDI test.
  const askKeysSound = !!s.midiInput && s.activeCourse !== 'drums' && !s.midiSoundAsked && midiNames.length > 0 && !(typeof navigator !== 'undefined' && navigator.webdriver && !params.has('keysask')) ? midiNames[0] : null;
  // Drums: pad controllers without a sound module — the app plays the kit's sound on each hit (kit card, default off).
  const drumSounds = s.activeCourse === 'drums' && !!s.drumKit?.sounds && !s.drumKit?.mic;
  useEffect(() => {
    if (!drumSounds) return;
    piano.preloadKit();
    const off = midi.onHit(
      (h) => {
        if (!h.voice) return;
        const kind = VOICE_PERC[h.voice];
        if (piano.context) piano.liveDrum(kind, h.vel, h.at);
        else void piano.unlock().then(() => piano.liveDrum(kind, h.vel), () => {});
      },
      { first: true },
    );
    const wake = () => {
      if (!piano.audioRunning) void piano.unlock().catch(() => {});
    };
    addEventListener('pointerdown', wake, true);
    return () => {
      off();
      removeEventListener('pointerdown', wake, true);
      piano.setScene({ drumsLive: false });
    };
  }, [drumSounds]);
  // The computer keyboard as a piano (opt-in, Settings → MIDI).
  useEffect(() => (s.computerKeys ? startComputerKeys(midi) : undefined), [s.computerKeys]);

  /**
   * One change to the settings, applied to the LATEST state (a patch or a function of the current settings). Only the
   * keys that changed are written onto the stored copy (store.patchSettings), so a stale or still-loading copy on the
   * screen never writes old values back; the connected devices' own copies follow (deviceProfiles.ts).
   */
  const updateSettings = useCallback(
    (patch: Partial<Settings> | ((cur: Settings) => Partial<Settings>)) => {
      setSettings((prev) => {
        const base = prev ?? DEFAULT_SETTINGS;
        const p0 = typeof patch === 'function' ? patch(base) : patch;
        // SPEC-INPUT-SOURCE: `midiInput` on the screens is the live state, never a choice — the choice is `midiPref`
        const { midiInput: _live, ...p } = p0;
        // before the stored settings load, keep this change only (the load brings it back with everything else)
        const next = prev ? reconcileDevices({ ...base, ...p }, activeMidiRef.current) : { ...base, ...p };
        const diff = prev ? settingsDiff(prev, next) : p;
        if (!Object.keys(diff).length) return prev;
        void store.patchSettings(diff);
        // device-only changes (calibration, MIDI sound…) never go to the cloud
        if (user && Object.keys(withoutDeviceSettings(diff)).length) void pushSettings(user.id, next).catch(() => {});
        return next;
      });
    },
    [user],
  );
  // owner 2026-12-14: the take's count-in toggle writes the same device setting as Settings → Sound
  useEffect(() => bindCountInWriter((countInBars) => updateSettings({ countInBars })), [updateSettings]);
  // 2026-12-08 (never-lose-progress): the learner-rate records moved from this device's storage into the synced
  // settings — the old device records join the book once, then the device store goes.
  useEffect(() => {
    if (!settings) return;
    const dev = deviceRates();
    if (!dev) return;
    updateSettings((cur) => ({ learnerRates: migrateDeviceRates(cur.learnerRates, dev) ?? cur.learnerRates }));
    clearDeviceRates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!settings]);
  // SPEC-PRACTICE-LOOP P3 (§3.6.4 β, §3.6.7 the episode log): the challenge memory lives in the synced learner-rate book.
  // A book that arrives (this device's load, another device's copy) joins the running memory; every change of the memory
  // (an episode closed, a gap moved) is written back into the book (mastery/chalBook.ts: two copies join safely).
  useEffect(() => {
    if (!settings) return;
    const run: ChalStored = { beta: chalMem.beta, gap: chalMem.gap, log: chalMem.log, ...(chalMem.own.length ? { own: chalMem.own } : {}) };
    const joined = mergeChalStored(chalOfBook(settings.learnerRates), run);
    if (joined && JSON.stringify(joined) !== JSON.stringify(run)) chalMemSet({ ...joined, rev: chalMem.rev });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings?.learnerRates]);
  useEffect(() => {
    // (after the engine call that moved it: an engine step may run inside a render)
    let queued = false;
    const write = () => {
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        updateSettings((cur) => ({ learnerRates: bookWithChal(cur.learnerRates, { beta: chalMem.beta, gap: chalMem.gap, log: chalMem.log, own: chalMem.own }) }));
      });
    };
    chalMemListeners.add(write);
    return () => void chalMemListeners.delete(write);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Another keyboard plugged in (or the chosen one): its own values come back, a new one starts from the values in use.
  useEffect(() => {
    if (settings) updateSettings({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMidi, !!settings]);
  useWakeLock(s.keepAwake !== false);
  // SPEC-INPUT-SOURCE §3.1: the old MIDI on/off and the global "a keyboard was seen" flag move into this device's
  // settings once (the preference; the keyboards expected, by name).
  useEffect(() => {
    if (!settings) return;
    let seen = false;
    try {
      seen = localStorage.getItem('tt.midiSeen') === '1';
    } catch {
      /* storage off */
    }
    const m = migrateMidiExpectation(settings, seen);
    if (m) updateSettings(m);
    try {
      localStorage.removeItem('tt.midiSeen');
    } catch {
      /* storage off */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!settings]);
  // SPEC-STYLE-FOCUS §2 (owner 2026-11-22): nothing opens by climbing any more — jazz is open in every course from day
  // one. §6: the old settings (jazz focus, the old piano style, guitar add-ons, bass track) become the style focus once;
  // they stay read-only for one version.
  useEffect(() => {
    if (!settings) return;
    const m = migrateStyleFocus(settings, settings.courses?.length ? settings.courses : ['ear']);
    // SPEC-MULTI-TRACK §4.2: the course record is written once from the focus mapping (Settings.courseTracks, read by the
    // picker), so it stops depending on the style focus; never Settings.track (the intake path)
    const ct = migrateCourseTracks({ ...settings, ...(m ? { styleFocus: m } : {}) }, settings.courses ?? []);
    if (m || ct) updateSettings({ ...(m ? { styleFocus: m } : {}), ...(ct ? { courseTracks: ct } : {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!settings, settings?.courses?.join(',')]);
  // SPEC-STYLE-FOCUS §3: a teacher's focus suggestion among the student's assignments (signed in, on Home).
  const [focusSuggest, setFocusSuggest] = useState<ReturnType<typeof focusSuggestions>[number] | null>(null);
  useEffect(() => {
    if (!user || route !== 'home') return;
    void myAssignments()
      .then((xs) => setFocusSuggest(focusSuggestions(xs).find((x) => !(settings?.styleSuggestSeen ?? []).includes(x.id)) ?? null))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, route]);
  /** §9.4: minutes in a style (improvisation, repertoire, tastes) for the 6-month look and the >20 % trigger. */
  const noteStyleMinutes = (style: StyleId, minutes: number, w: 'improv' | 'rep' | 'taste' = 'improv') => {
    if (!settings || minutes <= 0) return;
    updateSettings({ styleMinutes: logStyleMinutes(settings.styleMinutes, { d: localDay(new Date()), c: (settings.activeCourse ?? 'ear') as CourseId, s: style, m: minutes, w }) });
  };
  /** The workout's improvisation share: today's style for the band (SPEC-STYLE-FOCUS §4). */
  const improvStyleNext = useRef<StyleId | null>(null);
  /** The improvisation screen was opened by the style taster (its time counts as a taste, not as improvisation). */
  const tasteBand = useRef(false);
  // Owner 2026-11-19: no notices while the app is in development (no real users yet) — jazz opens quietly.
  useEffect(() => {
    // The globe switches the whole app: screens, spoken answers and the voice that answers (owner feedback 2026-11-18).
    registerLangSetter((to) => {
      const lang = baseOf(to);
      updateSettings({ uiLang: lang, locale: to, inputLang: to, outputLang: lang });
    });
    return () => registerLangSetter(null);
  }, [updateSettings]);
  /** SPEC-COURSE-START: one step of a course's start, applied to the latest state (several can land in one tap). */
  const updateCourseStart = useCallback(
    (fn: (m: CourseStartMap | undefined) => CourseStartMap | undefined) => {
      setSettings((prev) => {
        const base = prev ?? DEFAULT_SETTINGS;
        const cs = fn(base.courseStart);
        if (cs === base.courseStart) return prev;
        const next = { ...base, courseStart: cs };
        void store.patchSettings({ courseStart: cs });
        if (user) void pushSettings(user.id, next).catch(() => {});
        return next;
      });
    },
    [user],
  );

  // Encore v3 (SPEC-PHRASE-STUDIO §12): community challenges, behind the flag (cloud/challenges.ts CHALLENGES_ON).
  const challengeSignedIn = !!user || (challengesMockOn() && !mockSignedOut());
  useEffect(() => {
    if (!publicLink || !challengeSignedIn) return;
    try {
      localStorage.removeItem('toneturn.phraseLink');
    } catch {
      /* fine */
    }
    location.hash = `/challenges/p/${publicLink.code}${publicLink.beat ? `/${publicLink.beat}` : ''}`;
    setPublicLink(null);
  }, [publicLink, challengeSignedIn]);
  useEffect(() => {
    // a public link opened before signing in: the OAuth round trip drops the hash
    if (!challengeSignedIn || publicLink) return;
    try {
      const saved = localStorage.getItem('toneturn.phraseLink');
      if (saved) {
        localStorage.removeItem('toneturn.phraseLink');
        location.hash = `/challenges/p/${saved}`;
      }
    } catch {
      /* fine */
    }
  }, [challengeSignedIn, publicLink]);
  useEffect(() => {
    if (!CHALLENGES_ON() || !challengeSignedIn) return;
    const id = window.setTimeout(() => void syncChallengeResults(s.lickBook, progress.drillItems ?? {}).catch(() => 0), 2500);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challengeSignedIn, progress.drillItems, s.lickBook]);
  // Gifts between friends (owner 2026-11-16, cloud/gifts.ts): fermatas into the purchase list, dedications into the
  // Encore library, a dedication made "yours" reported once, completion bonuses granted once (personal XP only).
  const giftBusy = useRef(false);
  useEffect(() => {
    if (!CHALLENGES_ON() || !challengeSignedIn || giftBusy.current) return;
    const id = window.setTimeout(() => {
      giftBusy.current = true;
      void (async () => {
        try {
          if (!settings) return;
          const r = await syncGifts({ book: s.lickBook, purchases: s.purchases ?? [], items: progress.drillItems ?? {}, granted: progress.granted });
          if (r.purchases.length || r.licks.length)
            setSettings((prev) => {
              const base = prev ?? DEFAULT_SETTINGS;
              const have = new Set((base.purchases ?? []).map((x) => x.id));
              const add = r.purchases.filter((x) => !have.has(x.id));
              let book = base.lickBook;
              for (const l of r.licks) if (!(book?.own ?? []).some((x) => x.id === l.id)) book = withAssignedPhrase(book, l);
              if (!add.length && book === base.lickBook) return prev;
              const next = { ...base, purchases: [...(base.purchases ?? []), ...add], lickBook: book };
              void store.patchSettings({ purchases: next.purchases, lickBook: book });
              if (user) void pushSettings(user.id, next).catch(() => {});
              return next;
            });
          let p: Progress | null = null;
          for (const g of r.xp) p = await store.recordBonusXp(g.key, g.xp);
          if (p) setProgress(p);
        } finally {
          giftBusy.current = false;
        }
      })();
    }, 1800);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challengeSignedIn, !!settings, progress.drillItems, route]);
  // Encore challenges (§11.5): +5 XP when a friend reaches the target on my shared phrase — once per friend and phrase,
  // at most 50 a week — as an ordinary result, so it counts in the weekly league (never a practice day).
  useEffect(() => {
    if (!CHALLENGES_ON() || !challengeSignedIn || !progressReady) return;
    const id = window.setTimeout(() => {
      void (async () => {
        try {
          const due = await sharerBonusesDue(progress.history);
          let p: Progress | null = null;
          for (const b of due)
            p = await store.recordCompletion({ lessonId: SHARER_RESULT_ID, lessonVersion: 1, sessionId: b.sessionId, completedAt: new Date().toISOString(), firstTry: 1, total: 1, xp: b.xp, missed: [], items: [] });
          if (p) {
            setProgress(p);
            const xp = due.reduce((a, b) => a + b.xp, 0);
            setAwardToast(`${EX.learnedBonus[s.uiLang]} · ‎+${xp} XP`);
          }
        } catch {
          /* next check */
        }
      })();
    }, 3000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challengeSignedIn, progressReady, route]);
  // My recordings (§6.2): the opt-in sync of starred takes' NOTES between my devices (cloud/takeNotes.ts, flag off by
  // default) — a moment after sign-in, and 10 s after the recordings change (a star, a folder, a delete).
  const notesSyncOn = !!user && !!settings?.syncTakeNotes;
  useEffect(() => {
    if (!notesSyncOn) return;
    let busy = false;
    let timer = 0;
    const run = () => {
      if (busy) return;
      busy = true;
      void syncTakeNotes(true, { local: syncCandidates, put: putSyncedTake, meta: applySyncedMeta })
        .catch((e) => console.warn('[toneturn] take notes sync failed', e))
        .finally(() => (busy = false));
    };
    const soon = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(run, ms);
    };
    soon(4000);
    const off = subscribeRecordings(() => soon(10_000));
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, [notesSyncOn]);
  // Encore v2 (SPEC-PHRASE-STUDIO §11): teacher phrases into the lick book; each passed key submitted once
  useTeacherPhrases({ enabled: !!user || teacherMockOn(), route, book: s.lickBook, items: progress.drillItems ?? {}, onBook: (lickBook) => updateSettings({ lickBook }) });
  useMotion(route);
  // Profile → server (SPEC-SOCIAL §1–§2, owner 2026-11-08: "no reason for it to stay on the device"): nickname, flag,
  // picture (icon + colour, or the cropped photo in storage), privacy and year of birth, a moment after any change.
  // SPEC-SOCIAL §2.1 (S0): the server's birth year and share level at sign-in (safety floor, 2026-12-01)
  useServerAge(user?.id, settings, updateSettings);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  // My level per course goes with the profile, so friends and teachers compare per course (owner 2026-11-09): PM
  // `course_levels` v2 `{l, u, a}` (SPEC-PROGRESS-MODEL §2.10), no longer the Elo pp–ff names.
  const courseLevelsJson = useMemo(() => (settings ? JSON.stringify(courseLevelsPayloadOf(settings.courses ?? ['ear'], progress)) : ''), [settings, progress]);
  const sentProfile = useRef('');
  const sentPhoto = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!user || !settings) return;
    const st = settings;
    const levels = courseLevelsJson ? (JSON.parse(courseLevelsJson) as Record<string, CourseLevelRec>) : undefined;
    const key = JSON.stringify([st.nickname, st.country, st.avatarIcon, st.avatarColor, !!st.avatarPhoto, st.privacy, st.birthYear, courseLevelsJson]);
    const photoChanged = sentPhoto.current !== (st.avatarPhoto ?? null);
    if (key === sentProfile.current && !photoChanged) return;
    const id = setTimeout(() => {
      void (async () => {
        try {
          const young = isCapped(st.birthYear);
          if (photoChanged && !young) await uploadAvatar(user.id, st.avatarPhoto ?? null);
          await setProfile({
            nickname: st.nickname ?? null,
            country: st.country ?? '',
            icon: st.avatarIcon ?? null,
            color: st.avatarColor ?? null,
            photo: !!st.avatarPhoto && !young,
            privacy: st.privacy ?? null,
            birthYear: st.birthYear ?? null,
            courseLevels: levels,
          });
          sentProfile.current = key;
          sentPhoto.current = st.avatarPhoto ?? null;
          setProfileErr(null);
        } catch (e) {
          const m = String((e as { message?: string })?.message ?? e);
          const he = st.uiLang === 'he';
          setProfileErr(
            /not allowed/.test(m)
              ? he ? 'הכינוי הוסר אחרי דיווחים — בחרו כינוי חדש בהגדרות.' : 'Your nickname was removed after reports — choose a new one in Settings.'
              : /taken/.test(m)
              ? he ? 'הכינוי הזה כבר תפוס — בחרו אחר בהגדרות.' : 'That nickname is taken — pick another in Settings.'
              : /30 days/.test(m)
                ? he ? 'אפשר לשנות כינוי פעם ב־30 יום.' : 'The nickname can change once every 30 days.'
                : he ? 'הפרופיל לא נשמר בשרת — ננסה שוב.' : 'Your profile could not be saved — we will try again.',
          );
        }
      })();
    }, 1200);
    return () => clearTimeout(id);
  }, [user, settings, courseLevelsJson]);

  // Where a tool (tuner, metronome, drone) was opened from — Practice tab or the menu — so Back returns there.
  const toolFrom = useRef<Route>('home');
  const chartInit = useRef<MyChart | null>(null);
  /** Improvise opened from a piece ("Improvise on it"): the chart its rules start on. */
  const improvInit = useRef<MyChart | null>(null);
  /** Improvise opened from the workout's improvisation block (D2): the scales first, today's lick on top, Back to the run. */
  const improvWorkout = useRef(false);
  /** Improvise opened on a level's page (an assignment: "The assignment" as its main button). */
  const improvLevelOpen = useRef<{ n: number; wayIn: WayIn } | null>(null);
  /** SPEC-SKILLS-FIX §3.4: Improvise opened in its check mode for the announced improvisation round. */
  const improvCheck = useRef<{ t: number; items: BlockItem[]; rid: string } | null>(null);
  /** SPEC-IMPROV-FOLD §6.3 (the piano): the announced round running as engine takes — its record id, the 3 items and the
   *  entries played so far (a take that did not count is played again). */
  const improvRound = useRef<{ t: number; items: BlockItem[]; rid: string; entries: ImprovLogEntry[] } | null>(null);
  useEffect(() => {
    if (route !== 'improv') improvLevelOpen.current = null;
  }, [route]);
  /** Technique opened from a piece ("Practise it in the technique hub"): the key page of the chart's key. */
  const [drillsKey, setDrillsKey] = useState<number | null>(null);
  /** The key page's rows the technique screen opens on with `drillsKey` (a minor piece / level: the minor rows). */
  const [drillsGroup, setDrillsGroup] = useState<'major' | 'minor' | null>(null);
  /** SPEC-PATH-TODAY-PRACTICE §2/§3.1: the key page opened on one rung (a technique level), and how it was reached. */
  const [drillsLevel, setDrillsLevel] = useState<{ id: string; wayIn: WayIn } | null>(null);
  // ---- the session run (SPEC-TEACHER-VIEW §4.2.1): two objects, each in one ref ----
  // `activeRun` (runRef) holds everything read only on its own take screen and ends by ONE route rule (`onRouteApp`);
  // `pendingResult` (pendingRef) holds results read on non-take routes and never ends by a route change. The old field
  // names below are views onto these two objects (reads and the consumers' clears); every start goes through
  // `beginRun`, every own exit through `detach`, every abandon through `endRun`.
  type PStep = { id: string; kind: PathStep['kind']; after: string | null; testOut?: string[]; /** A game step's tier (GAMES_TIERS_PLAN §5.2). */ tier?: DynName };
  type CheckTechT = { id: string; drills: Drill[]; steps: string[]; t0: string; qStars: number | null; clean: Set<string> };
  /** A piece's session or chart way (a drill way lives in the run as `rep`); `way` names what may score it. */
  type RepOpenT = { course: RepCourse; id: string; after: string | null; kind: 'session' | 'chart'; way?: { k: 'topic'; topic: string; level: number } | { k: 'vocal'; level: number }; /** When it opened: its minutes count for the piece's style (SPEC-STYLE-FOCUS §9.4). */ at?: number };
  type AppRun = Omit<ActiveRun<Drill[], { id: string; level: number }, { x: UnitStep; channel?: StepChannel }>, 'drillFrom'> & { drillFrom: DrillFrom | null; /** Opened by the workout's runCurrent: its end clears `workoutPending`. */ fromWorkout?: boolean; /** The screen it was opened on: its end goes back there (drillReturn.ts). */ opener?: SessionOpener; /** A step's own practice (stepSession.ts): Drills opens its coach session. */ step?: StepTarget; /** SPEC-STANDARDS-LIBRARY v1.8 §13.5: a tune page's Role take (each take of this drill is saved in the tune take store). */ tune?: TuneRun };
  type PendingT = PendingResult<PStep, CheckTechT, RepOpenT>;
  const runRef = useRef<AppRun | null>(null);
  /** The technique run's activity record (owner 2026-12-07): its id is the row's session id, fixed at the run's (or the
   *  relabelled run's) first take, so the record and the row the run ends with are one session. */
  const techSeg = useRef<{ run: string; label: string; id: string } | null>(null);
  const pendingRef = useRef<PendingT>({ pendingStep: null, checkTech: null, repOpen: null });
  /** The route the run rule last saw (go, onHashRoute and the route effect keep it in step). */
  const routeRef = useRef<Route | null>(null);
  const runField = <K extends 'drillFrom' | 'chartQueue' | 'pathTech' | 'measuredStep'>(k: K) => ({
    get current(): AppRun[K] | null {
      return runRef.current ? runRef.current[k] : null;
    },
    set current(v: AppRun[K] | null) {
      // only a live run's own fields change here (a start is `beginRun`)
      if (runRef.current) runRef.current = { ...runRef.current, [k]: v };
      else if (v !== null && import.meta.env.DEV) console.warn(`[run] ${k} set with no run`);
    },
  });
  const pendField = <K extends keyof PendingT>(k: K) => ({
    get current(): PendingT[K] {
      return pendingRef.current[k];
    },
    set current(v: PendingT[K]) {
      pendingRef.current = { ...pendingRef.current, [k]: v };
    },
  });
  /** Technique drills opened from a path step or a workout block run today's items as a queue (spec AI §9). */
  const drillFrom = runField('drillFrom');
  /** A queued run's drills (a path step, a workout block, a chart, a piece …). */
  const chartQueue = runField('chartQueue');
  /** The technique step being played from the path: its full practice (the gate's link) and its required channel (§4.4). */
  const pathTech = runField('pathTech');
  /** A licks / transcription path step being played (SPEC-LICKS-TRANSCRIPTION). */
  const measuredStep = runField('measuredStep');
  /** The step being played from the path: its result is recorded when the session completes. */
  const pendingStep = pendField('pendingStep');
  /** SPEC-PATH-ROLE §4: a checkpoint's technique part (after its questions, or alone in a technique-only unit). */
  const checkTech = pendField('checkTech');
  /** Repertoire (SPEC-REPERTOIRE): the piece whose session / chart result is recorded when it ends. */
  const repOpen = pendField('repOpen');
  /** Take-screen UI refs and the run that set them (`startedAt`; null = set with no run, adopted by the next default run). */
  type UiRef = 'transcribePiece' | 'vocabOpen';
  const uiOwner = useRef<Record<UiRef, number | null>>({ transcribePiece: null, vocabOpen: null });
  const ownUi = (k: UiRef) => {
    uiOwner.current[k] = runRef.current?.startedAt ?? null;
  };
  const uiRefs = (): Record<UiRef, OwnedRef<unknown> | null> => ({
    transcribePiece: transcribePiece.current ? { value: transcribePiece.current, owner: uiOwner.current.transcribePiece } : null,
    vocabOpen: vocabOpen.current ? { value: vocabOpen.current, owner: uiOwner.current.vocabOpen } : null,
  });
  const clearUiRef = (k: string) => {
    if (k === 'transcribePiece') transcribePiece.current = null;
    else if (k === 'vocabOpen') vocabOpen.current = null;
  };
  /** The row a run's tally writes (the repertoire branch iff `drillFrom === 'repertoire'` and `rep`; else its label). */
  const writeRunRow = (run: AppRun, takes = 0, clean = 0): Promise<Progress> | null => {
    const row = runRow(run, takes, clean);
    if (!row) return (clearOpenRun(String(run.startedAt)), null);
    if (row.kind === 'rep') {
      const upTo = Date.now();
      // a repertoire run's row has its own id: its activity record stays the run's session, unbound from now on
      if (techSeg.current?.run === String(run.startedAt)) {
        techSeg.current = null;
        activityStore.bind(null);
      }
      const rp = row.rep as { course: RepCourse; id: string; at?: number };
      noteRepStyle(rp);
      // the open run leaves the device's store only once its row is written (a failed write is recovered at next start)
      return drillWrites.current.then(() => store.recordCompletion(repResult(rp.course, rp.id, row.clean / row.takes, row.xp, new Date(), true))).then((p) => (clearOpenRun(String(run.startedAt), upTo), p));
    }
    return techResult(row.label, row.takes, row.clean, run);
  };
  /** `endRun()` (the abandon path): the row, then the run's step leaves `pendingResult` and its owned UI refs clear. */
  const endRun = () => {
    const run = runRef.current;
    if (!run) return;
    runRef.current = null;
    const plan = endRunPlan(run as unknown as ActiveRun, uiRefs(), { fromWorkout: !!run.fromWorkout });
    void writeRunRow(run)?.then(setProgress);
    pendingRef.current = dropRunStep(pendingRef.current, plan.dropStepId) as PendingT;
    for (const k of plan.clearRefs) clearUiRef(k);
    if (plan.clearWorkoutPending) workoutPending.current = null;
  };
  /** A session start: the old run ends (its row), then the new one. */
  const beginRun = (o: Partial<AppRun> & { origin: TakeRoute; label: string }) => {
    const opener = openerNow(routeRef.current ?? route, location.hash, window.scrollY, runRef.current);
    endRun();
    runRef.current = { ...(newActiveRun(o as never) as unknown as AppRun), drillFrom: o.drillFrom ?? null, opener, ...(workoutPending.current ? { fromWorkout: true } : {}) };
  };
  /** `detachRun()`: an own exit takes the run and its step without writing; the later go() finds nothing to end. */
  const detach = (): { run: AppRun | null; step: PStep | null } => {
    const d = detachRun(runRef.current as unknown as ActiveRun | null, pendingRef.current);
    // every caller writes the run's row (writeRunRow / techResult), which clears the open run once the write resolved
    runRef.current = null;
    pendingRef.current = d.pending as PendingT;
    return { run: d.run as unknown as AppRun | null, step: d.step };
  };
  /** The route rule, once per route change. Never inside a state updater; idempotent. */
  const onRouteApp = (next: Route) => {
    const prev = routeRef.current;
    routeRef.current = next;
    const run = runRef.current;
    const d = runOnRoute(run as unknown as ActiveRun | null, prev, next);
    if (d.end) endRun();
    if (d.create && !runRef.current) {
      const nr: AppRun = { ...(d.create as unknown as AppRun), drillFrom: null };
      runRef.current = nr;
      // a take-screen UI ref set while no run existed is adopted by this default run
      const refs = uiRefs();
      for (const k of Object.keys(uiOwner.current) as UiRef[]) if (refs[k] && uiOwner.current[k] === null) uiOwner.current[k] = nr.startedAt;
    }
  };
  const onRouteRef = useRef(onRouteApp);
  onRouteRef.current = onRouteApp;
  // The catch-all for direct setRoute sites; on mount it gives a cold start or reload on a take screen its default run.
  useEffect(() => onRouteRef.current(route), [route]);
  /** The workout half of notePathResult (§4.2.1): the block once, with the step id only when `credited`. */
  const creditWorkoutApp = (p: Progress, step: PStep | null, credited: boolean) => {
    const id = creditWorkout(lastRealResult(p.history)?.sessionId, step, credited);
    if (id !== undefined) noteWorkoutResult(p, id);
  };
  /** §3.1: after a step's run, the path opens on its closing sheet ("The step is open … Keep practising now"). */
  const pathSheetFor = useRef<string | null>(null);
  /** Owner 2026-12-19: Drills opened on Improvisation › Vocabulary's licks (a lick's page — an assignment, a lick step's
   *  full practice —, today's review, a style's licks, an old #/licks address) and how it was reached. */
  const vocabOpen = useRef<VocabOpen | null>(takePendingVocab() ? {} : null);
  /** Opens Drills on Vocabulary (a fresh Drills screen, so it starts there). */
  const openVocab = (o: VocabOpen) => {
    // a lick session's takes are their own row (`licks`), as the lick screen's were; a path step's run keeps its own
    if (!runRef.current?.measuredStep && runRef.current?.label !== 'licks') beginRun({ origin: 'drills', label: 'licks' });
    vocabOpen.current = o;
    ownUi('vocabOpen');
    setDrillsKey(null);
    setDrillsFamily(null);
    setDrillsLevel(null);
    setDrillsNonce((n) => n + 1);
    go('drills');
  };
  /** Drills entered or left Vocabulary's licks from its own hub: the run's tally so far is written under the old label and
   *  the run goes on under the new one (`licks` ↔ `technique`), as the Licks tile's section switch did. */
  const onVocabMode = (on: boolean) => {
    const run = runRef.current;
    if (!run || run.measuredStep || run.drillFrom || run.origin !== 'drills') return;
    const label = on ? 'licks' : 'technique';
    if (run.label === label || (run.label !== 'licks' && run.label !== 'technique')) return;
    void writeRunRow(run)?.then(setProgress);
    runRef.current = { ...run, ...(relabel(run as unknown as ActiveRun, 'drills', label) as unknown as AppRun), drillFrom: run.drillFrom };
  };
  /** "Where it sits" for an item page: its path node, by step id. */
  const whereOfStep = (id: string) => whereInPath(pathView, id);
  const go = (r0: Route) => {
    // IA 2026-12-07: every way back to the path (a step's end, "where it sits") lands on Progress › What's next.
    const r: Route = r0 === 'path' ? 'skills' : r0;
    if (r0 === 'path') {
      try {
        sessionStorage.setItem('toneturn.progressTab', 'overview');
      } catch {
        /* private mode */
      }
    }
    // SPEC-DESIGN-PASS §7.3: the device check lives in Settings › Instruments & devices
    if (r === 'diagnostics') {
      location.hash = '/settings/devices';
      onRouteApp('settings');
      return setRoute('settings');
    }
    // Vocabulary's open request is for the next Drills screen only
    if (r !== 'drills') vocabOpen.current = null;
    if ((r === 'tuner' || r === 'metronome' || r === 'drone' || r === 'charts' || r === 'slowdown' || r === 'groove' || r === 'vocal' || r === 'learned' || r === 'chordfinder' || r === 'chordbuilder') && route !== r && route !== 'lesson' && route !== 'singalong' && route !== 'mixer') toolFrom.current = route === 'arcade' || route === 'path' || route === 'drills' || route === 'insights' || route === 'improv' || route === 'friends' || route === 'exams' || route === 'repertoire' || route === 'alltools' ? route : 'home';
    // Phase 3: the engines Repertoire / Licks reuse open at their new addresses (with the piece they show, for a reload).
    const arg = engineArgNext.current;
    engineArgNext.current = null;
    const was = location.hash;
    location.hash = r === 'lesson' || r === 'game' ? `/${PLAY_HASH}` : r === 'home' ? '' : isEngineRoute(r) ? engineHash(r, arg) : `/${r}`;
    // a session's address comes right after its opener's: the way back is the browser's Back (leaveSession)
    if (r === 'drills' && location.hash !== was && runRef.current?.opener?.hash === was) history.replaceState({ ...(history.state as object | null), sessionOf: was }, '');
    onRouteApp(r);
    setRoute(r);
  };
  /** The id the next engine screen shows (go() puts it in the address). */
  const engineArgNext = useRef<string | null>(null);
  /** Settings and the voice check opened from Me return there (else Today, as before). */
  const fromMe = useRef(false);
  /** Repertoire at a view (a tab, Mine, a piece page and how it was reached). */
  const openRep = (v: RepView) => {
    location.hash = repHash(v);
    setRoute('repertoire');
  };
  /** An engine screen opened from a piece page (the chart player, the piece coach, My song, a practice): its way back
   *  is the browser's Back, to the very page it came from; without one (a reload) it lands on `fallback`. */
  const repReturn = useRef<string | null>(null);
  /** The classical library (RESEARCH-CLASSICAL-PIECES): opened from Practice, Repertoire, My pieces; Back returns there. */
  const classicalReturn = useRef<string | null>(null);
  const openClassical = () => {
    classicalReturn.current = location.hash;
    go('classical');
  };
  /** A library piece (or étude) in the piece coach, staged; Back returns to where it was opened. */
  const openLibraryInCoach = (storedId: string) => {
    repReturn.current = location.hash;
    engineArgNext.current = storedId;
    go('pieces');
  };
  /** Where the screen stood when a session was opened on it, put back once it is on again (and drawn tall enough). */
  const placeY = useRef<{ route: string; y: number } | null>(null);
  /** The one way out of a session (owner 2026-12-22; the rule is drillReturn.ts): back to the screen it was opened on. */
  const leaveSession = (from: DrillFrom, run: AppRun | null) => {
    const r = drillReturn(from, run?.opener, !!run?.fromWorkout || !!workoutPending.current);
    const o = run?.opener ?? null;
    if (r.to === 'route') {
      // opened in Drills itself: a fresh Drills screen (its topic is remembered) at the same place
      if (r.route === 'drills') {
        if (o?.route === 'drills') placeY.current = { route: 'drills', y: o.y };
        setDrillsNonce((n) => n + 1);
      }
      return go(r.route as Route);
    }
    placeY.current = { route: r.opener.route, y: r.opener.y };
    if ((history.state as { sessionOf?: string } | null)?.sessionOf === r.opener.hash) return history.back();
    location.hash = r.opener.hash;
    onRouteApp(r.opener.route as Route);
    setRoute(r.opener.route as Route);
  };
  const backToRep = (fallback: () => void) => {
    const h = repReturn.current;
    repReturn.current = null;
    if (h && location.hash !== h) return history.back();
    fallback();
  };

  // Mini-lessons (spec X): a unit opens with its short lesson until the player has heard it to the end.
  const [mini, setMini] = useState<{ lesson: MiniLesson; then: () => void; deep?: boolean; step?: number } | null>(null);
  // AUDIT-THEORY-HELP: a glossary term picked in the command palette opens its sheet here.
  const [termSheet, setTermSheet] = useState<TheoryTarget | null>(null);
  // The course / unit opener (Opener.tsx): a film over the screen; `then` continues what opened it (Start or Skip).
  const [opener, setOpener] = useState<{ spec: OpenerSpec; then?: () => void } | null>(null);
  /** Openers show on their own except in automated runs (like the mini-lessons), unless asked for with ?openers. */
  const openersOn = !(SIMULATED || params.has('unlock') || (typeof navigator !== 'undefined' && navigator.webdriver)) || params.has('openers');
  // "Continue where I stopped" (phase 3): the last place's address, kept as the player moves inside it.
  useEffect(() => {
    const place = placeOfRoute(route);
    if (!place || !settings) return;
    const save = () => {
      if (placeOfRoute(routeFromHash()) !== place) return;
      rememberPlace({ place, hash: location.hash || `#/${route}`, title: placeTitle(route, location.hash, settings.uiLang, settings.myCharts), course: courseOf(settings.activeCourse).id });
    };
    save();
    window.addEventListener('hashchange', save);
    return () => window.removeEventListener('hashchange', save);
  }, [route, !!settings, settings?.activeCourse]); // eslint-disable-line react-hooks/exhaustive-deps
  // Licks › Transcribe opens with its quick lesson the first time (game:transcribe), as its tile did.
  useEffect(() => {
    if (route === 'transcribe-coach' && !measuredStep.current) gate('game:transcribe', () => undefined);
  }, [route]); // eslint-disable-line react-hooks/exhaustive-deps
  // Icon tap motion (src/ui/paper/motion.ts) only on the app's own screens — never inside an exercise or a mini-lesson.
  useEffect(() => {
    document.documentElement.dataset.iconMotion = ICON_MOTION_ROUTES.has(route) && !mini ? 'on' : 'off';
  }, [route, mini]);
  const playerFirstName = user?.name ? user.name.split(' ')[0] : null;
  const markLearned = (id: string) => updateSettings({ learned: { ...(settings?.learned ?? {}), [id]: new Date().toISOString() } });
  /** The unit opener just played (owner 2026-11-18): it REPLACES the first screen of what the unit opens with — the
   *  mini-lesson's first step when one is due, otherwise the exercise's brief page. Read once by the next gate(). */
  const openerReplaces = useRef(false);
  /** A quick lesson is on the screen (true from its opening to its end, ahead of the render). */
  const miniOpen = useRef(false);
  /** A lesson the caller already put a LessonGate in front of (the workout's concept step): gate() plays it at once. */
  const gateChosen = useRef<string | null>(null);
  /**
   * SPEC-LESSONS-PASS R1–R3 (owner 2026-12-18): the one lesson gate, for every kind (technique, Ear / theory topic, vocal,
   * game, Perform, path lesson). The item's lesson (lessonFor) is NEW (never played to the end, never skipped): the
   * LessonGate sheet first — "Start the lesson" plays its core, "Skip, I know this" marks it seen (miniSeen) and goes to
   * practice; closing it starts nothing (Back returns to where the step was opened). A seen lesson, an item placed above
   * by the level test (the caller passes null) or an automated run: straight to practice. Opening a lesson is never
   * practice or evidence (lessonSeenPatch only). `cancel`: what closing the sheet does for a caller that is already on
   * its own screen (a DrillRun's session start: its entry stays, or its Back); without it, the workout's cleanup.
   */
  const gate = (unitOf: string | null | (() => string | null), start: () => void, cancel?: () => void): void => {
    // owner 2026-12-22: a lesson is playing over the exercise's own screen — a key played there (its "any key starts")
    // must neither start the exercise behind the lesson nor put this lesson's sheet over the lesson itself
    if (miniOpen.current) return;
    // load speed 2: a step opened before the mini-lessons chunk is in waits for it (its lesson may be due)
    if (!miniLoaded()) {
      void loadMini().then(() => gate(unitOf, start, cancel));
      return;
    }
    const unit = typeof unitOf === 'function' ? unitOf() : unitOf;
    const cur = settings;
    const seenId = (id: string) => !!(cur?.learned?.[id] || cur?.miniSeen?.[id]);
    const ref = unit ? lessonFor(unit, seenId) : null;
    const l = ref?.lesson ?? null;
    const replaced = openerReplaces.current;
    openerReplaces.current = false;
    // ONE gate per item (owner 2026-12-20: "he must skip twice"): once the lesson sheet or the opener has been the first
    // screen — played, skipped or taken straight to practice — the exercise's brief page does not come after it
    const startNow = (gateShown = replaced) => {
      if (!gateShown) return start();
      againing.current = true; // the lesson / the opener was the brief
      start();
      againing.current = false;
    };
    // Automated test runs (simulator, unlocked, WebDriver) skip them unless asked for with ?mini.
    const automated = SIMULATED || params.has('unlock') || (typeof navigator !== 'undefined' && navigator.webdriver);
    const auto = (cur?.miniLessons ?? true) && (!automated || params.has('mini'));
    if (!l || !auto || seenId(l.id)) return startNow();
    const play = () => {
      // The mini-lesson continues from its second step (the opener was its first screen), and still counts as heard.
      if (replaced && l.steps.length > 1 && !loadSlot(`mini:${l.id}`)) saveSlot(`mini:${l.id}`, { title: l.title[s.uiLang], route: 'home', done: 1, total: l.steps.length, data: { i: 1, heard: [0] } });
      void piano.unlock();
      miniOpen.current = true;
      setMini({ lesson: l, then: () => startNow(true) });
    };
    if (gateChosen.current === l.id) {
      gateChosen.current = null;
      return play();
    }
    setLessonGate({
      title: ref?.def.title?.[s.uiLang] ?? l.title[s.uiLang],
      known: false,
      lesson: () => {
        setLessonGate(null);
        play();
      },
      skip: () => {
        setLessonGate(null);
        updateSettings(lessonSeenPatch(cur, l.id, false));
        startNow(true);
      },
      practice: () => {
        setLessonGate(null);
        startNow(true);
      },
      ...(cancel ? { close: () => (setLessonGate(null), cancel()) } : {}),
    });
  };
  /** The concept refresher (owner, 2026-11-07): a mini-lesson over the exercise; the exercise continues after it. */
  const openRefresher = (lesson: MiniLesson, after: () => void, opts: { deep?: boolean; step?: number } = {}) => {
    void piano.unlock();
    miniOpen.current = true;
    setMini({ lesson, then: after, ...opts });
  };
  /** AUDIT-THEORY-HELP-2026-12-01: what the drills' "About" sheet needs — a lesson's seen flags, and the player over the
   *  screen. Opening a lesson writes only learned / miniSeen (the player's onFinish below): never practice or evidence. */
  const theoryApi: TheoryHelpApi = { seen: (id) => !!(settings?.learned?.[id] || settings?.miniSeen?.[id]), open: (lesson, opts, after) => openRefresher(lesson, after, opts) };
  /** Where the session about to open came from: the workout (runCurrent) and / or the path screen. Read by the recap. */
  const openFrom = useRef<{ path: boolean }>({ path: false });
  const [origin, setOrigin] = useState<{ workout: boolean; path: boolean }>({ workout: false, path: false });
  const noteOrigin = () => {
    setOrigin({ workout: !!workoutPending.current, path: openFrom.current.path });
    openFrom.current.path = false;
  };
  const mustAskVoice = () => asksVoice(s) && !voiceAnswered.current;
  useEffect(() => {
    if (asksVoice(s)) voiceAnswered.current = false;
  }, [s.mode, s.voiceConsent, s.activeCourse]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Settings › Answers: the voice chosen at an instrument is agreed to there (answerMode.ts), on the same sheet. */
  const changeSettings = (p: Partial<Settings>) => (voiceNeedsYes(s, p) ? setConsentThen(() => CHOSE_VOICE) : updateSettings(p));
  /** Open a generated session in its save slot: an unfinished one in the same slot continues instead. */
  /** Owner 2026-11-13: "Again" on a recap starts the exercise at once — the brief page was already read. */
  const againing = useRef(false);
  const openGenerated = (def0: LessonDef, adapt?: (s: SessionState) => Question[] | null, consented = false, extra: { key?: string; title?: string; seed?: number; resume?: SavedSession; brief?: Brief; sessionId?: string; /** The same kind of session from another seed: a workout round that would open with its block's last round's items is rebuilt. */ rebuild?: (seed: number) => LessonDef } = {}) => {
    if (!extra.resume && cooled()) return;
    if (!consented && mustAskVoice()) {
      setConsentThen(() => () => openGenerated(def0, adapt, true, extra));
      return;
    }
    void piano.unlock();
    let def = def0;
    const key = extra.key ?? def.id;
    const saved = extra.resume ?? (extra.seed === undefined ? loadSession(key) : null);
    // a lesson with nothing to ask is never opened (its screen reads the first question: "Something went wrong on this screen", twice of
    // two for reviewer 3's "Test out" of a unit of exercises, 2026-12-25)
    if (!hasQuestions(saved?.lesson ?? def)) {
      pendingStep.current = null;
      setAwardToast(s.uiLang === 'he' ? 'אין כאן עדיין שאלות לשאול' : 'No questions to ask here yet');
      return;
    }
    // Owner 2026-12-20: Continue gave the same items again. A round of a workout block never opens with the item set its
    // block's last round had: rebuilt from another seed (a session kind that cannot be rebuilt opens as it is)
    const wr0 = wrunRef.current;
    const blk = !saved && workoutPending.current && wr0 && !wr0.finished ? (liveBlock.current?.id ?? wr0.blocks[wr0.at]?.id) : undefined;
    if (blk && wr0) {
      for (let k = 1; k <= 6 && extra.rebuild && repeatsRound(wr0, blk, roundSig(def.questions)); k++) def = extra.rebuild(((Date.now() ^ (Math.random() * 1e9)) >>> 0) + k);
      saveRun(noteRound(wr0, blk, roundSig(def.questions)));
    }
    noteOrigin();
    setGenerated({ def: saved ? saved.lesson : def, adapt });
    // TV §4.2.0: a resumed session keeps its id (and so its step mode); a new one takes the opener's
    const sid = saved?.sessionId ?? extra.sessionId;
    // a brief the workout already showed for this item today is not shown again by a later Continue (briefSeenToday)
    const briefOnce = !saved && !againing.current && workoutPending.current && extra.brief ? briefSeenToday(key) : false;
    setSlot({ key, title: extra.title ?? saved?.title ?? '', seed: extra.seed, resume: saved ?? undefined, brief: saved ? undefined : extra.brief, briefSeen: againing.current || briefOnce, ...(sid ? { sessionId: sid } : {}) });
    againing.current = false;
    setLessonId(def.id);
    setLessonKey((k) => k + 1);
    setAutoStart(true);
    // The route rule before the #/play hashchange: opened outside a click (a #/topic deep link, a step opened after the
    // mini-lessons chunk loads) the hashchange could run before React rendered, read the old route and land on Today.
    enterPlay();
    onRouteApp('lesson');
    setRoute('lesson');
  };
  /** Find my level: every skill, or one domain (the voice domain always sings). */
  /** Placement 3.0: skills already measured start the search from their rating (fewer questions on a retake). */
  // SPEC-PLACEMENT §9.2: each Ear skill starts one rung below what is known (earTestPriors)
  const ratedPriors = (): Partial<Record<SkillId, number>> =>
    earTestPriors(progress, Object.fromEntries(Object.entries(ratingsOf(progress)).filter(([k, r]) => !k.includes('/') && r && evidence(r) === 'measured').map(([k, r]) => [k, Math.round(r!.r)])), (s.courseStart as Record<string, { report?: 'new' | 'bit' | 'well' } | undefined> | undefined)?.ear?.report ?? null);
  // GAMES_TIERS_PLAN §5.2 (0.76): a game tier cleared at mf or above starts that skill's search higher; at f or above,
  // with the skill's rating already established, its section is skipped.
  const gameTierPlacement = () => tierPlacement(progress.gameTiers, s.activeCourse ?? 'ear', ratingsOf(progress));
  const measuredPriors = (): Partial<Record<SkillId, number>> => mergePriors(gameTierPlacement().priors, ratedPriors());
  // A placement left half-way (back button, swipe back, reload) continues where it stopped (playtesting, 0.35.2).
  const resumePlacement = (v: SavedSession) => openGenerated(v.lesson, (st) => adaptEarTest(st, v.seed!), false, { key: PLACEMENT_KEY, title: t.findLevel, seed: v.seed, resume: v });
  const startPlacement = (seed: number, def: LessonDef) => openGenerated(def, (st) => adaptEarTest(st, seed), false, { key: PLACEMENT_KEY, title: t.findLevel, seed });
  /** SPEC-LEVEL-TEST-ADAPTIVE §2.3: the Ear course's test of a scope (whole course, some areas, some skills) on the one
   *  engine (earLevelTest.ts), asked in the Ear question screen; a saved test of the same scope resumes. */
  const openEarTest = (scope: LtScope = { kind: 'course' }, fresh = false) => {
    const saved = fresh ? null : loadPlacement();
    const sameScope = !!saved && saved.lesson.version >= 4 && JSON.stringify((saved.lesson as EarTestLessonDef).placementScope ?? null) === JSON.stringify(scope);
    if (saved && sameScope) return resumePlacement(saved);
    if (saved) clearPlacement(); // an old test, or another scope, never comes back
    const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
    // GAMES_TIERS_PLAN §5.2: a skill whose game tier was cleared at f or above (its rating established) is not asked
    const def = earTestLesson(seed, { scope, priors: measuredPriors(), skipped: gameTierPlacement().skip, ...(jazzOpenIn(s, 'ear') ? {} : { noJazz: true }) });
    if (def) startPlacement(seed, def);
  };
  /** An area id of the Ear map → that area's test; anything else (a legacy domain, none) → the whole course. */
  const earScopeOf = (area?: string | null): LtScope => (area && (EAR_AREA_IDS as readonly string[]).includes(area) ? { kind: 'area', areas: [area] } : { kind: 'course' });
  /** The home card's "continue": path lessons through their own opener (mini-lesson gate, unlocks). */
  const continueSession = (v: SavedSession) => {
    if (v.key.startsWith('path:')) return openLesson(v.key.slice(5) as LessonId);
    // Course separation (owner 2026-12-05): only the active course's saves reach here (latestAnything / latestSession
    // filter by course), so a save never switches the course.
    openGenerated(v.lesson, undefined, false, { key: v.key, title: v.title, resume: v });
  };
  /** A saved screen: vocal levels open straight at their level; the rest show their own "continue" button. */
  const continueSlot = (key: string, r: Route) => {
    const m = /^vocal:(\d+|warmup)$/.exec(key);
    if (m) {
      setVocalWarmup(m[1] === 'warmup');
      setVocalLevel(m[1] === 'warmup' ? null : Number(m[1]));
    }
    go(r);
  };
  /** Can the due mistakes be rebuilt as a review session? (Due tags from old lessons may not rebuild — 0.68.1.) */
  const canReview = () => reviewLesson(progress.review, 1, undefined, undefined, { runRung: loadRunRungs() }) !== null;
  /** The review of due mistakes; never a dead tap (0.68.1, owner): when none of the due items can be rebuilt, the
   * weakest skill's practice opens instead. */
  const openReview = (fallback: SkillId = weakestSkill(ratingsOf(progress))) => {
    // SPEC-SUNG-TIME §16.2: fast run reviews at this device's tempo-ladder rung
    const def = reviewLesson(progress.review, Date.now() >>> 0, undefined, undefined, { runRung: loadRunRungs() });
    if (def) return openGenerated(def, undefined, false, { key: 'review', title: t.review });
    practiceSkill(fallback);
  };
  const openPuzzle = () => {
    const week = weekId(new Date());
    const fixed = progress.puzzles?.[week]?.band as Parameters<typeof weeklyPuzzle>[1] | undefined;
    openGenerated(weeklyPuzzle(week, fixed ?? puzzleBand(ratingsOf(progress))), undefined, false, { key: `puzzle:${week}`, title: t.weeklyPuzzle });
  };
  const openModes = (level: number) => gate('modes', () => openGenerated(modesLesson(level, Date.now() >>> 0), undefined, false, { key: `modes:${level}`, title: `${t.skillNames.modes} · ${level}` }));
  const openAbsolute = (level: number) => gate('absolute-pitch', () => openGenerated(absoluteLesson(level, Date.now() >>> 0), undefined, false, { key: `absolute:${level}`, title: `${t.skillNames.absolute} · ${level}` }));
  const openTopic = (topic: string, level: number) =>
    gate(`topic:${topic}:${level}`, () => openGenerated(topicLesson(topic, level, Date.now() >>> 0), undefined, false, { rebuild: (sd) => topicLesson(topic, level, sd), key: `topic:${topic}:${level}`, title: `${TOPIC_GEN[topic]?.title[s.uiLang] ?? topic} · ${TOPIC_GEN[topic]?.levels[level - 1]?.[s.uiLang] ?? level}`, brief: briefFor(topic, level) }));
  /** A mock exam (Programs & exams, and Today's exam-prep card): every section in order, resumable. */
  const openMock = (e: ExamDef) => openGenerated(mockExamLesson(e), undefined, false, { key: `exam:${e.id}`, title: e.title[s.uiLang] });
  // Deep link to a topic level (#/topic/<id>/<level>): opens that practice directly — used by the e2e checks and, later,
  // by challenge links (SPEC-SOCIAL §8).
  const openTopicRef = useRef(openTopic);
  openTopicRef.current = openTopic;
  const settingsReady = !!settings;
  useEffect(() => {
    if (!settingsReady) return;
    const go = () => {
      const m = /^#\/topic\/([a-z0-9-]+)\/(\d+)/.exec(location.hash);
      if (m && TOPIC_GEN[m[1]]) openTopicRef.current(m[1], Number(m[2]));
    };
    go();
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, [settingsReady]);
  // Drills perf (cold open, 2026-12-04): once the progress is in, the active instrument course's drills hub is built in
  // idle time (its played levels, the key matrix's shape), so the first open of Drills finds it ready (drillWarm.ts)
  useEffect(() => {
    if (!settings || !progressReady) return;
    let job: { cancel: () => void } | null = null;
    let gone = false;
    void import('./drillWarm').then((m) => {
      if (!gone) job = m.warmDrills(s, progress.drillItems ?? {}, startsNow());
    });
    return () => {
      gone = true;
      job?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressReady, !!settings, s.activeCourse]);
  // ... and it (any idle work, idleWork.ts) waits while a lesson, game or duel is being played
  useEffect(() => (route === 'lesson' || route === 'game' || route === 'duelplay' ? holdPracticeScreen() : undefined), [route]);
  // Back into the exercise (0.50.2): a phone that closed the tab in the background reloads the app on #/play — open the
  // session that was cut off (saved after every answer) where it stood, instead of the home screen.
  const resumeRef = useRef({ resumePlacement, continueSession });
  resumeRef.current = { resumePlacement, continueSession };
  useEffect(() => {
    if (!settingsReady || !BOOT_IN_PLAY) return;
    const v = latestSession([], courseOf(settings?.activeCourse).id);
    if (!v || Date.now() - new Date(v.savedAt).getTime() > 6 * 3600 * 1000) return;
    if (v.key === PLACEMENT_KEY && v.seed !== undefined) resumeRef.current.resumePlacement(v);
    else resumeRef.current.continueSession(v);
  }, [settingsReady]);
  const [vocalLevel, setVocalLevel] = useState<number | null>(null);
  const [vocalTest, setVocalTest] = useState(false);
  useEffect(() => {
    if (route !== 'vocal') setVocalTest(false);
  }, [route]);
  /** Class assignments: path lessons and generated practice (vocal levels, modes, wrong notes). */
  // The teacher loop (0.52): an assignment opened from the class list; its result is sent when it is finished.
  // §5.2: the assignment's options (its required channel) and the takes that met it.
  const activeAssign = useRef<{ a: AssignItem; t0: number; after: string | null; opts?: AssignOpts; tally?: ChannelTally } | null>(null);
  /** A timed technique assignment ("drill:<level>@<key>/<minutes>"): the coach on that rung in that key for so long. */
  const assignCoach = useRef<{ fam: FamilyDef; minutes: number; walk?: boolean; assign?: boolean; note?: string | null; exact?: boolean; resumeKey?: string } | null>(null);
  const submitAssign = (score: number, metrics: Record<string, unknown> = {}) => {
    const x = activeAssign.current;
    if (!x) return;
    activeAssign.current = null;
    // owner 2026-11-27: the coach's closing line goes with the result (the teacher, and calibration, can read it later)
    const end = x.a.kind === 'drill' ? takeLastCoachLine() : null;
    const minutes = activeSince(x.t0) / 60000;
    // fix list 2026-12-02 item 5: the take counts on this device at once (the teacher block and Home see it sent before
    // the server answers; the refresh below replaces it)
    setAssignMine((as) => as.map((a) => (a.id === x.a.id ? { ...a, submissions: [{ id: `local-${Date.now()}`, createdAt: new Date().toISOString(), score, minutes: Math.round(minutes), comment: null, mark: null }, ...a.submissions] } : a)));
    void submitResult(x.a.id, score, minutes, { ...metrics, ...(end ? { line: end.he, lineEn: end.en } : {}), ...(x.opts && x.opts.channel !== 'free' ? { channel: x.opts.channel, otherChannel: x.tally?.other ?? 0 } : {}) })
      // owner 2026-11-27: back on Home the list shows this one done and the next one marked
      .then(() => myAssignments())
      .then((as) => setAssignMine(as))
      .catch(() => {});
  };
  /** Opens an assignment; false when it has nothing to open here (0.151.2: the workout then skips its block). */
  const openAssignItem = (a: AssignItem): boolean => {
    // SPEC-PATH-TODAY-PRACTICE §5.1: an item assigned from its page opens that page ("The assignment" as its main button)
    const it = itemOfAssign(a);
    if (it?.k === 'lick') {
      endRun();
      openVocab({ at: { tab: 'all', lick: it.id }, wayIn: 'teacher' });
      return true;
    }
    if (it?.k === 'piece') return openRep({ piece: it.key, from: 'teacher' }), true;
    // owner 2026-12-07: a section of the teacher's own score — fetched and cut once, then the shared piece coach on it
    if (a.kind === 'piece' && isTeacherScoreRef(a.ref)) {
      endRun();
      void ensureTeacherPiece(a).then((id) => {
        if (id) openLibraryInCoach(id);
        else setRunNote(s.uiLang === 'he' ? 'לא ניתן לפתוח את התווים כרגע. נסו שוב כשיש חיבור.' : 'The score cannot be opened right now. Try again when online.');
      });
      return true;
    }
    // Encore v2 (SPEC-PHRASE-STUDIO §11.2): a phrase goes into the lick book and opens its assignment page; each key
    // passed later is submitted by useTeacherPhrases (not by submitAssign)
    if (a.kind === 'phrase') {
      const b = bookWithTeacherPhrases(s.lickBook, phraseAssignsOf([a]));
      if (b && b !== s.lickBook) updateSettings({ lickBook: b });
      location.hash = `/teach/a/${encodeURIComponent(a.id)}`;
      return true;
    }
    activeAssign.current = { a, t0: Date.now(), after: lastRealResult(progress.history)?.sessionId ?? null, tally: emptyTally() };
    // the required channel (§5.2): fetched with the assignment's options (none until the migration is applied)
    void assignOptsFor([a.id]).then((o) => {
      if (activeAssign.current?.a.id === a.id && o[a.id]) activeAssign.current = { ...activeAssign.current, opts: o[a.id] };
    });
    if (a.kind === 'lesson') return openAssignment(a.lessonId);
    if (a.kind === 'topic') {
      const r = parseTopicRef(a.ref);
      if (r) return openTopic(r.id, r.level), true;
    }
    assignCoach.current = null;
    if (a.kind === 'drill' && settings) {
      const dr = parseDrillRef(a.ref);
      const id = dr.id;
      // Any instrument's level (a guitar teacher assigns g-* levels; the piano catalogue alone missed them).
      const lv = [...catalog(), ...guitarCatalog()].flatMap((f) => f.levels).find((l) => l.id === id);
      // the teacher's key and minutes: a timed coach session on that rung in that key (its end page, then the result)
      if (lv && dr.key !== null && dr.minutes) {
        const ds0 = drillSettingsOf(settings);
        const group = lv.keys === 'minor' ? 'minor' : 'major';
        const pick = (cs: readonly MatrixCell[]) => cs.find((c) => c.rung === id && c.root === dr.key && c.group === group);
        // the student's own matrix; else (a level outside the student's tier) the piano matrix at the first tier that has
        // the rung — the cell's exercise is the same at any tier
        const pianoLv = catalog().some((f) => f.levels.some((l) => l.id === id));
        let cell = pick(projectionInput(settings, ds0, progress.drillItems ?? {}, drillStartOf(progress, settings))?.cells ?? []);
        for (let t = 0; !cell && pianoLv && t <= 9; t++) cell = pick(keyMatrix(catalog(), t, progress.drillItems ?? {}, { instrument: 'piano', groups: [group] }));
        if (cell) {
          // owner 2026-11-27: after the target, forms of the same scale in the same key (unless the teacher said "exactly")
          const firstTier = (rung: string): MatrixCell | null => {
            for (let t = 0; t <= 9; t++) {
              const c = keyMatrix(catalog(), t, progress.drillItems ?? {}, { instrument: 'piano', groups: [group] }).find((x) => x.rung === rung && x.root === dr.key && x.group === group);
              if (c) return Object.assign(c, { tier: t });
            }
            return null;
          };
          const forms = dr.exact || !pianoLv ? [] : scaleFormsFor(id, (r) => (firstTier(r) as (MatrixCell & { tier?: number }) | null)?.tier ?? null).map(firstTier).filter((c): c is MatrixCell => !!c);
          const plan = [cell, ...forms].map((c) => ({ cell: c, why: 'strengthen' as const }));
          // owner rule (never lose progress): opened again, the homework continues where it stopped (its own run key)
          assignCoach.current = { fam: planFamily(plan, cell.level.title), minutes: dr.minutes, assign: true, note: a.note, resumeKey: assignRunKey(a.id), ...(forms.length ? { walk: true } : {}), ...(dr.exact ? { exact: true } : {}) };
          beginRun({ origin: 'drills', label: 'technique-assign', drillFrom: 'assign' });
          setDrillsFamily(null);
          setDrillsLevel(null);
          setDrillsKey(null);
          setDrillsNonce((n) => n + 1);
          go('drills');
          return true;
        }
      }
      // SPEC-PATH-TODAY-PRACTICE §5.1: a level assignment opens the level's page (its rung on the key page) with "The
      // assignment" as the main button — not straight into a run; a key-free level runs as before
      const key = lv ? (dr.key ?? rungKeyOf(id, drillSettingsOf(settings), undefined, bassTuningOf(settings))) : null;
      if (lv && key !== null) {
        beginRun({ origin: 'drills', label: 'technique-assign', drillFrom: 'assign' });
        setDrillsFamily(null);
        setDrillsLevel({ id, wayIn: 'teacher' });
        setDrillsKey(key);
        setDrillsGroup(lv.keys === 'minor' ? 'minor' : 'major');
        go('drills');
        return true;
      }
      if (lv) {
        beginRun({ origin: 'drills', label: 'technique-assign', drillFrom: 'assign', chartQueue: levelDrills(lv, drillSettingsOf(settings).keyOrder) });
        go('drills');
        return true;
      }
    }
    // an improvisation level's assignment opens the level's page (ImprovLevelPage, "The assignment")
    // SPEC-IMPROV-FOLD (the piano): the chart's engine take in a practice key, as homework
    if (it?.k === 'improv' && improvInDrills(s.activeCourse)) {
      beginRun({ origin: 'drills', label: 'technique-assign', drillFrom: 'assign', chartQueue: [generate(chartTakeSpec(it.n, practiceKey(it.n, 0)))] });
      go('drills');
      return true;
    }
    if (it?.k === 'improv') {
      improvInit.current = null;
      improvWorkout.current = false;
      improvLevelOpen.current = { n: it.n, wayIn: 'teacher' };
      go('improv');
      return true;
    }
    if (a.kind === 'chart' && a.ref?.startsWith('rules:')) {
      // Owner 2026-12-21 (Play-along is free play only; rules live in Drills › Improvisation): on the piano, a challenge the
      // stage engine serves runs as the stage take with the challenge's rules, handed in as a drills run (clean / takes)
      if (improvInDrills(s.activeCourse)) {
        const its = progress.drillItems ?? {};
        const kl = knownLearner(its, knownLevelsNow(its));
        const d = challengeStageTake(a.ref, { acquired: (x) => stageAcquired(its, plainStageDrill(x).itemId, plainStageDrill(x).goal.stage, kl, Date.now()), learner: kl, inputs: { midi: !!s.midiInput } });
        if (d) {
          beginRun({ origin: 'drills', label: 'technique-assign', drillFrom: 'assign', chartQueue: [d] });
          go('drills');
          return true;
        }
      }
      // not served by the stage engine (other courses; a rule the piano cannot grade, a scale not learned yet, a velocity or
      // time-feel rule without its calibration): the chart opens in
      // Play-along, free play, and the take is handed in as free play (no rule was checked)
      const c = chartOfRulesRef(a.ref, s.uiLang);
      if (c) {
        chartInit.current = c;
        go('charts');
        return true;
      }
    }
    if (a.kind === 'chart' && a.ref) {
      beginRun({ origin: 'drills', label: 'technique-assign', drillFrom: 'assign', chartQueue: [generate({ family: a.ref.includes('~stride-') ? 'accomp' : 'voicings', kind: a.ref, key: 0, hands: 'L', swing: true })] });
      go('drills');
      return true;
    }
    activeAssign.current = null;
    return false;
  };
  const openAssignment = (id: string): boolean => {
    if ((LESSON_ORDER as string[]).includes(id)) return openLesson(id as LessonId), true;
    const m = /^vocal-(modes-|harmony-|barry-|sight-|orn-)?(\d+)$/.exec(id);
    if (m) {
      const lv = (m[1] === 'modes-' ? 100 : m[1] === 'harmony-' ? 200 : m[1] === 'barry-' ? 300 : m[1] === 'sight-' ? 400 : m[1] === 'orn-' ? 500 : 0) + Number(m[2]);
      return gate(`vocal:${lv}`, () => {
        setVocalWarmup(false);
        setVocalLevel(lv);
        go('vocal');
      }), true;
    }
    if (id === 'modes') return openModes(modesLevelFor(ratingsOf(progress).modes?.n ? ratingsOf(progress).modes!.r : null)), true;
    if (id === 'wrong-notes') return openWrongNotes(1), true;
    return false;
  };
  const [wrongLevel, setWrongLevel] = useState(1);
  const openWrongNotes = (level: number) =>
    gate('wrong-notes', () => {
      setWrongLevel(level);
      openGenerated(wrongNotesLesson(level, Date.now() >>> 0), undefined, false, { key: `wrong-notes:${level}`, title: `${LESSON_TITLE_FALLBACK[s.uiLang].wrong} · ${level}` });
    });
  const openRuns = () =>
    gate('runs', () => {
      const r = ratingsOf(progress).agility;
      openGenerated(runsWorkshop(runLevelFor(r?.n ? r.r : null)), undefined, false, { key: 'runs-workshop', title: t.skillNames.agility });
    });
  // Practice a skill at the player's level: the lesson on that skill's ladder that fits their rating.
  /** SPEC-VOICE-2 §4.3.1 (SkillMap :168): Vocal on the axis's lowest open level not done yet. The offer gate of §4.4
   *  (DA's `vocalSource`, stage 4) is not built yet: the level opens through the brief gate, like a path step. */
  const practiceVocalAxis = (axis: string) => {
    const sticky = voiceStickyRefs(progress.axisRows);
    const legacy = legacyStarts(settings);
    const ref = voiceAxisPractiseRef(axis, (f) => voiceDone(f, progress, legacy, sticky), voiceKeptOpen(progress, legacy));
    setVocalWarmup(false);
    setVocalLevel(ref);
    if (ref === null) return go('vocal');
    gate(`vocal:${ref}`, () => go('vocal'));
  };
  const practiceSkill = (k: SkillId): void => {
    const rec = recommendFor(k, ratingsOf(progress), (id) => lessonMastered(progress, id));
    if (rec.kind === 'puzzle') {
      // one puzzle a week: played already, the weakest skill with an exercise of its own opens instead
      const other = progress.puzzles?.[weekId(new Date())] ? workoutSkill(ratingsOf(progress), (id) => lessonMastered(progress, id)) : null;
      return other ? practiceSkill(other) : openPuzzle();
    }
    if (rec.kind === 'runs-workshop') return openRuns();
    if (rec.kind === 'modes') return openModes(rec.level);
    if (rec.kind === 'absolute') return openAbsolute(1);
    if (rec.kind === 'topic') return openTopic(rec.topic, rec.level);
    if (rec.kind === 'perform') return gate('perform:improv', () => go('perform'));
    if (rec.kind === 'vocal') {
      setVocalWarmup(false);
      return go('vocal');
    }
    if (rec.kind === 'rhythm-game') {
      setGameKind('rhythm');
      return go('games');
    }
    openLesson(rec.lessonId);
  };

  const openLesson = (id: LessonId) => (cooled() ? undefined : gate(id, () => openLessonNow(id)));
  const lessonTitle = (id: LessonId) => (LESSON_META[id]?.title[s.uiLang] ?? id).replace(/\{[nk]\}/g, displayNote(pc('Bb'), namingFor(s.naming, s.uiLang), s.uiLang));
  const openLessonNow = (id: LessonId) => {
    void piano.unlock(); // inside the Start gesture
    setGenerated(null);
    noteOrigin();
    const key = `path:${id}`;
    const saved = loadSession(key);
    setSlot({ key, title: lessonTitle(id), resume: saved ?? undefined });
    setLessonId(id);
    setLessonKey((k) => k + 1);
    setAutoStart(true);
    enterPlay();
    onRouteApp('lesson');
    setRoute('lesson');
  };

  // Short notes after a save (a challenge beaten, a unit sealed, a lesson's bonus); never badges (SPEC-BADGES §6.2).
  const [awardToast, setAwardToast] = useState<string | null>(null);
  // ---- re-calibration after every session (docs/SPEC-PLACEMENT.md §6): the level, the path and the workout follow
  // the evidence more often than at unit boundaries ----
  const isNewBlock = useMemo(() => freshBlocks(progress), [progress]);
  const [recalOffer, setRecalOffer] = useState<{ kind: 'promote' | 'retest'; key: string; area?: DomainId } | null>(null);
  /** An answered offer (taken or not) does not come back for its week; a taken one also needs new answers (TEST_OUT_AT). */
  const snoozeRecal = (taken = false) => {
    const at = new Date().toISOString();
    if (recalOffer) updateSettings((cur) => ({ recalSnooze: { ...(cur.recalSnooze ?? {}), [recalOffer.key]: at, ...(taken && recalOffer.kind === 'promote' ? { [TEST_OUT_AT]: at } : {}) } }));
    setRecalOffer(null);
  };
  /** Appendix A: the effects below key on the real sessions, not on XP-only rows (a bonus is not a new session). */
  const realHistoryLen = realResultCount(progress.history);
  const recalSeen = useRef(0);
  useEffect(() => {
    if (!settings || route === 'lesson' || !realHistoryLen || recalSeen.current === realHistoryLen) return;
    recalSeen.current = realHistoryLen;
    const now = new Date();
    const snoozed = Object.entries(settings.recalSnooze ?? {}).filter(([, at]) => now.getTime() - Date.parse(at) < 7 * 864e5).map(([k]) => k);
    const rc = recalibration(progress.ratingEvents ?? [], ratingsOf(progress), now, PLACEMENT_ORDER, snoozed as SkillId[], { takes: lastDayTakes(progress.drillItems ?? {}), tooHard: saidTooHard(settings.planStep, courseOf(settings.activeCourse).id, progress.drillItems ?? {}, now.getTime()), offerAfter: settings.recalSnooze?.[TEST_OUT_AT] });
    // Harder than expected, or the frozen unit's skills moved ≥ 100: the current unit is rebuilt if under half done.
    const unit = pathView.units.find((u) => u.status === 'current');
    const unitSkills = unit ? [...new Set(unit.steps.map((x) => x.step.skill))] : [];
    const frozenAt = settings.pathFacts?.units?.[settings.pathFacts.units.length - 1]?.at;
    const before = frozenAt ? foldFromMemo(progress.ratingBase, (progress.ratingEvents ?? []).filter((e) => e.at <= frozenAt)) : null;
    const drift = before ? ratingDrift(before, ratingsOf(progress), unitSkills) : [];
    if (rc.demote.some((k) => unitSkills.includes(k)) || drift.length) {
      const next = unfreezeIfEarly(settings.pathFacts);
      if (next !== settings.pathFacts) updateSettings({ pathFacts: next });
    }
    if (unit && testOutLeft(unit) && rc.promote.some((k) => unitSkills.includes(k)) && !snoozed.includes('promote:' + (unit?.id ?? ''))) setRecalOffer({ kind: 'promote', key: 'promote:' + (unit?.id ?? '') });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [realHistoryLen, route]);

  // ---- the social round (SPEC-SOCIAL §8): automatic milestone posts, challenge links ----
  /** Post measured milestones (levels, standards, streaks; badges and ranks from the unlock effect) to friends. */
  const feedPost = (ev: MilestoneEvents) => {
    if (!user || !settings || !effectivePrivacy(settings.privacy, settings.birthYear).feed) return;
    // SPEC-SOCIAL §3.4: course levels as PM Level 0–8 (only a rise to 1–8 posts).
    const levels = courseLevelsOf(settings.courses ?? ['ear'], progress);
    void postMilestones({ levels, standards: learnedStandards(progress.lessons), streak: gems.streak.count }, ev);
  };
  useEffect(() => {
    if (progressReady && user) feedPost({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressReady, user, courseLevelsJson, realHistoryLen, gems.streak.count]);
  /** A "beat my score" link being played: the game key, its tier, the score to beat and who sent it. */
  const challengeRun = useRef<{ game: string; tier: DynName; score: number; from: string } | null>(null);
  const [challenge, setChallenge] = useState<OpenedChallenge | 'missing' | 'signin' | null | undefined>(undefined);
  useEffect(() => {
    // "#/c/CODE": remember it (sign-in drops the hash), then clean the address bar.
    const code = challengeFromHash(location.hash);
    if (!code) return;
    savePendingChallenge(code);
    history.replaceState(null, '', `${location.pathname}${location.search}`);
  }, []);
  useEffect(() => {
    const code = pendingChallenge();
    if (!code || !cloudConfigured) return;
    if (!user) {
      // Give the saved session a moment to come back before asking to sign in.
      const id = window.setTimeout(() => setChallenge('signin'), 2500);
      return () => window.clearTimeout(id);
    }
    void openChallenge(code).then((r) => {
      if (r !== 'missing') clearPendingChallenge();
      setChallenge(r);
    });
  }, [user]);
  // "#/f/CODE" (a friend's invite link): remember it (sign-in and onboarding drop the hash), then send the request once signed in.
  useEffect(() => {
    const code = friendFromHash(location.hash);
    if (!code) return;
    savePendingFriend(code);
    history.replaceState(null, '', `${location.pathname}${location.search}`);
  }, []);
  useEffect(() => {
    const code = pendingFriend();
    if (!code || !user || !cloudConfigured) return;
    void addFriend(code)
      .then((r) => {
        clearPendingFriend();
        setFriendFlash(r);
        try {
          sessionStorage.setItem('toneturn.friendsTab', 'friends');
        } catch {
          /* fine */
        }
        go('friends');
      })
      .catch(() => {
        /* offline: the link waits for the next sign-in */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);
  const challengeGame = (key: string | null | undefined) => (key ? Object.values(COURSE_GAMES).flat().find((g) => tierKey(g) === key) : undefined);
  const playChallenge = () => {
    const ch = challenge;
    setChallenge(undefined);
    if (!ch || typeof ch !== 'object') return;
    if (ch.kind === 'duel') {
      try {
        sessionStorage.setItem('toneturn.friendsTab', 'duels');
      } catch {
        /* fine */
      }
      return go('friends');
    }
    const route = challengeGame(ch.game);
    if (!route || ch.game == null) return go('arcade');
    challengeRun.current = { game: ch.game, tier: TIERS[Math.max(0, Math.min(TIERS.length - 1, ch.tier ?? 0))], score: ch.score ?? 0, from: ch.from };
    go(route as Route);
  };

  // ---- badges (SPEC-BADGES §2.6, §6): derived after each change, off the take path; one quiet card per session ----
  const coachQuiet = useCoachQuiet();
  const [badgeEval, setBadgeEval] = useState<BadgeEval | null>(null);
  const [badgeCard, setBadgeCard] = useState<{ badge: EarnedBadge; also: EarnedBadge[] } | null>(null);
  /** Today's workout is under way (set where the run is read, below): Today shows Continue first (owner default Q9). */
  const midWorkoutRef = useRef(false);
  // §6.1: the session end screen hosts the session's badge moment (shared with the level-up card there)
  const [sessionBadges, setSessionBadges] = useState<SessionBadges | null>(null);
  /** A promotion round's host is on screen, its end card (the result line) included (mirrored from `roundHost`, declared
   *  further down): a badge card waits until the round has ended and its result been read (owner review 2026-12-09). */
  const [roundOn, setRoundOn] = useState(false);
  // §6.1 "after a lesson's result": the lesson whose result screen is up (LessonScreen onDone)
  const [lessonResultKey, setLessonResultKey] = useState<unknown>(null);
  // the workout run's end screen is up (mirrored from `wrun`, declared further down)
  const [runEnded, setRunEnded] = useState(false);
  const [friendsTick, setFriendsTick] = useState(0);
  useEffect(() => {
    const on = () => setFriendsTick((n) => n + 1);
    window.addEventListener(FRIENDS_SINCE_EVENT, on);
    return () => window.removeEventListener(FRIENDS_SINCE_EVENT, on);
  }, []);
  // review S3: time-driven badge facts (a closed month, the streak record) are checked again when the app comes back
  // into view — once per opening, never in a loop
  const [badgeWake, setBadgeWake] = useState(0);
  useEffect(() => {
    const on = () => document.visibilityState === 'visible' && setBadgeWake((n) => n + 1);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  useEffect(() => {
    if (!settings || !progressReady) return;
    loadBadgeLookups(progress.drillItems);
    const run = () => {
      const origin = takeBadgeOrigin();
      const social = friendsSinceOf(user?.id);
      const now = new Date();
      let newly: EarnedBadge[] = [];
      let ev: BadgeEval | null = null;
      let wrote = false;
      let first = false;
      const facts: string[] = [];
      void store
        .updateProgress((p) => {
          // §2.7: the one-time local migration (implied maps, first facts fill, item-date backfill); silent
          const mig = migrateBadges(p, now);
          const migrated = mig.progress !== p;
          if (migrated) facts.push(...mig.facts);
          p = mig.progress;
          const e = evaluateBadges(p, settings, social, now);
          ev = e;
          first = migrated || !Object.keys(readLog(p.badges)).length;
          const r = badgeLogAfter(p.badges, e);
          newly = r.newly;
          // §2.3: closed months (chalwon:<m>, dated <m>-01, never before the cutoff) and the longest streak (streakBest)
          const writes = e.closedMonths.map((m) => ({ key: `chalwon:${m.month}`, v: m.tier, at: maxIso(`${m.month}-01T00:00:00.000Z`, PROGRESS_CUTOFF) }));
          const ls = e.records.longestStreak;
          if (ls) writes.push({ key: 'streakBest', v: ls.n, at: maxIso(ls.at, PROGRESS_CUTOFF) });
          const f = withFacts(p.badgeFacts, writes);
          facts.push(...f.changed);
          if (r.log === p.badges && f.facts === p.badgeFacts && !migrated) return p;
          wrote = true;
          return { ...p, badges: r.log, badgeFacts: f.facts };
        })
        .then((stored) => {
          if (ev) setBadgeEval(ev);
          // Owner 2026-12-04 ("everything in the piece coach is laggy, as if something weighs on the app"): the store
          // reads progress fresh from IndexedDB (a new object every time), so this identity test was always true — every
          // badge pass set the progress, which re-ran this effect on the next idle moment, rebuilding the learning path
          // (~110 ms) each time: an endless loop of long tasks under every screen. Only a real write updates it now.
          if (wrote) setProgress(stored);
          if (facts.length) queueFacts(stored.badgeFacts, facts);
          const keys = newly.map((x) => x.key);
          // §2.7 point 4: the first derivation is silent (no card, no line), and its keys are seen
          if (first) return markBadgesSeen(keys);
          if (origin !== 'local' || !newly.length) return;
          const evid = badgeEvidence();
          const cand = newly.filter((x) => x.ev && evid.has(x.ev)).map((x) => x.key);
          if (cand.length) setBadgeCards([...new Set([...badgeCards(), ...cand])]);
        });
    };
    const w = window as Window & { requestIdleCallback?: (f: () => void) => number; cancelIdleCallback?: (n: number) => void };
    const idle = !!w.requestIdleCallback;
    const id = idle ? w.requestIdleCallback!(run) : window.setTimeout(run, 0);
    return () => {
      if (idle && w.cancelIdleCallback) w.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, settings?.purchases, settings?.pathFacts, settings?.lickBook, settings?.courseStart, user?.id, friendsTick, badgeWake, progressReady]);
  // §6.1 / §6.2: the card shows at the moment it is earned — the session end screen, a lesson's result, or a
  // non-practice screen after a save — never mid-run; one per practice session (else one per local day)
  const sessionEnded = route === 'workoutrun' && runEnded;
  const lessonResult = route === 'lesson' && lessonResultKey !== null && lessonResultKey === lessonKey;
  useEffect(() => {
    if (!settings || badgeCard || coachQuiet || !badgeEval || roundOn) return;
    // §12.6: the clean view empties the card queue and shows nothing
    if (settings.cleanView) {
      if (badgeQueue(user?.id).length) setBadgeQueue(user?.id, []);
      return;
    }
    const host = badgeHostAt(route, { sessionEnd: sessionEnded, lessonResult });
    if (!host) return;
    // (a workout under way: the card waits — it is kept for the end screen or a later calm screen)
    if (host !== 'session' && midWorkoutRef.current) return;
    const now = new Date();
    const cands = badgeCards();
    const queue = queueLive(badgeQueue(user?.id), now);
    // §12.6: the queue shows only at the end of practice (a session end, a lesson's result) with no candidate of its own
    if (!cands.length && !(queue.length && (host === 'session' || route === 'lesson'))) return;
    const budget = `${progress.sessionEnd?.id ?? localDay(now)}`;
    try {
      if (localStorage.getItem('toneturn.badgeCardBudget') === budget) return;
    } catch {
      /* private mode */
    }
    const ev = badgeEval;
    const of = (k: string) => ev.earned.find((x) => x.key === k);
    const earned = cands.map(of).filter((x): x is EarnedBadge => !!x);
    const queued = queue.map((e) => of(e.key)).filter((x): x is EarnedBadge => !!x);
    const pick = pickCard(earned, queued);
    setBadgeCards([]);
    if (!pick) return;
    try {
      localStorage.setItem('toneturn.badgeCardBudget', budget);
    } catch {
      /* ignore */
    }
    const shown = [pick.badge, ...pick.also];
    // §12.6: the leftovers wait in the queue; a queued card leaves it once shown (a session end: when it is shown there)
    if (pick.from === 'own') setBadgeQueue(user?.id, queueAfter(queue, { cands: earned, shown, earned: ev.earned }, now));
    else if (host !== 'session') setBadgeQueue(user?.id, queueWithout(queue, shown.map((x) => x.key)));
    if (host === 'session') setSessionBadges({ badge: pick.badge, also: pick.also, more: pick.from === 'own' ? Math.max(0, earned.filter((x) => x.def.family !== 'G').length - 1 - pick.also.length) : 0, ...(pick.from === 'queue' ? { queued: true as const } : {}) });
    else setBadgeCard({ badge: pick.badge, also: pick.also });
    // §6.5: only P tiers III–IV and K summits are posted (feedWorthyBadge); a queued moment was earned earlier
    if (pick.from === 'own') feedPost({ badges: shown.map((x) => ({ def: x.def, inst: x.inst, tier: x.of > 1 ? x.tier : null })) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, badgeEval, coachQuiet, sessionEnded, lessonResult, roundOn]);
  // SPEC-PRACTICE-SESSION §11.4: the weekly goal (+100) and four full weeks (+200) also when reached outside a session
  useEffect(() => {
    if (route !== 'home' || !settings) return;
    const offered = weeklyBonuses(momentumNow.weeks, momentumNow.goals).filter((b): b is Bonus => !!b && !(progress.paidBonuses ?? []).some((x) => x.key === b.key));
    if (offered.length) void store.payBonuses(offered, settings.activeCourse).then((r) => r.now.length && setProgress(r.progress));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, momentumNow]);
  useEffect(() => {
    if (!awardToast) return;
    const id = window.setTimeout(() => setAwardToast(null), 4500);
    return () => window.clearTimeout(id);
  }, [awardToast]);

  // ---- the learning path (spec AF) ----
  const pathView = usePathView(s, progress);
  // SPEC-LEVEL-TEST §6.3: every ✓ the active course's path shows is kept in the durable ticked rows
  useTickWriter(s.activeCourse ?? 'ear', pathView, progress, (f) => store.updateProgress(f), setProgress);
  // A unit becomes current → frozen as a fact (P9).
  useEffect(() => {
    const f = pathView.freeze;
    if (!f || !settings) return;
    const units = settings.pathFacts?.units ?? [];
    if (units.some((u) => u.id === f.id)) return;
    updateSettings({ pathFacts: { ...(settings.pathFacts ?? {}), units: [...units, { ...f, at: new Date().toISOString() }] } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathView.freeze ? pathView.freeze.id + pathView.freeze.steps.join() : '']);
  // SPEC-PATH-ROLE §8: opened vs mastered — the live keys and the silver refresh on every step.
  const { view: mview, ctx: mctx } = useMasteryView(pathView, s, progress);
  const unitName = (u: PathUnit) => String(u.no ?? u.n);
  const leadsLine = leadsTo(mview, mctx.facts, unitName)?.[s.uiLang] ?? null;
  // A unit sealed for the first time (every step at 5★, the checkpoint passed): bonus XP (it counts in the league),
  // the badge counter, a short note. Once per unit (facts.sealed).
  useEffect(() => {
    if (!settings || !progressReady) return;
    const facts = settings.pathFacts ?? {};
    const newly = mview.units.filter((u) => u.status !== 'projected' && !facts.sealed?.[u.id] && unitMastery(u, mctx.facts).sealed);
    if (!newly.length) return;
    const at = new Date().toISOString();
    updateSettings({ pathFacts: { ...facts, sealed: { ...(facts.sealed ?? {}), ...Object.fromEntries(newly.map((u) => [u.id, at])) } } });
    void store
      .recordCompletion({ lessonId: 'unit-mastered', lessonVersion: 1, sessionId: `unit-mastered-${shortHash(newly.map((u) => u.id).join('-'))}-${Date.now()}`, completedAt: at, firstTry: newly.length, total: newly.length, xp: UNIT_MASTERY_XP * newly.length, missed: [], items: [], ...(settings.activeCourse ? { course: settings.activeCourse } : {}) })
      .then(() => store.updateProgress((q) => ({ ...q, counts: bumpCount(q.counts, 'unitsMastered', newly.length) })).then(setProgress));
    setAwardToast(settings.uiLang === 'en' ? `Unit ${unitName(newly[0])} sealed · +${UNIT_MASTERY_XP * newly.length} XP` : `יחידה ${unitName(newly[0])} נחתמה · ‎+${UNIT_MASTERY_XP * newly.length} XP`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mview, progressReady]);
  const [checkTechWaiting, setCheckTechWaiting] = useState(false);
  const startCheckTech = () => {
    const ct = checkTech.current;
    if (!ct) return go('path');
    setCheckTechWaiting(false);
    beginRun({ origin: 'drills', label: 'checkpoint-tech', drillFrom: 'check', chartQueue: ct.drills, stepId: ct.id });
    go('drills');
  };
  /** The `after` marker: the last real session (XP-only rows skipped, Appendix A). */
  const lastSession = () => lastRealResult(progress.history)?.sessionId ?? null;
  /** The brief before a topic exercise (owner, 2026-11-07); automated test runs skip it unless ?brief. */
  const briefFor = (topic: string, level: number, extra: Partial<Brief> = {}): Brief | undefined => {
    const T = TOPIC_GEN[topic];
    const automated = SIMULATED || params.has('unlock') || (typeof navigator !== 'undefined' && navigator.webdriver);
    if (!T || (automated && !params.has('brief'))) return undefined;
    return { kicker: `${shortName(topic, T.title, s.uiLang)} ${level}`, title: T.title[s.uiLang], about: T.levels[level - 1]?.[s.uiLang] ?? '', topic, ...extra };
  };
  /** Progress on a tab: the Skill Map (after a level test, "See my Skill Map"), Over time (Today's weekly ring). */
  const openProgressTab = (tab: 'overview' | 'skills' | 'time' | 'badges') => {
    try {
      sessionStorage.setItem('toneturn.progressTab', tab);
    } catch {
      /* private mode */
    }
    go('skills');
  };
  const openSkillMap = () => openProgressTab('skills');
  /** DA §10: the week strip's plan sheet → that area's row on the Skill Map (opened and scrolled to). */
  const openSkillArea = (area: string | null) => {
    try {
      if (area) sessionStorage.setItem('toneturn.skillArea', area);
    } catch {
      /* private mode: the map opens at its top */
    }
    openProgressTab('skills');
  };
  /** The path step opened last (the recap's "Next step" skips it even before its stars are saved). */
  const lastStepId = useRef<string | null>(null);
  /** A step opened from the path screen (or its recap's "Next step") — not from the workout. */
  // SKILLS-FIX §1.5 rules 1, 5: the path's next step opens with the round; a game or a checkpoint (a test) comes first
  const openFromPath = (x: UnitStep, unit: PathUnit, mode: 'step' | 'practice') => roundFirst(x.step.kind === 'game' ? 'game' : x.step.kind === 'check' ? 'level-test' : 'path', () => openFromPathNow(x, unit, mode));
  const openFromPathNow = (x: UnitStep, unit: PathUnit, mode: 'step' | 'practice') => {
    // The unit opener (owner 2026-11-18): the first entry into a unit plays it in place of the first screen.
    const c: CourseId = s.activeCourse ?? 'ear';
    if (mode === 'step' && openersOn && unitOpenerDue(s.openers, c, unit)) {
      updateSettings({ openers: markUnitOpener(s.openers, c, unit.id, new Date().toISOString()) });
      setOpener({
        spec: unitOpenerSpec(unit, false),
        then: () => {
          openerReplaces.current = true;
          openFrom.current.path = true;
          workoutPending.current = null;
          openPathStep(x, unit, mode);
          openerReplaces.current = false;
        },
      });
      return;
    }
    openFrom.current.path = true;
    workoutPending.current = null;
    openPathStep(x, unit, mode);
  };
  /** The unit opener's facts: the unit's number and theme, its real steps (road names and symbols), its families. */
  const unitOpenerSpec = (unit: PathUnit, replay: boolean): OpenerSpec => {
    const steps = unit.steps.filter((y) => !y.step.bonus);
    const fams = new Map<string, { title: string; glyph: ReturnType<typeof stepGlyphOf> }>();
    for (const y of steps) if (y.step.ladder && !fams.has(y.step.ladder.family)) fams.set(y.step.ladder.family, { title: y.step.title[s.uiLang].split(' · ')[0], glyph: stepGlyphOf(y.step) });
    return {
      kind: 'unit',
      course: s.activeCourse ?? 'ear',
      unitId: unit.id,
      no: unit.no ?? unit.n,
      theme: unitThemeOf(s.activeCourse ?? 'ear', unit.theme, steps.map((y) => y.step), THEMES),
      section: unit.section,
      top: topUnitOf(s.activeCourse ?? 'ear', steps.flatMap((y) => (y.step.ladder ? [y.step.ladder.ref] : []))),
      steps: steps.map((y) => ({ title: nodeTitle(y.step, s, s.uiLang), step: y.step, glyph: stepGlyphOf(y.step) })),
      families: [...fams.values()],
      replay,
    };
  };
  /** The recap's "Next step" (0.68.1, owner): the next open step of the current unit, through the normal opener. */
  const openNextStep = () => {
    const nx = nextForBlock({ id: 'next', target: { kind: 'path' }, minutes: 1 }, pathView, new Set(lastStepId.current ? [lastStepId.current] : []));
    if (nx && 'step' in nx) {
      const unit = pathView.units.find((u) => u.id === nx.unitId);
      if (unit && stepOpens(nx.step.step)) return openFromPath(nx.step, unit, 'step');
    }
    go('path');
  };
  const openPathStep = (x: UnitStep, unit: PathUnit, mode: 'step' | 'practice') => {
    const step = x.step;
    pathSheetFor.current = null;
    // a new step: the last one's leftovers go (openPathStep's own nulls, §4.2.1)
    endRun();
    const ps: PStep = { id: step.id, kind: step.kind, after: lastSession(), ...(step.kind === 'game' && step.tier ? { tier: step.tier } : {}) };
    pendingStep.current = ps;
    lastStepId.current = step.id;
    const title = stepTitle(step, s, s.uiLang);
    const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
    if (step.kind === 'lesson' && step.lesson) return mustAskVoice() ? setConsentThen(() => () => openLesson(step.lesson!)) : openLesson(step.lesson);
    if (step.kind === 'review') {
      pendingStep.current = null;
      return openReview();
    }
    if (step.kind === 'check') {
      // SPEC-PATH-ROLE §4: the questions (when the unit has ≥ 2 question steps), then the technique part — the unit's
      // technique levels in 4 random keys (2 in a short unit) at the target tempo.
      const parts = checkpointParts(unit);
      const tech = parts.tech.length && settings ? checkpointTech(unit, drillSettingsOf(settings).keyOrder, seed) : null;
      checkTech.current = tech && tech.drills.length ? { id: step.id, drills: tech.drills, steps: Object.keys(tech.keys), t0: new Date().toISOString(), qStars: parts.questions.length ? null : 3, clean: new Set() } : null;
      setCheckTechWaiting(false);
      if (parts.questions.length) return openGenerated(checkpointSession(unit, seed), undefined, false, { key: pathStepKey(s.activeCourse ?? 'ear', step.id), title });
      pendingStep.current = null;
      if (checkTech.current) return startCheckTech();
      return go('path');
    }
    // 0.61 (owner): a technique level runs its items not yet clean as a drill queue; a vocal level opens the Vocal screen on it.
    if (step.kind === 'tech' && step.ladder && settings && progress) {
      // §3.3: the step = opening the rung in the key of the week (that key's open items lead the queue)
      const inst = drillSettingsOf(settings).instrument ?? 'piano';
      // a minor week (T2+) passes its group too: a major level leads with the relative major (the key page the step's
      // "full practice" opens, itemRoutes.rungKeyOf), a minor level with the week's minor key
      const q = techQueue(step.ladder.ref, progress.drillItems ?? {}, drillSettingsOf(settings).keyOrder, 5, inst === 'drums' ? null : weekKeyForLevel(dayKeyIfKept(inst), techLevel(step.ladder.ref)?.keys === 'minor'));
      // SPEC-LESSONS-PASS R1 / R3: the level's lesson before its first take is the run's own (DrillRun's session start,
      // engine/drills/firstTakeLesson.ts), as for every other way into a technique run; a gate closed by Back leaves the run.
      pendingStep.current = ps;
      beginRun({ origin: 'drills', label: step.id, drillFrom: 'path', chartQueue: q, pathTech: { x, channel: stepChannelOf(step) }, stepId: step.id });
      return go('drills');
    }
    if (step.kind === 'vocal' && step.ladder) {
      toolFrom.current = 'path';
      setVocalWarmup(false);
      setVocalLevel(Number(step.ladder.ref));
      // The vocal level's lesson (lessonFor: its own `teaches`, else carried forward in its family) opens the first time.
      return gate(x.state === 'placed' ? null : `vocal:${step.ladder.ref}`, () => go('vocal'));
    }
    // A game inside the unit (0.38): its result is recorded as the step's stars when the game ends.
    if (step.kind === 'game' && step.game) {
      // PIANO_JAZZ P2: a repertoire step opens the item's page; its stars come from the item's measured result.
      if (step.game === 'repertoire' && step.rep) {
        pendingStep.current = null;
        // Phase 3 (SPEC-PATH-TODAY-PRACTICE §2): the piece's one page, reached from the path — "Continue the step" and
        // "The full practice of the step". A jazz standard (rep:jazz:…) keeps its own collection in the key.
        return openRep({ piece: pieceKey({ kind: 'rep', course: step.rep.course, id: step.rep.id }), from: 'path' });
      }
      if (step.game === 'drills') beginRun({ origin: 'drills', label: 'technique', drillFrom: 'path', stepId: step.id });
      // Licks / transcription steps open on their level; the screen reports the step's stars when the player leaves.
      // (A bonus step with game 'transcribe' is the Transcription Race, not the coach.)
      if ((step.game === 'licks' || step.game === 'transcribe') && !step.bonus) {
        const tx = step.game === 'transcribe';
        beginRun({ origin: tx ? 'transcribe-coach' : 'drills', label: tx ? 'transcribe' : 'licks', measuredStep: { id: step.id, level: step.level ?? 1 }, stepId: step.id });
      }
      // owner 2026-12-19: a lick step opens Drills › Improvisation › Vocabulary on its level
      if (step.game === 'licks') return openVocab(step.bonus ? {} : { pathLevel: step.level ?? 1, wayIn: 'path' });
      return go((step.game === 'transcribe' && !step.bonus ? 'transcribe-coach' : step.game) as Route);
    }
    // SPEC-LEVEL-TEST §6.2: a placed step opens its quick check (`pquick`, built fitted, the seed from the step's own
    // `pquick` count: the label the path showed); with none possible it opens its step session
    const qc = mode !== 'practice' && x.state === 'placed' ? quickCheckLesson(step, quickCheckSeed(step.id, progress.pquickCount?.[step.id] ?? 0), s.voiceRange) : null;
    const how = mode === 'practice' ? 'step' : qc ? 'pquick' : x.probe ? 'probe' : x.state === 'quick' ? 'quick' : 'step';
    const def = qc ?? stepSession(step, seed, how === 'pquick' ? 'quick' : how);
    // each mode saves under its own key, built from the tick key (a unit-scoped step's names its course)
    if (def) return gate(x.state === 'placed' ? null : step.level !== undefined ? `topic:${step.topic}:${step.level}` : `topic:${step.topic}`, () => openGenerated(def, undefined, false, { rebuild: (sd) => (qc ? def : stepSession(step, sd, how === 'pquick' ? 'quick' : how)) ?? def, key: pathStepKey(s.activeCourse ?? 'ear', step.id, how), title, sessionId: stepSessionId(how, step.id), brief: step.topic ? briefFor(step.topic, step.level ?? 1, { ...(x.state === 'tested' ? { keepStep: step.id } : {}), level: step.level ?? 1, pathStep: step.id }) : undefined }));
    // A step that can't build a session (0.68.1): never a dead tap — practice its skill instead.
    pendingStep.current = null;
    practiceSkill(step.skill);
  };
  const openTestOut = (unit: PathUnit) => {
    if (!testOutLeft(unit)) return;
    const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
    const { def, steps } = testOutSession(unit, seed);
    pendingStep.current = { id: `testout:${unit.id}`, kind: 'check', after: lastSession(), testOut: steps };
    openGenerated(def, undefined, false, { key: `testout:${unit.id}`, title: s.uiLang === 'en' ? 'Test out' : 'מבחן מעבר' });
  };
  /** BUILD-PLAN phase 2: the workout's technique block opens today's matrix cells (the same plan as the technique screen). */
  const drillToday = useRef(false);
  /** SPEC-PRACTICE-SESSION §12: a workout block's coach run (a key ladder, an exercise through the keys, an item and its
   *  keys, a family, the warm-up), as long as the block. */
  const coachInit = useRef<{ fam: FamilyDef; minutes: number; walk?: boolean; gate?: true; /** The step the run opens on (a dose: the last of its levels, dailyPlan.ts familyStepNow). */ startStep?: string; resumeKey?: string } | null>(null);
  /** A new run inside the technique screen (it is already open: "Practise this" from a key page) remounts it. */
  const [drillsNonce, setDrillsNonce] = useState(0);
  // back from a session: the screen it was opened on, at the place it stood (its lists fill in over a few frames). A touch
  // or a wheel of the player's own ends it.
  useEffect(() => {
    const at = placeY.current;
    if (!at || at.route !== route) return;
    placeY.current = null;
    let id = 0;
    const t0 = performance.now();
    const step = () => {
      if (Math.abs(window.scrollY - at.y) > 1) window.scrollTo(0, at.y);
      if (performance.now() - t0 < 2500) id = requestAnimationFrame(step);
    };
    const stop = () => cancelAnimationFrame(id);
    step();
    const own = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    for (const e of own) addEventListener(e, stop, { passive: true, once: true }); // typing-ok: not a shortcut (stops the scroll)
    return () => {
      stop();
      for (const e of own) removeEventListener(e, stop);
    };
  }, [route, drillsNonce]);
  /** §12: the key a key focus improvises in (null: the key of the week). */
  const improvKeyNext = useRef<number | null>(null);
  /** Drill item writes in order (a take, then the coach's ceiling on it — never one overwriting the other). */
  const drillWrites = useRef<Promise<unknown>>(Promise.resolve());
  /** The daily length (minutes): the round planner's session length (a second round only from ROUND2_MIN). */
  const baseMinutesRef = useRef(20);
  /** SPEC-DIAGNOSTIC-FEEDBACK §5.3 / §5.5: a void (the intended item's marks), a sounding without a take, the looked mark —
   *  in order with the drill writes; never a result, XP or a take count (V15). */
  const diagOp = (op: import('./diagFast').DiagOp) =>
    void (drillWrites.current = drillWrites.current
      .then(() => (op.k === 'void' ? store.recordVoid(op.id, op.at) : op.k === 'sound' ? store.markSound(op.ids, op.at) : store.markLooked(op.id, op.at)))
      .then(setProgress)
      .catch(() => {}));
  /** Leaving the licks / transcription screens: one result for the session (streak, XP per course), the path step's stars. */
  const leaveMeasured = (kind: 'licks' | 'transcribe', stars: number | null) => {
    // TV §4.2.1: an own exit — detach once, record the measured stars, credit only the workout (creditWorkout)
    const { run, step } = detach();
    const ms = run?.measuredStep ?? null;
    vocabOpen.current = null;
    const done = techResult(run?.label ?? kind, 0, 0, run);
    const credited = !!ms && stars !== null && stars > 0;
    if (ms && credited && settings) updateSettings({ pathFacts: recordStep(settings.pathFacts ?? {}, ms.id, stars, new Date().toISOString()) });
    if (done) void done.then((p) => (setProgress(p), ms ? creditWorkoutApp(p, step, credited) : undefined));
    if (ms) {
      const to = workoutPending.current ? 'workoutrun' : 'path';
      // §3.1: the step's closing sheet ("The step is open … Keep practising now"), only on the path
      if (credited && to === 'path') pathSheetFor.current = ms.id;
      return go(to);
    }
    // IA 2026-12-07 / owner 2026-12-19: the licks and the ear steps are Drills content, so their Back returns to Drills
    if (kind === 'licks' && !workoutPending.current) {
      setDrillsNonce((n) => n + 1);
      return go('drills');
    }
    go(workoutPending.current ? 'workoutrun' : 'drills');
  };
  /** SPEC-LICKS-IN-IMPROV (phase 4): the lick pool, today's lick and the usage log for Improvise; a take's uses are booked
   *  (the log; a passed review for a lick closed in a key) and their XP is one result (XP, league, course share). */
  /** PM §15.2 E3 (Q-OG-6): the course-start taste card is a labelled sample when one of its catalogue picks is beyond the gate. */
  const tasteIsBeyond = (): boolean => {
    if (!cStart?.report) return false;
    const tdef = tasteFor(activeC, cStart.report, tasteJazz(activeC), entryTrack(activeC));
    return tdef.run.kind === 'drills' && tasteBeyond(tdef.run.picks, drillSettingsOf(s).instrument ?? 'piano', progress.drillItems ?? {});
  };
  const vocabCtx = (): VocabCtx => {
    const items = progress.drillItems ?? {};
    // the licks and the practised approach cells (found by their pattern); clean = within the improvisation tier's timing
    const pool = vocabPool(items, s.lickBook);
    const improvTier = rbiTier(s.activeCourse === 'keys' || s.activeCourse === 'guitar' || s.activeCourse === 'bass' ? matrixTierOf(s, drillSettingsOf(s), items, startsNow()) : 1, s.rotationTier);
    return {
      pool,
      // SPEC-STYLE-FOCUS §4: today's lick prefers the focus styles (THE weight; an untagged lick is jazz)
      // PM §15.4 licks.today (Q-OG-5): library licks under the ceiling (today's tier) and past their lick-step edges; own
      // captured licks exempt from the ceiling
      today: todaysLick(pool.filter((l) => l.cell || lickOffered(l, undefined, drillSettingsOf(s).instrument ?? 'piano', items, 'licks.today', s.activeCourse === 'keys' || s.activeCourse === 'guitar' || s.activeCourse === 'bass' ? matrixTierOf(s, drillSettingsOf(s), items, startsNow()) : undefined)), s.lickBook, items, new Date(), (l) => styleWeight(s, (s.activeCourse ?? 'keys') as CourseId, l.style ?? 'jazz', localDay(new Date()))),
      log: s.lickBook?.uses,
      closed: Object.fromEntries(pool.map((l) => [l.id, closedKeys(items, l.id)])),
      tol: lickTimingTol(improvTier),
      onUses: (uses, xp) => {
        updateSettings({ lickBook: bookUses(s.lickBook, uses, items, (b, id) => ({ ...b, review: { ...(b.review ?? {}), [id]: reviewAfter(b.review?.[id], true) } })) });
        if (xp > 0) void store.recordCompletion({ lessonId: 'improv-vocab', lessonVersion: 1, sessionId: uses[0]?.session ?? `vocab-${Date.now()}`, completedAt: new Date().toISOString(), firstTry: uses.length, total: uses.length, xp, missed: [], items: [], course: (s.activeCourse ?? 'keys') as CourseId }).then(setProgress);
      },
    };
  };
  /** SPEC-EAR-AND-READING §5: a take in a channel counts toward this week's measured balance (every place). */
  const noteChannel = (ch: Channel | null, takes = 1) => {
    if (!ch || !settings) return;
    updateSettings({ channelWeek: noteChannelWeek(settings.channelWeek, ch, localDay(new Date()), takes) });
  };
  /** SPEC-EAR-AND-READING §5: a take's XP by its channel (the weaker channel more, memory a small extra) — drills,
   *  Improvise, Charts and pieces alike. */
  const xpOfChannel = (xp: number, ch: Channel | null, clean: boolean): number => {
    const items = progress?.drillItems ?? {};
    const c = courseOfInstrument(settings ? drillSettingsOf(settings).instrument : undefined);
    return channelXp(xp, ch, profileOf(items, settings?.channelSelf?.[c], courseFamilies(c)), clean);
  };
  /** One Improvise result (a studio take, a chart take, a check take) booked as one rated completion: its XP by channel, the
   *  rating, the league and the course share. The one place the three callers book it. */
  const bookImprovResult = (t: ImprovTake, lessonId: string, ch: Channel, course: CourseId): void => {
    const e = t.event;
    void store.recordCompletion({ lessonId, lessonVersion: 1, sessionId: e.id, completedAt: e.at, firstTry: e.correct ? 1 : 0, total: 1, xp: xpOfChannel(t.xp, ch, e.correct), missed: [], items: [{ id: e.id, skill: e.skill, difficulty: e.difficulty, correct: e.correct, tag: t.kind, score: e.score, tags: e.tags }], course }).then(setProgress);
  };
  /** A take's facts (Drills.tsx TakeInfo): the verdict, plus what only the drill knows for the stretch band. */
  type TakeM = { chart?: ChartTakeFacts; verdict: string; hands: string; cv: number | null; /** SPEC-XP §1.8: notes right ÷ graded, notes graded, the take's beats. */ acc?: number; graded?: number; beats?: number; improvLine?: ImprovLine; bpm?: number; stage?: 'rubato' | 'slow' | 'tempo'; status?: ItemStatus; tier?: number; easy?: boolean; test?: boolean; comp?: TakeComponents };
  /** SPEC-PRACTICE-SESSION §11.3: today's takes per item (the daily cap), ahead of the stored copy (writes are async). */
  const takeCounts = useRef<TakeCounts | undefined>(undefined);
  /** §11.3: easy takes in a row on one item (the 4th is comfort). */
  const easyRun = useRef<{ id: string; n: number }>({ id: '', n: 0 });
  /** §5: what this sitting closed (exercises at target tempo, keys filled), named for the end screen. */
  const sessionWins = useRef<{ day: string; closed: T2[]; keys: T2[] }>({ day: '', closed: [], keys: [] });
  /**
   * §11.3: a drill take's stretch band — from the item before the take (status, clean best, last clean tempo, target,
   * due), the tiers, the easy-take run, how often its key was played and the weaker channel (which no longer pays its own
   * ×1.5 on top: it is one of the band's rules).
   */
  const bandOfTake = (st: ItemState, m: TakeM | undefined, ch: Channel | null): TakeBand => {
    const items = progress?.drillItems ?? {};
    const prev = items[st.itemId];
    const day = localDay(new Date());
    const target = st.targetBpm ?? prev?.targetBpm ?? 0;
    const status = m?.status ?? (prev?.takes ? (target > 0 ? itemStatus(prev, 0, target) : 'learning') : 'new');
    const clean = m?.verdict === 'clean';
    const lastClean = prev?.history?.[prev.history.length - 1]?.bpm ?? 0;
    const takeBpm = m?.bpm ?? (clean ? (st.history?.[st.history.length - 1]?.bpm ?? st.cleanBpm) : st.goalBpm);
    const due = status === 'closed' && target > 0 && !!prev && cellDue([{ itemId: st.itemId, target }], items, prev.last) <= day;
    // the easy-take run on this item (the coach's flag)
    easyRun.current = m?.easy ? { id: st.itemId, n: easyRun.current.id === st.itemId ? easyRun.current.n + 1 : 1 } : { id: st.itemId, n: 0 };
    // the key: practice days with a take in it (any exercise), and closed when every played item in it is closed
    const inKey = Object.values(items).filter((x) => !!x && x.key === st.key && x.takes > 0);
    const keyDays = new Set<string>();
    for (const x of inKey) for (const h of [...(x.history ?? []), ...(x.passLog ?? [])]) keyDays.add(localDayOf(h.at));
    const keyClosed = inKey.length > 0 && inKey.every((x) => (x.targetBpm ?? 0) > 0 && itemStatus(x, 0, x.targetBpm!) === 'closed');
    // the weaker channel (ear / reading) against the player's profile
    const chCourse = courseOfInstrument(settings ? drillSettingsOf(settings).instrument : undefined);
    const prof = profileOf(items, settings?.channelSelf?.[chCourse], courseFamilies(chCourse));
    const g = ch ? channelGroup(ch) : null;
    const weakerChannel = !!g && g !== 'memory' && prof.ear !== null && prof.reading !== null && Math.abs(prof.ear - prof.reading) > 0.05 && g !== strongOf(prof);
    const instr = s.activeCourse === 'keys' || s.activeCourse === 'guitar' || s.activeCourse === 'bass';
    let playerTier: number | undefined;
    if (instr && m?.tier !== undefined) {
      try {
        playerTier = matrixTierOf(s, drillSettingsOf(s), items, startsNow());
      } catch {
        playerTier = undefined;
      }
    }
    const weakerArea = takeWeakerArea(items, day);
    return takeBand({ status, clean, takeBpm, bestBpm: prev?.cleanBpm ?? 0, prevCleanBpm: lastClean, ...(target > 0 ? { targetBpm: target } : {}), due, ...(m?.tier !== undefined ? { itemTier: m.tier } : {}), ...(playerTier !== undefined ? { playerTier } : {}), easyRun: easyRun.current.n, keySessions: keyDays.size, keyClosed, weakerChannel, weakerArea, ...(m?.stage ? { stage: m.stage } : {}) });
  };
  /**
   * §11.5: the take is in the instrument course's weakest area (technique / improvisation, by closeness to target) and
   * that area already got more than its planned share of the last 7 days' minutes. The area is the screen's kind (drills
   * and licks: technique; improvising and the pieces coach: improvisation), else the running workout block's.
   */
  const takeWeakerArea = (items: Record<string, ItemState>, day: string): boolean => {
    const cid = (s.activeCourse ?? 'ear') as CourseId;
    if (cid !== 'keys' && cid !== 'guitar' && cid !== 'bass' && cid !== 'drums') return false;
    try {
      const r = wrunRef.current;
      const bk = r && r.day === day && !r.finished ? r.blocks[r.at]?.target.kind : undefined;
      const area = instrumentAreaOfKind(kindOfRoute(route)) ?? (bk === 'keys' || bk === 'rubato' ? 'tech' : bk === 'improv' ? 'improv' : null);
      if (!area) return false;
      const tier = cid === 'drums' ? undefined : matrixTierOf(s, drillSettingsOf(s), items, startsNow());
      const techShare = (tier ?? 2) <= 1 ? DAY_SHARES.techBeginner : DAY_SHARES.tech;
      const a = instrumentAreaStretch(closeness(items, day, improvCloseOf(improvAreaOf(cid, progress))), weekAreaMinutes(loadLedger(), day, cid, true), techShare);
      return takeInWeakerArea(a, area);
    } catch {
      return false;
    }
  };
  /**
   * Every drill take (technique, licks, songs, the transcription coach, Encore): its channel is the one its item's tally
   * moved — counted in the week's balance — and its XP is base × the stretch band × the daily cap (§11.3; +10 % on
   * stretch the week after a Momentum ≥ 80), memory a small extra. The session result counts the same XP. Then the take
   * is saved and its bonuses paid (a tempo record, a cell or a key closed: §11.4). Returns the band (its line).
   */
  /** The XP the level test's takes earned (paid take by take; the test's row carries it to the server's league). */
  const testXp = useRef(0);
  /**
   * SPEC-XP §1.8: the take booked through the one XP writer (storage/xpShadow bookTake) — in shadow while the switch is
   * off (kept beside the old XP, stamped on the take's detail row), the take's XP once it is on. The play part of the
   * take's time (takeClock), its notes, accuracy and band; the slow-tempo / rubato caps (§1.2); the item's repeat key.
   */
  const xpOfTake = (st: ItemState, m: TakeM | undefined, prev: ItemState | undefined, band: TakeBand['band'], old: number, module: string): XpResult | undefined => {
    try {
      const playMs = lastTakePlayMs() ?? Math.max(0, (st.activeMs ?? 0) - (prev?.activeMs ?? 0));
      const graded = m?.graded ?? MIN_GRADED;
      const working = prev?.cleanBpm || m?.bpm || 0;
      const capMs = m?.stage === 'rubato' ? untimedCapMs(graded) : m?.beats ? slowCapMs(m.beats, working) : undefined;
      return bookXpTake({ playMs, verdict: m?.verdict, acc: m?.acc ?? null, graded, ended: true, band, key: repeatKey({ kind: 'item', itemId: st.itemId }), module, old, detailId: st.itemId, ...(capMs ? { capMs } : {}) });
    } catch {
      return undefined;
    }
  };
  /**
   * SPEC-IMPROV-FOLD §6.2–§6.3 (owner 2026-12-20): a take over one of the ladder's charts is the studio's take, through the
   * one adapter: the same rated result (event, XP, league, the mode × function stats a practice take feeds) and the same
   * block take the one writer reads (improvLog; in the announced round, its record). The verdict shown is the block's.
   */
  const chartTakeTip = (c: ChartTakeFacts, bpm: number): TakeTip => {
    const s0 = settings!;
    // (a chart take runs only where the improvisation lives in Drills: the course is set)
    const course = s0.activeCourse as CourseId;
    const round = improvRound.current;
    const inRound = !!round && round.items.some((x) => x.level === c.n && x.key === c.key) && !round.entries.some((e) => e.level === c.n && e.key === c.key);
    const tier = rbiTier(matrixTierOf(s0, drillSettingsOf(s0), progress?.drillItems ?? {}, startsNow()), s0.rotationTier);
    const t = chartTake({ course, n: c.n, key: c.key, notes: c.notes, bpm, choruses: c.choruses, midi: midi.devices.length > 0, tier, stats: s0.rotationStats ?? {}, ...(inRound ? { rid: round.rid } : {}) });
    const ch: Channel = inRound ? 'page-sight' : 'page-known';
    noteChannel(ch);
    // a practice take feeds the rotation's stats and the in-scale day share, as the studio's did (a round take did not)
    // the level's best and the First Chorus fact (SPEC-BADGES F10), as the chart player's level take wrote them
    const e = t.event;
    const lvId = IMPROV_LEVELS.find((l) => l.n === c.n)?.id;
    const sc = e.score ?? 0;
    const best = lvId && sc > (s0.improvBest?.[lvId] ?? -1) ? { improvBest: { ...(s0.improvBest ?? {}), [lvId]: sc } } : {};
    if (lvId && sc >= 0.9) void store.recordChorus(lvId, sc).then(setProgress);
    if (!inRound) {
      if (t.stats || lvId) updateSettings({ ...(t.stats ? { rotationStats: t.stats } : {}), ...best });
      if (t.inSet !== undefined) void noteImprovTake(localDay(new Date()), t.inSet);
    } else if (best.improvBest) updateSettings(best);
    bookImprovResult(t, inRound ? 'improv-check' : t.lessonId, ch, course);
    // the verdict now, from the log as stored; the writer re-reads it fresh (two quick takes both count)
    const entry = blockEntry(t.block, axisReaders(progress?.axisRows).improvLog(course), Date.now());
    void writeBlockTake(t.block).then((r) => r && setProgress(r.progress));
    if (!entry) return { band: 'work', factor: 0, reason: 'working', chart: { verdict: 'none' } } as TakeTip;
    const v = blockVerdict(entry);
    if (!inRound) return { band: 'work', factor: 0, reason: 'working', chart: { verdict: v } } as TakeTip;
    round.entries.push(entry);
    const cleanN = round.entries.filter((x) => x.clean).length;
    const done = round.entries.length >= round.items.length;
    const passed = done && cleanN >= 2 && !round.entries.some((x) => !x.cardsPass);
    return { band: 'work', factor: 0, reason: 'working', chart: { verdict: v, round: { played: round.entries.length, of: round.items.length, clean: cleanN, ...(done ? { result: passed ? 'passed' : 'failed' } : {}) } } } as TakeTip;
  };
  const take = (st: ItemState, evs: Parameters<typeof store.recordDrill>[1], xpOld: number, m?: TakeM, chained = false): TakeTip => {
    if (m?.chart && settings) return chartTakeTip(m.chart, m.bpm ?? 100);
    const items = progress?.drillItems ?? {};
    const prev = items[st.itemId];
    // SPEC-XP §1.6: a level-test take earns the formula at D = work with the normal repeat rule
    const testV2 = m?.test ? xpOfTake(st, m, prev, 'work', xpOld, 'test') : undefined;
    const xp = m?.test && testV2 && xpV2Live() ? testV2.xp : xpOld;
    // A-PM-3 step 3: a level-test take books no take count, session tally, band time, channel note or bonus: only the
    // item's test tally, its test-flagged events and (owner 2026-12-18, SPEC-LEVEL-TEST-ADAPTIVE) the per-take XP
    if (m?.test) {
      testXp.current += Math.max(0, xp);
      const write = () => store.recordDrill(st, evs, xp, m, { test: true });
      if (chained) void (drillWrites.current = drillWrites.current.then(write).then(setProgress).catch(() => {}));
      else void write().then(setProgress);
      return { band: 'work', factor: 0, reason: 'working', ...(testV2 ? { xp2: testV2 } : {}) };
    }
    const day = localDay(new Date());
    const ch = takeChannelOf(prev?.channels, st.channels);
    noteChannel(ch);
    const band = bandOfTake(st, m, ch);
    const [tc, nth] = bumpTake(takeCounts.current?.day === day ? takeCounts.current : progress?.takeCounts, day, st.itemId);
    takeCounts.current = tc;
    const clean = m?.verdict === 'clean';
    noteTuneTake(st, clean, m);
    const paid = stretchXp(xp, band, nth);
    const old = paid + (paid > 0 && clean && ch && channelGroup(ch) === 'memory' ? MEMORY_XP : 0);
    // SPEC-XP (owner Q6): the new XP in shadow; it replaces the old number only from the switch Monday
    const v2 = xpOfTake(st, m, prev, band.band, old, 'drill');
    const final = v2 && xpV2Live() ? v2.xp : old;
    noteTake(final, m?.verdict, m?.test);
    // Session history: what the run practised — the daily workout, then the drill families in the order played
    if (techSeg.current) {
      if (runRef.current?.fromWorkout) noteSubject(techSeg.current.id, { en: 'Daily workout', he: 'האימון היומי' });
      const fam = familyById(st.family as FamilyId);
      if (fam) noteSubject(techSeg.current.id, { en: fam.title.en, he: fam.title.he });
    }
    // §11.6: the session's active time per band (only while today's session runs)
    const r = wrunRef.current;
    const ms = Math.max(0, (st.activeMs ?? 0) - (prev?.activeMs ?? 0));
    if (r && r.day === day && !r.finished && ms > 0) saveRun({ ...r, bandMs: addBandMs(r.bandMs, band.band, ms) });
    // a rule-card improvisation drill: the licks of mine in its line are booked like any improvisation take
    if (m?.improvLine) bookTake(vocabCtx(), m.improvLine, `drill-${Date.now().toString(36)}`);
    const write = () => store.recordDrill(st, evs, final, m, { takeCounts: tc }).then((p) => afterTake(p, prev, st));
    if (chained) void (drillWrites.current = drillWrites.current.then(write).then(setProgress).catch(() => {}));
    else void write().then(setProgress);
    return v2 ? { ...band, xp2: v2 } : band;
  };
  /** §11.4 after a take is saved: a new tempo record (+5), a cell closed (+20) and a key filled (+50) — each paid once,
   *  with the week's gains (cells, keys) for Momentum. */
  const afterTake = async (p: Progress, prev: ItemState | undefined, st: ItemState): Promise<Progress> => {
    const day = localDay(new Date());
    const wk = weekStartOf(day);
    const offered: Bonus[] = [];
    // a record = beating the best from an earlier day, once per item a day (not every rung of a key session's climb)
    const rec = prev && st.cleanBpm > prev.cleanBpm ? dayRecordBonus(st, day, wk, (iso) => localDay(new Date(iso))) : null;
    if (rec) offered.push(rec);
    const target = st.targetBpm ?? prev?.targetBpm ?? 0;
    const closedNow = target > 0 && itemStatus(st, 0, target) === 'closed' && itemStatus(prev, 0, target) !== 'closed';
    const gains = { cells: 0, keys: 0 };
    if (closedNow) {
      try {
        const pi = projectionInput(s, drillSettingsOf(s), p.drillItems ?? {}, startsNow(p));
        const cells = (pi?.cells ?? []).filter((c) => c.tier !== 'exposure');
        if (sessionWins.current.day !== day) sessionWins.current = { day, closed: [], keys: [] };
        for (const c of cells.filter((x) => x.need.s === 2 && cellItemIds(x).includes(st.itemId))) {
          offered.push(cellBonus(cellKey(c), wk));
          gains.cells++;
          const minor = c.group === 'minor';
          const kn = keyNameOf(c.root, minor);
          sessionWins.current.closed.push({ he: `${c.level.title.he} · ${kn}${minor ? 'm' : ''}`, en: `${c.level.title.en} · ${kn}${minor ? 'm' : ''}` });
          const row = cells.filter((x) => x.group === c.group && x.root === c.root);
          if (row.length && row.every((x) => x.need.s === 2)) {
            offered.push(keyBonus(`${c.group}:${c.root}`, wk));
            gains.keys++;
            sessionWins.current.keys.push({ he: `${kn} ${minor ? 'מינור' : 'מז׳ור'}`, en: `${kn} ${minor ? 'minor' : 'major'}` });
          }
        }
      } catch {
        /* the matrix is a bonus: a take is never lost over it */
      }
    }
    let out = p;
    if (gains.cells || gains.keys) out = await store.patchRewards((q) => withWeekGains(q, day, gains));
    if (offered.length) out = (await store.payBonuses(offered, s.activeCourse)).progress;
    return out;
  };
  const noteTake = (xp: number, verdict?: string, test?: boolean) => {
    // A-PM-3 step 3: a level-test take joins no session tally (no XP either: its caller passes 0)
    if (test) return;
    // a take outside any run (a screen the route rule did not see yet) opens the screen's default run
    if (!runRef.current) onRouteApp(routeRef.current ?? route);
    const run = runRef.current;
    if (!run) return;
    const next = { ...run, tally: { takes: run.tally.takes + 1, clean: run.tally.clean + (verdict === 'clean' ? 1 : 0), xp: run.tally.xp + xp } };
    runRef.current = next;
    // owner 2026-12-07: the run's activity record grows with every take and reaches the other devices within seconds
    const rid = String(next.startedAt);
    const seg = techSeg.current;
    const sid = seg && seg.run === rid && seg.label === next.label ? seg.id : techSessionId(settings?.activeCourse, Date.now());
    if (sid !== seg?.id) techSeg.current = { run: rid, label: next.label, id: sid };
    activityStore.bind({ id: sid, lessonId: next.label, course: settings?.activeCourse ?? null });
    activityStore.noteTake(verdict === 'clean');
    // never lose progress (storage/openRun.ts): the tally survives a closed app; the next start writes its row
    noteOpenRun({ id: rid, sid, label: next.label, course: settings?.activeCourse ?? null, ...next.tally, lastAt: Date.now() });
  };
  /** Every technique session — path, workout, free practice, songs, the playing test — is one result: the streak, the
   * teacher's view and the server's weekly XP see it (its XP was already counted take by take on this device). */
  // TV §4.2.1: the run's tally (detached or ended by the caller); null synchronously at 0 takes, else the row after the
  // last take's write (so its XP is in openTakeXp before the row subtracts it).
  const techResult = (lessonId: string, takes: number | undefined, clean: number | undefined, run: (Pick<AppRun, 'tally'> & { startedAt?: number }) | null): Promise<Progress> | null => {
    const id = run?.startedAt !== undefined ? String(run.startedAt) : null;
    const upTo = Date.now();
    // a recovery at another tab's start already wrote part of this run: only the rest
    const left = remainingTally(id, { takes: Math.max(takes ?? 0, run?.tally.takes ?? 0), clean: Math.max(clean ?? 0, run?.tally.clean ?? 0), xp: run?.tally.xp ?? 0 });
    const t0 = left.takes;
    const c0 = left.clean;
    const xp = left.xp;
    if (!t0) return (clearOpenRun(id, upTo), null);
    const course = settings?.activeCourse;
    const at = new Date().toISOString();
    // the run's activity record and its row are one session (same id) — unless a recovery already wrote part of it
    const seg = techSeg.current;
    const whole = left.takes >= Math.max(takes ?? 0, run?.tally.takes ?? 0);
    const sessionId = seg && id !== null && seg.run === id && whole ? seg.id : techSessionId(course);
    if (seg && seg.run === id) {
      techSeg.current = null;
      // the clock's technique time no longer belongs to this run (the next take binds the next one)
      activityStore.bind(null);
    }
    // the open run leaves the device's store only once its row is written (a failed write is recovered at next start)
    return drillWrites.current.then(() => store.recordCompletion({ lessonId, lessonVersion: 1, sessionId, completedAt: at, firstTry: c0, total: t0, xp, xpCounted: true, missed: [], items: [], ...(course ? { course } : {}) })).then((p) => (clearOpenRun(id, upTo), p));
  };
  /** SPEC-STYLE-FOCUS §3 / §9: the one style card (teacher's suggestion, the > 20 % trigger, the 6-month look or the
   *  taster) — on Today and, §9.1, at the end of a session (the workout's finished screen). */
  const styleCardEl = () => {
    if (!settings) return null;
    const s = settings;
    const activeC = (s.activeCourse ?? 'ear') as CourseId;
    const today = localDay(new Date());
    return (
      <StyleCards
        settings={s}
        lang={s.uiLang}
        course={activeC}
        today={today}
        weak={weakAreaOf(ratingsOf(progress))}
        suggestion={focusSuggest}
        onSettings={updateSettings}
        onGroove={(lv) => {
          setStylesOpen(false);
          beginRun({ origin: 'drills', label: 'technique', drillFrom: 'styletaste', chartQueue: levelDrills(lv, drillSettingsOf(s).keyOrder).slice(0, 3) });
          go('drills');
        }}
        onLick={(lick, st) => {
          // §9.1: the style's lick, or Vocabulary's licks opened on the style (never a dead tap)
          setStylesOpen(false);
          openVocab({ at: { tab: 'all', style: st, ...(lick ? { lick } : {}) } });
        }}
        onBand={(st) => {
          setStylesOpen(false);
          // SPEC-IMPROV-FOLD Q6 (the piano): the style's band is the one take's (Drills › Improvisation)
          if (improvInDrills(activeC)) return openImprovDrills();
          improvStyleNext.current = st;
          tasteBand.current = true;
          improvInit.current = null;
          go('improv');
        }}
      />
    );
  };
  /** SPEC-STYLE-FOCUS §9.4: a repertoire piece's minutes go to its style's log, so the > 20 % trigger and the 6-month look see them. */
  const noteRepStyle = (rp: { course: RepCourse; id: string; at?: number } | null) => {
    if (!rp?.at) return;
    const it = repItem(rp.course, rp.id);
    const st = it ? repItemStyle(it) : null;
    if (st) noteStyleMinutes(st, Math.min(60, (Date.now() - rp.at) / 60000), 'rep');
  };
  const openRepWay = (item: RepItem, way: RepWay, inCourse?: RepCourse) => {
    if (!settings || !progress) return;
    const course: RepCourse = inCourse ?? ((settings.activeCourse ?? 'ear') as CourseId);
    const after = lastSession();
    repReturn.current = location.hash;
    if (isDrillWay(way)) {
      const q = repDrills(way, course, progress.drillItems ?? {}, drillSettingsOf(settings).keyOrder);
      if (!q.length) return;
      beginRun({ origin: 'drills', label: 'technique', drillFrom: 'repertoire', chartQueue: q, rep: { course, id: item.id, after, at: Date.now() } });
      return go('drills');
    }
    if (way.k === 'chart') {
      const st = standardById(way.std);
      if (!st) return;
      repOpen.current = { course, id: item.id, after, kind: 'chart', at: Date.now() };
      chartInit.current = { id: `rep-${st.id}`, title: `${item.title[settings.uiLang]} — ${st.part[settings.uiLang]}`, text: chartText(st), style: st.style, bpm: st.bpm, std: st.id };
      toolFrom.current = 'repertoire';
      engineArgNext.current = pieceKey({ kind: 'rep', course, id: item.id });
      return go('charts');
    }
    if (way.k === 'topic') {
      repOpen.current = { course, id: item.id, after, kind: 'session', way: { k: 'topic', topic: way.topic, level: way.level }, at: Date.now() };
      return openTopic(way.topic, way.level);
    }
    if (way.k === 'vocal') {
      repOpen.current = { course, id: item.id, after, kind: 'session', way: { k: 'vocal', level: way.level }, at: Date.now() };
      toolFrom.current = 'repertoire';
      setVocalWarmup(false);
      setVocalLevel(way.level);
      return go('vocal');
    }
  };
  /** A lesson / vocal session opened from the repertoire finished: its first-try share is the item's score. */
  const noteRepSession = (p: Progress) => {
    const rp = repOpen.current;
    const r = lastRealResult(p.history);
    if (!rp || rp.kind !== 'session' || !r || r.sessionId === rp.after || isRepLesson(r.lessonId) || r.total <= 0) return;
    // TV §4.2.1 stale-piece guard: only the session of the piece's own way scores it
    const w = rp.way;
    if (w?.k === 'topic' && !(r.lessonId === 'topic' && (r.items ?? []).some((it) => (it.id.split(':')[1] ?? '').startsWith(`${w.topic}-`)))) return;
    if (w?.k === 'vocal' && !(r.lessonId.startsWith('vocal') && r.lessonId.endsWith(String(w.level)))) return;
    repOpen.current = null;
    noteRepStyle(rp);
    void store.recordCompletion(repResult(rp.course, rp.id, r.firstTry / r.total, 0, new Date(), true)).then(setProgress);
  };
  /** SPEC-STANDARDS-LIBRARY v1.8 §13.1 / §14.15: the tune page's "Practise <Role> in <key>": the Role's drill of the tune in
   *  that key through the shared session frame (Drills: count-in, click, cursor, hands-free takes, debrief); every take is
   *  saved to the tune take store (`noteTuneTake`), and the queue's end comes back to the page. */
  const openTuneRole = (e: Pick<LibEntry, 'ref' | 'std' | 'item'>, role: string, keyPc: number, level: number, sub?: string | null, onPlanned?: () => void): boolean => {
    if (!settings || !progress) return false;
    const rec = standardById(e.ref.kind === 'std' ? e.ref.id : e.std);
    const tt = tuneTrackNow();
    if (!rec || !tt || !(role === 'comp' || role === 'improvise' || role === 'solo')) return false;
    const interval = (((keyPc - rec.home.key) % 12) + 12) % 12;
    const way = e.item?.ways.find((w): w is Extract<RepWay, { k: 'chartDrill' }> => w.k === 'chartDrill');
    const areaOf = (r: string) => {
      const def = tt.roles.find((x) => x.id === r);
      return def ? (trackLevelsOf(tt.course, progress).tracks.find((x) => x.track === tt.track)?.areas.find((a) => a.area === def.area)?.level ?? null) : null;
    };
    // the take asks what the Role's ladder asks at the level played (§13.2): a Comping way, an improvisation rule, a Solo
    // LH pattern + the RH by rights; the take count rotates the ways of one level
    const turn = (settings.tunes?.[tuneStoreKey(tt)]?.takes ?? []).filter((t) => t.tuneId === rec.id && t.role === role).length;
    const plan = planRoleTake({ rec, role, keyPc, W: level, improvLevel: areaOf(tt.improvRole ?? 'improvise'), sub: (sub as SoloSubId | null | undefined) ?? null, turn, ...(way ? { ownWay: { voicing: way.voicing, rhythm: way.rhythm } } : {}) });
    if (!plan) return false;
    onPlanned?.();
    repReturn.current = location.hash;
    beginRun({ origin: 'drills', label: `repertoire-${role === 'comp' ? 'comping' : role === 'improvise' ? 'improv' : 'solo'}`, drillFrom: 'repertoire', chartQueue: [plan.drill], ...(e.item && e.ref.course ? { rep: { course: e.ref.course, id: e.item.id, after: lastSession(), at: Date.now() } } : {}), tune: { course: tt.course, track: tt.track, tuneId: rec.id, role, interval, variant: plan.variant, level: plan.level, itemId: plan.drill.itemId, ...(plan.ask ? { ask: plan.ask } : {}) } });
    go('drills');
    return true;
  };
  /** v1.8 §13.2: the tune page's learner data on the piano Jazz track (null: another course, or no Jazz track). */
  /** The active course's tunes track among the learner's tracks (the registry's TunesTrack config; null: none). */
  const tuneTrackNow = () => (settings ? (tunesTracks().find((t) => t.course === settings.activeCourse && (tracksNow ?? []).some((x) => x === t.track)) ?? null) : null);
  const tuneCtxOf = () => {
    const tt = tuneTrackNow();
    if (!settings || !progress || !tt) return null;
    const tl = trackLevelsOf(tt.course, progress).tracks.find((x) => x.track === tt.track);
    // §14.12 the realisation Role's area holds the Solo sub-areas (their levels pick the suggested LH pattern)
    const real = tl?.areas.find((a) => a.area === tt.roles.find((r) => r.credit === 'realisation')?.area);
    return { tt, store: settings.tunes?.[tuneStoreKey(tt)] ?? EMPTY_TUNES, you: tl?.level ?? null, soloLevel: (sub: string) => subWorking(real, sub) };
  };
  /** v1.8 §13.5: one take of a tune Role, saved with its key (home + interval), variant, level asked, the Role's area level
   *  when played, tempo and verdict; the counts it makes are stored with it (never lost). */
  const noteTuneTake = (st: ItemState, verdictClean: boolean, m: TakeM | undefined) => {
    const tr = runRef.current?.tune;
    const tt = tr ? tunesTrackOf(tr.course, tr.track) : null;
    const rec = tr ? standardById(tr.tuneId) : undefined;
    if (!tr || !tt || !rec || st.itemId !== tr.itemId || !progress) return;
    const areas = trackLevelsOf(tt.course, progress).tracks.find((x) => x.track === tt.track)?.areas;
    const areaOfRole = (r: string | undefined) => {
      const def = r ? tt.roles.find((x) => x.id === r) : undefined;
      // owner 2026-12-20: the Role's own sub-area level (its key table's sub-area), the area's only where the sub-area has no level yet
      const row = def ? areas?.find((a) => a.area === def.area) : undefined;
      return def ? ((row?.subs as Record<string, number | null> | undefined)?.[def.keySub] ?? row?.level ?? null) : null;
    };
    const areaLevel = areaOfRole(tr.role);
    // §13.5 a realisation take is graded by its components (the LH, the RH melody or improvisation), each from the one
    // measurement; an area Role take by the take's verdict
    const real = tr.ask && m?.comp ? realisationResult(tr.ask, m.comp, verdictClean, areaOfRole(tt.improvRole)) : null;
    const clean = real ? real.clean : verdictClean;
    const at = Date.now();
    const take = makeTake(rec, { tuneId: rec.id, role: tr.role, interval: tr.interval, variant: tr.variant, level: tr.level, areaLevel, bpm: Math.round(m?.bpm ?? (clean ? st.cleanBpm : 0)), clean, at, ...(real ? { choruses: real.choruses, content: real.content, ...(real.improv ? { improv: real.improv } : {}) } : {}) });
    const key = tuneStoreKey(tt);
    updateSettings((cur) => ({ tunes: { ...(cur.tunes ?? {}), [key]: addTake(tt, cur.tunes?.[key] ?? emptyTuneStore(), take, standardById) } }));
  };
  /** Phase 3: a piece page's action (SPEC-PRACTICE-IA-3 §3): its own measured way, the band, Improvise with this chart,
   *  the piece coach, My song, or the technique hub at the chart's key. Each comes back to the page it left. */
  /** "Transcribe a phrase" from a piece's page: the phrases the coach opens on (cleared when it closes). */
  const transcribePiece = useRef<{ title: string; phrases: Phrase[] } | null>(null);
  const repAction = (e: LibEntry, a: PieceAction) => {
    if (!settings) return;
    const lang = settings.uiLang;
    if (a.k === 'way' && e.item) return openRepWay(e.item, a.way, e.ref.course);
    repReturn.current = location.hash;
    const chart = chartOfPiece(e.ref, lang, settings.myCharts) as MyChart | null;
    if (a.k === 'band' && chart) {
      if (e.ref.kind === 'rep' && e.ref.course) repOpen.current = { course: e.ref.course, id: e.ref.id, after: lastSession(), kind: 'chart', at: Date.now() };
      chartInit.current = chart;
      engineArgNext.current = e.key;
      return go('charts');
    }
    // SPEC-IMPROV-FOLD §8 (the piano): improvising over a piece's chart is Play-along (ungraded); a tune's graded take is
    // its Improvise role on the tune page
    if (a.k === 'improvise' && chart && improvInDrills(settings.activeCourse)) {
      chartInit.current = chart;
      engineArgNext.current = e.key;
      return go('charts');
    }
    if (a.k === 'improvise' && chart) {
      improvInit.current = chart;
      improvWorkout.current = false;
      return go('improv');
    }
    if (a.k === 'score') {
      engineArgNext.current = e.ref.id;
      return go('pieces');
    }
    if (a.k === 'recording') return openRecording(e.ref.id);
    if (a.k === 'technique') {
      // the piece's key picked on its page (SPEC-PRACTICE-IA-3 §3), else its first root
      setDrillsKey(a.key ?? (chart ? firstRootPc(chart.text) ?? 0 : 0));
      // a minor key of the piece opens the minor rows of the key page (not the major page of the same root)
      setDrillsGroup(a.minor ? 'minor' : a.key === undefined ? null : 'major');
      return go('drills');
    }
    // §4.2.1: a piece page's Melody / Voicings / Comping run — labelled by its kind, no drill reference (no stale repOpen)
    const runQueue = (q: Drill[], kind: 'melody' | 'voicings' | 'comping' = a.k === 'melody' ? 'melody' : a.k === 'voicings' ? 'voicings' : 'comping') => {
      if (!q.length) return;
      beginRun({ origin: 'drills', label: `repertoire-${kind}`, drillFrom: 'repertoire', chartQueue: q });
      go('drills');
    };
    if (a.k === 'comp' || a.k === 'voicings') {
      // a standard's own comping drill (a road item's result when it is one); else the chart's changes on the piano
      if (a.k === 'comp' && a.way) {
        if (e.item) return openRepWay(e.item, a.way, e.ref.course);
        return runQueue(repDrills(a.way, (settings.activeCourse ?? 'keys') as RepCourse, progress?.drillItems ?? {}, drillSettingsOf(settings).keyOrder));
      }
      // a real-music tune: strummed on the guitar, a bass line on the bass, its song form on the drums (realChartDrills.ts)
      const rt = a.k === 'comp' && e.ref.kind === 'tune' ? realTuneById(e.ref.id) : undefined;
      if (rt && settings.activeCourse === 'guitar') return runQueue([generate(tuneGuitarSpec(rt))]);
      if (rt && settings.activeCourse === 'bass') return runQueue([generate(tuneBassSpec(rt))]);
      if (rt && settings.activeCourse === 'drums') return runQueue([generate({ family: 'd-song', kind: ownSongKind(tuneDrumText(rt)), option: 0, key: 0, hands: 'RL', instrument: 'drums' })]);
      if (!chart) return;
      const kind = chartKind(`txt:${encodeURIComponent(`${chart.title}\n${chart.text}`)}`, 'rootless', a.k === 'voicings' ? 'whole' : 'charleston', 'comp');
      return runQueue([generate({ family: 'voicings', kind, key: 0, hands: 'L', swing: chart.style === 'swing' || chart.style === 'ballad' || chart.style === 'waltz' })]);
    }
    if (a.k === 'melody') {
      // SPEC-EAR-AND-READING §3.3: by ear (a phrase at a time, the notation after) or from the page
      const songWay = e.item?.ways.find((w): w is Extract<RepWay, { k: 'song' }> => w.k === 'song');
      const page = songWay
        ? repDrills({ ...songWay, part: 'melody' }, (settings.activeCourse ?? 'keys') as RepCourse, progress?.drillItems ?? {}, drillSettingsOf(settings).keyOrder)[0]
        : chart?.melody?.length
          ? melodyDrillOf({ id: chart.id, title: { en: chart.title, he: chart.title }, melody: chart.melody, chart: chart.text.split('|').map((x) => x.trim()), bpm: chart.bpm })
          : null;
      if (!page) return;
      return runQueue(a.mode === 'ear' ? melodyByEar(page) : [page]);
    }
    if (a.k === 'transcribe') {
      // SPEC-PRACTICE-IA-3 §7: the coach opens on this piece — a song's own melody in two-bar phrases; a chords-only
      // standard: the app's licks that fit its changes (no melody is used that the legal line doesn't allow)
      const songWay = e.item?.ways.find((w): w is Extract<RepWay, { k: 'song' }> => w.k === 'song');
      const title = e.title[settings.uiLang];
      // the piece's own course (a guitar or bass piece transcribes on that instrument, not the piano)
      const mel = songWay ? repDrills({ ...songWay, part: 'melody' }, pieceDrillCourse(e.ref.course, settings.activeCourse), progress?.drillItems ?? {}, drillSettingsOf(settings).keyOrder)[0] : null;
      const phrases = mel
        ? phrasesOfMelody({ id: e.key, title: e.title, notes: mel.notes.filter((n) => n.hand !== 'L').map((n) => ({ midi: n.pitch, beat: n.beat, dur: n.dur })), key: mel.spec.key, minor: takeKeyOf(mel).minor, bpm: mel.startBpm })
        : chart?.melody?.length
          ? phrasesOfMelody({ id: e.key, title: e.title, notes: chart.melody.map((n) => ({ midi: n.m, beat: n.b, dur: n.d })), key: firstRootPc(chart.text) ?? 0, bpm: chart.bpm })
          : chart
            ? licksThatFit(LICKS, chart.text, { max: 4 }).map((f) => phraseOfLick(f.lick, f.key, Math.min(120, chart.bpm)))
            : [];
      endRun();
      transcribePiece.current = phrases.length ? { title, phrases } : null;
      ownUi('transcribePiece');
      return go('transcribe-coach');
    }
  };
  /** My song on a recording (or its library, to add one): the singer's is voice level 1308; the others open the
   *  play-along / transcription screen, with its quick lesson the first time (game:mysong, game:mysong-ear). */
  const openRecording = (id: string | null) => {
    if (!settings) return;
    if (settings.activeCourse === 'voice') {
      setVocalWarmup(false);
      setVocalLevel(1308);
      return go('vocal');
    }
    gate(settings.activeCourse === 'ear' ? 'game:mysong-ear' : 'game:mysong', () => {
      engineArgNext.current = id;
      go('mysong');
    });
  };
  const newChartId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
  /** Lead sheets added in Repertoire become my charts (as Charts did); one sheet opens as its piece. */
  const addLeadSheets = (sheets: LeadSheet[]): string | null => {
    if (!settings) return null;
    const made: MyChart[] = sheets.map((l) => ({ id: newChartId(), title: l.title === 'Untitled' ? (settings.uiLang === 'he' ? 'המהלך שלי' : 'My chart') : l.title, text: l.text, style: (l.meter === 3 ? 'waltz' : l.style ? irealStyle(l.style) : 'swing') as ChartStyle, bpm: l.bpm && l.bpm > 30 ? l.bpm : 120, ...(l.melody ? { melody: l.melody.map((n) => ({ b: n.beat, d: n.dur, m: n.midi })) } : {}) }));
    updateSettings({ myCharts: [...made, ...(settings.myCharts ?? [])].slice(0, 120) });
    return made.length === 1 ? pieceKey({ kind: 'chart', id: made[0].id }) : null;
  };
  /** SPEC-PATH-TODAY-PRACTICE §3.1: a path step's home in Practice ("keep practising now"): a piece's page, a technique
   *  level's family, Licks, Licks › Transcribe, a topic's practice. Null when the step has no home there. */
  const [drillsFamily, setDrillsFamily] = useState<FamilyDef | null>(null);
  /** SPEC-IMPROV-FOLD §8 (the piano): the one door to improvisation — Drills › Improvisation (the stage family). */
  const openImprovDrills = () => {
    endRun();
    setDrillsLevel(null);
    setDrillsFamily(familyById('k-istage' as FamilyId) ?? null);
    setDrillsNonce((n) => n + 1);
    go('drills');
  };
  // SPEC-IMPROV-FOLD D5: the piano has no Improvise place — an old link or a stored route lands on Drills › Improvisation
  // (the Studio stays for guitar, bass, voice and ear)
  useEffect(() => {
    if (route === 'improv' && improvInDrills(settings?.activeCourse)) openImprovDrills();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, settings?.activeCourse]);
  /** SPEC-REPERTOIRE-READING §2.9 (c): a piece passage's drill, one tap — the level's page on the passage's key (when the
   *  level is played in it; else the level's usual key), else its family. */
  const openPieceDrill = (id: string, key: number, minor: boolean) => {
    if (!settings) return;
    const ds = drillSettingsOf(settings);
    const lv = techLevel(id);
    const ks = lv ? levelKeys(lv, ds.keyOrder).map((k) => ((k % 12) + 12) % 12) : [];
    const k = ks.includes(((key % 12) + 12) % 12) ? ((key % 12) + 12) % 12 : rungKeyOf(id, ds, undefined, settings ? bassTuningOf(settings) : undefined);
    const fam = [...catalog(), ...guitarCatalog()].find((f) => f.levels.some((l) => l.id === id)) ?? null;
    endRun();
    if (k === null) {
      if (fam) (setDrillsFamily(fam), go('drills'));
      return;
    }
    setDrillsFamily(null);
    setDrillsLevel({ id, wayIn: 'practice' });
    setDrillsKey(k);
    setDrillsGroup(lv?.keys === 'minor' || (minor && lv?.keys !== 'major') ? 'minor' : 'major');
    setDrillsNonce((n) => n + 1);
    go('drills');
  };
  const stepHome = (x: UnitStep): (() => void) | null => {
    const st = x.step;
    if (st.rep) return () => openRep({ piece: pieceKey({ kind: 'rep', course: st.rep!.course, id: st.rep!.id }) });
    if (st.kind === 'tech' && st.ladder) {
      const ref = st.ladder.ref;
      const fam = [...catalog(), ...guitarCatalog()].find((f) => f.levels.some((l) => l.id === ref));
      // §3.1: the key page with this rung lit (in the key of the week when the level has it), else the family
      const key = settings ? rungKeyOf(ref, drillSettingsOf(settings), undefined, bassTuningOf(settings)) : null;
      if (key !== null)
        return () => {
          pathTech.current = null;
          setDrillsFamily(null);
          setDrillsLevel({ id: ref, wayIn: 'path' });
          setDrillsKey(key);
          // the same key and rows the step's run leads with (a minor week: weekKeyForLevel)
          setDrillsGroup(techLevel(ref)?.keys === 'minor' ? 'minor' : 'major');
          go('drills');
        };
      return fam ? () => (setDrillsFamily(fam), go('drills')) : null;
    }
    if (st.game === 'licks' && !st.bonus) {
      // §3.1: the lick step's full practice = the lick's page (the level's first lick not yet in all 12 keys)
      const id = settings ? stepLickOf(st.level ?? 1, settings, progress.drillItems ?? {}) : null;
      return () => {
        endRun();
        openVocab({ at: { tab: 'all', ...(id ? { lick: id } : {}) }, wayIn: 'path' });
      };
    }
    if (st.game === 'licks') return () => openVocab({});
    if (st.game === 'transcribe' && !st.bonus) return () => go('transcribe-coach');
    if (st.topic) return () => openTopic(st.topic!, st.level ?? 1);
    return null;
  };
  /** The mixer returns to the screen it was opened from (Settings or Charts). */
  const mixerFrom = useRef<Route>('settings');
  const openMixer = () => {
    mixerFrom.current = route;
    go('mixer');
  };
  const techAfterPlacement = useRef(false);
  /** 0.61: an instrument course's "find my level" is the playing test (it sets the start level of every technique family). */
  const instrumentCourse = !!settings && ['keys', 'guitar', 'bass', 'drums'].includes(settings.activeCourse ?? 'ear');
  /** SPEC-LEVEL-TEST-ADAPTIVE §2.3: the one entry to a level test — the whole course, one area or one sub-area. The
   *  instrument courses run engine/levelTest (Drills' test view); voice and the Ear course still open their own tests. */
  const levelTestScope = useRef<LtScope>({ kind: 'course' });
  // §2.3 (mockup lt-scope): the scope sheet opened from the skill map's "Test this area"
  const [ltScopeSheet, setLtScopeSheet] = useState<{ area: string; on?: 'course' } | null>(null);
  const openLevelTest = (scope: LtScope = { kind: 'course' }, course?: CourseId) => {
    const c = course ?? settings?.activeCourse;
    // a course with a Drill hub instrument (the registry) runs the one adaptive engine in Drills
    if (courseStored(c)) {
      levelTestScope.current = scope;
      beginRun({ origin: 'drills', label: 'technique', drillFrom: 'test' });
      go('drills');
      return;
    }
    if (c && COURSE_DEFS[c].entry.levelTest === 'vocal') {
      // the voice course: the same engine, each probe sung in the voice take screen (VoiceLevelTest in Vocal)
      levelTestScope.current = scope;
      toolFrom.current = route;
      setVocalWarmup(false);
      setVocalLevel(null);
      setVocalTest(true);
      go('vocal');
      return;
    }
    return openEarTest(scope);
  };
  /** The depth page (src/partner): a family opens its first level's drills; a topic opens its lesson. Back returns there. */
  const openDepthLink = (l: DepthLink) => {
    if (l.kind === 'topic') return openTopic(l.id, l.level ?? 1);
    // by level number (levels hidden until verified leave gaps), else the family's first shown level
    const fam = familyById(l.id as FamilyId);
    const lv = fam?.levels.find((x) => x.level === (l.level ?? 1)) ?? fam?.levels[0];
    if (!lv || !settings) return;
    beginRun({ origin: 'drills', label: 'technique', drillFrom: 'depth', chartQueue: levelDrills(lv, drillSettingsOf(settings).keyOrder) });
    go('drills');
  };
  /** SPEC-SKILLS-FIX §3.4 the improvisation round (its brief is the round host's, below): the record is written now (the
   *  announcement), then the studio opens in its check mode on the 3 served solos; nothing to serve = nothing opens. */
  const openImprovCheck = (course: CourseId, t: number) => {
    const r = axisReaders(progress?.axisRows);
    const items = blockRoundItems(t, r.improvLog(course), r.roundRecords(course, 'improv'), Date.now());
    if (items.length < 3) return;
    void openImprovRound(course, t, items).then(({ progress: p, rid }) => {
      setProgress(p);
      // SPEC-IMPROV-FOLD §6.3 (the piano): the round's 3 solos are engine takes over the ladder's charts in their held-out
      // keys, at the studio's check tempo; the record, the retry wait and the pass rule are untouched
      if (improvInDrills(course) && settings) {
        const tier = rbiTier(matrixTierOf(settings, drillSettingsOf(settings), progress?.drillItems ?? {}, startsNow()), settings.rotationTier);
        improvRound.current = { t, items, rid, entries: [] };
        beginRun({ origin: 'drills', label: 'technique', drillFrom: 'improvround', chartQueue: items.map((x) => generate(chartTakeSpec(x.level, x.key, { tempo: roundBpm(x.level, tier) }))) });
        return go('drills');
      }
      improvCheck.current = { t, items, rid };
      go('improv');
    });
  };
  // ---- SKILLS-FIX §1.4 / §1.5 (K7): the promotion round in every module, through ONE host (sessionRound.ts + roundRun.ts).
  // A module start asks `roundFirst(module, then)`: a served round shows its brief over the module's entry (Start / Later);
  // its takes run in the normal take screen (a Drills instance in round mode, one take per step); its end (or Later) goes
  // on into the module (`then`). The workout's round is its `da-round` block; Check now and the end row use the same gate.
  // Sight-reading and By ear play their fresh passages here too: their salted takes are the round (no record, K6); the
  // improvisation round's Start hands over to the studio's check mode (its own announced record, K10).
  type RoundHostState = { run: RoundRun; module: RoundModule; then: () => void; back: () => void; note: RoundNote; step: number; items: Record<string, ItemState>; block?: string; /** Ear: the SPRT offer the round plays, and how it ended. */ earOffer?: RoundOffer; earEnd?: EarRoundOutcome };
  const [roundHost, setRoundHost] = useState<RoundHostState | null>(null);
  useEffect(() => setRoundOn(!!roundHost), [roundHost]);
  const roundHostRef = useRef<RoundHostState | null>(null);
  roundHostRef.current = roundHost;
  /** What the planner reads now: the course's rows, round records, items, Later marks, the device and its route. */
  const roundWorld = (course: CourseId = courseCtx.active, items: Record<string, ItemState> = progress.drillItems ?? {}): RoundWorld => {
    const now = Date.now();
    const rd = axisReaders(progress.axisRows);
    // Ear (owner 2026-12-18): its SPRT round on the shared runner; its sessions are its trials' (≥ 2 h apart)
    return {
      ...earRoundWorld(course, progress, s.learnerRates, now),
      course,
      rows: courseView(course, { ...sourcesOf({ ...progress, drillItems: items }), now }).areas,
      records: areasOf(course).flatMap((a) => rd.roundRecords(course, a.id)),
      items,
      later: loadLater(now),
      now,
      deviceId: axisDeviceId(),
      route: { midi: !!s.midiInput, mic: !leftOut(s, course, 'mic'), blockRoute: !!progressStores().blockRoute },
      minutes: baseMinutesRef.current,
      day: localDay(new Date(now)),
    };
  };
  const writeRound = (course: CourseId, area: string, rec: Parameters<typeof roundRecordRow>[2][number]) => {
    void store.recordAxisRows(roundRecordRow(course, area, [rec])).then(setProgress).catch(() => {});
  };
  const openRoundHost = (cand: RoundCand, module: RoundModule, then: () => void, note: RoundNote = null, back: () => void = then, block?: string) => {
    const items = progress.drillItems ?? {};
    // Ear: the offer the SPRT round plays (a resume continues this device's own round)
    const eo = cand.kind === 'ear-sprt' ? earOfferOf(progress, s.learnerRates) : null;
    const earOffer = eo && eo.area === cand.area && eo.offer.t === cand.t ? eo.offer : undefined;
    setRoundHost({ run: startRoundRun(cand, { deviceId: axisDeviceId(), items, now: Date.now() }), module, then, back, note, step: 0, items, ...(block ? { block } : {}), ...(earOffer ? { earOffer } : {}) });
  };
  /** §1.5 rule 1: a coach-picked module opens with the served round; otherwise (or under an assignment, a level test, a
   *  game, a piece run or a live Encore performance: the planner serves nothing there) the module starts as before. */
  const roundFirst = (module: RoundModule, then: () => void, o: { family?: string; keyName?: string } = {}): void => {
    if (roundHostRef.current) return then();
    let cand: RoundCand | null = null;
    try {
      cand = planRound(roundWorld(), module);
    } catch (e) {
      console.warn('round planner', e);
    }
    if (!cand) return then();
    // rule 4: the learner's pick is itself a round item → "This counts toward your Level n check"; rule 6: By key leaves
    // its key for the round ("First a 3-minute check in other keys, then E♭")
    const note: RoundNote = o.family && cand.items.some((it) => (it.kind === 'drill' || it.kind === 'fresh') && String(it.drill.spec.family) === o.family) ? { k: 'counts' } : module === 'by-key' && o.keyName ? { k: 'otherKeys', key: o.keyName } : null;
    openRoundHost(cand, module, then, note);
  };
  const roundStartTap = () => {
    const h = roundHostRef.current;
    if (!h || h.run.phase !== 'brief') return;
    const c = h.run.cand;
    if (c.kind === 'unseen-blocks') {
      // the improvisation round plays in the studio's check mode, which announces its own record (improvEvidence)
      setRoundHost(null);
      return openImprovCheck(c.course, c.t);
    }
    setRoundHost({ ...h, run: runStart(h.run, Date.now()) });
    // the Ear round's items are Ear practice time (the clock reads the route)
    if (c.kind === 'ear-sprt') go('earround');
  };
  /** A passed Ear round's level moment, seen. */
  const roundEarMomentSeen = () => {
    const h = roundHostRef.current;
    if (!h || h.earEnd?.status !== 'passed') return;
    markLevelUpsSeen(h.earEnd.ups.map((u) => u.id));
    setRoundHost({ ...h, earEnd: { ...h.earEnd, ups: [] } });
  };
  // the Ear course: tidy this device's round records once per visit (a round left by a crash is an abandonment; the
  // 7-offerable-day close) and keep the learner-rate book the offer computed
  const earTidied = useRef(false);
  useEffect(() => {
    if (earTidied.current || roundKindOf(courseCtx.active, '') !== 'ear-sprt' || !progress.axisRows) return;
    earTidied.current = true;
    const book = earOfferOf(progress, s.learnerRates)?.book;
    if (book) updateSettings((cur) => ({ learnerRates: mergeRateBooks(cur.learnerRates, book) }));
    const changed = earRoundHousekeeping(axisReaders(progress.axisRows).rounds(), axisDeviceId(), { now: Date.now(), today: earLocalDay(Date.now()), offerable: true });
    if (!changed.length) return;
    const byArea = new Map<string, typeof changed>();
    for (const r of changed) byArea.set(r.area, [...(byArea.get(r.area) ?? []), r]);
    void (async () => {
      let p: Progress | null = null;
      for (const [area, rs] of byArea) p = await store.recordAxisRows(earRoundRow(area as EarArea, rs));
      if (p) setProgress(p);
    })();
  }, [courseCtx.active, !!progress.axisRows]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Ear's SPRT round ended (or was left): the run ends with its status; the shared end card says the result. */
  const roundEarEnd = (o: EarRoundOutcome | null) => {
    const h = roundHostRef.current;
    if (!h) return;
    const out = runExternalEnd(h.run, o ? o.status : null);
    if (out.deferred) addLater({ course: h.run.cand.course, area: h.run.cand.area, at: Date.now() });
    if (!o) {
      setRoundHost(null);
      return h.back();
    }
    const next = { ...h, run: out.run, step: h.step + 1, earEnd: o };
    roundHostRef.current = next;
    setRoundHost(next);
  };
  const roundLaterTap = () => {
    const h = roundHostRef.current;
    if (!h) return;
    // §1.5 rule 2: Later writes nothing; the area is that session's offer and opens the next session
    addLater({ course: h.run.cand.course, area: h.run.cand.area, at: Date.now() });
    runLater(h.run);
    setRoundHost(null);
    h.then();
  };
  /** A round take credits the day plan as any take does (SPEC-CROSS-MODULE-CREDIT: one `recordTake`): inside the workout
   *  on its round block, elsewhere matched like the module's other takes. */
  const roundCredit = (st: ItemState) => {
    const h = roundHostRef.current;
    if (!h) return;
    const prevMs = ({ ...(progress.drillItems ?? {}), ...h.items })[st.itemId]?.activeMs ?? 0;
    const wr = wrunRef.current;
    if (h.block && wr) {
      const ms = Math.max(0, (st.activeMs ?? 0) - prevMs);
      void recordTake({ course: h.run.cand.course, module: 'workout', sitting: wr.id ?? `run:${wr.day}`, block: h.block, item: st.itemId, ...(st.family ? { family: st.family } : {}), activeMs: ms, soundingMs: ms }).catch(() => {});
    } else creditTodayTake(st, prevMs);
  };
  /** A round step's take as the writer wrote it: the countable check (§1.4 step 4), the record written at once. */
  const roundTook = (verdict: Verdict, st: ItemState, at: number, meas?: RoundMeas) => {
    const h = roundHostRef.current;
    if (!h) return;
    const step = runStep(h.run);
    const countable = step.kind === 'take' && step.item.kind === 'drill' ? countableDrill(st, h.run.rid!) : undefined;
    const out = runPlayed(h.run, { at, verdict, ...(countable !== undefined ? { countable } : {}), ...(meas ? { meas } : {}) });
    if (out.write) writeRound(h.run.cand.course, h.run.cand.area, out.write);
    const next = { ...h, run: out.run, items: { ...h.items, [st.itemId]: st } };
    roundHostRef.current = next;
    setRoundHost(next);
  };
  const roundNext = () => {
    const h = roundHostRef.current;
    if (h) setRoundHost({ ...h, step: h.step + 1 });
  };
  /** The learner leaves mid-round (§1.6, m19): after a non-clean counted take → failed; before any take → Later. */
  const roundLeave = () => {
    // SPEC-STOPPED-TAKES rule 5: the take running now is judged first — after errors it is the item's try (then this round is failed)
    stopRunningTake('leave');
    const h = roundHostRef.current;
    if (!h) return;
    const out = runLeave(h.run);
    if (out.write) writeRound(h.run.cand.course, h.run.cand.area, out.write);
    if (out.deferred) addLater({ course: h.run.cand.course, area: h.run.cand.area, at: Date.now() });
    setRoundHost(null);
    h.back();
  };
  const roundDone = () => {
    const h = roundHostRef.current;
    setRoundHost(null);
    h?.then();
  };
  /** §1.5 rule 7: Check now (the Skill map) through the same gate; false = "Ready next session" (nothing starts). */
  const checkNowArea = (area: string): boolean => {
    const r = checkNow(roundWorld(), area);
    if (r.kind !== 'round') return false;
    openRoundHost(r.cand, 'check-now', () => undefined);
    return true;
  };
  // §1.5 rule 1: Encore and Vocabulary's licks open with the round (its brief over the screen just entered); an assignment's
  // lick is the teacher's (rule 5: never before it), the challenges gallery is a game; a switch between Encore's two tabs is
  // no new start
  const roundPrevRoute = useRef(route);
  useEffect(() => {
    const prev = roundPrevRoute.current;
    roundPrevRoute.current = route;
    const encoreTile = (r: Route | null) => r === 'encore' || r === 'challenges';
    if (encoreTile(route) && !encoreTile(prev)) return roundFirst(encoreSectionOf(location.hash) === 'challenges' ? 'game' : 'encore', () => undefined);
    if (route === 'drills' && prev !== 'drills' && vocabOpen.current) roundFirst(vocabOpen.current.wayIn === 'teacher' ? 'assignment' : 'licks', () => undefined);
  }, [route]); // eslint-disable-line react-hooks/exhaustive-deps
  /** §1.5 rule 3: the module end screens' row (only when the deferred area had no take this session). */
  const roundEndRowApi = {
    row: () => {
      try {
        return roundHost ? null : endRowOf(roundWorld());
      } catch {
        return null;
      }
    },
    start: (area: string) => {
      const cand = endRowRound(roundWorld(), area);
      if (cand) openRoundHost(cand, 'end-row', () => undefined);
    },
  };
  /** The round's end line for Sight-reading / By ear: what each key measured against the target and what next (the
   *  row's last fresh round, FreshRound.tsx); other kinds keep the end card's own line. */
  /** The practice sessions until a failed round's check comes back (the area row's `round.retryIn`), for its end line. */
  const roundRetryIn = (): number | null => {
    const h = roundHost;
    if (!h || h.run.phase !== 'done' || h.run.status !== 'failed') return null;
    try {
      const row = courseView(h.run.cand.course, { ...sourcesOf(progress), now: Date.now() }).areas.find((a) => a.area === h.run.cand.area);
      return row?.round?.retryIn ?? null;
    } catch {
      return null;
    }
  };
  const roundEndLine = (): ReactNode => {
    const h = roundHost;
    // Ear: the failed round's one line (what it measured against the target, the wait in sessions, what to practise)
    if (h && h.run.phase === 'done' && h.earEnd?.status === 'failed')
      return (
        <p className="round-miss" data-round-miss={h.run.cand.area}>
          <MissLines lines={roundMissLines(h.earEnd.miss, s.uiLang, axisNameText(h.run.cand.course, h.run.cand.area))} lang={s.uiLang} />
        </p>
      );
    if (!h || h.run.phase !== 'done' || h.run.cand.kind !== 'fresh-items') return undefined;
    const c = h.run.cand;
    try {
      const row = courseView(c.course, { ...sourcesOf(progress), now: Date.now() }).areas.find((a) => a.area === c.area);
      return <RoundResultLine last={row?.roundLast} tier={c.t} promoted={h.run.status === 'passed'} retryIn={row?.round?.retryIn ?? null} lang={s.uiLang} />;
    } catch {
      return undefined;
    }
  };
  const drillQueue = useMemo(
    // (a run's own list; a path step or a block without one plays today's drills)
    () => (route === 'drills' && chartQueue.current ? chartQueue.current : route === 'drills' && (drillFrom.current === 'path' || drillFrom.current === 'workout') && settings && progress ? hubTodayDrills({ ...drillSettingsOf(settings), bassTuning: bassTuningOf(settings), drumMic: drumMicOf(settings.drumKit), tracks: tracksOf(settings, 'keys').tracks }, progress.drillItems ?? {}, drillStartOf(progress, settings), settings.customDrills ?? []).map((x) => x.drill) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [route, drillsNonce],
  );
  /** A queued run ended (its last drill, or Drills Back): `run` / `step` come from `detach()` at the exit's entry. */
  const drillQueueDone = (run: AppRun | null, step: PStep | null, takes: number, clean: number) => {
    const from = run?.drillFrom ?? null;
    if (from === 'taste') return tasteDrillsDone(run, takes, clean);
    if (from === 'improvround') {
      improvRound.current = null;
      return leaveSession(from, run);
    }
    if (from === 'check') {
      // SPEC-PATH-ROLE §4: the checkpoint's technique part — a drill counts when it had a clean take at the target
      // tempo during the part. The checkpoint's stars = the lower of its two parts; the technique part marks the unit's
      // levels "checked in keys". The takes themselves feed keyMastery and the technique rank like any take.
      const ct = checkTech.current;
      checkTech.current = null;
      setCheckTechWaiting(false);
      let stars = 0;
      if (ct && settings) {
        const at = new Date().toISOString();
        const tStars = checkTechStars(ct.drills.filter((d) => ct.clean.has(d.itemId)).length, ct.drills.length);
        stars = Math.min(ct.qStars ?? 3, tStars);
        let facts = recordStep(settings.pathFacts ?? {}, ct.id, stars, at);
        if (tStars > 0) facts = { ...facts, keysChecked: { ...(facts.keysChecked ?? {}), ...Object.fromEntries(ct.steps.map((id) => [id, at])) } };
        updateSettings({ pathFacts: facts });
      }
      // Path awards (spec AG §5): units finished, checkpoints at 3 stars — after the part's result is saved.
      const award = (p: Progress): Progress => (stars > 0 ? { ...p, counts: stars === 3 ? bumpCount(bumpCount(p.counts, 'units', 1), 'checkpoints3', 1) : bumpCount(p.counts, 'units', 1) } : p);
      const done = techResult('checkpoint-tech', takes, clean, run);
      // §4.2.1: the checkpoint branch credits the workout block with its minutes only (a null step)
      if (done) void done.then((p) => (creditWorkoutApp(p, null, false), stars > 0 ? store.updateProgress(award).then(setProgress) : setProgress(p)));
      else if (stars > 0) void store.updateProgress(award).then(setProgress);
      return go(workoutPending.current ? 'workoutrun' : 'path');
    }
    if (from === 'workout') {
      const wasToday = drillToday.current;
      drillToday.current = false;
      coachInit.current = null;
      // owner 2026-12-23: today's technique block (the matrix plan, `keys`) whose coach run reached its own end — nothing left to
      // go on to, or its time — is over; it is never reopened for the minutes still on its clock (the same exercises again)
      const w0 = wrunRef.current;
      const cur = w0 && !w0.finished && w0.day === today ? w0.blocks[w0.at] : undefined;
      if (wasToday && w0 && cur && isTodayTech(cur) && !hasCoachRun(todayRunKey(matrixInst(drillSettingsOf(s).instrument)), undefined, undefined, { as: 'day' })) saveRun({ ...nextBlock(w0), between: cur.id });
      // fix list 2026-12-02 item 7 (one decision owner): a block's coach run that reached its own end (its saved run
      // cleared) ends the block — credited with the active time played, and never reopened for the minutes the active
      // clock still shows (the coach's clock and the workout's had decided apart: "we'll come back", then the same
      // exercise again). Stopped by the player, the run stays saved and Continue resumes it.
      const lb = liveBlock.current;
      const wr = wrunRef.current;
      if (lb?.coach && wr && !wr.finished && wr.day === today) {
        const b = wr.blocks.find((x) => x.id === lb.id);
        if (b && !hasCoachRun(blockRunKey(wr, b), undefined, undefined, { as: 'day' })) {
          flushLive();
          liveBlock.current = null;
          const r2 = wrunRef.current;
          if (r2 && !r2.finished && r2.blocks[r2.at]?.id === lb.id) saveRun({ ...nextBlock(r2), between: lb.id });
        }
      }
    }
    if (from === 'repertoire') {
      // A repertoire item practiced as drills: one result for the item (score = clean takes / takes), with the course;
      // a queue run with no drill reference (a piece page's Melody / Voicings / Comping) writes its repertoire-* row.
      const done = run ? writeRunRow(run, takes, clean) : null;
      if (done) void done.then(setProgress);
      // back to the piece's page it was opened from
      return backToRep(() => openRep({}));
    }
    const tech = from === 'path' && step?.kind === 'tech' ? step : null;
    const done = techResult(tech ? tech.id : run?.label ?? 'technique', takes, clean, run);
    if (done && !tech && from !== 'path') void done.then(setProgress);
    if (tech) {
      // A technique level from the path: one result for the session (history → streak, teacher, workout, the step's stars).
      const to = workoutPending.current ? 'workoutrun' : 'path';
      // §3.1: the path opens on the step's closing sheet when the run opened it (Path shows it only for an opened step)
      if (clean > 0 && to === 'path') pathSheetFor.current = tech.id;
      if (done)
        void done.then((p) => {
          setProgress(p);
          notePathResult(p, tech);
        });
      return go(to);
    }
    if (from === 'path') {
      // A `drills` game step: its own stars from the takes (the larger of the screen's and the run's counts), and the
      // workout credit only inside the written row's then (never with an older row)
      const stars = step && step.kind === 'game' && step.id.endsWith(':drills') ? drillsGameStars(takes, clean, run) : 0;
      if (step && stars > 0 && settings) updateSettings({ pathFacts: recordStep(settings.pathFacts ?? {}, step.id, stars, new Date().toISOString()) });
      if (done) void done.then((p) => (setProgress(p), creditWorkoutApp(p, step, stars > 0)));
      return go(workoutPending.current ? 'workoutrun' : 'path');
    }
    if (from === 'assign') {
      // the level's page (a level assignment) closes with it
      setDrillsKey(null);
      setDrillsLevel(null);
      // §5.2: only the takes in the required channel count (a take with the notation shown doesn't meet "by ear")
      const x = activeAssign.current;
      const req = x?.opts?.channel;
      const tl = x?.tally ?? emptyTally();
      if (req && req !== 'free') {
        if (tl.takes > 0) submitAssign(tl.clean / tl.takes, { takes: tl.takes, clean: tl.clean });
        else activeAssign.current = null;
      } else if (takes > 0) submitAssign(clean / takes, { takes, clean });
      // played on the level's page (runs inside the technique screen): the takes counted on the way
      else if (tl.takes > 0) submitAssign(tl.clean / tl.takes, { takes: tl.takes, clean: tl.clean });
      else activeAssign.current = null;
      // fix list 2026-12-02 item 5: homework opened by the workout's teacher block goes on with the workout — the block
      // is credited with the session's active time and the run screen shows what comes next (it used to land on Home)
      if (run?.fromWorkout || workoutPending.current) {
        if (done) void done.then((p) => noteWorkoutResult(p, null));
        return go('workoutrun');
      }
      // owner 2026-11-27: after homework, Home with the homework card (the next one marked), not the Community page
      afterAssign.current = true;
      return go('home');
    }
    // every other session (owner 2026-12-22: opened in Drills, it ended in Insights): back to where it was opened
    if (!from) return go('drills');
    leaveSession(from, run);
  };

  // ---- How a course starts (docs/SPEC-COURSE-START.md): welcome → setup → taste → first win → what next ----
  const activeC: CourseId = settings?.activeCourse ?? 'ear';
  const cStart = settings?.courseStart?.[activeC];
  /** SPEC-COURSE-ENTRY §2.1: the facts the stage reads (the row's self-ratings, the check, a level-test result). */
  const stageFacts = (c: CourseId, st: Settings) => ({ needsSetup: setupNeeded(c, st), selfRatings: COURSE_DEFS[c].entry.selfRatings, tested: levelTested(c, progress.testsDone, Object.keys(startsNow())) });
  const cStage = settings ? stageOf(cStart, stageFacts(activeC, settings)) : 'done';
  /** The pending entry (§2.1): adding a course shows its Tracks step before anything is committed. */
  const pendingAdd = settings?.courseEntry?.kind === 'add' && settings.courseEntry.course ? settings.courseEntry : null;
  /** After a stored step: the taste starts at once when that is the next stage (no screen in between). */
  const afterStep = (m: CourseStartMap | undefined, c: CourseId, report?: SelfReport) => {
    if (settings && stageOf(m?.[c], stageFacts(c, settings)) === 'taste') startTaste(report);
  };
  const [csWelcomeAgain, setCsWelcomeAgain] = useState(false);
  /** The taste's takes (playing tastes): best note accuracy and bars played, for the measured first win. */
  const tasteTake = useRef({ acc: 0, bars: 0 });
  /** Find my level, per course: the playing test (instruments), the voice placement, the ear placement (ear / jazz). */
  const findLevel = () => {
    // the mockup's scope sheet (lt-scope): the whole course preselected, in every course (Ear included)
    const first = ltTestUnits(activeC, { tracks: tracksOf(s, activeC).tracks }).find((u) => u.probe && !u.repertoire);
    if (first) return setLtScopeSheet({ area: first.area, on: 'course' });
    openLevelTest();
  };
  /** The jazz "I play well" taste: sung by a singer, played by a pianist or bassist (owner 2026-11-11). */
  // SPEC-JAZZ-FOLD: a course in jazz focus opens with its jazz taste.
  const tasteJazz = (c: CourseId) => jazzFocusOn(s, c);
  // SPEC-COURSE-ENTRY L17: what the course says to this learner follows their track (a classical-only pianist reads no jazz blues)
  const entryTrack = (c: CourseId): TrackId | null => entryTrackOf(c, hasTracks(c) ? tracksOf(s, c).tracks : undefined);
  /** A sung taste in progress (the vocal level's result is its first win). */
  const tasteVocal = useRef<{ course: CourseId; level: number; since: string } | null>(null);
  const startTaste = (report?: SelfReport) => {
    if (!settings) return;
    const c = activeC;
    const def = tasteFor(c, report ?? cStart?.report, tasteJazz(c), entryTrack(c));
    updateCourseStart((m) => markTasteOpened(m, c, new Date().toISOString()));
    setCsWelcomeAgain(false);
    if (def.run.kind === 'vocal') {
      tasteVocal.current = { course: c, level: def.run.level, since: new Date().toISOString() };
      toolFrom.current = 'home';
      setVocalWarmup(false);
      setVocalLevel(def.run.level);
      go('vocal');
      return;
    }
    if (def.run.kind === 'lesson') {
      // Saved after every answer under taste:<course>: an abandoned taste continues where it stopped.
      openGenerated(tasteLesson(def, (Date.now() ^ (Math.random() * 1e9)) >>> 0), undefined, false, { key: `taste:${c}`, title: def.title[s.uiLang] });
      return;
    }
    beginRun({ origin: 'drills', label: 'technique', drillFrom: 'taste', chartQueue: tasteDrills(def, { drumPad: drumMicOf(settings.drumKit) === 'pad' }) });
    tasteTake.current = { acc: 0, bars: 0 };
    go('drills');
  };
  /** Day 3 (SPEC-COURSE-START): the first "real music" moment — a full chorus with the band, measured; Toni on its card. */
  const realRun = useRef<CourseId | null>(null);
  const realVocal = useRef<{ course: CourseId; level: number; since: string } | null>(null);
  const startReal = () => {
    if (!settings) return;
    const c = activeC;
    const def = realMusicFor(c, cStart?.report, entryTrack(c));
    updateCourseStart((m) => markRealOpened(m, c, new Date().toISOString()));
    if (def.run.kind === 'vocal') {
      realVocal.current = { course: c, level: def.run.level, since: new Date().toISOString() };
      toolFrom.current = 'home';
      setVocalWarmup(false);
      setVocalLevel(def.run.level);
      go('vocal');
      return;
    }
    if (def.run.kind === 'lesson') {
      // Saved after every answer under real:<course>: an abandoned one continues where it stopped.
      openGenerated(tasteLesson(def, (Date.now() ^ (Math.random() * 1e9)) >>> 0), undefined, false, { key: `real:${c}`, title: def.title[s.uiLang] });
      return;
    }
    beginRun({ origin: 'drills', label: 'technique', drillFrom: 'taste', chartQueue: realDrills(def, { drumPad: drumMicOf(settings.drumKit) === 'pad' }) });
    realRun.current = c;
    tasteTake.current = { acc: 0, bars: 0 };
    go('drills');
  };
  const realDrillsDone = (run: AppRun | null, c: CourseId, takes: number, clean: number) => {
    const t0 = Math.max(takes, run?.tally.takes ?? 0);
    const c0 = Math.max(clean, run?.tally.clean ?? 0);
    const xp = run?.tally.xp ?? 0;
    const x = tasteTake.current;
    const done = techResult('technique', t0, c0, run);
    if (done) void done.then(setProgress);
    // Only measured practice counts: left before its first take, the offer stays on Home ("Continue").
    if (t0 > 0) updateCourseStart((m) => markRealDone(m, c, { kind: 'drills', takes: t0, clean: c0, ...(x.acc > 0 ? { acc: x.acc } : {}), bars: x.bars, xp }, new Date().toISOString()));
    go('home');
  };
  const tasteDrillsDone = (run: AppRun | null, takes: number, clean: number) => {
    const rc = realRun.current;
    if (rc) {
      realRun.current = null;
      return realDrillsDone(run, rc, takes, clean);
    }
    const c = activeC;
    const t0 = Math.max(takes, run?.tally.takes ?? 0);
    const c0 = Math.max(clean, run?.tally.clean ?? 0);
    const xp = run?.tally.xp ?? 0;
    const x = tasteTake.current;
    const done = techResult('technique', t0, c0, run);
    if (done) void done.then(setProgress);
    // Only measured practice counts: a taste left before its first take stays "continue" on Home and Path.
    if (t0 > 0) {
      updateCourseStart((m) => markTasteDone(m, c, { kind: 'drills', takes: t0, clean: c0, ...(x.acc > 0 ? { acc: x.acc } : {}), bars: x.bars, xp }, new Date().toISOString()));
      return go('coursestart');
    }
    go('home');
  };
  /** Home / Path first-run CTA: the welcome card and setup, or straight into the taste (an abandoned one resumes). */
  const continueCourseStart = () => (cStage === 'taste' ? startTaste() : go('coursestart'));
  const onCourseReport = (r: SelfReport) => {
    if (!settings) return;
    const c = activeC;
    updateCourseStart((m) => reportCourse(m, c, r, new Date().toISOString()));
    // Onboarding's first course: the self-report is the quick questionnaire's level (it was asked here, not there).
    if (cStart?.fromOnboarding && !cStart.report) {
      const ir = onboardingIntake(settings.courses?.length ? settings.courses : [c], levelOfReport(r));
      updateSettings({ ...ir.patch, pathFacts: unfreezeIfEarly(settings.pathFacts) });
    }
    setCsWelcomeAgain(false);
    // Zoom-out D #6: a complete beginner on a rated course gets the lowest prior, never the 1-5 screen
    if (r === 'new' && COURSE_DEFS[c].entry.selfRatings && !s.channelSelf?.[c]) updateSettings({ channelSelf: { ...(s.channelSelf ?? {}), [c]: BEGINNER_SELF } });
    const after = reportCourse(settings.courseStart, c, r, new Date().toISOString());
    const next = () => afterStep(after, c, r);
    // The course opener (owner 2026-11-18): once per course, right after the self-report and before the taste.
    if (openersOn && !courseOpenerSeen(settings.openers, c)) {
      updateSettings({ openers: markCourseOpener(settings.openers, c, new Date().toISOString()) });
      setOpener({ spec: { kind: 'course', course: c, report: r, replay: false, taste: tasteFor(c, r, tasteJazz(c), entryTrack(c)).title, jazz: jazzOpenIn(s, c), track: entryTrack(c), minutes: paceOf(s.pace, c, s).minutes }, then: next });
      return;
    }
    next();
  };
  useEffect(() => {
    const e = entryReport.current;
    if (!e || route !== 'coursestart' || pendingAdd || e.course !== activeC || cStage !== 'welcome') return;
    entryReport.current = null;
    onCourseReport(e.report);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, activeC, cStage, !!pendingAdd]);
  const csNow = () => new Date().toISOString();
  const leaveWin = (then: () => void) => {
    updateCourseStart((m) => markWinSeen(m, activeC, csNow()));
    then();
  };
  // Existing players: a course with progress and no start state counts as started — never the welcome (once loaded).
  useEffect(() => {
    if (!settings || !progressReady) return;
    const m = migrateCourseStart(settings.courseStart, settings.courses?.length ? settings.courses : [settings.activeCourse ?? 'ear'], courseFactsOf(settings, progress));
    if (m !== settings.courseStart) updateCourseStart(() => m);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressReady, settings?.courses, settings?.activeCourse, realHistoryLen]);
  // The course-start screen shows only welcome / setup / the first win; anything else goes back to Today.
  useEffect(() => {
    if (route === 'coursestart' && settings && !opener && !pendingAdd && (cStage === 'done' || (cStage === 'taste' && !csWelcomeAgain))) go('home');
    // E4 "Find my level": its result is the first win (the taste's first-win screen belongs to the taste)
    if (cStage === 'win' && cStart?.startChoice === 'test' && !cStart.tasteDoneAt) updateCourseStart((m) => markWinSeen(m, activeC, new Date().toISOString()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, cStage, csWelcomeAgain, opener, !!pendingAdd]);

  /** A game step of the path (0.38): stars from the game's accuracy (≥ 60 % = 1, 80 % = 2, 95 % = 3). */
  const noteGameStep = (game: string, score: number, detail: unknown) => {
    const ps = pendingStep.current;
    if (!ps || ps.kind !== 'game' || !ps.id.endsWith(`:${game}`) || !settings) return;
    pendingStep.current = null;
    const d = (detail ?? {}) as Record<string, unknown>;
    const acc = gameAccuracy(game, score, d);
    // A step with a tier (GAMES_TIERS_PLAN): 3 stars when the run met the rule at that tier or above, else at most 2.
    const stars = ps.tier ? tierStepStars(ps.tier, isTier(d.tier) ? d.tier : null, isTier(d.tier) && clearsRun(game, d.tier, score, d), acc) : starsOfShare(acc);
    updateSettings({ pathFacts: recordStep(settings.pathFacts ?? {}, ps.id, stars, new Date().toISOString()) });
  };
  /** The tier a game opens at (GAMES_TIERS_PLAN §2.2); a path game step asks for its own tier. */
  const tierFor = (g: string): TierInfo => {
    const info = tierInfo(g, ratingsOf(progress), progress.gameTiers?.[tierKey(g)], s.activeCourse ?? 'ear', s.courses);
    const ps = pendingStep.current;
    const chg = challengeRun.current;
    if (chg && chg.game === tierKey(g) && !(ps && ps.kind === 'game' && ps.id.endsWith(`:${g}`))) return { ...info, forced: chg.tier };
    return ps && ps.kind === 'game' && ps.tier && ps.id.endsWith(`:${g}`) ? { ...info, forced: ps.tier } : info;
  };
  /** A tiered run's score goes to the week's game board (friends, per tier) when signed in. */
  const noteGameBest = (g: string, score: number, detail: unknown) => {
    keepGameTake(g, detail);
    const tier = (detail as { tier?: unknown } | null)?.tier;
    if (user && isTier(tier)) void submitGameBest(g, tier, score);
    // A "beat my score" run: the result against the friend's score, once.
    const chg = challengeRun.current;
    if (chg && chg.game === tierKey(g)) {
      challengeRun.current = null;
      const he = s.uiLang === 'he';
      setAwardToast(score > chg.score ? (he ? `עברתם את ${chg.from}: ${score} מול ${chg.score}` : `You beat ${chg.from}: ${score} vs ${chg.score}`) : he ? `${chg.from}: ${chg.score} · אתם: ${score}` : `${chg.from}: ${chg.score} · you: ${score}`);
    }
  };
  /** P14: after the questionnaire or the level test, a current unit under half done is rebuilt. */
  const unfreezeIfEarly = (facts: Settings['pathFacts']): Settings['pathFacts'] => {
    const units = facts?.units ?? [];
    const last = units[units.length - 1];
    if (!last) return facts;
    const done = last.steps.filter((id) => (facts?.steps?.[id]?.stars ?? 0) > 0).length;
    return done < last.steps.length / 2 ? { ...facts, units: units.slice(0, -1) } : facts;
  };
  const seenPlacement = useRef<string | null>(null);
  /** After a session: a path step's stars (P10), or a test-out's ✓ by test (P16). */
  /**
   * §4.2.1: without `step` (Lesson and Vocal) it reads pendingResult — but while a run is live it makes no step read and
   * no workout credit at all (the run's own exit owns both); with `step` (an own exit's detached step, or null for none)
   * both reads use it, so a step opened while the write resolved can never take this row's credit.
   */
  const notePathResult = (p: Progress, step?: PStep | null) => {
    // SPEC-LEVEL-TEST §6.3: the active course's ✓ shown before this result (the pre-result view) is written first, so a
    // lower re-test in this result can never compute it away; the new view's ✓ follow from the post-render writer
    {
      const c = s.activeCourse ?? 'ear';
      const keys = newlyTicked(c, pathView, new Set(Object.keys(daysOf(p.axisRows, 'ticked'))));
      if (keys.length) void store.recordAxisRows(daysRows('ticked', keys, dayNumber(localDay(new Date())))).then(setProgress);
    }
    const own = step !== undefined;
    const live = !own && !!runRef.current;
    noteRepSession(p);
    const lastR = lastRealResult(p.history);
    // An assigned lesson / topic just finished: its result goes to the teacher (0.52).
    const asg = activeAssign.current;
    if (asg && (asg.a.kind === 'lesson' || asg.a.kind === 'topic') && lastR && lastR.sessionId !== asg.after && lastR.total > 0) submitAssign(lastR.firstTry / lastR.total, { firstTry: lastR.firstTry, total: lastR.total, xp: lastR.xp });
    {
      // The workout's credit first (it needs the step id before the path's pending step is cleared).
      const ps0 = own ? step : live ? null : pendingStep.current;
      // N12: a technique step is credited only once its level's measured rule passes (workoutCreditsStep); the
      // session's minutes still count for a block started from the workout.
      const done0 = ps0 && lastR && lastR.sessionId !== ps0.after && !ps0.testOut && workoutCreditsStep(ps0, lastR.firstTry, lastR.total, p.drillItems ?? {}, drillSettingsOf(settings ?? DEFAULT_SETTINGS).keyOrder) ? ps0.id : null;
      if (!live && lastR && (!ps0 || lastR.sessionId !== ps0.after)) noteWorkoutResult(p, done0, ps0?.id ?? null);
    }
    if (lastR?.lessonId === 'placement' && lastR.sessionId !== seenPlacement.current && settings) {
      seenPlacement.current = lastR.sessionId;
      updateSettings({ pathFacts: unfreezeIfEarly(settings.pathFacts) });
      // SPEC-PLACEMENT §9.1: the Ear areas' placedTier from the row's set items (asked, not derived, never `timing`)
      const earRows = earTestRows(p, lastR.items ?? [], lastR.completedAt);
      if (earRows) void store.recordAxisRows(earRows).then(setProgress);
      // Keys players: the level test continues with its technique section (spec AI §13).
      if (!lastR.lessonId.includes('domain') && (s.midiInput || settings.instrument === 'keys' || settings.instrument === 'guitar' || settings.instrument === 'bass' || ((settings.intake as Intake | null | undefined)?.plays ?? []).includes('keys'))) techAfterPlacement.current = true;
    }
    const ps = own ? step : live ? null : pendingStep.current;
    const r = lastRealResult(p.history);
    if (!ps || !r || r.sessionId === ps.after || !settings) return;
    if (!own) pendingStep.current = null;
    const at = new Date().toISOString();
    if (ps.testOut) {
      // its answers are spent: "above this unit" is asked again only on new ones
      updateSettings((cur) => ({ recalSnooze: { ...(cur.recalSnooze ?? {}), [TEST_OUT_AT]: at } }));
      const passed = testOutPassed(ps.testOut, (r.items ?? []).map((it) => ({ id: it.id, correct: it.correct })));
      if (passed.length) {
        updateSettings((cur) => ({ pathFacts: { ...(cur.pathFacts ?? {}), tests: { ...(cur.pathFacts?.tests ?? {}), ...Object.fromEntries(passed.map((id) => [id, at])) } } }));
        // §6.3: a unit test-out's steps enter the durable ✓ set at once
        void store.recordAxisRows(daysRows('ticked', passed.map((id) => tickKey(s.activeCourse ?? 'ear', id)), dayNumber(localDay(new Date())))).then(setProgress);
        void store.updateProgress((q) => ({ ...q, counts: bumpCount(q.counts, 'stepsByTest', passed.length) })).then(setProgress);
      }
      return;
    }
    // BASS_AUDIT A4: a technique step is passed only by its level's measured rule (3 clean takes at the target tempo,
    // derived by withLadderFacts) — never by one session's clean share.
    if (ps.kind === 'tech') return;
    const stars = stepStars(ps.kind, r.firstTry, r.total);
    // SPEC-PATH-ROLE §4: the questions passed and the checkpoint has a technique part — it is recorded after that part.
    if (ps.kind === 'check' && checkTech.current?.id === ps.id) {
      if (stars > 0) {
        checkTech.current.qStars = stars;
        setCheckTechWaiting(true);
        return;
      }
      checkTech.current = null;
    }
    updateSettings({ pathFacts: recordStep(settings.pathFacts ?? {}, ps.id, stars, at) });
    if (ps.kind === 'check' && stars > 0) {
      // Path awards (spec AG §5): units finished, checkpoints at 3 stars.
      void store
        .updateProgress((q) => {
          let c = bumpCount(q.counts, 'units', 1);
          if (stars === 3) c = bumpCount(c, 'checkpoints3', 1);
          return { ...q, counts: c };
        })
        .then(setProgress);
    }
  };

  // ---- today's workout (spec AH): suggested, editable, and one system with the path (§9) ----
  const now0 = new Date();
  // W9: a workout belongs to the day it started; until 04:00 yesterday's unfinished one continues.
  const yday = localDay(new Date(now0.getTime() - 86400000));
  // SPEC-PRACTICE-SESSION §2: the run and today's edits belong to the day and the active course.
  const wCourse = courseOf(s.activeCourse).id;
  const loadRun = (day: string): WorkoutRun | null => pickRun(loadSlot<WorkoutRun>(runSlotKey(day, wCourse))?.data, loadSlot<WorkoutRun>(legacyRunSlotKey(day))?.data, wCourse);
  const today = now0.getHours() < 4 && loadRun(yday)?.finished === false ? yday : localDay(now0);
  // owner default 2026-12-08 (acceptance WK, Q9): today's workout begun and not done — after a reload Today leads with
  // Continue: no jump-ahead offer and no badge card over it until the workout is done or ended
  const midWorkout = (() => {
    const r = loadRun(today);
    return !!r && !r.finished && (r.at > 0 || Object.values(r.used ?? {}).some((v) => v > 0));
  })();
  midWorkoutRef.current = midWorkout;
  const nudge = s.workoutNudge && s.workoutNudge.until >= today ? s.workoutNudge.delta : 0;
  // BUILD-PLAN phase 2: a window up to 180 minutes (SPEC-DAILY-WORKOUT §4).
  // SPEC-PRACTICE-SESSION §7: the daily practice setting (30 by default) replaced the intake's 5 / 10 / 20.
  // owner 2026-12-20: today's length from the minutes chip (today only, the today-edit slot), else the daily length
  const baseMinutes = Math.max(5, Math.min(180, todayMinutesFor(s.workoutToday, today, wCourse) ?? dailyMinutesOf(s) + nudge));
  baseMinutesRef.current = baseMinutes;
  // SPEC-PATH-TODAY-PRACTICE §5.1: the open class assignments, today's share (spread until the due date by default).
  // 0.151.2: the teacher block serves only what is still open — the class list marks lessons alone done, so a passed
  // drill / topic / chart assignment (the student's own list) drops out, and with none left the block goes and its
  // minutes go back to the plan
  // fix list 2026-12-02 item 5: and an assignment already worked today (sent, even below its pass bar) is not served
  // again today — it stays on Home as sent, and the block goes on to the rest of the workout
  const assignedOpen = useMemo(() => {
    const day = localDay(new Date());
    const done = assignMine.filter((a) => assignState(a) === 'passed' || workedToday(a.submissions, day, a.kind === 'drill' ? parseDrillRef(a.ref).minutes : null, (iso) => localDay(new Date(iso))));
    // course separation (owner 2026-12-05): only the active course's homework, as on the homework card
    return openTeacherWork(teacherWorkOfCourse(assigned, assignMine, courseOf(s.activeCourse).id), new Set(done.map((a) => a.id)));
  }, [assigned, assignMine, s.activeCourse]);
  const teacherTp = useMemo(() => teacherToday(teacherItems(assignedOpen), localDay(now0), baseMinutes), [assignedOpen, baseMinutes]); // eslint-disable-line react-hooks/exhaustive-deps
  // Learned pieces due for a review run (SPEC-PIECE §2.10): the pieces live in IndexedDB, so the count loads once a day
  // and again after the pieces screen closes.
  const [piecesDueN, setPiecesDueN] = useState(0);
  /** Counts arrivals at Today (sessionNeed's key). */
  const homeEpoch = useRef(0);
  const wasHome = useRef(false);
  // the current classical-library piece (the workout's Repertoire block may offer it)
  const [curPiece, setCurPiece] = useState<string | null>(null);
  // SPEC-WORKOUT-PICKER §5.2: the tune in progress on the active course's tunes track (the take store's `current`, else
  // the most recently played tune not yet counted)
  const curTune = useMemo(() => {
    const tt = tunesTracks().find((t) => t.course === s.activeCourse && tracksOf(s, t.course).tracks.includes(t.track as TrackId));
    const c = tt ? currentTuneOf(s.tunes?.[tuneStoreKey(tt)]) : null;
    return c ? { id: c.tuneId, role: c.role } : null;
  }, [s.tunes, s.activeCourse, s.courseTracks]); // eslint-disable-line react-hooks/exhaustive-deps
  // SPEC-REPERTOIRE-READING §2.9 (c): the pieces in progress' drill links (the workout's picks, the Drills marks)
  // P4 follow-up: a passage link opens the stage of its line at the passage's tier, never past the learner's reach (the
  // drills hub's level of the family through the one offer gate). The links follow the reach (loaded settings, a take),
  // not only the piece store's load.
  // (read by the Pieces screen only: never built on the way to Today)
  const onPieces = route === 'pieces';
  const pieceVariantIn = useMemo(() => (!onPieces ? undefined : { W: pianoGatesOf(s, drillSettingsOf(s), progress.drillItems ?? {}, startsNow()) ?? {}, items: progress.drillItems ?? {}, midi: !!s.midiInput, mic: !s.midiInput }), [onPieces, progress.drillItems, s.midiInput]); // eslint-disable-line react-hooks/exhaustive-deps
  const pieceReach = useMemo(() => drillReach(progress.drillItems ?? {}, drillSettingsOf(s).keyOrder, startsNow()), [progress.drillItems, progress.axisRows, s.drills?.keyOrder]); // eslint-disable-line react-hooks/exhaustive-deps
  const [storedPieces, setStoredPieces] = useState<StoredPiece[]>([]);
  const pieceLinks: PieceLinkOf[] = useMemo(() => pieceLinksOf(storedPieces, today, settings?.activeCourse === 'guitar' ? 'guitar' : 'piano', pieceReach), [storedPieces, today, settings?.activeCourse, pieceReach]);
  const pieceLevels = useMemo(() => pieceLevelsOf(pieceLinks), [pieceLinks]);
  useEffect(() => {
    if (route === 'pieces') return;
    let live = true;
    // the light store (storage/pieceStore.ts), not the Pieces screen chunk: Today never waits for the piece coach
    void loadStoredPieces()
      .then((ps) => live && (setPiecesDueN(piecesDue(ps, today).length), setCurPiece(currentLibraryPiece(ps)?.id ?? null), setStoredPieces(ps)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [today, route === 'pieces']); // eslint-disable-line react-hooks/exhaustive-deps
  /**
   * SPEC-PRACTICE-SESSION §3.2: what the coach measured for the active course — the area minutes of the last 7 days
   * (the practice-time ledger), how close technique and improvisation are to their targets, and the closed items that
   * slipped this week. Read again on Today and when the day or the course changes.
   */
  // L-024 (Drills took 9.9 s to open): read again on each ARRIVAL at Today, never on leaving it — leaving used to flip
  // the memo's key, which re-planned the whole daily workout (daPlan) on the way into Drills.
  if (route === 'home' && !wasHome.current) homeEpoch.current++;
  wasHome.current = route === 'home';
  const sessionNeed = useMemo(() => {
    if (!settings) return undefined;
    const cid = (settings.activeCourse ?? 'ear') as CourseId;
    const inst = cid === 'keys' || cid === 'guitar' || cid === 'bass' || cid === 'drums';
    try {
      const l = loadLedger();
      const items = progress.drillItems ?? {};
      return { week: weekAreaMinutes(l, today, cid, inst), ...(inst ? { close: closeness(items, today, improvCloseOf(improvAreaOf(cid, progress))), slipping: slippingItems(items, l, today) } : {}) };
    } catch {
      return undefined;
    }
  }, [today, homeEpoch.current, settings?.activeCourse]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Back after a gap (src/engine/comeback.ts), from the last practice day before today. */
  const lastPractice = useMemo(() => lastPracticeBefore([...Object.entries(progress.statsDays ?? {}).filter(([, v]) => (v?.ms ?? 0) > 0).map(([d]) => d), ...progress.history.map((h) => localDay(new Date(h.completedAt)))], today), [today, progress.history.length, progress.statsDays]); // eslint-disable-line react-hooks/exhaustive-deps
  const comeback = useMemo(() => comebackOf(lastPractice, today, baseMinutes), [lastPractice, today, baseMinutes]);
  const suggestion = useMemo(() => {
    // 0.61 (SPEC-COURSES): the workout belongs to the active course — its own areas, its goal, its warm-ups only.
    const course = courseOf(s.activeCourse);
    // D2: the technique tier sets the split (a beginner 85/15); without the jazz track repertoire plays beside technique.
    const dsW = drillSettingsOf(s);
    const techTier = course.id === 'keys' || course.id === 'guitar' || course.id === 'bass' ? matrixTierOf(s, dsW, progress.drillItems ?? {}, startsNow()) : undefined;
    // SPEC-WORKOUT-SUBAREA §8: the track record decides (no jazz track: the improvisation share is repertoire) and today's band style.
    const improvises = improvModeOf(tracksOf(s, course.id)) === 'improv';
    const inp: SuggestInput = { need: sessionNeed, techTier, improvises, ...(hasTracks(course.id) ? { tracks: tracksOf(s, course.id).tracks } : {}), improvStyle: improvStyleOf(tracksOf(s, course.id), course.id, today), teacher: teacherTp, tilt: activeTilt(s.aiTilt, today), total: baseMinutes, priorities: (s.intake as Intake | null | undefined)?.priorities ?? null, reviewsDue: new Set(dueReviews(progress.review, now0).map((r) => r.key)).size, singer: course.id === 'voice' && !leftOut(s, course.id, 'mic'), view: pathView, technique: s.drills?.inWorkout !== false && (course.id === 'keys' || course.id === 'guitar' || course.id === 'bass' || course.id === 'drums'), licksDue: course.id === 'drums' || (course.id === 'ear' && !jazzOpenIn(s, 'ear')) ? 0 : dueLicks(s.lickBook?.review, now0).length - phrasesDueCount(s.lickBook, now0.toISOString()), phrasesDue: course.id === 'keys' || course.id === 'guitar' || course.id === 'bass' || course.id === 'voice' ? phrasesDueCount(s.lickBook, now0.toISOString()) : 0, piecesDue: course.id === 'ear' ? 0 : piecesDueN, repDue: course.id === 'ear' ? null : repDueKey(progress.history, course.id, today), pathMode: coursePathMode(s, course.id), course: course.id, day: today, jazz: jazzFocusOn(s, course.id) ? 'focus' : jazzOpenIn(s, course.id) ? 'on' : 'off' };
    // docs/BUILD-DA-SLICE-1.md: the new daily workout (DA v16.5) on the courses it plans, unless the learner chose the
    // classic one; every pick through the one offer gate. Any failure falls back to the classic plan. SPEC-WORKOUT-PICKER
    // §12.2 (owner 2026-12-20): one automatic plan — no saved templates, no manual block composition.
    if (daOn(s, course.id)) {
      try {
        const da = daPlan({ s, starts: startsNow(), ds: dsW, items: progress.drillItems ?? {}, course: course.id, day: today, now: sessionStamp(today), T: Math.max(5, baseMinutes - (teacherTp ? teacherTp.minutes - teacherTp.extend : 0)), reviewsDue: inp.reviewsDue, view: pathView, ...(comeback?.back ? { back: true } : {}), midi: !!s.midiInput, input: !!s.midiInput || !leftOut(s, course.id, 'mic'), ...(course.id === 'keys' ? { currentPiece: curPiece, currentTune: curTune } : {}), ledger: ledgerFromDays(dayRowsOf(progress.axisRows), course.id), testClean: testCleanNow, ...(pieceLinks.length ? { pieceLinks } : {}), studioSessions: studioSessionsOf(axisReaders(progress.axisRows).improvLog(course.id), Object.values(progress.drillItems ?? {}).flatMap((st) => (st.history ?? []).map((h) => Date.parse(h.at)))), ...(course.id === 'voice' ? { voice: { vocal: progress.vocal, axisRows: progress.axisRows, mic: !leftOut(s, course.id, 'mic') } } : {}), round: (claimed) => {
          // SKILLS-FIX §1.4: the session's round after the warm-up (never its material)
          const c = planBlockRound({ ...roundWorld(course.id), claimed });
          return c ? { area: c.area, t: c.t, minutes: c.minutes } : null;
        } });
        // owner 2026-12-11: an accepted coach tilt is this week's one reason line (the change and its measured fact)
        if (da) return { blocks: withTeacher(da.blocks, teacherTp), reason: da.tilt ? daTiltLine(da.tilt) : null, da };
      } catch (e) {
        console.warn('daily plan: falling back to the classic workout', e);
      }
    }
    // SPEC-PRACTICE-SESSION §3.2: the one reason line for the biggest need-based move (said in the course's own words)
    const why = sessionReason(inp);
    return { blocks: suggestWorkout(inp), reason: why ? reasonLine(why, improvMode(course.id, improvises)) : null, da: null as DaPlan | null };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathView, baseMinutes, s.examPrep, s.courseSet, s.jazzOpen, s.styleFocus, s.courseTracks, s.trackLead, s.styleTaste, s.aiTilt, s.mode, progress.review.length, today, progress.history.length, piecesDueN, curPiece, curTune, pieceLinks, teacherTp, sessionNeed, s.dailyPlan, s.pace, s.practiceDays, s.midiInput, progress.drillItems, progress.vocal, progress.axisRows, comeback?.back]);
  // Zoom-out D #5: back after a gap of COMEBACK_GAP_DAYS or more, today's suggestion is one short, easy block, never the
  // full-length plan; after more than RETURN_GAP_DAYS the return session (src/engine/comeback.ts): it, then the cold checks.
  const suggestedWorkout = comeback?.back ? returnBlocks(suggestion.blocks, comeback.minutes, suggestion.da?.back) : comeback ? comebackBlocks(suggestion.blocks, comeback.minutes) : suggestion.blocks;
  // Today's edits keep the teacher's section (it is added, never replaced: §5.1).
  const todayEdits = todayEditsFor(s.workoutToday, today, wCourse);
  const wFocus: SessionFocus = todayFocusFor(s.workoutToday, today, wCourse);
  const todayBlocks = todayEdits ? withTeacher(todayEdits, teacherTp) : suggestedWorkout;
  const [wrun, setWrun] = useState<WorkoutRun | null>(() => loadRun(today));
  useEffect(() => {
    setRunEnded(!!wrun?.finished);
    // a new run starts clean: the last session's badges never show on the next end screen
    if (!wrun?.finished) setSessionBadges(null);
  }, [wrun?.finished]);
  // switching course (or the day turning) brings that course's own run back
  const runKey = `${today}|${wCourse}`;
  const [wrunKey, setWrunKey] = useState(runKey);
  const wrunNow = wrunKey === runKey ? wrun : loadRun(today);
  if (wrunKey !== runKey) {
    setWrunKey(runKey);
    setWrun(wrunNow);
  }
  const wrunRef = useRef(wrunNow);
  wrunRef.current = wrunNow;
  /** A new run of today's session in the active course (its id, course and focus go into the session record). */
  const newRun = (blocks: Block[]) => startRun(today, blocks, { id: `${today}:${wCourse}:${Date.now().toString(36)}`, course: wCourse, focus: wFocus });
  /** SPEC-CROSS-MODULE-CREDIT §2.5: in-workout time not yet in the day credit log, per block (flushed every 20 s, at a
   *  block change and at the end, so the log is not rewritten every few seconds). */
  const runDelta = useRef<Record<string, number>>({});
  const saveRun = (r: WorkoutRun | null, o?: { fromLog?: boolean }) => {
    const prev = wrunRef.current;
    setWrun(r);
    wrunRef.current = r;
    // the run's own bookings go into the one log (a refresh from the log is not booked again)
    if (r && prev && !o?.fromLog && prev.day === r.day && (prev.id ?? '') === (r.id ?? '')) {
      const d = runDelta.current;
      for (const b of r.blocks) {
        const inc = (r.used[b.id] ?? 0) - (prev.used[b.id] ?? 0);
        if (inc > 0) d[b.id] = (d[b.id] ?? 0) + inc;
      }
      const course = (r.course ?? wCourse) as CourseId;
      for (const [id, ms] of Object.entries(d))
        if (ms >= 20000 || r.finished || prev.at !== r.at) {
          delete d[id];
          void recordTake({ course, module: 'workout', sitting: r.id ?? `run:${r.day}`, block: id, activeMs: ms, soundingMs: ms }).catch(() => {});
        }
    }
    if (r && !r.focus?.startsWith('key:') && !r.focus?.startsWith('rung:') && !r.focus?.startsWith('item:') && !r.focus?.startsWith('family:')) {
      // §2.5: the day's plan record follows the run's blocks (an edit, +5 min or a goal change writes rev + 1)
      const sig = JSON.stringify(r.blocks.map((b) => [b.id, b.minutes, b.target]));
      if (sig !== planSig.current) {
        planSig.current = sig;
        const plan = dayPlanOf((r.course ?? wCourse) as CourseId, r.day, r.blocks);
        if (plan) void writeDayPlan(plan, r.day).catch(() => {});
      }
    }
    if (r) {
      const course = r.course ?? wCourse;
      saveSlot(runSlotKey(r.day, course), { title: s.uiLang === 'en' ? "Today's workout" : 'האימון של היום', route: 'home', done: r.at, total: r.blocks.length, data: { ...r, course } });
      // the day-only slot from before the course key: its run now lives under the course
      if (loadSlot(legacyRunSlotKey(r.day))) clearSlot(legacyRunSlotKey(r.day));
      // SPEC-PRACTICE-SESSION §8: the session reached its end (or End early) — its record; the day counts for the streak
      if (r.finished && prev && !prev.finished && prev.day === r.day) {
        const rec = sessionRecordOf(r, { course, id: `${r.day}:${course}:${Date.now().toString(36)}` });
        // §11.4: a session at its planned length or more pays +10; the weekly goal (+100) and four full weeks (+200)
        // are checked with it; this week's Momentum is kept (next week's boost reads it)
        if (rec.activeMs > 0)
          void store
            .recordSession(rec)
            .then(async (p) => {
              const goals = { daysGoal: practiceDaysOf(s), minutesGoal: weeklyGoalMin(s) };
              const mo = momentumOf(p, loadLedger(), goals, localDay(new Date()));
              const wk = weekStartOf(rec.day);
              if (mo.now && p.momentumWeeks?.[mo.weeks[mo.weeks.length - 1].week] !== mo.now.score) await store.patchRewards((q) => ({ ...q, momentumWeeks: { ...Object.fromEntries(Object.entries(q.momentumWeeks ?? {}).slice(-30)), [mo.weeks[mo.weeks.length - 1].week]: mo.now.score } }));
              const paid = await store.payBonuses([sessionBonus(rec, wk), ...weeklyBonuses(mo.weeks, goals)], course);
              return paid.progress;
            })
            .then(setProgress)
            .catch(() => {});
      }
    }
    // §9.4: the minutes each area with waiting path steps gets today (the "keeps waiting" question reads 5 days of it)
    if (r) {
      // docs/BUILD-DA-SLICE-1.md: the areas the new daily workout practised today (the week's count and the doses)
      if (r.blocks.some((b) => b.id.startsWith('da-'))) {
        const ax = practisedAxes(r);
        if (ax.length) saveCover(noteCover(loadCover(), (r.course ?? wCourse) as CourseId, sessionStamp(r.day), ax));
      }
      const waitingNow = [...unitRemaining(pathView).byArea.entries()].filter(([, n]) => n > 0).map(([a]) => a);
      if (waitingNow.length) logAreaDay(r.day, areaMinutes(r, waitingNow));
      // the path's "in workout" note (§9.4): steps finished inside today's run
      for (const id of r.steps) noteStepInWorkout(id);
    }
  };
  /**
   * SPEC-PRACTICE-SESSION §5 / §6: the end screen of a finished (or ended) session — its record, the totals before and
   * after it, the ledger's week / month / year, the streak, the week ring and Momentum, today's main item as the graph,
   * tomorrow's length, and the one-time "raise the goal" question.
   */
  const sessionEndOf = (r: WorkoutRun): Omit<WorkoutDebriefProps, 'lang' | 'feedback'> => {
    const he = s.uiLang === 'he';
    const course = (r.course ?? wCourse) as CourseId;
    const rec0 = sessionRecordOf(r, { course });
    const stored = progress.sessions?.find((x) => x.id === rec0.id);
    const rec = stored && stored.activeMs >= rec0.activeMs ? stored : rec0;
    let sessions = progress.sessions ?? [];
    let totals = progress.sessionTotals;
    let before = progress.sessionEnd?.id === rec.id ? progress.sessionEnd.before : undefined;
    if (!stored || !totals) {
      const a = addSessionRecord(progress.sessions, progress.sessionTotals, rec);
      ({ sessions, totals } = a);
      before = progress.sessionTotals;
    } else if (progress.sessionEnd?.id !== rec.id) {
      // an older session's end screen (after a reload): the totals without it
      before = { finished: Math.max(0, totals.finished - (rec.finished ? 1 : 0)), totalMs: Math.max(0, totals.totalMs - rec.activeMs), longestMs: totals.longestMs };
    }
    // the session's main item: the drill item played most today (its best tempo over its last takes)
    const items = Object.values(progress.drillItems ?? {}).filter((x) => !!x && (x.history ?? []).some((h) => localDayOf(h.at) === r.day));
    const main = items.sort((a, b) => (b.history ?? []).filter((h) => localDayOf(h.at) === r.day).length - (a.history ?? []).filter((h) => localDayOf(h.at) === r.day).length)[0];
    const fam = main ? familyById(main.family) : undefined;
    const improvement = main && fam ? { name: { he: `${fam.title.he} · ${keyNameOf(main.key)}`, en: `${fam.title.en} · ${keyNameOf(main.key)}` }, unit: 'bpm' as const, pts: (main.history ?? []).slice(-10).map((h) => ({ day: h.at.slice(0, 10), v: h.bpm })) } : undefined;
    const wins = sessionWins.current.day === r.day ? sessionWins.current : { closed: [], keys: [] };
    const used = r.blocks.filter((b) => (r.used[b.id] ?? 0) > 0);
    const parts = [...new Set(used.map((b) => blockLabel(t, b.target, s.uiLang, b.id)))].slice(0, 5).map((x) => ({ he: x, en: x }));
    const reward: SessionReward = sessionReward({
      today: r.day,
      rec,
      sessions,
      ...(before ? { totalsBefore: before } : {}),
      totalsAfter: totals!,
      ledger: loadLedger(),
      history: progress.history ?? [],
      weekSettings: s,
      streak: gems.streak,
      weeklyGoalMin: weeklyGoalMin(s),
      dailyMin: dailyMinutesOf(s),
      closedToday: wins.closed,
      keysFilledToday: wins.keys,
      ...(improvement ? { improvement } : {}),
      ...(rec.stretchMs !== undefined || r.bandMs ? { stretchMs: rec.stretchMs ?? r.bandMs?.stretch ?? 0 } : {}),
      tomorrow: { minutes: dailyMinutesOf(s) },
      parts,
      ...(progress.raiseAskedOn ? { raiseAskedOn: progress.raiseAskedOn } : {}),
    });
    return {
      reward,
      momentum: momentumNow.now,
      onDone: () => go('home'),
      onTotals: () => openProgressTab('time'),
      onShare: () => {
        const line = (reward.big ? milestoneText(reward.big) : reward.small[0] ? milestoneText(reward.small[0]) : null)?.[s.uiLang] ?? '';
        const streakN = gems.streak.count;
        void shareCanvas(
          (ctx, w) => {
            ctx.textAlign = 'center';
            ctx.direction = he ? 'rtl' : 'ltr';
            ctx.fillStyle = '#FFD43B';
            ctx.font = '700 150px Rubik, system-ui, sans-serif';
            ctx.fillText(`${reward.minutes}`, w / 2, 330);
            ctx.fillStyle = '#f4f1ff';
            ctx.font = '600 56px Rubik, system-ui, sans-serif';
            ctx.fillText(he ? 'דקות אימון היום' : 'minutes of practice today', w / 2, 420);
            ctx.font = '500 46px Rubik, system-ui, sans-serif';
            const lines = [streakN > 0 ? (he ? `${countNoun(streakN, 'ימים', 'he')} ברצף` : `${countNoun(streakN, 'days', 'en')} in a row`) : '', line, he ? `השבוע: ${hm(reward.totals.weekMs, 'he')}` : `This week: ${hm(reward.totals.weekMs, 'en')}`].filter(Boolean);
            lines.forEach((l, i) => ctx.fillText(l, w / 2, 560 + i * 80));
          },
          `toneturn-session-${r.day}.png`,
          he ? `${reward.minutes} דקות אימון היום` : `${countNoun(reward.minutes, 'minutes', 'en')} of practice today`,
        );
      },
      onRaiseGoal: (yes) => {
        const day = localDay(new Date());
        void store.patchRewards((q) => ({ ...q, raiseAskedOn: day })).then(setProgress);
        if (yes && reward.raiseGoal) updateSettings((cur) => setDated(cur, { dailyMinutes: clampDaily(reward.raiseGoal!.to) }));
      },
    };
  };
  /**
   * W3 for blocks that run on their own screens (Improvise, a game, the vocal warm-up, the drums' technique): the block
   * is credited with the player's ACTIVE time there, every few seconds and on the way back — not in full on entry.
   */
  const liveBlock = useRef<{ id: string; t0: number; credited: number; /** The block's screen (the first route after it opened). */ route?: string; /** The screens the block spans (the Repertoire review: the piece and the practice opened from it). */ routes?: readonly string[]; /** Fix list 2026-12-02 item 7: a coach run owns its block's end (the live clock credits it, never cuts it). */ coach?: boolean } | null>(null);
  const flushLive = () => {
    const lb = liveBlock.current;
    const r = wrunRef.current;
    if (!lb || !r || r.day !== today || r.finished) return;
    const i = r.blocks.findIndex((b) => b.id === lb.id);
    if (i < 0) return (liveBlock.current = null), undefined;
    const c = creditLive(r, lb.id, activeSince(lb.t0), lb.credited);
    lb.credited = c.credited;
    if (c.run !== r) saveRun(c.run);
    if (blockLeftMs(wrunRef.current!, i) <= 0) {
      // §5: the block's time is up — the between-blocks screen shows at the end of the take (below), not only on Back.
      // Fix list 2026-12-02 item 7: never under a coach run — the coach ends the block at its own natural point (it
      // used to be cut right after "Faster", the live clock and the coach's clock deciding apart)
      if (wrunRef.current?.between === lb.id && lb.route && !lb.coach) liveTimeUp.current = lb.routes ?? [lb.route];
      if (lb.coach) return;
      liveBlock.current = null;
    }
  };
  /** The screen of a live block whose time ran out: waiting for the take in progress to end. */
  const liveTimeUp = useRef<readonly string[] | null>(null);
  /** The live block is over: the run screen (the between-blocks summary and the countdown) takes the player. */
  const handOverLive = () => {
    liveTimeUp.current = null;
    improvWorkout.current = false;
    if (workoutPending.current?.live) workoutPending.current = null;
    go('workoutrun');
  };
  /**
   * The workout owns the block's time. A screen that runs by itself (the hands-free list: a fresh reading item draws another
   * passage after every take) asks this clock before it starts a take (activity.ts blockOver); at time-up it starts none
   * and the run hands over now, at the end of the take it just finished (walk 2026-12-20: the reading block kept serving
   * takes ~3 min past its time, credited to no block). A coach run owns its own end (lb.coach).
   */
  const blockClockOver = (within = 0): boolean => {
    if (liveTimeUp.current) return true;
    const r = wrunRef.current;
    const lb = liveBlock.current;
    if (!r || !lb || lb.coach || r.day !== today || r.finished) return false;
    const i = r.blocks.findIndex((b) => b.id === lb.id);
    return i >= 0 && liveLeftMs(r, i, activeSince(lb.t0), lb.credited) <= within;
  };
  const blockClockExpire = () => {
    flushLive();
    // the block's last take ended a moment before its time (activity.ts BLOCK_LAST_MS): what is left of it is the result being read
    const lb = liveBlock.current;
    const r = wrunRef.current;
    const full = lb && r ? fillBlock(r, lb.id, BLOCK_LAST_MS) : r;
    if (full && full !== r) saveRun(full);
    handOverLive();
  };
  const blockClockRef = useRef({ over: blockClockOver, expire: blockClockExpire });
  blockClockRef.current = { over: blockClockOver, expire: blockClockExpire };
  useEffect(() => setBlockClock({ over: (within) => blockClockRef.current.over(within), expire: () => blockClockRef.current.expire() }), []);
  const startLive = (id: string, routes?: readonly string[], coach = false) => {
    flushLive();
    liveBlock.current = { id, t0: Date.now(), credited: 0, ...(routes ? { routes } : {}), ...(coach ? { coach: true } : {}) };
  };
  // one steady 5-second tick (2026-12-08): the interval used to be re-made on every render, so a screen that renders
  // more often than every 5 s (a lesson's answers, a take's playhead) never let it fire — the block booked nothing
  // until the way out
  const flushLiveRef = useRef(flushLive);
  flushLiveRef.current = flushLive;
  useEffect(() => {
    const id = window.setInterval(() => flushLiveRef.current(), 5000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (liveTimeUp.current && !liveTimeUp.current.includes(route)) liveTimeUp.current = null;
    if (!liveTimeUp.current) return;
    // §5: the block ran out on its own screen — at the end of the take (nothing recording, the player still for a
    // moment) the run screen shows the block's summary and the countdown; a take in progress is never cut
    const id = window.setInterval(() => {
      if (!liveTimeUp.current || !liveTimeUp.current.includes(route)) return;
      if (!betweenNow(true, takeBusy(), lastInputAt(), Date.now())) return;
      handOverLive();
    }, 1000);
    return () => window.clearInterval(id);
  }, [route, wrun?.between]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const lb = liveBlock.current;
    if (!lb) return;
    // leaving the block's screen (back to the run, Today, or anywhere else) books what was played and stops the clock
    if (route === 'workoutrun' || route === 'home' || (lb.routes ? !lb.routes.includes(route) : lb.route && route !== lb.route)) {
      flushLive();
      liveBlock.current = null;
      if (workoutPending.current?.live) workoutPending.current = null;
    } else if (!lb.route) lb.route = route;
  }, [route]); // eslint-disable-line react-hooks/exhaustive-deps
  /** A session started from the workout (credited when it completes; `live`: its block is credited by active time —
   *  the Repertoire review — so a session inside it adds its items, not its minutes again). */
  const workoutPending = useRef<{ t0: number; live?: boolean } | null>(null);
  // BUILD-PLAN phase 2: today's technique block — its minutes and what is left (the technique screen's "part of today's
  // workout" runs the same cells, as long as the block). No technique block today: no "today" on the technique screen.
  const wBlocks = wrun && wrun.day === today ? wrun.blocks : todayBlocks;
  const techMin = wBlocks.filter((b) => b.target.kind === 'keys').reduce((n, b) => n + b.minutes, 0);
  const techLeft = wrun && wrun.day === today ? wrun.blocks.reduce((n, b, i) => n + (b.target.kind === 'keys' ? blockLeftMs(wrun, i) : 0), 0) / 60000 : techMin;
  const drillsToday = techMin > 0 ? { minutes: techMin, left: Math.max(0, techLeft), day: today } : undefined;
  /**
   * Owner 2026-11-25: the block in progress has a coach run stopped earlier today (storage/coachRun.ts) — its Go says
   * "Continue where you stopped" and opens it there (a block's run, or today's technique on the technique block).
   */
  /** A block's coach run key: a key or a family block shares the Practice entry's run (stop in one, continue in the
   *  other); the technique block is today's technique; other blocks their own. */
  const blockRunKey = (r: WorkoutRun, b: Block): string => {
    const inst = drillSettingsOf(s).instrument ?? 'piano';
    const tg = b.target;
    if (tg.kind === 'key') return `key:${inst}:${tg.group}:${tg.root}`;
    if (tg.kind === 'family') return `fam:${inst}:${tg.family}`;
    if (tg.kind === 'keys') return `today:${inst}`;
    return `block:${r.id ?? today}:${b.id}`;
  };
  /** A block's list run (drums technique, strengthen, an item off the matrix …): its place and the list itself are kept
   *  for the day — opened again, the same list comes back (a list rebuilt from newer items can't move the place). */
  const blockQueueKey = useRef<string | null>(null);
  const blockList = (b: Block, q: Drill[]): Drill[] => {
    const key = `qb:${wrunRef.current?.id ?? today}:${b.id}`;
    blockQueueKey.current = key;
    const ids = loadQueueIds(key, undefined, undefined, { as: 'day' });
    const back = ids ? ids.map((id) => drillOfItem(id)) : null;
    return back && back.length && back.every((d): d is Drill => !!d) ? back : q;
  };
  const blockRunKeys = (r: WorkoutRun | null): string[] => {
    const b = r && r.day === today && !r.finished ? r.blocks[r.at] : null;
    return r && b ? [blockRunKey(r, b)] : [];
  };
  const blockResumable = (r: WorkoutRun | null) => {
    const b = r && r.day === today && !r.finished ? r.blocks[r.at] : null;
    return blockRunKeys(r).some((k) => hasCoachRun(k, undefined, undefined, { as: 'day' })) || (!!r && !!b && !!loadQueueIds(`qb:${r.id ?? today}:${b.id}`, undefined, undefined, { as: 'day' }));
  };
  // …and a reload in the middle of that run (on the technique screen) comes back to the session's run screen, not to the
  // technique hub (Drills reopens a practice run of its own; this one belongs to the session).
  const reloadChecked = useRef(false);
  // read at the app's first render (the technique screen forgets it once it opens on its hub)
  const [openAtLoad] = useState(() => loadOpenRun());
  useEffect(() => {
    if (!settings || reloadChecked.current) return;
    reloadChecked.current = true;
    if (route !== 'drills' || drillFrom.current) return;
    const o = openAtLoad;
    if (o?.session && blockRunKeys(wrunRef.current).includes(o.key) && hasCoachRun(o.key, undefined, undefined, { as: 'day' })) go('workoutrun');
  }, [!!settings]); // eslint-disable-line react-hooks/exhaustive-deps
  /**
   * SPEC-PATH-TODAY-PRACTICE §3.4: a take on an item of today's technique plan counts toward today's workout wherever it
   * is played (Practice, the key page, the workout itself) — its active time goes to the technique block.
   */
  const lastPlanTake = useRef(0);
  /** SPEC-CROSS-MODULE-CREDIT §2.3: the drill take's adapter (Drills by key, By topic, licks, Encore and the workout's
   *  drill blocks) — it only builds the fact; `recordTake` decides where it counts. */
  const creditTodayTake = (st: ItemState, prevMs: number) => {
    // a live block (the warm-up, a key / exercise / item focus) books its own active time inside the run
    if (liveBlock.current) return;
    // W3: the active time since the previous take (gaps over 15 s count as 15 s), at least the take itself
    const now = Date.now();
    const own = Math.max(0, (st.activeMs ?? 0) - prevMs);
    const ms = lastPlanTake.current && now - lastPlanTake.current < SITTING_GAP_MS ? Math.max(own, activeSince(lastPlanTake.current, now)) : own;
    lastPlanTake.current = now;
    const inRun = drillFrom.current === 'workout';
    // Vocabulary's licks (a `licks` run in Drills) and Encore run through the same take path
    const lick = !inRun && (dayHost.current.route === 'encore' || (dayHost.current.route === 'drills' && runRef.current?.label === 'licks'));
    // a reading family's take read at sight (its first contact) is a Reading take: it fills the sight block (§2.3); its
    // session end is still the Drills one, so it keeps the drills sitting
    const sight = !inRun && !lick && takeChannelOf(progressRef.current.drillItems?.[st.itemId]?.channels, st.channels) === 'page-sight';
    const mod = inRun ? 'workout' : lick ? 'licks' : sight ? 'reading' : 'drills-key';
    const fact: TakeFact = { course: wCourse, module: mod, sitting: sittingOf(inRun ? 'workout' : lick ? 'licks' : 'drills', wCourse), item: st.itemId, ...(sight ? { sight: true as const } : {}), ...(drillFrom.current === 'assign' && activeAssign.current ? { module: 'teacher' as const, assignment: activeAssign.current.a.id } : {}), ...(cellOfItem(st.itemId) ? { cell: cellOfItem(st.itemId) } : {}), ...(st.family ? { family: st.family } : {}), ...(runRef.current?.tune && runRef.current.tune.itemId === st.itemId ? { tune: runRef.current.tune.tuneId } : {}), activeMs: ms, soundingMs: own };
    void recordTake(fact, now).catch(() => {});
  };
  /** The matrix cell (cellKey) an item belongs to today, when the course runs the matrix (cached per day). */
  const cellMap = useRef<{ day: string; m: Map<string, string> } | null>(null);
  const cellOfItem = (itemId: string): string | undefined => {
    if (cellMap.current?.day !== today || !cellMap.current.m.has(itemId)) {
      const m = new Map<string, string>();
      try {
        const ds = drillSettingsOf(s);
        const cells = matrixInst(ds.instrument) ? projectionInput(s, ds, progress.drillItems ?? {}, startsNow())?.cells ?? [] : [];
        for (const c of cells) for (const id of cellItemIds(c)) m.set(id, cellKey(c));
      } catch {
        /* no matrix: the item id is the fact */
      }
      cellMap.current = { day: today, m };
    }
    return cellMap.current.m.get(itemId);
  };
  const planSig = useRef('');
  /**
   * §2.6 `ensureDayPlan`'s builder: today's plan as Today shows it (the run's blocks when a run is open, else today's
   * blocks), with the content outside takes can fill frozen in — the technique share's cells and items (keptPlan, built
   * now by the same builder the technique screen uses when missing), a segment's picked cells, the teacher's items.
   */
  const dayPlanOf = (course: CourseId, day: string, bs?: Block[]): Omit<DayPlan, 'created' | 'device' | 'rev'> | null => {
    if (course !== wCourse || day !== today) return null;
    const blocks0 = bs ?? (wrunRef.current?.day === today ? wrunRef.current.blocks : withContext(todayBlocks));
    if (!blocks0.length) return null;
    let kept = keptPlan(today);
    if (!kept && blocks0.some((b) => b.target.kind === 'keys')) {
      const ds = drillSettingsOf(s);
      if (matrixInst(ds.instrument) && techBlockRuns(s.activeCourse, ds.instrument) === 'matrix') {
        todayTech({ settings: s, starts: startsNow(), ds, items: progress.drillItems ?? {}, minutes: techMin || 10, day: today });
        kept = keptPlan(today);
      }
    }
    const blocks: PlanBlock[] = blocks0.map((b) => {
      const t = b.target;
      const out: PlanBlock = { id: b.id, target: t, minutes: b.minutes };
      if (t.kind === 'keys' && kept) return { ...out, cells: kept.cells, items: kept.items };
      if ((t.kind === 'rung' || t.kind === 'rubato') && t.cells?.length) return { ...out, cells: t.cells };
      if (t.kind === 'rubato' && t.items?.length) return { ...out, items: t.items };
      if (t.kind === 'teacher' && t.ids?.length) return { ...out, items: t.ids };
      if (t.kind === 'strengthen' || t.kind === 'mistakes') {
        const items = frozenItemsOf(t.kind);
        return items.length ? { ...out, items } : out;
      }
      return out;
    });
    const wkInst = matrixInst(drillSettingsOf(s).instrument);
    const wk = wkInst ? dayKeyIfKept(wkInst) : null;
    return { course, total: blocks.reduce((a, b) => a + b.minutes, 0), blocks, cells: kept?.cells ?? [], week: wk ? { root: wk.root, group: wk.group } : null, ...(kept ? { view: kept.view, ...(kept.inst ? { inst: kept.inst } : {}) } : {}), at: wrunRef.current?.day === today ? wrunRef.current.at : 0 };
  };
  /**
   * §2.5 "computed blocks freeze their content": what the workout would open for a strengthen or mistakes block today (the
   * same choices as workoutNext / openBlock), written into the day plan so takes outside the workout can fill it. An
   * instrument course's strengthen block: its drills (the opened levels' weak keys, the plateau item first). Otherwise
   * the weakest opened step's skill, or the due mistakes (the review session) and else the weakest skill.
   */
  const frozenItemsOf = (kind: 'strengthen' | 'mistakes'): string[] => {
    try {
      if (kind === 'strengthen' && instrumentCourse) {
        const pf = plateausOf(progress, loadLedger(), today, 4).find((f) => f.scope === 'item' && f.kind === 'plateau');
        return [...new Set([...(pf ? [pf.id] : []), ...strengthenDrills(mview, mctx).map((d) => d.itemId)])];
      }
      const weakest = `${SKILL_ITEM}${weakestSkill(ratingsOf(progress))}`;
      if (kind === 'strengthen') {
        const st = strengthenStep(mview, mctx.facts);
        const sk = st?.x.step.topic ? TOPIC_GEN[st.x.step.topic]?.skill : undefined;
        return [sk ? `${SKILL_ITEM}${sk}` : weakest];
      }
      return dueReviews(progress.review, new Date()).length > 0 && canReview() ? ['review'] : [weakest];
    } catch {
      return [];
    }
  };
  /** §4 "Go to D♭ major": the off-plan line's exercise in the plan's key (its page, as a level-bar gap opens it), today's
   *  piece in the coach, the improvisation studio. */
  const goToPlan = (l: OffLine) => {
    const tg = l.planTarget;
    if (tg.kind === 'piece') return openLibraryInCoach(tg.piece);
    if (tg.kind !== 'key') return;
    if (l.f.module === 'improv') return improvInDrills(s.activeCourse) ? openImprovDrills() : go('improv');
    const item = l.f.item;
    const f = item ? familyById((progress.drillItems?.[item]?.family ?? item.split(':')[0]) as FamilyId) : undefined;
    const keyOrder = drillSettingsOf(s).keyOrder;
    for (const lv of f?.levels ?? []) {
      try {
        if (!levelDrills(lv, keyOrder).some((d) => d.itemId === item)) continue;
        const q = levelDrills({ ...lv, keys: [tg.root] }, keyOrder).filter((d) => drillMinorOf(d) === (tg.group === 'minor'));
        const d = q.find((x) => itemShape(x.itemId) === itemShape(item!)) ?? q[0];
        if (!d) break;
        return openGapTarget({ levelId: lv.id, key: tg.root, minor: tg.group === 'minor', itemId: d.itemId });
      } catch {
        /* a level that can't build here */
      }
    }
    go('drills');
  };
  /** §2.5: the run as a cache of the log — each block's used is at least its credit, and the block in progress moves on
   *  when its time is used (a finished run keeps its own numbers; the summary reads the log). */
  const refreshRunFromLog = (p: Progress) => {
    const dp = dayProgressOf(p, wCourse, today);
    if (!dp || !(dp.progress.credited > 0)) return;
    const cur = wrunRef.current && wrunRef.current.day === today ? wrunRef.current : null;
    if (cur?.finished) return;
    const r0 = cur ?? newRun(dp.plan.blocks.map((b) => ({ id: b.id, target: b.target, minutes: b.minutes })));
    const credit = usedOf(dp.progress);
    const used = { ...r0.used };
    let changed = !cur;
    for (const b of r0.blocks)
      if ((credit[b.id] ?? 0) > (used[b.id] ?? 0)) {
        used[b.id] = credit[b.id];
        changed = true;
      }
    if (!changed) return;
    let next: WorkoutRun = { ...r0, used };
    // the block in progress moves on when its time is used (as creditBlock does); never back
    while (!next.finished && next.at < next.blocks.length && blockLeftMs(next) <= 0) next = { ...nextBlock(next), between: next.blocks[next.at].id };
    if (!cur) next = { ...next, at: Math.max(next.at, Math.min(atOf(dp.progress), next.blocks.length - 1)), between: undefined };
    saveRun(next, { fromLog: true });
  };
  /** SPEC-CROSS-MODULE-CREDIT §3: the entry summary — credit from outside the workout on today's plan, before Start
   *  (no time booked inside the run yet). */
  const creditSums = useMemo(() => {
    const dp = dayProgressOf(progress, wCourse, today);
    if (!dp || dp.progress.outside < 60000 || dp.progress.blocks.some((b) => b.from.includes('workout'))) return null;
    const he = s.uiLang === 'he';
    const byId = new Map(dp.plan.blocks.map((b) => [b.id, b]));
    const o = { name: (id: string) => (byId.get(id) ? blockLabel(t, byId.get(id)!.target, s.uiLang, id) : id), goalSet: goalIsSet(s), pieceName: (id: string) => pieceTitle(id, s.uiLang) ?? id.replace(/^lib:/, '') };
    // the card (at most 4 rows, "+n more") and the workout screen (every row: "+n more" opens it)
    return { card: summaryOf(dp.plan, dp.progress, he ? 'he' : 'en', o), full: summaryOf(dp.plan, dp.progress, he ? 'he' : 'en', { ...o, full: true }) };
  }, [progress.axisRows, wCourse, today, s.uiLang, s.dailyMinutes]); // eslint-disable-line react-hooks/exhaustive-deps
  const creditSum = creditSums?.card ?? null;
  // "+n more" on Today's card opens every row in place (SPEC-WORKOUT-PICKER §12.2: the workout editor that showed them is gone)
  const [ccAll, setCcAll] = useState(false);
  const dayHost = useRef({ plan: dayPlanOf, refresh: refreshRunFromLog, course: wCourse as CourseId, path: pathView, route: route as string, goal: goalIsSet(s), goTo: goToPlan });
  dayHost.current = { plan: dayPlanOf, refresh: refreshRunFromLog, course: wCourse as CourseId, path: pathView, route: route as string, goal: goalIsSet(s), goTo: goToPlan };
  useEffect(() => {
    setDayCreditHost({
      buildPlan: (course, day) => {
        const p = dayHost.current.plan(course, day);
        return p ? { ...p, created: new Date().toISOString(), device: axisDeviceId(), rev: 0 } : null;
      },
      onRecorded: (p) => {
        setProgress(p);
        dayHost.current.refresh(p);
      },
      inRun: () => !!liveBlock.current || !!liveTimeUp.current || !!workoutPending.current,
      course: () => dayHost.current.course,
      isPathStep: (id) => !!dayHost.current.path.units.find((u) => u.status === 'current')?.steps.some((x) => x.step.lesson === id || x.step.id === id),
      goalSet: () => dayHost.current.goal,
      goTo: (l) => dayHost.current.goTo(l),
      progress: () => progressRef.current,
    });
    return () => setDayCreditHost(null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /** Today's lines under some blocks: the key of the week on the technique block, the teacher's class and due date. */
  const workoutSubs = useMemo((): Partial<Record<string, string>> => {
    const he = s.uiLang === 'he';
    const out: Partial<Record<string, string>> = {};
    // the key of the week on the technique block: the piano, and (phase 7) the guitar and the bass ladders; a minor
    // week key (T2+, alternating weeks) improvises on its relative major's signature
    const wkInst = s.activeCourse === 'keys' ? 'piano' : s.activeCourse === 'guitar' || s.activeCourse === 'bass' ? s.activeCourse : null;
    const wk = wkInst ? dayKeyIfKept(wkInst) : null;
    if (wk) {
      const n = keptPlan(today)?.cells.length ?? 0;
      const minor = wk.group === 'minor';
      const name = keyNameOf(wk.root, minor);
      const mode = minor ? (he ? 'מינור' : 'minor') : he ? 'מז׳ור' : 'major';
      out.keys = he ? `סולם השבוע: ${name} ${mode}${n ? ` · ${countNoun(n, 'תרגילים', 'he')}` : ''}` : `Key of the week: ${name} ${mode}${n ? ` · ${countNoun(n, 'exercises', 'en')}` : ''}`;
      const rel = keyNameOf(improvRootOf(wk));
      out.improv = minor ? (he ? `בסולם השבוע: ${name} מינור (על הסימנים של ${rel} מז׳ור)` : `In the key of the week: ${name} minor (on ${rel} major's signature)`) : he ? `בסולם השבוע: ${name} מז׳ור` : `In the key of the week: ${name} major`;
    }
    const a = assignedOpen[0];
    if (a) {
      const ch = a.channel && a.channel !== 'free' ? CHANNEL_WORD[a.channel][he ? 'he' : 'en'] : null;
      out.teacher = (he ? `${a.className}${a.dueOn ? ` · עד ${a.dueOn.slice(8, 10)}.${a.dueOn.slice(5, 7)}` : ''}` : `${a.className}${a.dueOn ? ` · due ${a.dueOn.slice(5)}` : ''}`) + (ch ? ` · ${ch}` : '');
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.uiLang, s.activeCourse, assignedOpen, today, route]);
  // ───────── SPEC-WORKOUT-PICKER: the Repertoire picker (§3), today's track chips (§12.1), Practise something else (§12.3)
  /** The picker open: on a tab, from the run's block (`block`: its clock starts after the choice), or by Change. */
  const [repPick, setRepPick] = useState<{ sub?: PickSub; block?: string; change?: boolean } | null>(null);
  const repTunesTrack = useMemo(() => tunesTracks().find((t) => t.course === wCourse && hasTracks(wCourse) && tracksOf(s, wCourse).tracks.includes(t.track as TrackId)) ?? null, [wCourse, s.courseTracks]); // eslint-disable-line react-hooks/exhaustive-deps
  const repPickView = useMemo(() => {
    if (!repPick) return null;
    try {
      const gate = suggestion.da?.offerPiece;
      return pickerOf({ course: wCourse, src: { ...progressStores(), pieces: storedPieces, now: Date.now() }, tracks: hasTracks(wCourse) ? tracksOf(s, wCourse).tracks : [], ...(repPick.sub ? { sub: repPick.sub } : {}), order: libraryOrderOf(storedPieces).order, ...(gate ? { gate: (p: WorkoutPick) => p.ref.kind !== 'piece' || gate(`lib:${p.ref.libId}`) } : {}) });
    } catch (e) {
      console.warn('workout picker', e);
      return null;
    }
  }, [repPick, storedPieces, wCourse, suggestion.da, s.courseTracks]); // eslint-disable-line react-hooks/exhaustive-deps
  /** The learner's Improv level in the tunes track (the cap of a take's improvisation rule). */
  const tuneImprovLevel = (tt: TunesTrack): number | null => {
    const improv = tt.roles.find((r) => r.id === (tt.improvRole ?? 'improvise'));
    return trackLevelsOf(tt.course, progress).tracks.find((x) => x.track === tt.track)?.areas.find((a) => a.area === improv?.area)?.level ?? null;
  };
  /** The Roles of a tune that can be played at the learner's level (tuneRoleTakes.ts playableRoles): the only ones offered or started. */
  const repRolesOf = (tuneId: string): string[] => {
    const tc = tuneCtxOf();
    const rec = standardById(tuneId);
    if (!tc || !rec || rec.kind !== 'tune') return [];
    return playableRoles(tc.tt.roles.map((r) => r.id), { rec, W: Math.max(0, tc.you ?? 0), improvLevel: tuneImprovLevel(tc.tt) });
  };
  /** §3.4: a Role take of a tune, set as the Repertoire tune in progress; the Role, key and level the tune page would open on
   *  (tuneStart), through the tune page's own starter (openTuneRole). The block's clock starts only with a take that was planned (2026-12-23: it ran while
   *  "Choose and start" led nowhere); a tune with none to play at this level opens the picker on its pieces. */
  const startRepTune = (tuneId: string, asked: string, block?: string) => {
    const tc = tuneCtxOf();
    const pieceInstead = () => setRepPick({ sub: 'pieces', ...(block ? { block } : {}) });
    const st = tc && tuneStart({ ...tc, rec: standardById(tuneId), improvLevel: tuneImprovLevel(tc.tt), asked, byId: standardById });
    if (!tc || !st) return pieceInstead();
    const key = tuneStoreKey(tc.tt);
    // (a tune the course's road covers only as another item's changes has no library row of its own: it is played all the same)
    const entry = libraryFor(wCourse, 'on').find((e) => (e.ref.kind === 'std' ? e.ref.id : e.std) === tuneId) ?? { ref: { kind: 'std' as const, id: tuneId } };
    // (in progress only once its take is planned: a start that leads nowhere is not a choice)
    const planned = () => {
      updateSettings((cur) => ({ tunes: { ...(cur.tunes ?? {}), [key]: withCurrentTune(cur.tunes?.[key], tuneId, st.role, Date.now()) } }));
      if (block) startLive(block);
    };
    if (!openTuneRole(entry, st.role, st.keyPc, st.W, st.sub, planned)) pieceInstead();
  };
  /** §3.5: "Choose and start" — a piece or étude through the library's own start (stored with its first stage, then the
   *  piece coach), a tune through its Role take. Choosing is not a take (§7). */
  const chooseRep = (p: WorkoutPick, role: string | null) => {
    const from = repPick;
    setRepPick(null);
    if (p.ref.kind === 'tune') {
      return startRepTune(p.ref.tuneId, role ?? '', from?.block);
    }
    const libId = p.ref.libId;
    void import('./Pieces')
      .then((m) => m.openShelfPiece(libId, null, s.uiLang))
      .then((id) => {
        if (!id) return;
        setCurPiece(id);
        if (!from?.block) return openLibraryInCoach(id);
        startLive(from.block);
        engineArgNext.current = id;
        go('pieces');
      });
  };
  const repBlock = todayBlocks.find((b) => b.target.kind === 'improv' && b.target.mode === 'repertoire');
  const repTarget = repBlock?.target.kind === 'improv' ? repBlock.target : null;
  const repItemText = repTarget?.piece ? (() => {
    const it = repTarget.piece!.startsWith('lib:') ? libItemOf(repTarget.piece!.slice(4)) : undefined;
    return it ? [shortTitle(it.title[s.uiLang])] : null;
  })() : repTarget?.tune ? [standardById(repTarget.tune.id)?.title.en ?? repTarget.tune.id, tuneRoleName(repTarget.tune.role, s.uiLang)] : repTarget?.song ? [easySongTitle(repTarget.song)?.[s.uiLang] ?? '', PART_NAME[repTarget.song.part][s.uiLang]] : null;
  // §5.4: a teacher's open piece owns the block (no Change)
  /** The Repertoire block's piece / tune: its own, else the one in progress now (today's plan, through the same gate). */
  const repResolved = (t: RepPick): RepPick => repertoireOpens(t, repTarget);
  const repAssigned = assignedOpen.some((a) => 'kind' in a && (a as { kind?: string }).kind === 'piece');
  const repLine = repBlock && repTarget
    ? {
        label: blockLabel(t, repBlock.target, s.uiLang, repBlock.id),
        minutes: repBlock.minutes,
        item: repItemText,
        onOpen: () => (repTarget.piece ? openLibraryInCoach(repTarget.piece) : repTarget.tune ? startRepTune(repTarget.tune.id, repTarget.tune.role) : repBlock && repTarget.song ? void runTargetBlock(repBlock) : setRepPick({})),
        ...(repAssigned ? {} : { onChange: () => setRepPick({ change: true }) }),
      }
    : null;
  const repCurrent = curPiece ? `rep:${curPiece}` : curTune && repTunesTrack ? `rep:${repTunesTrack.sub}:${curTune.id}` : null;
  /** §12.1: today's track chips from the learner's track record (none with one track); a tap is today's choice. */
  const trackChips = (() => {
    if (!hasTracks(wCourse)) return null;
    const ts = tracksOf(s, wCourse).tracks;
    const chips = trackFilterChips(ts);
    if (!chips.length) return null;
    return {
      chips: chips.map((c) => ({ id: c, label: c === 'all' ? (s.uiLang === 'he' ? 'הכל' : 'All') : trackNameOf(c, s.uiLang) })),
      on: trackChoiceOf(s.trackLead?.[wCourse], ts, today),
      onPick: (id: string) => {
        dropIdleRun();
        updateSettings((cur) => ({ trackLead: { ...(cur.trackLead ?? {}), [wCourse]: withTrackChoice(cur.trackLead?.[wCourse], tracksOf(cur, wCourse).tracks, today, id as TrackChoice) } }));
      },
    };
  })();
  // W10: today's context, kept for the day on this device (a reload keeps it; tomorrow starts from the settings)
  const [wctx, setWctxState] = useState<DayCtx>(() => readDayCtx(today, { nomic: leftOut(s, activeC, 'mic'), quiet: false, noinst: false }));
  const setWctx = (c: DayCtx) => (saveDayCtx(today, c), setWctxState(c));
  /** A run saved at Start but not begun yet (nothing played): a new length or focus replaces it. */
  /** SPEC-WORKOUT-SUBAREA §9.2: a course without a track table plans its chosen preset row (its presets). */
  const rowOf = (c: string): string | undefined => (pickOne(c) ? tracksOf(s, c as CourseId).tracks[0] : undefined);
  /** docs/BUILD-DA-SLICE-1.md: the new daily workout's card info (pace, status, minimum line, the classic switch). */
  setLabelCourse(wCourse);
  const daInfo: DaCardInfo | null = (() => {
    const da = suggestion.da;
    if (!da || todayEdits || wFocus !== 'plan') return null;
    const c = courseOf(wCourse);
    return {
      course: wCourse,
      courseName: c.short[s.uiLang],
      pace: da.pace,
      ...(comeback ? { short: true } : {}),
      presets: { daily: presetPace(wCourse as CourseId, 'daily', rowOf(wCourse)), '3x': presetPace(wCourse as CourseId, '3x', rowOf(wCourse)), '1x': presetPace(wCourse as CourseId, '1x', rowOf(wCourse)) },
      below: da.below,
      minimum: da.minimum,
      axes: da.axes,
      waiting: da.waiting,
      weekly: da.pace.label === 'daily' ? 7 : da.pace.label === '3x' ? 3 : da.pace.label === '1x' ? 1 : da.pace.sessions,
      noInput: da.noInput,
      // SPEC-MULTI-TRACK §2.2, §3.1: the lead track's one line (two or more tracks), the shared core minutes (today's
      // track chips, SPEC-WORKOUT-PICKER §12.1, replaced its swap button)
      ...(da.lead
        ? {
            lead: {
              track: da.lead.track,
              shared: da.blocks.filter((b) => sharedAreas().includes((b.target as { axis?: string }).axis ?? '')).reduce((m, b) => m + b.minutes, 0),
            },
          }
        : {}),
      onPace: (label) => {
        const p = presetPace(wCourse as CourseId, label, rowOf(wCourse));
        dropIdleRun();
        // DA §8: the pace is stored per course; choosing it sets the session length, the days and the streak's weekly target
        updateSettings((cur) => setDated(cur, { pace: { ...(cur.pace ?? {}), [wCourse]: p }, dailyMinutes: p.minutes, practiceDays: p.sessions, streakWeekly: streakTargetOf(p) }, wCourse));
      },
      onClassic: () => {
        dropIdleRun();
        updateSettings({ dailyPlan: 'classic' });
      },
    };
  })();
  /** DA §10 / §9.7: the week strip — this course's week only (its own cover row), the change week at its lowest target. */
  const weekStrip = (() => {
    const da = suggestion.da;
    if (!da || !daOn(s, wCourse)) return null;
    try {
      const si = streakInputsOf(s);
      const week = si.weekOf(today);
      const log = loadCover();
      const own = log[wCourse] ?? {};
      const shown = wrun && wrun.day === today && !wrun.finished ? wrun.blocks : todayBlocks;
      const plan: Record<string, number> = {};
      for (const b of shown) {
        const a = blockAxis(b);
        if (a) plan[a] = (plan[a] ?? 0) + b.minutes;
      }
      const practised = Object.entries(own).filter(([k]) => k.slice(0, 10) >= week.start && k.slice(0, 10) <= today).flatMap(([, ax]) => ax);
      const order = axesOf(wCourse as CourseId, tracksOf(s, wCourse as CourseId).tracks).map((a) => a.id);
      const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
      const axes = [...new Set([...da.axes, ...da.waiting, ...practised])].sort((a, b) => rank(a) - rank(b));
      const changedOn = (s.streakWeeklyLog ?? []).map((e) => e.from).filter((d) => d <= today).sort().pop() ?? null;
      return weekStripOf({ log, course: wCourse, today, week, sessions: da.pace.sessions, targetOn: si.targetOn, changedOn, axes, weekly: weeklyCountOf(wCourse as CourseId, da.pace, rowOf(wCourse)), plan, dose: da.dose });
    } catch (e) {
      console.warn('week strip: skipped', e);
      return null;
    }
  })();
  const dropIdleRun = () => {
    const r = wrunRef.current;
    if (!r || r.day !== today || r.finished || r.at > 0 || Object.keys(r.used).length) return;
    clearSlot(runSlotKey(today, wCourse));
    setWrun(null);
    wrunRef.current = null;
  };
  // 0.151.2: switching New / Classic in Settings (as the pace sheet's link already did) lets a run saved at Start but not
  // begun go, so Today shows the chosen plan instead of the other one's blocks
  const planSeen = useRef(s.dailyPlan);
  useEffect(() => {
    if (planSeen.current === s.dailyPlan) return;
    planSeen.current = s.dailyPlan;
    dropIdleRun();
  }, [s.dailyPlan]); // eslint-disable-line react-hooks/exhaustive-deps
  /**
   * SPEC-PRACTICE-SESSION §2: a length chip or the stepper — remembered as the daily length, and today re-splits at
   * once: the suggestion follows the setting; a focus, today's edits, a saved default or a feedback nudge rescale.
   */
  const onWorkoutLength = (n: number, keep = false) => {
    const m = clampDaily(n);
    dropIdleRun();
    const own = todayBlocks.filter((b) => b.target.kind !== 'teacher');
    const teacherMin = blocksTotal(todayBlocks) - blocksTotal(own);
    // owner 2026-12-20: today only (the today-edit slot: the plan re-splits at it by the same allocation); `keep` also
    // makes it the daily length (setDated, as the pace sheet)
    const patch: Partial<Settings> = keep ? setDated(s, { dailyMinutes: m }, wCourse) : {};
    let wt = withTodayMinutes(s.workoutToday, today, wCourse, m);
    if (wFocus !== 'plan') wt = withTodayEdits(wt, today, wCourse, blocksForFocus(wFocus, Math.max(5, m - teacherMin)));
    else if (todayEdits && canRescale(todayBlocks, m)) wt = withTodayEdits(wt, today, wCourse, rescale(todayBlocks, m));
    patch.workoutToday = wt;
    updateSettings(patch);
  };
  /**
   * A focus's blocks at `minutes`: an area's preset (§2), or a §12 target — a key, an exercise, an item, a family or the
   * course's other share — shaped by the length (§3.3).
   */
  const blocksForFocus = (f: SessionFocus, minutes: number): Block[] => {
    const tg = parseFocus(f);
    if (!tg) return focusBlocks(f as DomainId, minutes, suggestedWorkout.filter((b) => b.target.kind !== 'teacher'), COURSE_AREAS[wCourse]);
    return targetFocusBlocks(tg, minutes, { course: wCourse, improvises: improvModeOf(tracksOf(s, wCourse)) === 'improv', improvStyle: improvStyleOf(tracksOf(s, wCourse), wCourse, today) });
  };
  /** §2: the focus — my plan (back to the suggestion), one of the active course's areas, or a §12 target, at today's length. */
  const onWorkoutFocus = (f: string) => {
    dropIdleRun();
    if (f === 'plan') return updateSettings({ workoutToday: withTodayEdits(s.workoutToday, today, wCourse, null, 'plan') });
    const own = todayBlocks.filter((b) => b.target.kind !== 'teacher');
    updateSettings({ workoutToday: withTodayEdits(s.workoutToday, today, wCourse, blocksForFocus(f as SessionFocus, blocksTotal(own)), f as SessionFocus) });
  };
  /** §12: the course's other shares the focus row offers (Improvise or Repertoire and Licks; the drums' grooves). */
  const focusModesOf = (c: CourseId): FocusMode[] => (c === 'drums' ? ['grooves'] : c === 'keys' || c === 'guitar' || c === 'bass' ? [improvMode(c, inJazz(s, c)), 'licks'] : []);
  /** §12: the sheets' content, built when one opens — the matrix's keys and exercises, or the drums' families. */
  const loadFocusSheet = (which: SheetWhich): SheetData | null => {
    const ds = drillSettingsOf(s);
    const items = progress.drillItems ?? {};
    if (which === 'family') {
      if (wCourse !== 'drums') return null;
      const fams = families('drums').map((f) => {
        const ds2 = f.levels.flatMap((l) => {
          try {
            return levelDrills(l, ds.keyOrder);
          } catch {
            return [];
          }
        });
        const st = ds2.map((d) => itemStatus(items[d.itemId], d.startBpm, itemTargetBpm(d)));
        const state: CellState = st.length && st.every((x) => x === 'closed') ? 'closed' : st.every((x) => x === 'new') ? 'new' : 'working';
        return { id: f.id as string, title: f.title, state };
      });
      return { kind: 'families', families: fams };
    }
    const inp = techBlockRuns(wCourse, ds.instrument) === 'matrix' ? projectionInput(s, ds, items, startsNow()) : null;
    if (!inp) return null;
    return { kind: 'matrix', data: focusSheet(inp.cells, today, keysInOrder(ds.keyOrder, false)) };
  };
  /** The name of today's target focus on its pill: the key, the exercise's title, the item, the family. */
  const focusLabelOf = (f: string): string | null => {
    const tg = parseFocus(f);
    const he = s.uiLang === 'he';
    if (!tg) return null;
    if (tg.kind === 'key') return `${keyNameOf(tg.root, tg.group === 'minor')} ${tg.group === 'minor' ? (he ? 'מינור' : 'minor') : he ? 'מז׳ור' : 'major'}`;
    if (tg.kind === 'family') return familyById(tg.family as FamilyDef['id'])?.title[s.uiLang] ?? null;
    if (tg.kind === 'rung') {
      const k = tg.rung.indexOf(':');
      const tag = k > 0 ? RUNG_TAG_NAME[tg.rung.slice(0, k)] : undefined;
      const lv = techLevel(k > 0 ? tg.rung.slice(k + 1) : tg.rung);
      return lv ? (tag ? `${tag[s.uiLang]} · ${lv.title[s.uiLang]}` : lv.title[s.uiLang]) : (tag?.[s.uiLang] ?? null);
    }
    if (tg.kind === 'item') return drillOfItem(tg.id)?.title[s.uiLang] ?? null;
    return null;
  };
  /** D3: the key Improvise plays in — the key of the week (picked from the matrix when none is kept yet; it used to fall
   *  back to C), a minor week key's relative major. */
  const improvDayKey = useMemo(() => {
    if (route !== 'improv') return 0;
    if (improvKeyNext.current !== null) return improvKeyNext.current;
    const wk = ensureDayKey(s, drillSettingsOf(s), progress.drillItems ?? {}, today, startsNow());
    return wk ? improvRootOf(wk) : 0;
  }, [route, today]); // eslint-disable-line react-hooks/exhaustive-deps
  /** §9.4: an area that keeps waiting (skipped or under a minute on 3 of the last 5 days, steps left in the unit). */
  const [waitTick, setWaitTick] = useState(0);
  const waitArea = useMemo(
    () => (route !== 'home' ? null : waitingArea(readAreaLog(), [...unitRemaining(pathView).byArea.entries()].filter(([, n]) => n > 0).map(([a]) => a), today, waitAsked())),
    [route, pathView, today, waitTick, s.pathLessRoom], // eslint-disable-line react-hooks/exhaustive-deps
  );
  /** W10: today's context swaps blocks that need the mic / sound / an instrument (no instrument: technique and improvisation too). */
  const withContext = (bs: Block[]): Block[] => contextSwap(bs, wctx);
  /** "Again" on a generated session's recap (0.68.1): the same kind of session again — it used to open the weekly
   * puzzle for every topic / path-step session. */
  const againGenerated = () => {
    const k = slot?.key ?? '';
    const tm = /^topic:([a-z0-9-]+):(\d+)$/.exec(k);
    if (tm && TOPIC_GEN[tm[1]]) return openTopic(tm[1], Number(tm[2]));
    if (k.startsWith('puzzle:')) return openPuzzle();
    if (k.startsWith('absolute:')) return openAbsolute(Number(k.split(':')[1]) || 1);
    const pk = parsePathStepKey(k);
    // a save of another course's step is not on this path (no "Again" from it)
    if (pk && (!pk.course || pk.course === (s.activeCourse ?? 'ear'))) {
      const id = pk.stepId;
      const unit = pathView.units.find((u) => u.steps.some((x) => x.step.id === id));
      const x = unit?.steps.find((y) => y.step.id === id);
      if (unit && x && x.step.kind !== 'check') return openPathStep(x, unit, 'practice');
    }
    if (generated) openGenerated(generated.def, generated.adapt, false, { key: k || undefined, title: slot?.title });
  };
  /** What a skill's practice opens, named (the workout card shows it). */
  // W11: "too easy / too hard" moves the step window ±50 rating for 3 days (free practice picks its level from it)
  const stepNudge = s.workoutNudge && s.workoutNudge.until >= today ? (s.workoutNudge.rating ?? 0) : 0;
  const skillOpen = (k: SkillId): { title: string; open: () => void; skill?: SkillId } => {
    const rec = recommendFor(k, nudgedRatings(ratingsOf(progress), stepNudge) as ReturnType<typeof ratingsOf>, (id) => lessonMastered(progress, id));
    const title = rec.kind === 'topic' ? `${TOPIC_GEN[rec.topic]?.title[s.uiLang] ?? rec.topic} · ${rec.level}` : rec.kind === 'lesson' ? lessonTitle(rec.lessonId) : (t.skillNames[k] ?? k);
    return { title, open: () => practiceSkill(k) };
  };
  /** Can this path step build something to open? */
  const stepOpens = (st: UnitStep['step']) =>
    st.kind === 'review' ? canReview() : st.kind === 'topic' ? !!st.topic && !!TOPIC_GEN[st.topic] : st.kind === 'lesson' ? !!st.lesson : st.kind === 'tech' || st.kind === 'vocal' ? !!st.ladder : st.kind === 'game' ? !!st.game : st.kind === 'check';
  /**
   * What the workout's Continue opens for the block in progress (0.68.1, owner: "Continue does nothing" and "the card
   * says Gap click but a harmony exercise opens"). One decision for both the Home card's title and runCurrent, and
   * every branch ends in something that opens: due mistakes that can't be rebuilt, a path step that can't build a
   * session, or no open step fall back to the block's (or the weakest) skill.
   */
  /** Blocks that run on their own screens from the run screen (not lessons). */
  const ownScreen = (k: BlockTarget['kind']) => k === 'keys' || k === 'improv' || k === 'game' || k === 'vocal' || k === 'rubato' || k === 'key' || k === 'rung' || k === 'item' || k === 'family';
  /**
   * 0.151.2 (owner: "Start does nothing"): a block that can't open is skipped with a short note, and the run goes on to
   * the next block it can open (or to the run screen at the end) — Start never does nothing.
   */
  const [runNote, setRunNote] = useState<string | null>(null);
  useEffect(() => {
    if (!runNote) return;
    const id = window.setTimeout(() => setRunNote(null), 4000);
    return () => window.clearTimeout(id);
  }, [runNote]);
  /** The lesson rule in Today (IA 2026-12-07): the sheet in front of a concept's lesson opened from the workout. */
  const [lessonGate, setLessonGate] = useState<LessonGateSpec | null>(null);
  /**
   * A concept (lesson) step from the workout: new → its short lesson first, with "Skip, I know this"; known from playing
   * (pathLadder 'known') → straight to practice, with "Open the lesson anyway". Practice = the concept's topic when it has
   * one, else the next block. Other step kinds open as before.
   */
  const openConcept = (x: UnitStep, unit: PathUnit, r: WorkoutRun) => {
    if (x.step.kind !== 'lesson' || !x.step.lesson) return openPathStep(x, unit, 'step');
    const mx = mview.units.flatMap((u) => u.steps).find((y) => y.step.id === x.step.id);
    const known = (mx?.status ?? x.status) === 'known';
    setLessonGate({
      title: nodeTitle(x.step, s, s.uiLang),
      known,
      lesson: () => {
        setLessonGate(null);
        // this sheet was the gate: the step's own gate plays the lesson at once (no second sheet)
        gateChosen.current = x.step.lesson ? (lessonFor(x.step.lesson)?.lesson.id ?? null) : null;
        openPathStep(x, unit, 'step');
      },
      // "Skip, I know this" (owner, decided): the concept's skip mark is kept (synced settings) — its lesson never returns
      skip: () => {
        updateSettings({ conceptSkips: withConceptSkip(s.conceptSkips, x.step.id, new Date().toISOString()) });
        practice();
      },
      practice: () => practice(),
    });
    function practice() {
      setLessonGate(null);
      const tp = x.step.topic;
      if (tp && TOPIC_GEN[tp]) return openTopic(tp, x.step.level ?? 1);
      // this session does not offer the skipped lesson again (its id joins the run's served steps)
      workoutPending.current = null;
      const nr = nextBlock({ ...r, steps: [...r.steps, x.step.id] });
      saveRun(nr);
      if (!nr.finished) runCurrent(nr);
      else go('workoutrun');
    }
  };
  const closeLessonGate = () => {
    flushLive();
    liveBlock.current = null;
    workoutPending.current = null;
    setLessonGate(null);
  };
  const skipBlock = (r: WorkoutRun, why: string) => {
    workoutPending.current = null;
    liveBlock.current = null;
    const b = r.blocks[r.at];
    const name = b ? blockLabel(t, b.target, s.uiLang) : '';
    setRunNote(s.uiLang === 'he' ? `${name}: ${why} — ממשיכים לבלוק הבא` : `${name}: ${why} — on to the next block`);
    const nr = nextBlock(r);
    saveRun(nr);
    if (!nr.finished) runCurrent(nr);
    else go('workoutrun');
  };
  const workoutNext = (r: WorkoutRun): { title: string; open: () => void | boolean; skill?: SkillId } | null => {
    const b = r.blocks[r.at];
    if (r.finished || !b) return null;
    const tg = b.target;
    if (tg.kind === 'practice' || ownScreen(tg.kind)) return { title: blockLabel(t, tg, s.uiLang), open: () => go('workoutrun') };
    // §5.1: the teacher's section — the first open assignment (passed ones drop out: assignedOpen). 0.151.2: it opens
    // as the homework card opens it (any kind: a drill, a topic, a chart …; it used to open lessons only, so a drill
    // assignment made Start do nothing); nothing that opens — on to the next block with a note.
    if (tg.kind === 'teacher') {
      const a = teacherPick(assignedOpen, tg.ids);
      const item = a ? assignMine.find((x) => x.id === a.id) : undefined;
      if (a) return { title: blockLabel(t, tg, s.uiLang), open: () => (item ? openAssignItem(item) : openAssignment(a.lessonId)) };
      return { title: blockLabel(t, tg, s.uiLang), open: () => false };
    }
    const ratings = ratingsOf(progress);
    // the due reviews are done (or none can be asked): the block ends and its time is the next block's, never a filler
    if (reviewsDone(r, reviewsLeft())) return workoutNext(endBlockEarly(r));
    if (tg.kind === 'warmup' || tg.kind === 'mistakes') return { title: t.review, open: () => openReview() };
    // free practice inside the workout: the weakest skill with an exercise of its own, never the weekly puzzle
    const free = (available?: SkillId[]): { title: string; open: () => void; skill?: SkillId } => {
      const k = workoutSkill(ratings, (id) => lessonMastered(progress, id), available);
      return k ? skillOpen(k) : { title: blockLabel(t, tg, s.uiLang), open: () => endEarly(r) };
    };
    // SPEC-PATH-ROLE §3: strengthen — an instrument course plays its opened technique levels (weak keys first, run from
    // the workout screen); otherwise the weakest opened ear / theory step, whose stars a clean run raises.
    if (tg.kind === 'strengthen') {
      if (instrumentCourse) return { title: blockLabel(t, tg, s.uiLang), open: () => go('workoutrun') };
      const st = strengthenStep(mview, mctx.facts);
      if (st && stepOpens(st.x.step)) return { title: nodeTitle(st.x.step, s, s.uiLang), open: () => openPathStep(st.x, st.unit, 'practice') };
      return free();
    }
    const nx = nextForBlock(b, pathView, servedSteps(r, s.conceptSkips));
    if (nx && 'step' in nx) {
      const unit = pathView.units.find((u) => u.id === nx.unitId);
      if (unit && stepOpens(nx.step.step)) return { title: nodeTitle(nx.step.step, s, s.uiLang), open: () => openConcept(nx.step, unit, r) };
    }
    // the new daily workout's concept line: no concept the gate allows (any more) — on to the next block, never another step
    if (tg.kind === 'path' && tg.gated)
      return {
        title: blockLabel(t, tg, s.uiLang),
        open: () => {
          workoutPending.current = null;
          const nr = nextBlock(r);
          saveRun(nr);
          if (!nr.finished) runCurrent(nr);
          else go('workoutrun');
        },
      };
    // Free practice (§9.1.3): the area's / skill's weakest skill, or the topic at its first level. W16: a sub-skill an
    // earlier block served today is skipped (unless every one of the area's was).
    if (tg.kind === 'area') {
      const mine = unserved(DOMAINS.find((d) => d.id === tg.area)?.skills ?? [], r.served);
      const k = workoutSkill(ratings, (id) => lessonMastered(progress, id), mine);
      return k ? { ...skillOpen(k), skill: k } : free(mine);
    }
    if (tg.kind === 'skill') return skillOpen(tg.skill);
    if (tg.kind === 'topic' && TOPIC_GEN[tg.topic]) return { title: `${TOPIC_GEN[tg.topic].title[s.uiLang]} · ${tg.level ?? 1}`, open: () => openTopic(tg.topic, tg.level ?? 1) };
    const cur = pathView.current;
    const unit = pathView.units.find((u) => u.status === 'current');
    // fix list 2026-12-02 item 17: never the lesson this session already served (a practice copy of it included)
    if (cur && unit && stepOpens(cur.step) && !servedLesson(cur.step.id, [...servedSteps(r, s.conceptSkips)])) return { title: nodeTitle(cur.step, s, s.uiLang), open: () => openConcept(cur, unit, r) };
    return free();
  };
  /** Is there a due mistake the review can still ask? */
  const reviewsLeft = (): boolean => dueReviews(progress.review, new Date()).length > 0 && canReview();
  /** A block with nothing (left) to do ends; its time joins the next block, which opens. */
  const endEarly = (r: WorkoutRun, o: { direct?: boolean } = {}): void => {
    workoutPending.current = null;
    liveBlock.current = null;
    const nr = endBlockEarly(r);
    saveRun(nr);
    if (!nr.finished) runCurrent(nr, o);
    else go('workoutrun');
  };
  /**
   * `direct`: a hand-over between blocks (the countdown ran out, Go now, a block done or skipped): a block with a screen of
   * its own opens straight in, never behind an intro with another Go (owner 2026-12-20: "he must skip twice").
   */
  const runCurrent = (r: WorkoutRun, o: { direct?: boolean } = {}): void => {
    // §5: a block whose time ran out shows its summary and the countdown first (the run screen)
    if (r.between && !r.finished) return go('workoutrun');
    if (reviewsDone(r, reviewsLeft())) return endEarly(r, o);
    const nx = workoutNext(r);
    const tg = r.blocks[r.at]?.target;
    // owner 2026-11-25: a block stopped earlier today opens straight where it stopped (its intro says so; one press goes on)
    if (tg && ownScreen(tg.kind) && blockResumable(r)) {
      openBlock(r);
      return;
    }
    if (!nx || !tg || tg.kind === 'practice' || ownScreen(tg.kind) || (tg.kind === 'strengthen' && instrumentCourse)) {
      if (o.direct && nx && tg && tg.kind !== 'practice') return openBlock(r);
      return go('workoutrun');
    }
    // W16: remember what this block serves (later Area / Topic blocks skip it)
    const served = nx.skill ?? (tg.kind === 'topic' ? `topic:${tg.topic}` : null);
    if (served) saveRun(markServed(r, served));
    // W3 (2026-12-08 owner: 4.5 min of answering credited 16 s): a lesson block is a live block — its active time is
    // booked while it is answered (every few seconds, and on the way out), never only from one clock read at the
    // result; a lesson that runs past the block's minutes is never cut (coach-like) and keeps booking on its block.
    // The result then adds its items only (live: ms 0).
    startLive(r.blocks[r.at].id, undefined, true);
    workoutPending.current = { t0: Date.now(), live: true };
    openFrom.current.path = false;
    let opened: void | boolean = false;
    try {
      opened = nx.open();
    } catch (e) {
      console.warn('workout: the block did not open', e);
      opened = false;
    }
    if (opened === false) skipBlock(r, tg.kind === 'teacher' ? (s.uiLang === 'he' ? 'אין משימה פתוחה' : 'no open assignment') : s.uiLang === 'he' ? 'לא נפתח' : "couldn't open");
  };
  /**
   * §3.3 / §12: run a warm-up, key, exercise, item or family block in the technique screen — false when there is nothing
   * to run there (the block then opens as any other).
   * - warm-up: the closed items that slipped this week, else the slow start of today's main item (the first cell of
   *   today's technique plan; the coach opens a new item in free time);
   * - key: the key's ladder (every open exercise of the key), then improvisation in the key (its own block);
   * - exercise: the rung through the 12 keys, weakest first; item: its cell, then the rung in its other keys;
   * - family: the family's coach, or its opened levels' drills.
   */
  const runTargetBlock = (b: Block): boolean => {
    const ds = drillSettingsOf(s);
    const items = progress.drillItems ?? {};
    const inst = matrixInst(ds.instrument);
    const order = keysInOrder(ds.keyOrder, false);
    const tg = b.target;
    let fam: FamilyDef | null = null;
    let walk = false;
    let queue: Drill[] | null = null;
    const cellsNow = () => (inst && techBlockRuns(s.activeCourse, ds.instrument) === 'matrix' ? projectionInput(s, ds, items, startsNow(), activeSteps(s.planStep, courseOfInstrument(inst), items, Date.now()))?.cells ?? [] : []);
    if (tg.kind === 'rubato' && tg.cells?.length && inst) {
      // the new daily workout's warm-up: its picked cell, slowly, in free time (the coach starts a new item untimed)
      const byKey = new Map(cellsNow().map((c) => [cellKey(c), c]));
      const cs = tg.cells.map((k) => byKey.get(k)).filter((c): c is MatrixCell => !!c);
      if (cs.length) fam = planFamily(cs.map((cell) => ({ cell, why: 'strengthen' as const })), { en: 'Warm-up: slowly, in free time', he: 'חימום: לאט ובזמן חופשי' });
    }
    if (fam) {
      /* the warm-up's cell is set */
    } else if (tg.kind === 'rubato') {
      const own = (tg.items ?? []).map(drillOfItem).filter((d): d is Drill => !!d);
      if (own.length) queue = own;
      else if (inst && techBlockRuns(s.activeCourse, ds.instrument) === 'matrix') {
        const tt = todayTech({ settings: s, starts: startsNow(), ds, items, minutes: techMin || b.minutes, day: today });
        const first = tt?.plan[tt.at] ?? tt?.plan[0];
        if (first) fam = planFamily([first], { en: 'Warm-up: slowly, in free time', he: 'חימום: לאט ובזמן חופשי' });
      } else {
        const q = strengthenDrills(mview, mctx);
        if (q.length) queue = q.slice(0, 1);
      }
    } else if (tg.kind === 'key') {
      if (inst) fam = keySessionLadder(families(inst), tg.root, tg.group, matrixTierOf(s, ds, items, startsNow()), items, { jazz: inJazz(s, courseOfInstrument(inst)), instrument: inst, ...(inst === 'piano' ? { licks: lickPool(items, s.lickBook), gates: pianoGatesOf(s, ds, items, startsNow()) } : {}), tracks: planRecordOf(s, courseOfInstrument(inst)), keyRound: ds.keyRound, keyLead: ds.keyLead, closerN: ds.keyCloser?.n ?? 0, unconfirmed: unconfirmedOf({ inst, starts: startsNow(), items, order: ds.keyOrder, testClean: testCleanNow, mic: !midiInUse }).covers });
    } else if (tg.kind === 'rung' && tg.cells?.length) {
      // the new daily workout's segment: the cells the offer gate allowed, in the picked order, walked as long as the block
      const byKey = new Map(cellsNow().map((c) => [cellKey(c), formCell(c, tg.form?.[cellKey(c)])]));
      const cs = tg.cells.map((k) => byKey.get(k)).filter((c): c is MatrixCell => !!c);
      if (cs.length) {
        // SPEC-LEVEL-TEST-ADAPTIVE §6.6: the block's "Not yet checked" steps are quick confirmation takes (once, at the target)
        // owner 2026-12-23: the reserve (the planner's other exercises) is what the block goes on to when its cells are played
        const reserve = (tg.reserve ?? []).map((k) => byKey.get(k)).filter((c): c is MatrixCell => !!c);
        fam = planFamily(cs.map((cell) => ({ cell, why: tg.back ? ('check' as const) : tg.confirm?.includes(cellKey(cell)) ? ('confirm' as const) : ('strengthen' as const) })), tg.back ? { en: blockLabel(t, tg, 'en'), he: blockLabel(t, tg, 'he') } : { en: axisName(wCourse, tg.axis ?? 'technique', 'en'), he: axisName(wCourse, tg.axis ?? 'technique', 'he') }, reserve.map((cell) => ({ cell, why: 'strengthen' as const })));
        walk = true;
      }
    } else if (tg.kind === 'rung' || tg.kind === 'item') {
      const cells = cellsNow();
      const cs = tg.kind === 'rung' ? rungCells(cells, tg.rung, tg.group, order, today) : itemCells(cells, tg.id, order, today);
      if (cs.length) {
        const title = cs[0].level.title;
        fam = planFamily(cs.map((cell) => ({ cell, why: 'strengthen' as const })), tg.kind === 'rung' ? { en: `${title.en} in every key`, he: `${title.he} בכל הסולמות` } : title);
        walk = true;
      } else if (tg.kind === 'item') {
        // an item off the matrix: the item, then its level's other keys
        const d = drillOfItem(tg.id);
        const lv = d ? familyById(d.spec.family)?.levels.find((l) => cellItemIds({ level: l }).includes(tg.id)) : undefined;
        let rest: Drill[] = [];
        try {
          rest = lv ? levelDrills(lv, ds.keyOrder).filter((x) => x.itemId !== tg.id) : [];
        } catch {
          rest = [];
        }
        if (d) queue = [d, ...rest];
      }
    } else if (tg.kind === 'improv' && tg.song) {
      queue = easySongRun(tg.song, tracksOf(s, courseOfInstrument(inst ?? undefined)).tracks, matrixTierOf(s, ds, items, startsNow()));
    } else if (tg.kind === 'family' && tg.sight && inst) {
      // the new daily workout's Sight-reading: today's one fresh reading item (channelPlan sightForToday)
      const wk = dayKeyIfKept(inst, `${today}T12:00:00`);
      const sd = sightForToday(s.sightDose, { instrument: inst, items, order: ds.keyOrder, start: startsNow()[READING_FAMILY[inst]], tier: readingTierOf(courseOfInstrument(inst), items), key: wk ? improvRootOf(wk) : null, day: today, ...readingStep(activeSteps(s.planStep, courseOfInstrument(inst), items, Date.now())) });
      if (sd?.keep) updateSettings({ sightDose: sd.keep });
      if (sd) queue = [sd.drill];
    } else if (tg.kind === 'family' && tg.levels) {
      // the new daily workout's dose: the family's levels the offer gate allowed (never above the current level)
      const f = familyById(tg.family as FamilyDef['id']);
      // (each step with the forms of the learner's tracks)
      const lv = f ? f.levels.filter((l) => tg.levels!.includes(l.id)).map((l) => formsInTracks(l, planRecordOf(s, courseOfInstrument(inst ?? undefined))?.tracks)) : [];
      if (f && lv.length) {
        const g = { ...f, levels: lv } as FamilyDef;
        if (coachable(g, ds.keyOrder)) fam = g;
        else
          queue = lv
            .flatMap((l) => {
              try {
                return levelDrills(l, ds.keyOrder);
              } catch {
                return [];
              }
            })
            .filter((d) => itemStatus(items[d.itemId], d.startBpm, itemTargetBpm(d)) !== 'closed')
            .slice(0, 12);
      }
    } else if (tg.kind === 'family') {
      const f = familyById(tg.family as FamilyDef['id']);
      // (a staged family — the improvisation stages — has no first drill to test: the gate asks for its coach run all the same)
      if (f && (coachable(f, ds.keyOrder) || tg.gate)) fam = f;
      else if (f) {
        queue = f.levels.flatMap((l) => {
          try {
            return levelDrills(l, ds.keyOrder);
          } catch {
            return [];
          }
        }).filter((d) => itemStatus(items[d.itemId], d.startBpm, itemTargetBpm(d)) !== 'closed').slice(0, 12);
      }
    }
    if (!fam && !queue?.length) return false;
    startLive(b.id, undefined, !!fam);
    blockQueueKey.current = null;
    beginRun({ origin: 'drills', label: 'technique', drillFrom: 'workout', chartQueue: fam ? null : queue ? blockList(b, queue) : null });
    drillToday.current = false;
    // owner 2026-11-25: the block's coach run is kept for the day under the session and the block — stopped (Back, a
    // reload, the app closed), Continue on Today opens it where it stopped
    // fix list 2026-12-02 item 7: a fresh coach run gets what is LEFT of its block (a block reopened after a short run
    // used to start a full-length coach from its first cell: the same exercise again)
    const wr = wrunRef.current;
    const bi = wr ? wr.blocks.findIndex((x) => x.id === b.id) : -1;
    const leftMin = wr && bi >= 0 ? Math.max(1, Math.round(blockLeftMs(wr, bi) / 60000)) : b.minutes;
    coachInit.current = fam ? { fam, minutes: leftMin, walk, ...(tg.kind === 'family' && tg.gate ? { gate: true as const } : {}), ...(tg.kind === 'family' && tg.levels?.length ? { startStep: tg.levels[tg.levels.length - 1] } : {}), resumeKey: wr ? blockRunKey(wr, b) : `block:${today}:${b.id}` } : null;
    setDrillsNonce((n) => n + 1);
    go('drills');
    return true;
  };
  /**
   * §12 "Practise this · N min" (a key page, an exercise page, an item): today's focus for the active course at the
   * daily length, and the session starts at once (a run in progress today is replaced only when nothing was played yet).
   */
  const practiseThis = (tg: FocusTarget) => {
    const f = focusIdOf(tg) as SessionFocus;
    const teacherMin = blocksTotal(todayBlocks) - blocksTotal(todayBlocks.filter((b) => b.target.kind !== 'teacher'));
    // (the teacher's section stays on Today's card; this session starts on the target)
    const blocks = blocksForFocus(f, Math.max(5, baseMinutes - teacherMin));
    const cur = wrunRef.current;
    const played = !!cur && cur.day === today && !cur.finished && (cur.at > 0 || Object.keys(cur.used).length > 0);
    if (played && cur) {
      // never lose progress: the session in progress keeps what was played, the focus's blocks replace the rest
      const r: WorkoutRun = { ...cur, focus: f, blocks: [...cur.blocks.slice(0, cur.at + 1), ...blocks.map((b) => ({ ...b, id: `${b.id}-p${Date.now().toString(36)}` }))] };
      updateSettings({ workoutToday: withTodayEdits(s.workoutToday, today, wCourse, blocks, f) });
      const nr = nextBlock(r);
      saveRun(nr);
      return openBlock(nr);
    }
    updateSettings({ workoutToday: withTodayEdits(s.workoutToday, today, wCourse, blocks, f) });
    const r = startRun(today, withContext(blocks), { id: `${today}:${wCourse}:${Date.now().toString(36)}`, course: wCourse, focus: f });
    saveRun(r);
    openBlock(r);
  };
  /** Open the block in progress (the run screen's Go, Next now, +2 min). */
  const openBlock = (wrun: WorkoutRun): void => {
    const b = wrun.blocks[wrun.at];
    // SKILLS-FIX §1.4 (K7): the round block — composed now through the same gate; nothing to serve hands over to the next
    if (b && b.target.kind === 'round') {
      const area = b.target.area;
      const onward = () => {
        const nr = nextBlock(wrunRef.current ?? wrun);
        saveRun(nr);
        if (nr.finished) go('workoutrun');
        else openBlock(nr);
      };
      let cand: RoundCand | null = null;
      try {
        cand = planBlockRound(roundWorld((wrun.course ?? wCourse) as CourseId), area);
      } catch (e) {
        console.warn('round block', e);
      }
      if (!cand) return onward();
      return openRoundHost(cand, 'workout', onward, null, () => go('workoutrun'), b.id);
    }
    // SPEC-PRACTICE-SESSION §3.3 / §12: the warm-up and the target blocks — each a coach run as long as the block,
    // credited with the active time played (startLive)
    if (b && (b.target.kind === 'rubato' || b.target.kind === 'key' || b.target.kind === 'rung' || b.target.kind === 'item' || b.target.kind === 'family') && runTargetBlock(b)) return;
    // the new daily workout: a segment with nothing left to offer today (its cells closed meanwhile) hands over to the next
    if (b && b.id.startsWith('da-') && (b.target.kind === 'rubato' || b.target.kind === 'rung' || b.target.kind === 'family')) {
      const nr = nextBlock(wrun);
      saveRun(nr);
      if (nr.finished) go('workoutrun');
      else openBlock(nr);
      return;
    }
    // BUILD-PLAN phase 2 + 7 ("one today"): the technique block on the piano, the guitar and the bass — today's matrix
    // cells under the coach, as long as the block (the same plan as the technique screen's "part of today's workout");
    // its time is counted take by take (creditTodayTake), so stopping resumes the block at the cell.
    if (b.target.kind === 'keys' && techBlockRuns(s.activeCourse, drillSettingsOf(s).instrument) === 'matrix') {
      beginRun({ origin: 'drills', label: 'technique', drillFrom: 'workout' });
      drillToday.current = true;
      return go('drills');
    }
    // D2: the improvisation share (repertoire without the jazz track, grooves on the drums) runs on its screen.
    // W3: credited with the active time played there (startLive), not in full on entry.
    // SPEC-WORKOUT-PICKER §3.1, §6: the Repertoire block with nothing in progress opens the picker (its clock starts after
    // the choice); a tune in progress opens its Role take
    // Walk 2026-12-20: a piece, étude or standard in progress opens straight away, also when the run was saved before it was
    // chosen (the run's block keeps the target it was planned with): the block takes today's plan's piece or tune then.
    const repNow = b.target.kind === 'improv' && b.target.mode === 'repertoire' ? repResolved(b.target) : null;
    if (repNow && !repNow.piece) {
      if (repNow.tune) return startRepTune(repNow.tune.id, repNow.tune.role, b.id);
      // (Level 0, nothing in progress: today's easy song opens straight away)
      if (b.target.kind === 'improv' && b.target.song && runTargetBlock(b)) return;
      return setRepPick({ block: b.id });
    }
    if (b.target.kind === 'improv') {
      startLive(b.id);
      const mode = b.target.mode ?? 'improv';
      // §12: a key focus improvises in its key (a minor key on its relative major's sheet, as the key of the week)
      improvKeyNext.current = b.target.root !== undefined ? improvRootOf({ root: b.target.root, group: b.target.group ?? 'major' }) : null;
      improvStyleNext.current = b.target.style ?? null;
      tasteBand.current = false;
      // SPEC-IMPROV-FOLD D6 (the piano): no studio part; a block planned before the fold opens the one take's family
      // (owner 2026-12-23: the block's coach run, ready to take; the family page only when the run cannot open)
      if (mode === 'improv' && improvInDrills(s.activeCourse)) return runTargetBlock({ ...b, target: improvBlockTarget(b.target)! }) ? undefined : openImprovDrills();
      if (mode === 'improv') {
        improvInit.current = null;
        improvWorkout.current = true;
      }
      // the Repertoire block on the learner's current library piece: straight into its staged coach
      if (mode === 'repertoire') engineArgNext.current = repNow?.piece ?? b.target.piece ?? null;
      return go(mode === 'repertoire' ? 'pieces' : mode === 'grooves' ? 'groove-echo' : 'improv');
    }
    // Any other block (this screen restored on a path / area / warm-up block): open it as Continue would.
    // SPEC-PATH-ROLE §3: an instrument course's strengthen block — the opened levels' drills, weak keys first
    // (also the technique block on the drums: no keys, so no matrix).
    if ((b.target.kind === 'strengthen' || b.target.kind === 'keys') && instrumentCourse) {
      startLive(b.id);
      let q = strengthenDrills(mview, mctx);
      // AUDIT-5 #5: an item on a plateau leads the block (once in the opened levels' pool or not, it is edge work).
      const pf = plateausOf(progress, loadLedger(), localDay(new Date()), 4).find((f) => f.scope === 'item' && f.kind === 'plateau');
      const pd = pf ? drillOfItem(pf.id) : undefined;
      if (pd && q.length) q = [pd, ...q.filter((d) => d.itemId !== pd.itemId)].slice(0, Math.max(q.length, 1));
      // SPEC-STYLE-FOCUS §5: on the drums the style block is grooves by tempo, 60/30/10 by the focus (THE weights),
      // its slice of the technique block (todayPlan.STYLE_SHARE) first, each groove at its next tempo
      if (s.activeCourse === 'drums' && b.target.kind === 'keys') {
        const day = localDay(new Date());
        const items = progress.drillItems ?? {};
        const picks = drumStyleBlock(families('drums'), items, weightedFocus(s, 'drums', day), matrixTierOf(s, drillSettingsOf(s), items, startsNow()), Math.max(DRUM_GROOVE_MINUTES, Math.round(b.minutes * STYLE_SHARE)), day);
        const styled = picks.map((x) => x.drill);
        q = [...styled, ...q.filter((d) => !styled.some((x) => x.itemId === d.itemId))];
      }
      beginRun({ origin: 'drills', label: 'technique', drillFrom: 'workout', chartQueue: q.length ? blockList(b, q) : null });
      return go('drills');
    }
    if (b.target.kind !== 'game' && b.target.kind !== 'vocal') return runCurrent(wrun);
    // Games and the vocal warm-up run on their own screens: credited with the active time there (W3).
    startLive(b.id);
    // The four-slot session's Tunes block (practiceMethod.ts): the head levels for what slot 2 worked on.
    let tunesQ: Drill[] | null = null;
    if (b.id.startsWith('tunes-') && settings) {
      const levels = [...catalog(), ...guitarCatalog()].flatMap((f) => f.levels);
      let q: Drill[] = [];
      for (const id of tuneSlotLevels(progress.drillItems ?? {}).levels) {
        const lv = levels.find((l) => l.id === id);
        if (!lv) continue;
        try {
          q = levelDrills(lv, drillSettingsOf(settings).keyOrder).slice(0, 6);
        } catch {
          q = [];
        }
        if (q.length) break;
      }
      tunesQ = q.length ? q : null;
    }
    if (b.target.kind === 'game') {
      // SPEC-PRACTICE-IA-3 §5: a Repertoire piece due for review opens on its page
      // §3.4: credited by the active time across the piece's practice routes (drills, charts, singing … opened from it);
      // the piece's exits come back to the run
      if (b.target.game === 'rep-review' && b.target.piece) {
        liveBlock.current = { ...liveBlock.current!, routes: REP_REVIEW_ROUTES };
        workoutPending.current = { t0: Date.now(), live: true };
        return openRep({ piece: b.target.piece, from: 'today' });
      }
      if (b.target.game === 'licks') {
        endRun();
        return openVocab({ today: true, wayIn: 'today' });
      }
      if (b.target.game === 'drills') beginRun({ origin: 'drills', label: 'technique', drillFrom: 'workout', chartQueue: tunesQ });
      go(b.target.game as Route);
    }
    else {
      // SPEC-VOICE-2 §4.4: a daily-plan voice block opens its level (or the vocal warm-up on its own exercises)
      if (b.target.kind === 'vocal' && (b.target.refs?.length || b.target.warm)) {
        setVocalWarmup(!!b.target.warm && !b.target.refs?.length);
        // each opening brings the block's next level (vocalBlockRef), not always its first
        setVocalLevel(vocalBlockRef(b.target.refs, progress.vocal, localDay(new Date())));
      }
      go('vocal');
    }
  };
  const startWorkout = () => {
    void piano.unlock();
    const r = wrun && wrun.day === today && !wrun.finished ? wrun : newRun(withContext(todayBlocks));
    saveRun(r);
    runCurrent(r);
  };
  /** Credit a finished session to the block in progress (W2, W3). */
  const noteWorkoutResult = (p: Progress, stepId: string | null, openedId: string | null = null) => {
    const r = wrunRef.current;
    const lastR = lastRealResult(p.history);
    if (!r || r.finished || !lastR) return;
    const fromWorkout = workoutPending.current;
    // a live block (the Repertoire review) keeps its session open: its minutes come from the live clock
    if (!fromWorkout?.live) workoutPending.current = null;
    // W3: active time (gaps over 15 s with no input count as 15 s), not the wall clock
    const ms = fromWorkout?.live ? 0 : fromWorkout ? activeSince(fromWorkout.t0) : lastR.total * 30000;
    // From the road (not started in the workout): only path steps that fit the current block count (W2).
    if (!fromWorkout) {
      const b = r.blocks[r.at];
      const step = stepId ? pathView.units.flatMap((u) => u.steps).find((x) => x.step.id === stepId)?.step : null;
      const fits = !!b && !!step && (b.target.kind === 'path' || (b.target.kind === 'area' && b.target.area === step.domain));
      if (!fits) return;
    }
    // a step opened in this run is served whether or not it passed: the next Continue never opens it (its items) again
    const booked = addSession(r, ms, lastR.total, lastR.firstTry, stepId ?? undefined, fromWorkout?.live ? liveBlock.current?.id : undefined);
    saveRun(fromWorkout && openedId ? markTried(booked, openedId) : booked);
  };

  // Instrument sound (spec Q): load the chosen sample set (falls back to the classic piano on failure).
  // The guitar course sounds like a guitar (0.66: a modelled plucked string; the piano before), whatever the piano sound.
  // The bass course's games, lessons and neck taps sound on the bass (unmarked notes up to C4).
  const courseVoice = settings?.activeCourse === 'bass' ? 'bass' : null;
  useEffect(() => piano.setCourseVoice(courseVoice), [courseVoice]);
  const soundId = settings?.activeCourse === 'guitar' ? 'guitar' : (settings?.sound ?? DEFAULT_SOUND);
  useEffect(() => {
    void piano.setSound(soundId);
  }, [soundId]);
  // GUITAR_DEEPENING §8: the modelled guitar's voice (steel / nylon / clean electric), by the add-ons or the player's choice.
  // SPEC-WORKOUT-SUBAREA §8, §9.2: "auto" follows the guitar's chosen row (jazz → the clean electric, classical → nylon,
  // pop → steel); no style focus.
  const gRow = settings ? tracksOf(settings, 'guitar').tracks[0] : null;
  const gAddOns: ('jazz' | 'fingerstyle')[] = gRow === 'jazz' ? ['jazz'] : gRow === 'classical' ? ['fingerstyle'] : [];
  const guitarVoice = settings ? guitarVoiceOf(settings.guitarVoice, gAddOns) : 'steel';
  useEffect(() => piano.setGuitarVoice(guitarVoice), [guitarVoice]);
  // Sound quality (0.69): Lite / Standard / Studio by device, or the player's choice (the 0.54 grand detail maps onto it).
  const soundQuality = settings ? qualityOf(settings) : 'auto';
  useEffect(() => piano.setQuality(soundQuality), [soundQuality]);
  const latencyMode = settings?.audioLatency ?? 'auto';
  useEffect(() => piano.setLatencyMode(latencyMode), [latencyMode]);
  // Only the screens with a band load the band (drums + bass): charts, improv, grooves, the metronome's kit, the mixer,
  // and the drums and bass courses everywhere. Elsewhere its sets are let go after a while (Lite / Standard).
  const bandScene = BAND_ROUTES.has(route) || settings?.activeCourse === 'drums' || settings?.activeCourse === 'bass';
  useEffect(() => piano.setScene({ band: bandScene }), [bandScene]);
  const organReg = settings?.organReg ?? 'jazz';
  const organFast = !!settings?.organFast;
  useEffect(() => piano.setOrgan({ reg: organReg, fast: organFast }), [organReg, organFast]);
  const epTremolo = settings?.epTremolo ?? 0;
  useEffect(() => piano.setTremolo(epTremolo), [epTremolo]);
  const bandDrums = settings?.bandDrums ?? 'jazz';
  useEffect(() => piano.setBandDrums(bandDrums), [bandDrums]);
  const droneSoundId = settings?.droneSound ?? 'soft';
  useEffect(() => {
    void piano.setDroneSound(droneSoundId);
  }, [droneSoundId]);

  const fresh0 = () => progress.history.length === 0 && !Object.values(progress.lessons).some((l) => (l?.completions ?? 0) > 0);
  // First visit: the intake questionnaire comes before anything else (once; "later" counts as answered).
  // Automated runs see it only when asked (?intake), like the quick lessons.
  useEffect(() => {
    if (!settings || !progressReady || settings.intake !== undefined) return;
    const automated = (SIMULATED || params.has('unlock') || (typeof navigator !== 'undefined' && navigator.webdriver)) && !params.has('intake') && !params.has('welcome');
    if (params.has('intake') && fresh0() && route === 'home') return go('intake');
    const fresh = progress.history.length === 0 && !Object.values(progress.lessons).some((l) => (l?.completions ?? 0) > 0);
    // 0.52: the short onboarding (splash → welcome → a first taste → three questions); the full questionnaire stays in Settings.
    if ((!automated || params.has('welcome')) && fresh && route === 'home') go('welcome');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings?.intake, route, progressReady]);
  // First run: remember the current version silently and when this device started (untimed first week).
  useEffect(() => {
    if (settings && !settings.seenVersion) updateSettings({ seenVersion: APP_VERSION });
    if (settings && !settings.firstUseAt) updateSettings({ firstUseAt: new Date().toISOString() });
  }, [settings, updateSettings]);

  if (!settings) return <div className="boot" />;
  const news = unseenChanges(s.seenVersion);
  // Existing players (not the first run): what they have not done yet of today's first-run flow.
  const automatedRun = (SIMULATED || params.has('unlock') || (typeof navigator !== 'undefined' && navigator.webdriver)) && !params.has('catchup');
  const started = progress.history.length > 0 || Object.values(progress.lessons).some((l) => (l?.completions ?? 0) > 0);
  const courseAreas: DomainId[] = instrumentCourse ? [] : COURSE_AREAS[(s.activeCourse ?? 'ear') as CourseId] ?? [];
  const courseSkills = instrumentCourse ? null : coursePlacementSkills((s.activeCourse ?? 'ear') as CourseId, jazzOpenIn(s, (s.activeCourse ?? 'ear') as CourseId));
  const pending = catchUp(s, progress, courseAreas, courseSkills);
  // 0.84: the "continue your level test" card only for a test of this course — an old all-areas test (from before
  // 0.83) came back from Home in the keys course.
  const savedPlacement = route === 'home' ? placementOfCourse(loadPlacement(), courseAreas, courseSkills) : null;
  void dropTick;
  const lastThing = route === 'home' && !automatedRun ? latestAnything([PLACEMENT_KEY], activeC) : null;
  // A questionnaire left half-way shows as partly filled, to continue any time (also before any lesson).
  const intakeDraft = route === 'home' ? intakeDraftProgress() : null;
  const catchUpKey = `${pending.key}${intakeDraft ? '|draft' : ''}`;
  const showCatchUp = !automatedRun && (intakeDraft || (!savedPlacement && started && hasCatchUp(pending))) && s.catchUpHidden !== catchUpKey;

  const order = personalOrder((s.intake as Intake | null | undefined)?.priorities, s.track);
  const states = lessonStates(progress, order);
  const idx = order.indexOf(lessonId);
  const nextId = order[idx + 1];
  const canNext = nextId && states[nextId] !== 'locked';
  // The recap's actions (0.68.1, owner): a path session → "Next step" (and "Continue workout" as a second button only
  // when the session belongs to a workout in progress); a workout block → "Continue workout"; other generated sessions
  // (practice topic, review, level test) → the Skill Map; a hand-made lesson → the next lesson.
  const workoutLive = !!wrun && !wrun.finished && wrun.day === today;
  // A path step started from the path screen still counts for the workout when it fits the block in progress (W2).
  const pathStepNow = origin.path && lastStepId.current ? pathView.units.flatMap((u) => u.steps).find((x) => x.step.id === lastStepId.current)?.step : null;
  // SPEC-PATH-TODAY-PRACTICE §3.1: the step's closing screen — when this session opened the path step (✓ now), the recap
  // says so and offers "Keep practising now" (the step's home in Practice)
  const stepOpenNow = (() => {
    const pk = origin.path && slot ? parsePathStepKey(slot.key) : null;
    if (!pk || (pk.course && pk.course !== (s.activeCourse ?? 'ear'))) return null;
    const x = pathView.units.flatMap((u) => u.steps).find((y) => y.step.id === pk.stepId);
    // SPEC-LEVEL-TEST §6.2: after a passed quick check the step is ✓ (`tested`) — "✓ now" finds it too
    if (!x || (x.state !== 'done' && x.state !== 'mastered' && !(pk.mode === 'pquick' && x.state === 'tested'))) return null;
    const f = stepHome(x);
    return f ? { open: f } : null;
  })();
  const blockNow = wrun && !wrun.finished ? wrun.blocks[wrun.at] : undefined;
  const pathFitsBlock = !!pathStepNow && !!blockNow && (blockNow.target.kind === 'path' || (blockNow.target.kind === 'area' && blockNow.target.area === pathStepNow.domain));
  const workoutAction = workoutLive && (origin.workout || pathFitsBlock) ? { label: s.uiLang === 'en' ? `Continue workout · ${minutesOf(runLeftMs(wrun!))} min` : `להמשיך באימון · ${minutesOf(runLeftMs(wrun!))} דק׳`, open: () => {
    // the recap's countdown IS the hand-over: the block that just ran out is over (no second countdown on the run screen)
    const cur = wrunRef.current!;
    const r = clearBetween(cur);
    if (r !== cur) saveRun(r);
    runCurrent(r, { direct: true });
  } } : null;
  // owner 2026-12-20 (a continuous workout): a session the workout opened ends with the shared hand-over — the summary
  // stays, then "Next: <area> — <sub-area>" counts down and the next block starts by itself (Stay stops it)
  const recapHandoff =
    workoutAction && origin.workout && wrun && blockNow
      ? { id: blockNow.id, area: blockLabel(t, blockNow.target, s.uiLang, blockNow.id), sub: blockSubName(blockNow.target, s.uiLang, (id) => pieceTitle(id, s.uiLang)), minutesLeft: minutesOf(runLeftMs(wrun)), go: workoutAction.open }
      : undefined;
  // owner 2026-12-20: a screen a block handed the player to (the improvisation studio, the piece coach …) shows the workout
  // strip — the block's name and its time left; at 0 the take in progress finishes first (liveTimeUp), then the hand-over
  // (the live block is closed at its time-up: the line stays, on that block, until the hand-over)
  const stripId = liveBlock.current?.id ?? (liveTimeUp.current ? wrun?.between : undefined);
  const stripBlock = wrun && !wrun.finished && wrun.day === today && !!stripId && WORKOUT_STRIP_ROUTES.has(route) ? wrun.blocks.find((b) => b.id === stripId) : undefined;
  // SPEC-COURSE-START: the level-test offer (after the first session for "well", after session 3 for the rest) and the
  // first-week card (sessions 2–3 weave in the path's probe steps).
  const csSessions = sessionsSince(progress.history, activeC, cStart?.tasteDoneAt);
  const csOffer = offerDue(cStart, csSessions, levelTested(activeC, progress.testsDone, Object.keys(startsNow())), localDay(new Date()));
  // SPEC-LEVEL-TEST §5.3 / SPEC-PLACEMENT §9.4: the re-test card (a tested course; never beside the first offer)
  const csRetest = !csOffer && levelTested(activeC, progress.testsDone, Object.keys(startsNow()))
    ? retestOffer(progress, activeC, cStart, localDay(new Date()), { byMic: !s.midiInput, range: s.voiceRange, tracks: tracksOf(s, activeC).tracks, ratings: Object.fromEntries(Object.entries(ratingsOf(progress)).filter(([k, r]) => !k.includes('/') && r && evidence(r) === 'measured').map(([k, r]) => [k, r!.r])) })
    : null;
  // §5.4 (mockup lt-resume): a saved instrument level test offers its rest on Today; Later hides it until tomorrow
  // (the active course first, then the learner's other instrument courses: a test started in Drills keeps its course)
  const ltCourse = [activeC, ...((s.courses ?? []) as CourseId[])].find((c) => courseStored(c) && loadSavedTest(c)) ?? null;
  const ltSaved = ltCourse ? loadSavedTest(ltCourse) : null;
  const ltLaterKey = `tt:ltResumeLater:${ltCourse}`;
  const ltResumeCard =
    ltSaved && (() => { try { return localStorage.getItem(ltLaterKey) !== localDay(new Date()); } catch { return true; } })() ? (
      <TestResumeCard
        lang={s.uiLang === 'he' ? 'he' : 'en'}
        course={ltCourse!}
        st={ltSaved}
        units={ltTestUnits(ltCourse!, { tracks: tracksOf(s, ltCourse!).tracks })}
        onContinue={() => (ltCourse !== activeC && updateSettings({ activeCourse: ltCourse! }), openLevelTest(ltSaved.scope, ltCourse!))}
        onLater={() => {
          try {
            localStorage.setItem(ltLaterKey, localDay(new Date()));
          } catch {
            /* storage full */
          }
          setProgress((p) => ({ ...p }));
        }}
      />
    ) : null;
  // owner 2026-12-22: back after more than RETURN_GAP_DAYS, the whole test is offered again — never forced, once per gap
  const returnCard = comeback?.back && lastPractice && !csOffer && !ltSaved && cStart?.returnOfferFor !== lastPractice && levelTested(activeC, progress.testsDone, Object.keys(startsNow())) ? (
    <ReturnCard
      lang={s.uiLang === 'he' ? 'he' : 'en'}
      course={activeC}
      onTest={() => (updateCourseStart((m) => answerReturn(m, activeC, lastPractice)), openLevelTest())}
      onLater={() => updateCourseStart((m) => answerReturn(m, activeC, lastPractice))}
    />
  ) : null;
  const retestCard = !returnCard && csRetest && csRetest.areas.length > 0 ? (
    <RetestCard
      lang={s.uiLang === 'he' ? 'he' : 'en'}
      course={activeC}
      areas={csRetest.areas}
      down={csRetest.down}
      onTest={() => (updateCourseStart((m) => answerRetest(m, activeC, new Date().toISOString())), openLevelTest({ kind: 'area', areas: csRetest.areas }))}
      onLater={() => updateCourseStart((m) => answerRetest(m, activeC, new Date().toISOString()))}
    />
  ) : null;
  const csDay = firstWeekDay(cStart, csSessions);
  const csReal = realMusicCard(cStart, csSessions, localDay(new Date()));
  const recapNext: { label?: string; open: (() => void) | null; secondary?: { label: string; open: () => void } } = slot?.key.startsWith('taste:')
    ? { label: s.uiLang === 'en' ? 'See your first result' : 'לתוצאה הראשונה', open: () => go('coursestart') }
    : slot?.key.startsWith('real:')
    ? { label: s.uiLang === 'en' ? 'See the result' : 'לתוצאה', open: () => go('home') }
    : checkTechWaiting && checkTech.current
    ? { label: s.uiLang === 'en' ? 'Playing part' : 'חלק הנגינה', open: startCheckTech }
    : origin.path
    ? { label: s.uiLang === 'en' ? 'Next step' : 'לשלב הבא', open: openNextStep, secondary: workoutAction ?? undefined }
    : workoutAction
      ? { label: workoutAction.label, open: workoutAction.open }
      : generated
        ? { label: t.seeSkillMap, open: () => openSkillMap() }
        : { open: canNext ? () => openLesson(nextId) : null };

  const isTab = (TAB_ROUTES as string[]).includes(route);
  // exercise screens without their own flag get a small edge tab
  const reportTab = !isTab && !mini && !NO_REPORT_TAB.has(route);
  // The side menu (SPEC-DESKTOP): shown from 700 px wide by CSS; not during the first questionnaire or the studio.
  const withSide = route !== 'intake' && route !== 'welcome' && route !== 'coursestart' && !mini;
  const onPalette = (h: PaletteHit) => {
    if (h.kind === 'nav') return sideNav(h.id);
    if (h.kind === 'topic') return openTopic(h.id, 1);
    if (h.kind === 'song') return go('songs');
    // AUDIT-THEORY-HELP §5.4: a lesson opens its player; a glossary term its sheet (the line, a sound, its lesson).
    if (h.kind === 'lesson') return MINI_LESSONS[h.id] ? openRefresher(MINI_LESSONS[h.id], () => undefined) : undefined;
    if (h.kind === 'term') return setTermSheet(theoryForTerm(h.id));
    location.hash = `/settings/${h.id}`;
    go('settings');
  };
  /** The Progress page's links, one per registry entry (navRegistry.ts PROGRESS_LINKS: the side menu lists the same),
   *  opened by the side menu's own opener (the recordings card is a plain link to the same route). */
  const progressLink: Record<ProgressLinkId, ReactNode> = {
    diary: <WithActivity progress={progress}>{(vp) => <DiaryEntryCard lang={s.uiLang} onOpen={() => sideNav('diary')} history={vp.history} settings={s} />}</WithActivity>,
    insights: (
      <button className="set-card in-entry" onClick={() => sideNav('insights')} data-open-insights="1">
        <span className="in-entry-n" dir="ltr">
          <LineIcon k="insights" size={20} />
        </span>
        <span className="in-entry-text">
          <b>{s.uiLang === 'he' ? 'תובנות' : 'Insights'}</b>
          <small>{s.uiLang === 'he' ? 'מפת הידיים, טביעת הגרוב, מפת הבלבולים' : 'Hand map, groove fingerprint, confusion map'}</small>
        </span>
        <span aria-hidden="true">
          <LineIcon k="chev" size={16} className="c2-chev" />
        </span>
      </button>
    ),
    // Phase 3 (SPEC-PRACTICE-IA-3 §2): logging practice away from the app sits beside the diary.
    log: (
      <button className="set-card in-entry in-log" onClick={() => sideNav('log')} data-open-log="progress">
        <span className="in-entry-n">
          <LineIcon k="log" size={20} />
        </span>
        <span className="in-entry-text">
          <b>{s.uiLang === 'he' ? 'רישום אימון מחוץ לאפליקציה' : 'Log practice away from the app'}</b>
          <small>{s.uiLang === 'he' ? 'דקות, מה תרגלתם, הערה' : 'Minutes, what you practiced, a note'}</small>
        </span>
        <span aria-hidden="true">
          <Icon k="plus" size={16} />
        </span>
      </button>
    ),
    recordings: <RecordingsEntryCard lang={s.uiLang} />,
  };
  /** The one opener every menu uses (navRegistry.ts, owner 2026-12-04): the side menu, the Practice cards and tools, the
   *  Progress links, the menu sheet and the palette open a screen the same way. */
  const meBack = (): Route => {
    const b = fromMe.current;
    fromMe.current = false;
    return b ? 'me' : 'home';
  };
  /** Repertoire's Jazz / Classical tabs (IA 2026-12-07): in the courses with a classical library; owner 2026-12-20: Classical
   *  opens first (and comes first) for anyone who has the classical track. */
  const repClassicalFirst = () => !!s.activeCourse && repHasClassical(s.activeCourse) && tracksOf(s, s.activeCourse).tracks.includes('classical');
  // owner 2026-12-19: a classical-only learner's Repertoire is the classical library (the address `#/repertoire` is the jazz list)
  const repClassicalOnly = !!s.activeCourse && repHasClassical(s.activeCourse) && courseCtx.tracks?.length === 1 && courseCtx.tracks[0] === 'classical';
  const repTabs = (on: RepTab) =>
    repHasClassical(s.activeCourse) ? <RepTabs lang={s.uiLang} on={on} classicalFirst={repClassicalFirst()} tracks={courseCtx.tracks} onAdd={() => openTracksSetting(courseCtx.active)} onPick={(t) => location.replace(t === 'classical' ? '#/classical' : `#${repHash({})}`)} /> : undefined;
  const sideNav = (id: NavId) => {
    // Per course (owner 2026-11-13): an instrument course's level test is played, not a multiple-choice ear quiz.
    if (id === 'placement') return findLevel();
    // Phase 3: one Repertoire for every piece (charts, scores, recordings, Ear's jazz standards inside it).
    // IA 2026-12-07: one Repertoire tile; a classical main style opens its Classical tab first.
    if (id === 'repertoire') return repClassicalFirst() ? openClassical() : openRep({});
    // The classical library (keys; the guitar library, Beta): Back returns where it was opened.
    if (id === 'classical') return openClassical();
    // Owner 2026-11-22: one Licks tile; GUITAR_DEEPENING §6.3: the chord finder and builder open by their quick lesson
    // the first time.
    if (id === 'chordfinder' || id === 'chordbuilder') return gate(`game:${id}`, () => go(id));
    if (id === 'gamelist') {
      try {
        sessionStorage.setItem('toneturn.practice', 'games');
      } catch {
        /* private mode */
      }
      setArcadeKey((k) => k + 1);
      return go('arcade');
    }
    if (id === 'mixer') return openMixer();
    if (id === 'badges') return openProgressTab('badges');
    if (id === 'log') return setLogOpen(true);
    if (id === 'improv') (improvInit.current = null), (improvWorkout.current = false);
    // The voice's Drills are the vocal programs (courseRows.ts COURSE_NAV).
    // The course the menus were built from (CourseContext), so the list and its routes never disagree.
    go(navRoute(id, courseCtx.active) as Route);
  };

  // AUDIT-5 #5: act on a plateau — step back on the tempo ladder, another key, or open the item (loop the weak bars
  // from its error map); a flat skill goes into a mixed workout. The try is remembered so the next one rotates.
  const drillOfItem = (itemId: string): Drill | undefined => {
    const st = progress.drillItems?.[itemId];
    // a never-played item: its family is the id's first part (generate.itemIdOf)
    const f = familyById(st ? st.family : (itemId.split(':')[0] as FamilyDef['id']));
    for (const lv of f?.levels ?? []) {
      try {
        const d = levelDrills(lv, drillSettingsOf(s).keyOrder).find((x) => x.itemId === itemId);
        if (d) return d;
      } catch {
        /* a level that can't build here (another instrument's tuning) */
      }
    }
    return undefined;
  };
  /** Owner 2026-12-22: every single exercise the app opens by name — what is left for a level (practice/keyGaps.ts), a closed
   *  step's Harmony step, a plateau, the plan's exercise in its key — is the step's own practice: its family's coach session
   *  on that step and key (engine/drills/stepSession.ts), never a list of one take. Its end is the screen it was opened on. */
  const openStepSession = (t: StepTarget) => {
    const ds = drillSettingsOf(s);
    const f = familyById(t.levelId.replace(/-\d+$/, '') as FamilyId);
    const st = stepStart(f?.levels.find((l) => l.id === t.levelId), t, ds.keyOrder);
    if (!f || !st) return go('drills');
    const start = () => {
      beginRun({ origin: 'drills', label: 'technique', drillFrom: 'step', step: t });
      setDrillsFamily(null);
      setDrillsKey(null);
      setDrillsLevel(null);
      setDrillsNonce((n) => n + 1);
      go('drills');
    };
    // a session start asks for the round first, as By topic's own does (§1.5 rule 1); one continued does not
    if (hasCoachRun(stepRunKey(ds.instrument, f.id, st))) return start();
    roundFirst('by-topic', start, { family: f.id });
  };
  // the level bars inside Drills and the closed steps take the same route (ui/gapOpen.ts hands it on)
  setGapOpener(openStepSession);
  const actOnPlateau = (f: PlateauFinding) => {
    recordPlateauTry({ id: f.scope === 'skill' ? `skill:${f.id}` : f.id, how: f.how, base: f.now });
    const st = f.scope === 'item' ? progress.drillItems?.[f.id] : undefined;
    if (!st) return go('home');
    const fam = familyById(st.family);
    const open = () => {
      const t = stepOfItemId(fam, f.id, drillSettingsOf(s).keyOrder);
      return t ? openStepSession(t) : go('drills');
    };
    if (f.how === 'key') {
      const k = otherKey(progress.drillItems ?? {}, st.family, st.key, [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]);
      const q = fam ? inKeyDrills(fam, progress.drillItems ?? {}, drillSettingsOf(s).keyOrder, k, startsNow()[st.family as FamilyId], drillSettingsOf(s).instrument ?? 'piano') : [];
      if (!q.length) return open();
      beginRun({ origin: 'drills', label: 'technique', drillFrom: 'skillkey', chartQueue: q });
      return go('drills');
    }
    if (f.how === 'slower') return void store.setDrillItem(stepBack(st)).then((p) => (setProgress(p), open()));
    open();
  };
  /** Names for the diary's ledger ids: lesson titles and game names. */
  const ledgerLabel = (id: string): string | null => {
    const rest = id.slice(2);
    if (id.startsWith('l:')) {
      if (LESSON_META[rest as LessonId]) return lessonTitle(rest as LessonId);
      const generic: Record<string, [string, string]> = { review: ['Review', 'חזרה'], topic: ['Topic lesson', 'שיעור נושא'], placement: ['Find my level', 'מציאת רמה'], 'weekly-puzzle': ['Weekly puzzle', 'חידה שבועית'] };
      const g = generic[rest] ?? (rest.startsWith('vocal') ? ['Voice drills', 'תרגילי קול'] : null);
      return g ? g[s.uiLang === 'he' ? 1 : 0] : null;
    }
    if (id.startsWith('g:')) {
      const g = GAMES2.find((x) => x.id === rest);
      if (g) return g[s.uiLang][0];
      const mem: Record<string, [string, string]> = { melody: ['Melody memory', 'זיכרון מלודי'], rhythm: ['Rhythm memory', 'זיכרון קצבי'] };
      return mem[rest]?.[s.uiLang === 'he' ? 1 : 0] ?? null;
    }
    return null;
  };

  // The parent digest page stands alone (no menus, no sign-in).
  if (digestToken)
    return (
      <div className="app">
        <DigestScreen token={digestToken} lang={s.uiLang} t={t} onHome={() => ((location.hash = ''), setDigestToken(null))} />
      </div>
    );
  // The public link of a shared phrase stands alone too (hear it, see it, try it in free time — no account needed).
  if (publicLink && !challengeSignedIn)
    return (
      <div className="app">
        <PhrasePublicScreen
          code={publicLink.code}
          beat={publicLink.beat}
          lang={s.uiLang}
          signedIn={false}
          onOpenInApp={() => setPublicLink(null)}
          onSignIn={() => {
            try {
              localStorage.setItem('toneturn.phraseLink', `${publicLink.code}${publicLink.beat ? `/${publicLink.beat}` : ''}`);
            } catch {
              /* fine */
            }
            if (cloudConfigured) void signInWithGoogle();
          }}
          onHome={() => ((location.hash = ''), setPublicLink(null))}
        />
      </div>
    );

  return (
    <CourseContext.Provider value={courseCtx}>
    <FreshWorkoutContext.Provider value={isNewBlock}>
    <MiniGateContext.Provider value={gate}>
    <TheoryHelpContext.Provider value={theoryApi}>
    <RoundEndRowContext.Provider value={roundEndRowApi}>
    <div className={`app ${isTab ? 'has-tabs' : ''} ${withSide ? 'with-side' : ''}`}>
      {withSide && <CommandPalette lang={s.uiLang} onPick={onPalette} />}
      {repPick && repPickView && (
        <RepPicker
          lang={s.uiLang}
          view={repPickView}
          roles={(repTunesTrack?.roles.map((r) => r.id) ?? []).filter((r) => repPickView.picks.every((p) => p.ref.kind !== 'tune' || repRolesOf(p.ref.tuneId).includes(r)))}
          realisation={repTunesTrack?.roles.find((r) => r.credit === 'realisation')?.id ?? null}
          current={repPick.change ? repCurrent : null}
          onTab={(sub) => setRepPick({ ...repPick, sub })}
          onChoose={chooseRep}
          onBrowse={(sub) => (setRepPick(null), sub === 'standards' ? go('repertoire') : openClassical())}
          onClose={() => setRepPick(null)}
        />
      )}
      {SIMULATED && <div className="sim-banner">{t.simulated}</div>}
      {stripBlock && wrun && (
        <WorkoutMap
          lang={s.uiLang === 'he' ? 'he' : 'en'}
          blocks={mapBlocksOf(t, wrun, s.uiLang, (id) => pieceTitle(id, s.uiLang))}
          at={wrun.blocks.findIndex((b) => b.id === stripBlock.id)}
          plannedMs={stripBlock.minutes * 60000}
          leftMs={() => {
            const r = wrunRef.current;
            const lb = liveBlock.current;
            const i = r && lb ? r.blocks.findIndex((b) => b.id === lb.id) : -1;
            return r && lb && i >= 0 ? liveLeftMs(r, i, activeSince(lb.t0), lb.credited) : 0;
          }}
        />
      )}
      {withSide && <Sidebar route={route} lang={s.uiLang} onNav={sideNav} me={{ name: playerFirstName, streak: gems.streak.count, onOpen: () => go('settings') }} extra={<>
            <WhatsNewButton t={t} lang={s.uiLang} unseen={news.length > 0} onSeen={() => updateSettings({ seenVersion: APP_VERSION })} />
            <MonthReviewIcon t={t} lang={s.uiLang} progress={progress} seenMonth={s.monthReviewSeen} onSeen={(monthReviewSeen) => updateSettings({ monthReviewSeen })} />
          </>} />}
      {roundHost && (
        <RoundHostView
          host={roundHost}
          lang={s.uiLang}
          drills={(step: RoundTakeStep, d: Drill) => (
            <Drills
              key={`round-${roundHost.run.rid ?? ''}-${roundHost.step}`}
              starts={startsNow()}
              lang={s.uiLang}
              settings={s}
              onSettings={updateSettings}
              items={{ ...(progress.drillItems ?? {}), ...roundHost.items }}
              onDiag={diagOp}
              onTake={(st, evs, xp, m) => (roundCredit(st), take(st, evs, xp, m, true))}
              onBack={roundLeave}
              queue={[d]}
              onQueueDone={() => undefined}
              round={step}
            />
          )}
          onStart={roundStartTap}
          onLater={roundLaterTap}
          onTook={roundTook}
          onNext={roundNext}
          onDone={roundDone}
          endLine={roundEndLine()}
          retryIn={roundRetryIn()}
          external={(run) =>
            run.cand.kind === 'ear-sprt' && roundHost.earOffer ? (
              <EarRoundScreen key={`${run.cand.area}:${run.cand.t}`} t={t} settings={s} area={run.cand.area as EarArea} offer={roundHost.earOffer} playerName={playerFirstName} onMode={(mode) => updateSettings({ mode })} onProgress={setProgress} onEnd={roundEarEnd} />
            ) : null
          }
          endExtra={
            roundHost.earEnd?.status === 'passed' && roundHost.earEnd.ups.some((u) => u.area !== '*' && u.to >= 1) ? (
              <LevelUpMoment records={roundHost.earEnd.ups} lang={s.uiLang} onContinue={() => roundEarMomentSeen()} />
            ) : undefined
          }
        />
      )}
      {opener && (
        <Opener
          key={opener.spec.kind === 'course' ? `c:${opener.spec.course}` : `u:${opener.spec.unitId}`}
          spec={opener.spec}
          lang={s.outputLang}
          onDone={() => {
            const then = opener.then;
            setOpener(null);
            then?.();
          }}
        />
      )}
      {mini && (
        <MiniLessonPlayer
          t={t}
          settings={s}
          lesson={mini.lesson}
          name={playerFirstName}
          startDeep={!!mini.deep}
          startStep={mini.step}
          onFinish={(heardAll) => {
            // A lesson writes only its "seen" flags — never XP, minutes, ticks, knows, streak or a Path ✓ (theoryHelp.test.ts)
            updateSettings(lessonSeenPatch(settings, mini.lesson.id, heardAll));
            const then = mini.then;
            miniOpen.current = false;
            setMini(null);
            then();
          }}
        />
      )}
      {termSheet && !mini && (
        <TheorySheet
          target={termSheet}
          lang={s.uiLang}
          onClose={() => setTermSheet(null)}
          onLesson={(deep) => {
            const t = termSheet;
            setTermSheet(null);
            if (t.lesson) openRefresher(t.lesson, () => undefined, { deep, ...(t.step !== undefined && deep === t.deep ? { step: t.step } : {}) });
          }}
        />
      )}
      {isTab && route !== 'home' && !mini && (
        <div className="tab-topbar">
          <TopBar bell={bellBtn} keysSound={keysSound} tracks={topTracks} t={t} lang={s.uiLang} streak={gems.streak} onStreak={() => setStreakOpen(true)} whatsNew={{ unseen: news.length > 0, onSeen: () => updateSettings({ seenVersion: APP_VERSION }) }} headerExtra={<MonthReviewIcon t={t} lang={s.uiLang} progress={progress} seenMonth={s.monthReviewSeen} onSeen={(monthReviewSeen) => updateSettings({ monthReviewSeen })} />} onMenu={() => setMenuOpen(true)} />
        </div>
      )}
      {/* platform floor: a screen that throws is reported and replaced by a way back; resets on the next route */}
      <ScreenBoundary resetKey={route} onHome={() => go('home')}>
      {route === 'learned' && <LearnedScreen t={t} settings={s} name={playerFirstName} onLearned={markLearned} onBack={() => go(toolFrom.current)} />}
      {route === 'home' && (
        <Home
          bell={bellBtn}
          keysSound={keysSound}
          t={t}
          settings={s}
          progress={progress}
          workout={
            <>
            {/* SPEC-PATH-TODAY-PRACTICE §3.4: "continue where I stopped" at the top of Today too (the same point as Practice) */}
            <ContinueStrip lang={s.uiLang} course={activeC} />
            {waitArea && (
              <WaitingAsk
                lang={s.uiLang}
                areaName={domainTopic(waitArea, s.uiLang)}
                area={waitArea}
                onLessRoom={() => (setWaitAsked(waitArea, localDay(new Date(Date.now() + 14 * 86400000))), updateSettings({ pathLessRoom: [...new Set([...(s.pathLessRoom ?? []), waitArea])] }))}
                onKeep={() => (setWaitAsked(waitArea, localDay(new Date(Date.now() + 14 * 86400000))), setWaitTick((n) => n + 1))}
              />
            )}
            {creditSum ? (
              <CrossCreditSummary
                sum={ccAll && creditSums ? creditSums.full : creditSum}
                lang={s.uiLang}
                title={s.uiLang === 'he' ? 'האימון של היום' : "Today's workout"}
                sub={workoutSubs.keys ? `${blocksTotal(todayBlocks)} ${s.uiLang === 'he' ? 'דק׳' : 'min'} · ${workoutSubs.keys}` : null}
                onContinue={() => (mustAskVoice() ? setConsentThen(() => () => startWorkout()) : startWorkout())}
                onMore={() => setCcAll(true)}
                onPlus5={() => onWorkoutLength(blocksTotal(todayBlocks) + 5)}
              />
            ) : (
            <WorkoutCard
              t={t}
              lang={s.uiLang}
              blocks={wrun && wrun.day === today && !wrun.finished ? wrun.blocks : todayBlocks}
              run={wrun && wrun.day === today ? wrun : null}
              view={pathView}
              nextStep={hasTracks(wCourse) ? <TodayNextStep lang={s.uiLang} course={wCourse as CourseId} progress={progress} onOpen={() => openProgressTab('overview')} /> : null}
              nextLine={workoutNext(wrun && wrun.day === today && !wrun.finished ? wrun : newRun(withContext(todayBlocks)))?.title ?? null}
              edited={!!todayEdits && wFocus === 'plan'}
              onStart={() => (mustAskVoice() ? setConsentThen(() => () => startWorkout()) : startWorkout())}
              onReset={() => updateSettings({ workoutToday: withTodayEdits(s.workoutToday, today, wCourse, null, 'plan') })}
              leadsTo={leadsLine}
              subs={repLine ? { ...workoutSubs, repertoire: repLine.item?.join(' · ') ?? (s.uiLang === 'he' ? 'בחרו מה לנגן' : 'Choose what to play') } : workoutSubs}
              rep={repLine}
              trackChips={trackChips}
              onElse={() => go('arcade')}
              ctx={wctx}
              onCtx={setWctx}
              focus={wFocus}
              focusAreas={focusAreas(COURSE_AREAS[wCourse])}
              onFocus={onWorkoutFocus}
              onLength={onWorkoutLength}
              reason={todayEdits ? null : comeback ? (comeback.back ? RETURN_LINE : COMEBACK_LINE) : suggestion.reason}
              focusModes={focusModesOf(wCourse)}
              loadSheet={wCourse === 'keys' || wCourse === 'guitar' || wCourse === 'bass' || wCourse === 'drums' ? loadFocusSheet : undefined}
              da={daInfo}
              focusLabel={focusLabelOf(wFocus)}
            />
            )}
            {/* Polish 2026-12-08 (owner: Today too busy): the week strip lives on Progress › Overview now */}
            {/* SPEC-WEEK-PLAN-TILT §2: this week's coach suggestion, while unanswered (it changes the plan above) */}
            {/* only while the plan above can still change: the plan view, not edited for today, technique in the workout, no run started today */}
            {wFocus === 'plan' && !todayEdits && s.drills?.inWorkout !== false && !(wrun && wrun.day === today) && <CoachTilt today_ starts={startsNow()} settings={s} lang={s.uiLang} course={wCourse as CourseId} today={today} weak={weakAreaOf(ratingsOf(progress))} onSettings={updateSettings} />}
            </>
          }
          // Polish 2026-12-08 (owner: Today too busy): Today keeps the workout and what starts practice (a teacher's phrase);
          // the day's numbers, the week, the repertoire goal, the quests and the style card moved to Progress › Overview.
          today={
            <>
              <TodayAssigned settings={s} progress={progress} onEncore={(h) => (location.hash = h)} />
              {/* SPEC-REPERTOIRE-READING §2.7: pieces ready for a refresh, one tap into the piece */}
              {s.activeCourse && pieceInstOfCourse(s.activeCourse) && <TodayRefreshCard lang={s.uiLang} course={s.activeCourse} onOpen={openLibraryInCoach} />}
            </>
          }
          headerExtra={<MonthReviewIcon t={t} lang={s.uiLang} progress={progress} seenMonth={s.monthReviewSeen} onSeen={(monthReviewSeen) => updateSettings({ monthReviewSeen })} />}
          streak={gems.streak}
          onStreak={() => setStreakOpen(true)}
          onMenu={() => setMenuOpen(true)}
          assigned={user && assignHere.length ? <AssignedCard t={t} items={assignHere} lang={s.uiLang} fresh={assignFresh} onOpen={(a) => (setNextMark(false), openAssignItem(a))} next={nextMark} /> : null}
          startLessonLink={activeC === 'ear' && cStage === 'welcome'}
          startHero={cStage !== 'done' ? <CourseStartHero course={activeC} track={entryTrack(activeC)} lang={s.uiLang} stage={cStage} cs={cStart} jazz={tasteJazz(activeC)} beyond={tasteIsBeyond()} onStart={continueCourseStart} onFindLevel={findLevel} onIntro={openersOn && courseOpenerSeen(s.openers, activeC) ? () => setOpener({ spec: { kind: 'course', course: activeC, report: cStart?.report ?? 'new', replay: true, taste: tasteFor(activeC, cStart?.report, tasteJazz(activeC), entryTrack(activeC)).title, jazz: jazzOpenIn(s, activeC), track: entryTrack(activeC) } }) : undefined} /> : undefined}
          news={
            <>
              {/* SPEC-COURSE-ENTRY §5: once, after the first course's first success (one course at first entry) */}
              {(s.courses ?? []).length === 1 && cStage === 'done' && !!cStart?.winSeenAt && !s.addCourseCard && visibleCourses().some((c) => !(s.courses ?? []).includes(c.id)) && (
                <AddCourseCard lang={s.uiLang} others={visibleCourses().filter((c) => !(s.courses ?? []).includes(c.id)).map((c) => c.name[s.uiLang])} onChoose={() => setCourseSheet('add')} onLater={() => updateSettings({ addCourseCard: 'hidden' })} />
              )}
              <DepthCard lang={s.uiLang} onOpen={() => go('depth')} />
              {csOffer && <LevelOfferCard lang={s.uiLang} length={levelTestEstimateFromSettings(s, activeC)} onFind={findLevel} onLater={() => updateCourseStart((m) => snoozeOffer(m, activeC, localDay(new Date())))} />}
              {ltResumeCard}
              {returnCard}
              {retestCard}
              {csReal && cStage === 'done' && (
                <RealMusicCard
                  lang={s.uiLang}
                  mode={csReal}
                  def={realMusicFor(activeC, cStart?.report, entryTrack(activeC))}
                  cs={cStart}
                  onStart={startReal}
                  onLater={() => updateCourseStart((m) => skipReal(m, activeC, csNow(), csSessions, localDay(new Date())))}
                  onClose={() => updateCourseStart((m) => markRealSeen(m, activeC, csNow()))}
                />
              )}
              {csDay && cStage === 'done' && csReal !== 'offer' && <FirstWeekCard lang={s.uiLang} day={csDay} picks={pickProbes(pathView.units)} onOpen={(x, unit) => openFromPath(x, unit, 'step')} />}
              {(progress.ratingEvents?.length ?? 0) > 0 && <NickPrompt lang={s.uiLang} s={s} onChange={updateSettings} />}
              {lastFreeze && settings?.seenFreezeDay !== lastFreeze && gems.streak.count > 0 && (
                <FreezeToast t={t} lang={s.uiLang} count={gems.streak.count} onClose={() => updateSettings({ seenFreezeDay: lastFreeze })} />
              )}
              {savedPlacement && (
                <ResumePlacementCard
                  t={t}
                  progress={placementProgressOf(savedPlacement)}
                  onContinue={() => resumePlacement(savedPlacement)}
                  onRestart={() => {
                    clearPlacement();
                    openEarTest((savedPlacement.lesson as EarTestLessonDef).placementScope ?? { kind: 'course' }, true);
                  }}
                />
              )}
              {lastThing && (
                <ResumeSessionCard
                  t={t}
                  title={lastThing.v.title}
                  progress={lastThing.kind === 'session' ? sessionProgressOf(lastThing.v) : { answered: lastThing.v.done, total: lastThing.v.total }}
                  onContinue={() => (lastThing.kind === 'session' ? continueSession(lastThing.v) : continueSlot(lastThing.v.key, lastThing.v.route as Route))}
                  onDrop={() => {
                    if (lastThing.kind === 'session') clearSession(lastThing.v.key);
                    else clearSlot(lastThing.v.key);
                    setDropTick((x) => x + 1);
                  }}
                />
              )}
              {showCatchUp && (
                <CatchUpCard
                  t={t}
                  c={{ ...pending, ...(intakeDraft && pending.intake === null ? { intake: 'later' as const } : {}), ...(savedPlacement ? { unmeasured: [] } : {}) }}
                  draft={intakeDraft}
                  onIntake={() => go('intake')}
                  onMeasure={() => (instrumentCourse ? openLevelTest() : openLevelTest({ kind: 'units', units: pending.unmeasured }))}
                  onFindLevel={() => openLevelTest()}
                  onHide={() => updateSettings({ catchUpHidden: catchUpKey })}
                />
              )}
            </>
          }
          whatsNew={{ unseen: news.length > 0, onSeen: () => updateSettings({ seenVersion: APP_VERSION }) }}
          onPlacement={(d) => (d ? openLevelTest(earScopeOf(d)) : findLevel())}
          onFindLevel={findLevel}
          levelAreas={instrumentCourse || s.activeCourse === 'voice' ? [] : (s.activeCourse ?? 'ear') === 'ear' ? [...COURSE_AREAS.ear, 'creative'] : COURSE_AREAS[(s.activeCourse ?? 'ear') as CourseId] ?? []}
          onMode={(mode) => updateSettings({ mode })}
          onPractice={(id, consented) => {
            if (consented) updateSettings({ voiceConsent: true });
            openLesson(id);
          }}
          onButtonsInstead={(id) => {
            updateSettings({ mode: 'buttons' });
            openLesson(id);
          }}
        />
      )}
      {/* IA 2026-12-07 (owner): the path screen is gone — #/path lands on Progress, whose "What's next" shows its order. */}
      {route === 'arcade' && (
        <PlayScreen
          key={arcadeKey}
          playExtra={(() => {
            // owner 2026-12-19: the styles card suggests the jazz electives, so a learner with tracks and no jazz track has none
            const line = courseCtx.tracks?.length && !courseCtx.tracks.includes('jazz') ? null : styleRowLine({ settings: s, lang: s.uiLang, course: courseCtx.active, today: localDay(new Date()), weak: weakAreaOf(ratingsOf(progress)), suggestion: focusSuggest });
            return line ? (
              <button type="button" className="c2-tile c2-place" onClick={() => setStylesOpen(true)} data-styles-row="1">
                <span className="c2-g">
                  <LineIcon k={STYLES_LINE} />
                </span>
                <span className="c2-txt">
                  <span className="c2-name">
                    <b>{s.uiLang === 'he' ? 'סגנונות' : 'Styles'}</b>
                  </span>
                  <small dir="auto">{line}</small>
                </span>
                <LineIcon k="chev" size={16} className="c2-chev" />
              </button>
            ) : null;
          })()}
          status={{
            repertoire: (() => {
              const g = repGoal(s.activeCourse ?? 'ear', repResults(progress.lessons, s.activeCourse ?? 'ear'));
              return `${g.title[s.uiLang]} · ${g.now}/${g.target}`;
            })(),
            standards: (() => {
              const g = repGoal('jazz', repResults(progress.lessons, 'jazz'));
              return `${g.title[s.uiLang]} · ${g.now}/${g.target}`;
            })(),
            ...((s.knownChords ?? []).length ? { songs: s.uiLang === 'he' ? `${(s.knownChords ?? []).length} אקורדים` : `${(s.knownChords ?? []).length} chords` } : {}),
            ...(s.progPuzzle?.[localDay(new Date())] ? { puzzle: s.uiLang === 'he' ? 'שוחק היום' : 'Played today' } : {}),
            // The Licks tile: the library's reviews and my phrases' keys due today, together.
            ...((() => {
              const d = licksDue(s.lickBook);
              const n = d.library + d.mine;
              return n ? { licks: s.uiLang === 'he' ? `${n} לחזרה היום` : `${n} due today` } : {};
            })()),
            ...(Object.keys(s.challengeBest ?? {}).length ? { improv: `${Object.values(s.challengeBest ?? {}).filter((x) => x >= 0.85).length}/${CHALLENGES.length}` } : {}),
          }}
          t={t}
          progress={progress}
          onGame={(k) => {
            setGameKind(k);
            go('games');
          }}
          onTrueFalse={() => gate('game:truefalse', () => go('truefalse'))}
          onDuel={() => go('duel')}
          onGhost={() => go('ghost')}
          onDaily={() => go('daily')}
          onPuzzle={openPuzzle}
          onGame2={(id) => go(id)}
          onBoard={() => go('gameboard')}
          lang={s.uiLang}
          // 2026-12-04: the places and tools the page shows come from the navigation registry; every card opens through
          // the side menu's own opener (one way per screen: the quick lessons, the voice's drills, the classical library).
          hub={sideNav}
          onOnline={() => {
            setOnlineFacts(null);
            setOnlineCode('');
            setOnlineKey((k) => k + 1);
            go('online');
          }}
        />
      )}
      {route === 'earround' && !roundHost && <RouteHome go={go} />}
      {route === 'lesson' && (
        <LessonScreen
          key={lessonKey}
          playerName={playerFirstName}
          t={t}
          lessonId={lessonId}
          settings={s}
          autoStart={autoStart}
          onMode={(mode) => updateSettings({ mode })}
          onExit={() => {
            if (techAfterPlacement.current) {
              techAfterPlacement.current = false;
              beginRun({ origin: 'drills', label: 'technique', drillFrom: 'test' });
              return go('drills');
            }
            go('home');
          }}
          onAgain={() => ((againing.current = true), window.setTimeout(() => (againing.current = false), 0), generated?.def.id === 'placement' ? openEarTest((generated.def as EarTestLessonDef).placementScope ?? { kind: 'course' }, true) : generated?.def.id === 'review' ? openReview() : generated?.def.id === 'modes' ? openModes(modesAgainLevel(generated.def)) : generated?.def.id === 'wrong-notes' ? openWrongNotes(wrongLevel) : generated ? againGenerated() : openLesson(lessonId))}
          brief={slot?.brief}
          briefSeen={!!slot?.briefSeen}
          onKeepStep={slot?.brief?.keepStep ? () => updateSettings({ pathKeep: [...new Set([...(s.pathKeep ?? []), slot.brief!.keepStep!])] }) : undefined}
          onFullPractice={slot?.brief?.pathStep && slot.brief.topic ? () => {
            // SPEC-PATH-TODAY-PRACTICE §3.1: the topic's own practice, beyond the step's minimum (free, not the step).
            pendingStep.current = null;
            openTopic(slot.brief!.topic!, slot.brief!.level ?? 1);
          } : undefined}
          lessonDef={generated?.def ?? slot?.resume?.lesson}
          sessionId={slot?.sessionId}
          adapt={generated?.adapt}
          resume={slot?.resume}
          onStep={(st) => {
            // every graded answer is an input for the workout's and the practice clock's active time, whatever answered it
            noteActivity();
            notePracticeInput();
            if (slot) saveSession(slot.key, slot.title, st, slot.seed, slot.sessionId);
            // Five answers in, today is a practice day (the streak), even if the session is left unfinished.
            if (st.records.filter((r) => r.attempts.length).length === 5) void store.markPracticeDay().then(setProgress);
          }}
          onDone={() => {
            setLessonResultKey(lessonKey);
            if (slot) clearSession(slot.key);
          }}
          nextLabel={recapNext.label}
          secondary={recapNext.secondary}
          handoff={recapHandoff}
          stepOpen={stepOpenNow ?? undefined}
          ratings={ratingsOf(progress)}
          recent={recentBySkill(progress)}
          onNext={recapNext.open}
          onProgress={(p) => {
            setProgress(p);
            notePathResult(p);
            // A course's taste lesson finished: its measured first win (the first one only), then the win screen.
            const tc = slot?.key.startsWith('taste:') ? (slot.key.slice(6) as CourseId) : null;
            const r = lastRealResult(p.history);
            if (tc && r) updateCourseStart((m) => markTasteDone(m, tc, { kind: 'lesson', right: r.firstTry, total: r.total, xp: r.xp }, r.completedAt));
            // Day 3's "real music" moment as questions: its measured result (kept once) for the card on Home.
            const rc = slot?.key.startsWith('real:') ? (slot.key.slice(5) as CourseId) : null;
            if (rc && r) updateCourseStart((m) => markRealDone(m, rc, { kind: 'lesson', right: r.firstTry, total: r.total, xp: r.xp }, r.completedAt));
            if (user) void runSync();
          }}
          onSettings={updateSettings}
        />
      )}
      {route === 'settings' && (
        <SettingsScreen t={t} settings={s} readingLevel={pianoReadingLevel(progress.drillItems ?? {})} ratings={ratingsOf(progress)} courseLevels={courseLevelsOf(s.courses ?? ['ear'], progress)} onChange={changeSettings} onBack={() => go(meBack())} onPlans={() => go('plans')} onAdmin={plan?.admin ? () => go('admin') : undefined} onIntake={() => go('intake')} onDepth={() => go('depth')} onMixer={openMixer} account={<AccountCard t={t} user={user} sync={sync} />} />
      )}
      {route === 'depth' && <DepthScreen lang={s.uiLang} onBack={() => go(ACTIVE_PARTNER ? 'home' : 'settings')} onOpen={openDepthLink} />}
      {route === 'friends' && <AgeGate active={!!user} lang={s.uiLang} birthYear={s.birthYear} onSet={(birthYear) => updateSettings({ birthYear })} onBack={() => go('home')}><FriendsScreen profileErr={profileErr} settings={s} t={t} user={user} sync={sync} progress={progress} streak={gems.streak.count} onBack={() => go('home')} onBestTier={(b) => b > (s.bestLeague ?? 0) && updateSettings({ bestLeague: b })} onLeagueSeen={(leagueSeen) => updateSettings({ leagueSeen })} classes={<ClassesScreen t={t} settings={s} onSettings={updateSettings} user={user} onBack={() => go('friends')} onOpenLesson={(id) => openAssignment(id)} onOpenItem={openAssignItem} embedded />} /></AgeGate>}
      {route === 'alltools' && <AllToolsScreen lang={s.uiLang} onOpen={sideNav} onBack={() => go('arcade')} />}
      {route === 'me' && (
        <MeScreen
          lang={s.uiLang}
          settings={s}
          onChange={updateSettings}
          courseLevels={courseLevelsOf(s.courses ?? ['ear'], progress)}
          courseTracks={courseTrackViewsOf(s.courses ?? ['ear'], progress)}
          onBadges={() => openProgressTab('badges')}
          onFindLevel={() => sideNav('placement')}
          onCheck={() => ((fromMe.current = true), go('diagnostics'))}
          onSettings={() => ((fromMe.current = true), go('settings'))}
          signedIn={!!user}
          onSignIn={() => ((fromMe.current = true), (location.hash = '#/settings/account'))}
          settingsPane={<SettingsScreen embedded t={t} settings={s} readingLevel={pianoReadingLevel(progress.drillItems ?? {})} onChange={changeSettings} onBack={() => go('me')} onPlans={() => go('plans')} onAdmin={plan?.admin ? () => go('admin') : undefined} onIntake={() => go('intake')} onDepth={() => go('depth')} onMixer={openMixer} account={<AccountCard t={t} user={user} sync={sync} />} />}
        />
      )}
      {route === 'skills' && (
        <WithActivity progress={progress}>{(vp) => (
        <ProgressTabs
          t={t}
          lang={s.uiLang}
          progress={vp}
          // IA 2026-12-07: the Ear course's "Level N ready" check sits under its areas (instrument areas say it in their rows)
          next={<>{cStage === 'done' && <CourseGoalCard course={activeC} lang={s.uiLang} cs={cStart} facts={s.pathFacts} />}<WhatsNext lang={s.uiLang} bare={hasTracks(activeC)} units={cStage === 'done' && !hasTracks(activeC) ? mview.units : []} title={(x) => nodeTitle(x.step, s, s.uiLang)} onOpen={(x, unit) => openFromPath(x, unit, 'step')} closed={(x) => closedOfPathStep(x, progress.drillItems ?? {})} skips={s.conceptSkips} onAboutUnit={openersOn ? (u) => setOpener({ spec: unitOpenerSpec(u, true) }) : undefined} onAboutCourse={openersOn && courseOpenerSeen(s.openers, activeC) ? () => setOpener({ spec: { kind: 'course', course: activeC, report: cStart?.report ?? 'new', replay: true, taste: tasteFor(activeC, cStart?.report, tasteJazz(activeC), entryTrack(activeC)).title, jazz: jazzOpenIn(s, activeC), track: entryTrack(activeC) } }) : undefined} rooms={<PathExtras t={t} progress={progress} view={pathView} lang={s.uiLang} onTopic={openTopic} onModes={openModes} onWrongNotes={openWrongNotes} onAbsolute={openAbsolute} onReview={() => openReview()} onRuns={openRuns} onDrone={() => go('drone')} onLearned={() => go('learned')} learnedCount={learnedCount(s)} onDrills={() => go('drills')} onVocal={(warm) => (setVocalWarmup(warm), go('vocal'))} />} /><AllLessons lang={s.uiLang} naming={s.naming} onLesson={(id) => (mustAskVoice() ? setConsentThen(() => () => openLesson(id)) : openLesson(id))} /></>}
          links={
            // 2026-11-29: one list with one icon column (the diary's big "16 s" squeezed its row, the log row had no icon).
            // 2026-12-04: the rows and their order are the registry's (the side menu's Progress lists the same).
            // IA 2026-12-07: the course's theory lessons sit in the same one list (no card of its own look).
            <>
              {PROGRESS_LINKS.map((e) => <Fragment key={e.id}>{progressLink[e.id]}</Fragment>)}
              {courseFamilies(s.activeCourse ?? 'ear') && <CourseLearnCard lang={s.uiLang} course={s.activeCourse ?? 'ear'} learned={s.learned} onOpen={() => go('learned')} />}
            </>
          }
          overview={
            <>
              {/* PM §6.1: the Ear chord card and the rating-domain tiles are gone; the level card and the areas lead */}
              {challengeInCourse(s.activeCourse ?? 'ear') && <ChallengeCard month={localDay(new Date()).slice(0, 7)} value={challengeValue(progress, localDay(new Date()).slice(0, 7))} lang={s.uiLang} onOpen={() => go('challenges')} />}
            </>
          }
          // SPEC-DESIGN-PASS §5: one source for the week (This week on Overview, the session end, the diary); the plan by area on Time
          settings={s}
          streak={gems.streak.count}
          momentum={momentumNow.now}
          onOpenGap={openStepSession}
          plan={weekStrip ? <WeekStrip strip={weekStrip} course={wCourse as CourseId} lang={s.uiLang} onOpenArea={openSkillArea} /> : undefined}
          map={<SkillMap t={t} lang={s.uiLang} progress={progress} vocabUse={vocabInUse(progress.drillItems ?? {}, s.lickBook)} styles={recordStyles(s, (s.activeCourse ?? 'ear') as CourseId)} bestLeague={s.bestLeague} rotationStats={s.rotationStats} onBack={() => go('home')} onPractice={practiceSkill} onPracticeVocal={practiceVocalAxis} onPlacement={(d) => (d ? openLevelTest(earScopeOf(d)) : findLevel())} onTestArea={courseStored(s.activeCourse) ? (a) => setLtScopeSheet({ area: a }) : undefined} onCheckNow={checkNowArea} onOpenGap={openStepSession} />}
          badges={<BadgeShelf lang={s.uiLang} log={readLog(progress.badges)} ev={badgeEval} course={(s.activeCourse ?? 'ear') as CourseId} courses={(s.courses ?? ['ear']) as CourseId[]} onStart={() => go('home')} />}
        />
        )}</WithActivity>
      )}
      {ltScopeSheet && (
        <LevelTestScopeSheet
          lang={s.uiLang === 'he' ? 'he' : 'en'}
          course={activeC}
          units={levelTestUnitsFromSettings(s, activeC)}
          area={ltScopeSheet.area}
          {...(ltScopeSheet.on ? { on: ltScopeSheet.on } : {})}
          onClose={() => setLtScopeSheet(null)}
          onStart={(sc) => (setLtScopeSheet(null), openLevelTest(sc as LtScope))}
        />
      )}
      <SoundBlocked lang={s.uiLang} />
      <CaptureIndicator lang={s.uiLang} />
      {askKeysSound && <KeysSoundAsk device={askKeysSound} lang={s.uiLang} onAnswer={(appSound) => updateSettings({ midiSound: appSound, midiSoundAsked: true })} />}
      {freshNotice && (
        <div className="sheet-backdrop" onClick={() => setFreshNotice(false)}>
          <div className="sheet fresh-sheet" role="dialog" aria-modal="true" aria-labelledby="fresh-title" onClick={(e) => e.stopPropagation()} data-fresh-notice>
            <h2 id="fresh-title">{s.uiLang === 'he' ? 'מצב בדיקה: מתחילים מחדש' : 'Testing round: a fresh start'}</h2>
            <p>
              {s.uiLang === 'he'
                ? 'האימון היומי, התפריטים והמסכים השתנו, ולכן ההתקדמות של כל הבודקים נמחקה בכוונה. כך תוכלו לחוות את האפליקציה כמו משתמש חדש: שאלות ההיכרות, בחירת קורס, האימון היומי והתפריטים.'
                : 'The daily session, the menus and the screens changed, so every tester’s progress was cleared on purpose. Now you can try the app as a new player would: the first questions, choosing a course, the daily session and the menus.'}
            </p>
            <p className="muted">{s.uiLang === 'he' ? 'הסטריק, השפה, הכינוי, הכיול וההקלטות שלכם נשמרו.' : 'Your streak, language, nickname, calibration and recordings were kept.'}</p>
            <button className="btn primary" autoFocus onClick={() => setFreshNotice(false)}>
              {s.uiLang === 'he' ? 'מתחילים' : 'Start'}
            </button>
          </div>
        </div>
      )}
      {consentThen && (
        <div className="sheet-backdrop" onClick={() => setConsentThen(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="consent2-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="consent2-title">
              <MicIcon /> {t.consentTitle}
            </h2>
            <p>
              <ConsentBody lang={s.uiLang} />
            </p>
            <button
              className="btn primary"
              autoFocus
              onClick={() => {
                const go2 = consentThen;
                setConsentThen(null);
                voiceAnswered.current = true;
                updateSettings(VOICE_AGREED);
                go2();
              }}
            >
              {consentThen === CHOSE_VOICE ? t.consentAllowOnly : t.consentAllow}
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                const go2 = consentThen;
                setConsentThen(null);
                voiceAnswered.current = true;
                updateSettings({ mode: 'buttons' });
                go2();
              }}
            >
              {t.consentButtons}
            </button>
          </div>
        </div>
      )}
      {menuOpen && (
        <MenuSheet
          t={t}
          settings={s}
          user={user}
          account={<AccountCard t={t} user={user} sync={sync} compact />}
          extra={
            <>
              <WhatsNewButton t={t} lang={s.uiLang} unseen={news.length > 0} onSeen={() => updateSettings({ seenVersion: APP_VERSION })} />
              <MonthReviewIcon t={t} lang={s.uiLang} progress={progress} seenMonth={s.monthReviewSeen} onSeen={(monthReviewSeen) => updateSettings({ monthReviewSeen })} />
            </>
          }
          onClose={() => setMenuOpen(false)}
          onSettings={updateSettings}
          onNavigate={(id) => {
            setMenuOpen(false);
            sideNav(id);
          }}
        />
      )}
      {route === 'games' && (
        <GameSetup
          t={t}
          initialKind={gameSetup?.kind ?? gameKind}
          progress={progress}
          settings={s}
          onSettings={updateSettings}
          onBack={() => go('arcade')}
          onTrueFalse={() => gate('game:truefalse', () => go('truefalse'))}
          tiers={(k) => tierFor(k)}
          onStart={(v) =>
            gate(v.kind === 'melody' ? 'game:echo' : 'game:beat', () => {
              void piano.unlock(); // the Start gesture
              setGameSetup(v);
              setGameKey((k) => k + 1);
              enterPlay();
              onRouteApp('game');
              setRoute('game');
            })
          }
        />
      )}
      {route === 'truefalse' && (
        <TrueFalseScreen
          t={t}
          settings={s}
          progress={progress}
          tier={tierFor('truefalse')}
          onBack={() => go('arcade')}
          onProgress={setProgress}
          onOnline={(topics, level) => {
            setOnlineFacts({ topics, level });
            setOnlineCode('');
            setOnlineKey((k) => k + 1);
            go('online');
          }}
        />
      )}
      {route === 'coursestart' && pendingAdd && (
        <EntryDotsContext.Provider value={entryDots(pendingAdd.course, 'add', pendingAdd.report, REAL_REGISTRY)}>
          {!pendingAdd.report ? (
            <CourseWelcome
              key={pendingAdd.course!}
              course={pendingAdd.course!}
              lang={s.uiLang}
              undecided
              onReport={(report) => updateSettings((cur) => (cur.courseEntry ? { courseEntry: { ...cur.courseEntry, report, at: new Date().toISOString() } } : {}))}
              onBack={() => (updateSettings({ courseEntry: null }), go('home'))}
            />
          ) : tracksStepShown(REAL_REGISTRY, pendingAdd.course!) ? (
            <TracksStep
              key={pendingAdd.course!}
              course={pendingAdd.course!}
              lang={s.uiLang}
              value={pendingTracks(REAL_REGISTRY, pendingAdd)!}
              onChange={(r) => updateSettings((cur) => (cur.courseEntry ? { courseEntry: { ...cur.courseEntry, tracks: r, at: new Date().toISOString() } } : {}))}
              onBack={() => updateSettings((cur) => (cur.courseEntry ? { courseEntry: { ...cur.courseEntry, report: undefined, tracks: null } } : {}))}
              onNext={() => updateSettings((cur) => commitCourseEntry(cur))}
            />
          ) : (
            <CommitNow onCommit={() => updateSettings((cur) => commitCourseEntry(cur))} />
          )}
        </EntryDotsContext.Provider>
      )}
      {route === 'coursestart' && !pendingAdd && (
        <EntryDotsContext.Provider value={entryDots(activeC, cStart?.fromOnboarding ? 'first' : 'add', cStart?.report, REAL_REGISTRY)}>
        {cStage === 'welcome' && entryReport.current ? null : cStage === 'welcome' || csWelcomeAgain ? (
          <CourseWelcome key={activeC} course={activeC} track={entryTrack(activeC)} lang={s.uiLang} report={cStart?.report} onReport={onCourseReport} onBack={() => (csWelcomeAgain ? setCsWelcomeAgain(false) : go('home'))} />
        ) : cStage === 'ratings' ? (
          <SelfRatings
            key={activeC}
            course={activeC}
            lang={s.uiLang}
            self={s.channelSelf?.[activeC]}
            onSelf={(v) => updateSettings((cur) => ({ channelSelf: { ...(cur.channelSelf ?? {}), [activeC]: v } }))}
            onBack={() => setCsWelcomeAgain(true)}
            onDone={() => {
              const m = markRatings(settings?.courseStart, activeC, csNow());
              updateCourseStart(() => m);
              afterStep(m, activeC);
            }}
          />
        ) : cStage === 'start' || cStage === 'test' ? (
          <StartChoiceStep
            key={activeC}
            course={activeC}
            lang={s.uiLang}
            report={cStart?.report}
            length={levelTestEstimateFromSettings(s, activeC)}
            onBack={() => setCsWelcomeAgain(true)}
            onPick={(k) => {
              updateCourseStart((m) => markStartChoice(m, activeC, k));
              if (k === 'test') findLevel();
              else startTaste();
            }}
          />
        ) : cStage === 'setup' ? (
          <CourseSetup
            key={activeC}
            course={activeC}
            lang={s.uiLang}
            settings={s}
            onSettings={updateSettings}
            onBack={() => setCsWelcomeAgain(true)}
            onDone={(skipped) => {
              const m = markSetup(settings?.courseStart, activeC, csNow(), skipped);
              updateCourseStart(() => m);
              afterStep(m, activeC);
            }}
          />
        ) : cStage === 'win' && cStart?.tasteDoneAt ? (
          <FirstWin
            course={activeC}
            track={entryTrack(activeC)}
            lang={s.uiLang}
            cs={cStart}
            streak={gems.streak.count}
            dailyMinutes={s.dailyMinutes}
            practiceDays={s.practiceDays}
            reminderHour={s.reminderHour}
            testLength={levelTestEstimateFromSettings(s, activeC)}
            onPath={() => leaveWin(() => go('path'))}
            onFindLevel={() => leaveWin(findLevel)}
            onDailyGoal={({ minutes, days }) => updateSettings((cur) => setDated(cur, { dailyMinutes: clampDaily(minutes), practiceDays: days, dailyGoal: xpGoalOfMinutes(minutes) }))}
            onReminder={async (h) => {
              updateSettings({ reminderHour: h });
              if (!user) return 'signin';
              try {
                const st = await enablePush(s.uiLang, h); // the screen's language (outputLang is the narration voice)
                return st === 'on' ? 'on' : st === 'denied' ? 'denied' : 'unsupported';
              } catch {
                return 'error';
              }
            }}
            onPersonalGoal={(id) => {
              const g = id ? goalById(activeC, id) : null;
              updateCourseStart((m) => setPersonalGoal(m, activeC, g ? { id: g.id, at: csNow(), weeks: g.weeks, steps: g.steps } : null));
            }}
          />
        ) : null}
        </EntryDotsContext.Provider>
      )}
      {route === 'welcome' && (
        <Onboarding
          lang={s.uiLang}
          onSignIn={() => void signInWithGoogle()}
          entry={s.courseEntry}
          onEntry={(e) => updateSettings({ courseEntry: e })}
          onDone={(res) => {
            // SPEC-COURSE-START: no level test before any music — the first course opens with its welcome card.
            // SPEC-COURSE-ENTRY §2.1: the pending entry commits here (the one course, its tracks, its start stamp).
            updateSettings((cur) => ({ ...res.patch, ...commitCourseEntry(cur), pathFacts: unfreezeIfEarly(res.patch.pathFacts ?? cur.pathFacts) }));
            go('coursestart');
          }}
        />
      )}
      {route === 'intake' && (
        <IntakeScreen
          t={t}
          settings={s}
          onSkip={() => {
            updateSettings({ intake: s.intake ?? null });
            go('home');
          }}
          onDone={(res, then) => {
            updateSettings({ ...res.patch, pathFacts: unfreezeIfEarly(res.patch.pathFacts ?? s.pathFacts) });
            const c = (res.patch.activeCourse ?? activeC) as CourseId;
            if (then === 'placement') {
              // Chosen explicitly in the full questionnaire: the course's own level test (SPEC-COURSE-START, level test).
              go('home');
              window.setTimeout(() => openLevelTest({ kind: 'course' }, c), 0);
            } else if (then === 'basics') {
              go('home');
              // A course not started yet starts with its welcome card and taste; a started one with the first lesson.
              if (stageOf(s.courseStart?.[c], setupNeeded(c, s)) !== 'done') window.setTimeout(() => go('coursestart'), 0);
              else {
                const first = personalOrder(res.intake.priorities, res.patch.track)[0];
                window.setTimeout(() => openLesson(first), 0);
              }
            } else go('home');
          }}
        />
      )}
      {/* acceptance 2026-12-08: the jump-ahead offer waits for a calm screen (Today, the path, the skill map); it popped over
          the daily workout's next block and stopped a hands-free run (no clicks between takes) */}
      {recalOffer && RECAL_CALM.has(route) && !badgeCard && !midWorkout && (
        <div className="sheet-backdrop" onClick={() => snoozeRecal()}>
          <div className="sheet recal-sheet" role="dialog" aria-modal="true" aria-labelledby="recal-title" onClick={(e) => e.stopPropagation()} data-recal={recalOffer.kind}>
            <h2 id="recal-title">{recalOffer.kind === 'promote' ? (s.uiLang === 'en' ? 'You seem above this unit' : 'נראה שאתם מעל היחידה הזאת') : s.uiLang === 'en' ? `Your answers moved a lot: ${domainTopic(recalOffer.area!, 'en')}` : `התשובות שלכם זזו הרבה: ${domainTopic(recalOffer.area!, 'he')}`}</h2>
            <p>{recalOffer.kind === 'promote' ? (s.uiLang === 'en' ? 'Your last answers are well above what this unit expects. Take the short jump-ahead test and skip what you already know?' : 'התשובות האחרונות שלכם הרבה מעל מה שהיחידה מצפה לו. לעשות את מבחן הקפיצה הקצר ולדלג על מה שאתם כבר יודעים?') : s.uiLang === 'en' ? 'A quick re-test (about 8 questions) puts your path back where you are.' : 'מבחן קצר מחדש (כ־8 שאלות) מחזיר את המסלול למקום שבו אתם נמצאים.'}</p>
            <div className="row">
              <button className="btn primary" onClick={() => { const o = recalOffer; snoozeRecal(true); if (o.kind === 'promote') { const u = pathView.units.find((x) => x.status === 'current'); if (u) openTestOut(u); } else openLevelTest(instrumentCourse ? { kind: 'course' } : earScopeOf(o.area)); }}>{recalOffer.kind === 'promote' ? (s.uiLang === 'en' ? 'Test out' : 'למבחן') : s.uiLang === 'en' ? 'Re-test' : 'למבחן קצר'}</button>
              <button className="btn ghost" onClick={() => snoozeRecal()}>{s.uiLang === 'en' ? 'Not now' : 'לא עכשיו'}</button>
            </div>
          </div>
        </div>
      )}
      {awardToast && (
        <button className="award-toast" role="status" onClick={() => (setAwardToast(null), go('skills'))}>
          {awardToast}
        </button>
      )}
      {challenge !== undefined && (
        <ChallengeSheet
          lang={s.uiLang}
          ch={challenge}
          signedIn={!!user}
          gameTitle={(() => {
            const g = typeof challenge === 'object' && challenge ? challengeGame(challenge.game) : undefined;
            return g ? (GAMES2.find((x) => x.id === g)?.[s.uiLang][0] ?? GAME_TITLES[g]?.[s.uiLang] ?? g) : undefined;
          })()}
          tierName={typeof challenge === 'object' && challenge && challenge.tier != null ? TIERS[challenge.tier] : undefined}
          onPlay={playChallenge}
          onFriends={() => (setChallenge(undefined), go('friends'))}
          onSignIn={() => void signInWithGoogle()}
          onClose={() => setChallenge(undefined)}
        />
      )}
      {route === 'workoutrun' && wrun && (
        <WorkoutRunScreen
          t={t}
          listen={listenCard(tuneSlotLevels(progress.drillItems ?? {}).concept)}
          lang={s.uiLang}
          run={wrun}
          subs={workoutSubs}
          pieceName={(id) => pieceTitle(id, s.uiLang)}
          // §6.6: the style card left the session end (it is the Practice page's Styles row now)
          end={wrun.finished ? { ...sessionEndOf(wrun), badges: s.cleanView ? null : sessionBadges, onBadgesShown: () => {
                      // §12.6: a queued moment leaves the queue once the end screen showed it
                      if (sessionBadges?.queued) setBadgeQueue(user?.id, queueWithout(badgeQueue(user?.id), [sessionBadges.badge, ...sessionBadges.also].map((x) => x.key)));
                      setSessionBadges(null);
                    } } : undefined}
          resumable={blockResumable(wrun)}
          onPlusFive={() => {
            // §4: one more block of the most needed area, 5 minutes, run at once
            const r = plusFive(wrun);
            saveRun(r);
            const tg = r.blocks[r.at]?.target;
            if (tg && (ownScreen(tg.kind) || (tg.kind === 'strengthen' && instrumentCourse))) openBlock(r);
            else runCurrent(r);
          }}
          onFinish={() => saveRun(clearBetween(wrun))}
          onNext={() => {
            // §5: Next now, or the 3-second countdown ran out — the next block starts
            const r = clearBetween(wrun);
            saveRun(r);
            if (r.finished) return;
            const tg = r.blocks[r.at]?.target;
            if (tg && (ownScreen(tg.kind) || (tg.kind === 'strengthen' && instrumentCourse))) openBlock(r);
            else runCurrent(r);
          }}
          onMore={() => {
            // §5: "+2 min" — back to the block that just ended, two more minutes in it
            const r = extendLast(wrun);
            saveRun(r);
            const tg = r.blocks[r.at]?.target;
            if (tg && (ownScreen(tg.kind) || (tg.kind === 'strengthen' && instrumentCourse))) openBlock(r);
            else runCurrent(r);
          }}
          onGo={() => openBlock(wrun)}
          onBlockDone={(ms, note) => {
            // AUDIT-5: book the time actually measured (not the planned block), and keep the player's note as a log entry.
            const r = addSession(wrun, ms, 1, 1);
            const min = Math.round(ms / 60000);
            if (min >= 1) {
              const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
              void store.recordCompletion({ ...makeLogResult('other', min, 0, new Date(), id), sessionId: `wk-${id}`, xp: 0, ...(note ? { note } : {}) }).then(setProgress);
            } else if (note) addJournalNote(note, { course: s.activeCourse }); // under a minute: the note still goes in the diary
            saveRun(r);
            if (!r.finished) runCurrent(r, { direct: true });
          }}
          onSkip={() => {
            const r = nextBlock(wrun);
            saveRun(r);
            runCurrent(r, { direct: true });
          }}
          onEnd={() => {
            // SPEC-PRACTICE-SESSION §4: "End" early goes to the end screen too, with what was done
            if (wrun.finished) return go('home');
            saveRun(clearBetween({ ...wrun, finished: true }));
          }}
          onFeedback={(f) => {
            // W11: tomorrow's total ±5 and the step window ±50 rating, for 3 days (the end screen stays open)
            const until = localDay(new Date(Date.now() + 3 * 86400000));
            const crs = courseOf(s.activeCourse).id;
            const items = progress.drillItems ?? {};
            // the units the answer is about go one step easier or harder in the next plan, until two clean takes (planStep.ts)
            const moved = f === 'hard' || f === 'easy' ? stepsOf(f, { course: crs, items, day: wrun.day, planned: wrun.blocks.flatMap(blockUnits), at: new Date().toISOString() }) : null;
            updateSettings((cur) => ({ workoutNudge: { until, ...feedbackNudge(f) }, planStep: withSteps(cur.planStep, crs, moved, wrun.day) }));
            return stepLine(crs, f, Object.keys(moved?.steps ?? {}));
          }}
        />
      )}
      {route === 'pieces' && (
        <PiecesScreen
          key={`pieces-${engineArg(location.hash) ?? ''}`}
          settings={s}
          onRates={(f) => updateSettings((cur) => ({ learnerRates: f(cur.learnerRates) }))}
          openId={engineArg(location.hash)}
          onDrill={s.activeCourse === 'keys' || s.activeCourse === 'guitar' ? openPieceDrill : undefined}
          linkReach={pieceReach}
          // SPEC-LEVELS-BY-COMBINATION §6.4: a learned piece's variant offer (instruments with `variants`: the piano) reads the
          // keys sub-area levels and the records;
          // its take's pv: record is saved like any drill item (XP, the take count, the badges)
          variantIn={pieceVariantIn}
          onVariantTake={(st, m) => void take(st, [], drillXp(m), { verdict: m.verdict, hands: st.hands, cv: [m.cvR, m.cvL].filter((x): x is number => x !== null).reduce<number | null>((a, x) => Math.max(a ?? 0, x), null), ...(m.bpm ? { bpm: m.bpm } : {}) })}
          onLibrary={s.activeCourse === 'keys' || s.activeCourse === 'guitar' ? openClassical : undefined}
          // SPEC-BADGES B7: the From-memory whole-piece run writes the `piece:` facts (R03)
          onByHeart={(id, bars, bpm) => void store.recordPieceMemory(id, bars, bpm).then(setProgress)}
          // SPEC-SESSION-SUMMARY §9.3: a day run on one piece that beat its record writes the `piecerun:` fact (P06)
          onPieceRun={(id, days, at, title) => {
            rememberPieceTitle(id, title);
            void store.recordPieceRun(id, days, at).then(setProgress);
          }}
          // Phase 3 fix: Back returns to where it was opened from (the piece page, Mine, the songbook).
          onBack={() => backToRep(() => (workoutPending.current ? go('workoutrun') : openRep({ tab: 'mine', mine: 'mysong' })))}
          onMySong={() => ((repReturn.current = location.hash), openRecording(null))}
          onMinutes={(min, cleanReps, at, sessionStart) => {
            // the day the minutes were practised (a session summed up on a later opening keeps its own day)
            const when = at ?? new Date();
            noteChannel('page-known', Math.max(1, cleanReps));
            const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
            const r = makeLogResult('piece', min, 0, when, id);
            // owner 2026-12-07: the session's own id (its activity record's): booked once, whichever device or opening
            // closes it (a stale session summed up on another device, Back and a later opening)
            const sessionId = sessionStart ? pieceSessionId(s.activeCourse, sessionStart) : `piece-${id}`;
            void store.recordCompletion({ ...r, sessionId, xp: xpOfChannel(Math.min(30, cleanReps * 2), 'page-known', cleanReps > 0) }, when).then(setProgress);
          }}
          // S-146: what the session books when it is closed (the same XP as above; the day streak with today practised)
          reward={(_min, cleanReps) => {
            const today = localDay(new Date());
            return { xp: xpOfChannel(Math.min(30, cleanReps * 2), 'page-known', cleanReps > 0), streak: streakState([...streakDays(progress), today], s.purchases ?? [], today, streakInputsOf(s)).count };
          }}
        />
      )}
      {route === 'classical' && (
        <ClassicalLibraryScreen
          tabs={repTabs('classical')}
          lang={s.uiLang}
          instrument={s.activeCourse === 'guitar' ? 'guitar' : 'piano'}
          onBack={() => {
            const h = classicalReturn.current;
            classicalReturn.current = null;
            if (h && location.hash !== h) return history.back();
            go(workoutPending.current?.live ? 'workoutrun' : 'arcade');
          }}
          onOpen={openLibraryInCoach}
          // a score or a recording of one's own (My song's one import button); Back returns here
          onAdd={() => ((repReturn.current = location.hash), openRecording(null))}
        />
      )}
      {CHALLENGES_ON() && challengeSignedIn && <TogetherChip lang={s.uiLang} />}
      {route === 'challenges' && (
        <ChallengeScreen
          lang={s.uiLang}
          settings={s}
          items={progress.drillItems ?? {}}
          signedIn={challengeSignedIn}
          onSettings={updateSettings}
          onBack={() => (history.length > 1 ? history.back() : go('friends'))}
          onSignIn={() => (cloudConfigured ? void signInWithGoogle() : go('settings'))}
        />
      )}
      {route === 'teach' && <TeachScreen lang={s.uiLang} settings={s} items={progress.drillItems ?? {}} onBack={() => (history.length > 1 ? history.back() : go('home'))} />}
      {route === 'recordings' && <RecordingsScreen lang={s.uiLang} onBack={() => go(recFrom.current === 'recordings' ? 'home' : recFrom.current)} />}
      {route === 'diary' && (
        <WithActivity progress={progress}>{(vp) => (
        <PracticeDiaryScreen
          lang={s.uiLang}
          progress={vp}
          skillNames={t.skillNames}
          label={ledgerLabel}
          course={(s.activeCourse ?? 'ear') as CourseId}
          weekSettings={s}
          weeklyTarget={s.streakWeekly ?? 0}
          onWeekly={(n) => updateSettings((cur) => setDated(cur, { streakWeekly: n || 7 }))}
          onBack={() => go('skills')}
          onPlateau={(f) => actOnPlateau(f)}
        />
        )}</WithActivity>
      )}
      {route === 'insights' && <InsightsScreen coach={<CoachTilt starts={startsNow()} settings={s} lang={s.uiLang} course={(s.activeCourse ?? 'ear') as CourseId} today={localDay(new Date())} weak={weakAreaOf(ratingsOf(progress))} onSettings={updateSettings} />} onPlateau={(f) => actOnPlateau(f)} plateauLabel={ledgerLabel} lang={s.uiLang} progress={progress} nearMastery={masteryLine(mview, mctx, unitName, (st) => nodeTitle(st, s, 'en')) || undefined} onBack={() => go('skills')} onTopic={(id, lv) => openTopic(id, lv)} onDrills={() => go('drills')} onDrillKey={(family, key) => {
            const f = familyById(family);
            const q = f ? inKeyDrills(f, progress.drillItems ?? {}, drillSettingsOf(s).keyOrder, key, startsNow()[family as FamilyId], drillSettingsOf(s).instrument ?? 'piano') : [];
            if (!q.length) return go('drills');
            beginRun({ origin: 'drills', label: 'technique', drillFrom: 'skillkey', chartQueue: q });
            go('drills');
          }} onPieces={() => go('pieces')} onGroove={() => go('groove')} course={(s.activeCourse ?? 'ear') as CourseId} />}
      {route === 'groove' && (
        <GrooveTrainerScreen
          settings={s}
          onBack={() => go(toolFrom.current)}
          tier={tierFor('groove')}
          onResult={(r) => {
            void store.recordGame2('groove', r.score, undefined, r.detail).then(setProgress);
            noteGameBest('groove', r.score, r.detail);
            noteGameStep('groove', r.score, r.detail);
          }}
        />
      )}
      {route === 'puzzle' && (
        <ProgPuzzleScreen
          settings={s}
          onChange={updateSettings}
          onBack={() => go('arcade')}
          onSolved={(pts) => {
            // TV §4.2.2: a solve is a `games` row (XP, league, streak; never level evidence)
            if (pts > 0) void store.recordPuzzleSolve(pts, s.activeCourse).then(setProgress);
          }}
        />
      )}
      {/* The Encore tile (IA 2026-12-07; owner 2026-12-19: the lick library is Drills › Improvisation › Vocabulary): My
          phrases' home here, the challenges at route 'challenges' (#/challenges), with the tile's two tabs. */}
      {route === 'encore' && (
        <EncoreScreen
          lang={s.uiLang}
          settings={s}
          items={progress.drillItems ?? {}}
          onSettings={updateSettings}
          onRun={(r) => openVocab({ run: r })}
          onBack={() => {
            const { run } = detach();
            if (run) void writeRunRow(run)?.then(setProgress);
            go(workoutPending.current ? 'workoutrun' : 'arcade');
          }}
          onDrills={() => go('drills')}
        />
      )}
      {route === 'transcribe-coach' && (
        <TranscribeCoachScreen
          key={transcribePiece.current ? `tx-piece-${transcribePiece.current.title}` : 'tx'}
          piece={transcribePiece.current}
          lang={s.uiLang}
          settings={s}
          items={progress.drillItems ?? {}}
          onSettings={updateSettings}
          onKeys={measuredStep.current?.level ? undefined : (id) => openVocab({ at: { tab: 'mine', lick: id } })}
          onPhrase={(st, evs, xp, stars) => void take(st, evs, xp, { verdict: verdictOfStars(stars), hands: 'R', cv: null })}
          pathLevel={measuredStep.current?.level}
          onPathDone={(stars) => leaveMeasured('transcribe', stars)}
          onBack={() => {
            if (!transcribePiece.current) return leaveMeasured('transcribe', null);
            const { run } = detach();
            if (run) void writeRunRow(run)?.then(setProgress);
            transcribePiece.current = null;
            backToRep(() => go('repertoire'));
          }}
        />
      )}
      {route === 'improv' && s.activeCourse === 'drums' && (
        <DrumImprovScreen
          lang={s.uiLang}
          items={progress.drillItems ?? {}}
          order={drillSettingsOf(s).keyOrder}
          onBack={() => go('arcade')}
          onLevel={(lv) => {
            beginRun({ origin: 'drills', label: 'technique', drillFrom: 'improv', chartQueue: levelDrills(lv, drillSettingsOf(s).keyOrder) });
            go('drills');
          }}
        />
      )}
      {route === 'improv' && s.activeCourse !== 'drums' && (
        <ImprovStudioScreen
          key={improvCheck.current ? `improv-check-${improvCheck.current.rid}` : (improvInit.current?.id ?? (improvLevelOpen.current ? `improv-lv-${improvLevelOpen.current.n}` : 'improv'))}
          check={improvCheck.current}
          improvLog={axisReaders(progress.axisRows).improvLog(wCourse)}
          gameTile={COURSE_GAMES[wCourse].includes('singline') ? <SingLineTile lang={s.uiLang} ladder={progress.gameTiers?.[tierKey('singline')]?.ladder} tier={tierFor('singline')} onOpen={() => go('singline')} /> : null}
          onCheckTake={async (t) => {
            // the check's takes are rated results too (XP, league, rating), then the one block writer with the round id
            bookImprovResult(t, 'improv-check', 'page-sight', wCourse);
            if (!t.block) return null;
            const r = await writeBlockTake(t.block);
            if (r) setProgress(r.progress);
            return r?.entry ?? null;
          }}
          settings={s}
          initialChart={improvInit.current}
          styleToday={improvStyleNext.current ?? undefined}
          onStyleMinutes={(st, m) => noteStyleMinutes(st, m, tasteBand.current ? 'taste' : 'improv')}
          title={<PlaceSpark place="improv" course={(s.activeCourse ?? 'ear') as CourseId} lang={s.uiLang} />}
          vocab={vocabCtx()}
          workout={improvWorkout.current}
          openLevel={improvLevelOpen.current}
          todayLevel={improvLevelToday(IMPROV_LEVELS, studioSubLevel(improvAreaOf(wCourse, progress)), wBlocks, (id) => improvOffered(id, drillSettingsOf(s).instrument ?? 'piano', progress.drillItems ?? {}))}
          tier={rbiTier(s.activeCourse === 'keys' || s.activeCourse === 'guitar' || s.activeCourse === 'bass' ? matrixTierOf(s, drillSettingsOf(s), progress.drillItems ?? {}, startsNow()) : 1, s.rotationTier)}
          dayKey={improvDayKey}
          onTier={(t) => updateSettings({ rotationTier: t })}
          onHarrisTier={(t) => updateSettings({ harrisTier: t })}
          onTake={(t, channel) => {
            noteChannel(channel ?? 'page-known');
            // Phase 5: every take of Improvise is one rated result — the rating (improv), XP, league and course share
            // through one completion; the mode × function stats the rotation picks from.
            if (t.stats) updateSettings({ rotationStats: t.stats });
            if (t.inSet !== undefined) void noteImprovTake(localDay(new Date()), t.inSet);
            // SPEC-SKILLS-FIX §3.1: a block take writes its improvLog entry (the writer decides; else XP and rating only)
            if (t.block) void writeBlockTake(t.block).then((r) => r && setProgress(r.progress));
            bookImprovResult(t, t.lessonId, channel ?? 'page-known', (s.activeCourse ?? 'keys') as CourseId);
          }}
          onLickUsed={(evs, xp) => void store.recordRatingEvents(evs.map((e) => ({ ...e, src: 'lick-use' }))).then(setProgress).then(() => void xp)}
          onBack={() => (improvCheck.current ? ((improvCheck.current = null), go('skills')) : improvWorkout.current ? ((improvWorkout.current = false), go('workoutrun')) : improvInit.current ? ((improvInit.current = null), backToRep(() => go('arcade'))) : improvLevelOpen.current?.wayIn === 'teacher' ? ((improvLevelOpen.current = null), go('friends')) : go('arcade'))}
          onOpenChart={(c) => ((chartInit.current = c), go('charts'))}
        />
      )}
      {route === 'exams' && (
        <ExamsScreen
          lang={s.uiLang}
          onBack={() => go('arcade')}
          onPractise={(topic, level) => openTopic(topic, level)}
          onMock={openMock}
        />
      )}
      {route === 'plans' && <PlansScreen lang={s.uiLang} onBack={() => go('settings')} />}
      {route === 'admin' && <AdminScreen lang={s.uiLang} onBack={() => go('settings')} />}
      {cool && <CoolDownSheet lang={s.uiLang} minutes={pricing?.free.dailyMinutes ?? 20} onPlans={() => (setCool(false), go('plans'))} onClose={() => setCool(false)} />}
      {route === 'mixer' && <MixerScreen settings={s} onChange={updateSettings} onBack={() => go(mixerFrom.current)} />}
      {route === 'slowdown' && <SlowDownScreen lang={s.uiLang} onBack={() => go(toolFrom.current)} />}
      {route === 'mysong' && (
        <MySongScreen
          key={`mysong-${engineArg(location.hash) ?? ''}`}
          lang={s.uiLang}
          settings={s}
          course={(s.activeCourse ?? 'ear') as CourseId}
          openId={engineArg(location.hash)}
          onSettings={updateSettings}
          // SPEC-MYSONG-IMPORT P2 (owner answer 4): My song is the one home of own scores too; a picked score opens the
          // import page, a listed one the piece coach (Back returns to My song)
          onScoreFile={(f) =>
            void f.arrayBuffer().then((b) => {
              setPendingScore({ name: f.name, type: f.type, bytes: new Uint8Array(b) });
              repReturn.current = location.hash;
              engineArgNext.current = 'new';
              go('pieces');
            })
          }
          onOpenScore={(id) => {
            repReturn.current = location.hash;
            engineArgNext.current = id;
            go('pieces');
          }}
          onBack={() => backToRep(() => (workoutPending.current ? go('workoutrun') : openRep({ tab: 'mine', mine: 'mysong' })))}
          onResult={(r) => {
            // One measured session: XP, streak, daily goal, league (per course) and the rated items.
            void store
              .recordCompletion({ lessonId: `my-song-${r.course}`, lessonVersion: 1, sessionId: r.sessionId, completedAt: new Date().toISOString(), firstTry: r.firstTry, total: r.total, xp: r.xp, missed: [], items: r.items, course: r.course })
              .then(setProgress);
          }}
        />
      )}
      {route === 'charts' && <ChartsScreen
          key={`charts-${engineArg(location.hash) ?? ''}`}
          initial={() => {
            const c = chartInit.current;
            chartInit.current = null;
            if (c) return c;
            // A reload on the chart player: the piece (or improvisation level) in the address.
            const arg = engineArg(location.hash);
            const lv = arg?.startsWith('lvl:') ? chartOfLevel(arg.slice(4), s.uiLang) : null;
            const ref = parsePieceKey(arg);
            return (lv ?? (ref ? chartOfPiece(ref, s.uiLang, s.myCharts) : null)) as MyChart | null;
          }}
          settings={s}
          chartLearner={() => {
            // SPEC-CHART-PLAYER §4: the Comping row of the piano course (its level and sticky passes: keys and variants)
            // (dev builds only: a stored learner for design screenshots, stripped from production)
            if (import.meta.env.DEV) {
              const dev = localStorage.getItem('tt.dev.chartLearner');
              if (dev) return JSON.parse(dev) as { level: number; passes: [] };
            }
            return compingLearner({ ...sourcesOf(progress), now: Date.now() });
          }}
          onChange={updateSettings}
          onBack={() => backToRep(() => go(toolFrom.current))}
          onMixer={openMixer}
          vocab={vocabCtx()}
          // SPEC-CHART-PLAYER Q4 (owner 2026-12-15): the chart player is Jam: the player's own tempo, no coach and NO credit.
          // Its comping-by-ear and free improvisation takes write no row, XP, rating or style time; credited chart practice
          // is the coached take, the chart drills and an improvisation level's stage (below).
          onDrill={(kind, stride) => {
            beginRun({ origin: 'drills', label: 'technique', drillFrom: 'chart', chartQueue: [generate({ family: stride ? 'accomp' : 'voicings', kind, key: 0, hands: 'L', swing: true })] });
            go('drills');
          }}
          onImprov={(score, bpm) => {
            // an "improvise under rules" assignment the stage engine does not serve: the free take is the submission (a
            // hand-in, not credit; no rule was checked, owner 2026-12-21)
            if (activeAssign.current?.a.kind === 'chart' && activeAssign.current.a.ref?.startsWith('rules:')) submitAssign(score, { bpm, rules: false });
            // SPEC-IMPROV-FOLD §4 (owner 2026-12-20): the chart player is Play-along: ungraded, no rating, XP, block take or
            // best on any chart (the ladder's charts are graded as engine takes, Drills › Improvisation)
          }}
        />}
      {route === 'tuner' && <Tuner lang={s.uiLang} settings={s} onChange={updateSettings} onBack={() => go(toolFrom.current)} />}
      {route === 'chordfinder' && <ChordFinder lang={s.uiLang} settings={s} onBack={() => go(toolFrom.current)} />}
      {route === 'chordbuilder' && (
        // Chord & cadence builder: a tool (TV §4.2.2) — tagged events for the internal Elo and the best; no row, no XP,
        // no level evidence, its time stays clock kind `tool`.
        <ChordBuilder lang={s.uiLang} settings={s} course={s.activeCourse === 'guitar' ? 'guitar' : 'keys'} onBack={() => go(toolFrom.current)} onResult={(r) => void store.recordGame2('cadence-builder', r.score, undefined, r.detail, { src: 'tool' }).then(setProgress)} />
      )}
      {route === 'metronome' && <Metronome lang={s.uiLang} settings={s} onChange={updateSettings} onBack={() => go(toolFrom.current)} />}
      {badgeCard && !coachQuiet && badgeCardShows(route, { sessionEnd: sessionEnded, lessonResult, hold: roundOn }) && <BadgeCard badge={badgeCard.badge} also={badgeCard.also} lang={s.uiLang} onDone={() => setBadgeCard(null)} />}
      {route === 'drills' && (
        <Drills
          starts={startsNow()}
          testClean={testCleanNow}
          tested={!!progress.testsDone?.[courseOfInstrument(drillSettingsOf(s).instrument)]}
          key={`${drillsKey === null ? (drillsFamily ? `drills-fam-${drillsFamily.id}` : 'drills') : `drills-key-${drillsKey}-${drillsGroup ?? ''}-${drillsLevel?.id ?? ''}`}-${drillsNonce}`}
          startCoach={drillFrom.current === 'workout' ? coachInit.current : drillFrom.current === 'assign' ? assignCoach.current : null}
          onPractiseThis={wCourse === 'keys' || wCourse === 'guitar' || wCourse === 'bass' || wCourse === 'drums' ? practiseThis : undefined}
          practiseMin={baseMinutes}
          openKey={drillsKey}
          openGroup={drillsKey === null ? null : drillsGroup}
          openVocab={vocabOpen.current}
          onVocabBack={(stars) => leaveMeasured('licks', stars)}
          onVocabMode={onVocabMode}
          onLickUsed={(evs, xp) => {
            const run = runRef.current;
            if (run) runRef.current = { ...run, tally: { ...run.tally, xp: run.tally.xp + xp } };
            // TV §4.2.1: the device XP and openTakeXp rise with the tally, so the session row's subtraction matches
            void store.recordTakeXp(xp).then(() => store.recordRatingEvents(evs.map((e) => ({ ...e, src: 'lick-use' })))).then(setProgress);
          }}
          vocabCtx={vocabCtx}
          onVocabImprovise={(c) => {
            // "use it in improvisation" (SPEC-LICKS-IN-IMPROV §5): the chart player with today's lick; Back returns to Drills
            chartInit.current = c;
            toolFrom.current = 'drills';
            go('charts');
          }}
          lickWhereOf={(level) => (['jazz', 'keys', 'guitar', 'bass', 'voice'] as const).map((c) => whereOfStep(`licks:${c}:${level}`)).find(Boolean) ?? null}
          onEncore={() => go('encore')}
          onPhrase={(id) => (location.hash = `/encore/phrase/${encodeURIComponent(id)}`)}
          onImproviseLick={(l, key) => {
            // SPEC-LICKS-IN-IMPROV §5.4: the lick's progression in the key, today's lick = this lick
            const c = lickImprovChart(l, key);
            chartInit.current = { id: `lick-${l.id}-${Date.now()}`, title: `${l.name[s.uiLang]} · ${keyNameOf(key, !!isMinorLick(l))}${isMinorLick(l) ? 'm' : ''}`, text: c.text, style: c.style, bpm: c.bpm, lick: l.id };
            toolFrom.current = 'drills';
            go('charts');
          }}
          openFamily={drillsFamily}
          openLevel={drillsLevel?.id ?? null}
          pieceLevels={pieceLevels}
          wayIn={drillsLevel?.wayIn}
          whereOf={(id) => whereOfStep(`tech:${id}`)}
          onWhere={() => (setDrillsKey(null), setDrillsLevel(null), go('path'))}
          onFullPractice={drillFrom.current === 'path' && pathTech.current ? (() => {
            // §3.1: leave the step's run for the key page with the rung lit — the step's row (crediting no step), then a
            // fresh default run there
            const x = pathTech.current?.x;
            const f = x ? stepHome(x) : null;
            if (!f) return;
            const { run } = detach();
            if (run) void writeRunRow(run)?.then(setProgress);
            f();
          }) : undefined}
          channel={drillFrom.current === 'path' ? pathTech.current?.channel : undefined}
          lang={s.uiLang}
          settings={s}
          onSettings={updateSettings}
          items={progress.drillItems ?? {}}
          today={drillsToday}
          onTodayScreen={() => go('home')}
          startToday={drillFrom.current === 'workout' && drillToday.current}
          onItem={(st) => void (drillWrites.current = drillWrites.current.then(() => store.setDrillItem(st)).then(setProgress).catch(() => {}))}
          onDiag={diagOp}
          onTake={(st, evs, xp, m) => {
            // A-PM-3 step 3: a level-test take credits no block, assignment, checkpoint or taste
            if (m?.test) return take(st, evs, xp, m, true);
            creditTodayTake(st, progress.drillItems?.[st.itemId]?.activeMs ?? 0);
            // §5.2: an assignment's required channel — a take in another channel doesn't count toward it
            const asg = activeAssign.current;
            if (drillFrom.current === 'assign' && asg) asg.tally = tallyTake(asg.tally ?? emptyTally(), asg.opts?.channel, takeChannel(progress.drillItems?.[st.itemId], st), m?.verdict === 'clean');
            const ct = checkTech.current;
            if (drillFrom.current === 'check' && ct && m?.verdict === 'clean') {
              // The checkpoint's technique part: a clean take at the level's target tempo during the part.
              const d = ct.drills.find((x) => x.itemId === st.itemId);
              const atT = (x: { at: string; bpm: number }) => x.at >= ct.t0 && !!d && x.bpm >= 0.95 * itemTargetBpm(d) - 1e-9;
              if ((st.passLog ?? []).some(atT) || (st.history ?? []).some(atT)) ct.clean.add(st.itemId);
            }
            if (drillFrom.current === 'taste') {
              // The taste's measured win: best note accuracy and the bars played with the band.
              const d = chartQueue.current?.find((x) => x.itemId === st.itemId) ?? chartQueue.current?.[0];
              // (only a take played to the band's click counts its bars: the free-time and quarter-note takes had no band, courseStart bandBars)
              tasteTake.current = { acc: Math.max(tasteTake.current.acc, st.ewma.acc), bars: tasteTake.current.bars + (d ? bandBars(Math.round(d.beats / (d.meter || 4)), m?.stage) : 0) };
            }
            return take(st, evs, xp, m, true);
          }}
          onBack={() => {
            // §4.2.1: an own exit — detach once; a queued run goes through its queue's end, a free run writes its row
            const { run, step } = detach();
            if (run?.drillFrom) return drillQueueDone(run, step, 0, 0);
            if (run) void writeRunRow(run)?.then(setProgress);
            if (drillsKey !== null) {
              setDrillsKey(null);
              const lv = drillsLevel;
              setDrillsLevel(null);
              if (lv?.wayIn === 'path') return go('path');
              if (lv?.wayIn === 'teacher') return go('friends');
              return backToRep(() => go('arcade'));
            }
            if (drillsFamily) {
              setDrillsFamily(null);
              return go('path');
            }
            go('arcade');
          }}
          onVoice={optedOut(s, activeC, 'sing') ? undefined : () => (setVocalWarmup(false), go('vocal'))}
          roundGate={(m, start, o) => roundFirst(m, start, o)}
          queue={drillQueue}
          openStep={runRef.current?.step ?? null}
          ownEnd={endsOnItsOwn(drillFrom.current)}
          planCounts={planCounts(drillFrom.current)}
          queueKey={drillFrom.current === 'workout' ? blockQueueKey.current : null}
          onQueueDone={(takes, clean) => {
            const { run, step } = detach();
            drillQueueDone(run, step, takes, clean);
          }}
          atTarget={drillFrom.current === 'check'}
          startTest={drillFrom.current === 'test'}
          testScope={drillFrom.current === 'test' ? levelTestScope.current : undefined}
          onTestDone={() => {
            // TV §4.2 step 5: the test's row is written by onTestEnd (its unmount); practice takes after it (none here:
            // the test opened the screen) would be the run's
            const { run } = detach();
            if (run) void writeRunRow(run)?.then(setProgress);
            go('path');
          }}
          onCustomRun={(on) => {
            // TV §4.2.2: a free run's custom drill takes are their own `technique-custom` session (effort only)
            const cur = runRef.current;
            if (cur?.drillFrom) return;
            if (on && cur?.label !== 'technique-custom') beginRun({ origin: 'drills', label: 'technique-custom' });
            else if (!on && cur?.label === 'technique-custom') beginRun({ origin: 'drills', label: 'technique' });
          }}
          onTestActive={setTestScreen}
          onProgress={setProgress}
          onTestEnd={(complete, c, course) => {
            const row = testResult(course, c.takes, c.clean, complete, new Date(), { xp: testXp.current, counted: true });
            testXp.current = 0;
            if (row) void store.recordCompletion(row).then(setProgress);
          }}
        />
      )}
      {route === 'repertoire' && repClassicalOnly && <ReplaceHash to="#/classical" />}
      {route === 'repertoire' && !repClassicalOnly && (
        <RepertoireScreen
          tabs={repTabs('jazz')}
          soleTrack={courseCtx.tracks?.length === 1}
          lang={s.uiLang}
          course={(s.activeCourse ?? 'ear') as CourseId}
          jazz={jazzFocusOn(s, (s.activeCourse ?? 'ear') as CourseId) ? 'focus' : jazzOpenIn(s, (s.activeCourse ?? 'ear') as CourseId) ? 'on' : 'off'}
          styles={recordStyles(s, (s.activeCourse ?? 'ear') as CourseId)}
          lessons={progress.lessons}
          history={progress.history}
          myCharts={s.myCharts}
          pathView={pathView}
          whyToday={(key) => pieceWhyToday(key, pathView.current?.step.id, wBlocks)}
          tempoItemOf={(e) => {
            // the piece page's tempo chart: its own drills' most played item (its ways as drills in the piece's course)
            const items = progress.drillItems ?? {};
            const ids = new Set(
              (e.item?.ways ?? []).filter(isDrillWay).flatMap((w) => {
                try {
                  return repDrills(w, pieceDrillCourse(e.ref.course, s.activeCourse), items, drillSettingsOf(s).keyOrder).map((d) => d.itemId);
                } catch {
                  return [];
                }
              }),
            );
            return Object.values(items).filter((x) => !!x && ids.has(x.itemId) && x.takes > 0).sort((a, b) => (b.history?.length ?? 0) - (a.history?.length ?? 0))[0] ?? null;
          }}
          onBack={() => (workoutPending.current?.live ? go('workoutrun') : go('arcade'))}
          onLeavePiece={(from) => go(workoutPending.current?.live ? 'workoutrun' : from === 'path' ? 'path' : from === 'teacher' ? 'friends' : 'home')}
          onAction={repAction}
          tuneCtx={tuneCtxOf()}
          onTuneRole={openTuneRole}
          licksFit={(text) => {
            const v = vocabCtx();
            return licksThatFit(v.pool, text, { today: v.today?.id }).map((f) => ({ id: f.lick.id, name: f.lick.name, bars: f.bars, key: keyNameOf(f.key, !!isMinorLick(f.lick)) + (isMinorLick(f.lick) ? 'm' : '') }));
          }}
          strong={strongOf(profileOf(progress.drillItems ?? {}, s.channelSelf?.[courseOfInstrument(drillSettingsOf(s).instrument)], courseFamilies(courseOfInstrument(drillSettingsOf(s).instrument))))}
          onPathNode={() => go('path')}
          onAdd={(src) => {
            repReturn.current = location.hash;
            // SPEC-MYSONG-IMPORT P2 (owner answer 4): a score or a recording, one import button: My song's
            if (src === 'device') return openRecording(null);
            chartInit.current = { id: newChartId(), title: s.uiLang === 'he' ? 'המהלך שלי' : 'My chart', text: '', style: 'swing', bpm: 110 };
            go('charts');
          }}
          onSheets={addLeadSheets}
          onTemplate={(id) => {
            const c = chartOfPiece({ kind: 'tpl', id }, s.uiLang, s.myCharts);
            if (!c) return;
            chartInit.current = { ...c, id: newChartId() } as MyChart;
            repReturn.current = location.hash;
            engineArgNext.current = `tpl:${id}`;
            go('charts');
          }}
          onSongbook={['keys', 'guitar', 'bass'].includes(s.activeCourse ?? 'ear') ? () => ((repReturn.current = location.hash), go('songs')) : undefined}
          onClassical={s.activeCourse === 'keys' || s.activeCourse === 'guitar' ? openClassical : undefined}
          onShelfPiece={openLibraryInCoach}
        />
      )}
      {route === 'songs' && (
        <Drills
          starts={startsNow()}
          testClean={testCleanNow}
          tested={!!progress.testsDone?.[courseOfInstrument(drillSettingsOf(s).instrument)]}
          key="songs"
          lang={s.uiLang}
          settings={s}
          onSettings={updateSettings}
          items={progress.drillItems ?? {}}
          onTake={(st, evs, xp, m) => take(st, evs, xp, m)}
          onDiag={diagOp}
          onBack={() => {
            const { run } = detach();
            if (run) void writeRunRow(run)?.then(setProgress);
            backToRep(() => openRep({ tab: 1 }));
          }}
          songs
          // SPEC-MYSONG-IMPORT P2: the learner's own scores live in My song (one import button)
          onPieces={() => ((repReturn.current = location.hash), openRecording(null))}
          onSing={
            optedOut(s, activeC, 'sing')
              ? undefined
              : () => {
                  const r = ratingsOf(progress).singing;
                  const lv = Math.max(1, Math.min(TOPIC_GEN['song-sing']?.levels.length ?? 1, r?.n ? 1 + Math.floor((r.r - 800) / 150) : 1));
                  openTopic('song-sing', lv);
                }
          }
        />
      )}
      {(['chord', 'note', 'fretboard', 'interval', 'keysig', 'progression', 'voicing', 'scale', 'standard'] as const).map((mode) => {
        const g = `rush-${mode}` as Route;
        if (route !== g) return null;
        const key = `game:${g}`;
        return (
          <Rush
            key={g}
            lang={s.uiLang}
            settings={s}
            mode={mode}
            saved={loadSlot<unknown>(key)?.data ?? null}
            onSave={(st: unknown | null) => (st ? saveSlot(key, { title: GAMES2.find((x) => x.id === g)?.[s.uiLang][0] ?? g, route: g, done: 0, total: 0, data: st }) : clearSlot(key))}
            onExit={() => go('arcade')}
            onResult={(r: { game: string; score: number; detail?: unknown }) => {
              void store.recordGame2(g, r.score, undefined, (r.detail ?? {}) as Record<string, unknown>).then(setProgress);
            noteGameBest(g, r.score, r.detail);
              noteGameStep(g, r.score, r.detail);
            }}
            best={progress.bests?.[g]}
            tier={tierFor(g)}
          />
        );
      })}
      {(['flight', 'nametune', 'tuneup', 'highway', 'melodypuzzle', 'pitchmemory', 'peakhunter', 'reharm', 'transcribe', 'bhtime', 'riffecho', 'polylock'] as const).map((g) => {
        if (route !== g) return null;
        const key = `game:${g === 'melodypuzzle' ? 'melody-puzzle' : g}`;
        const title = GAMES2.find((x) => x.id === g)![s.uiLang][0];
        const props = {
          lang: s.uiLang,
          settings: s,
          saved: loadSlot<unknown>(key)?.data ?? null,
          onSave: (st: unknown | null) => (st ? saveSlot(key, { title, route: g, done: 0, total: 0, data: st }) : clearSlot(key)),
          // Pitch Memory is a Today card (AUDIT-GAMES §9): back goes home.
          onExit: () => go(g === 'pitchmemory' ? 'home' : 'arcade'),
          onResult: (r: { score: number; detail?: unknown }) => {
            void store.recordGame2(g, r.score, undefined, (r.detail ?? {}) as Record<string, unknown>).then(setProgress);
            noteGameBest(g, r.score, r.detail);
            noteGameStep(g, r.score, r.detail);
          },
          best: progress.bests?.[g],
          tier: tierFor(g),
        };
        if (g === 'flight') return <Flight key={g} {...props} />;
        if (g === 'nametune') return <NameTune key={g} {...props} />;
        if (g === 'tuneup') return <TuneUp key={g} {...props} />;
        if (g === 'highway') return <Highway key={g} {...props} onKitSounds={(on) => s.drumKit && updateSettings({ drumKit: { ...s.drumKit, sounds: on } })} />;
        if (g === 'melodypuzzle') return <MelodyPuzzle key={g} {...props} />;
        if (g === 'peakhunter') return <PeakHunter key={g} {...props} />;
        if (g === 'reharm') return <ReharmSpot key={g} {...props} />;
        if (g === 'transcribe') return <TranscribeRace key={g} {...props} />;
        if (g === 'bhtime') return <BhInTime key={g} {...props} />;
        if (g === 'riffecho') return <RiffEcho key={g} {...props} />;
        if (g === 'polylock') return <PolyLock key={g} {...props} />;
        return <PitchMemory key={g} {...props} log={progress.pitchMemory ?? []} onLog={(e) => void store.recordGame2('pitchmemory', Math.max(0, 100 - Math.abs(e.cents)), e).then(setProgress)} />;
      })}
      {(['playback', 'voicingsprint', 'changerace', 'walkchanges', 'rootsear', 'harmonyhold', 'singinterval', 'kitread', 'namegroove'] as const).map((g) => {
        // 0.76 (GAMES_TIERS_PLAN §3): instrument, voice and drum games — tiers, XP, ratings, board like every game.
        if (route !== g) return null;
        const key = `game:${g}`;
        const title = GAMES2.find((x) => x.id === g)![s.uiLang][0];
        const props = {
          lang: s.uiLang,
          settings: s,
          saved: loadSlot<unknown>(key)?.data ?? null,
          onSave: (st: unknown | null) => (st ? saveSlot(key, { title, route: g, done: 0, total: 0, data: st }) : clearSlot(key)),
          onExit: () => go('arcade'),
          onResult: (r: { score: number; detail?: unknown }) => {
            void store.recordGame2(g, r.score, undefined, (r.detail ?? {}) as Record<string, unknown>).then(setProgress);
            noteGameBest(g, r.score, r.detail);
            noteGameStep(g, r.score, r.detail);
          },
          best: progress.bests?.[g],
          tier: tierFor(g),
        };
        if (g === 'playback') return <PlayItBack key={g} {...props} />;
        if (g === 'rootsear') return <RootsByEar key={g} {...props} />;
        if (g === 'voicingsprint') return <VoicingSprint key={g} {...props} />;
        if (g === 'changerace') return <ChordChangeRace key={g} {...props} />;
        if (g === 'walkchanges') return <WalkTheChanges key={g} {...props} />;
        if (g === 'harmonyhold') return <HarmonyHold key={g} {...props} />;
        if (g === 'singinterval') return <SingInterval key={g} {...props} />;
        if (g === 'kitread') return <KitRead key={g} {...props} />;
        return <NameGroove key={g} {...props} />;
      })}
      {(['bordercontrol', 'whichbrother', 'runcatcher', 'compcaller', 'elevator', 'guidetone', 'call5432', 'enclosure', 'crossword', 'holdnote', 'thirdjump', 'darkside', 'whichpair', 'mirror', 'tonnetz'] as const).map((g) => {
        // AUDIT-GAMES §4.2 new games: tiers, XP, ratings, boards, key mastery, path and workout steps.
        if (route !== g) return null;
        const key = `game:${g}`;
        const title = GAMES2.find((x) => x.id === g)![s.uiLang][0];
        const props = {
          lang: s.uiLang,
          settings: s,
          saved: loadSlot<unknown>(key)?.data ?? null,
          onSave: (st: unknown | null) => (st ? saveSlot(key, { title, route: g, done: 0, total: 0, data: st }) : clearSlot(key)),
          onExit: () => go('arcade'),
          onResult: (r: { score: number; detail?: unknown }) => {
            void store.recordGame2(g, r.score, undefined, (r.detail ?? {}) as Record<string, unknown>).then(setProgress);
            noteGameBest(g, r.score, r.detail);
            noteGameStep(g, r.score, r.detail);
          },
          best: progress.bests?.[g],
          tier: tierFor(g),
        };
        if (g === 'bordercontrol') return <BorderControl key={g} {...props} />;
        if (g === 'whichbrother') return <WhichBrother key={g} {...props} />;
        if (g === 'runcatcher') return <RunCatcher key={g} {...props} />;
        if (g === 'compcaller') return <CompCaller key={g} {...props} />;
        if (g === 'elevator') return <Elevator key={g} {...props} />;
        if (g === 'guidetone') return <GuideToneRunner key={g} {...props} />;
        if (g === 'call5432') return <Call5432 key={g} {...props} />;
        if (g === 'enclosure') return <EnclosureTarget key={g} {...props} />;
        if (g === 'crossword') return <ChangesCrossword key={g} {...props} />;
        if (g === 'thirdjump') return <ThirdJump key={g} {...props} />;
        if (g === 'darkside') return <DarkSide key={g} {...props} />;
        if (g === 'whichpair') return <WhichPair key={g} {...props} />;
        if (g === 'mirror') return <MirrorGame key={g} {...props} />;
        if (g === 'tonnetz') return <Tonnetz key={g} {...props} />;
        return <HoldTheNote key={g} {...props} />;
      })}
      {route === 'euclid' &&
        (() => {
          // Owner 2026-11-19: Euclid — tiers, XP, ratings, boards, badges, path, bonus and workout steps.
          const g = 'euclid';
          const key = `game:${g}`;
          const title = GAMES2.find((x) => x.id === g)![s.uiLang][0];
          return (
            <EuclidGame
              lang={s.uiLang}
              settings={s}
              saved={loadSlot<unknown>(key)?.data ?? null}
              onSave={(st: unknown | null) => (st ? saveSlot(key, { title, route: g, done: 0, total: 0, data: st }) : clearSlot(key))}
              onExit={() => go('arcade')}
              onResult={(r: { score: number; detail?: unknown }) => {
                void store.recordGame2(g, r.score, undefined, (r.detail ?? {}) as Record<string, unknown>).then(setProgress);
                noteGameBest(g, r.score, r.detail);
                noteGameStep(g, r.score, r.detail);
              }}
              best={progress.bests?.[g]}
              tier={tierFor(g)}
            />
          );
        })()}
      {(['staffrunner', 'rootcatch', 'strumchange', 'rebound', 'singback'] as const).map((g) => {
        // AUDIT-7 hole #14: the beginner game per instrument (tiers, XP, ratings, boards, key mastery, path, workout).
        if (route !== g) return null;
        const key = `game:${g}`;
        const title = GAMES2.find((x) => x.id === g)![s.uiLang][0];
        const props = {
          lang: s.uiLang,
          settings: s,
          saved: loadSlot<unknown>(key)?.data ?? null,
          onSave: (st: unknown | null) => (st ? saveSlot(key, { title, route: g, done: 0, total: 0, data: st }) : clearSlot(key)),
          onExit: () => go('arcade'),
          onResult: (r: { score: number; detail?: unknown }) => {
            void store.recordGame2(g, r.score, undefined, (r.detail ?? {}) as Record<string, unknown>).then(setProgress);
            noteGameBest(g, r.score, r.detail);
            noteGameStep(g, r.score, r.detail);
          },
          best: progress.bests?.[g],
          tier: tierFor(g),
        };
        if (g === 'staffrunner') return <StaffRunner key={g} {...props} />;
        if (g === 'rootcatch') return <RootCatcher key={g} {...props} />;
        if (g === 'strumchange') return <StrumChanges key={g} {...props} />;
        if (g === 'rebound') return <ReboundBall key={g} {...props} />;
        return <SingBack key={g} {...props} />;
      })}
      {route === 'singline' &&
        (() => {
          // SPEC-SING-YOUR-LINE: one route (the Improvise tile and the games card open it). XP, the game board, badges and
          // its own ladder (gameTiers) follow the run; it never moves the Path, a level or a rating (no noteGameStep).
          const g = 'singline';
          const key = `game:${g}`;
          const title = GAMES2.find((x) => x.id === g)![s.uiLang][0];
          return (
            <SingLine
              lang={s.uiLang}
              settings={s}
              saved={loadSlot<unknown>(key)?.data ?? null}
              onSave={(st: unknown | null) => (st ? saveSlot(key, { title, route: g, done: 0, total: 0, data: st }) : clearSlot(key))}
              onExit={() => go('arcade')}
              onResult={(r: { score: number; detail?: unknown }) => {
                void store.recordGame2(g, r.score, undefined, (r.detail ?? {}) as Record<string, unknown>).then(setProgress);
                noteGameBest(g, r.score, r.detail);
              }}
              best={progress.bests?.[g]}
              tier={tierFor(g)}
              ladder={progress.gameTiers?.[tierKey(g)]?.ladder}
            />
          );
        })()}
      {route === 'gameboard' && (
        <GameBoard
          lang={s.uiLang}
          progress={progress}
          games={courseGames((s.activeCourse ?? 'ear') as CourseId, true, courseCtx.tracks)}
          titleOf={(g) => GAMES2.find((x) => x.id === g)?.[s.uiLang][0] ?? GAME_TITLES[g]?.[s.uiLang] ?? g}
          tierFor={tierFor}
          signedIn={!!user}
          canShare={!!user && effectivePrivacy(s.privacy, s.birthYear).canShareOutside}
          onBack={() => go('arcade')}
        />
      )}
      {(route === 'groove-echo' || route === 'odd-echo') && (
        // AUDIT-GAMES §10: Odd-meter Echo is Groove Echo's second mode; each mode records under its own id.
        <GrooveEchoModes
          key={route}
          initialOdd={route === 'odd-echo'}
          lang={s.uiLang}
          settings={s}
          onExit={() => go('arcade')}
          onResult={(g, r) => {
            void store.recordGame2(g, r.score, undefined, (r.detail ?? {}) as Record<string, unknown>).then(setProgress);
            noteGameBest(g, r.score, r.detail);
            noteGameStep(g, r.score, r.detail);
          }}
          bestOf={(g) => progress.bests?.[g]}
          tierOf={(g) => tierFor(g)}
          onKit={(drumKit) => updateSettings({ drumKit })}
        />
      )}
      {(['land', 'time-lock', 'ghost-control', 'rudiment-rush'] as const).map((g) => {
        // Drum games P1 (DRUMS_NICHE_PLAN §3): measured takes on the kit, tiers / XP / path like every game.
        if (route !== g) return null;
        return (
          <DrumGame
            key={g}
            game={g}
            lang={s.uiLang}
            settings={s}
            onExit={() => go('arcade')}
            onResult={(r: { score: number; detail?: unknown }) => {
              void store.recordGame2(g, r.score, undefined, (r.detail ?? {}) as Record<string, unknown>).then(setProgress);
              noteGameBest(g, r.score, r.detail);
              noteGameStep(g, r.score, r.detail);
            }}
            best={progress.bests?.[g]}
            tier={tierFor(g)}
            onKit={(drumKit) => updateSettings({ drumKit })}
            bestBpm={g === 'rudiment-rush' ? progress.counts?.rushBpm : undefined}
          />
        );
      })}
      {route === 'groove-off' && (
        // Groove-off (DRUMS_NICHE_PLAN §3): the drum duel; its tier is the drum level from the ladder.
        <GrooveOff
          lang={s.uiLang}
          settings={s}
          items={progress.drillItems ?? {}}
          signedIn={!!user}
          onExit={() => go('arcade')}
          onResult={(r) => {
            void store.recordGame2('groove-off', r.score, undefined, r.detail).then(setProgress);
            noteGameBest('groove-off', r.score, r.detail);
          }}
        />
      )}
      {route === 'ghost' && <GhostScreen t={t} settings={s} progress={progress} onBack={() => go('arcade')} onProgress={setProgress} />}
      {route === 'classes' && <AgeGate active={!!user} lang={s.uiLang} birthYear={s.birthYear} onSet={(birthYear) => updateSettings({ birthYear })} onBack={() => go('home')}><ClassesScreen t={t} settings={s} onSettings={updateSettings} user={user} onBack={() => go('home')} onOpenLesson={(id) => openAssignment(id)} onOpenItem={openAssignItem} /></AgeGate>}
      {stylesOpen && (
        <KitSheet lang={s.uiLang} title={s.uiLang === 'he' ? 'סגנונות' : 'Styles'} onClose={() => setStylesOpen(false)} data-styles-sheet="1">
          {/* each taster part closes the sheet in its own handler (styleCardEl): a capture-phase close unmounted the
              button before its click ran, so the part was never stored */}
          {styleCardEl()}
        </KitSheet>
      )}
      {logOpen && <PracticeLogSheet lang={s.uiLang} progress={progress} onSave={(k, m, x, note, y) => void saveLog(k, m, x, note, y)} onClose={() => setLogOpen(false)} />}
      {bellOpen && <BellSheet inbox={inbox} lang={s.uiLang} onClose={() => setBellOpen(false)} onOpenAssignment={openAssignItem} onOpenClasses={() => go('classes')} />}
      {streakOpen && (
        <StreakSheet t={t} st={gems.streak} gems={gems.balance} today={localDay(new Date())} lang={s.uiLang} onBuy={buy} purchases={s.purchases ?? []} frame={s.avatarFrame} onBuyCosmetic={buyCosmetic} onFrame={(avatarFrame) => updateSettings({ avatarFrame })} onClose={() => setStreakOpen(false)} />
      )}
      {route === 'drone' && <DroneScreen t={t} settings={s} onBack={() => go(toolFrom.current)} />}
      {route === 'perform' && <PerformScreen t={t} settings={s} onBack={() => go('home')} onProgress={setProgress} vocab={vocabCtx()} />}
      {route === 'singalong' && <SingAlongScreen t={t} settings={s} onBack={() => go('vocal')} />}
      {route === 'vocal' && (
        <VocalScreen
          key={vocalTest ? 'test' : vocalWarmup ? 'warmup' : `home-${vocalLevel ?? ''}`}
          startLevel={vocalLevel}
          startTest={vocalTest}
          testScope={vocalTest ? levelTestScope.current : undefined}
          onTestActive={setTestScreen}
          t={t}
          settings={s}
          progress={progress}
          onSettings={updateSettings}
          onProgress={(p) => {
            setProgress(p);
            notePathResult(p);
            // A sung taste: its first measured result is the course's first win.
            const tv = tasteVocal.current;
            if (tv) {
              const r = [...p.history].reverse().find((x) => x.completedAt >= tv.since && x.lessonId.startsWith('vocal') && x.lessonId.endsWith(String(tv.level)));
              if (r) {
                tasteVocal.current = null;
                updateCourseStart((m) => markTasteDone(m, tv.course, { kind: 'lesson', right: r.firstTry, total: r.total, xp: r.xp }, r.completedAt));
                toolFrom.current = 'coursestart';
              }
            }
            // Day 3 sung: the whole song's first measured result is the moment's result.
            const rv = realVocal.current;
            if (rv) {
              const r = [...p.history].reverse().find((x) => x.completedAt >= rv.since && x.lessonId.startsWith('vocal') && x.lessonId.endsWith(String(rv.level)));
              if (r) {
                realVocal.current = null;
                updateCourseStart((m) => markRealDone(m, rv.course, { kind: 'lesson', right: r.firstTry, total: r.total, xp: r.xp }, r.completedAt));
              }
            }
          }}
          onBack={() => {
            realVocal.current = null;
            tasteVocal.current = null;
            go(toolFrom.current);
          }}
          onRuns={openRuns}
          onSingAlong={() => gate('vocal:singalong', () => go('singalong'))}
          startWarmup={vocalWarmup}
        />
      )}
      {route === 'online' && (
        <AgeGate active={!!user} lang={s.uiLang} birthYear={s.birthYear} onSet={(birthYear) => updateSettings({ birthYear })} onBack={() => go('arcade')}>
          <OnlineScreen key={`${onlineKey}-${user?.id ?? ''}`} t={t} settings={s} user={user} initialCode={onlineCode} facts={onlineFacts} onBack={() => go('arcade')} onResult={(r) => void store.recordCompletion(r).then(setProgress)} tier={socialInfo(ratingsOf(progress), s.activeCourse ?? 'ear', progress.gameTiers?.online, s.courses)} />
        </AgeGate>
      )}
      {route === 'daily' && <DailyScreen t={t} settings={s} progress={progress} user={user} onBack={() => go('home')} onProgress={setProgress} />}
      {route === 'duel' && (
        <DuelSetup
          t={t}
          course={s.activeCourse}
          lang={s.uiLang}
          tier={socialInfo(ratingsOf(progress), s.activeCourse ?? 'ear', progress.gameTiers?.duel, s.courses)}
          onBack={() => go('arcade')}
          onStart={(names, kind, rounds, tier) => {
            setDuel({ names, kind, rounds, ...(tier ? { tier } : {}) });
            setGameKey((k) => k + 1);
            enterPlay();
            onRouteApp('duelplay');
            setRoute('duelplay');
          }}
        />
      )}
      {route === 'duelplay' && duel && (
        <DuelScreen key={gameKey} t={t} settings={s} {...duel} onExit={() => go('home')} onRematch={() => {
          setGameKey((k) => k + 1);
        }} onResult={(r) => {
          // AUDIT-GAMES §9: the duel records like every game (the device owner's side): XP, rating, tier, board.
          void store.recordGame2('duel', r.score, undefined, r.detail).then(setProgress);
          noteGameBest('duel', r.score, r.detail);
        }} />
      )}
      {route === 'game' && gameSetup && (
        <GameScreen
          key={gameKey}
          t={t}
          settings={s}
          setup={gameSetup}
          onExit={() => go('home')}
          onChangePlayers={() => go('games')}
          onProgress={(p) => {
            setProgress(p);
            if (user && p.games) {
              void reportGameBest('melody', p.games.melody).catch(() => {});
              void reportGameBest('rhythm', p.games.rhythm).catch(() => {});
            }
          }}
        />
      )}
      </ScreenBoundary>
      {isTab && !mini && <TabBar t={t} route={route as TabId} onGo={(r) => go(r)} />}
      {reportTab && <ReportTab lang={s.uiLang} />}
      <ReportHost lang={s.uiLang} />
    </div>
    {lessonGate && <LessonGate lang={s.uiLang} spec={lessonGate} onClose={lessonGate.close ?? closeLessonGate} />}
    {runNote && (
      <p className="tier-toast" role="status" data-run-note="1" dir="auto">
        {runNote}
      </p>
    )}
    {tierToast && (
      <p className="tier-toast" role="status" data-tier-toast={tierToast.tier}>
        {s.uiLang === 'he' ? (
          <>
            עברתם את <TierStage tier={tierToast.tier} lang="he" word />
            {tierToast.next ? <> — נפתח <TierStage tier={tierToast.next} lang="he" word /></> : null}
          </>
        ) : (
          <>
            <TierStage tier={tierToast.tier} lang="en" word /> cleared{tierToast.next ? <> — <TierStage tier={tierToast.next} lang="en" word /> opens</> : null}
          </>
        )}
      </p>
    )}
    {courseSheet && <CourseSheet mine={courseCtx.mine} active={courseCtx.active} lang={s.uiLang} onPick={pickCourse} onAdd={addCourse} onSettings={openCourseSettings} openAdding={courseSheet === 'add'} onClose={() => setCourseSheet(false)} />}
    {courseSettingsFor && (s.courses ?? [activeC]).includes(courseSettingsFor) && (
      <CourseSettingsSheet
        course={courseSettingsFor}
        lang={s.uiLang}
        v={courseSettingsValues(courseSettingsFor)}
        onTracks={(r) => updateSettings((cur) => ({ courseTracks: { ...(cur.courseTracks ?? {}), [courseSettingsFor]: r } }))}
        onSet={(p) => updateSettings((cur) => ({ courseSet: withCourseSet(cur, courseSettingsFor, p) }))}
        onExamPrep={(on) => updateSettings({ examPrep: on })}
        onSelf={(v) => updateSettings((cur) => ({ channelSelf: { ...(cur.channelSelf ?? {}), [courseSettingsFor]: v } }))}
        onFindLevel={() => {
          const c = courseSettingsFor;
          closeCourseSettings();
          if (c === activeC) findLevel();
          else {
            pickCourse(c);
            window.setTimeout(() => openLevelTest({ kind: 'course' }, c), 0);
          }
        }}
        onRebuild={() => updateSettings((cur) => rebuildNextUnit(cur, courseSettingsFor))}
        onClose={closeCourseSettings}
        fingerCoach={<FingerCoachCard lang={s.uiLang} s={s} onChange={updateSettings} />}
      />
    )}
    </RoundEndRowContext.Provider>
    </TheoryHelpContext.Provider>
    </MiniGateContext.Provider>
    </FreshWorkoutContext.Provider>
    </CourseContext.Provider>
  );
}

/** The month's area challenge only in a course that has that area (owner 2026-11-21: "Voice" in Piano). */
function challengeInCourse(course: CourseId): boolean {
  return COURSE_AREAS[course].includes(challengeFor(new Date().toISOString().slice(0, 7)).area as DomainId);
}

/** A reload on a screen that needs state it no longer has (the Ear round): back to Today. */
function RouteHome({ go }: { go: (r: 'home') => void }) {
  useEffect(() => go('home'), []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
