import { BidiText } from './BidiText';
import { TypedText } from './TypedText';

import { KeysSoundButton } from './KeysSound';
import { useNarration } from './TalkToggle';
import { DOMAIN_COLOR, Glyph } from './Glyph';
import { isTimeOnly } from '../engine/timeOnly';
import { answerFormat, pcToMidi, type AnswerFormat } from '../engine/answerFormat';
import { Toni, type ToniState } from './Toni';
import { Icon, type IconKey } from './icons';
import { buzz } from './Arcade';
import { recordGroove } from '../storage/analysis';
import { recordConfusion } from '../storage/confusion';
import { langOf } from './Trends';
import { lessonSections } from '../engine/placement';
import { earTestPlan } from '../engine/earLevelTest';
import { TalkToggle } from './TalkToggle';
import { PlacementMeter } from './PlacementMeter';
import { LineScore } from './ScoreView';
import { CountInBeat, PulseNotes } from './PulseNotes';
import { SungStaff } from './SungStaff';
import { seqPulse } from '../engine/singPulse';
import type { SungFrame } from '../engine/sing';
import type { SingRunQuestion, SingSeqQuestion } from '../engine/lesson';
import { reportPuzzle } from '../cloud/compete';
import { fitLessonToRange, fitQuestions } from '../engine/voiceFit';
import { keyboardIsHint, noHints, withAids, type NoteView } from '../engine/aids';
import { LessonAside } from './Asides';
import { TOPIC_GEN } from '../engine/topics';
import type { Ratings } from '../engine/rating';
import { NoteViews, seqMarks } from './NoteViews';
import { theoryForQuestion, type TheoryTarget } from './TheoryHelp';
import { LessonLink, useLessonLink } from './LessonLink';
import { DiagramView, KeysPad, PlaceSurfaceView } from './Instrument';
import { GridDictation } from './GridDictation';
import { gridLine } from '../engine/progGrid';
import { itemNeedsHeadphones } from '../engine/fx';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { explainStimulus, type Stimulus } from '../engine/lesson';
import { replayPair } from '../engine/replayPair';
import { answerFromMidi, answerFromMidis, answerFromPlaceKey, playedPlaceKey, playSurfaceQuestion, type Answer, INTERVAL_SEMITONES, makeLesson, pcFromKey, questionSkill, type IntervalName, type IntroCard, type SkillId, type LessonDef, type LessonId, type Question } from '../engine/lesson';
import type { SessionState } from '../engine/session';
import { displayNote, type Naming, type PitchClass } from '../engine/pitch';
import { midi } from '../speech/midi';
import type { InputMode } from '../engine/session';
import { answerMode, showsModeSwitch } from '../engine/answerMode';
import { LessonController, type LessonView } from '../game/controller';
import { answerChannel, answerWord, askTemplate, choiceLabel, courseInstrumentKind, feedbackAnswerText, hintText, keysGiveAway, LESSON_META, playAsk, playVerb, questionBadge } from '../game/content';
import type { Strings } from '../i18n/strings';
import { gemsOf, inputNamingFor, localDay, namingFor, provisionalDays, ratingsOf, resultFromSession, type Progress, type Settings } from '../storage/progress';
import { StreakAfterSheet } from './Streak';
import type { StreakState } from '../engine/streak';
import { overallHistory, peakOf, ratingChange, type RatingChange } from '../engine/rating';
import { isTimed } from '../engine/scoring';
import { learnPace, loadPace } from '../storage/pace';
import { paceBand, paceTarget } from '../engine/fluency';
import { MicIcon, ModeSwitch, Note, PermissionPanel, withNote } from './bits';
import { courseInstrument, noteViewsOf } from './noteViewPref';
import { rhythmByPerformance } from '../engine/rhythmEcho';
import { StrumChoice } from './StrumChoice';
import { ChordPlayChoice } from './ChordPlayChoice';
import { LessonDebrief } from './session/LessonDebrief';
import { AiExplain } from './AiExplain';
import { LiveRhythmScore, RhythmScore, useRhythmNow } from './RhythmScore';
import { readClick } from '../engine/clicks';
import { clickNotice } from '../engine/drills/timeline';
import { buildPalette, CELLS, describe as describeRhythm, meterOf, onsetBeats, rhythmFromKey, rhythmKey, sameRhythm, totalBeats, type CellId, type Rhythm } from '../engine/rhythm';
import { isMidiEnabled, makeAdapters, piano, SIMULATED, store } from './services';
import { answerAreaTilt } from '../engine/areaStretch';
import { loadLedger } from '../storage/practice';
import type { CourseId } from '../engine/courses';
import { keepingPitch, type LessonTakeInfo } from './recKeep';
import { InputCheck } from './InputCheck';
import type { InputCheckMode } from '../engine/inputCheck';
import { SessionRecToggle } from './SessionRecSwitch';
import { ANY_NOTE_ARM_MS, AnyNoteHint, useAnyNote } from './anyNote';
import { CycleBuild, RhythmCircle } from './RhythmCircle';
import { FeedbackMark, feedbackTone } from './FeedbackMark';
import { testSessionId } from '../engine/sessionIds';
import { writeEarTrials } from './axisWriters';
import { useHeadphoneHint } from './headphoneHint';
import { loadRunRungs, saveRunRungs } from './runRungStore';
import { nextRungs, rungOutcomes } from '../engine/runRung';
import { loadVF } from './vexflowLoad';
import { ReportButton } from './ReportProblem';
import { setReportContext } from '../cloud/bugReport';
import { isTypingTarget } from './typingTarget';
import { longPad, noHyphenBreak, tileCols } from './answerFit';
import { Handoff, HANDOFF_HOLD_MS } from './handoff';
import { countNoun } from '../engine/plural';
import { AnswerGrid, AnswerTile, Button, Chip, IconButton, Reason, Tap, TakeButton } from './kit';
import { chordsOnNeck, profileOf, singsIn, singsOn } from '../engine/registry/owner';

/** §11.5: the answer tilt per area of the active course (the ledger's last 7 days; never blocks a lesson). */
function lessonAreaTilt(course: CourseId | undefined, ratings: Ratings | undefined): Partial<Record<string, number>> {
  try {
    return answerAreaTilt(course ?? 'ear', ratings ?? {}, loadLedger(), localDay(new Date()));
  } catch {
    return {};
  }
}

interface Props {
  /** The brief before a topic exercise (owner, 2026-11-07): short name, what it's about, what you'll do, a refresher, Play. */
  brief?: { kicker: string; title: string; about: string };
  /** Again from the recap: the brief was read, start at once. */
  briefSeen?: boolean;
  /** From the brief: keep a ✓ step on my path. (Taking a topic off the path was removed 2026-12-03, owner: topics cannot be left out.) */
  onKeepStep?: () => void;
  /** SPEC-PATH-TODAY-PRACTICE §3.1: a path step's brief — "The full practice of the step" (the topic's home). */
  onFullPractice?: () => void;
  t: Strings;
  lessonId: LessonId;
  settings: Settings;
  autoStart: boolean;
  onMode: (m: InputMode) => void;
  onExit: () => void;
  onAgain: () => void;
  onNext: (() => void) | null;
  onProgress: (p: Progress) => void;
  /** Generated session (placement / review / puzzle) instead of a path lesson. */
  lessonDef?: LessonDef;
  /** TV §4.2.0: the session id the opener chose (a path step's `step-…`, kept on resume); else a plain one. */
  sessionId?: string;
  adapt?: (s: SessionState) => Question[] | null;
  /** Continue a saved session (its lesson is used as saved, already fitted). */
  resume?: Pick<SessionState, 'records' | 'index' | 'xp'>;
  /** After each answered question (saving progress). */
  onStep?: (s: SessionState) => void;
  /** When the session completes (clears saved progress). */
  onDone?: () => void;
  nextLabel?: string;
  /** A second action under the main one (the recap of a path step inside a workout: Continue workout). */
  secondary?: { label: string; open: () => void };
  /** SPEC-PATH-TODAY-PRACTICE §3.1: the path step this session opened — the recap's closing note and "Keep practising now". */
  stepOpen?: { open: () => void };
  /** Current skill ratings (for automatic aids). */
  ratings?: Ratings;
  /** The player's first name, for personal feedback. */
  playerName?: string | null;
  /** First-try results per skill, oldest first (the answer ladder, 0.61). */
  recent?: Partial<Record<string, boolean[]>>;
  /** Change a setting from inside the lesson (headphones confirmation, spec AE R2). */
  onSettings?: (p: Partial<Settings>) => void;
  /** A session the workout opened: its recap holds the shared hand-over (handoff.tsx) — the next block starts by itself. */
  handoff?: { area: string; sub: string | null; minutesLeft: number; go: () => void; id: string };
  /** The mistakes round at the end of a lesson (this screen is that round): when its last question is done, `onDone`. */
  redo?: { onDone: () => void };
}

/** The mistakes round at the end of a lesson: at most this many of the missed items. */
const REDO_MAX = 5;

/** A task that measures the voice itself (singing in tune, technique, agility): always sung, into the microphone. */
const sungSkill = (q: Question) => !(q.kind === 'sing-seq' && q.play) && (['singing', 'technique', 'agility'].includes(questionSkill(q)) || /^p:(singing|technique|agility):/.test(q.id));
/** A sung (or played-back) question's take: its id and a short name; null for anything else. */
function lessonTakeInfo(q: Question | undefined, midiOn: boolean, plays: boolean): LessonTakeInfo | null {
  if (!q || (q.kind !== 'sing' && q.kind !== 'sing-seq' && q.kind !== 'sing-run')) return null;
  const sung = sungSkill(q);
  const playBack = q.kind === 'sing-seq' && !!q.play;
  const what =
    q.kind === 'sing-run'
      ? { en: 'run', he: 'ריצה' }
      : playBack
        ? { en: 'play back', he: 'ניגון חוזר' }
        : q.kind === 'sing-seq'
          ? { en: `sing ${q.degrees.join(' ')}`, he: `שירה ${q.degrees.join(' ')}` }
          : { en: 'sing', he: 'שירה' };
  return { itemId: q.id, title: { en: `Lesson · ${what.en}`, he: `שיעור · ${what.he}` }, sung: !playBack && (sung || !plays), midi: midiOn && !sung };
}
const targetMidiOf = (q: Question) => (q.kind === 'degree' || q.kind === 'sing' || q.kind === 'note-name' ? q.targetMidi : q.kind === 'sing-seq' || q.kind === 'sing-run' ? q.midis[0] : 60);

export function LessonScreen({ t, lessonId, settings, autoStart, onMode, onExit, onAgain, onNext, onProgress, lessonDef, sessionId: sessionIdIn, adapt, resume, onStep, onDone, nextLabel, secondary, stepOpen, ratings, playerName, onSettings, brief, briefSeen, onKeepStep, onFullPractice, recent, handoff, redo }: Props) {
  const [phones, setPhones] = useState(!!settings.headphones);
  const ctrlRef = useRef<LessonController | null>(null);
  const [change, setChange] = useState<{ change: RatingChange; peakBefore: number | null } | null>(null);
  const [xpTotals, setXpTotals] = useState<{ before: number; after: number } | null>(null);
  const [streakMoment, setStreakMoment] = useState<{ before: number; after: StreakState; gems: number } | null>(null);
  // Slice 7: the recap exit waiting behind the streak sheet, and the "Drill these N" session.
  const [streakThen, setStreakThen] = useState<(() => void) | null>(null);
  // Owner 2026-12-20 (Duolingo style): the mistakes of a lesson are gone over INSIDE it, at its end — "Let's go over what you
  // missed" announces them, the round re-asks them, then the recap. Never a separate Continue round later in the workout.
  const [redoPhase, setRedoPhase] = useState<'idle' | 'run' | 'done'>('idle');
  const [redoDef, setRedoDef] = useState<LessonDef | null>(null);
  const redoable = !redo && lessonId !== 'placement' && !lessonDef?.exam && lessonDef?.id !== 'placement';
  // TV §4.2 step 5: Find my level's row is always the Ear test's (`test-ear-c-<ts>`), whatever the active course
  const sessionId = useMemo(() => sessionIdIn ?? (lessonId === 'placement' || lessonDef?.id === 'placement' ? testSessionId('ear', true) : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`), []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ctrlRef.current) {
    // Aids (spec M.3): marked per question from the player's current ratings; aided items count as easier.
    // Sung questions sit inside the player's range (spec P.0): moved by octaves, or left out when they cannot fit.
    const base = resume && lessonDef ? lessonDef : fitLessonToRange(withAids(lessonDef ?? makeLesson(lessonId), settings.aids ?? 'auto', ratings ?? {}), settings.voiceRange);
    // Owner 2026-11-19: rhythm is answered by playing it back (pad, or said in time), never by "ta ti-ti" words.
    const lesson = rhythmByPerformance(base, true);
    let c: LessonController | null = null;
    const adapters = makeAdapters(
      () => c?.getView().question.answer ?? 1,
      () => (c ? targetMidiOf(c.getView().question) : 60),
      () => {
        const q = c?.getView().question;
        return q && (q.kind === 'sing-seq' || q.kind === 'sing-run') ? q.midis : null;
      },
      // Simulator: say the right answer in the question's own words (letters, English).
      () => {
        const q = c?.getView().question;
        return q ? answerWord(q, q.answer, 'en') : null;
      },
      () => {
        const q = c?.getView().question;
        return !!q && sungSkill(q);
      },
    );
    // My recordings (SPEC-PHRASE-STUDIO §6.1): each sung / played-back answer is kept (notes; the microphone's audio).
    adapters.pitch = keepingPitch(adapters.pitch, () => lessonTakeInfo(c?.getView().question, isMidiEnabled(), !!settings.instrument && !singsOn(settings.instrument)));
    c = new LessonController(
      lesson,
      adapters,
      {
        inputLang: settings.inputLang,
        outputLang: settings.outputLang,
        naming: namingFor(settings.naming, settings.outputLang),
        timed: isTimed(settings.timedScoring, settings.firstUseAt, new Date()),
        // Pace goals count unless the player turned timed scoring off (the first-week grace is for the rating only).
        pace: { profile: loadPace(), on: settings.timedScoring !== false },
        // SPEC-PRACTICE-SESSION §11.3: an answer's XP follows the Elo expected score (the player's rating per skill)
        ratings: Object.fromEntries(Object.entries(ratings ?? {}).filter(([, v]) => !!v && v.n > 0).map(([k, v]) => [k, v!.r])),
        // §11.5: the weakest area past its planned share this week pays ×1.2, the strongest past its share ×0.8
        areaTilt: lessonAreaTilt(settings.activeCourse, ratings),
        inputNaming: inputNamingFor(settings.naming, settings.inputLang),
        latencyMs: settings.tapLatencyMs,
        micLatencyMs: settings.micLatencyMs,
        playerName: playerName ?? null,
        rhythmByVoice: settings.rhythmByVoice ?? true,
        // How a sung note is graded (engine/sungRule.ts): Ear = the right note, Voice = in tune too.
        course: settings.activeCourse,
        // SPEC-EAR-SUNG-CHORD §3.2.4: a sung line on a grid waits (≤ 1.5 s) for its staff before the stimulus
        waitForStaff: true,
      },
      answerMode(settings),
      {
        onModeChange: onMode,
        // The confusion map (0.50): every wrong choice answer → which answer was mixed up with which, per topic.
        onEvent: (e) => {
          if (import.meta.env.DEV) console.debug('[toneturn]', e.type, e.detail ?? '');
          if (e.type !== 'graded') return;
          const d = e.detail as { answer: unknown; result: { kind: string }; question?: Question; readHits?: (number | null)[] };
          // The groove fingerprint (0.50): every tapped rhythm → its offsets per onset.
          if (d.question?.kind === 'rhythm-read' && d.readHits?.length && !d.question.tempoGoal) {
            const rq = d.question;
            void recordGroove(onsetBeats(rq.rhythm), d.readHits, rq.bpm, rq.rhythm.beatsPerBar);
          }
          if (d.result.kind === 'correct' || !d.question) return;
          recordConfusion(d.question, d.answer);
        },
        resume,
        // PM §3.2a: every Ear answer at a placed tier is an Ear trial, written as it is answered (idempotent ids)
        onStep: (st) => {
          void writeEarTrials(st, sessionId).catch(() => {});
          onStep?.(st);
        },
        onComplete: (s) => {
          onDone?.();
          void writeEarTrials(s, sessionId).catch(() => {});
          // SPEC-SUNG-TIME §17: the run reviews' tempo-ladder rungs move with this session's results (on this device)
          const rungs = rungOutcomes(s.lesson.questions, s.records);
          if (rungs.length) saveRunRungs(nextRungs(loadRunRungs(), rungs));
          void (async () => {
            // Rating card (spec L.3): compare ratings before and after this session.
            const before = await store.loadProgress();
            // The day as it stood before this session, read before the result is written (the write finishes the session's
            // own activity record, which already counts today through its clock and takes). Only finished sessions' records
            // count here (streakDays settledOnly); a day counted early (five answers in) is still celebrated by its first
            // finished session.
            const purchases = settings.purchases ?? [];
            const today = localDay(new Date());
            const early = provisionalDays.has(today);
            if (early) provisionalDays.delete(today);
            const g0 = gemsOf(early ? { ...before, stats: before.stats ? { ...before.stats, days: before.stats.days.filter((d) => d !== today) } : before.stats } : before, purchases, new Date(), { settledOnly: true });
            const result = resultFromSession(s, sessionId, new Date());
            learnPace(s.lesson.questions, s.records);
            const after = await store.recordCompletion(result);
            if (result.puzzle && !before.puzzles?.[result.puzzle.week]) {
              const ms = result.items?.[0]?.timeMs ?? null;
              void reportPuzzle(result.puzzle.week, result.puzzle.band, result.puzzle.medal === 'gold' || result.puzzle.medal === 'silver' ? result.puzzle.medal : 'none', ms).catch(() => {});
            }
            setChange({ change: ratingChange(ratingsOf(before), ratingsOf(after)), peakBefore: peakOf(overallHistory(before.ratingEvents ?? [])) });
            setXpTotals({ before: before.xp, after: after.xp });
            // Streak screen (spec N.2): the first qualifying session of the day.
            const g1 = gemsOf(after, purchases);
            if (g1.streak.practicedToday && !g0.streak.practicedToday) setStreakMoment({ before: g0.streak.count, after: g1.streak, gems: g1.earned - g0.earned });
            onProgress(after);
          })();
        },
        adapt: adapt
          ? (st) => {
              const qs = adapt(st);
              return qs && settings.voiceRange ? fitQuestions(qs, settings.voiceRange) : qs;
            }
          : undefined,
      },
    );
    ctrlRef.current = c;
  }
  const ctrl = ctrlRef.current;
  const v = useSyncExternalStore(ctrl.subscribe, ctrl.getView);
  // the mistakes round is finished with its last question: back to the lesson's recap (its own result was written by onComplete)
  useEffect(() => {
    if (redo && v.stage === 'complete') redo.onDone();
  }, [redo, v.stage]);
  // SPEC-SUNG-TIME §4.4.4: once, while singing on the click without headphones
  const hpHint = useHeadphoneHint(!!v.singPulse && !SIMULATED);
  // The AI teacher (SPEC-AI §9): "Explain more" after a miss or on the brief, a hint before answering in practice.
  const [ai, setAi] = useState<{ kind: 'explain' | 'hint'; context: Record<string, unknown>; resume: boolean } | null>(null);

  useEffect(() => {
    ctrl.updateSettings({ inputLang: settings.inputLang, inputNaming: inputNamingFor(settings.naming, settings.inputLang), outputLang: settings.outputLang, naming: namingFor(settings.naming, settings.outputLang) });
  }, [ctrl, settings.inputLang, settings.outputLang, settings.naming]);

  // Report a problem: the lesson and the question on screen go with a report opened from here
  const reportItem = (v.question as { id?: string } | undefined)?.id ?? null;
  const reportLesson = v.session.lesson.id;
  useEffect(() => {
    setReportContext({ exercise: reportLesson, item: reportItem });
  }, [reportLesson, reportItem]);
  useEffect(() => () => setReportContext({ exercise: null, item: null }), []);

  // SPEC-EAR-SUNG-CHORD §3.2.2: a lesson (or its brief) with a sung line on a grid starts loading VexFlow at once
  useEffect(() => {
    if (ctrl.getView().session.lesson.questions.some((x) => (x.kind === 'sing-seq' || x.kind === 'sing-run') && seqPulse(x) !== null)) void loadVF().catch(() => {});
  }, [ctrl]);

  useEffect(() => {
    if (autoStart && !(brief && !resume && !briefSeen)) void ctrl.start();
    return () => ctrl.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctrl, autoStart]);

  // The notes played so far for a played note answer (computer keys), per question and turn.
  const played = useRef<{ id: string; turn: number; midis: number[] }>({ id: '', turn: -1, midis: [] });
  // MIDI keyboard: a key press answers degree / note-name questions (singing tasks use MidiPitchCapture).
  useEffect(() => {
    if (!settings.midiInput && !settings.computerKeys) return;
    return midi.onNote((m, on) => {
      const view = ctrl.getView();
      // 0.85: in a rhythm read a key taps the beat (as Space does) — any key, held notes release like the pad.
      if (view.stage === 'question' && view.question.kind === 'rhythm-read' && !view.question.lanes) {
        if (on) ctrl.tapBeat(performance.now());
        else ctrl.tapRelease(performance.now());
        return;
      }
      if (!on || view.stage !== 'question' || view.phase !== 'listening') return;
      // Owner 2026-12-20: a note answer in an instrument course is played: the notes gather (a line waits for all of them).
      // With a MIDI keyboard the shared note surface takes them itself (PlaceSurfaceView); computer keys come through here.
      if (answerChannel(view.question, settings.activeCourse) === 'play') {
        if (settings.midiInput) return;
        if (played.current.id !== view.question.id || played.current.turn !== view.session.turn) played.current = { id: view.question.id, turn: view.session.turn, midis: [] };
        played.current.midis.push(m);
        const a = answerFromMidis(view.question, played.current.midis);
        if (a !== null) {
          played.current = { id: '', turn: -1, midis: [] };
          ctrl.answer(a);
        }
        return;
      }
      const a = answerFromMidi(view.question, m);
      if (a !== null) ctrl.answer(a);
    });
  }, [ctrl, settings.midiInput, settings.computerKeys, settings.activeCourse]);

  // Space / Enter tap the beat while a rhythm is being performed.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e)) return;
      if (e.repeat || (e.code !== 'Space' && e.code !== 'Enter')) return;
      if (ctrl.getView().question.kind !== 'rhythm-read' || ctrl.getView().stage !== 'question') return;
      e.preventDefault();
      ctrl.tapBeat(e.timeStamp);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ctrl]);

  // After a missed answer the lesson waits for Continue: a note on the MIDI keyboard continues too (owner 2026-11-21 —
  // hands stay on the keys). Computer keys keep their shortcuts (Enter continues).
  useAnyNote(v.stage === 'question' && !!v.awaitNext, () => ctrl.next(), ANY_NOTE_ARM_MS, { keys: false });

  // Keyboard shortcuts (SPEC-DESKTOP §5): 1–9 answer, Space repeat, Enter continue, C compare, H hint, S skip, Esc pause.
  // Never while typing in a field, and Space / Enter stay the beat in rhythm reading (above).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e)) return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const tgt = e.target as HTMLElement | null;
      if (tgt && (tgt.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tgt.tagName))) return;
      const view = ctrl.getView();
      if (view.stage !== 'question') return;
      const q = view.question;
      const k = e.key.toLowerCase();
      if (/^[1-9]$/.test(e.key) && view.phase === 'listening' && 'choices' in q && q.choices.length && !(q.kind === 'rhythm-dict' && q.mode === 'build') && !(q.kind === 'choice' && q.cycle?.build)) {
        const c = q.choices[Number(e.key) - 1];
        if (c !== undefined) ctrl.answer(c);
      } else if (e.key === 'Enter' && view.awaitNext) ctrl.next();
      else if (e.code === 'Space' && q.kind !== 'rhythm-read') ctrl.repeat();
      else if (k === 'c' && view.awaitNext) ctrl.compareNow();
      else if (k === 'h') ctrl.useHint();
      else if (k === 's') ctrl.skip();
      else if (e.key === 'Escape') ctrl.pause();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ctrl]);

  // The answer clock starts when this turn's answer buttons are on screen and enabled (playtesting 0.68): the frame
  // after they paint, not when the question appeared or while the sound was still playing.
  const listeningTurn = v.stage === 'question' && v.phase === 'listening' ? v.session.turn : -1;
  useEffect(() => {
    if (listeningTurn < 0) return;
    const id = requestAnimationFrame(() => ctrl.answerReady());
    return () => cancelAnimationFrame(id);
  }, [ctrl, listeningTurn]);

  const lang = settings.uiLang;
  const nm = namingFor(settings.naming, lang);
  const lesson = v.session.lesson;
  // The answer ladder (0.61): names → names with a staff hint → pick the staff, per skill.
  const ladderQ = v.question;
  const ladderOn = ladderQ.kind === 'interval' || (ladderQ.kind === 'note-name' && ladderQ.direction === 'heard-pitch→name');
  const fmtLog = useRef<Record<number, AnswerFormat>>({});
  if (ladderOn && fmtLog.current[v.index] === undefined) {
    const skill = questionSkill(ladderQ);
    const prev = Object.keys(fmtLog.current)
      .map(Number)
      .sort((a, b) => a - b)
      .map((k) => fmtLog.current[k]);
    fmtLog.current[v.index] = answerFormat({ recent: recent?.[skill] ?? [], reading: recent?.notes, seed: `${v.session.lesson.id}:${v.index}:${ladderQ.id}`, prev, isNew: !!(lesson as { intro?: unknown[] }).intro?.length && v.index < 2 });
  }
  const fmt: AnswerFormat = ladderOn ? fmtLog.current[v.index] : 'names';
  const staffOf = (c: unknown): { notes: number[]; chord: boolean; keyPc: PitchClass | null } | null => {
    if (ladderQ.kind === 'interval') return { notes: [ladderQ.lowMidi, ladderQ.lowMidi + INTERVAL_SEMITONES[c as IntervalName]], chord: ladderQ.mode === 'harmonic', keyPc: null };
    if (ladderQ.kind === 'note-name') {
      const pc = pcFromKey(String(c));
      return pc ? { notes: [pcToMidi(pc.letter, pc.acc)], chord: false, keyPc: ladderQ.key } : null;
    }
    return null;
  };
  const meta = LESSON_META[lesson.id];
  const L2: 'en' | 'he' = lang === 'he' ? 'he' : 'en';
  const q = v.question;
  const bb = displayNote({ letter: 'B', acc: -1 }, nm, lang);

  if (v.stage === 'complete') {
    // The mistakes round, when this screen IS that round: its last question done, the lesson's recap comes back.
    if (redo) return null;
    const missedQs = redoable ? v.session.lesson.questions.filter((_, i) => ['revealed', 'correct-retry'].includes(v.session.records[i]?.outcome)).slice(0, REDO_MAX) : [];
    if (missedQs.length && redoPhase !== 'done') {
      const def: LessonDef = redoDef ?? { id: 'review', version: 1, skill: v.session.lesson.skill, scoring: v.session.lesson.scoring, intro: [], questions: missedQs };
      if (redoPhase === 'run')
        return (
          <LessonScreen
            key="redo"
            t={t}
            lessonId={lessonId}
            lessonDef={def}
            settings={settings}
            autoStart
            briefSeen
            onMode={onMode}
            onExit={onExit}
            onAgain={() => undefined}
            onNext={null}
            onProgress={onProgress}
            ratings={ratings}
            playerName={playerName}
            onSettings={onSettings}
            recent={recent}
            redo={{ onDone: () => setRedoPhase('done') }}
          />
        );
      return (
        <MissedIntro
          lang={L2}
          n={missedQs.length}
          onGo={() => (setRedoDef(def), setRedoPhase('run'))}
          onSkip={() => setRedoPhase('done')}
        />
      );
    }
    // The streak moment waits until the recap is done: the recap's exit opens it as a sheet, its Continue carries on.
    const gate = (fn: () => void) => () => (streakMoment ? setStreakThen(() => fn) : fn());
    return (
      <>
        <LessonDebrief covered={!!streakThen} t={t} view={v} settings={settings} onReplay={(i) => ctrl.replayQuestion(i)} onCompare={(i) => ctrl.compareQuestion(i)} onAgain={gate(onAgain)} onHome={gate(onExit)} onNext={onNext && gate(onNext)} nextLabel={nextLabel} secondary={secondary && { label: secondary.label, open: gate(secondary.open) }} stepOpen={stepOpen && { open: gate(stepOpen.open) }} rating={change} xpTotals={xpTotals} playerName={playerName ?? null} handoff={handoff ? <Handoff key={handoff.id} lang={L2} area={handoff.area} sub={handoff.sub} minutesLeft={handoff.minutesLeft} holdMs={HANDOFF_HOLD_MS} goLabel={false} onGo={gate(handoff.go)} /> : undefined} />
        {streakMoment && streakThen && (
          <StreakAfterSheet
            t={t}
            before={streakMoment.before}
            after={streakMoment.after}
            gemsGained={streakMoment.gems}
            today={localDay(new Date())}
            onDone={() => {
              const go = streakThen;
              setStreakMoment(null);
              setStreakThen(null);
              go();
            }}
          />
        )}
      </>
    );
  }

  const paused = v.phase === 'paused';
  const isSing = q.kind === 'sing' || q.kind === 'sing-seq' || q.kind === 'sing-run';
  const isSeq = q.kind === 'degree-seq' || q.kind === 'name-seq';
  const isRead = q.kind === 'rhythm-read';
  const isPlace = q.kind === 'place';
  const isGrid = q.kind === 'grid';
  // Owner 2026-12-20: in an instrument course a note answer is played on the shared note surface, never said or tapped as a name.
  const playCh = answerChannel(q, settings.activeCourse) === 'play' && !isPlace;
  const showButtons = v.stage === 'question' && !paused && !v.error && !isSing && !isSeq && !isRead && !isPlace && !isGrid && !playCh && (v.mode === 'buttons' || v.needsListenTap);
  // Place questions (spec AE §3.3): the surface is the answer pad; after the answer it shows yours and the right notes.
  const placeRec = isPlace || isGrid || playCh ? v.session.records[v.index] : null;
  const placeLast = placeRec?.attempts.length ? String(placeRec.attempts[placeRec.attempts.length - 1].answer) : null;
  // "Play", not "Sing": the player's instrument, or a line the question asks to play back on an instrument (guitar course).
  const playing = ((!!settings.instrument && !['voice'].includes(settings.instrument)) && !sungSkill(q)) || (q.kind === 'sing-seq' && !!q.play);
  const showKeypad = v.stage === 'question' && !paused && !v.error && isSeq && !playCh && (v.mode === 'buttons' || v.needsListenTap);
  const showRecord = v.stage === 'question' && !paused && !v.error && isSing && (v.mode === 'buttons' || v.needsListenTap);
  const awaiting = v.phase === 'listening';
  const badge = questionBadge(q, lang, nm);
  // Note shown on screen only when it is *given* (never when it is the answer).
  const target =
    (q.kind === 'degree' && q.direction === 'name→degree') || (q.kind === 'sing' && q.promptBy === 'name') || (q.kind === 'degree' && q.direction !== 'name→degree')
      ? displayNote(q.target, nm, lang)
      : '';
  const keyName = 'key' in q && q.key ? displayNote(q.key, nm, lang) : '';
  // Lit keys would show the answer for listening questions: light them only once the question is answered.
  const answered = !!v.feedback && ['correct', 'correct-retry', 'reveal', 'skipped'].includes(v.feedback.kind);
  const keysLive = answered || !keysGiveAway(q);
  // Rhythm exercises have no note views; for everything else keysGiveAway() keeps the answer hidden.
  // Degree ↔ name questions: an unasked-for keyboard lets the player count to the answer — it waits for Hint (0.50.2).
  const keysAreHint = !answered && !q.aid && keyboardIsHint(q);
  const canHint = keysAreHint && !playCh && !isTimeOnly(q) && !noHints(v.session.lesson.id) && !v.session.lesson.noAids;
  // 0.70 (owner): a rhythm / time question (rhythm memory, meter, tempo…) shows no keyboard — it means nothing there.
  // A question whose sound has no pitched notes (rhythms, markers, rests, percussion events) is about time, not keys.
  const timeQuestion = isTimeOnly(q);
  const hideKeyboard = playCh || q.kind === 'grid' || q.kind === 'rhythm-read' || q.kind === 'rhythm-dict' || timeQuestion || keysAreHint || (q.kind === 'choice' && !!q.chart);
  // A timed sung line has its own staff (LessonSungStaff): no second staff under the keyboard drawing the same line
  // again (one phone screen, owner 2026-11-07: that copy pushed sight-modulate past it). The aid stays on the keyboard
  // (its lit keys); an Ear line's staff stays blind (SPEC-EAR-SUNG-CHORD: a note head would give the answer away).
  const sungStaffOn = (q.kind === 'sing-seq' || q.kind === 'sing-run') && seqPulse(q) !== null;
  const noteViews = ((): NoteView[] => {
    const all = noteViewsOf(settings);
    if (!sungStaffOn) return all;
    const rest = all.filter((x) => x !== 'staff');
    return q.aid && !rest.length ? ['keyboard'] : rest;
  })();
  const orbLabel =
    q.kind === 'degree'
      ? target
      : q.kind === 'quality'
        ? '♪♪♪'
        : q.kind === 'degree-seq'
          ? `${q.degrees.length}♪`
          : q.kind === 'interval'
            ? '♪ ↔ ♪'
            : q.kind === 'inversion'
              ? '𝄢 ?'
              : q.kind === 'note-name'
                ? q.direction === 'heard-pitch→name'
                  ? '♪ ?'
                  : String(q.degree)
                : '♪ ?';
  const isStaircase = v.session.lesson.id === 'placement' && v.session.lesson.version >= 3;
  // The concept refresher: the mini-lesson behind this question (never inside the level test — it would measure the lesson).
  const refresher = lesson.id === 'placement' ? null : theoryForQuestion(q, lessonId);
  const placementSkill = isStaircase ? (/^p:([a-z-]+):/.exec(q.id)?.[1] as SkillId | undefined) : undefined;
  // Hints only in practice: never in a level test, nor in a mock exam.
  const hintAllowed = !isStaircase && !noHints(lesson.id) && lesson.id !== 'placement' && !lesson.exam && !lesson.noAids;
  const label = (a: unknown) => {
    if (a === undefined) return undefined;
    const c = choiceLabel(q, a as never, lang, nm);
    return [c.big, c.small].filter(Boolean).join(' ') || String(a);
  };
  const topicId = q.kind === 'choice' ? q.topic : lesson.id;
  const aiCtx = (mode: 'miss' | 'hint' | 'topic'): Record<string, unknown> => ({
    mode,
    topic: brief?.title ?? (q.kind === 'choice' ? q.topic : lesson.id),
    about: brief?.about,
    ...(mode === 'topic'
      ? {}
      : {
          question: playAsk(q, lang, settings.activeCourse, nm) ?? askTemplate(q, lang, nm),
          kind: q.kind,
          options: ((q as { choices?: unknown[] }).choices ?? []).slice(0, 12).map(label),
          answer: label(q.answer),
          given: mode === 'miss' ? label(v.feedback?.given) : undefined,
        }),
  });
  const jazz = /jazz|bebop|barry|bh-|ii-v|tritone/i.test(`${topicId} ${brief?.title ?? ''}`);
  const openAi = (kind: 'explain' | 'hint', mode: 'miss' | 'hint' | 'topic') => {
    const running = v.stage === 'question' && !paused;
    if (kind === 'hint') ctrl.hinted();
    if (running) ctrl.pause();
    setAi({ kind, context: aiCtx(mode), resume: running });
  };
  const aiSheet = ai && (
    <AiExplain
      kind={ai.kind}
      lang={lang}
      naming={nm === 'solfege' ? 'solfege' : 'letter'}
      context={ai.context}
      jazz={jazz}
      onClose={() => {
        if (ai.resume) void ctrl.resume();
        setAi(null);
      }}
    />
  );

  return (
    <main className={`lesson stage-${v.stage} phase-${v.phase} kind-${q.kind} ${isStaircase ? 'with-meter' : ''} ${v.awaitNext ? 'await-next' : ''}`} data-staff-wait={v.staffWait ?? undefined}>
      <InARow records={v.session.records} lang={lang} />
      {aiSheet}
      {isStaircase && <PlacementMeter s={v.session} t={t} />}
      <header className="lesson-top">
        <IconButton boxed className="lesson-exit" icon={<Icon k={paused ? 'close' : 'pause'} />} label={paused ? t.exit : t.pause} onClick={() => (paused ? onExit() : ctrl.pause())} />
        <Rounds v={v} t={t} />
        <TalkToggle lang={lang} />
        {onSettings && settings.midiInput && courseInstrumentKind(settings.activeCourse) !== 'kit' && <KeysSoundButton on={settings.midiSound !== false} toggle={() => onSettings({ midiSound: settings.midiSound === false, midiSoundAsked: true })} lang={lang} />}
        {(showsModeSwitch(settings) || v.mode === 'voice') && <ModeSwitch mode={v.mode} onChange={(m) => ctrl.setMode(m)} t={t} />}
        <ReportButton lang={lang === 'he' ? 'he' : 'en'} />
      </header>
      {lesson.id === 'placement' && <TopicStrip v={v} t={t} />}

      {v.error ? (
        <PermissionPanel
          error={v.error}
          t={t}
          lang={lang}
          onRetry={() => void ctrl.retryAccess()}
          onButtons={() => {
            ctrl.setMode('buttons');
            if (v.stage === 'starting') void ctrl.start();
          }}
        />
      ) : paused ? (
        <section className="paused-card">
          <h2>{t.paused}</h2>
          <p>{t.pausedHint}</p>
          <TakeButton state={{ k: 'play' }} lang={L2} label={t.resume} icon={null} block onClick={() => void ctrl.resume()} />
          <Button size="md" variant="ghost" onClick={onExit}>
            {t.exit}
          </Button>
        </section>
      ) : v.stage === 'starting' && brief && !briefSeen ? (
        <ExerciseBrief brief={brief} lang={lang} input={briefInput(lesson.questions[0], v.mode === 'voice')} how={howText(lesson.questions[0]?.kind, lang)} refresher={lesson.questions[0] ? theoryForQuestion(lesson.questions[0], lesson.id) : null} onPlay={() => void ctrl.start()} voice={v.mode === 'voice'} onKeep={onKeepStep} onFullPractice={onFullPractice} onExplain={() => openAi('explain', 'topic')} />
      ) : v.stage === 'starting' ? (
        <section className="paused-card">
          <h2>{withNote(meta.title[lang], bb)}</h2>
          <TakeButton state={{ k: 'play' }} lang={L2} label={t.startLesson} icon={v.mode === 'voice' ? 'mic' : null} block onClick={() => void ctrl.start()} />
        </section>
      ) : v.stage === 'intro' ? (
        <section className="stage intro">
          <p className="eyebrow">{withNote(meta.title[lang], bb)}</p>
          <h1 className="stage-title">{t.introTitle}</h1>
          <div className={`intro-cards n-${lesson.intro.length}`}>
            {lesson.intro.map((step, i) => (
              <IntroCardView
                key={step.id}
                card={step.card}
                state={i === v.introStep ? 'active' : i < v.introStep ? 'past' : ''}
                t={t}
                lang={lang}
                nm={nm}
              />
            ))}
          </div>
          {/* 2026-11-12 (owner): a rhythm lesson's intro shows no keyboard either. */}
          {!lesson.questions.every(isTimeOnly) && <KeysPad look="strip" lo={48} hi={76} live />}
          <Caption text={v.caption} />
          <Button size="sm" variant="ghost" onClick={() => ctrl.skipIntro()}>
            {t.introSkip}
          </Button>
        </section>
      ) : (
        <section className="stage question">
          <div className="key-badge">
            {badge.key ? (
              <>
                <span className="house-dot" aria-hidden="true" /> <Note>{displayNote(badge.key, nm, lang)}</Note> <BidiText text={badge.text} />
              </>
            ) : (
              <>
                <span className="chord-dot" aria-hidden="true" /> <BidiText text={badge.text} />
              </>
            )}
          </div>
          {/* Slice 7 (COURSE-FEEDBACK-UI §4.6): the ask sits above any input — the grid's pad comes after the task. */}
          {isGrid && <h1 className="ask">{withNote(askTemplate(q, lang, nm), target, keyName)}</h1>}
          {/* a played answer: the ask sits above the surface it is answered on (as the grid's) */}
          {playCh && <h1 className="ask">{withNote(playAsk(q, lang, settings.activeCourse, nm) ?? askTemplate(q, lang, nm), target, keyName)}</h1>}
          <div className="hero-slot">
            {q.kind === 'sing' ? (
              <Tuner v={v} />
            ) : q.kind === 'sing-seq' ? (
              // sight-singing (a written line): the degrees would give the answer away — shown only with the result
              <>
                {/* SPEC-SUNG-TIME §4.6: the staff with the sung line; ear / memory lines stay hidden until the take is graded */}
                <LessonSungStaff key={q.id} q={q} v={v} settings={settings} hide={!q.show && !(v.feedback && ['correct', 'correct-retry', 'reveal'].includes(v.feedback.kind))} onReady={() => ctrl?.staffReady(q.id)} />
                {v.singPulse && <PulseNotes clock={v.singPulse} count={q.midis.length} labels={null} beatOnly={!!seqPulse(q)} />}
                {hpHint && <p className="hint hp-hint">{t.headphoneHint}</p>}
                {q.show && !v.feedback ? null : <SeqTargets degrees={q.degrees} notes={v.feedback?.seqNotes} />}
              </>
            ) : q.kind === 'sing-run' ? (
              <>
                <LessonSungStaff key={q.id} q={q} v={v} settings={settings} hide={false} onReady={() => ctrl?.staffReady(q.id)} />
                {v.singPulse && <PulseNotes clock={v.singPulse} count={q.midis.length} labels={null} beatOnly />}
                {hpHint && <p className="hint hp-hint">{t.headphoneHint}</p>}
                {/* the staff carries the contour and the sung line (§4.6); the run's summary stays */}
                <RunTargets offsets={q.run.offsets} notes={v.feedback?.seqNotes} caption={v.caption} contour={false} />
              </>
            ) : q.kind === 'rhythm-read' ? (
              <ReadPrompt q={q} v={v} lang={lang} onTap={(ms) => ctrl.tapBeat(ms)} onRelease={(ms) => ctrl.tapRelease(ms)} t={t} onLane={(ms, lane) => ctrl.tapBeat(ms, lane)} />
            ) : (
              q.kind === 'choice' && q.cycle?.build ? (
                // Euclidean rhythms: tap the slots on the circle, then Check (owner 2026-11-19).
                <CycleBuild key={`${v.index}-${v.session.turn}`} n={q.cycle.n} lang={lang} anyRotation={q.cycle.anyRotation} disabled={!awaiting || answered} result={answered ? q.answer : null} onSubmit={(a) => ctrl.answer(a)} />
              ) : q.kind === 'choice' && (q.text || q.show || q.diagram || q.chart || q.cycle) ? (
                <div className="choice-show">
                  {q.cycle && <RhythmCircle n={q.cycle.n} pattern={q.cycle.show} size={q.cycle.show ? 120 : 132} />}
                  {q.chart && (
                    <figure className="chart-page" dir="ltr" aria-label={q.chart.title} data-chart-page="1">
                      <figcaption>{q.chart.title}</figcaption>
                      <ol className="cp-bars">
                        {q.chart.bars.map((b, i) => (
                          <li key={i}>
                            <small>{i + 1}</small>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ol>
                    </figure>
                  )}
                  {q.text && <p className="choice-text" dir={/[֐-׿]/.test(q.text[lang]) ? 'rtl' : 'ltr'}>{q.text[lang]}</p>}
                  {q.show && <LineScore line={{ notes: q.show.midis, chord: !!q.show.chord, keyPc: q.show.key ?? null, clef: q.show.clef ?? 'treble', durs: q.show.durs, meter: q.show.meter }} lang={lang} />}
                  {q.diagram && <DiagramView d={q.diagram} settings={settings} />}
                </div>
              ) : q.kind === 'grid' ? (
                // Grid dictation: the slots and chip rows are the answer pad; the fix-it pass keeps the right slots.
                <GridDictation
                  key={`${v.index}-${answered ? 'r' : 'q'}-${placeRec?.attempts.length ?? 0}`}
                  q={q}
                  lang={lang}
                  disabled={!awaiting || answered || v.stage !== 'question' || paused}
                  first={!answered && placeRec?.attempts.length ? String(placeRec.attempts[0].answer) : null}
                  result={answered ? (placeLast ?? '') : null}
                  onSubmit={(a) => ctrl.answer(a)}
                />
              ) : q.kind === 'place' ? (
                <div className="choice-show place-given">
                  {q.text && <p className="choice-text">{q.text[lang]}</p>}
                  {q.given && q.given.midis.length > 0 && (q.surface !== 'staff' || q.given.midis.some((m) => !q.target.includes(m))) && (
                    <LineScore line={{ notes: q.given.midis, chord: !!q.given.chord, grand: !!q.given.grand, keyPc: q.given.key ?? null, clef: q.given.clef ?? 'treble', durs: q.given.durs }} lang={lang} />
                  )}
                  {(!q.given || !q.given.midis.length) && !q.text && q.stimulus.length > 0 && <Orb v={v} label="♪ ?" />}
                </div>
              ) : (
              <Orb v={v} label={q.kind === 'rhythm-dict' ? '♩ ?' : orbLabel} />
              )
            )}
          </div>
          {timeQuestion && q.kind !== 'rhythm-read' && q.kind !== 'rhythm-dict' && (
            // Owner 2026-11-12: a pure-rhythm question shows a pulse, not a keyboard; it beats while the passage plays.
            <div className={`time-visual${v.listen ? ' playing' : ''}`} data-time-visual="1" aria-hidden="true">
              <Glyph kind="pulse" size={44} />
            </div>
          )}
          {!hideKeyboard && !isPlace && <NoteViews q={q} views={noteViews} answered={answered} keysLive={keysLive} leftHanded={settings.leftHanded} marks={answered ? seqMarks(q, v.feedback?.answer) : undefined} />}
          {isPlace && q.kind === 'place' && v.stage === 'question' && !paused && !v.error && (
            <PlaceSurfaceView key={`${v.index}-${answered ? 'r' : 'q'}-${placeRec?.attempts.length ?? 0}`} q={q} settings={settings} lang={lang} disabled={!awaiting || answered} result={answered ? (placeLast ?? '') : null} onSubmit={(a) => ctrl.answer(a)} />
          )}
          {playCh && v.stage === 'question' && !paused && !v.error && (
            <PlayAnswer key={`${v.index}-${answered ? 'r' : 'q'}-${placeRec?.attempts.length ?? 0}`} q={q} settings={settings} lang={lang} disabled={!awaiting || answered} result={answered ? playedPlaceKey(q, placeLast ?? '') : null} onAnswer={(a) => ctrl.answer(a)} />
          )}
          {q.aid && !answered && <Reason className="lesson-aid" data-lesson-aid="1">{t.aidOn}</Reason>}
          {canHint && (
            <div className="hint-row">
              <Button size="sm" variant="ghost" className="hint-btn" onClick={() => ctrl.useHint()} data-hint="1">
                {lang === 'he' ? 'רמז: להציג מקלדת' : 'Hint: show the keyboard'}
              </Button>
            </div>
          )}
          {!phones && itemNeedsHeadphones(q) && (
            <div className="phones-card" role="alert">
              <p><Icon k="phones" /> {lang === 'en' ? 'Needs headphones (low notes, left / right)' : 'צריך אוזניות (צלילים נמוכים, שמאל / ימין)'}</p>
              <div className="phones-actions">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    setPhones(true);
                    onSettings?.({ headphones: true });
                    ctrl.repeat();
                  }}
                >
                  {lang === 'en' ? 'I’m wearing headphones' : 'אני עם אוזניות'}
                </Button>
              </div>
            </div>
          )}
          {!isGrid && !playCh && <h1 className="ask">{withNote(askTemplate(q, lang, nm), target, keyName)}</h1>}
          {!isGrid && <PaceBar v={v} t={t} />}
          {!isGrid && <Listening v={v} t={t} quiet={playCh} hint={hintText(q, lang, v.mode === 'voice' && !v.needsListenTap, settings.activeCourse)} />}
          <FeedbackBanner v={v} t={t} lang={lang} settings={settings} onExplain={() => openAi('explain', 'miss')} />
          {v.awaitNext && v.canCompare && <ReplayChips key={`rp${v.index}`} q={q} given={v.feedback?.given} lang={lang} onPlay={(st) => ctrl.playSide(st)} />}
          {showButtons && q.kind === 'rhythm-dict' && q.mode === 'build' && (
            <RhythmBuilder key={`${v.index}-${v.session.turn}`} q={q} lang={lang} t={t} disabled={!awaiting} onSubmit={(a) => ctrl.answer(a)} />
          )}
          {showButtons && !(q.kind === 'rhythm-dict' && q.mode === 'build') && !(q.kind === 'choice' && q.cycle?.build) && (
            <AnswerGrid cols={tileCols(q.choices.length)} label={askTemplate(q, lang, nm)} className={`lesson-ans fmt-${fmt}${q.kind === 'choice' && q.cycle?.choices ? ' rc-answers' : ''}${fmt !== 'staff' && q.kind === 'choice' && longPad(q.choices.map((c) => choiceLabel(q, c, lang, nm).small)) ? ' answers-long' : ''}`}>
              {q.choices.map((c, i) => {
                const lb = choiceLabel(q, c, lang, nm);
                const mark = markOf(v, c);
                // EAR_THEORY_AUDIT: a label with no Hebrew letters ("♭7 1 2 3", "7–3–7", "♭9") reads left to right
                // even in the Hebrew interface — otherwise the RTL paragraph reverses the order and shows "7♭".
                const big = typeof lb.big === 'string' && lb.big && !/[֐-׿]/.test(lb.big) ? <bdi dir="ltr">{lb.big}</bdi> : lb.big;
                return (
                  // the kit's answer tile (Slice 7: never colour alone — the right answer carries ✓, the chosen wrong one ✕)
                  <AnswerTile
                    key={String(c)}
                    state={mark ?? (!awaiting ? 'dim' : 'idle')}
                    markLabel={mark === 'right' ? (lang === 'he' ? 'נכון' : 'right') : mark === 'wrong' ? (lang === 'he' ? 'הבחירה שלכם' : 'your pick') : undefined}
                    kbd={i < 9 ? i + 1 : undefined}
                    className={q.kind === 'rhythm-dict' ? 'rhythm-opt' : undefined}
                    disabled={!awaiting}
                    onClick={() => ctrl.answer(c)}
                    data-answer={String(c)}
                    sub={fmt !== 'staff' && lb.small ? <bdi dir={!/[֐-׿]/.test(lb.small) ? 'ltr' : undefined}>{noHyphenBreak(lb.small)}</bdi> : undefined}
                    after={
                      fmt === 'hint' && staffOf(c) ? (
                        <span className="answer-hint" dir="ltr" aria-hidden="true">
                          <LineScore line={staffOf(c)!} />
                        </span>
                      ) : undefined
                    }
                  >
                    {q.kind === 'rhythm-dict' ? (
                      <RhythmScore rhythm={rhythmFromKey(String(c), q.rhythm.bars)} label={lb.small} compact />
                    ) : q.kind === 'choice' && q.cycle?.choices ? (
                      <RhythmCircle n={q.cycle.n} pattern={String(c)} size={72} />
                    ) : fmt === 'staff' && staffOf(c) ? (
                      <span className="answer-staff" dir="ltr">
                        <LineScore line={staffOf(c)!} />
                      </span>
                    ) : (
                      big
                    )}
                  </AnswerTile>
                );
              })}
            </AnswerGrid>
          )}
          {showButtons && q.kind === 'choice' && q.strum && chordsOnNeck(profileOf(courseInstrument(settings))) && !settings.midiInput && (
            // Song chords (GUITAR_DEEPENING): strum the answer; the buttons above stay as the fallback.
            <StrumChoice q={q} lang={lang} disabled={!awaiting} onAnswer={(c) => ctrl.answer(c)} />
          )}
          {showButtons && q.kind === 'choice' && q.strum && (profileOf(courseInstrument(settings)).bassLine || settings.midiInput) && (
            // Song chords on bass (the root, by microphone or MIDI) and on keys (the chord, by MIDI); tapping stays.
            <ChordPlayChoice q={q} lang={lang} disabled={!awaiting} bass={profileOf(courseInstrument(settings)).bassLine} useMidi={!!settings.midiInput} onAnswer={(c) => ctrl.answer(c)} />
          )}
          {showKeypad && q.kind === 'name-seq' && (
            <NameKeypad key={`${v.index}-${v.session.turn}`} t={t} length={q.degrees.length} keys={q.choices.map(String)} lang={lang} nm={nm} disabled={!awaiting} onSubmit={(a) => ctrl.answer(a)} />
          )}
          {showKeypad && q.kind === 'degree-seq' && <SeqKeypad key={`${v.index}-${v.session.turn}`} t={t} length={q.degrees.length} disabled={!awaiting} onSubmit={(a) => ctrl.answer(a)} />}
          {showRecord && (
            <TakeButton state={{ k: 'play' }} lang={L2} label={playing ? t.playNow : t.singNow} icon="mic" block className="lesson-record" disabled={!awaiting} onClick={() => ctrl.record()} />
          )}
          {v.needsListenTap && v.mode === 'voice' && !isSing && (
            <Button size="lg" variant="primary" icon={<MicIcon />} onClick={() => ctrl.listenNow()}>
              {t.listenAgain}
            </Button>
          )}
          {v.listen && <ListenStrip key={v.listen.id} l={v.listen} />}
          <Caption text={v.caption} />
          <div className={`controls ${v.awaitNext ? 'with-continue' : ''}`}>
            {/* 0.68.1 (owner): Continue sits in the bottom bar itself, above Repeat / Skip — the sticky bar can no
                longer cover it, nor it the bar's buttons. */}
            {v.awaitNext && (
              <Button size="lg" variant="primary" className="ctl-continue" onClick={() => ctrl.next()} data-continue="1" data-await-next="1" autoFocus>
                {lang === 'he' ? 'המשך' : 'Continue'}
              </Button>
            )}
            <Button size="md" variant="tonal" className="lesson-ctl" icon={<CtlIcon k="repeat" />} onClick={() => ctrl.repeat()} disabled={!!q.once && !v.awaitNext} data-once={q.once ? '1' : undefined}>
              {t.repeat}
            </Button>
            <Button size="md" variant="tonal" className="lesson-ctl" icon={<CtlIcon k="skip" />} onClick={() => ctrl.skip()}>
              {t.skip}
            </Button>
            {/* 0.89 (one screen): the teacher's hint sits in the bottom bar, not in a row of its own. */}
            {hintAllowed && !answered && !v.awaitNext && v.session.records[v.index]?.outcome === 'pending' && (
              <Button size="md" variant="tonal" className="lesson-ctl ctl-ai-hint" icon={<CtlIcon k="hint" />} onClick={() => openAi('hint', 'hint')} data-ai-hint="1" aria-label={lang === 'he' ? 'רמז מהמורה' : 'Hint from the teacher'}>
                <span className="ctl-label">{lang === 'he' ? 'רמז' : 'Hint'}</span>
              </Button>
            )}
            {/* SPEC-LESSONS-PASS R4 / R5: the one lesson link (was "Recap"); pauses the question, resumes on close */}
            {refresher && !lesson.noAids && <LessonLink target={refresher} lang={lang} onOpen={() => ctrl.pause()} onClose={() => void ctrl.resume()} />}
            {isStaircase && placementSkill && (
              <Button
                size="md"
                variant="tonal"
                className="lesson-ctl skip-section"
                icon={<CtlIcon k="skip" />}
                onClick={() => {
                  ctrl.updateLesson({ placementSkipped: [...(v.session.lesson.placementSkipped ?? []), placementSkill] });
                  ctrl.skip();
                }}
              >
                {t.skipSection}
              </Button>
            )}
          </div>
        </section>
      )}
      {v.stage === 'question' && (
        <LessonAside
          lang={lang}
          index={v.index}
          total={v.total}
          answered={v.session.records.filter((r) => r.attempts.length > 0).length}
          firstTry={v.session.records.filter((r) => r.outcome === 'correct').length}
          title={'topic' in q && typeof q.topic === 'string' && TOPIC_GEN[q.topic] ? TOPIC_GEN[q.topic].title[lang] : lang === 'he' ? 'תרגיל' : 'Exercise'}
        />
      )}
    </main>
  );
}

function IntroCardView({ card, state, t, lang, nm }: { card: IntroCard; state: string; t: Strings; lang: 'he' | 'en'; nm: Naming }) {
  switch (card.kind) {
    case 'explain':
      return (
        <div className={`intro-card wide ${state}`}>
          <span className="intro-key">{card.topic === 'melodic-minor' ? '♭3 · 6 · 7' : card.topic === 'swing-lick' ? '♪ ♪' : '♪'}</span>
          <span className="step-row" dir="ltr">
            {card.steps.map((d, i) => (
              <span key={i} className={`step-coin d${d.replace(/\D/g, '')}`}>
                {d}
              </span>
            ))}
          </span>
        </div>
      );
    case 'key-degree':
      return (
        <div className={`intro-card ${state} deg-${card.degree}`}>
          <span className="intro-key">
            <Note>{displayNote(card.key, nm, lang)}</Note> {t.major}
          </span>
          <span className="intro-coin">
            <Note>{displayNote(card.note, nm, lang)}</Note>
          </span>
          <span className="intro-deg">
            <b>{card.degree}</b> {t.degreeLabel[card.degree]}
          </span>
        </div>
      );
    case 'degrees':
      return (
        <div className={`intro-card wide ${state}`}>
          <span className="intro-key">
            <Note>{displayNote(card.key, nm, lang)}</Note> {t.major}
          </span>
          <span className="step-row">
            {card.degrees.map((d) => (
              <span key={d} className={`step-coin d${d}`}>
                {d}
              </span>
            ))}
          </span>
        </div>
      );
    case 'quality':
      return (
        <div className={`intro-card ${state} q-${card.quality}`}>
          <span className="intro-key">{card.quality === 'maj' ? t.majorWord : t.minorWord}</span>
          <span className="intro-coin big-glyph">
            <Glyph kind="chords" color={card.quality === 'maj' ? DOMAIN_COLOR.play : DOMAIN_COLOR.harmony} size={56} />
          </span>
          <span className="intro-deg">{card.quality === 'maj' ? t.brightWord : t.darkWord}</span>
        </div>
      );
    case 'cadence':
      return (
        <div className={`intro-card ${state} c-${card.ending}`}>
          <span className="intro-key" dir="ltr">
            {card.ending === 'resolved' ? 'V → I' : '… → V'}
          </span>
          <span className="intro-coin big-glyph">{card.ending === 'resolved' ? '⌂' : '?'}</span>
          <span className="intro-deg">{card.ending === 'resolved' ? t.resolvedWord : t.openWord}</span>
        </div>
      );
    case 'interval':
      return (
        <div className={`intro-card ${state} iv-${card.name}`}>
          <span className="intro-key">{{ M3: t.ivThird, P5: t.ivFifth, P8: t.ivOctave }[card.name]}</span>
          <span className="intro-coin big-glyph">{{ M3: '3', P5: '5', P8: '8' }[card.name]}</span>
          <span className="intro-deg">♪ → ♪</span>
        </div>
      );
    case 'inversion': {
      const root = displayNote(card.root, nm, lang);
      const label = card.bass === 'root' ? root : `${root}/${displayNote({ letter: (['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const)[('CDEFGAB'.indexOf(card.root.letter) + (card.bass === 'third' ? 2 : 4)) % 7], acc: 0 }, nm, lang)}`;
      return (
        <div className={`intro-card ${state}`}>
          <span className="intro-key">{{ root: t.bassRoot, third: t.bassThird, fifth: t.bassFifth }[card.bass]}</span>
          <span className="intro-coin big-glyph">
            <Note>{label}</Note>
          </span>
          <span className="intro-deg">{t.bassWord}</span>
        </div>
      );
    }
    case 'seventh':
      return (
        <div className={`intro-card ${state}`}>
          <span className="intro-key">{choiceLabel({ kind: 'seventh' } as Question, card.quality, lang).small}</span>
          <span className="intro-coin big-glyph">{{ maj7: 'Δ7', '7': '7', m7: 'ii–V–I', m7b5: 'ø7' }[card.quality]}</span>
          <span className="intro-deg">{card.quality === 'm7' ? 'm7 → 7 → Δ7' : ''}</span>
        </div>
      );
    case 'song':
      return (
        <div className={`intro-card wide ${state}`}>
          <span className="intro-key">♪</span>
          <span className="step-row">
            {[1, 1, 5, 5, 6, 6, 5].map((d, i) => (
              <span key={i} className={`step-coin d${d}`}>
                {d}
              </span>
            ))}
          </span>
        </div>
      );
    case 'rhythm':
      return (
        <div className={`intro-card wide ${state}`}>
          <RhythmScore rhythm={rhythmFromKey(card.rhythm)} label={describeRhythm(rhythmFromKey(card.rhythm), 'names', lang)} />
          <span className="intro-deg" dir="auto">
            {describeRhythm(rhythmFromKey(card.rhythm), 'names', lang)}
          </span>
        </div>
      );
    case 'sing':
      return (
        <div className={`intro-card wide ${state}`}>
          <span className="intro-key">
            <Note>{displayNote(card.key, nm, lang)}</Note> {t.major}
          </span>
          <span className="step-row" dir="ltr">
            <span className="step-coin d1">1</span>
            <span className="arrow" aria-hidden="true">
              ⟶
            </span>
            <span className="step-coin d5">5</span>
          </span>
        </div>
      );
  }
}

/** Find my level: which topics are done, which one is now, which remain. */
function TopicStrip({ v, t }: { v: LessonView; t: Strings }) {
  // One scrolling row (one-screen fit, 0.41): keep the current skill in view.
  const stripRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = stripRef.current;
    const now = box?.querySelector<HTMLElement>('.ts.now');
    if (box && now) box.scrollLeft += now.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - now.offsetWidth) / 2;
  });
  const qs = v.session.lesson.questions;
  const lesson = v.session.lesson;
  // Find my level 2.0: every skill it will measure, done / now / left by the current skill.
  if (lesson.id === 'placement' && lesson.version >= 3) {
    const order = lessonSections(lesson);
    const skipped = lesson.placementSkipped ?? [];
    const cur = /^p:([a-z-]+):/.exec(qs[v.index]?.id ?? '')?.[1] as SkillId | undefined;
    const ci = cur ? order.indexOf(cur) : -1;
    const done = v.stage === 'complete' ? order.length : ci;
    const plan = earTestPlan(v.session);
    return (
      <div className="topic-strip" ref={stripRef} aria-label={`${t.topicsLeft}: ${order.length - Math.max(0, done)}`}>
        <ol>
          {order.map((k, i) => {
            const sp = plan.skills.find((p) => p.skill === k);
            // Placement 3.0: a skill inferred from its area's answers is not asked ("≈ from your … answers").
            const st = sp?.role === 'derived' ? 'derived' : skipped.includes(k) && i <= Math.max(ci, done - 1) ? 'skipped' : k === cur && v.stage !== 'complete' ? 'now' : sp?.done && (sp.asked > 0 || v.stage === 'complete') ? 'done' : 'left';
            return (
              <li key={k} className={`ts ${st}`} data-skill={k} title={st === 'derived' ? (langOf(t) === 'he' ? 'משוער מהתשובות בתחום' : 'estimated from your answers in this area') : undefined}>
                {st === 'done' ? '✓ ' : st === 'skipped' ? <><Icon k="skip" size={12} />{' '}</> : st === 'derived' ? '≈ ' : ''}
                {t.skillNames[k]}
                {st === 'skipped' && <span className="sr-only"> · {t.skippedSection}</span>}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }
  const order: SkillId[] = [];
  qs.forEach((q) => {
    const k = questionSkill(q);
    if (!order.includes(k)) order.push(k);
  });
  const cur = qs[v.index] ? questionSkill(qs[v.index]) : null;
  const state = (k: SkillId) => {
    const idx = qs.map((q, i) => (questionSkill(q) === k ? i : -1)).filter((i) => i >= 0);
    if (idx.every((i) => v.session.records[i].outcome !== 'pending')) return 'done';
    return k === cur && v.stage === 'question' ? 'now' : 'left';
  };
  const left = order.filter((k) => state(k) !== 'done').length;
  return (
    <div className="topic-strip" aria-label={`${t.topicsLeft}: ${left}`}>
      <ol>
        {order.map((k) => (
          <li key={k} className={`ts ${state(k)}`} data-skill={k}>
            {state(k) === 'done' ? '✓ ' : ''}
            {t.skillNames[k]}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Rounds({ v, t }: { v: LessonView; t: Strings }) {
  // One question (the weekly puzzle): no progress bar at all — a lone pill only looked like a stray white bar.
  if (v.session.records.length <= 1) return <span className="rounds-spacer" aria-hidden="true" />;
  // Long sessions (Find my level's staircase): a counter instead of one pill per question.
  if (v.session.records.length > 12)
    return (
      <p className="rounds-count" dir="ltr" aria-label={`${t.round} ${v.index + 1}`}>
        #{v.index + 1}
      </p>
    );
  return (
    <ol className="rounds" aria-label={`${t.round} ${v.index + 1} ${t.of} ${v.total}`}>
      {v.session.records.map((r, i) => (
        <li
          key={i}
          className={`round-dot ${r.outcome} ${i === v.index && v.stage === 'question' ? 'current' : ''}`}
          aria-label={`${t.round} ${i + 1}: ${r.outcome}`}
        />
      ))}
    </ol>
  );
}

function Orb({ v, label }: { v: LessonView; label: string }) {
  const [active, setActive] = useState(false);
  const q = v.question;
  const target = q.kind === 'degree' ? q.targetMidi : -1;
  useEffect(() => piano.onNotes((a) => setActive(target >= 0 ? a.includes(target) && a.length === 1 : a.length > 0)), [target]);
  const fb = v.feedback?.kind;
  // 0.61 (SPEC-REDESIGN): Toni listens while it sounds and reacts to the answer; the orb is a tilted note head.
  const toni: ToniState = fb === 'correct' || fb === 'correct-retry' ? 'correct' : fb === 'reveal' ? 'wrong' : fb === 'retry' ? 'close' : active ? 'listen' : 'idle';
  return (
    <div className="orb-row">
      <Toni state={toni} size={84} />
      <div className={`orb ${active ? 'sounding' : ''} ${fb ?? ''}`}>
        <span dir="ltr">{label}</span>
      </div>
    </div>
  );
}

/** Live singing tuner: needle shows cents from the target (octave-folded), green zone = ±35 cents. */
function Tuner({ v }: { v: LessonView }) {
  const live = v.singLive;
  const sung = v.feedback?.sung;
  const cents = live?.cents ?? sung?.cents ?? null;
  const clamped = cents === null ? 0 : Math.max(-100, Math.min(100, cents));
  const angle = (clamped / 100) * 60;
  const inTune = cents !== null && Math.abs(cents) <= 35;
  const q = v.question;
  return (
    <div
      className={`tuner ${v.mic !== 'off' ? 'live' : ''} ${inTune ? 'in-tune' : ''}`}
      role="img"
      aria-label={cents === null ? 'tuner' : `${Math.round(cents)} cents`}
    >
      <svg viewBox="0 0 200 120" aria-hidden="true">
        <path d="M20 110 A80 80 0 0 1 180 110" className="arc-bg" />
        <path d={arc(-21, 21)} className="arc-good" />
        {[-100, -50, 0, 50, 100].map((c) => {
          const a = ((c / 100) * 60 - 90) * (Math.PI / 180);
          return (
            <line key={c} x1={100 + 66 * Math.cos(a)} y1={110 + 66 * Math.sin(a)} x2={100 + 94 * Math.cos(a)} y2={110 + 94 * Math.sin(a)} className="tick" />
          );
        })}
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: '100px 110px' }} className={`needle ${cents === null ? 'idle' : ''}`}>
          <line x1="100" y1="110" x2="100" y2="36" />
          <circle cx="100" cy="110" r="9" />
        </g>
      </svg>
      <div className="tuner-target">
        <span className="tuner-deg">{q.kind === 'sing' ? q.degree : ''}</span>
        <span className="tuner-cents" dir="ltr">
          {cents === null ? '—' : `${cents > 0 ? '+' : ''}${Math.round(cents)}¢`}
        </span>
      </div>
    </div>
  );
}

function arc(fromDeg: number, toDeg: number) {
  const p = (d: number) => {
    const a = (d - 90) * (Math.PI / 180);
    return `${100 + 80 * Math.cos(a)} ${110 + 80 * Math.sin(a)}`;
  };
  return `M${p(fromDeg)} A80 80 0 0 1 ${p(toDeg)}`;
}

/** A note answer played on the course instrument: the shared note surface (keys / neck / staff, MIDI, microphone) — a sung answer in the Voice course. */
function PlayAnswer({ q, settings, lang, disabled, result, onAnswer }: { q: Question; settings: Settings; lang: 'he' | 'en'; disabled: boolean; result: string | null; onAnswer: (a: Answer) => void }) {
  const pq = useMemo(() => playSurfaceQuestion(q), [q]);
  if (!pq) return null;
  // a kit's pads are not notes: the drums course answers a note on the on-screen keys
  const s = courseInstrumentKind(settings.activeCourse) === 'kit' ? { ...settings, midiInput: false } : settings;
  return (
    <PlaceSurfaceView
      q={pq}
      settings={s}
      lang={lang}
      disabled={disabled}
      result={result}
      sung={playVerb(settings.activeCourse) === 'sing'}
      onSubmit={(key) => {
        const a = answerFromPlaceKey(q, key);
        if (a !== null) onAnswer(a);
      }}
    />
  );
}

function Listening({ v, t, hint, quiet }: { v: LessonView; t: Strings; hint: string; quiet?: boolean }) {
  if (quiet || v.mode !== 'voice' || v.needsListenTap) return <p className="hint">{hint}</p>;
  const state = v.mic;
  const label =
    state === 'capturing' || state === 'speech'
      ? v.question.kind === 'sing'
        ? t.singing
        : t.listening
      : state === 'opening'
        ? t.waitingMic
        : v.phase === 'playback'
          ? t.playing
          : '';
  return (
    <div className={`listen mic-${state}`} aria-live="polite">
      <span className="listen-ring" aria-hidden="true">
        <MicIcon />
      </span>
      <span className="listen-text">
        <b>{label || ' '}</b>
        <small>{v.interim ? `“${v.interim}”` : hint}</small>
      </span>
    </div>
  );
}

function PlayTri() {
  return <Icon k="play" size={12} />;
}

/**
 * Slice 7 (COURSE-FEEDBACK-UI §4.6): after a miss, "Yours ▶" / "Right ▶" replay the real thing through the question's
 * own sound, with the why as a sound (replayPair). The keyboard lights each as it plays (the item is answered, so the
 * note views are live). No "Yours" when the given answer can't be played as what the player did.
 */
function ReplayChips({ q, given, lang, onPlay }: { q: Question; given: unknown; lang: 'he' | 'en'; onPlay: (s: Stimulus[]) => number }) {
  const pair = useMemo(() => replayPair(q, given as never) ?? (explainStimulus(q).length ? { yours: null, right: explainStimulus(q) } : null), [q, given]);
  const [playing, setPlaying] = useState<'yours' | 'right' | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (!pair) return null;
  const play = (side: 'yours' | 'right') => {
    const st = side === 'yours' ? pair.yours : pair.right;
    if (!st) return;
    const sec = onPlay(st);
    window.clearTimeout(timer.current);
    setPlaying(side);
    timer.current = window.setTimeout(() => setPlaying(null), Math.max(400, sec * 1000 + 150));
  };
  return (
    <div className="fb-actions replay-pair" data-await-next="1" data-replay-playing={playing ?? ''}>
      {pair.yours && (
        <Chip on={playing === 'yours'} onClick={() => play('yours')} data-replay="yours">
          {lang === 'he' ? 'שלכם' : 'Yours'} <PlayTri />
        </Chip>
      )}
      <Chip on={playing === 'right'} onClick={() => play('right')} data-replay="right">
        {lang === 'he' ? 'הנכון' : 'Right'} <PlayTri />
      </Chip>
    </div>
  );
}

/** After an answer the buttons show it (0.50.2): yours red when wrong, the right one green once it is revealed or got. */
function markOf(v: LessonView, c: unknown): 'right' | 'wrong' | null {
  const f = v.feedback;
  if (!f) return null;
  const same = (a: unknown) => a !== undefined && String(a) === String(c);
  if ((f.kind === 'correct' || f.kind === 'correct-retry' || f.kind === 'reveal') && same(f.answer)) return 'right';
  if ((f.kind === 'retry' || f.kind === 'reveal') && same(f.given)) return 'wrong';
  return null;
}

function FeedbackBanner({ v, t, lang, settings, onExplain }: { v: LessonView; t: Strings; lang: 'he' | 'en'; settings: Settings; onExplain?: () => void }) {
  const f = v.feedback;
  const fk = f?.kind;
  // 0.61 (owner 2026-11-09): one line of feedback; on a wrong answer the detail opens from "Why?".
  const [why, setWhy] = useState(false);
  useEffect(() => setWhy(false), [v.index, fk]);
  useEffect(() => {
    if (fk === 'correct' || fk === 'correct-retry') buzz('good');
    else if (fk === 'retry' || fk === 'reveal') buzz('bad');
  }, [fk, v.index]);
  if (!f) return <div className="feedback empty" aria-live="polite" />;
  const q = v.question;
  const nmFb = namingFor(settings.naming, lang);
  // Rapid-fire (content.isRapidFire): the flash only — the mark, and the right note when it was missed; no sentence, no
  // Why?, no Continue: the next note comes at once and the summary is the debrief's.
  if (f.rapid) {
    const rt = feedbackTone(f.kind);
    const missed = f.kind === 'reveal' && f.answer !== undefined ? feedbackAnswerText(q, f.answer, lang, nmFb) : '';
    return (
      <div className={`feedback rapid ${f.kind}`} data-fb={rt ?? undefined} data-rapid="1" aria-live="polite" aria-label={rt === 'right' ? t.correct : t.notQuite}>
        {rt && <FeedbackMark tone={rt} size={18} />}
        {missed && <b dir="ltr">{missed}</b>}
      </div>
    );
  }
  // never a raw MIDI number ("It was: 77", 2026-12-08): one shared formatter (game/content.ts)
  const ansText = f.answer !== undefined ? feedbackAnswerText(q, f.answer, lang, nmFb) : '';
  const sungText = !f.sung
    ? ''
    : { accurate: t.singAccurate, sharp: t.singSharp, flat: t.singFlat, wrong: t.singWrong, unclear: t.unclear }[f.sung.status];
  // A performed answer (tapping, playing) is graded 'accurate' / 'wrong' — that word is not an answer to show
  // (0.66, owner: a miss said "It was: accurate").
  const performed = f.answer === 'accurate' || f.answer === 'wrong';
  let text: string;
  switch (f.kind) {
    case 'correct':
    case 'correct-retry':
      // Ear (engine/sungRule.ts): a counted note a little off is the right note; the cents are the information line.
      text = f.sung ? (!singsIn(settings.activeCourse) && (f.sung.status === 'sharp' || f.sung.status === 'flat') ? t.singCounted : sungText) : performed ? t.correct : `${t.correct} ${ansText}`;
      break;
    case 'retry':
      // Grid dictation: one line — the parts right so far (the fix-it pass opens on the grid).
      text = f.sung ? sungText : q.kind === 'grid' && f.given !== undefined ? gridLine(q, String(f.given), lang) : t.notQuite;
      break;
    case 'reveal':
      text = q.kind === 'grid' && f.given !== undefined ? gridLine(q, String(f.given), lang) : q.kind === 'sing' ? t.listenToTarget : performed ? (q.kind === 'rhythm-read' ? (lang === 'he' ? 'לא בדיוק בזמן' : 'Not quite in time') : t.notQuite) : `${t.revealed}: ${ansText}`;
      break;
    case 'skipped':
      text = t.skipped;
      break;
    case 'silence':
      text = t.silence;
      break;
    default:
      text = t.unclear;
  }
  const bad = f.kind === 'retry' || f.kind === 'reveal';
  const detail = (
    <>
      {f.coach && <span className="coach-line">{f.coach}</span>}
      {f.sung && f.sung.cents !== null && (
        <small dir="ltr">
          {f.sung.cents > 0 ? '+' : ''}
          {f.sung.cents}¢
        </small>
      )}
      {(f.kind === 'correct' || f.kind === 'correct-retry' || f.kind === 'reveal' || f.kind === 'retry') && <AnswerChips f={f} t={t} goalMs={goalFor(v)} />}
      {f.readHits && <ReadStrip hits={f.readHits} extra={f.readExtra ?? 0} t={t} />}
      {v.heard && (f.kind === 'unclear' || f.kind === 'ambiguous' || f.kind === 'retry') && !f.sung && (
        <small>
          {t.heard}: “{v.heard}”
        </small>
      )}
    </>
  );
  const hasDetail = !!(f.coach || f.readHits || (f.sung && f.sung.cents !== null) || v.heard || f.timeMs != null);
  // Zoom-out D #9: one tone per state (the --fb-* tokens, src/feedback.css), always with its shape; a sung note just off pitch is "almost".
  const tone = feedbackTone(f.kind, f.sung?.status);
  return (
    <div className={`feedback ${f.kind} ${bad ? 'is-bad' : ''}`} data-fb={tone ?? undefined} aria-live="assertive">
      {(f.kind === 'correct' || f.kind === 'correct-retry') && (f.xp ?? 0) > 0 && (
        <span className="xp-fly" dir="ltr" aria-hidden="true" key={`xp${v.index}`}>
          +{f.xp} XP
        </span>
      )}
      <div className="fb-line">
        {tone && <FeedbackMark tone={tone} />}
        <b>
          {q.kind === 'grid' && text.includes(' · ')
            ? // the grid's parts ("Roots ✓ · quality 5/8 · bass 4/8"): a wrap falls between parts, never inside one
              text.split(' · ').map((part, i) => (
                <span key={i}>
                  {i > 0 ? ' · ' : ''}
                  <span className="fb-part">{part}</span>
                </span>
              ))
            : text}
        </b>
        {bad && hasDetail && (
          <Button size="sm" variant="tonal" className="why-btn" aria-expanded={why} onClick={() => setWhy((w) => !w)} data-why="1">
            {lang === 'he' ? 'למה?' : 'Why?'}
            <Icon k={why ? 'up' : 'down'} size={12} />
          </Button>
        )}
      </div>
      {(!bad || why) && <div className={`fb-detail ${bad ? 'open' : ''}`}>{detail}</div>}
      {bad && onExplain && !performed && q.kind !== 'sing' && (
        <Button size="sm" variant="ghost" className="ai-link" onClick={onExplain} data-ai-explain="1">
          {lang === 'he' ? 'עוד הסבר' : 'Explain more'}
        </Button>
      )}
    </div>
  );
}

/** "N in a row" (0.64, owner): after 3, 5, 10, 15 … right first-try answers in a row, Toni pops up for a moment. */
function InARow({ records, lang }: { records: { outcome: string; attempts: unknown[] }[]; lang: 'he' | 'en' }) {
  let run = 0;
  for (const r of records) {
    if (!r.attempts.length) continue;
    run = r.outcome === 'correct' ? run + 1 : 0;
  }
  const [shown, setShown] = useState<number | null>(null);
  const seen = useRef(0);
  useEffect(() => {
    if (run > seen.current && (run === 3 || run === 5 || (run >= 10 && run % 5 === 0))) {
      setShown(run);
      const id = setTimeout(() => setShown(null), 1800);
      seen.current = run;
      return () => clearTimeout(id);
    }
    if (run < seen.current) seen.current = run;
  }, [run]);
  if (shown === null) return null;
  const he = lang === 'he';
  const line = shown >= 10 ? (he ? 'לא עוצרים!' : 'Unstoppable!') : shown >= 5 ? (he ? 'כל הכבוד!' : 'Great job!') : he ? 'יפה מאוד!' : 'Nice!';
  return (
    <div className="in-a-row" role="status" aria-live="polite" data-in-a-row={shown}>
      <Toni state="streak" size={64} />
      <span>
        <b>{he ? `${shown} ברצף` : `${shown} in a row`}</b>
        <small>{line}</small>
      </span>
    </div>
  );
}

function Caption({ text }: { text: string | null }) {
  // 0.64 (owner): in reading mode (the default) the line types itself out with a soft pop per word.
  // 0.65: while the Kokoro voice speaks an English line, the text types at the voice's pace and without the pop.
  const { speaking, msPerWord } = useNarration(text && /[a-z]/i.test(text) ? 'en' : 'he', text);
  return (
    <p className="caption" aria-live="polite">
      {text && !SIMULATED ? <TypedText key={text} text={text} sound={!speaking} msPerWord={speaking ? (msPerWord ?? 220) : 90} /> : (text ?? ' ')}
    </p>
  );
}

/** Build an ordered degree answer by tapping 1–7, then submit. */
/** Note names in the key, tapped in order (matrix #2 / #6 sequences). */
function NameKeypad({ t, length, keys, lang, nm, disabled, onSubmit }: { t: Strings; length: number; keys: string[]; lang: 'he' | 'en'; nm: Naming; disabled: boolean; onSubmit: (a: string) => void }) {
  const [seq, setSeq] = useState<string[]>([]);
  const show = (k: string) => {
    const p = pcFromKey(k);
    return p ? displayNote(p, nm, lang) : k;
  };
  return (
    <div className="seq-pad">
      <div className="seq-slots" dir="ltr" aria-live="polite">
        {Array.from({ length }).map((_, i) => (
          <span key={i} className={`slot ${seq[i] ? 'filled' : ''}`}>
            {seq[i] ? show(seq[i]) : ''}
          </span>
        ))}
      </div>
      <div className="seq-digits" dir="ltr">
        {keys.map((k) => (
          <Tap key={k} className="seq-key" disabled={disabled || seq.length >= length} onClick={() => setSeq((s) => [...s, k])} data-note={k}>
            {show(k)}
          </Tap>
        ))}
      </div>
      <div className="row center">
        <Button size="md" variant="tonal" icon={<Icon k="backspace" />} disabled={!seq.length} onClick={() => setSeq((s) => s.slice(0, -1))}>
          {t.backspace}
        </Button>
        <Button
          size="md"
          variant="primary"
          disabled={disabled || seq.length !== length}
          onClick={() => {
            onSubmit(seq.join('.'));
            setSeq([]);
          }}
        >
          {t.submit}
        </Button>
      </div>
    </div>
  );
}

function SeqKeypad({ t, length, disabled, onSubmit }: { t: Strings; length: number; disabled: boolean; onSubmit: (a: string) => void }) {
  const [seq, setSeq] = useState<number[]>([]);
  return (
    <div className="seq-pad">
      <div className="seq-slots" dir="ltr" aria-live="polite">
        {Array.from({ length }).map((_, i) => (
          <span key={i} className={`slot ${seq[i] ? 'filled' : ''}`}>
            {seq[i] ?? ''}
          </span>
        ))}
      </div>
      <div className="seq-digits" dir="ltr">
        {[1, 2, 3, 4, 5, 6, 7].map((d) => (
          <Tap key={d} className="seq-key" disabled={disabled || seq.length >= length} onClick={() => setSeq((s) => [...s, d])} data-degree={d}>
            {d}
          </Tap>
        ))}
      </div>
      <div className="row center">
        <Button size="md" variant="tonal" icon={<Icon k="backspace" />} disabled={!seq.length} onClick={() => setSeq((s) => s.slice(0, -1))}>
          {t.backspace}
        </Button>
        <Button
          size="md"
          variant="primary"
          disabled={disabled || seq.length !== length}
          onClick={() => {
            onSubmit(seq.join('-'));
            setSeq([]);
          }}
        >
          {t.submit}
        </Button>
      </div>
    </div>
  );
}

/** Accuracy / time / attempts / XP chips after an answer (spec J.7). */
/** The pace goal (ms) for the current question in the current input mode, or null when pace doesn't count. */
function goalFor(v: LessonView): number | null {
  const p = v.session.pace;
  if (!p?.on) return null;
  const q = v.question;
  if (q.kind === 'rhythm-read') return null;
  const sing = q.kind === 'sing' || q.kind === 'sing-seq' || q.kind === 'sing-run';
  const m = sing ? 'sing' : v.mode === 'voice' && !v.needsListenTap ? 'voice' : 'buttons';
  return paceTarget(q, m, p.profile);
}

/** A bar that drains over your pace goal while the answer is open (first try only): time you can see. */
function PaceBar({ v, t }: { v: LessonView; t: Strings }) {
  const goal = goalFor(v);
  const rec = v.session.records[v.index];
  if (goal === null || !rec || rec.attempts.length > 0 || rec.outcome !== 'pending') return <div className="pace-bar idle" aria-hidden="true" />;
  const live = v.phase === 'listening';
  return (
    <div className={`pace-bar ${live ? 'live' : 'idle'}`} title={`${t.paceGoal}: ${(goal / 1000).toFixed(1)}s`} data-goal={goal} aria-hidden="true">
      <i key={`${v.index}-${v.session.turn}-${live}`} style={{ ['--goal' as string]: `${goal}ms` }} />
      <span dir="ltr"><Icon k="bolt" /> {(goal / 1000).toFixed(1)}s</span>
    </div>
  );
}

function AnswerChips({ f, t, goalMs }: { f: NonNullable<LessonView['feedback']>; t: Strings; goalMs: number | null }) {
  const band = goalMs !== null && (f.attempt ?? 1) === 1 ? paceBand(f.timeMs, goalMs) : null;
  const fast = band === 'fast';
  return (
    <div className="answer-chips" dir="ltr">
      {f.accuracy !== undefined && f.accuracy > 0 && f.accuracy < 1 && <span className="chip-mini">{Math.round(f.accuracy * 100)}%</span>}
      {f.timeMs != null && (
        <span className={`chip-mini pace-${band ?? 'none'} ${fast ? 'good' : ''}`} title={fast ? t.paceFast : t.responseTime} data-pace={band ?? ''}>
          {fast ? <Icon k="bolt" /> : <Icon k="clock" />} {(f.timeMs / 1000).toFixed(1)}s{goalMs !== null && !fast && band && <small> / {(goalMs / 1000).toFixed(1)}s</small>}
        </span>
      )}
      {(f.attempt ?? 1) > 1 && <span className="chip-mini">×{f.attempt}</span>}
      {(f.kind === 'correct' || f.kind === 'correct-retry' || f.kind === 'reveal') && (f.xp ?? 0) > 0 && <span className="chip-mini xp">+{f.xp} XP</span>}
    </div>
  );
}

/** Degrees to sing, then a per-note result strip (spec H #3). */
/** A run as a contour of dots (height = pitch); after an attempt each dot shows its status (spec K.3). */
function RunTargets({ offsets, notes, caption, contour = true }: { offsets: number[]; notes?: string[]; caption?: string | null; contour?: boolean }) {
  const lo = Math.min(...offsets);
  const hi = Math.max(...offsets);
  const mark: Record<string, string> = { ok: '✓', sharp: '↑', flat: '↓', smeared: '~', wrong: '✗', missed: '·' };
  return (
    <div className="run-targets">
      {contour && <ol className="run-contour" dir="ltr" aria-label="run contour">
        {offsets.map((o, i) => (
          <li key={i} className={`run-dot ${notes?.[i] ?? ''}`} style={{ ['--h' as string]: hi === lo ? 0.5 : (o - lo) / (hi - lo) }}>
            {notes && <small>{mark[notes[i]] ?? '·'}</small>}
          </li>
        ))}
      </ol>}
      {notes && caption && (
        <p className="run-summary" dir="auto">
          {caption}
        </p>
      )}
    </div>
  );
}

const NO_FRAMES: readonly SungFrame[] = [];
/**
 * SPEC-SUNG-TIME §4.6: a lesson's timed sung line on the staff (sing-seq on a grid, sing-run). The take's frames grow
 * in place in the controller's view; the marks come with the graded take.
 */
function LessonSungStaff({ q, v, settings, hide, onReady }: { q: SingSeqQuestion | SingRunQuestion; v: LessonView; settings: Settings; hide: boolean; onReady: () => void }) {
  const pulse = useMemo(() => seqPulse(q), [q]);
  const line = v.singLine && v.singLine.qid === q.id ? v.singLine : null;
  const frames = useMemo(() => (line ? () => line.frames : () => NO_FRAMES), [line]);
  const zero = useMemo(() => (line ? () => line.zero : () => null), [line]);
  if (!pulse) return null;
  return (
    <SungStaff
      targets={q.midis}
      pulse={pulse}
      run={q.kind === 'sing-run'}
      frames={frames}
      zero={zero}
      clockZero={v.singPulse?.zero ?? null}
      pass={line?.pass ?? 60}
      // a retry keeps the notes hidden: its marks would point at them
      marks={hide ? undefined : line?.marks ?? undefined}
      hideNotes={hide}
      range={settings.voiceRange}
      meter={!!v.singPulse}
      lang={settings.uiLang}
      // SPEC-EAR-SUNG-CHORD §3.2.3–3.2.4: a take runs from the mic opening (count-in included) to its end; the drawn
      // staff tells the controller, which waits for it (≤ 1.5 s) before the stimulus
      live={v.mic !== 'off'}
      onReady={onReady}
    />
  );
}

/** Build-a-bar dictation (spec G.6): tap rhythm blocks into the bar(s), then Done. */
function RhythmBuilder({ q, lang, t, disabled, onSubmit }: { q: Extract<Question, { kind: 'rhythm-dict' }>; lang: 'he' | 'en'; t: Strings; disabled: boolean; onSubmit: (a: string) => void }) {
  const [cells, setCells] = useState<CellId[]>([]);
  const meter = meterOf(q.rhythm);
  const need = totalBeats(q.rhythm);
  const built: Rhythm = { ...q.rhythm, cells };
  const have = totalBeats(built);
  const palette = buildPalette(q.level, meter);
  const full = Math.abs(have - need) < 1e-9;
  return (
    <div className="rhythm-builder">
      <div className="builder-bar" data-beats={have} data-need={need}>
        {cells.length ? <RhythmScore rhythm={{ ...built, bars: Math.max(1, Math.ceil(have / built.beatsPerBar - 1e-9)) }} label={describeRhythm(built, 'names', lang)} compact /> : <p className="field-hint">{t.buildHint}</p>}
        <span className="builder-count" dir="ltr">
          {Math.round(have * 2) / 2}/{need}
        </span>
      </div>
      <div className="builder-palette">
        {palette.map((c) => (
          <Tap
            key={c}
            className="block-btn"
            data-cell={c}
            disabled={disabled || have + CELLS[c].beats > need + 1e-9}
            onClick={() => setCells((xs) => [...xs, c])}
            aria-label={describeRhythm({ ...q.rhythm, cells: [c], bars: 1 }, 'names', lang).replace(/^[^:]*: /, '')}
          >
            <RhythmScore rhythm={{ ...q.rhythm, cells: [c], bars: 1 }} label="" compact bare />
          </Tap>
        ))}
      </div>
      <div className="controls">
        <Button size="md" variant="tonal" icon={<Icon k="backspace" />} disabled={!cells.length} onClick={() => setCells((xs) => xs.slice(0, -1))}>
          {t.undo}
        </Button>
        <Button size="md" variant="primary" disabled={disabled || !full} onClick={() => onSubmit(sameRhythm(built, q.rhythm) ? q.answer : rhythmKey(built))}>
          {t.done}
        </Button>
      </div>
    </div>
  );
}

function SeqTargets({ degrees, notes }: { degrees: number[]; notes?: string[] }) {
  return (
    <ol className="seq-targets" dir="ltr" aria-label="degrees to sing">
      {degrees.map((d, i) => (
        <li key={i} className={`seq-target ${notes?.[i] ?? ''}`}>
          <b>{d}</b>
          {notes && <small>{notes[i] === 'ok' ? '✓' : notes[i] === 'wrong' ? '✗' : '·'}</small>}
        </li>
      ))}
    </ol>
  );
}

/** What to perform (notation or words), the metronome light and a big tap pad. */
/** One time engine (owner 2026-12-09): a rhythm-read click that isn't full says so in one line (clicks.ts readClick →
 *  timeline clickNotice), before the take and through the count-in — structural, whatever the item's prompt says. */
function ReadClickNotice({ q, v, lang }: { q: Extract<Question, { kind: 'rhythm-read' }>; v: LessonView; lang: 'he' | 'en' }) {
  const n = clickNotice(readClick(q));
  if (!n || v.feedback || (v.readStartPerf && !v.beat?.count)) return null;
  return (
    <p className="click-notice" data-click-notice="read" dir="auto">
      {n[lang]}
    </p>
  );
}

function ReadPrompt({ q, v, lang, onTap, onRelease, t, onLane }: { q: Extract<Question, { kind: 'rhythm-read' }>; v: LessonView; lang: 'he' | 'en'; onTap: (ms: number) => void; onRelease?: (ms: number) => void; t: Strings; onLane?: (ms: number, lane: number) => void }) {
  const names = describeRhythm(q.rhythm, 'names', lang);
  // The now-cue: the written note that is due lights up as the take runs (all lanes share one timeline).
  const nowMain = useRhythmNow(q.rhythm, q.bpm, v.readStartPerf, v.phase === 'listening' && !q.shown && !q.tempoGoal && !q.lanes);
  if (q.lanes && onLane) {
    // Several pads (drum kit lanes, two hands): one row per lane, written above its pad (spec AE).
    return (
      <div className="read-prompt lanes" data-bpm={q.bpm} data-start={v.readStartPerf ?? undefined}>
        {/* q.prompt is the question line itself (askTemplate) — not repeated here (one-screen fit). */}
        {q.lanes.map((ln, i) => (
          <div key={i} className="lane-row">
            <span className="lane-name">{ln.name[lang]}</span>
            {q.show === 'notation' ? <LiveRhythmScore rhythm={ln.rhythm} label={describeRhythm(ln.rhythm, 'names', lang)} compact bpm={q.bpm} startPerf={v.readStartPerf} live={v.phase === 'listening'} /> : <span className="read-words">{describeRhythm(ln.rhythm, 'names', lang)}</span>}
          </div>
        ))}
        <div className={`beat-light ${v.beat?.accent ? 'accent' : ''}`} key={v.beat?.n ?? -1} aria-hidden="true" />
        {v.beat?.count ? <CountInBeat left={v.beat.count} total={v.beat.of ?? v.beat.count} lang={lang} /> : null}
        <div className="lane-pads" dir="ltr">
          {q.lanes.map((ln, i) => (
            <Tap
              key={i}
              className={`tap-pad lane-pad ${v.phase === 'listening' ? 'live' : ''}`}
              data-lane={i}
              onPointerDown={(e) => {
                e.preventDefault();
                onLane(e.timeStamp, i);
              }}
            >
              {ln.name[lang]}
            </Tap>
          ))}
        </div>
      </div>
    );
  }
  if (q.tempoGoal) {
    return (
      <div className="read-prompt tempo-goal" data-start={v.readStartPerf ?? undefined}>
        {/* q.prompt is the question line itself (askTemplate) — not repeated here (one-screen fit). */}
        <p className="tempo-target" dir="ltr">♩ = {q.tempoGoal.bpm}</p>
        <ReadClickNotice q={q} v={v} lang={lang} />
        <div className={`beat-light ${v.beat?.accent ? 'accent' : ''}`} key={v.beat?.n ?? -1} aria-hidden="true" />
        <TapPad live={v.phase === 'listening'} count={v.readTaps ?? 0} label={t.tapHere} hint={t.tapPadHint} beat={v.beat?.n ?? -1} accent={!!v.beat?.accent} onTap={onTap} onRelease={onRelease} countdown={v.beat?.count ? { left: v.beat.count, total: v.beat.of ?? v.beat.count } : undefined} lang={lang} />
      </div>
    );
  }
  return (
    <div className="read-prompt" data-onsets={onsetBeats(q.rhythm).join(',')} data-bpm={q.bpm} data-start={v.readStartPerf ?? undefined} data-by-ear={q.byEar ? '1' : undefined}>
      {/* Rhythm echo (AUDIT-6): nothing to read — the rhythm is heard first; the notation shows only with the result. */}
      {q.byEar && !v.feedback ? (
        <p className="read-words read-echo" dir="auto">
          {v.readStartPerf ? (lang === 'he' ? 'עכשיו אתם: הקישו את מה ששמעתם' : 'Your turn: tap what you heard') : lang === 'he' ? 'הקשיבו לקצב — אחרי הספירה, הקישו אותו בחזרה' : 'Listen — after the count-in, tap it back'}
        </p>
      ) : q.show === 'notation' ? (
        <RhythmScore rhythm={q.shown ?? q.rhythm} label={q.shown ? describeRhythm(q.shown, 'names', lang) : names} now={nowMain} />
      ) : (
        <p className="read-words" dir="auto">
          {names}
        </p>
      )}
      <ReadClickNotice q={q} v={v} lang={lang} />
      <div className={`beat-light ${v.beat?.accent ? 'accent' : ''}`} key={v.beat?.n ?? -1} aria-hidden="true" />
      <TapPad live={v.phase === 'listening'} count={v.readTaps ?? 0} label={t.tapHere} hint={t.tapPadHint} beat={v.beat?.n ?? -1} accent={!!v.beat?.accent} onTap={onTap} onRelease={onRelease} countdown={v.beat?.count ? { left: v.beat.count, total: v.beat.of ?? v.beat.count } : undefined} lang={lang} />
    </div>
  );
}

/** Per-onset result after performing a rhythm: on time / early / late / missed. */
function ReadStrip({ hits, extra, t }: { hits: (number | null)[]; extra: number; t: Strings }) {
  return (
    <div className="read-strip" dir="ltr">
      {hits.map((h, i) => (
        // 0.61: each onset is a note head on its own beat line, shifted left when early and right when late.
        <span key={i} className={`rs ${h === null ? 'miss' : Math.abs(h) <= 40 ? 'good' : 'ok'}`} title={h === null ? t.missed : `${h > 0 ? '+' : ''}${h} ms`} style={{ ['--off' as string]: h === null ? 0 : Math.max(-1, Math.min(1, h / 120)) }}>
          <i className="rs-line" aria-hidden="true" />
          {h === null ? <i className="rs-rest" aria-hidden="true">𝄽</i> : <i className="rs-head" aria-hidden="true" />}
          <small dir="ltr">{h === null ? '' : Math.abs(h) <= 40 ? '' : `${h > 0 ? '+' : ''}${h}`}</small>
        </span>
      ))}
      {extra > 0 && (
        <span className="rs extra">
          +{extra} {t.extraTaps}
        </span>
      )}
    </div>
  );
}

/**
 * The big tap pad for rhythmic input (product owner): full width, tall, a ripple on every tap and a glow
 * on every metronome beat. Pointer and Space both count; hold for long notes.
 */
export function TapPad({ live, count, label, hint, beat, accent, onTap, onRelease, countdown, lang }: { live: boolean; count: number; label: string; hint?: string; beat: number; accent: boolean; onTap: (ms: number) => void; onRelease?: (ms: number) => void; /** The count-in beats left of all (the shared CountInBeat). */ countdown?: { left: number; total: number }; lang?: 'he' | 'en' }) {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  return (
    <Tap
      className={`tap-pad big ${live ? 'live' : ''}`}
      data-tap-pad="1"
      onPointerDown={(e) => {
        e.preventDefault();
        onTap(e.timeStamp);
        const r = e.currentTarget.getBoundingClientRect();
        const id = e.timeStamp;
        setRipples((xs) => [...xs.slice(-4), { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
        setTimeout(() => setRipples((xs) => xs.filter((p) => p.id !== id)), 600);
      }}
      onPointerUp={(e) => onRelease?.(e.timeStamp)}
      aria-label={label}
    >
      <span className={`tap-beat ${accent ? 'accent' : ''}`} key={beat} aria-hidden="true" />
      {ripples.map((p) => (
        <span key={p.id} className="tap-ripple" style={{ left: p.x, top: p.y }} aria-hidden="true" />
      ))}
      {countdown ? (
        <CountInBeat left={countdown.left} total={countdown.total} lang={lang} />
      ) : (
        <span className="tap-label">{label}</span>
      )}
      {hint && !countdown && <small className="tap-hint">{hint}</small>}
      <small className="tap-count" dir="ltr">{count ? count : ''}</small>
    </Tap>
  );
}

/** 0.70 (owner): while a passage plays, a thin strip shows its length (sounding parts, rests as gaps) and a running marker. */
function ListenStrip({ l }: { l: { id: number; total: number; parts: { s: number; e: number }[] } }) {
  if (l.total < 1.2) return null;
  return (
    <div className="listen-strip" aria-hidden="true">
      {l.parts.map((p, i) => (
        <i key={i} className={p.e - p.s < 0.3 ? 'ls-tick' : 'ls-part'} style={{ left: `${(100 * p.s) / l.total}%`, width: `${Math.max(0.8, (100 * (p.e - p.s)) / l.total)}%` }} />
      ))}
      <b className="ls-cursor" style={{ animationDuration: `${l.total}s` }} />
    </div>
  );
}

/** What you'll do, from the first question's kind (a few words). */
function howText(kind: string | undefined, lang: 'en' | 'he'): string {
  const he = lang === 'he';
  const k = kind ?? '';
  if (k.startsWith('sing')) return he ? 'מקשיבים — ושרים בחזרה.' : 'Listen, then sing it back.';
  if (k === 'play' || k.startsWith('play')) return he ? 'מנגנים על הכלי שלכם.' : 'Play it on your instrument.';
  if (k.includes('rhythm') || k.includes('tap') || k.includes('click')) return he ? 'מקשיבים — ומקישים את הקצב.' : 'Listen, then tap the rhythm.';
  if (k.includes('read') || k.includes('staff') || k.includes('write') || k.includes('spell')) return he ? 'קוראים ועונים.' : 'Read, then answer.';
  return he ? 'מקשיבים — ובוחרים את התשובה.' : 'Listen, then choose the answer.';
}

/**
 * What the exercise listens to, for the brief's input check: sung (or played-back) items by microphone — or by MIDI
 * when it is on and the item is played, not sung (the same routing as services.ts RoutedPitch); spoken answers (voice
 * mode) by microphone; tap and choice answers need no check (null).
 */
function briefInput(q: Question | undefined, voiceMode: boolean): InputCheckMode | null {
  const sung = !!q && (q.kind === 'sing' || q.kind === 'sing-seq' || q.kind === 'sing-run');
  if (sung) return isMidiEnabled() && !sungSkill(q) ? 'midi' : 'mic';
  return voiceMode ? 'mic' : null;
}

/** The page between a lesson's last question and its mistakes round: what comes next, counting down by itself. */
function MissedIntro({ lang, n, onGo, onSkip }: { lang: 'en' | 'he'; n: number; onGo: () => void; onSkip: () => void }) {
  const he = lang === 'he';
  const title = he ? 'בואו נחזור על מה שהחמצתם' : "Let's go over what you missed";
  return (
    <main className="lesson missed-intro" data-missed-intro={n} dir={he ? 'rtl' : 'ltr'}>
      <section className="stage">
        <small className="ex-kicker">{he ? 'חזרה על הטעויות' : 'Your mistakes'}</small>
        <h1 className="stage-title" dir="auto">
          {title}
        </h1>
        <Handoff lang={lang} kicker={he ? 'מתחילים:' : 'Starting:'} area={countNoun(n, he ? 'תרגילים' : 'exercises', lang)} plain line={title} seconds={3} onGo={onGo} onStay={onSkip} goLabel={he ? 'להתחיל עכשיו' : 'Start now'} stayLabel={he ? 'לדלג' : 'Skip'} />
      </section>
    </main>
  );
}

/** The brief before a topic exercise: never starts playing on its own. */
function ExerciseBrief({ brief, lang, input, how, refresher, onPlay, voice, onKeep, onExplain, onFullPractice }: { brief: { kicker: string; title: string; about: string }; lang: 'en' | 'he'; input?: InputCheckMode | null; how: string; refresher: TheoryTarget | null; onPlay: () => void; voice: boolean; onKeep?: () => void; onExplain?: () => void; onFullPractice?: () => void }) {
  const help = useLessonLink(refresher, lang);
  const he = lang === 'he';
  const [kept, setKept] = useState(false);
  useAnyNote(true, onPlay);
  return (
    <section className="ex-brief" data-brief="1">
      <small className="ex-kicker">{brief.kicker}</small>
      <h1 className="ex-title">{brief.title}</h1>
      <p className="ex-about">{brief.about}</p>
      <p className="ex-how">{how}</p>
      {onExplain && (
        <Button size="sm" variant="ghost" className="ai-link ex-explain" onClick={onExplain} data-ai-explain="topic">
          {he ? 'הסבר מעמיק על הנושא' : 'Explain this topic in depth'}
        </Button>
      )}
      {input && <InputCheck mode={input} lang={lang} className="ex-input" />}
      <div className="ex-actions">
        {/* SPEC-LESSONS-PASS R5: the brief's lesson is the one link ("About: <concept>", "New idea" until seen) */}
        {help.link}
        {help.sheet}
        <Tap className="ex-play" onClick={onPlay} aria-label={he ? 'התחלה' : 'Start'} data-brief-play="1">
          <Icon k={voice ? 'mic' : 'play'} size={38} />
        </Tap>
      </div>
      {onFullPractice && (
        <Button size="sm" variant="ghost" className="ex-full" onClick={onFullPractice} data-brief-full="1">
          {he ? 'התרגול המלא של הצעד' : 'The full practice of the step'}
        </Button>
      )}
      <AnyNoteHint lang={lang} />
      {/* §20.11: the whole-session recording also from the gate page of an exercise that listens */}
      {(input || voice) && <SessionRecToggle lang={lang} className="ex-sessrec" />}
      {onKeep && (
        <div className="ex-links">
          {onKeep && (
            <Button size="sm" variant="ghost" disabled={kept} onClick={() => (onKeep(), setKept(true))}>
              {kept ? (he ? 'נשאר במסלול ✓' : 'Kept on my path ✓') : he ? 'להשאיר במסלול' : 'Keep it on my path'}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

/** The exercise's bottom controls' symbols (the Paper chrome cut, one style for all of them). */
const CTL: Record<'repeat' | 'skip' | 'learn' | 'hint', IconKey> = { repeat: 'again', skip: 'skip', learn: 'book', hint: 'tip' };
function CtlIcon({ k }: { k: 'repeat' | 'skip' | 'learn' | 'hint' }) {
  return <Icon k={CTL[k]} size={18} className="ctl-icon" />;
}

