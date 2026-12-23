// One drill take (spec AI §3): the notes, the metronome with a count-in, MIDI recording (velocity, release,
// both hands), then the analysis right away — verdict, the evenness strip, the velocity curve, the hands chart.

import { aidCostLine, type Measured } from '../engine/drills/takeAids';
import { DEVICE_ONLY_ABOVE, MIDI_IN_MS } from '../engine/latency';
import { e2eTakeArm, e2eTakeEnd, e2eTakeZero } from './e2eTake';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button, ExerciseSignature, IconButton, Legend, TakeButton, TakeLine, TakeToggle, TF, TF_KEEP, type LegendItem, type TakeBtnState } from './kit';
import { scoreInformedNotes } from '../engine/drills/pianoMic';
import { AxisLines } from './ExprTake';
import type { Drill, PlayedNote, TakeMetrics, DrillCalibration } from '../engine/drills/types';
import { analyzeTake, improvNotes, micUnmeasurable, verdictOf, VERDICT_PROFILES } from '../engine/drills/analyze';
import { earlyEndOk, tailPlayed } from '../engine/drills/earlyEnd';
import type { ExpNote, NoteResult, TouchMark } from '../engine/drills/types';
import { touchShape } from './markLayer';
import { sungMidi, sungTolOf } from '../engine/drills/sungPitch';
import { glidePos, TabLine, type NoteMark } from './NoteViews';
import { LineScore } from './ScoreView';
import { extraIndex, markOf, markWin, worstMark } from '../engine/noteMarks';
import { analyzeGuitarTake, captureOptsFor, detectOnsets, onsetOptsFor, untimedPitch, type GFrame } from '../engine/drills/guitarAnalyze';
import { isGuitarDrill } from '../engine/drills/events';
import { bendTrace, placeMidiGuitar, type BendEvent, type ChannelNote } from '../engine/midiGuitar';
import { guitarInputPref, setGuitarInputPref } from '../speech/guitarInput';
import { logGuitarTake } from '../engine/drills/guitarCalib';
import { pedalDown, type PedalEvent } from '../engine/drills/pedal';
import { piano } from './services';
import { useDemoProgress, useDemoSounding } from './demoStore';
import { callSound, REPLAY_SLOW } from '../engine/drills/phraseDrills';
import { midi } from '../speech/midi';
import { noteVelocities, velMapFor } from '../storage/velMap';
import { COMPUTER_KEYS_NAME } from '../speech/computerKeys';
import { connectKeyboard, InputSourceChip, MidiGuardLine, useInputDecision } from './InputSource';
import { inputSource, inputState, watchMidiLoss } from '../speech/inputSource';
import { BrowserPitchCapture } from '../speech/pitchCapture';
import { listenLoop } from './listenLoop';
import { InputCheck, InputWatchdog } from './InputCheck';
import type { InputCheckMode } from '../engine/inputCheck';
import { tuningById } from '../engine/fretboard';
import { boxOfNotes, ChordPair } from './Instrument';
import { readChord } from '../engine/voicing';
import type { ChordQuality } from '../engine/chordRecognize';
import type { Diagram } from '../engine/lesson';
import { GT } from '../i18n/guitarText';
import { bandBass } from '../engine/drills/bassBand';
import { drillBandHits, drillDrumHits, unisonLine } from '../engine/drills/bandTimeline';
import { clickNotice, clickPlan, hasTimeline, staffLines, timeMapOf } from '../engine/drills/timeline';
import { cursorBeatAt, frameLead } from '../engine/playhead';
import { withProg } from '../engine/drills/progAnalyze';
import { withHarmony, type ChromaFrame } from '../engine/drills/harmonyGrade';
import { isDrumDrill } from '../engine/drills/events';
import { analyzeDrumTake, drumLimbLine, type DrumTakeHit } from '../engine/drills/drumAnalyze';
import { withChoke } from '../engine/drills/drumChoke';
import { withSplash, type CcSample } from '../engine/drills/drumSplash';
import { kitKind, openness, VOICE_NOTE, type KitProfile } from '../engine/drumKit';
import { acousticHits, acousticOk, acousticOnsets, drillAcousticVoices } from '../engine/drumAcoustic';
import type { NoteEvent } from '../engine/lesson';
import { fakeTake, fakeTakeOn, fakeLiveOn } from './fakeTake';
import { LatencyGateCard } from './LatencyCalibrate';
import { routeKey } from '../engine/latencyRoute';
import { adaptRouteCalibration, liveRoute, liveRouteMs, reopenRouteCalibration, saveRouteCalibration, skipRouteCalibration, useRouteStatus } from './latencyGate';
import { UNCAL_LINE } from '../engine/drills/notMeasured';
import { liveGrade, liveMarkable, pocketRowKeys, type LiveTake } from '../engine/drills/liveGrade';
import { PocketMeter } from './PocketMeter';
import { CountInToggle, useCountInPref } from './CountInTag';
import { VelocityBars } from './VelocityBars';
import { missWhy } from '../engine/diagnose/missWhy';
import { lineAim } from '../engine/drills/axisGrade';
import { velBars, velBarsShown } from '../engine/drills/velBars';
import { ChordChart } from './ChordChart';
import { drillCells, type ChartCell, type NoteRole } from '../engine/drills/chartCells';
import { ornamentLegend, type OrnKind } from '../engine/ornaments';
import { spellIn } from '../engine/aids';
import { markTakeZero, recKindNow, useKeptTakes } from './recKeep';
import { armCapture, beginCaptureTake, type CaptureHandle } from '../speech/practiceCapture';
import { Icon } from './icons';
import { HearButton } from './HearDrill';
import { useAnyNote } from './anyNote';
import { LookPage, StartWay, useLook, usePedalStart, type LookCtx } from './LookPage';
import { noteStartsTake, startAskDue } from '../audio/takeStart';
import { recordHold } from '../speech/evidenceRing';
import type { ExerciseSig } from '../engine/drills/exerciseSig';
import { BRIEF_ARM_MS, BriefCard, BriefLine, type BriefProp } from './TaskBrief';
import { briefAutoArmed } from '../engine/drills/taskBrief';
import { theoryForDrill, type TheoryTarget } from './TheoryHelp';
import { useLessonLink } from './LessonLink';
import { takeCounting, takePlaying } from './takeClock';
import { holdPracticeScreen, holdTake } from './activity';
import { holdPlayed, holdTaking } from './takeFrame';
import { bothHandsOf } from '../engine/drills/bothHands';
import { withOtherHand } from '../engine/drills/otherHand';
import { specStoredAs } from '../engine/registry/owner';
import { noteReplay, pendingCall } from '../storage/freshCall';
import { hearingAllowance, hearingLine } from '../engine/practice/hearings';
import { chunkLine } from '../engine/drills/earChunks';
import { aria } from './ariaWords';

/** The live marks of a running take, by note (slice 5): the same mark rule as the review, on the settled notes only. */
function liveIndex(live: LiveTake | null | undefined): Map<string, NoteResult> | null {
  if (!live) return null;
  const m = new Map<string, NoteResult>();
  for (const r of live.perNote) m.set(noteKey(r.exp), r);
  return m;
}

/**
 * The last take's ticks (§4.1 take overlay): per drawn item, its mark and offset in the previous take of the same item,
 * measured against that take's window. A chord: its worst note's.
 */
function priorFor(prior: TakeMetrics | null | undefined) {
  if (!prior) return null;
  const by = new Map<string, NoteResult>();
  for (const r of prior.perNote) by.set(noteKey(r.exp), r);
  const win = markWin(prior);
  const at = (group: ExpNote[]): { mk: NoteMark; dev: number | null } => {
    const ms = group.map((x) => markOf(by.get(noteKey(x)), win));
    const mk = worstMark(ms);
    return { mk, dev: mk === 'early' || mk === 'late' ? (by.get(noteKey(group[ms.indexOf(mk)]))?.dev ?? null) : null };
  };
  return { at, win };
}

type Lang = 'he' | 'en';
const TX = {
  en: { play: 'Play', stop: 'Stop', countIn: 'Count-in…', go: 'Go!', again: 'Again', slower: 'Slower −10%', next: 'Next', clean: 'Clean', almost: 'Almost', not: 'Not yet', midiOff: 'Turn on MIDI in Settings for the full analysis — the microphone hears pitch and timing only.', evenness: 'Timing per note (early ← → late)', velocity: 'Loudness per note', hands: 'Hands together (RH − LH, ms)', notes: 'notes', wrong: 'wrong', missing: 'missing', bpm: '♩', loop: 'Loop the spot −15%' },
  he: { play: 'לנגן', stop: 'עצירה', countIn: 'ספירה…', go: 'עכשיו!', again: 'שוב', slower: 'לאט יותר −10%', next: 'הבא', clean: 'נקי', almost: 'כמעט', not: 'עוד לא', midiOff: 'הדליקו MIDI בהגדרות לניתוח המלא — המיקרופון שומע רק גובה ותזמון.', evenness: 'תזמון לכל תו (מוקדם ← → מאוחר)', velocity: 'עוצמה לכל תו', hands: 'שתי הידיים יחד (ימין − שמאל, מ״ש)', notes: 'תווים', wrong: 'שגויים', missing: 'חסרים', bpm: '♩', loop: 'לחזור על הקטע −15%' },
};

const keyName = (sig: string) => (sig === 'C' ? null : { letter: sig[0] as 'C', acc: (sig.includes('b') ? -1 : sig.includes('#') ? 1 : 0) as -1 | 0 | 1 });

/** Staff(s) for a drill: treble for RH, bass for LH (both when hands together). Long drills show the first 2 bars per line. */
const noteKey = (n: ExpNote) => `${n.hand}:${n.beat}:${n.pitch}`;

const TECH_SYM: Partial<Record<NonNullable<ExpNote['technique']>, string>> = { hammer: 'h', pull: 'p', slide: '/', bend: 'b', prebend: 'pb', release: 'r', vibrato: '~', tap: 'T', harmonic: 'harm', mute: 'PM', dead: 'X', 'strum-down': '↓', 'strum-up': '↑', 'rest-stroke': 'apoy.', rasgueado: 'rasg.' };
const STROKE_SYM: Record<string, string> = { D: '⊓', U: 'V', p: 'p', i: 'i', m: 'm', a: 'a', c: 'c' };

/** A phone-width screen (the score as hero: one bar a line, tighter note spacing). */
export const phone = (): boolean => typeof window !== 'undefined' && window.innerWidth < 400;
/** 8+ notes in a bar (drill beats per bar `bar`) on a phone: one bar a line. */
export function denseOnPhone(drill: Drill, bar: number): boolean {
  if (!phone() || !bar) return false;
  const per = new Map<number, number>();
  for (const n of drill.notes) {
    if (n.chordId !== undefined && drill.notes.some((o) => o.chordId === n.chordId && o !== n && o.beat === n.beat && drill.notes.indexOf(o) < drill.notes.indexOf(n))) continue;
    const b = Math.floor(n.beat / bar + 1e-6);
    // a grace note takes a column of its own on the staff (0.99): counted like a note
    per.set(b, (per.get(b) ?? 0) + 1 + (n.graces?.length ?? 0));
  }
  return Math.max(0, ...per.values()) >= 8;
}

/** A bass drill (bass course, the old g-bass family, or a bass custom drill). */
export const isBassDrill = (d: Drill): boolean => specStoredAs(d.spec, 'bass');
/** Drill beats → quarter notes (eighth-note meters count eighths). */
const qOf = (d: Drill): number => (d.pulse === 8 ? 0.5 : 1);

/**
 * B2: a moving window over the lines of a long drill — two lines (four bars) at a time, following the take's beat, so
 * the whole drill is reachable and still fits one phone screen. Idle: small ‹ › page buttons; after a take it opens
 * on the first line with a mistake.
 */
/** The pager names what it counts (the Pulse review 2026-12-15: a bare "1 / 17" under the staff read as the same counter
 *  as the run's "1/12" items): bars when each line is one bar, else lines. */
export type PagerUnit = { lang: 'en' | 'he'; bars: boolean };
const PAGER_WORD = { en: { bars: ['Bar', 'Bars'], lines: ['Line', 'Lines'] }, he: { bars: ['תיבה', 'תיבות'], lines: ['שורה', 'שורות'] } } as const;
export function useLineWindow(lines: number, beat: number, perLine: number, focus: number, size = 2, unit?: PagerUnit, lang?: 'he' | 'en'): { from: number; pager: React.ReactNode } {
  const [page, setPage] = useState(0);
  const [lastFocus, setLastFocus] = useState(focus);
  if (focus !== lastFocus) {
    setLastFocus(focus);
    setPage(Math.max(0, Math.min(lines - size, focus)));
  }
  const follow = beat >= 0 ? Math.max(0, Math.min(lines - size, Math.floor(beat / perLine + 1e-6))) : null;
  const from = follow ?? Math.max(0, Math.min(page, lines - size));
  const pager =
    lines > size && follow === null ? (
      <div className="tab-pager" dir="ltr">
        <IconButton icon={<Icon k="back" />} label={aria('prevLines', unit?.lang ?? lang)} disabled={from === 0} onClick={() => setPage(Math.max(0, from - size))} />
        <small dir={unit?.lang === 'he' ? 'rtl' : 'ltr'} data-pager-unit={unit ? (unit.bars ? 'bars' : 'lines') : undefined}>
          {unit ? `${PAGER_WORD[unit.lang][unit.bars ? 'bars' : 'lines'][size > 1 ? 1 : 0]}\u00a0` : ''}
          <bdi dir="ltr">
            {size > 1 ? `${from + 1}–${Math.min(lines, from + size)}` : from + 1} / {lines}
          </bdi>
        </small>
        <IconButton icon={<Icon k="fwd" />} label={aria('nextLines', unit?.lang ?? lang)} disabled={from + size >= lines} onClick={() => setPage(Math.min(lines - size, from + size))} />
      </div>
    ) : null;
  return { from, pager };
}

const CHORD_Q: ChordQuality[] = ['M', 'm', '7', 'maj7', 'm7', 'm7b5', 'dim7', 'sus2', 'sus4', '5', '9', 'add9'];
const PC_NAME = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const Q_SHOW: Record<string, string> = { M: '', m: 'm', '7': '7', maj7: 'maj7', m7: 'm7', m7b5: 'm7♭5', dim7: '°7', sus2: 'sus2', sus4: 'sus4', '5': '5', '9': '9', add9: 'add9' };
/** T5: the strummed chords of a drill in order (three strings or more), each as a box picture with its name. */
export function strummedChords(ns: ExpNote[]): { beat: number; sig: string; box: Diagram; name: string }[] {
  const by = new Map<number, ExpNote[]>();
  for (const n of ns) if (n.chordId !== undefined && n.string) by.set(n.chordId, [...(by.get(n.chordId) ?? []), n]);
  return [...by.values()]
    .filter((g) => new Set(g.map((n) => n.string)).size >= 3)
    .map((g) => {
      const c = readChord(g.filter((n) => n.technique !== 'dead').map((n) => n.pitch), { exact: CHORD_Q });
      const name = c ? `${PC_NAME[c.root]}${Q_SHOW[c.quality] ?? ''}${c.bass !== undefined ? `/${PC_NAME[c.bass]}` : ''}` : '';
      return { beat: Math.min(...g.map((n) => n.beat)), sig: g.map((n) => `${n.string}:${n.fret}`).sort().join(','), box: boxOfNotes(g), name };
    })
    .sort((a, b) => a.beat - b.beat);
}

/** Guitar / bass drill as tab (spec AJ): string / fret, technique marks above, fingers or strokes below, result colours. */
export function DrillTab({ drill, fingering = false, picking = false, result, beat = -1, upTo, live, cue = false, prior, lang = 'en', leftHanded }: { /** For the finger row's label and the chord boxes' captions. */ lang?: 'he' | 'en'; leftHanded?: boolean; /** Slice 5: the running take's settled notes (live marks). */ live?: LiveTake | null; /** The count-in is running: the first digit pulses. */ cue?: boolean; /** The last take of this item (its ticks, faded, under the review's). */ prior?: TakeMetrics | null; drill: Drill; fingering?: boolean; picking?: boolean; result?: TakeMetrics | null; /** Beat of the running take (−1 idle): the window follows it. */ beat?: number; /** Only the notes before this beat (the written bars of a free-choice drill). */ upTo?: number }) {
  const ns = upTo === undefined ? drill.notes : drill.notes.filter((n) => n.beat < upTo - 1e-6);
  const timingMs = result ? markWin(result) : 0;
  const perNote = result ? result.perNote : [];
  const byKey = new Map<string, NoteResult>();
  for (const r of perNote) byKey.set(noteKey(r.exp), r);
  const lv = result ? null : liveIndex(live);
  const pf = result ? priorFor(prior) : null;
  // SPEC-PLAYBACK-VISUAL §4: a preview playing — the digits sounding now, lit in one tone (the audio clock)
  const soundingNow = useDemoSounding(drill.itemId);
  const soundKeys = soundingNow?.length ? new Set(soundingNow.map((n) => `${n.midi}@${n.beat.toFixed(4)}`)) : null;
  const cols: { lit?: boolean; pos: { str: number; fret: number | 'x' }[]; dur: number; at: number; top?: string; bottom?: string; mark?: NoteMark; dev?: number | null; lmark?: NoteMark; ldev?: number | null; pmark?: NoteMark; pdev?: number | null }[] = [];
  const seen = new Set<number>();
  const k = qOf(drill);
  for (const n of ns) {
    if (n.chordId !== undefined) {
      if (seen.has(n.chordId)) continue;
      seen.add(n.chordId);
    }
    const group = n.chordId === undefined ? [n] : ns.filter((x) => x.chordId === n.chordId);
    const pos = group.filter((x) => x.string).map((x) => ({ str: x.string!, fret: x.technique === 'dead' ? ('x' as const) : (x.fret ?? 0) }));
    if (!pos.length) continue;
    const tech = n.technique && TECH_SYM[n.technique] ? TECH_SYM[n.technique]! + (n.bendCents && n.technique !== 'vibrato' ? (n.bendCents >= 200 ? ' full' : ' ½') : '') : undefined;
    // T1: fingers of single notes only — a chord's fingers are in its box (T5), not one digit under a stack.
    const bottom = picking ? (n.stroke ? STROKE_SYM[n.stroke] : undefined) : fingering && n.finger && group.length === 1 ? (n.finger >= 5 ? 'T' : String(n.finger)) : undefined;
    const ms = result ? group.map((x) => markOf(byKey.get(noteKey(x)), timingMs)) : [];
    const mark = result ? worstMark(ms) : undefined;
    // The tick of the note that set the mark (early / late), its offset in ms.
    const dev = mark === 'early' || mark === 'late' ? (byKey.get(noteKey(group[ms.indexOf(mark)]))?.dev ?? null) : null;
    // Live: a column shows once all its notes are settled (a chord is one mark: its worst note's).
    const lms = lv ? group.map((x) => (lv.has(noteKey(x)) ? markOf(lv.get(noteKey(x)), live!.win) : null)) : [];
    const lmark = lv && lms.every((x) => x !== null) ? worstMark(lms as NoteMark[]) : undefined;
    const ldev = lmark === 'early' || lmark === 'late' ? (lv!.get(noteKey(group[lms.indexOf(lmark)]))?.dev ?? null) : null;
    const pr = pf ? pf.at(group) : null;
    cols.push({ lit: !!soundKeys && group.some((x) => soundKeys.has(`${x.pitch}@${x.beat.toFixed(4)}`)), pos, dur: Math.max(0.25, n.dur * k), at: n.beat, top: tech, bottom, mark, dev, lmark, ldev, pmark: pr?.mk, pdev: pr?.dev ?? null });
  }
  // The count-in cue: the column of the first note.
  const firstCol = cols.length ? cols.reduce((a, c) => (c.at < a.at ? c : a)) : null;
  const strings = drill.spec.tuning ? tuningById(drill.spec.tuning).open.length : isBassDrill(drill) ? 4 : 6;
  // Bass "lock with the kick": where the kick lands, marked under the tab column that falls on it.
  const kicks = new Set(isBassDrill(drill) && drill.drums ? drillDrumHits(drill).filter((h) => h.d === 'k').map((h) => Math.round(h.beat * 1e3)) : []);
  // B2 (0.64): the whole drill, two bars a line (bar lines where the music has them), in a window that follows the beat.
  const perLine = (drill.meter || 4) * (denseOnPhone(drill, drill.meter || 4) || (phone() && cols.length > 12) ? 1 : 2);
  // Mixed meters (prog timeline, GUITAR_DEEPENING P2): lines of whole bars from the time map, bar lines at each bar's
  // real length and the time signature where it changes — not a constant bar.
  const sl = hasTimeline(drill) ? staffLines(drill, 8) : null;
  const lineOf = (at: number) => (sl ? Math.max(0, sl.findIndex((l) => at * k < l.to - 1e-6)) : Math.floor(at / perLine + 1e-6));
  const lines: (typeof cols)[] = [];
  for (const c of cols) (lines[lineOf(c.at)] ??= []).push(c);
  for (let i = 0; i < Math.max(lines.length, sl?.length ?? 0); i++) lines[i] ??= [];
  const firstBad = result ? lines.findIndex((l) => l.some((c) => c.mark && c.mark !== 'ok')) : -1;
  // The window follows the running beat by line (a timeline's lines differ in length).
  const lineBeat = sl && beat >= 0 ? Math.max(0, lineOf(beat)) * perLine : beat;
  // T5: strummed chords (three strings or more) — the chord now and the next one as small boxes with fingers; the tab
  // then shows one line at a time so the screen still fits a phone.
  const chordGroups = useMemo(() => strummedChords(ns), [drill, upTo]); // eslint-disable-line react-hooks/exhaustive-deps
  const { from, pager } = useLineWindow(lines.length, lineBeat, perLine, Math.max(0, firstBad), chordGroups.length ? 1 : 2, undefined, lang);
  const ci = chordGroups.length ? Math.max(0, chordGroups.reduce((k, g, i) => (g.beat <= beat + 0.02 ? i : k), 0)) : -1;
  const nextCi = ci >= 0 ? chordGroups.findIndex((g, i) => i > ci && g.sig !== chordGroups[ci].sig) : -1;
  const fingerLabel = !picking && fingering && cols.some((c) => c.bottom) ? GT.fingerRow[lang] : undefined;
  return (
    <div className="drill-staff drill-tab" data-tab-lines={lines.length} {...(sl ? { 'data-tab-bars': sl.map((l) => l.bars.map((b) => b.cur).join(' ')).join(' | ') } : {})}>
      <PlayProgress itemId={drill.itemId} />
      {ci >= 0 && <ChordPair now={chordGroups[ci].box} next={nextCi >= 0 ? chordGroups[nextCi].box : null} nowName={chordGroups[ci].name} nextName={nextCi >= 0 ? chordGroups[nextCi].name : undefined} lang={lang} leftHanded={leftHanded} />}
      {lines.slice(from, from + (ci >= 0 ? 1 : 2)).map((l, i) =>
        l.length ? (
          <TabLine
            bottomLabel={fingerLabel}
            key={from + i}
            now={beat >= 0 && !result && lineOf(beat) === from + i ? glidePos(l.map((c) => c.at), sl?.[from + i] ? sl[from + i].to / k : (from + i + 1) * perLine, beat, 0) : -1}
            lit={soundKeys ? l.map((c) => (c.lit ? 'one' : undefined)) : undefined}
            cols={l.map(({ mark: _m, at: _a, lmark: _lm, ldev: _ld, pmark: _pm, pdev: _pd, lit: _l, ...c }) => ({ ...c, ...(kicks.has(Math.round(_a * 1e3)) ? { kick: true } : {}) }))}
            live={lv ? { marks: l.map((c) => c.lmark), devs: l.map((c) => c.ldev ?? null) } : undefined}
            prior={pf ? { marks: l.map((c) => c.pmark), devs: l.map((c) => c.pdev ?? null) } : undefined}
            cue={cue && !result && firstCol && l.includes(firstCol) ? l.indexOf(firstCol) : undefined}
            spacing={phone() ? 30 : 40}
            extras={(() => {
              // played notes not in the tab: a small ✕ above the top string where they were played
              const end = sl?.[from + i] ? sl[from + i].to / k : (from + i + 1) * perLine;
              const start = sl?.[from + i] ? sl[from + i].from / k : (from + i) * perLine;
              const fs = ((result ? result.extras : live?.extras) ?? []).filter((e) => e.beat >= start - 1e-6).map((e) => extraIndex(l.map((c) => c.at), e.beat, end)).filter((f): f is number => f !== null);
              return fs.length ? fs : undefined;
            })()}
            ahead={beat >= 0 && !result && lineOf(beat) !== from + i}
            marks={result ? l.map((c) => c.mark) : undefined}
            win={result ? timingMs : (live?.win ?? timingMs)}
            strings={strings}
            // T2: the rhythm under the tab — each column's start and length in quarters from the line's start
            rhythm={(() => {
              const start = sl?.[from + i] ? sl[from + i].from / k : (from + i) * perLine;
              return { at: l.map((c) => (c.at - start) * k), dur: l.map((c) => c.dur), group: drill.pulse === 8 ? 1.5 : 1 };
            })()}
            {...(sl?.[from + i] ? { bars: sl[from + i].bars.map((b, j) => ({ len: b.len, sig: b.sig ?? (from + i === 0 && j === 0 ? b.cur : undefined) })), at: l.map((c) => c.at * k - sl[from + i].from) } : {})}
          />
        ) : (
          <div key={from + i} className="tab-rest-line" />
        ),
      )}
      {pager}
    </div>
  );
}

/**
 * B3: a free-choice drill shows only its chord chart — bars with the chord and one slash a beat, the bar being played
 * marked. From `fromBeat` on (a written start comes before it in notation / tab).
 */
export function ChartView({ drill, beat = -1, fromBeat = 0, result, loop, lang = 'en', compact = false, roles }: { /** Note-role dots per bar while the take runs (§4.7). */ roles?: NoteRole[][] | null; /** Under written bars (notation / tab above it): the compact chart, one screen. */ compact?: boolean; drill: Drill; beat?: number; fromBeat?: number; /** After the take: the bars' rule results (slice 8). */ result?: TakeMetrics | null; /** Bars picked on the error map for a loop (hatched). */ loop?: [number, number] | null; lang?: Lang }) {
  const meter = drill.meter || 4;
  const first = Math.floor(fromBeat / meter + 1e-6);
  // Slice 8: the shared chord chart — four bars a row, the rows around the bar being played (one screen).
  const cells = drillCells(drill, result)
    .map((c, i) => (!result && roles?.[i]?.length ? { ...c, dots: roles[i] } : c))
    .slice(first);
  return <ChordChart cells={cells} meter={meter} beat={beat >= 0 ? beat - first * meter : -1} first={first} lang={lang} size={compact ? 'compact' : 'full'} fill={!compact} loop={loop ? [loop[0] - first, loop[1] - first] : null} attrs={{ 'data-chart-only': 1 }} />;
}

/** B11: an ear drill before its result — what to do, and which bars the band plays and which are yours. */
export function EarCard({ drill, beat = -1, lang, bpm, roles }: { drill: Drill; beat?: number; lang: Lang; bpm?: number; /** Note-role dots per bar while a rule-card take runs (§4.7). */ roles?: NoteRole[][] | null }) {
  const meter = drill.meter || 4;
  const bars = Math.ceil(drill.beats / meter - 1e-6);
  const band = (bar: number) => (drill.listen?.windows ?? []).some(([a, b]) => bar * meter >= a - 1e-6 && bar * meter < b - 1e-6);
  const dense = !!drill.phrase && bars > 8;
  // Phrases by ear: hear the call again, or slowed, before the take (never during it).
  const [playing, setPlaying] = useState<null | 'call' | 'slow'>(null);
  const stopRef = useRef<AbortController | null>(null);
  useEffect(() => () => stopRef.current?.abort(), []);
  // AUDIT-BY-EAR §6.1 Q4 (owner 2026-12-12): the hearings allowance, shown before and after "Hear again" (a reload keeps
  // the count: it lives on the pending call)
  const allow = drill.spec.salt ? hearingAllowance(drill.spec) : null;
  const [replays, setReplays] = useState(() => (drill.spec.salt ? (pendingCall(drill.itemId)?.replays ?? 0) : 0));
  const hear = allow !== null ? hearingLine(allow, replays) : null;
  const replay = async (rate: number, which: 'call' | 'slow') => {
    stopRef.current?.abort();
    if (playing === which) return setPlaying(null);
    // AUDIT-BY-EAR G3: every hearing before the take is counted on the take's call (stored with the take; never a pass rule)
    if (drill.spec.salt) {
      noteReplay(drill.itemId);
      setReplays((n) => n + 1);
    }
    const ac = new AbortController();
    stopRef.current = ac;
    setPlaying(which);
    try {
      await piano.unlock();
      const s = callSound(drill, bpm ?? drill.startBpm, rate);
      await piano.play(s.events, s.length, ac.signal);
    } catch {
      /* stopped */
    }
    if (stopRef.current === ac) setPlaying(null);
  };
  return (
    <div className="ear-card" data-ear-card="1">
      <p className="ear-ask">{drill.listen?.ask[lang]}</p>
      {/* owner 2026-12-20 (earChunks.ts): a long call grows in chunks — which part is heard now, and that only the whole call counts */}
      {drill.chunk && beat < 0 && (
        <p className={`ear-chunk${drill.chunk.len < drill.chunk.of ? ' practice' : ''}`} data-chunk={`${drill.chunk.len}/${drill.chunk.of}`} role="status" dir="auto">
          {chunkLine(drill.chunk)[lang === 'he' ? 'he' : 'en']}
        </p>
      )}
      {(drill.phrase || allow !== null) && beat < 0 && (
        <div className="ear-replay" data-phrase-replay="1">
          <Button size="sm" variant={playing === 'call' ? 'primary' : 'ghost'} onClick={() => void replay(1, 'call')} data-replay="call">
            {lang === 'he' ? 'לשמוע שוב' : 'Hear again'}
          </Button>
          <Button size="sm" variant={playing === 'slow' ? 'primary' : 'ghost'} onClick={() => void replay(REPLAY_SLOW, 'slow')} data-replay="slow">
            {lang === 'he' ? 'לאט יותר' : 'Slower'}
          </Button>
        </div>
      )}
      {hear && beat < 0 && (
        <p className={`ear-hear-left${hear.practice ? ' practice' : ''}`} data-hear-left={allow! - 1 - replays} role="status">
          {hear.line[lang === 'he' ? 'he' : 'en']}
        </p>
      )}
      {/* Long phrases (8 bars of a form: 16 bars in all): one line per bar — the chord only, Listen / You by colour. */}
      {dense && (
        <p className="ear-legend">
          <span className="band">{lang === 'he' ? 'הקשבה' : 'Listen'}</span> <span className="you">{lang === 'he' ? 'אתם' : 'You'}</span>
        </p>
      )}
      {/* Slice 8: the shared chord chart — Listen / You per bar, the chords (trading fours), a rule's target note. */}
      <ChordChart
        cells={Array.from({ length: bars }, (_, i): ChartCell => {
          const c = drill.chart ? drillCells(drill)[i] : undefined;
          const role = band(i) ? 'band' : 'you';
          const dots = role === 'you' && roles?.[i]?.length ? { dots: roles[i] } : {};
          return c ? { ...c, role, ...(role === 'band' ? { target: undefined } : {}), ...dots } : { role, ...(dense ? { chord: undefined } : {}), ...dots };
        })}
        meter={meter}
        beat={beat}
        lang={lang}
        size={dense || bars > 8 ? 'compact' : 'full'}
        fill
        attrs={{ 'data-ear-bars': bars }}
      />
    </div>
  );
}

/** SPEC-PLAYBACK-VISUAL §2.4: a thin line atop the score card while a preview plays — its share of the timeline, ending
 *  with the sound. Sticky (it stays while the staff scrolls a line) and of no height (never a scroll at 320 / 390 px). */
export function PlayProgress({ itemId }: { itemId: string }) {
  const p = useDemoProgress(itemId);
  if (p === null) return null;
  return (
    <div className="pv-progress" data-play-progress={p.toFixed(3)} aria-hidden="true">
      <i style={{ transform: `scaleX(${p.toFixed(4)})` }} />
    </div>
  );
}

/** A small picture of each ornament sign (LTR, like the music), for the legend under the staff. */
function OrnIcon({ k }: { k: OrnKind }) {
  return (
    <svg className="orn-icon" viewBox="0 0 24 12" aria-hidden="true" style={{ direction: 'ltr' }}>
      {k === 'trill' ? (
        <text x={12} y={10} textAnchor="middle" fontStyle="italic" fontWeight={700} fontSize={11}>
          tr
        </text>
      ) : k === 'turn' ? (
        <path d="M4 8c0-3 4-4 6-1.5s2 3 4 3 4-1 4-3-3-3-4-1.5" fill="none" strokeWidth={1.8} strokeLinecap="round" />
      ) : (
        <>
          <path d="M3 8l3-4 3 4 3-4 3 4 3-4 3 4" fill="none" strokeWidth={1.8} strokeLinejoin="round" />
          {k === 'mordent' && <path d="M12 1v10" strokeWidth={1.6} />}
        </>
      )}
    </svg>
  );
}

/** How the signs on this staff are played (one line): each kind's name and the notes of its first use. */
export function OrnamentLegend({ drill, lang }: { drill: Drill; lang: Lang }) {
  // note names spelled in the key (F♯ in G, G♭ in D♭)
  const k = keyName(drill.keySig);
  const items = ornamentLegend(drill.ornaments ?? [], drill.notes, lang, (m) => { const sp = spellIn(m, k, drill.sharps); return sp.letter + (sp.acc === 1 ? '♯' : sp.acc === -1 ? '♭' : ''); });
  return (
    <p className="orn-legend" data-orn-legend={items.map((x) => x.kind).join(' ')}>
      {items.map((x) => (
        <span key={x.kind} className="orn-item">
          <OrnIcon k={x.kind} />
          {x.name} <bdi>{x.how}</bdi>
        </span>
      ))}
    </p>
  );
}

export type MarkKind = 'ok' | 'early' | 'late' | 'wrong' | 'missed' | 'extra';
/** The shared staff's marks in the legend's order (the piece coach's: right, early, late, not played, wrong note). */
export const MARK_KINDS: readonly MarkKind[] = ['ok', 'early', 'late', 'missed', 'wrong'];
/** ONE set of words for the staff's marks (design harvest 2026-12-21: the piece coach's legend and the drills' were two;
 *  "Not played" is the piece coach's word for a written note with nothing heard, "Wrong note" the feedback lines'). */
const MARK_WORDS: Record<Lang, Record<MarkKind, string>> = { he: { ok: 'נכון', early: 'מוקדם', late: 'מאוחר', wrong: 'צליל שגוי', missed: 'לא ניגנתם', extra: 'צליל נוסף' }, en: { ok: 'Correct', early: 'Early', late: 'Late', wrong: 'Wrong note', missed: 'Not played', extra: 'Extra note' } };

/** One mark as a small picture (the same shapes the staff draws): a head in its mark's colour (early / late: the
 *  timing tone, as the staff paints it, with its tick), the ✕ of a note played that is not in the score. */
function MarkIcon({ k }: { k: MarkKind }) {
  if (k === 'extra')
    return (
      <svg className="mk-icon mk extra" viewBox="0 0 30 14" aria-hidden="true" style={{ direction: 'ltr' }}>
        <path d="M11.6 3.6L18.4 10.4M18.4 3.6L11.6 10.4" className="mk-x mk-extra-x" />
      </svg>
    );
  return (
    <svg className={`mk-icon mk ${k}`} viewBox="0 0 30 14" aria-hidden="true" style={{ direction: 'ltr' }}>
      <ellipse cx={k === 'wrong' ? 11 : 15} cy={7} rx={5.4} ry={4} transform={`rotate(-20 ${k === 'wrong' ? 11 : 15} 7)`} className="mk-head" />
      {k === 'early' && <rect x={2} y={5.3} width={6} height={3.4} rx={1.1} className="mk-tick early" />}
      {k === 'late' && <rect x={22} y={5.3} width={6} height={3.4} rx={1.1} className="mk-tick late" />}
      {/* a wrong note: the written head a hollow target, the note played in red beside it (as the staff draws it) */}
      {k === 'wrong' && <ellipse cx={22} cy={5} rx={5} ry={3.7} transform="rotate(-20 22 5)" className="mk-ghost" />}
    </svg>
  );
}

/** The key to the staff's marks (shape + word in ink, never colour-only text; the shapes are LTR like the music), on one
 *  line under the staff (the kit's inline Legend: the piece coach's form, design harvest 2026-12-21). The ONE marks legend
 *  of the shared staff: the piece coach, the drills' review, a placement probe. */
export function MarkLegend({ lang, kinds = MARK_KINDS }: { lang: Lang; /** Only the marks a view draws (an untimed take: right and wrong). */ kinds?: readonly MarkKind[] }) {
  const L = lang === 'he' ? 'he' : 'en';
  return <Legend inline lang={L} items={kinds.map((k) => ({ id: k, mark: <MarkIcon k={k} />, label: MARK_WORDS[L][k] }))} className="staff-legend" data-mark-legend="1" />;
}

export function EvennessStrip({ m, lang }: { m: TakeMetrics; lang: Lang }) {
  const W = 300;
  const H = 70;
  const res = m.perNote;
  const max = 80;
  const bw = W / Math.max(1, res.length);
  return (
    <figure className="drill-chart">
      <figcaption>{TX[lang].evenness}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={TX[lang].evenness} style={{ direction: 'ltr' }}>
        <line x1={0} x2={W} y1={H / 2} y2={H / 2} className="axis" />
        {res.map((r, i) => {
          const d = r.dev ?? 0;
          const h = (Math.max(-max, Math.min(max, d)) / max) * (H / 2 - 4);
          const cls = !r.played ? 'miss' : !r.ok ? 'bad' : Math.abs(d) > 40 ? 'warn' : 'good';
          return <rect key={i} x={i * bw + 1} width={Math.max(1, bw - 2)} y={h < 0 ? H / 2 + h : H / 2 - h} height={Math.max(1.5, Math.abs(h))} className={`bar ${cls} ${r.exp.hand}`} />;
        })}
        {m.glitches.map((g) => (
          <circle key={`g${g}`} cx={g * bw + bw / 2} cy={6} r={3} className="glitch" />
        ))}
      </svg>
    </figure>
  );
}

export function VelocityCurve({ m, lang, drill, cal }: { m: TakeMetrics; lang: Lang; /** B14: with the drill, the same stepped bars and target outlines as the live row. */ drill?: Drill; cal?: DrillCalibration }) {
  const pts = m.perNote.filter((r) => r.played);
  if (pts.length < 2) return null;
  // MEASUREMENT-AUDIT B14: the "Why?" sheet reads like the live velocity bars — four steps of the calibrated range, the
  // target as a hollow outline, a thick top on an accented note — not raw vel/127 dots.
  if (drill)
    return (
      <figure className="drill-chart" data-vel-curve="bars">
        <figcaption>{TX[lang].velocity}</figcaption>
        <VelocityBars bars={velBars(drill, m.perNote, cal)} />
      </figure>
    );
  const W = 300;
  const H = 60;
  return (
    <figure className="drill-chart">
      <figcaption>{TX[lang].velocity}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={TX[lang].velocity} style={{ direction: 'ltr' }}>
        {pts.map((r, i) => (
          <circle key={i} cx={(i + 0.5) * (W / pts.length)} cy={H - 4 - ((r.played!.vel / 127) * (H - 8))} r={2.6} className={`vdot ${r.exp.hand} ${r.exp.accent ? 'acc' : ''}`} />
        ))}
      </svg>
    </figure>
  );
}

/** Play a drill once: count-in, metronome, record; resolves with the analysis. */
/** The noteheads of the two hands, as the staff draws them (the legend's swatches). */
const Head = ({ along }: { along: boolean }) => (
  <svg className={`al-head${along ? ' al-along' : ''}`} width="16" height="12" viewBox="0 0 16 12" aria-hidden="true">
    <ellipse cx="8" cy="6" rx="5" ry="3.7" transform="rotate(-20 8 6)" />
  </svg>
);
/** SPEC-LH-FOUNDATIONS Q6 (owner 2026-12-19): the legend of a one-hand item's two hands: the other one is shown, never sounded in a take. */
/** The staff's one legend (the kit's Legend; every set of marks has one): a one-hand item's two hands, and after a take
 *  the marks it left on the staff (only the kinds drawn). Nothing when there is neither. */
/** Coordinator 2026-12-21 (every set of marks has a legend): the touch marks' words, by the shape the staff draws. */
const TOUCH_WORDS: Record<Lang, Record<TouchMark, string>> = {
  en: { short: 'Cut short', long: 'Rang on', roll: 'Rolled chord', voiced: 'Top note sang', flat: 'Top note not out', soft: 'Too soft', thumb: 'Bump after the thumb', jump: 'Jump in loudness', peak: 'Peak too early', blur: 'Pedal blurred', extra: 'Accent not written', gap: 'Hesitation', land: 'Late landing' },
  he: { short: 'קוצר', long: 'נמשך הלאה', roll: 'אקורד מפוזר', voiced: 'הצליל העליון בלט', flat: 'הצליל העליון לא בלט', soft: 'חלש מדי', thumb: 'הדגשה אחרי האגודל', jump: 'קפיצה בעוצמה', peak: 'שיא מוקדם מדי', blur: 'הפדל ערבב', extra: 'הדגשה שלא כתובה', gap: 'היסוס', land: 'נחיתה מאוחרת' },
};
/** A touch mark as the staff draws it (markLayer touchShape), by a plain head. */
function TouchIcon({ k }: { k: TouchMark }) {
  const sh = touchShape(k, 15, 13, 5);
  return (
    <svg className="mk-icon tm-icon mk-touch" viewBox="0 -6 30 32" aria-hidden="true" style={{ direction: 'ltr' }}>
      <ellipse cx={15} cy={13} rx={5.4} ry={4} transform="rotate(-20 15 13)" className="tm-head" />
      {sh?.tag === 'circle' ? <circle {...sh.attrs} className={sh.cls} /> : sh ? <path {...sh.attrs} className={sh.cls} /> : null}
    </svg>
  );
}

export function AlongLegend({ other, lang, graded = false, marks = [], touch = [] }: { other: 'L' | 'R' | null; lang?: Lang; /** The keyboard heard that hand too: it was graded, with the same marks (bothHands.ts). */ graded?: boolean; /** The mark kinds on the staff after a take. */ marks?: readonly MarkKind[]; /** The touch marks on the staff after a take. */ touch?: readonly TouchMark[] }) {
  const he = lang === 'he';
  const items: LegendItem[] = [];
  if (other) {
    // one line under the staff (the approved harvest mockup, frame 6): the hand and its state in two or three words
    const mine = other === 'R' ? (he ? 'שמאל' : 'Left') : he ? 'ימין' : 'Right';
    const theirs = other === 'R' ? (he ? 'ימין' : 'Right') : he ? 'שמאל' : 'Left';
    items.push({ id: 'mine', mark: <Head along={false} />, label: he ? `${mine}: נבדק` : `${mine}: graded` });
    items.push({ id: 'along', mark: <Head along />, label: graded ? (he ? `${theirs}: גם נבדק` : `${theirs}: graded too`) : he ? `${theirs}: להצגה בלבד` : `${theirs}: shown only` });
  }
  for (const k of marks) items.push({ id: k, mark: <MarkIcon k={k} />, label: MARK_WORDS[he ? 'he' : 'en'][k] });
  for (const k of touch) items.push({ id: `t-${k}`, mark: <TouchIcon k={k} />, label: TOUCH_WORDS[he ? 'he' : 'en'][k] });
  if (!items.length) return null;
  return <Legend inline items={items} lang={he ? 'he' : 'en'} className="staff-legend" data-along-legend={other ?? undefined} data-mark-kinds={marks.length ? marks.join(' ') : undefined} data-touch-kinds={touch.length ? touch.join(' ') : undefined} />;
}

/** The band has a drummer, so the click may stop after the count-in. A piano or a bass alone does not keep the beat. */
export const bandKeepsTime = (drill: Drill): boolean => !!drill.drums && drillDrumHits(drill).length > 0;

/** The band part of a bass drill as audio events (B5 drums, B11 ear prompts), in seconds from the timeline's start. */
export function backingEvents(drill: Drill, beatS: number, drums: boolean, clock?: (beat: number) => number): NoteEvent[] {
  // piano.play schedules 60 ms ahead, playTimeline 120 ms: shift by the difference so both share one clock.
  // Timeline drills (mixed meters, a tempo map): the click plan's clock; lengths in beats at the local tempo.
  const at = (b: number) => 0.06 + (clock ? clock(b) : (drill.meter + b) * beatS);
  const len = (b: number, l: number) => (clock ? clock(b + l) - clock(b) : l * beatS);
  const out: NoteEvent[] = [];
  if (drums && drill.drums) {
    const PERC = { k: 'kick', s: 'snare', h: 'hat', r: 'rim', 'tom-hi': 'tom-hi', 'tom-lo': 'tom-lo', crash: 'crash' } as const;
    for (const h of drillDrumHits(drill)) out.push({ midi: 36, start: at(h.beat), duration: 0.2, velocity: h.d === 'h' ? 0.4 : h.d === 'r' ? 0.6 : h.d === 'crash' ? 0.7 : 0.85, perc: PERC[h.d] });
  }
  // The harmony band (bassBand.ts / bandTimeline.ts): comping on the same clock, only where the drums may play (headphones / MIDI).
  if (drums) for (const h of drillBandHits(drill)) for (const m of h.notes) out.push({ midi: m, start: at(h.beat), duration: len(h.beat, h.len), velocity: h.vel, inst: 'piano' });
  // Drums course: the band's bass line (roots on the groove's kick, or walking in swing).
  if (drums) for (const n of bandBass(drill)) out.push({ midi: n.midi, start: at(n.beat), duration: len(n.beat, n.len), velocity: n.vel, inst: 'bass' });
  // PROG_ENGINE: the band doubles the written line (a unison riff): bass on the bass, guitar / keys on the piano for now.
  if (drums) for (const n of unisonLine(drill)) out.push({ midi: n.midi, start: at(n.beat), duration: len(n.beat, n.len), velocity: n.vel, inst: n.inst === 'bass' ? 'bass' : 'piano' });
  for (const n of drill.listen?.notes ?? [])
    for (const m of n.midi) out.push(n.perc ? { midi: m, start: at(n.beat), duration: len(n.beat, n.dur), velocity: n.vel ?? 0.45, perc: n.perc } : { midi: m, start: at(n.beat), duration: len(n.beat, n.dur), velocity: n.inst === 'bass' ? 0.85 : 0.5, inst: n.inst === 'bass' ? ('bass' as const) : ('piano' as const) });
  return out;
}

/** Play a drill once: count-in, metronome, record; resolves with the analysis. */
/** Owner 2026-12-03: a note this long before beat 0 (at most half a beat) still counts — early, not missing. */
export const PRE_ROLL_MS = 250;

export function DrillTake({ line, drill: drillIn, bpm, lang, onDone, onBeat, drumsOk, onDrums, kit, hold = false, startOn = 0, autoStart = false, liveMarks = false, onLive, onCount, onTaking, onHeard, hear = true, hearCost = null, onHear, brief, briefAutoMs, cal: calIn, help, tempoShown = false, ctlSlot, gateHost, look: lookCtx }: { /** SPEC-READ-PREVIEW (owner 2026-12-22): where the host places a passage's timed look — the level test's probe level, its burn scope and what a burn does (ui/LookPage.tsx). Absent: the drill's own level and stage. */ look?: LookCtx; /** Design harvest 2026-12-21 (the take frame, mockup frame 6): the take's one compact line while it plays — what, the tempo
   *  (now / the target) and Pause, which toggles to Resume in the same place. A host with its own line (the piece coach, a coach
   *  run's strip) passes none. */ line?: { /** The exercise signature, beside the name. */ sig?: ExerciseSig; what: ReactNode; target?: number | null }; /** Owner 2026-12-18: the host's slot at the top of the exercise for the one-time timing check (the piece coach: the score above would push it below the fold); undefined = the card stands in place of Start, null = the slot is not mounted yet. */ gateHost?: HTMLElement | null; /** Owner 2026-12-11: the coach strip's own row (key session, By topic, the workout) — the take's start/stop control is drawn there (TakeButton, sm), no second one at the foot of the screen. */ ctlSlot?: HTMLElement | null; /** Owner 2026-12-22 (drills/takeAids.ts): what Listen costs this take (a sight take: its reading) — the one line under Listen, said before the press. */ hearCost?: Measured; /** Called when Listen starts. */ onHear?: () => void; /** The host's task line already shows the take's tempo (the piece coach: "♩ = 82 / 140"): no second "♩ = 82" before the take. */ tempoShown?: boolean; /** A counter the host bumps when a note ended the speech that held this take: if it waits for a note to start, that note starts it (once the hold lifts, within 1.5 s). */ startOn?: number; /** Owner 2026-12-03 (the piece coach): Toni is speaking / the last result is on screen: a note on the keyboard does not start the take (only Play does). */ hold?: boolean; /** AUDIT-THEORY-HELP: the concept behind the take (undefined = the drill's level; null = none, e.g. a level test). */ help?: TheoryTarget | null; /** Owner 2026-11-26 (continuous practice): an open brief in a flowing run starts by itself after this long (the card shows a countdown; Ready or a note starts it sooner). */ briefAutoMs?: number; /** Owner 2026-11-24 (taskBrief.ts): the task's brief — open (a new kind: the card, and the count-in waits for Ready, never auto-starts) or only the compact line during the take. */ brief?: BriefProp; /** The Listen button beside Play (off in a level test: reading is measured). */ hear?: boolean; /** The count-in is running (true) or not: the score's first head pulses. */ onCount?: (on: boolean) => void; /** Owner rule 2026-12-18: the count-in or the take is running (the host's "at any moment of the take"). */ onTaking?: (on: boolean) => void; /** Rule-card items (§4.7 note roles): the improvised notes heard so far, in beats (null when the take ends). */ onHeard?: (notes: { beat: number; midi: number }[] | null) => void; /** Slice 5: grade each note as it is played and hand the marks to the score (practice); off = calm (the meter only). */ liveMarks?: boolean; /** The running take's settled notes (null when it ends). */ onLive?: (l: LiveTake | null) => void; /** Owner 2026-11-13: "Again" starts the take at once (count-in), no second Play press. */ autoStart?: boolean; drill: Drill; bpm: number; lang: Lang; cal: DrillCalibration; /** SPEC-DIAGNOSTIC-FEEDBACK §3.1: the third argument is the take's raw microphone frames (absent on MIDI / untimed takes). */ onDone: (m: TakeMetrics, played: PlayedNote[], frames?: readonly { t: number; hz: number | null }[]) => void; /** Beat index of the take (after the count-in; −1 when idle) — for a score cursor. */ onBeat?: (beat: number) => void; /** B5: headphones / line-in confirmed (undefined = never asked). An audio-routing choice only — it never passes anything. */ drumsOk?: boolean; onDrums?: (headphones: boolean) => void; /** Drums: the player's kit (map, velocity bands, practice-pad mode). */ kit?: KitProfile }) {
  // owner 2026-12-19: a one-hand step's other hand is attached once, here (otherHand.ts): the grade leaves what is played in it, it sounds
  // softly with the take until the learner plays it themselves, and both hands are graded when the keyboard heard both
  const drill = useMemo(() => withOtherHand(drillIn), [drillIn]);
  onDone = useKeptTakes(drill, bpm, onDone); // My recordings: every take is kept, mic takes with their audio (SPEC-PHRASE-STUDIO §6.1)
  const tx = TX[lang];
  const [phase, setPhase] = useState<'ready' | 'count' | 'play'>('ready');
  // SPEC-DAILY-WORKOUT §2: the take's real time runs from its first expected note (the count-in excluded)
  useEffect(() => {
    if (phase === 'count') takeCounting();
    else if (phase === 'play') takePlaying();
  }, [phase]);
  // SPEC-WORKOUT §5: a running take holds the workout's "time is up" until it ends
  const busy = phase !== 'ready';
  useEffect(() => (busy ? holdTake() : undefined), [busy]);
  // drills perf (review 1, S1): no background work while the take screen is open
  useEffect(() => holdPracticeScreen(), []);
  const [beat, setBeat] = useState(-1);
  const ac = useRef<AbortController | null>(null);
  // Slice 5: the pocket meter's state (the take so far), and whether its notes can be marked one by one.
  const [pocket, setPocket] = useState<LiveTake | null>(null);
  const markable = liveMarkable(drill);
  const rowKeys = useMemo(() => pocketRowKeys(drill), [drill]);
  // Velocity bars (§4.1): only for an item with a loudness, accent or velocity-evenness goal.
  const velOn = useMemo(() => velBarsShown(drill), [drill]);
  // Note roles (§4.7): rule-card items report the improvised notes heard so far.
  // rule-card items (note roles) and an improvisation stage (its live lead sheet: owner 2026-12-21) hear the notes as played
  const hearRoles = !!onHeard && (!!drill.goal.improv?.spans.length || !!drill.goal.stage) && !!drill.chart?.length;
  useEffect(() => {
    onCount?.(phase === 'count');
    onTaking?.(phase !== 'ready');
    // the one take frame (takeFrame.ts): the count-in and the take shrink the screen's chrome above the staff
    const release = phase !== 'ready' ? holdTaking() : undefined;
    return () => {
      release?.();
      if (phase !== 'ready') onTaking?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);
  // Drums (0.65): an e-kit by MIDI, or a practice pad by microphone (single-surface items only — never self-report).
  const drum = isDrumDrill(drill);
  // SPEC-INPUT-SOURCE: the one input decision (speech/inputSource.ts), live — a keyboard plugged in or out re-renders
  const input = useInputDecision(drill, { kitMic: !!kit?.mic });
  // ZOOMOUT-B (measurement trust): a timed take needs this route's (input x output) timing calibrated once — the gate
  // below runs it before the first timed take; a skip grades the take leniently ("timing may be off", no early / late).
  const routeSt = useRouteStatus(input.src, input.device);
  // the route's key goes to the evidence ring (why a screen asks for the check and another does not)
  const routeKeyNow = (() => {
    const r = liveRoute(input.src, input.device);
    return r ? routeKey(r) : 'none';
  })();
  // owner 2026-12-20: the check is asked only while the take waits to start (ready), never over a count-in or a running take
  const calNeeded = routeSt === 'needed' && !drill.untimed && !fakeTakeOn() && phase === 'ready';
  const routeLat = liveRouteMs(input.src, input.device);
  const uncal = routeSt === 'skipped';
  const cal = useMemo<DrillCalibration>(() => ({ ...calIn, ...(routeLat !== null ? { latencyMs: routeLat } : {}), ...(uncal ? { uncal: true } : {}) }), [calIn, routeLat, uncal]);
  const drumMidi = drum && input.src === 'midi';
  // An acoustic kit by microphone (calibrated): the basic groove levels, drums told apart by their sound (drumAcoustic).
  const acKit = drum && !drumMidi && kitKind(kit) === 'acoustic';
  const acoustic = acKit && !drill.drum?.mic && acousticOk(drill);
  const drumBlocked = drum && !drumMidi && !drill.drum?.mic && !acoustic;
  // A take whose drums were mostly not told apart: not counted (no pass, no fail) — the reason, and play again.
  const [voided, setVoided] = useState<{ en: string; he: string } | null>(null);
  const [silent, setSilent] = useState(false);
  // GUITAR-AUDIT B7: a guitar item with MIDI connected listens to MIDI unless the player chose the microphone — and says
  // which one it listens to (a keyboard left plugged in must not silently turn the guitar's mic checks off).
  const guitarItem = isGuitarDrill(drill);
  const [, setGIn] = useState(guitarInputPref);
  const useMidi = input.src === 'midi';
  // R3 (owner 2026-11-28: the D major session was graded by mic, 8 of 29 notes heard): a device that has had a keyboard
  // expects one — with none detected a keys take does not start (a flowing run stops) and the line says so, until the
  // player reconnects or takes the microphone for this session. R4: a keyboard lost mid-take ends the take uncounted.
  const [lostMidi, setLostMidi] = useState(false);
  const [, setMicPick] = useState(0);
  useEffect(() => {
    if (useMidi) setLostMidi(false);
  }, [useMidi]);
  // SPEC-PRACTICE-CAPTURE §1: a MIDI take may come — the data capture's stream opens now (only with its switch on)
  useEffect(() => (useMidi ? armCapture() : undefined), [useMidi]);
  const midiMissing = input.blocked || (lostMidi && !useMidi && !inputState().sessionMic);
  // PIANO_AUDIT A2: a piano drill whose goal is loudness, release or the pedal needs MIDI (the mic would pass it on notes alone).
  const pianoBlocked = !drum && !isGuitarDrill(drill) && !useMidi && micUnmeasurable(drill).length > 0;
  /** The browser can ask for MIDI and was never granted it: the blocked Play asks instead (one tap = the prompt). */
  const canConnect = midi.supported && !midi.enabled;
  // Input check (owner 2026-11-15): the strip above Play shows the signal arriving; the watchdog speaks up mid-take.
  const checkMode: InputCheckMode | null = drumBlocked || pianoBlocked ? null : drum ? (drumMidi ? 'drum-midi' : 'drum-mic') : useMidi ? 'midi' : 'mic';
  const [arm, setArm] = useState<{ start: number; due: number | null } | null>(null);
  useEffect(() => () => ac.current?.abort(), []);
  // the count-in's clicks (whole bars of the meter, at least 4 beats; a pickup's lead-in beats on top) for the meter's countdown
  // (owner 2026-12-14: the device's count-in setting — Settings → Sound or the toggle beside the tag — redraws it)
  const [ciPref] = useCountInPref();
  const { countIn: countInClicks, bars: ciBars } = useMemo(() => {
    try {
      return clickPlan(drill, Math.max(30, bpm));
    } catch {
      // (an unplayable drill: the old fallback, one bar)
      const m = drill.meter || 4;
      return { countIn: m, bars: 1 as const };
    }
  }, [drill, bpm, ciPref]); // eslint-disable-line react-hooks/exhaustive-deps
  // a take unmounted while it was getting ready (the host's Pause / Back during the audio unlock) never runs
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // HARMONY-REHARM §6: an item with its own sound (k-organ: the tonewheel organ) plays on it, then the player's sound comes back.
  useEffect(() => {
    if (!drill.sound) return;
    const before = piano.soundId;
    void piano.setSound(drill.sound);
    return () => void piano.setSound(before);
  }, [drill.sound]);
  // B5: drums under the take only when the mic can't hear them (headphones, line-in, or a MIDI bass); else the click.
  const drums = !!(drill.drums || drill.band) && (useMidi || drumsOk === true);
  const notice = clickNotice(drill);
  // A kit-only drum drill without a kit is blocked: no headphones question for a band it can't play under.
  const askDrums = !!(drill.drums || drill.band) && !useMidi && !drumBlocked && drumsOk === undefined && !!onDrums;
  const startRef = useRef<(() => Promise<void>) | null>(null);
  // 2026-12-09 (one take uploaded twice, k-sharm:hl-3b:9:R:op0): the auto count-in's start and a note on the keys (or Play)
  // could both start a take while the first still awaited the audio unlock (phase still 'ready'): two takes ran on the
  // same input and both were graded, stored and sent. One take at a time.
  const running = useRef(false);
  // An open brief (a new task kind) never auto-starts: the count-in waits for Ready (owner 2026-11-24).
  const briefOpen = !!brief?.open && !drill.untimed;
  const ownTask = !!drill.goal.stage && !isGuitarDrill(drill);
  // SPEC-PLAYBACK-VISUAL §2.5 (owner 2026-12-06, "basic squares while a passage plays, not in step with its length"): the
  // pocket meter measures the player's own timing — while a preview of this item plays it is hidden (its place kept),
  // the staff's playhead, lit heads and progress line carry the preview
  const previewing = useDemoProgress(drill.itemId) !== null;
  // Pause inside the take frame (design harvest 2026-12-21): the take stops ungraded (as About or Stop never grade an
  // aborted take), the frame stays (nothing moves), the line's Pause turns into Resume in its place; nothing starts by itself
  const [paused, setPaused] = useState(false);
  useEffect(() => (phase !== 'ready' ? holdPlayed() : undefined), [phase]);
  useEffect(() => (paused ? holdTaking() : undefined), [paused]);
  const autoGo = autoStart && !paused && !briefOpen && !drill.untimed && !askDrums && !drumBlocked && !pianoBlocked && !midiMissing && !calNeeded;
  // Owner 2026-11-26: in a flowing run (the coach) a new task's brief is read, then the count-in starts by itself.
  // Owner 2026-12-06 (Q41): about 4 s after the brief is spoken AND shown — the countdown waits for Toni's line (hold) —
  // with a Pause on the card; never a wait for Ready. Pause (or the "About" sheet) stops it: then Ready or a note.
  const [autoPaused, setAutoPaused] = useState(false);
  const briefAuto = briefAutoArmed({ autoMs: briefAutoMs, flowing: autoStart, open: briefOpen, noAuto: brief?.noAuto, hold: hold || paused, paused: autoPaused, blocked: !!drill.untimed || askDrums || drumBlocked || pianoBlocked || midiMissing || calNeeded });
  const [autoLeft, setAutoLeft] = useState(briefAuto ? Math.ceil((briefAutoMs ?? 0) / 1000) : 0);
  const autoTimer = useRef<number | null>(null);
  const briefAutoFired = useRef(false);
  useEffect(() => {
    if (!briefAuto || briefAutoFired.current) return;
    let n = Math.ceil((briefAutoMs ?? 0) / 1000);
    setAutoLeft(n);
    autoTimer.current = window.setInterval(() => {
      n -= 1;
      setAutoLeft(Math.max(0, n));
      if (n <= 0) {
        if (autoTimer.current !== null) window.clearInterval(autoTimer.current);
        autoTimer.current = null;
        briefAutoFired.current = true;
        void startRef.current?.();
      }
    }, 1000);
    return () => {
      if (autoTimer.current !== null) window.clearInterval(autoTimer.current);
      autoTimer.current = null;
      setAutoLeft(0);
    };
    // (again when the hold lifts; once it fired, never again on this mount)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [briefAuto]);
  const pauseAuto = () => {
    if (autoTimer.current !== null) window.clearInterval(autoTimer.current);
    autoTimer.current = null;
    setAutoLeft(0);
    setAutoPaused(true);
  };
  // AUDIT-THEORY-HELP-2026-12-01: the concept's "About" link, icon and sheet. Opening it cancels an auto count-in and stops a
  // running take (not graded, as Stop); while it (or its lesson) is open the take never starts on a note — Ready only after.
  const helpTarget = useMemo(() => (help === undefined ? theoryForDrill(drill) : help), [drill, help]);
  const theory = useLessonLink(helpTarget, lang, () => {
    if (autoTimer.current !== null) window.clearInterval(autoTimer.current);
    autoTimer.current = null;
    setAutoLeft(0);
    setAutoPaused(true);
    if (busy) ac.current?.abort();
  });
  const takeBlocked = askDrums || drumBlocked || pianoBlocked || midiMissing || calNeeded || !!drill.untimed || theory.busy;
  // SPEC-READ-PREVIEW (owner 2026-12-22): a fresh reading passage (or a quick study) gets a timed look on its own page before
  // the count-in; at the first meeting of any passage a key never starts the count-in (Start or the sustain pedal does), a
  // repeat starts on any key (ui/LookPage.tsx, the one path). The look ends by the time, Start or the pedal: the count-in.
  const goRef = useRef<() => Promise<void>>(async () => {});
  const look = useLook(drill, { ready: phase === 'ready' && !paused && !hold && !takeBlocked, ctx: lookCtx, onEnd: () => void goRef.current() });
  const lookRef = useRef(look);
  lookRef.current = look;
  const lookHolds = look.on || look.pending;
  usePedalStart(useMidi && phase === 'ready' && !paused && !takeBlocked && (look.on || (look.firstMeet && !lookHolds)), () => {
    if (lookRef.current.on) lookRef.current.end();
    void goRef.current();
  });
  // (a passage burned on return gets no more time: its count-in starts at once)
  useEffect(() => {
    if (look.startNow && phase === 'ready' && !takeBlocked) void goRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [look.startNow]);
  // A note on the keyboard (or any computer key) = Play: the count-in starts (owner 2026-11-21, hands stay on the keys);
  // on an open brief only after a reading moment; never during a look or at a passage's first meeting.
  const noteStarts = noteStartsTake({ ready: phase === 'ready', held: hold || paused, autoGo, silent, blocked: takeBlocked || lookHolds || look.firstMeet });
  useAnyNote(noteStarts, () => void startRef.current?.(), briefOpen ? BRIEF_ARM_MS : undefined);
  // what arms or holds this take, as it changes (the evidence of a stalled take: cloud/evidence.ts, one tap in Report a problem)
  useEffect(() => {
    recordHold('take', { phase, hold, noteStarts, autoGo, silent, src: input.src, cal: calNeeded, route: routeSt, routeKey: routeKeyNow, midiMissing, piano: pianoBlocked, drums: drumBlocked || askDrums, theory: theory.busy, untimed: !!drill.untimed, brief: briefOpen });
  }, [phase, hold, noteStarts, autoGo, silent, input.src, calNeeded, routeSt, routeKeyNow, midiMissing, pianoBlocked, drumBlocked, askDrums, theory.busy, drill.untimed, briefOpen]);
  // the note that ended the host's speech while this take was held is that take's start (not spent on the speech)
  const startAsk = useRef({ n: startOn, at: 0 });
  useEffect(() => {
    if (startAskDue(startAsk.current, startOn, noteStarts, performance.now())) void startRef.current?.();
  }, [startOn, noteStarts]);
  // once per mount — and not while the host holds (piece coach review 2 S1: Toni is still talking; the count-in
  // never cuts the brief, it starts when the hold lifts)
  const autoFired = useRef(false);
  useEffect(() => {
    if (!autoGo || hold || autoFired.current) return;
    autoFired.current = true;
    let went = false;
    const id = window.setTimeout(() => {
      went = true;
      void startRef.current?.();
    }, 0);
    return () => {
      window.clearTimeout(id);
      // a hold that came before the tick: try again when it lifts; once started, never again on this mount
      if (!went) autoFired.current = false;
    };
    // owner 2026-12-05: also when a block lifts (the one-time timing check saved or skipped, a keyboard reconnected) —
    // a flowing take then counts in by itself instead of waiting for one more Play press
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hold, autoGo]);
  if (drill.untimed) return <UntimedTake drill={drill} lang={lang} cal={cal} onDone={onDone} />;
  const startTake = async () => {
    // a Play press while held counts as the auto-start: the lifted hold never starts the take a second time (review 3 N1)
    autoFired.current = true;
    if (autoTimer.current !== null) window.clearInterval(autoTimer.current);
    autoTimer.current = null;
    setAutoLeft(0);
    brief?.onReady?.();
    // DEV ONLY (e2e / screenshots): a synthesized take through the real analysis, no audio.
    const fake = fakeTakeOn();
    if (fake) {
      const f = fakeTake(drill, bpm, cal, fake);
      const speed = fakeLiveOn();
      if (!speed) return onDone(f.m, f.played);
      // Played out in time (count-in, beats, onsets at their moments; no audio): the live marks and the meter.
      const abort = new AbortController();
      ac.current = abort;
      const beatMs = 60000 / bpm / speed;
      // the count-in in beats (a pickup bar counts a bar and the beats before the pickup: timeline.ts clickPlan)
      const ci = clickPlan(drill, bpm).countIn;
      const lastBeat = ci + Math.ceil(drill.beats) + 1;
      const t0 = performance.now();
      const upTo = (now: number): TakeMetrics => (f.hits ? analyzeDrumTake(drill, bpm, f.hits.filter((h) => h.on <= now)) : isGuitarDrill(drill) ? analyzeGuitarTake(drill, bpm, f.played.filter((p) => p.on <= now), cal) : analyzeTake(drill, bpm, f.played.filter((p) => p.on <= now), cal));
      setPhase('count');
      let shown = -1;
      await new Promise<void>((res) => {
        const id = window.setInterval(() => {
          if (abort.signal.aborted) return (window.clearInterval(id), res());
          const el = performance.now() - t0;
          const i = Math.floor(el / beatMs);
          if (i !== shown) {
            shown = i;
            setBeat(i);
            if (i >= ci) setPhase('play');
          }
          const now = (el - ci * beatMs) * speed;
          // the same clock as a real take: the written beat due now, stopped on the last note
          onBeat?.(now >= 0 ? cursorBeatAt(drill, bpm, now) : el / beatMs - ci);
          if (now >= -200 && markable) {
            const l = liveGrade(drill, upTo(now), bpm, now);
            setPocket(l);
            if (liveMarks) onLive?.(l);
          }
          if (now >= 0 && hearRoles) onHeard!(improvNotes(drill, bpm, f.played.filter((p) => p.on <= now)));
          if (i >= lastBeat) (window.clearInterval(id), res());
        }, 50);
      });
      setPocket(null);
      onLive?.(null);
      if (hearRoles) onHeard!(null);
      setPhase('ready');
      if (abort.signal.aborted) return;
      return onDone(f.m, f.played);
    }
    await piano.unlock();
    if (!mounted.current) return;
    // owner 2026-12-13 (count-in cut / bar 1 not played at a session's first take and after Resume): the output is woken
    // after a silence before the count-in is scheduled (audio/takeStart.ts)
    await piano.wakeOutput();
    if (!mounted.current) return;
    const abort = new AbortController();
    ac.current = abort;
    const beatS = 60 / bpm;
    // The click plan (timeline.ts): count-in, clicks (on the group starts in odd meters; following a tempo map), the
    // off-beat woodblock; with the drums playing, the click stops after the count-in (the drummer keeps time).
    // (owner 2026-12-22: only a band WITH a drummer: the drone's piano, one chord a bar, had left the take with no beat at all)
    const plan = clickPlan(drill, bpm, { drums: drums && bandKeepsTime(drill) });
    const tl = { clicks: plan.clicks, wood: plan.wood, sub: plan.sub, responseAt: plan.responseAt, responseEnd: plan.responseEnd };
    const backing = backingEvents(drill, beatS, drums, hasTimeline(drill) || plan.countIn > (drill.meter || 4) ? plan.at : undefined);
    // B11: onsets inside the band's bars are not the answer (a speaker's sound on the mic).
    // Beat -> ms of the take (the timeline's map on prog drills; the old constant grid otherwise).
    const bms = (b: number) => (hasTimeline(drill) ? timeMapOf(drill, bpm).msAt(b) : b * beatS * 1000);
    // Every result passes the prog measures (unchanged for drills without a timeline, unison, form or goal.prog).
    // Progressions by ear: the harmony report (root / colour / bass per chord) joins every result; guitar passes its chroma.
    let harmonyFrames: ChromaFrame[] = [];
    // SPEC-PRACTICE-CAPTURE: the microphone beside this MIDI take (null when its switch is off)
    let cap: CaptureHandle | null = null;
    const done = (m: TakeMetrics, played: PlayedNote[]) => {
      cap?.outcome({ acc: m.accuracy, verdict: m.verdict });
      // Owner 2026-11-28: a take in which no input arrived at all is a technical failure, never a wrong take — it is not
      // graded, stored or counted; the player is told and plays again.
      if (silentTake(drill, played)) return setSilent(true);
      setSilent(false);
      // R5 / R6: the input is part of the record; a microphone take where MIDI is expected is not comparable
      // SPEC-DIAGNOSTIC-FEEDBACK §3.1: the raw frames ride along (a microphone take; empty on MIDI)
      const mu0 = cal.uncal ? { ...m, latUncal: true } : m;
      // owner 2026-12-13: two takes in a row at the same steady offset move this route's stored delay (shown once)
      const nudge = !cal.uncal && !fakeTakeOn() && (input.src === 'midi' || input.src === 'mic') ? adaptRouteCalibration(input.src, input.device, mu0, cal.latencyMs) : null;
      const mu = nudge ? { ...mu0, latNudge: nudge } : mu0;
      onDone(withSource(withHarmony(withProg(mu, drill, bpm, played), drill, bpm, played, harmonyFrames), input.src, input.notComparable), played, frames.length ? frames : undefined);
    };
    const inBand = (ms: number) => (drill.listen?.windows ?? []).some(([a, b]) => ms >= bms(a) - 40 && ms < bms(b) + 120);
    let zero = 0;
    const notes: PlayedNote[] = [];
    const open = new Map<number, PlayedNote>();
    // Sustain pedal (CC64): every MIDI take (MEASUREMENT-AUDIT G6) — graded on pedalling drills, soft information elsewhere.
    const pedal: PedalEvent[] = [];
    // MEASUREMENT-AUDIT G13: the soft pedal (CC67), graded only where a piece writes una corda.
    const softPedal: PedalEvent[] = [];
    let pedalWas = false;
    let softWas = false;
    const offCC = useMidi && !drum
      ? midi.onCC((cc, value, at) => {
          if (cc === 67 && zero) {
            const sd = value >= 64;
            if (sd !== softWas) softPedal.push({ at: at - zero - cal.latencyMs, down: sd });
            softWas = sd;
            return;
          }
          if (cc !== 64 || !zero) return;
          const d = pedalDown(value);
          // AUDIT-7 #10: a half-pedal drill keeps every CC64 sample (the partial lift is in the values between).
          if (drill.goal.pedal?.style === 'half') pedal.push({ at: at - zero - cal.latencyMs, down: d, value });
          else if (d !== pedalWas) pedal.push({ at: at - zero - cal.latencyMs, down: d });
          pedalWas = d;
        })
      : null;
    // Drum hits (MIDI drum mode, on for the take whatever course it was opened from): voice, velocity, hat openness.
    const drumHitsIn: DrumTakeHit[] = [];
    const prevMode = { drums: midi.opts.drums, kit: midi.opts.kit };
    if (drumMidi) midi.setOptions({ drums: true, ...(kit ? { kit } : {}) });
    const offHit = drumMidi
      ? midi.onHit((h) => {
          if (zero) drumHitsIn.push({ voice: h.voice, on: h.at - zero - cal.latencyMs, vel: h.vel, open: h.open, hat: h.hat, note: h.note });
        })
      : null;
    // The foot splash (drumSplash.ts): the pedal's CC4 openness over the take, when the kit sends it.
    const cc4In: CcSample[] = [];
    const offCc4 =
      drumMidi && drill.goal.drum?.splash
        ? midi.onCC((cc, value, at) => {
            if (zero && cc === 4) cc4In.push({ at: at - zero - cal.latencyMs, open: openness(value, kit ?? undefined) });
          })
        : null;
    // Crash chokes (drumChoke.ts): the kit's pressure messages, when it sends them.
    const chokesIn: number[] = [];
    const offChoke =
      drumMidi && drill.goal.drum?.choke
        ? midi.onChoke((_n, pressure, at) => {
            if (zero && pressure >= 64) chokesIn.push(at - zero - cal.latencyMs);
          })
        : null;
    // B7: each note with its channel (a per-string MIDI guitar: channel = string); one pitch on two strings is two notes.
    const chNotes: ChannelNote[] = [];
    const bends: BendEvent[] = [];
    const openP = new Map<number, PlayedNote>();
    // Owner 2026-11-27 ("a silence before the feedback"): a MIDI take ends once the last written note has been played
    // and every key is up — not after the last note's written length and one more beat. Not for drums, guitar, ear
    // drills, a pedal goal or a band backing (they need the full timeline). "Played" is read off the played notes
    // against the written tail (engine/drills/earlyEnd.ts, owner 2026-12-20: a lifted key on the second-to-last note
    // of a slow take ended it before the last note).
    const earlyOk = !drum && !guitarItem && !drill.listen && !drill.goal.pedal && !backing.length && earlyEndOk(drill);
    const tlAbort = new AbortController();
    abort.signal.addEventListener('abort', () => tlAbort.abort(), { once: true });
    // R4: the keyboard in use disconnects mid-take — a technical failure: not graded, stored, counted or uploaded
    let lost = false;
    const offLost = useMidi && input.device
      ? watchMidiLoss(midi, input.device, () => {
          lost = true;
          tlAbort.abort();
        })
      : null;
    let earlyT: number | null = null;
    // Owner 2026-12-03: "I came in a few hundredths early and it said I didn't play the first note at all". The take's
    // zero arrives 60 ms before beat 0 (the audio engine's response-start timer), and every note before it was dropped.
    // Notes are kept from the count-in on and replayed once zero is known; those up to PRE_ROLL_MS before beat 0 count
    // (as early), earlier ones (hands finding the keys during the count-in) do not.
    const preRoll: [number, boolean, number, number, number][] = [];
    const preRollMs = Math.min(PRE_ROLL_MS, bms(0.5));
    const onNoteH = (m: number, on: boolean, at: number, vel: number, ch = 0) => {
      // a microphone take (mic only, or a guitar on its mic) never mixes in a connected keyboard's notes
      if (!useMidi && !drum) return;
      if (!zero) {
        preRoll.push([m, on, at, vel, ch]);
        if (preRoll.length > 64) preRoll.shift();
        return;
      }
      const t = at - zero - cal.latencyMs;
      if (on && t < -preRollMs) return;
      if (on) {
        // still playing: a pending early end waits for the next release (the last notes may not have been reached)
        if (earlyT !== null) {
          window.clearTimeout(earlyT);
          earlyT = null;
        }
        const n: ChannelNote = { pitch: m, on: t, off: null, vel, ch };
        chNotes.push(n);
        const { ch: _c, ...p } = n;
        notes.push(p);
        open.set(ch * 128 + m, n);
        openP.set(ch * 128 + m, p);
      } else {
        const k = open.has(ch * 128 + m) ? ch * 128 + m : [...open.keys()].find((x) => x % 128 === m);
        if (k === undefined) return;
        open.get(k)!.off = t;
        const p = openP.get(k);
        if (p) p.off = t;
        open.delete(k);
        openP.delete(k);
        if (earlyOk && earlyT === null && open.size === 0 && !pedalWas && p && notes.length >= drill.notes.length * 0.8 && tailPlayed(drill, bpm, notes))
          earlyT = window.setTimeout(() => tlAbort.abort(), EARLY_END_MS);
      }
    };
    const offMidi = midi.onNote((m, on, at, vel, ch = 0) => onNoteH(m, on, at, vel, ch), { tag: 'take' });
    const offBend = guitarItem && useMidi ? midi.onBend((ch, cents, at) => zero && bends.push({ ch, cents, at: at - zero - cal.latencyMs })) : null;
    // A MIDI guitar's notes with their string / fret (when it sends a channel per string) and its bends as a pitch trace.
    const midiGuitar = () => {
      const tu = tuningById(drill.spec.tuning ?? (isBassDrill(drill) ? 'bass' : 'standard')).open;
      const placed = placeMidiGuitar(chNotes, midi.opts.guitarChannels, tu);
      const trace = bends.length ? bendTrace(chNotes, bends) : [];
      return { played: placed.played, trace, strings: placed.base !== null };
    };
    // Microphone fallback (spec AI §6): pitch onsets only, no velocity / release.
    let micStop: AbortController | null = null;
    // Guitar / bass (spec AJ): raw frames → onsets (repeated notes and strums count) → the guitar analysis.
    const guitar = isGuitarDrill(drill);
    const frames: GFrame[] = [];
    // Piano chords by microphone (0.49): frames with chroma, judged against the expected chords (score-informed).
    const pianoChords = !guitar && !drum && !useMidi && drill.notes.some((n) => n.chordId !== undefined);
    // A practice pad by microphone: energy onsets on the raw frames (no pitch).
    const drumMic = drum && !drumMidi;
    if ((guitar && !useMidi) || pianoChords || drumMic) {
      micStop = new AbortController();
      // Chords in the drill → also a chroma per frame, so the analysis can hear which strings rang (SPEC-0.48 §I1).
      const chords = drill.notes.some((n, i) => drill.notes.some((o, j) => j !== i && Math.abs(o.beat - n.beat) < 1e-4));
      void listenLoop(
        new BrowserPitchCapture(),
        micStop.signal,
        (f) => {
          if (!zero) return;
          frames.push({ t: performance.now() - zero - cal.latencyMs, hz: f.hz, conf: f.confidence, rms: f.rms, chroma: f.chroma, centroid: f.centroid, bands: f.bands });
        },
        undefined,
        // BASS_AUDIT A1: bass hears down to low E / low B (28 / 22 Hz, a 4096-sample window, the spectral centroid).
        { chroma: chords && !drum, ...(captureOptsFor(drill) ?? {}), ...(acoustic ? { bands: true } : {}) },
      );
    } else if (!useMidi && !drum) {
      micStop = new AbortController();
      const sungSet = drill.sung ? drill.notes.map((n) => n.pitch) : [];
      const sungTol = sungTolOf(drill);
      let cand: number | null = null;
      let since = 0;
      let last: number | null = null;
      void listenLoop(new BrowserPitchCapture(), micStop.signal, (f) => {
        if (!zero) return;
        const now = performance.now();
        // MEASUREMENT-AUDIT (second round): the sound's energy too, so the touch a phone can hear is measured (micTouch.ts)
        frames.push({ t: now - zero - cal.latencyMs, hz: f.hz, conf: f.confidence, rms: f.rms });
        if (!f.hz || f.confidence < 0.85) {
          last = null;
          cand = null;
          return;
        }
        // a voice: within the course's pass band of a written note it is that note (sungPitch.ts), not ±50 ¢ rounding
        const m = drill.sung ? sungMidi(f.hz, sungSet, sungTol) : Math.round(69 + 12 * Math.log2(f.hz / 440));
        if (m !== cand) {
          cand = m;
          since = now;
          return;
        }
        if (now - since > 60 && m !== last) {
          last = m;
          notes.push({ pitch: m, on: since - zero - cal.latencyMs, off: null, vel: 64 });
        }
      });
    }
    // Slice 5: the take so far, analysed again a few times a second — the live marks (practice) and the meter.
    const sofar: (() => TakeMetrics | null) | null = !markable
      ? null
      : drumMidi
        ? () => analyzeDrumTake(drill, bpm, drumHitsIn.slice(), { kit, mic: false, uncal: cal.uncal })
        : drum
          ? acoustic
            ? null
            : () => analyzeDrumTake(drill, bpm, detectOnsets(frames.slice(), { refractoryMs: 35, ratio: 1.8 }).map((p) => ({ voice: null, on: p.on, vel: p.vel })), { kit, mic: true, uncal: cal.uncal })
          : guitar
            ? () => {
                if (useMidi) {
                  const g = midiGuitar();
                  return analyzeGuitarTake(drill, bpm, g.played, cal, [], { pitchTrace: g.trace });
                }
                const heard = frames.slice();
                return analyzeGuitarTake(drill, bpm, heard.length ? detectOnsets(heard, onsetOptsFor(drill)) : notes.slice(), cal, heard);
              }
            : pianoChords
              ? null
              : () => analyzeTake(drill, bpm, notes.slice(), cal, { mic: !useMidi || !!drill.sung, voice: !!drill.sung, live: true });
    const liveTimer = sofar
      ? window.setInterval(
          () => {
            if (!zero) return;
            const now = performance.now() - zero - cal.latencyMs;
            let m: TakeMetrics | null = null;
            try {
              m = sofar();
            } catch {
              return;
            }
            if (!m) return;
            const l = liveGrade(drill, m, bpm, now);
            setPocket(l);
            if (liveMarks) onLive?.(l);
          },
          guitar ? 220 : 120,
        )
      : 0;
    // Note roles (§4.7): the improvised notes heard so far (MIDI / piano microphone notes; guitar and bass by onsets).
    const heardTimer = hearRoles
      ? window.setInterval(() => {
          if (!zero) return;
          try {
            const ps = guitar && !useMidi ? (frames.length ? detectOnsets(frames.slice(), onsetOptsFor(drill)) : notes.slice()) : notes.slice();
            onHeard!(improvNotes(drill, bpm, ps));
          } catch {
            /* a frame mid-write: next tick */
          }
        }, 250)
      : 0;
    setPhase('count');
    e2eTakeArm(drill, bpm, cal.latencyMs, plan.countIn);
    cap = useMidi ? beginCaptureTake({ screen: 'drill', kind: recKindNow(), itemId: drill.itemId, bpm, key: drill.keySig, latencyMs: cal.latencyMs }) : null;
    const armStart = performance.now();
    const firstBeat = drill.notes.length ? Math.min(...drill.notes.map((n) => n.beat)) : 0;
    setArm({ start: armStart, due: null });
    // MIDI with an unreported output delay (Bluetooth): the play-along calibration's device latency, when it is above
    // what a human habit explains (latency.ts DEVICE_ONLY_ABOVE), is the speaker's delay — the cursor follows the heard click.
    const visLag = useMidi && cal.latencyMs > DEVICE_ONLY_ABOVE ? Math.round(cal.latencyMs - MIDI_IN_MS) : 0;
    // The score's now-cue (owner 2026-11-22: it ran past the line and off the tempo). It was rebuilt from each click's
    // setTimeout as it fired (late whenever the main thread was busy — the live analysis, a redraw — so it lagged, then
    // jumped back to the whole beat when the next click came) and ran on through the extra click after the music to the
    // end of the line. Now every frame reads the audio clock: the beat heard since the take's zero (the moment beat 0
    // sounds, from the audio engine), mapped onto the written notes (swing, the tempo map) and stopped on the last note.
    let sent = -99;
    let over = false;
    let raf = 0;
    const lead = frameLead();
    const tick = () => {
      if (over) return;
      const now = performance.now();
      const ahead = lead(now);
      if (zero && onBeat) {
        const ms = now + ahead - zero - visLag;
        if (ms >= 0) {
          const b = cursorBeatAt(drill, bpm, ms);
          if (Math.abs(b - sent) >= 0.002) onBeat((sent = b));
        }
      }
      raf = requestAnimationFrame(tick);
    };
    if (onBeat) raf = requestAnimationFrame(tick);
    const beatAt = (i: number) => {
      if (over) return;
      setBeat(i);
      // the count-in beats (negative); from beat 0 on, the frame clock above owns the cursor
      if (onBeat && i < plan.countIn && i - plan.countIn !== sent) onBeat((sent = i - plan.countIn));
      if (i >= plan.countIn) setPhase('play');
    };
    try {
      if (backing.length) void piano.play(backing, plan.responseEnd + 0.5, abort.signal).catch(() => {});
      await piano.playTimeline(
        tl,
        tlAbort.signal,
        (i) => {
          // Owner 2026-11-20 (Bluetooth speaker): an output delay the browser does not report (found by the MIDI
          // play-along calibration, above DEVICE_ONLY_ABOVE) — the score's cursor waits for the click to be heard.
          if (visLag > 0) return void window.setTimeout(() => !abort.signal.aborted && beatAt(i), visLag);
          beatAt(i);
        },
        (perf) => {
          zero = perf;
          e2eTakeZero(perf);
          // the notes played just before (early on beat 1) — see onNoteH
          for (const e of preRoll.splice(0)) onNoteH(...e);
          markTakeZero(perf);
          cap?.zero(perf);
          setArm({ start: armStart, due: perf + bms(firstBeat) });
        },
        // DEV ONLY (e2e): when beat 0 will be heard (known as the clicks are scheduled, a bar ahead) and the written onsets,
        // so a spec can play the take on the MIDI stub in time — a first note before beat 1 included
        import.meta.env.DEV
          ? (heard) => {
              const c0 = plan.clicks.find((c) => !c.silent);
              if (!c0 || !heard.length) return;
              (window as unknown as { __takeNow?: unknown }).__takeNow = { itemId: drill.itemId, bpm, zero: heard[0] + (plan.responseAt - c0.t) * 1000, latencyMs: cal.latencyMs, notes: drill.notes.map((n) => ({ pitch: n.pitch, hand: n.hand, beat: n.beat, dur: n.dur, at: bms(n.beat), len: bms(n.beat + n.dur) - bms(n.beat) })) };
            }
          : undefined,
      );
    } catch {
      /* stopped */
    } finally {
      if (earlyT !== null) window.clearTimeout(earlyT);
      e2eTakeEnd();
      setArm(null);
      over = true;
      cancelAnimationFrame(raf);
      window.clearInterval(liveTimer);
      window.clearInterval(heardTimer);
      if (hearRoles) onHeard!(null);
      setPocket(null);
      onLive?.(null);
      offMidi();
      offLost?.();
      offBend?.();
      offCC?.();
      offHit?.();
      offChoke?.();
      offCc4?.();
      micStop?.abort();
      if (drumMidi) midi.setOptions(prevMode);
      cap?.end(lost ? 'lost-midi' : abort.signal.aborted ? 'aborted' : 'done');
    }
    if (abort.signal.aborted || lost) {
      setPhase('ready');
      if (lost) setLostMidi(true);
      return;
    }
    setPhase('ready');
    if (drum && acoustic && kit?.acoustic) {
      // Score-informed (only the drill's drums); ear drills: onsets inside the call's bars are the speaker, not the answer.
      const inCall = (ms: number) => (drill.listen?.windows ?? []).some(([a, b]) => ms >= bms(a) - 40 && ms < bms(b) - 40);
      const onsets = acousticOnsets(frames).filter((o) => !drill.listen || !inCall(o.t));
      const hits = acousticHits(onsets, kit.acoustic, drillAcousticVoices(drill, kit.acoustic));
      const played: PlayedNote[] = hits.map((h) => ({ pitch: h.voice ? VOICE_NOTE[h.voice] : VOICE_NOTE.snare, on: h.on, off: null, vel: h.vel }));
      const m = analyzeDrumTake(drill, bpm, hits, { kit, acoustic: { toms: !!kit.acoustic.tpl.tom }, uncal: cal.uncal });
      if (m.drum?.missed.includes('unsure')) return setVoided(m.why);
      setVoided(null);
      return done(m, played);
    }
    if (drum) {
      // Ear drills: a speaker's call heard by the mic is never the answer — onsets inside the call's bars are dropped.
      // The answer's first stroke falls right on the call's end, so (unlike a ringing bass note) no tail is added.
      const inCall = (ms: number) => (drill.listen?.windows ?? []).some(([a, b]) => ms >= bms(a) - 40 && ms < bms(b) - 40);
      const hits: DrumTakeHit[] = drumMidi ? drumHitsIn : detectOnsets(frames, { refractoryMs: 35, ratio: 1.8 }).filter((p) => !drill.listen || !inCall(p.on)).map((p) => ({ voice: null, on: p.on, vel: p.vel }));
      const played: PlayedNote[] = hits.map((h) => ({ pitch: h.voice ? VOICE_NOTE[h.voice] : VOICE_NOTE.snare, on: h.on, off: null, vel: h.vel }));
      const dm = analyzeDrumTake(drill, bpm, hits, { kit, mic: !drumMidi, uncal: cal.uncal });
      return done(drumMidi ? withSplash(withChoke(dm, drill, bpm, chokesIn), drill, bpm, hits.filter((h) => h.voice === 'hhPedal'), cc4In, kit) : dm, played);
    }
    if (guitar) {
      if (useMidi) {
        // B7: a MIDI guitar — strings by channel (when it sends them), bends and vibrato from pitch bend.
        const g = midiGuitar();
        const played = g.played.filter((p) => !drill.listen || !inBand(p.on));
        const gm = analyzeGuitarTake(drill, bpm, played, cal, [], { pitchTrace: g.trace });
        logGuitarTake(drill, bpm, gm, { input: g.strings ? 'midi-strings' : 'midi' });
        return done(gm, played);
      }
      const heard = drill.listen ? frames.filter((f) => !inBand(f.t)) : frames;
      const played = (heard.length ? detectOnsets(heard, onsetOptsFor(drill)) : notes).filter((p) => !drill.listen || !inBand(p.on));
      if (drill.harmony?.mode === 'chords' && heard.length) harmonyFrames = heard;
      const gm = analyzeGuitarTake(drill, bpm, played, cal, heard);
      logGuitarTake(drill, bpm, gm, { input: 'mic' });
      return done(gm, played);
    }
    // PIANO_AUDIT A2: the microphone is flagged so a loudness / release / pedal goal can't pass on notes alone.
    const pianoMicTake = !useMidi;
    // Pianist's ear (k-ear): notes inside the call's bars are the app's call (or noodling), never the answer.
    const answer = (ps: PlayedNote[]) => (drill.listen ? ps.filter((p) => !inBand(p.on)) : ps);
    if (pianoChords) {
      const played = answer(scoreInformedNotes(drill, bpm, frames));
      return done(analyzeTake(drill, bpm, played, cal, { mic: true }), played);
    }
    const heardNotes = answer(notes);
    // Sung licks (the voice course): the voice's timing tolerance, always by microphone.
    // The pedal (B5 / G6) is graded inside the analysis now, per change, so its marks reach the staff.
    // SPEC-REPERTOIRE-READING §2.8: this keyboard's velocity map (written dynamics by contrast on its own scale); the
    // take's velocities then join it
    const kb0 = !pianoMicTake && !drill.sung ? (midi.opts.only ?? midi.devices[0] ?? null) : null;
    const kb = kb0 && kb0 !== COMPUTER_KEYS_NAME ? kb0 : null;
    const velMap = kb ? velMapFor(kb) : null;
    const m = analyzeTake(drill, bpm, heardNotes, cal, { mic: pianoMicTake || !!drill.sung, voice: !!drill.sung, ...(!pianoMicTake ? { pedal, softPedal } : {}), ...(pianoMicTake && !drill.sung && frames.length ? { frames: frames.map((f) => ({ t: f.t, rms: f.rms })) } : {}), ...(velMap ? { velMap } : {}) });
    if (kb) noteVelocities(kb, heardNotes.map((p) => p.vel));
    // owner 2026-12-18: a one-hand step whose keyboard heard both hands is graded on both (bothHands.ts)
    const both = useMidi && !pianoMicTake && !drill.sung && !drum ? bothHandsOf(drill, bpm, heardNotes, cal, { mic: false, voice: false, ...(!pianoMicTake ? { pedal, softPedal } : {}) }, m) : null;
    done(both ? { ...m, both } : m, heardNotes);
  };
  const go = async () => {
    if (running.current) return;
    running.current = true;
    lookRef.current.met();
    try {
      await startTake();
    } finally {
      running.current = false;
    }
  };
  goRef.current = go;
  // every start request (Play, Ready, the auto count-in, a note) waits for a look to end: only the time, Start or the pedal end it
  const start = async () => {
    if (lookRef.current.on || lookRef.current.pending) return;
    await go();
  };
  startRef.current = start;
  const pauseTake = () => {
    setPaused(true);
    ac.current?.abort();
  };
  const resumeTake = () => {
    setPaused(false);
    void start();
  };
  const he = lang === 'he';
  return (
    <div className={`drill-take ${TF_KEEP}${line ? ` ${TF}` : ''}`} data-take-phase={phase} data-previewing={previewing ? 1 : undefined} data-take-paused={paused ? '1' : undefined}>
      {line && (phase !== 'ready' || paused) && <TakeLine sig={<ExerciseSignature sig={line.sig} lang={he ? 'he' : 'en'} size="take" />} what={line.what} bpm={bpm} target={line.target} unit={drill.pulse === 8 ? '♪' : '♩'} toggle={<TakeToggle paused={paused} lang={he ? 'he' : 'en'} onToggle={paused ? resumeTake : pauseTake} data-drill-pause={paused ? 'paused' : 'running'} />} data-take-line="drill" />}
      {/* 0.91 (one screen): when the take is blocked without MIDI, the warning below says it — no second MIDI line. */}
      {/* Input check: the microphone strip's MIDI link says what MIDI adds (it replaced the old MIDI hint line). */}
      {/* 2026-12-11 screenshot review: in a coach run (ctlSlot) the strip's own line says the take — the compact line here
          repeated it, cut short ("יד ימין, אוקטבה אחת. • יד ימין • אוקטבה…"): one message per screen */}
      {/* (an improvisation stage's screen says its own task: ui/ImproTake.tsx — the brief only for its Pause or a reason) */}
      {brief && !ownTask && !ctlSlot && (phase !== 'ready' || !briefOpen || calNeeded) && <BriefLine brief={brief.brief} lang={lang} back={!!brief.compact} />}
      {brief && phase === 'ready' && briefOpen && !askDrums && !calNeeded && (!ownTask || autoLeft > 0 || !!brief.brief.why || !!brief.brief.needs) && <BriefCard brief={brief.brief} lang={lang} oneLine={!!brief.oneLine || ownTask} bare={look.firstMeet} auto={autoLeft > 0 ? autoLeft : undefined} onPause={autoLeft > 0 ? pauseAuto : undefined} waitNote={!!brief.noAuto || autoPaused}>{ctlSlot ? null : theory.link}</BriefCard>}
      {checkMode && phase !== 'ready' && <InputWatchdog lang={lang} mode={checkMode} arm={arm} />}
      {drumBlocked && (
        <p className="kit-warn" data-drum-needs-kit="1">
          {acKit
            ? lang === 'he'
              ? <>התרגיל הזה צריך תופים אלקטרוניים (<bdi>MIDI</bdi>): במערכת אקוסטית המיקרופון לא מודד אותו.</>
              : 'This one needs an e-kit (MIDI): on an acoustic kit the microphone can’t measure it.'
            : lang === 'he'
              ? <>התרגיל הזה צריך תופים אלקטרוניים (<bdi>MIDI</bdi>): המיקרופון שומע משטח אחד בלבד.</>
              : 'This one needs an e-kit (MIDI): the microphone hears one surface only.'}
        </p>
      )}
      {pianoBlocked && (
        // one line on every take screen (2026-12-09: the two-line notice pushed the score and Play below the fold); the full
        // sentence is the title (hover, long press, screen readers)
        <p
          className="kit-warn kit-warn-1"
          data-piano-needs-midi="1"
          title={drill.goal.vl ? (lang === 'he' ? 'התרגיל הזה צריך מקלדת MIDI: המיקרופון לא שומע איזה קול בחרתם.' : 'This one needs a MIDI keyboard: the microphone can’t hear which voicing you chose.') : lang === 'he' ? 'התרגיל הזה צריך מקלדת MIDI: המיקרופון לא מודד עוצמה, שחרור קלידים או פדל.' : 'This one needs a MIDI keyboard: the microphone can’t measure loudness, key release or the pedal.'}
        >
          {drill.goal.vl ? (lang === 'he' ? <>בחירת הקול נמדדת רק ב־<bdi>MIDI</bdi></> : 'Voicing needs MIDI') : lang === 'he' ? <>עוצמה ופדל נמדדים רק ב־<bdi>MIDI</bdi></> : 'Loudness and pedal need MIDI'}
        </p>
      )}
      {/* Slice 5: velocity bars under the score (loudness / accent / velocity-evenness goals only). */}
      {/* 2026-12-09 (owner review): not on the microphone (it can't measure loudness), and not past 32 notes (a barcode) */}
      {/* coordinator 2026-12-22: in the result only — never before the take (empty outlines), not during it (a row
          appearing mid-take moves the score) */}
      {velOn && phase === 'ready' && pocket && (!pianoBlocked || fakeTakeOn()) && drill.notes.length <= 32 && <VelocityBars className={TF_KEEP} bars={velBars(drill, pocket?.perNote, cal)} lang={lang === 'he' ? 'he' : 'en'} />}
      {/* Owner 2026-12-09 (one time engine): a click that isn't full says so in one line before the take (timeline.ts
          clickNotice) — while ready and through the count-in; not with the drums / band keeping time in headphones. */}
      {notice && phase !== 'play' && !drums && !drill.untimed && (
        <p className="click-notice" data-click-notice={drill.click} dir="auto">
          {notice[lang === 'he' ? 'he' : 'en']}
        </p>
      )}
      {/* Slice 5: the pocket meter replaces "Go!" and the beat dot (count-in cells, the needle, the streak). */}
      <PocketMeter
        live={pocket}
        phase={phase}
        beat={beat}
        meter={drill.meter || 4}
        countIn={countInClicks}
        ciBars={ciBars}
        ciCtl={phase === 'ready' ? <CountInToggle lang={lang} bars={ciBars} /> : null}
        lang={lang}
        rows={markable ? rowKeys : []}
        idle={
          // (a coach run: the brief and the strip's line already say the tempo — 2026-12-11, one message per screen)
          tempoShown || ctlSlot ? null : (
            <bdi dir="ltr">
              {drill.pulse === 8 ? '♪' : tx.bpm} = {bpm}
            </bdi>
          )
        }
      />
      {phase === 'ready' && (drill.drums || drill.band) && !askDrums && !useMidi && !drumBlocked && onDrums && (
        <Button size="sm" variant="ghost" className="drums-route" onClick={() => onDrums(!drumsOk)} data-drums={drums ? 'on' : 'off'} data-band={drill.band && drums ? drill.band.style : undefined}>
          {drums ? (drill.band ? (lang === 'he' ? 'להקה באוזניות · להחליף לקליק' : 'Band in headphones · switch to the click') : lang === 'he' ? 'תופים באוזניות · להחליף לקליק' : 'Drums in headphones · switch to the click') : lang === 'he' ? 'קליק ברמקול · יש לי אוזניות' : 'Click on the speaker · I have headphones'}
        </Button>
      )}
      {phase === 'ready' && drill.goal.free && drill.band && !drums && !askDrums && !drumBlocked && (
        // Trading (PIANO_JAZZ P2 / guitar g-impro 7): by mic on a speaker the band stays out under your bars — say why.
        <p className="field-hint" data-trade-silent="1">
          {lang === 'he' ? 'בתיבות שלכם הלהקה שותקת, כדי שהמיקרופון ישמע רק אתכם. עם אוזניות או MIDI היא מלווה אתכם.' : 'The band lays out under your bars so the mic hears only you. With headphones or MIDI it comps for you.'}
        </p>
      )}
      {phase === 'ready' && askDrums ? (
        // B5: the headphones gate — where the sound goes, so the mic hears only the player's instrument. Not a pass of anything.
        // (the kit's sheet, non-modal: no close, the page stays live behind it; a choice closes it)
        <div className="k-sheet-bg drums-gate-backdrop">
        <div className="k-sheet drums-gate" data-drums-gate="1" role="dialog" aria-modal="false" dir={lang === 'he' ? 'rtl' : 'ltr'}>
          <p className="field-hint">
            {drum
              ? lang === 'he'
                ? 'בתרגיל הזה מתנגן גרוב ליווי. כדי שהמיקרופון ישמע רק את הפד, הגרוב מתנגן רק באוזניות או בחיבור קווי.'
                : 'A backing groove plays in this drill. So the mic hears only your pad, it plays only in headphones or over a line-in.'
              : drill.band
              ? lang === 'he'
                ? `בתרגיל הזה מנגנת להקה. כדי שהמיקרופון ישמע רק את ${isBassDrill(drill) ? 'הבס' : drill.spec.instrument === 'guitar' ? 'הגיטרה' : drill.sung ? 'הקול שלכם' : 'הפסנתר'}, היא מתנגנת רק באוזניות או בחיבור קווי.`
                : `A band plays in this drill. So the mic hears only your ${isBassDrill(drill) ? 'bass' : drill.spec.instrument === 'guitar' ? 'guitar' : drill.sung ? 'voice' : 'piano'}, it plays only in headphones or over a line-in.`
              : lang === 'he'
                ? `יש תופים בתרגיל הזה. כדי שהמיקרופון ישמע רק את ${isBassDrill(drill) ? 'הבס' : drill.spec.instrument === 'guitar' ? 'הגיטרה' : drill.sung ? 'הקול שלכם' : 'הפסנתר'}, התופים מתנגנים רק באוזניות או בחיבור קווי.`
                : `This drill has drums. So the mic hears only your ${isBassDrill(drill) ? 'bass' : drill.spec.instrument === 'guitar' ? 'guitar' : drill.sung ? 'voice' : 'piano'}, they play only in headphones or over a line-in.`}
          </p>
          <div className="drill-actions">
            <Button size="md" variant="primary" onClick={() => onDrums!(true)} data-drums-choice="headphones">
              {lang === 'he' ? 'אוזניות / חיבור קווי' : 'Headphones / line-in'}
            </Button>
            <Button size="md" variant="ghost" onClick={() => onDrums!(false)} data-drums-choice="speaker">
              {lang === 'he' ? 'רמקול: רק קליק' : 'Speaker: click only'}
            </Button>
          </div>
        </div>
        </div>
      ) : phase === 'ready' ? (
        <>
          {/* SPEC-READ-PREVIEW: the look's own page over the take (the whole passage, the countdown, Start) */}
          {look.on && <LookPage drill={drill} bpm={bpm} lang={lang === 'he' ? 'he' : 'en'} left={look.left} pedal={useMidi} onStart={() => (look.end(), void goRef.current())} onSkip={lookCtx?.onSkip && (() => (look.end(), lookCtx.onSkip!()))} />}
          {/* owner 2026-12-22: how this take starts, in one line — the first meeting (the button or the pedal) or a repeat (any key) */}
          {!autoGo && !lookHolds && !paused && !takeBlocked && <StartWay first={look.firstMeet} pedal={useMidi} lang={lang === 'he' ? 'he' : 'en'} passage={look.passage} />}
          {silent && (
            <p className="kit-warn" role="alert" data-take-silent="1">
              {lang === 'he' ? 'לא נקלט שום צליל, אז הניסיון לא נספר. בדקו את החיבור ונסו שוב.' : 'No input arrived, so this take did not count. Check the connection and try again.'}
            </p>
          )}
          {voided && (
            <p className="kit-warn" data-drum-unsure="1">
              {voided[lang]} {lang === 'he' ? 'קרבו את המיקרופון לתופים, או כיילו שוב בכרטיס המערכת.' : 'Move the mic closer, or calibrate again on the kit card.'}
            </p>
          )}
          {drill.drum?.teacherCheck && (
            <p className="field-hint teacher-check" data-teacher-check="1">
              {lang === 'he' ? 'התבנית עוד לא נבדקה בידי מורה.' : 'Pattern not yet teacher-checked.'}
            </p>
          )}
          {/* 2026-12-09 (owner: "MIDI: Test Keys" in the strip and again on a line under it): the strip is the take's ONE
              input line — it names the source ("MIDI: <device>", or the microphone with its meter); a keys take on the
              microphone in a browser that could use MIDI gets its one-tap connect on the strip's MIDI link */}
          {checkMode && !midiMissing && !calNeeded && <InputCheck mode={checkMode} lang={lang} alsoMidi={checkMode === 'mic' && !isGuitarDrill(drill)} onConnect={input.src === 'mic' && input.reason === 'no-keyboard' && canConnect ? () => void connectKeyboard() : undefined} />}
          {guitarItem && (useMidi || input.reason === 'guitar-mic') && (
            // B7: which input the guitar take listens to, and the other one a tap away (never a silent switch).
            <p className="field-hint guitar-input" data-guitar-input={useMidi ? 'midi' : 'mic'}>
              {(useMidi ? GT.inputMidi : GT.inputMic)[lang]}{' '}
              <Button
                size="sm"
                variant="ghost"
                className="dt-inline"
                onClick={() => {
                  const v = useMidi ? 'mic' : 'midi';
                  setGuitarInputPref(v);
                  setGIn(v);
                }}
                data-guitar-input-switch="1"
              >
                {(useMidi ? GT.useMic : GT.useMidi)[lang]}
              </Button>
            </p>
          )}
          {midiMissing ? (
            <MidiGuardLine lang={lang === 'he' ? 'he' : 'en'} expected={inputState().expected} lost={lostMidi} onMic={() => (setLostMidi(false), setMicPick((x) => x + 1))} />
          ) : (
            // owner 2026-12-08: the take screen names the input in use — the MIDI keyboard too ("MIDI: <device>"); the
            // strip above does that whenever it is shown, so this chip only stands in where there is no strip (the
            // one-time timing check); an item the microphone can't measure says so once, in its MIDI line above
            !(checkMode && !calNeeded) && !guitarItem && !drum && !drill.sung && !pianoBlocked && <InputSourceChip d={input} lang={lang === 'he' ? 'he' : 'en'} />
          )}
          {calNeeded && !midiMissing && !drumBlocked && !pianoBlocked ? (
            // ZOOMOUT-B: once per device route, before the first timed take; saving never starts the take (Ready does)
            <LatencyGateCard lang={lang === 'he' ? 'he' : 'en'} src={input.src} hold={hold} host={gateHost} onSaved={(ms) => saveRouteCalibration(input.src, input.device, ms)} onSkip={() => skipRouteCalibration(input.src, input.device)} />
          ) : (
          <>
          {uncal && (
            <p className="field-hint lat-uncal" data-lat-uncal="1">
              {UNCAL_LINE[lang === 'he' ? 'he' : 'en']}{' '}
              <Button size="sm" variant="ghost" className="dt-inline" onClick={() => reopenRouteCalibration(input.src, input.device)} data-lat-recal="1">
                {lang === 'he' ? 'לכייל' : 'Calibrate'}
              </Button>
            </p>
          )}
          {hear && aidCostLine(hearCost, 'listen', lang === 'he' ? 'he' : 'en') && (
            <p className="field-hint hear-note aid-cost" data-hear-note="1" data-aid-cost="listen" dir="auto">
              {aidCostLine(hearCost, 'listen', lang === 'he' ? 'he' : 'en')}
            </p>
          )}
          {(() => {
            // a take the microphone can't measure (owner review 2026-12-09: a pale Play read as broken): where the browser
            // can ask for MIDI the button asks (Connect MIDI, primary); where it can't, it says why in a word, disabled
            const blocked = (drumBlocked || pianoBlocked || midiMissing) && !fakeTakeOn();
            const st: TakeBtnState = blocked ? (pianoBlocked && canConnect ? { k: 'connect' } : { k: 'needs' }) : briefOpen && autoLeft > 0 ? { k: 'count', n: autoLeft } : briefOpen ? { k: 'ready' } : { k: 'play' };
            const btn = (
              <TakeButton
                state={st}
                lang={lang === 'he' ? 'he' : 'en'}
                size={ctlSlot ? 'sm' : 'lg'}
                onClick={() => void (pianoBlocked && canConnect && !fakeTakeOn() ? connectKeyboard() : start())}
                data-drill-play="1"
                data-play-blocked={blocked ? (pianoBlocked && canConnect ? 'connect' : 'midi') : undefined}
                {...(briefOpen ? { 'data-brief-ready': '1' } : {})}
                disabled={blocked && !(pianoBlocked && canConnect)}
              />
            );
            // in a coach run the About bulb sits in the strip's row beside the take's control, as the strip keeps it
            // between takes (2026-12-11: a lone bulb under the keyboard)
            const side = (hear || (theory.icon && !ctlSlot)) && (
              <div className={`take-start ${TF_KEEP}`}>
                {hear && <HearButton drill={drill} bpm={bpm} lang={lang === 'he' ? 'he' : 'en'} onBeat={onBeat} {...(onHear ? { onPlay: onHear } : {})} />}
                {!ctlSlot && theory.icon}
                {!ctlSlot && btn}
              </div>
            );
            // paused (the take frame holds): Resume is the line's toggle up top, in Pause's place; here only the way out of the
            // pause to the take's own screen (the piece coach's paused slot: End session in the take block's place)
            if (paused)
              return (
                <div className={`take-start ${TF_KEEP}`}>
                  <Button size="md" variant="ghost" onClick={() => setPaused(false)} data-drill-pause-end="1">
                    {he ? 'לעצור כאן' : 'Stop here'}
                  </Button>
                </div>
              );
            return (
              <>
                {side || (!ctlSlot && <div className={`take-start ${TF_KEEP}`}>{btn}</div>)}
                {ctlSlot &&
                  createPortal(
                    <>
                      {theory.icon}
                      {btn}
                    </>,
                    ctlSlot,
                  )}
              </>
            );
          })()}
          </>
          )}
        </>
      ) : (
        (() => {
          const stop = <TakeButton state={{ k: 'stop' }} lang={lang === 'he' ? 'he' : 'en'} size={ctlSlot ? 'sm' : 'lg'} onClick={() => ac.current?.abort()} data-drill-stop="1" />;
          return (
            <>
              {!ctlSlot && (
                <div className={`take-start ${TF_KEEP}`}>
                  {theory.icon}
                  {stop}
                </div>
              )}
              {/* (the strip's row while a take runs: its Stop and the session's × — the bulb is back between takes) */}
              {ctlSlot && createPortal(stop, ctlSlot)}
            </>
          );
        })()
      )}
      {theory.sheet}
    </div>
  );
}

/** A take with no input at all (no note, no hit) on an item that expects notes: a technical failure, not a wrong take. */
export function silentTake(drill: Pick<Drill, 'notes'> & { goal?: Drill['goal'] }, played: readonly unknown[]): boolean {
  // (an improvisation stage writes no notes and still expects a line)
  return (drill.notes.length > 0 || !!drill.goal?.stage) && played.length === 0;
}

/**
 * SPEC-INPUT-SOURCE R5 / R6: the take's input on its metrics. A microphone take on a keys item that expects MIDI is not
 * comparable (never a counting check, never calibration); when it also matched under 40 % of the notes it is shown as a
 * failed take that says it was listened to by microphone.
 */
export function withSource(m: TakeMetrics, src: 'midi' | 'mic', notComparable: boolean): TakeMetrics {
  const out: TakeMetrics = { ...m, src, ...(notComparable ? { nc: true } : {}) };
  if (notComparable && m.accuracy < 0.4)
    return { ...out, verdict: 'not', why: { en: `Listened by microphone: ${Math.round(m.accuracy * 100)}% of the notes heard.`, he: `נשמע במיקרופון: ${Math.round(m.accuracy * 100)}% מהתווים נקלטו.` } };
  return out;
}

/** The line under a clean heading: the heading already says "Clean", so "Clean at ♩ = 72" shows only what it adds, the tempo
 *  (owner walk 2026-12-19: the banner, the heading and this line each said "clean"). Any other line is shown whole. */
export const whyLine = (m: TakeMetrics, lang: Lang): string => (m.verdict === 'clean' ? m.why[lang].replace(/^(?:Clean at |נקי ב־)/, '') : m.why[lang]);

/** The analysis shown after a take. */
export function TakeResult({ m, lang, onAgain, onSlower, onNext, onFree, free = false, extra }: { /** A small extra action in the actions row (the share after a clean tempo, owner 2026-11-22). */ extra?: ReactNode; m: TakeMetrics; lang: Lang; onAgain: () => void; onSlower: () => void; onNext?: () => void; /** A badly missed timed take: one take in free time (rubato.ts). */ onFree?: () => void; /** A free-time take: notes only, no timing numbers. */ free?: boolean }) {
  const tx = TX[lang];
  /** Ahead of the click on average (played − expected < −30 ms): slowing down is not the fix, waiting for the beat is. */
  const rushing = m.timingMean !== null && m.timingMean < -30;
  const pct = (x: number | null) => (x === null ? '—' : `${(x * 100).toFixed(1)}%`);
  const ms = (x: number | null) => (x === null ? '—' : `${Math.round(x)} ms`);
  const verdictText = m.verdict === 'clean' ? `✓ ${tx.clean}` : m.verdict === 'almost' ? tx.almost : tx.not;
  const hands = useMemo(() => m.handsAbs, [m]);
  const why = m.verdict === 'clean' ? null : missWhy(m);
  // a combination take whose diagnosis is one of its axes: the axis line says it (once, with its Why?), not the headline too
  const axisSays = !!why && !!m.axes?.some((v) => v.n === 1 && !v.ok && lineAim(v.line).got.en === why.got.en);
  return (
    <section className={`drill-result v-${m.verdict}`} aria-live="polite">
      <h2>{verdictText}</h2>
      {/* owner rule 2026-12-11: a take that did not pass names what was measured and its target (the one diagnosis) */}
      {axisSays ? null : <p className="drill-why" data-miss-why={why ? '1' : undefined} {...(m.both ? { 'data-both-hands': m.both.clean ? 'clean' : 'miss' } : {})}>{why ? why[lang] : m.both?.clean ? m.both.line[lang] : whyLine(m, lang)}</p>}
      {/* SPEC-VARIATIONS v2 §5.3: a combination take — one line per missed axis, then the met ones */}
      {m.axes?.length ? <AxisLines axes={m.axes} lang={lang} /> : null}
      {m.drum && (
        <p className="drum-limbs" dir="auto" data-drum-limbs="1">
          {drumLimbLine(m.drum, m.wrong, lang)}
        </p>
      )}
      {/* The chips run left to right; a chip with Hebrew words is its own direction (dir="auto"), so "83% תווים · 2
          שגויים" keeps its order inside the LTR row (COURSE-FEEDBACK-UI slice 2, RTL). */}
      <div className="drill-stats" dir="ltr">
        <span dir="auto">
          <b>{Math.round(m.accuracy * 100)}%</b> {tx.notes}
          {m.wrong ? ` · ${m.wrong} ${tx.wrong}` : ''}
          {m.missing ? ` · ${m.missing} ${tx.missing}` : ''}
        </span>
        {!free && (
          <span>
            CV R <b>{pct(m.cvR)}</b> · L <b>{pct(m.cvL)}</b>
          </span>
        )}
        {!free && (
          <span>
            ± <b>{ms(m.timingSD)}</b>
          </span>
        )}
        {hands !== null && (
          <span>
            ⇆ <b>{ms(hands)}</b>
          </span>
        )}
        {m.pedal && (
          <span>
            𝆮 <b>{m.pedal.ok}/{m.pedal.total}</b>
          </span>
        )}
        {m.velSD !== null && (
          <span>
            vel SD <b>{m.velSD.toFixed(1)}</b>
          </span>
        )}
        {(m as TakeMetrics & { guitar?: { ring: { chords: number; full: number } | null } }).guitar?.ring && (
          <span data-ring="1" dir="auto">
            {lang === 'he' ? 'אקורדים מלאים' : 'full chords'}{' '}
            <b>
              {(m as TakeMetrics & { guitar: { ring: { chords: number; full: number } } }).guitar.ring.full}/{(m as TakeMetrics & { guitar: { ring: { chords: number; full: number } } }).guitar.ring.chords}
            </b>
          </span>
        )}
      </div>
      <EvennessStrip m={m} lang={lang} />
      <VelocityCurve m={m} lang={lang} />
      {rushing && (
        // Owner 2026-11-12: "Slower −10%" showed even when the player was clearly ahead of the click — say what happened.
        <p className="field-hint" data-rushing="1">
          {lang === 'he'
            ? `הקדמתם את הפעמה בממוצע ב־${Math.round(-m.timingMean!)} מ״ש — אותו טמפו, לחכות לקליק.`
            : `You were ahead of the beat by ${Math.round(-m.timingMean!)} ms on average — same tempo, wait for the click.`}
        </p>
      )}
      <div className="drill-actions">
        <Button size="md" variant="tonal" icon={<Icon k="again" />} onClick={onAgain}>
          {tx.again}
        </Button>
        {m.verdict !== 'clean' && !rushing && !free && (
          <Button size="md" variant="ghost" onClick={onSlower}>
            {tx.slower}
          </Button>
        )}
        {onFree && !free && (
          <Button size="md" variant="ghost" onClick={onFree} data-to-rubato="1">
            {lang === 'he' ? 'פעם אחת בלי קצב' : 'Once in free time'}
          </Button>
        )}
        {onNext && (
          <Button size="md" variant="primary" onClick={onNext}>
            {tx.next} <Icon k="fwd" />
          </Button>
        )}
        {extra}
      </div>
    </section>
  );
}

/**
 * B10: untimed note finding (reading L1) — one note at a time on the bass clef; the player finds it on the bass and the
 * pitch heard (mic) or played (MIDI) is checked, with the response time. Clean = ≥ 95 % right, each within maxMs.
 */
function UntimedTake({ drill, lang, cal, onDone }: { drill: Drill; lang: Lang; cal: DrillCalibration; onDone: (m: TakeMetrics, played: PlayedNote[]) => void }) {
  const [i, setI] = useState(-1);
  const ac = useRef<AbortController | null>(null);
  const res = useRef<{ played: PlayedNote | null; ms: number | null; ok: boolean }[]>([]);
  useEffect(() => () => ac.current?.abort(), []);
  const maxMs = drill.untimed?.maxMs ?? 2000;
  const notes = drill.notes;
  const k = keyName(drill.keySig);
  const run = () => {
    const abort = new AbortController();
    ac.current = abort;
    res.current = [];
    let idx = 0;
    let shownAt = performance.now();
    setI(0);
    const answer = (midiNote: number, at: number) => {
      if (abort.signal.aborted || idx >= notes.length) return;
      const want = notes[idx];
      const ms = Math.max(0, at - shownAt - cal.latencyMs);
      // Any octave counts on the mic (bass octave errors); the note name must be right.
      const ok = (((midiNote - want.pitch) % 12) + 12) % 12 === 0;
      res.current.push({ played: { pitch: midiNote, on: ms, off: null, vel: 64 }, ms, ok });
      idx++;
      if (idx >= notes.length) return finish();
      shownAt = performance.now();
      setI(idx);
    };
    const giveUp = window.setInterval(() => {
      if (abort.signal.aborted) {
        window.clearInterval(giveUp);
        offMidi();
        return;
      }
      if (idx < notes.length && performance.now() - shownAt > maxMs * 2.5) {
        res.current.push({ played: null, ms: null, ok: false });
        idx++;
        if (idx >= notes.length) return finish();
        shownAt = performance.now();
        setI(idx);
      }
    }, 200);
    const offMidi = midi.onNote((m, on, at) => on && answer(m, at), { tag: 'answer' });
    // N3: the bass capture (28 / 22 Hz floor, 4096 window) so E1–C2 are heard, and the bass pitch window (40–120 ms
    // after the note starts) — the same options as the timed take.
    let buf: { t: number; hz: number | null; conf: number }[] = [];
    let held: number | null = null;
    const win = onsetOptsFor(drill);
    if (inputSource(drill).src !== 'midi')
      void listenLoop(
        new BrowserPitchCapture(),
        abort.signal,
        (f) => {
          const fr = { t: performance.now(), hz: f.hz, conf: f.confidence };
          if (!f.hz || f.confidence < 0.85) {
            held = null;
            if (!buf.some((x) => x.hz)) return void (buf = []);
          }
          buf.push(fr);
          const got = untimedPitch(buf, { ...win, held });
          if (got) {
            held = got.midi;
            buf = [];
            answer(got.midi, got.at);
          }
        },
        undefined,
        { ...(captureOptsFor(drill) ?? {}) },
      );
    function finish() {
      window.clearInterval(giveUp);
      offMidi();
      abort.abort();
      setI(-1);
      const r = res.current;
      const right = r.filter((x) => x.ok).length;
      const slow = r.filter((x) => x.ok && (x.ms ?? Infinity) > maxMs).length;
      const acc = right / notes.length;
      // the one verdict (analyze verdictOf), untimed: a note found too slowly keeps the take from clean
      const verdict = verdictOf({ right: acc, faults: slow, profile: 'untimed' });
      const rts = r.filter((x) => x.ms !== null).map((x) => x.ms!);
      const mean = rts.length ? rts.reduce((a, b) => a + b, 0) / rts.length : null;
      const perNote = notes.map((n, j) => ({ exp: n, played: r[j]?.played ?? null, dev: r[j]?.ms ?? null, ok: !!r[j]?.ok && (r[j].ms ?? Infinity) <= maxMs }));
      const why =
        verdict === 'clean'
          ? { en: `Every note found, ${mean ? (mean / 1000).toFixed(1) : '–'} s on average.`, he: `כל התווים נמצאו, ${mean ? (mean / 1000).toFixed(1) : '–'} ש׳ בממוצע.` }
          : slow && acc >= VERDICT_PROFILES.untimed.clean
            ? { en: `${slow} took longer than ${maxMs / 1000} s.`, he: `${slow} לקחו יותר מ-${maxMs / 1000} ש׳.` }
            : { en: `${notes.length - right} of ${notes.length} were another note.`, he: `${notes.length - right} מתוך ${notes.length} היו תו אחר.` };
      const m: TakeMetrics = { bpm: 0, nps: 0, accuracy: acc, wrong: r.filter((x) => x.played && !x.ok).length, missing: r.filter((x) => !x.played).length + Math.max(0, notes.length - r.length), timingMean: mean, timingSD: null, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, kot: null, kdr: null, hesitations: slow, glitches: [], chordToneOnBeats: null, voiceLeading: null, perNote, verdict, why };
      onDone(m, r.map((x) => x.played).filter((x): x is PlayedNote => !!x));
    }
  };
  const cur = i >= 0 ? notes[i] : null;
  return (
    <div className="drill-take untimed" data-untimed="1">
      {cur ? (
        <>
          <p className="drill-goal" dir="ltr">
            {i + 1} / {notes.length}
          </p>
          <LineScore line={{ notes: [cur.pitch + 12], keyPc: k, clef: 'bass' }} />
          <p className="field-hint">{lang === 'he' ? 'מצאו את התו הזה על הבס ונגנו אותו' : 'Find this note on your bass and play it'}</p>
          <div className={`take-start ${TF_KEEP}`}>
            <TakeButton state={{ k: 'stop' }} lang={lang === 'he' ? 'he' : 'en'} onClick={() => (ac.current?.abort(), setI(-1))} data-drill-stop="1" />
          </div>
        </>
      ) : (
        <>
          <p className="field-hint">{lang === 'he' ? `תו אחד בכל פעם, בלי קצב — עד ${maxMs / 1000} שניות לכל תו.` : `One note at a time, no beat — up to ${maxMs / 1000} s each.`}</p>
          <div className={`take-start ${TF_KEEP}`}>
            <TakeButton state={{ k: 'play' }} lang={lang === 'he' ? 'he' : 'en'} onClick={run} data-drill-play="1" />
          </div>
        </>
      )}
    </div>
  );
}

/** The take's end after the last key is released (owner 2026-11-27): a moment for a stray extra note. */
const EARLY_END_MS = 150;
