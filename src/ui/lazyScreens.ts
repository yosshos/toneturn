// Code-split screens (zoom-out D/E, first paint): every screen App.tsx shows only after a tap is loaded on demand,
// so the first open parses Today and the shell only. Each export keeps the component's own props (lazyNamed);
// the screens render inside ScreenBoundary, whose <Suspense> shows the calm Paper skeleton (ScreenSkeleton) while a
// chunk arrives; sheets and cards drawn over a screen wait in their own Suspense (lazyInline). Today's own cards, the
// sound-blocked banner and the age gate stay static imports in App.tsx (no skeleton on the first screen).
// The service worker precaches every built chunk (vite.config.ts), so the installed app opens all of these offline.
// Their stylesheets are imported up front in src/screen-styles.ts, in the old cascade order (tests/lazyScreens.test.ts).
import { lazyInline, lazyNamed, prefetchOnIdle } from './lazyNamed';
import { loadVF } from './vexflowLoad';

const loadGrooveEchoModes = () => import('./GrooveEchoModes');
export const GrooveEchoModes = lazyNamed(loadGrooveEchoModes, 'GrooveEchoModes');
const loadInsights = () => import('./Insights');
export const InsightsScreen = lazyNamed(loadInsights, 'InsightsScreen');
const loadProgPuzzle = () => import('./ProgPuzzle');
export const ProgPuzzleScreen = lazyNamed(loadProgPuzzle, 'ProgPuzzleScreen');
const loadImprovStudio = () => import('./ImprovStudio');
export const ImprovStudioScreen = lazyNamed(loadImprovStudio, 'ImprovStudioScreen');
const loadLickTrainer = () => import('./LickTrainer');
export const LickTrainerScreen = lazyNamed(loadLickTrainer, 'LickTrainerScreen');
const loadencoreEncore = () => import('./encore/Encore');
export const EncoreScreen = lazyNamed(loadencoreEncore, 'EncoreScreen');
const loadencoreTogether = () => import('./encore/Together');
export const TogetherChip = lazyInline(loadencoreTogether, 'TogetherChip');
const loadTeachPhrase = () => import('./TeachPhrase');
export const TeachScreen = lazyNamed(loadTeachPhrase, 'TeachScreen');
const loadTranscribeCoach = () => import('./TranscribeCoach');
export const TranscribeCoachScreen = lazyNamed(loadTranscribeCoach, 'TranscribeCoachScreen');
const loadPlans = () => import('./Plans');
export const AdminScreen = lazyNamed(loadPlans, 'AdminScreen');
export const CoolDownSheet = lazyInline(loadPlans, 'CoolDownSheet');
export const PlansScreen = lazyNamed(loadPlans, 'PlansScreen');
const loadGrooveTrainer = () => import('./GrooveTrainer');
export const GrooveTrainerScreen = lazyNamed(loadGrooveTrainer, 'GrooveTrainerScreen');
const loadMixer = () => import('./Mixer');
export const MixerScreen = lazyNamed(loadMixer, 'MixerScreen');
const loadClassicalLibrary = () => import('./ClassicalLibrary');
export const ClassicalLibraryScreen = lazyNamed(loadClassicalLibrary, 'ClassicalLibraryScreen');
const loadSlowDown = () => import('./SlowDown');
export const SlowDownScreen = lazyNamed(loadSlowDown, 'SlowDownScreen');
const loadMySong = () => import('./MySong');
export const MySongScreen = lazyNamed(loadMySong, 'MySongScreen');
const loadPracticeLog = () => import('./PracticeLog');
export const PracticeLogSheet = lazyInline(loadPracticeLog, 'PracticeLogSheet');
const loadPerform = () => import('./Perform');
export const PerformScreen = lazyNamed(loadPerform, 'PerformScreen');
const loadSingAlong = () => import('./SingAlong');
export const SingAlongScreen = lazyNamed(loadSingAlong, 'SingAlongScreen');
const loadTrueFalse = () => import('./TrueFalse');
export const TrueFalseScreen = lazyNamed(loadTrueFalse, 'TrueFalseScreen');
const loadTools = () => import('./Tools');
export const PathExtras = lazyInline(loadTools, 'PathExtras');
const loadAccount = () => import('./Account');
export const AccountCard = lazyInline(loadAccount, 'AccountCard');
const loadLesson = () => import('./Lesson');
export const LessonScreen = lazyNamed(loadLesson, 'LessonScreen');
const loadEarRound = () => import('./EarRound');
export const EarRoundScreen = lazyNamed(loadEarRound, 'EarRoundScreen');
const loadSettingsScreen = () => import('./SettingsScreen');
export const SettingsScreen = lazyNamed(loadSettingsScreen, 'SettingsScreen');
const loadDiagnostics = () => import('./Diagnostics');
export const Diagnostics = lazyNamed(loadDiagnostics, 'Diagnostics');
const loadVocal = () => import('./Vocal');
export const VocalScreen = lazyNamed(loadVocal, 'VocalScreen');
const loadTournament = () => import('./Tournament');
export const DailyScreen = lazyNamed(loadTournament, 'DailyScreen');
export const DuelScreen = lazyNamed(loadTournament, 'DuelScreen');
export const DuelSetup = lazyNamed(loadTournament, 'DuelSetup');
export const GhostScreen = lazyNamed(loadTournament, 'GhostScreen');
const loadDrone = () => import('./Drone');
export const DroneScreen = lazyNamed(loadDrone, 'DroneScreen');
const loadMenu = () => import('./Menu');
export const MenuSheet = lazyInline(loadMenu, 'MenuSheet');
const loadTuner = () => import('./Tuner');
export const Tuner = lazyNamed(loadTuner, 'Tuner');
const loadChordFinder = () => import('./ChordFinder');
export const ChordFinder = lazyNamed(loadChordFinder, 'ChordFinder');
const loadChordBuilder = () => import('./ChordBuilder');
export const ChordBuilder = lazyNamed(loadChordBuilder, 'ChordBuilder');
const loadMetronome = () => import('./Metronome');
export const Metronome = lazyNamed(loadMetronome, 'Metronome');
const loadBadgeShelf = () => import('./BadgeShelf');
export const BadgeShelf = lazyInline(loadBadgeShelf, 'BadgeShelf');
const loadChallengeCard = () => import('./ChallengeCard');
export const ChallengeCard = lazyInline(loadChallengeCard, 'ChallengeCard');
const loadBadgeCard = () => import('./BadgeCard');
export const BadgeCard = lazyInline(loadBadgeCard, 'BadgeCard');
const loadCommunity = () => import('./Community');
export const ChallengeSheet = lazyInline(loadCommunity, 'ChallengeSheet');
// the class board inside the classes screen and the teacher view (their Today card stays light)
export const ClassBoardCard = lazyInline(loadCommunity, 'ClassBoardCard');
const loadFriends = () => import('./Friends');
export const FriendsScreen = lazyNamed(loadFriends, 'FriendsScreen');
const loadRepertoire = () => import('./Repertoire');
export const RepertoireScreen = lazyNamed(loadRepertoire, 'RepertoireScreen');
const loadPlaceSpark = () => import('./PlaceSpark');
export const PlaceSpark = lazyInline(loadPlaceSpark, 'PlaceSpark');
const loadDrumImprov = () => import('./DrumImprov');
export const DrumImprovScreen = lazyNamed(loadDrumImprov, 'DrumImprovScreen');
const loadRecordings = () => import('./Recordings');
export const ConsentBody = lazyInline(loadRecordings, 'ConsentBody');
export const RecordingsEntryCard = lazyInline(loadRecordings, 'RecordingsEntryCard');
// the day's recordings inside the practice diary (the diary's Today card stays light)
export const DayRecordings = lazyInline(loadRecordings, 'DayRecordings');
export const RecordingsScreen = lazyNamed(loadRecordings, 'RecordingsScreen');
const loadIntake = () => import('./Intake');
export const IntakeScreen = lazyNamed(loadIntake, 'IntakeScreen');
const loadOnline = () => import('./Online');
export const OnlineScreen = lazyNamed(loadOnline, 'OnlineScreen');
const loadCharts = () => import('./Charts');
export const ChartsScreen = lazyNamed(loadCharts, 'ChartsScreen');
const loadGames = () => import('./Games');
export const GameScreen = lazyNamed(loadGames, 'GameScreen');
export const GameSetup = lazyNamed(loadGames, 'GameSetup');
const loadChallenge = () => import('./encore/Challenge');
export const ChallengeScreen = lazyNamed(loadChallenge, 'ChallengeScreen');
// the shared-phrase page stands alone (outside ScreenBoundary): the root Suspense in RootBoundary shows the skeleton
export const PhrasePublicScreen = lazyNamed(loadChallenge, 'PhrasePublicScreen');

// The games (Play tab and course rows): one chunk each.
const loadFlight = () => import('./Flight');
export const Flight = lazyNamed(loadFlight, 'Flight');
const loadPitchMemory = () => import('./PitchMemory');
export const PitchMemory = lazyNamed(loadPitchMemory, 'PitchMemory');
const loadNameTune = () => import('./NameTune');
export const NameTune = lazyNamed(loadNameTune, 'NameTune');
const loadTuneUp = () => import('./TuneUp');
export const TuneUp = lazyNamed(loadTuneUp, 'TuneUp');
const loadHighway = () => import('./Highway');
export const Highway = lazyNamed(loadHighway, 'Highway');
const loadDrumGame = () => import('./DrumGame');
export const DrumGame = lazyNamed(loadDrumGame, 'DrumGame');
const loadGrooveOff = () => import('./GrooveOff');
export const GrooveOff = lazyNamed(loadGrooveOff, 'GrooveOff');
const loadMelodyPuzzle = () => import('./MelodyPuzzle');
export const MelodyPuzzle = lazyNamed(loadMelodyPuzzle, 'MelodyPuzzle');
const loadPeakHunter = () => import('./PeakHunter');
export const PeakHunter = lazyNamed(loadPeakHunter, 'PeakHunter');
const loadRush = () => import('./Rush');
export const Rush = lazyNamed(loadRush, 'Rush');
const loadReharmSpot = () => import('./ReharmSpot');
export const ReharmSpot = lazyNamed(loadReharmSpot, 'ReharmSpot');
const loadTranscribeRace = () => import('./TranscribeRace');
export const TranscribeRace = lazyNamed(loadTranscribeRace, 'TranscribeRace');
const loadBhInTime = () => import('./BhInTime');
export const BhInTime = lazyNamed(loadBhInTime, 'BhInTime');
const loadRiffEcho = () => import('./RiffEcho');
export const RiffEcho = lazyNamed(loadRiffEcho, 'RiffEcho');
const loadHearPlay = () => import('./HearPlay');
export const PlayItBack = lazyNamed(loadHearPlay, 'PlayItBack');
export const RootsByEar = lazyNamed(loadHearPlay, 'RootsByEar');
const loadVoicingSprint = () => import('./VoicingSprint');
export const VoicingSprint = lazyNamed(loadVoicingSprint, 'VoicingSprint');
const loadChangeRace = () => import('./ChangeRace');
export const ChordChangeRace = lazyNamed(loadChangeRace, 'ChordChangeRace');
const loadWalkChanges = () => import('./WalkChanges');
export const WalkTheChanges = lazyNamed(loadWalkChanges, 'WalkTheChanges');
const loadHarmonyHold = () => import('./HarmonyHold');
export const HarmonyHold = lazyNamed(loadHarmonyHold, 'HarmonyHold');
const loadGuideToneRunner = () => import('./GuideToneRunner');
export const GuideToneRunner = lazyNamed(loadGuideToneRunner, 'GuideToneRunner');
const loadStaffRunner = () => import('./StaffRunner');
export const StaffRunner = lazyNamed(loadStaffRunner, 'StaffRunner');
const loadRootCatcher = () => import('./RootCatcher');
export const RootCatcher = lazyNamed(loadRootCatcher, 'RootCatcher');
const loadStrumChanges = () => import('./StrumChanges');
export const StrumChanges = lazyNamed(loadStrumChanges, 'StrumChanges');
const loadReboundBall = () => import('./ReboundBall');
export const ReboundBall = lazyNamed(loadReboundBall, 'ReboundBall');
const loadSingBack = () => import('./SingBack');
export const SingBack = lazyNamed(loadSingBack, 'SingBack');
const loadCall5432 = () => import('./Call5432');
export const Call5432 = lazyNamed(loadCall5432, 'Call5432');
const loadEnclosureTarget = () => import('./EnclosureTarget');
export const EnclosureTarget = lazyNamed(loadEnclosureTarget, 'EnclosureTarget');
const loadChangesCrossword = () => import('./ChangesCrossword');
export const ChangesCrossword = lazyNamed(loadChangesCrossword, 'ChangesCrossword');
const loadHoldTheNote = () => import('./HoldTheNote');
export const HoldTheNote = lazyNamed(loadHoldTheNote, 'HoldTheNote');
const loadThirdJump = () => import('./ThirdJump');
export const ThirdJump = lazyNamed(loadThirdJump, 'ThirdJump');
const loadDarkSide = () => import('./DarkSide');
export const DarkSide = lazyNamed(loadDarkSide, 'DarkSide');
const loadEuclidGame = () => import('./EuclidGame');
export const EuclidGame = lazyNamed(loadEuclidGame, 'EuclidGame');
const loadWhichPair = () => import('./WhichPair');
export const WhichPair = lazyNamed(loadWhichPair, 'WhichPair');
const loadMirrorGame = () => import('./MirrorGame');
export const MirrorGame = lazyNamed(loadMirrorGame, 'MirrorGame');
const loadTonnetz = () => import('./Tonnetz');
export const Tonnetz = lazyNamed(loadTonnetz, 'Tonnetz');
const loadSingInterval = () => import('./SingInterval');
export const SingInterval = lazyNamed(loadSingInterval, 'SingInterval');
const loadKitRead = () => import('./KitRead');
export const KitRead = lazyNamed(loadKitRead, 'KitRead');
const loadNameGroove = () => import('./NameGroove');
export const NameGroove = lazyNamed(loadNameGroove, 'NameGroove');
const loadBorderControl = () => import('./BorderControl');
export const BorderControl = lazyNamed(loadBorderControl, 'BorderControl');
const loadWhichBrother = () => import('./WhichBrother');
export const WhichBrother = lazyNamed(loadWhichBrother, 'WhichBrother');
const loadRunCatcher = () => import('./RunCatcher');
export const RunCatcher = lazyNamed(loadRunCatcher, 'RunCatcher');
const loadCompCaller = () => import('./CompCaller');
export const CompCaller = lazyNamed(loadCompCaller, 'CompCaller');
const loadElevator = () => import('./Elevator');
export const Elevator = lazyNamed(loadElevator, 'Elevator');
const loadPolyLock = () => import('./PolyLock');
export const PolyLock = lazyNamed(loadPolyLock, 'PolyLock');
const loadGameBoard = () => import('./GameBoard');
export const GameBoard = lazyNamed(loadGameBoard, 'GameBoard');
// load speed 2: the Drills screen (and the take, the coach's UI) out of the first chunk; drillSettings.ts keeps its helpers
const loadDrills = () => import('./Drills');
export const Drills = lazyNamed(loadDrills, 'Drills');
const loadPieces = () => import('./Pieces');
export const PiecesScreen = lazyNamed(loadPieces, 'PiecesScreen');

/** The screens a player is most likely to open next from Today / Practice: fetched (and parsed) once the first screen
 *  is idle, so the first tap never waits. The rest load on demand, from the service worker's cache once installed. */
// (The workout run, Path and Today's cards are in the first chunk already; Drills is the first one warmed.)
export const LIKELY_NEXT = [loadDrills, loadLesson, loadSettingsScreen, loadTools, loadBadgeCard, loadAccount, loadRepertoire, loadencoreEncore, loadMetronome, loadTuner];

/** Called by main.tsx right after the first render: warms the likely-next screens on idle. */
export function prefetchLikelyScreens(): void {
  prefetchOnIdle(LIKELY_NEXT);
  // SPEC-EAR-SUNG-CHORD §3.2.2: VexFlow too, so the first sung staff is drawn on the first take
  prefetchOnIdle([loadVF]);
}
