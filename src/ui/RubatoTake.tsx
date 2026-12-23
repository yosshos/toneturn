// A free-time take (rubato first, owner 2026-11-14): no count-in, no click — play the notes at your own pace. The staff's
// now-cue waits on the next note to play; the take ends by itself when every note is in (or on "Done"). Graded on the
// notes only (rubato.ts analyzeFree).

import { aidCostLine, type Measured } from '../engine/drills/takeAids';
import { backingEvents, silentTake, withSource } from './DrillTake';
import { e2eTakeArm, e2eTakeEnd, e2eTakePending } from './e2eTake';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ExerciseSignature, TakeButton, TakeLine, TF, TF_KEEP } from './kit';
import { useTakeFrame } from './takeFrame';
import type { ExerciseSig } from '../engine/drills/exerciseSig';
import { recKindNow, useKeptTakes } from './recKeep';
import { useStops, type StopHost } from './useStops';
import { armCapture, beginCaptureTake } from '../speech/practiceCapture';
import { analyzeFree, freeProgress, playedGroups } from '../engine/drills/rubato';
import { ECHO_ROUND_PAUSE_MS, echoCallOf, echoRoundOk, echoRounds, isEchoCall } from '../engine/drills/echoFree';
import { captureOptsFor, detectOnsets, onsetOptsFor, type GFrame } from '../engine/drills/guitarAnalyze';
import { isGuitarDrill } from '../engine/drills/events';
import type { Drill, DrillCalibration, PlayedNote, TakeMetrics } from '../engine/drills/types';
import { midi } from '../speech/midi';
import { inputState, watchMidiLoss } from '../speech/inputSource';
import { connectKeyboard, MidiGuardLine, useInputDecision } from './InputSource';
import { analyzeGuitarFree, guitarFreeProgress } from '../engine/drills/guitarFree';
import { logGuitarTake } from '../engine/drills/guitarCalib';
import { bendTrace, placeMidiGuitar, type BendEvent, type ChannelNote } from '../engine/midiGuitar';
import { tuningById } from '../engine/fretboard';
import { isBassDrill } from '../engine/drills/guitarAnalyze';
import { BrowserPitchCapture } from '../speech/pitchCapture';
import { listenLoop } from './listenLoop';
import { piano } from './services';
import { InputCheck, InputWatchdog } from './InputCheck';
import { HearButton } from './HearDrill';
import { useAnyNote, type FiringNote } from './anyNote';
import { LookPage, StartWay, useLook, usePedalStart, type LookCtx } from './LookPage';
import { BRIEF_ARM_MS, BriefCard, BriefLine, type BriefProp } from './TaskBrief';
import { briefAutoArmed } from '../engine/drills/taskBrief';
import { theoryForDrill, type TheoryTarget } from './TheoryHelp';
import { useLessonLink } from './LessonLink';

type Lang = 'en' | 'he';
const TX = {
  en: { play: 'Start', done: 'Done', hint: 'No click: play the notes at your own pace. The marker waits for you.', listening: 'Listening — at your own pace', begin: 'Play when you are ready', echoHint: 'No click: hear the call, then play it back in your own time.', calling: 'Listen: the key, then the call', turn: 'Your turn — in your own time', round: (r: number, n: number) => `Round ${r} of ${n}:`, right: 'right.', notQuite: 'not quite. Next: the key, then a new call.' },
  he: { play: 'להתחיל', done: 'סיימתי', hint: 'בלי קליק: מנגנים את הצלילים בקצב שלכם. הסמן מחכה לכם.', listening: 'מקשיב — בקצב שלכם', begin: 'נגנו כשתהיו מוכנים', echoHint: 'בלי קליק: שומעים את הצלילים, ואז מנגנים אותם בחזרה בקצב שלכם.', calling: 'מקשיבים: הסולם, ואז הצלילים', turn: 'התור שלכם — בקצב שלכם', round: (r: number, n: number) => `סבב ${r} מתוך ${n}:`, right: 'נכון.', notQuite: 'לא בדיוק. הבא: הסולם, ואז צלילים חדשים.' },
};
/** Silence after the last note that ends a take once at least half the notes are in. */
const QUIET_MS = 5000;

export function RubatoTake({ stops, drill, lang, cal, onDone, onBeat, autoStart = false, hear = true, hearCost = null, onHear, brief, help, briefAutoMs, hold = false, ctlSlot, compact = false, look: lookCtx, line }: { /** SPEC-STOPPED-TAKES: what a stop of this take may count for, and what the screen does then. */ stops: StopHost; /** The take's own line on top while it plays (what is played), where the host has none. */ line?: { sig?: ExerciseSig; what: ReactNode }; /** SPEC-READ-PREVIEW: where the host places the passage's look (ui/LookPage.tsx); a stage-a passage gets double time. */ look?: LookCtx; /** A level-test probe: the free-time hint is not repeated before the take (the brief's one line says it). */ compact?: boolean; /** The coach strip's own row: the take's control is drawn there (TakeButton). */ ctlSlot?: HTMLElement | null; /** Owner 2026-12-06 (Q41): an open brief in a flowing run opens the free take by itself after this long (a note sooner). */ briefAutoMs?: number; /** Toni is speaking the brief: the countdown waits. */ hold?: boolean; /** AUDIT-THEORY-HELP: the concept behind the take (undefined = the drill's level; null = none). */ help?: TheoryTarget | null; /** Owner 2026-11-24 (taskBrief.ts): open = a new task kind — the card, and the take waits for Ready; else the compact line. */ brief?: BriefProp; drill: Drill; lang: Lang; cal: DrillCalibration; onDone: (m: TakeMetrics, played: PlayedNote[]) => void; onBeat?: (beat: number) => void; autoStart?: boolean; /** The Listen button beside Play. */ hear?: boolean; /** Owner 2026-12-22 (drills/takeAids.ts): what Listen costs this take — its one line, said before the press. */ hearCost?: Measured; /** Called when Listen starts. */ onHear?: () => void }) {
  const stop = useStops(drill, 0, stops, onDone);
  onDone = stop.whole(useKeptTakes(drill, 0, onDone)); // My recordings: free-time takes are kept too (no tempo)
  const tx = TX[lang];
  const [on, setOn] = useState(false);
  // (one frame for every take: a free take keeps the music where a take in time does, and where its result finds it)
  useTakeFrame(on);
  /** The first note was heard: from here it is a take ("Listening", Done); before it the screen waits. */
  const [begun, setBegun] = useState(false);
  // a by-ear echo (echoFree.ts): each call plays, then the learner answers in their own time
  const echo = useMemo(() => (isEchoCall(drill) ? echoRounds(drill) : null), [drill]);
  const [calling, setCalling] = useState(false);
  // owner 2026-12-22: a round's answer is in — its result shows until the next round's lead-in
  const [roundRes, setRoundRes] = useState<{ r: number; ok: boolean } | null>(null);
  // Owner 2026-11-28: no input at all = a technical failure (not graded, not counted).
  const [silent, setSilent] = useState(false);
  // Input check: free time has no first-note time, so the watchdog gives the player 2 s to begin, then its usual wait.
  const [armAt, setArmAt] = useState(0);
  // B7: a guitar item listens to MIDI unless the player chose the microphone (DrillTake says which, and switches).
  // SPEC-INPUT-SOURCE: the one input decision, live; R3 the expected keyboard; R4 a keyboard lost mid-take.
  const input = useInputDecision(drill);
  const byMidi = input.src === 'midi';
  const [lostMidi, setLostMidi] = useState(false);
  const [, setMicPick] = useState(0);
  useEffect(() => {
    if (byMidi) setLostMidi(false);
  }, [byMidi]);
  // SPEC-PRACTICE-CAPTURE §1: the data capture's stream opens ahead of a MIDI take (only with its switch on)
  useEffect(() => (byMidi ? armCapture() : undefined), [byMidi]);
  const midiMissing = input.blocked || (lostMidi && !byMidi && !inputState().sessionMic);
  const checkMode = byMidi ? 'midi' : 'mic';
  /** Ends the capture (nothing of it goes on). */
  const halt = useRef<(() => void) | null>(null);
  useEffect(() => () => halt.current?.(), []);
  // SPEC-READ-PREVIEW (owner 2026-12-22): a fresh reading passage read in free time (stage a) gets its timed look first;
  // every start request waits for it, and its end (the time, Start, the pedal) opens the free take
  const lookRef = useRef<{ on: boolean; pending: boolean; met: () => void } | null>(null);
  const start = async (first?: FiringNote) => {
    if (lookRef.current && (lookRef.current.on || lookRef.current.pending)) return;
    return go(first);
  };
  const go = async (first?: FiringNote) => {
    if (on || midiMissing) return;
    lookRef.current?.met();
    brief?.onReady?.();
    await piano.unlock();
    setOn(true);
    onBeat?.(0);
    // acceptance 2026-12-08: a free take started by a note ("Start when ready — or play a note") keeps that note as its
    // first one — the learner starts the scale on its first note; it was dropped and graded missing
    const zero = first && byMidi && !echo ? Math.min(performance.now(), first.at) : performance.now();
    // an echo's answer window: closed while a call sounds (the speaker is never taken for the answer)
    let answering = !echo;
    e2eTakeArm(drill, 0, cal.latencyMs, 0, 'free', zero);
    setArmAt(zero);
    // SPEC-PRACTICE-CAPTURE: the microphone beside this free-time MIDI take (null when its switch is off); no tempo
    const cap = byMidi ? beginCaptureTake({ screen: 'rubato', kind: recKindNow(), itemId: drill.itemId, zeroPerf: zero, latencyMs: cal.latencyMs }) : null;
    const notes: PlayedNote[] = [];
    const open = new Map<number, PlayedNote>();
    const frames: GFrame[] = [];
    const guitar = isGuitarDrill(drill);
    const abort = new AbortController();
    let lastAt = zero;
    let finished = false;
    const chNotes: ChannelNote[] = [];
    const bends: BendEvent[] = [];
    const tuningOpen = () => tuningById(drill.spec.tuning ?? (isBassDrill(drill) ? 'bass' : 'standard')).open;
    const current = (): PlayedNote[] => (guitar && !byMidi && frames.length ? detectOnsets(frames, onsetOptsFor(drill)) : guitar && byMidi ? placeMidiGuitar(chNotes, midi.opts.guitarChannels, tuningOpen()).played : notes);
    // B5: a guitar take in free time keeps the guitar checks (strums, unclear onsets, bends) — guitarFree.ts.
    const guitarFree = (d: Drill, played: PlayedNote[]) => analyzeGuitarFree(d, played, byMidi ? [] : frames, byMidi && bends.length ? { pitchTrace: bendTrace(chNotes, bends) } : {});
    /** The written beat the now-cue waits on. */
    const waitsAt = (played: PlayedNote[]) => (guitar && !drill.goal.vl && !drill.goal.ct ? guitarFreeProgress(drill, played) : freeProgress(drill, played));
    const finish = () => {
      if (finished) return;
      finished = true;
      stop.over();
      e2eTakeEnd();
      abort.abort();
      offMidi();
      offLost?.();
      offBend?.();
      window.clearInterval(tick);
      setOn(false);
      onBeat?.(-1);
      cap?.end('done');
      const played = current();
      if (silentTake(drill, played)) return setSilent(true);
      setSilent(false);
      // (voice leading and own-chord items keep their own graders: any good voicing counts)
      if (!guitar || drill.goal.vl || drill.goal.ct) {
        const fm = withSource(analyzeFree(drill, played), input.src, input.notComparable);
        cap?.outcome({ acc: fm.accuracy, verdict: fm.verdict });
        return onDone(fm, played);
      }
      const gm = guitarFree(drill, played);
      logGuitarTake(drill, 0, gm, { input: byMidi ? 'midi' : 'mic', free: true });
      cap?.outcome({ acc: gm.accuracy, verdict: gm.verdict });
      onDone(withSource(gm, input.src, false), played);
    };
    // R4: the keyboard in use disconnects — the take ends uncounted (not graded; what was played is kept)
    const offLost = byMidi && input.device
      ? watchMidiLoss(midi, input.device, () => {
          if (finished) return;
          cap?.end('lost-midi');
          stop.stop('lost');
          setLostMidi(true);
        })
      : null;
    const offMidi = midi.onNote((m, isOn, at, vel, ch = 0) => {
      // a microphone take never mixes in a connected keyboard's notes
      if (!byMidi || !answering) return;
      const t = at - zero - cal.latencyMs;
      if (isOn) {
        const n: PlayedNote = { pitch: m, on: t, off: null, vel };
        notes.push(n);
        const c: ChannelNote = { ...n, ch };
        chNotes.push(c);
        open.set(ch * 128 + m, n);
        openCh.set(ch * 128 + m, c);
        lastAt = performance.now();
      } else {
        const k = open.has(ch * 128 + m) ? ch * 128 + m : [...open.keys()].find((x) => x % 128 === m);
        if (k === undefined) return;
        const n = open.get(k);
        if (n) n.off = t;
        const c = openCh.get(k);
        if (c) c.off = t;
        open.delete(k);
        openCh.delete(k);
      }
    });
    const openCh = new Map<number, ChannelNote>();
    if (first && byMidi && !echo) {
      const n: PlayedNote = { pitch: first.pitch, on: 0, off: null, vel: first.vel };
      notes.push(n);
      const c: ChannelNote = { ...n, ch: first.ch };
      chNotes.push(c);
      open.set(first.ch * 128 + first.pitch, n);
      openCh.set(first.ch * 128 + first.pitch, c);
      lastAt = performance.now();
    }
    const offBend = guitar && byMidi ? midi.onBend((ch, cents, at) => void bends.push({ ch, cents, at: at - zero - cal.latencyMs })) : null;
    if (!byMidi) {
      if (guitar)
        void listenLoop(
          new BrowserPitchCapture(),
          abort.signal,
          (f) => {
            frames.push({ t: performance.now() - zero - cal.latencyMs, hz: f.hz, conf: f.confidence, rms: f.rms, chroma: f.chroma, centroid: f.centroid, bands: f.bands });
            if (f.hz && f.confidence > 0.85) lastAt = performance.now();
          },
          undefined,
          { ...(captureOptsFor(drill) ?? {}) },
        );
      else {
        // Piano by microphone: one pitch at a time, held 60 ms (the timed take's simple capture).
        let cand: number | null = null;
        let since = 0;
        let last: number | null = null;
        void listenLoop(new BrowserPitchCapture(), abort.signal, (f) => {
          const now = performance.now();
          if (!f.hz || f.confidence < 0.85) {
            last = null;
            cand = null;
            return;
          }
          const m = Math.round(69 + 12 * Math.log2(f.hz / 440));
          if (m !== cand) {
            cand = m;
            since = now;
            return;
          }
          if (now - since > 60 && m !== last && answering) {
            last = m;
            notes.push({ pitch: m, on: since - zero - cal.latencyMs, off: null, vel: 64 });
            lastAt = now;
          }
        });
      }
    }
    // An echo: the call of round r plays (no click), then the answer window opens; the next call comes once the round's
    // onsets are in. The grader reads every answer onset in order (analyzeFree), so the calls are never part of the notes.
    let round = 0;
    const playCall = async (r: number) => {
      const cd = echoCallOf(drill, r);
      if (!cd || finished) return;
      answering = false;
      setRoundRes(null);
      setCalling(true);
      const ev = backingEvents(cd, 60 / Math.max(30, drill.startBpm), false);
      const len = ev.reduce((x, e) => Math.max(x, e.start + e.duration), 0) + 0.3;
      try {
        await piano.play(ev, len, abort.signal);
      } catch {
        return;
      }
      if (finished) return;
      setCalling(false);
      answering = true;
      lastAt = performance.now();
    };
    if (echo) void playCall(0);
    // The now-cue follows the player; the take ends when every note is in, or after a long silence past half-way.
    setBegun(false);
    const tick = window.setInterval(() => {
      const played = current();
      if (played.length) setBegun(true);
      if (echo) {
        if (!answering) return;
        const need = echo.slice(0, round + 1).reduce((s, x) => s + x.groups, 0);
        if (playedGroups(played).length >= need) {
          answering = false;
          // the round's result, then (after a pause) the next round's own lead-in and call — never straight on
          setRoundRes({ r: round, ok: echoRoundOk(drill, round, played) });
          if (++round >= echo.length) window.setTimeout(finish, 600);
          else window.setTimeout(() => void playCall(round), ECHO_ROUND_PAUSE_MS);
          return;
        }
        if (played.length >= drill.notes.length / 2 && performance.now() - lastAt > QUIET_MS) finish();
        return;
      }
      const at = waitsAt(played);
      onBeat?.(Math.min(at, drill.beats - 0.001));
      if (at >= drill.beats) return void window.setTimeout(finish, 600);
      if (played.length >= drill.notes.length / 2 && performance.now() - lastAt > QUIET_MS) finish();
    }, 120);
    halt.current = () => {
      finished = true;
      abort.abort();
      offMidi();
      offLost?.();
      offBend?.();
      window.clearInterval(tick);
      cap?.end('aborted');
    };
    // SPEC-STOPPED-TAKES: ended before its end (Stop, the theory sheet, a lost keyboard, the screen going away)
    stop.run((why) => {
      halt.current?.();
      setOn(false);
      onBeat?.(-1);
      const played = current();
      stop.end(why, { played, reach: waitsAt(played), src: byMidi ? 'midi' : 'mic', nc: input.notComparable, grade: (d) => (!guitar || d.goal.vl || d.goal.ct ? analyzeFree(d, played) : guitarFree(d, played)) });
    });
    doneRef.current = finish;
  };
  const doneRef = useRef<(() => void) | null>(null);
  const briefOpen = !!brief?.open;
  // AUDIT-THEORY-HELP-2026-12-01: the concept's "About" link and icon. Opening it during a take ends the take uncounted
  // (as a lost keyboard does: kept, never counted — SPEC-STOPPED-TAKES); while it is open, no note starts the next one.
  const theory = useLessonLink(useMemo(() => (help === undefined ? theoryForDrill(drill) : help), [drill, help]), lang, () => {
    if (on) stop.stop('about');
  });
  const goRef = useRef(go);
  goRef.current = go;
  const look = useLook(drill, { ready: !on && !midiMissing && !theory.busy && !hold, ctx: lookCtx, onEnd: () => void goRef.current() });
  lookRef.current = look;
  usePedalStart(byMidi && !on && !midiMissing && !theory.busy && (look.on || (look.firstMeet && !look.pending)), () => {
    if (look.on) look.end();
    void goRef.current();
  });
  // An open brief: a note or key is Ready only after a reading moment (the free take then starts on it) — never during a
  // look or at the passage's first meeting (Start or the pedal then)
  useAnyNote(briefOpen && !on && !midiMissing && !theory.busy && !look.on && !look.pending && !look.firstMeet, (first) => void start(first), BRIEF_ARM_MS);
  // DEV only (e2e/acceptance): the free take waiting behind its brief, so the stub keyboard can start it on note 1
  useEffect(() => e2eTakePending(briefOpen && !on && !midiMissing ? drill : null), [briefOpen, on, midiMissing, drill]);
  // Owner 2026-12-06 (Q41): in a flowing run the open brief starts the free take by itself after the reading pause
  // (the take then listens for note 1); Pause stops it (then Ready or a note).
  const [autoPaused, setAutoPaused] = useState(false);
  const autoArmed = briefAutoArmed({ autoMs: briefAutoMs, flowing: autoStart, open: briefOpen && !on, noAuto: brief?.noAuto, hold, paused: autoPaused, blocked: midiMissing || theory.busy });
  const [autoLeft, setAutoLeft] = useState(0);
  const startRef = useRef(start);
  startRef.current = start;
  useEffect(() => {
    if (!autoArmed) return;
    let n = Math.ceil((briefAutoMs ?? 0) / 1000);
    setAutoLeft(n);
    const id = window.setInterval(() => {
      n -= 1;
      setAutoLeft(Math.max(0, n));
      if (n <= 0) {
        window.clearInterval(id);
        void startRef.current();
      }
    }, 1000);
    return () => {
      window.clearInterval(id);
      setAutoLeft(0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoArmed]);
  useEffect(() => {
    if (autoStart && !briefOpen && !midiMissing) void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={`drill-take rubato ${TF_KEEP}${line ? ` ${TF}` : ''}`} data-rubato-take={on ? 'on' : 'ready'}>
      {line && on && <TakeLine sig={<ExerciseSignature sig={line.sig} lang={lang === 'he' ? 'he' : 'en'} size="take" />} what={line.what} data-take-line="drill" />}
      {!on && look.on && <LookPage drill={drill} bpm={null} lang={lang === 'he' ? 'he' : 'en'} left={look.left} pedal={byMidi} onStart={() => (look.end(), void goRef.current())} fingers={!!lookCtx?.fingers} onSkip={lookCtx?.onSkip && (() => (look.end(), lookCtx.onSkip!()))} />}
      {brief && (on || !briefOpen) && <BriefLine brief={brief.brief} lang={lang} back={!!brief.compact} />}
      {brief && !on && briefOpen && <BriefCard brief={brief.brief} lang={lang} oneLine={!!brief.oneLine} free bare={look.firstMeet && !(autoLeft > 0)} noNote={look.firstMeet} auto={autoLeft > 0 ? autoLeft : undefined} onPause={autoLeft > 0 ? () => setAutoPaused(true) : undefined} waitNote={!!brief.noAuto}>{theory.link}</BriefCard>}
      {/* (a level-test probe says "free time" in its brief: the hint before the take is not said twice) */}
      {(on || !(compact || brief?.oneLine)) && <p className={`field-hint ${TF_KEEP}`} data-echo-free={echo ? (calling ? 'call' : on ? 'answer' : 'ready') : undefined}>{echo ? (on ? (calling ? tx.calling : tx.turn) : tx.echoHint) : on ? (begun ? tx.listening : tx.begin) : tx.hint}</p>}
      {on && echo && roundRes && !calling && (
        <p className={`echo-round ${TF_KEEP} ${roundRes.ok ? 'ok' : 'miss'}`} role="status" data-echo-round={roundRes.ok ? 'ok' : 'miss'}>
          {tx.round(roundRes.r + 1, echo.length)} {roundRes.ok ? tx.right : tx.notQuite}
        </p>
      )}
      {!on && silent && (
        <p className="kit-warn" role="alert" data-take-silent="1">
          {lang === 'he' ? 'לא נקלט שום צליל, אז הניסיון לא נספר. בדקו את החיבור ונסו שוב.' : 'No input arrived, so this take did not count. Check the connection and try again.'}
        </p>
      )}
      {on && <InputWatchdog lang={lang} mode={checkMode} arm={armAt ? { start: armAt, due: armAt + 2000 } : null} />}
      {/* 2026-12-09: the strip is the take's ONE input line (it names the source; the microphone's MIDI link asks for the
          keyboard at once where the browser could use one) — no second chip under it */}
      {!on && (midiMissing ? <MidiGuardLine lang={lang} expected={inputState().expected} lost={lostMidi} onMic={() => (setLostMidi(false), setMicPick((x) => x + 1))} /> : <InputCheck mode={checkMode} lang={lang} alsoMidi={checkMode === 'mic' && !isGuitarDrill(drill)} onConnect={input.src === 'mic' && input.reason === 'no-keyboard' && midi.supported && !midi.enabled ? () => void connectKeyboard() : undefined} />)}
      {/* how it starts, as every take says it: at a first meeting the keys are free to try (a note starts nothing, owner 2026-12-22) */}
      {!on && look.firstMeet && !look.on && !look.pending && !midiMissing && !(autoLeft > 0) && <StartWay first pedal={byMidi} lang={lang === 'he' ? 'he' : 'en'} passage={look.passage} />}
      {(() => {
        // the take's one start/stop control (TakeButton; owner 2026-12-11) — in the coach strip's row when it has one
        const L = lang === 'he' ? 'he' : 'en';
        const btn = on && !begun ? (
          <TakeButton state={{ k: 'stop' }} lang={L} size={ctlSlot ? 'sm' : 'lg'} onClick={() => stop.stop('stop')} data-rubato-stop="1" />
        ) : on ? (
          <TakeButton state={{ k: 'done' }} lang={L} size={ctlSlot ? 'sm' : 'lg'} onClick={() => doneRef.current?.()} data-rubato-done="1" />
        ) : (
          <TakeButton state={midiMissing ? { k: 'needs' } : briefOpen ? { k: 'ready' } : { k: 'play' }} lang={L} size={ctlSlot ? 'sm' : 'lg'} onClick={() => void start()} data-rubato-start="1" {...(briefOpen ? { 'data-brief-ready': '1' } : {})} />
        );
        const side = (!on && hear) || theory.icon;
        return (
          <>
            {(side || !ctlSlot) && (
              <div className={`take-start ${TF_KEEP}`}>
                {!on && hear && <HearButton drill={drill} bpm={drill.startBpm} lang={L} onBeat={onBeat} {...(onHear ? { onPlay: onHear } : {})} />}
                {theory.icon}
                {!ctlSlot && btn}
              </div>
            )}
            {!on && hear && aidCostLine(hearCost, 'listen', L) && (
              <p className="field-hint hear-note aid-cost" data-hear-note="1" data-aid-cost="listen" dir="auto">
                {aidCostLine(hearCost, 'listen', L)}
              </p>
            )}
            {ctlSlot && createPortal(btn, ctlSlot)}
          </>
        );
      })()}
      {theory.sheet}
    </div>
  );
}
