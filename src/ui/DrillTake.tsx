// One drill take (spec AI §3): the notes, the metronome with a count-in, MIDI recording (velocity, release,
// both hands), then the analysis right away — verdict, the evenness strip, the velocity curve, the hands chart.

import { DEVICE_ONLY_ABOVE, MIDI_IN_MS } from '../engine/latency';
import { e2eTakeArm, e2eTakeEnd, e2eTakeZero } from './e2eTake';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { TakeButton, type TakeBtnState } from './TakeButton';
import { scoreInformedNotes } from '../engine/drills/pianoMic';
import { drawnBarColumns, inferVoices, itemGroup, lineItems as staffLineItems, longerThan8Bars, type StaffItem } from '../engine/staffItems';
import { drillPerfKinds, itemPerf, pedalAt, shownDynamics, type Clef2, type ItemPerf, type PerfKind } from '../engine/perfMarks';
import { PerfLegend } from './vfMarks';
import { AxisLines, ExprLabel } from './ExprTake';
import type { Drill, PlayedNote, TakeMetrics, DrillCalibration } from '../engine/drills/types';
import { alongOff, analyzeTake, improvNotes, micUnmeasurable, verdictOf, VERDICT_PROFILES } from '../engine/drills/analyze';
import { earlyEndOk, tailPlayed } from '../engine/drills/earlyEnd';
import type { Dyn, ExpNote, NoteResult, TouchMark } from '../engine/drills/types';
import { sungMidi, sungTolOf } from '../engine/drills/sungPitch';
import { glidePos, NoteStaff, TabLine, type HeadMark, type NoteMark, type StaffChord } from './NoteViews';
import { LineScore } from './ScoreView';
import { chartChords, lineChordSpots } from '../engine/chordSpots';
import { extraIndex, headResults, markOf, markWin, worstMark } from '../engine/noteMarks';
import { analyzeGuitarTake, captureOptsFor, detectOnsets, onsetOptsFor, untimedPitch, type GFrame } from '../engine/drills/guitarAnalyze';
import { isGuitarDrill } from '../engine/drills/events';
import { bendTrace, placeMidiGuitar, type BendEvent, type ChannelNote } from '../engine/midiGuitar';
import { guitarInputPref, setGuitarInputPref } from '../speech/guitarInput';
import { logGuitarTake } from '../engine/drills/guitarCalib';
import { pedalDown, type PedalEvent } from '../engine/drills/pedal';
import { piano } from './services';
import { demoSounding, useDemoProgress, useDemoSounding } from './demoStore';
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
import { VelGraph } from './VelGraph';
import { missWhy } from '../engine/diagnose/missWhy';
import { lineAim } from '../engine/drills/axisGrade';
import { velBars, velBarsShown } from '../engine/drills/velBars';
import { ChordChart } from './ChordChart';
import { drillCells, type ChartCell, type NoteRole } from '../engine/drills/chartCells';
import { ornamentLegend, VF_ORNAMENT, type OrnKind } from '../engine/ornaments';
import { spellIn } from '../engine/aids';
import { markTakeZero, recKindNow, useKeptTakes } from './recKeep';
import { armCapture, beginCaptureTake, type CaptureHandle } from '../speech/practiceCapture';
import { Icon } from './icons';
import { HearButton } from './HearDrill';
import { useAnyNote } from './anyNote';
import { noteStartsTake, startAskDue } from '../audio/takeStart';
import { recordHold } from '../speech/evidenceRing';
import { BRIEF_ARM_MS, BriefCard, BriefLine, type BriefProp } from './TaskBrief';
import { briefAutoArmed } from '../engine/drills/taskBrief';
import { theoryForDrill, type TheoryTarget } from './TheoryHelp';
import { useLessonLink } from './LessonLink';
import { takeCounting, takePlaying } from './takeClock';
import { holdPracticeScreen, holdTake } from './activity';
import { holdTaking } from './takeFrame';
import { ClearMarksButton, useClearMarksSignal } from './MarksClear';
import { bothHandsOf, takeOtherHand } from '../engine/drills/bothHands';
import { OPP } from '../engine/drills/bothHandsCore';
import { alongOf, oneHandOf, withOtherHand } from '../engine/drills/otherHand';
import { barColumns, evenBars, fitBars, staffUnitsFor, WIDE_FIT_SS, type FitOut } from '../engine/staffLayout';
import { specStoredAs } from '../engine/registry/owner';
import { noteReplay, pendingCall } from '../storage/freshCall';
import { hearingAllowance, hearingLine } from '../engine/practice/hearings';
import { chunkLine } from '../engine/drills/earChunks';
import { RbrChordRow } from './RbrChordRow';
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

/**
 * Hands together on a phone: the note spacing (staff units a column) that makes every staff of a system ~300 units wide
 * — drawn about 274 px wide, heads at ~9.1 px (a staff space is 10 units): wide for a sparse bar (so it is not blown up
 * and too tall), down to 13 for a bar of sixteenths. Columns = distinct onsets (two voices starting together share one).
 */
export const HT_UNITS = 300;
/** Grace notes on a line's items: each takes a column of its own (NoteStaff draws them so). */
const graceColsOf = (items: { n?: { graces?: unknown[] } | null }[]): number => items.reduce((a, x) => a + (x.n?.graces?.length ?? 0), 0);
export function htSpacing(items: { at: number; n?: { graces?: unknown[] } | null }[]): number {
  const cols = new Set(items.map((x) => Math.round(x.at * 1000))).size + graceColsOf(items);
  return Math.max(13, Math.min(210, Math.floor((HT_UNITS - 90) / Math.max(1, cols))));
}
/**
 * One staff on a phone with grace notes, `cols` columns in its widest line (a grace is a column): the spacing that keeps
 * the line ~280 units wide (heads ≥ 9 px in the ~255 px score card at 320 px), as hands together does for its systems;
 * never wider apart than a plain line (32), never tighter than 22 (the small graces still need the room).
 */
export const GRACE_UNITS = 280;
export function graceSpacing(cols: number): number {
  return Math.max(22, Math.min(32, Math.floor((GRACE_UNITS - 90) / Math.max(1, cols))));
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
        <button className="icon-btn" aria-label={aria('prevLines', unit?.lang ?? lang)} disabled={from === 0} onClick={() => setPage(Math.max(0, from - size))}>
          <Icon k="back" />
        </button>
        <small dir={unit?.lang === 'he' ? 'rtl' : 'ltr'} data-pager-unit={unit ? (unit.bars ? 'bars' : 'lines') : undefined}>
          {unit ? `${PAGER_WORD[unit.lang][unit.bars ? 'bars' : 'lines'][size > 1 ? 1 : 0]}\u00a0` : ''}
          <bdi dir="ltr">
            {size > 1 ? `${from + 1}–${Math.min(lines, from + size)}` : from + 1} / {lines}
          </bdi>
        </small>
        <button className="icon-btn" aria-label={aria('nextLines', unit?.lang ?? lang)} disabled={from + size >= lines} onClick={() => setPage(Math.min(lines - size, from + size))}>
          <Icon k="fwd" />
        </button>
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
  return <ChordChart cells={cells} meter={meter} beat={beat >= 0 ? beat - first * meter : -1} first={first} lang={lang} size={compact ? 'compact' : 'full'} loop={loop ? [loop[0] - first, loop[1] - first] : null} attrs={{ 'data-chart-only': 1 }} />;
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
          <button className={`btn small ${playing === 'call' ? 'primary' : 'ghost'}`} onClick={() => void replay(1, 'call')} data-replay="call">
            {lang === 'he' ? 'לשמוע שוב' : 'Hear again'}
          </button>
          <button className={`btn small ${playing === 'slow' ? 'primary' : 'ghost'}`} onClick={() => void replay(REPLAY_SLOW, 'slow')} data-replay="slow">
            {lang === 'he' ? 'לאט יותר' : 'Slower'}
          </button>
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
        attrs={{ 'data-ear-bars': bars }}
      />
    </div>
  );
}

/** Units per column of a fitted (wide-screen) line: NoteStaff `spacing`. */
const FIT_SPACING = 40;
/** The px each staff card (its padding) and each further system (the gap and rule) adds around the music. */
const FIT_CARD_PX = 14;
const FIT_SYSTEM_PX = 22;
const FIT_PAGER_PX = 44;
/** A line's chord symbols over its staff (StaffChord): the room they take above each line. */
const FIT_CHORDS_PX = 24;
/**
 * Performance marks (owner 2026-12-12): the room they take outside a staff's written range, per staff and line — words
 * and hairpins under it, the pedal line under the lowest staff, slurs, fermatas and octave lines over it. The cropped
 * staff height (staffUnitsFor) holds only the notes, so a busy L7–8 item would run past the screen without these.
 */
const FIT_MARK_BELOW_PX = 18;
const FIT_MARK_PEDAL_PX = 18;
const FIT_MARK_ABOVE_PX = 14;
export function marksFitPx(kinds: readonly PerfKind[], staves: number): number {
  const has = (ks: readonly PerfKind[]) => ks.some((k) => kinds.includes(k));
  const below = has(['pp', 'p', 'mp', 'mf', 'f', 'ff', 'cresc', 'dim']) ? FIT_MARK_BELOW_PX * staves : 0;
  const above = has(['slur', 'ferm', '8va']) ? FIT_MARK_ABOVE_PX * staves : 0;
  return below + above + (has(['ped', '8vb']) ? FIT_MARK_PEDAL_PX : 0);
}
/** The largest staff space at which `lines` lines (systems) of staves `units` tall each (cropped, SVG units) fit `h` px. */
export const staffSpaceForHeight = (h: number, units: number[], lines: number): number => {
  const per = units.reduce((a, u) => a + u, 0);
  return (Math.max(0, h - lines * units.length * FIT_CARD_PX - Math.max(0, lines - 1) * FIT_SYSTEM_PX) * 10) / Math.max(1, lines * per);
};

/**
 * The room the score has on a wide screen (≥ 700 px): the width inside a staff card and the height the screen leaves
 * for the score (the viewport less everything else on the page, measured once per item and viewport so the score's
 * own height never feeds back). Null on a phone.
 */
function useStaffRoom(ref: React.RefObject<HTMLDivElement | null>, item: string): { w: number; h: number; tight: boolean } | null {
  const [room, setRoom] = useState<{ w: number; h: number } | null>(null);
  // the score at its smallest readable size and the page still runs past the screen (a notice under the score on an
  // 800 px desktop): the secondary rows go, as on a phone (usePhoneFit) — kept for the item, so it never flickers
  const [tightItem, setTightItem] = useState<string | null>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box || typeof window === 'undefined' || window.innerWidth < 700) {
      setRoom(null);
      return;
    }
    const main = box.closest('main');
    const measure = () => {
      if (window.innerWidth < 700) return setRoom(null);
      // everything above the score (in the document) and below it: the heights of what follows it at each level up to
      // the screen's main (never the score's own height, nor a stretched row, so the result does not feed back)
      const b = box.getBoundingClientRect();
      let below = 0;
      for (let el: Element | null = box; el && el !== main && el.parentElement; el = el.parentElement) {
        const gap = parseFloat(getComputedStyle(el.parentElement).rowGap) || 0;
        for (let sib = el.nextElementSibling; sib; sib = sib.nextElementSibling) {
          const sh = sib.getBoundingClientRect().height;
          if (sh > 0) below += sh + gap;
        }
        if (el.parentElement === main) break;
      }
      const rest = b.top + window.scrollY + below + (main ? parseFloat(getComputedStyle(main).paddingBottom) || 0 : 0) + 30;
      // the card's inner padding (10 px a side on a computer) and a little air
      const w = Math.floor(box.clientWidth - 24);
      const h = Math.floor(window.innerHeight - rest);
      setRoom((r) => (r && Math.abs(r.w - w) < 2 && Math.abs(r.h - h) < 2 ? r : w > 0 ? { w, h } : null));
      const se = document.scrollingElement;
      if (se && se.scrollHeight - window.innerHeight > 1 && box.closest('.drill-run')) setTightItem(item);
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(box);
    if (main) ro?.observe(main);
    // what sits above and below the score in the run (the coach's card growing a line, a notice under the score) moves
    // or shrinks the room without resizing the box or the screen's main (a desktop ran 6 px past the screen)
    const run = box.closest('.drill-run');
    for (const c of [...(run?.children ?? []), ...(run?.parentElement?.children ?? [])]) ro?.observe(c);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref, item]);
  const tight = tightItem === item;
  return useMemo(() => (room ? { ...room, tight } : null), [room, tight]);
}

/** A hands-together system's staff height on a phone (px of each SVG): the most, the least before the secondary rows
 *  go, the least at all. */
const HT_SVG_MAX = 124;
const HT_SVG_COMFY = 84;
const HT_SVG_MIN = 52;
/**
 * Owner 2026-12-06 (one screen, never clip, never scroll): on a phone the hands-together system fits the room the
 * screen has under it — the keys strip and the take's panel (brief card, notices, Play) measured below it. Each staff's
 * SVG gets a height (`--ht-svg`) so one whole system (and its pager) fits the box; when even the comfortable height does
 * not fit, the box is marked tight (`data-fit-tight`: the brief's second line and the MIDI row go) and the staves shrink
 * on to a floor. Measured again whenever the box, the run or the screen changes size.
 */
function usePhoneFit(ref: React.RefObject<HTMLDivElement | null>, on: boolean, key: string): { svg: number; h: number; tight: boolean } | null {
  const [fit, setFit] = useState<{ svg: number; h: number } | null>(null);
  const tight = useRef<string | null>(null);
  const [tightKey, setTightKey] = useState<string | null>(null);
  const kick = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const box = ref.current;
    const run = box?.closest('.drill-run') as HTMLElement | null;
    if (!on || !box) {
      setFit(null);
      return;
    }
    const main = box.closest('main');
    let svgMax = HT_SVG_MAX;
    // the room at the last shrink: the staves grow back only when the room itself grew since (no shrink-grow loop)
    let shrankAt = Infinity;
    let slack = 0;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const b = box.getBoundingClientRect();
      let below = 0;
      for (let el: Element | null = box; el && el !== main && el.parentElement; el = el.parentElement) {
        const gap = parseFloat(getComputedStyle(el.parentElement).rowGap) || 0;
        for (let sib = el.nextElementSibling; sib; sib = sib.nextElementSibling) {
          const sh = sib.getBoundingClientRect().height;
          if (sh > 0) below += sh + gap;
        }
        if (el.parentElement === main) break;
      }
      // (the app frame's own bottom padding too: the page scrolled by exactly that much when the staves filled the window — the
      // level test's Comping probe at 320 x 720)
      let padMain = 0;
      for (let el: Element | null = main; el && el !== document.body && el !== document.documentElement; el = el.parentElement) padMain += parseFloat(getComputedStyle(el).paddingBottom) || 0;
      // the rows' margins are not in `below`: when the screen's column squeezes the box under the height it was given
      // (its content still taller), the squeezed height is the true room (320×640: 23 px short, the bass cut)
      const squeezed = fitH > 0 && b.height < fitH - 1 && box.scrollHeight > box.clientHeight + 1 ? Math.floor(b.height) : Infinity;
      const raw = Math.floor(window.innerHeight - b.top - below - padMain - 4);
      // the squeeze is remembered (those margins stay): without it the next measure, unsqueezed, saw the bigger room again
      // and the staves grew and shrank every frame (320×640, the brief's Pause never held still)
      if (squeezed < raw - 1) slack = Math.max(slack, raw - squeezed);
      const avail = Math.min(squeezed, raw - slack);
      const cs = getComputedStyle(box);
      const systems = [...box.querySelectorAll<HTMLElement>(':scope > .ht-system')];
      // a system grows inside the capped box (the fingering and marks come back after the take): watch each one
      for (const e of systems) ro?.observe(e);
      // a system's height with what its staves draw outside their SVG box (the fingering under the bass staff comes back
      // after a take and hangs below the cropped SVG: 320×640, under the keys strip)
      const extent = (e: HTMLElement) => {
        const r = e.getBoundingClientRect();
        let top = r.top;
        let bottom = r.bottom;
        // (text only: the fingering and labels; the heads and the pulsing cue stay inside the SVG box)
        for (const s of e.querySelectorAll('svg text')) {
          const q = s.getBoundingClientRect();
          if (q.height <= 0 && q.width <= 0) continue;
          top = Math.min(top, q.top);
          bottom = Math.max(bottom, q.bottom);
        }
        return bottom - top;
      };
      const sys = Math.max(0, ...systems.map(extent));
      const pager = box.querySelector<HTMLElement>(':scope > .tab-pager');
      const need = sys + (pager ? pager.getBoundingClientRect().height + (parseFloat(cs.rowGap) || 0) : 0) + (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      const svgs = [...box.querySelectorAll<SVGSVGElement>(':scope > .ht-system .note-staff svg')].map((e) => e.getBoundingClientRect().height).filter((h) => h > 0);
      if (!svgs.length || !(sys > 0)) return;
      const cur = Math.min(...svgs);
      let next = svgMax;
      if (need > avail + 1) {
        next = Math.floor(cur - (need - avail) / 2 - 1);
        shrankAt = avail;
      } else if (need < avail - 12 && avail > shrankAt + 8 && svgMax < HT_SVG_MAX && cur >= svgMax - 2) next = Math.floor(cur + (avail - need) / 2 - 1);
      const floor = tight.current === key ? HT_SVG_MIN : HT_SVG_COMFY;
      if (next < HT_SVG_COMFY && tight.current !== key && need > avail + 1) {
        // the secondary rows go first; then measure again (the room below grew)
        tight.current = key;
        setTightKey(key);
        raf = requestAnimationFrame(() => requestAnimationFrame(measure));
        return;
      }
      next = Math.max(floor, Math.min(HT_SVG_MAX, next));
      const h = Math.max(120, avail);
      if (Math.abs(next - svgMax) >= 2 || fitH !== h) {
        svgMax = next;
        fitH = h;
        setFit({ svg: next, h });
      }
    };
    let fitH = -1;
    const later = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    kick.current = later;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(later) : null;
    ro?.observe(box);
    // the run's rows and the screen's rows around it (the coach's card above grows a line: the box moves, not resizes)
    for (const c of [...(run?.children ?? []), ...(run?.parentElement?.children ?? [])]) ro?.observe(c);
    measure();
    window.addEventListener('resize', later);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', later);
      if (raf) cancelAnimationFrame(raf);
      kick.current = () => {};
    };
  }, [ref, on, key]);
  // and after every redraw of the staff (a take's end brings the fingering and marks back: the systems grow in the
  // capped box, new elements no observer watches yet) — one measure a frame at most
  useLayoutEffect(() => kick.current());
  return on && fit ? { ...fit, tight: tightKey === key } : null;
}

/** SPEC-PLAYBACK-VISUAL §2.4: a thin line atop the score card while a preview plays — its share of the timeline, ending
 *  with the sound. Sticky (it stays while the staff scrolls a line) and of no height (never a scroll at 320 / 390 px). */
function PlayProgress({ itemId }: { itemId: string }) {
  const p = useDemoProgress(itemId);
  if (p === null) return null;
  return (
    <div className="pv-progress" data-play-progress={p.toFixed(3)} aria-hidden="true">
      <i style={{ transform: `scaleX(${p.toFixed(4)})` }} />
    </div>
  );
}

export function DrillStaff({ drill, fingering: fingering0 = false, result: resultProp, beat = -1, upTo, live: liveProp, lang = 'en', cue = false, prior, roles, rhythmOnly = false }: { /** Owner 2026-12-14: the rhythm-only view (channelPlan rhythmDrill) on one percussion line — no clef, no key signature, no fingering, stems and beams only. */ rhythmOnly?: boolean; lang?: Lang; drill: Drill; fingering?: boolean; result?: TakeMetrics | null; beat?: number; upTo?: number; /** Slice 5: the running take's settled notes (live marks). */ live?: LiveTake | null; /** The count-in is running: the first note head pulses. */ cue?: boolean; /** The last take of this item (its ticks, faded, under the review's). */ prior?: TakeMetrics | null; /** Note-role dots per bar of the chord chart over the staff (played notes, live). */ roles?: NoteRole[][] | null }) {
  // owner 2026-12-18: the take's marks can be cleared from the staff (the shared small button, or Pause: clearMarksNow); a
  // new take (a new result / live object) shows its own marks
  const [clearedFor, setClearedFor] = useState<unknown>(null);
  const markSrc = resultProp ?? liveProp ?? null;
  const marksHidden = markSrc !== null && clearedFor === markSrc;
  const result = marksHidden ? undefined : resultProp;
  const live = marksHidden ? undefined : liveProp;
  useClearMarksSignal(() => setClearedFor(markSrc));
  // B1 (0.64): bass is written in the bass clef an octave above where it sounds (standard bass notation); the
  // upright's upper register in the tenor clef. B7: eighth-note meters are drawn in eighths with an x/8 signature.
  const bass = !rhythmOnly && isBassDrill(drill);
  const fingering = fingering0 && !rhythmOnly;
  const shift = bass ? 12 : 0;
  const qk = qOf(drill);
  // SPEC-PLAYBACK-VISUAL §2.2: a preview playing — the heads sounding now, lit in their hand's tone (the audio clock)
  const soundingNow = useDemoSounding(drill.itemId);
  const soundKeys = soundingNow?.length ? new Set(soundingNow.map((n) => `${n.midi}@${n.beat.toFixed(4)}`)) : null;
  // The upright's thumb position reads the treble clef (ABRSM Gr 8), also an octave above the sound.
  const rhClef: 'treble' | 'bass' | 'tenor' = bass ? (drill.spec.kind === 'tenor' ? 'tenor' : drill.spec.kind === 'treble' ? 'treble' : 'bass') : 'treble';
  // Ornament signs (ornaments.ts): one head with the sign stands for its written-out notes; they are marked as one group.
  const ornGroup = new Map<ExpNote, ExpNote[]>();
  const ornCode = new Map<ExpNote, string>();
  const withOrns = (ns: ExpNote[]): ExpNote[] => {
    const os = (drill.ornaments ?? []).filter((o) => ns.some((n) => n.hand === o.hand));
    if (!os.length) return ns;
    const hidden = new Set<ExpNote>();
    const add: ExpNote[] = [];
    for (const o of os) {
      const g = ns.filter((n) => n.hand === o.hand && n.beat >= o.beat - 1e-6 && n.beat < o.beat + o.dur - 1e-6);
      if (!g.length) continue;
      for (const n of g) hidden.add(n);
      const d: ExpNote = { pitch: o.pitch, beat: o.beat, dur: o.dur, hand: o.hand };
      ornGroup.set(d, g);
      ornCode.set(d, VF_ORNAMENT[o.kind]);
      add.push(d);
    }
    return [...ns.filter((n) => !hidden.has(n)), ...add].sort((a, b) => a.beat - b.beat || a.pitch - b.pitch);
  };
  /** The notes a drawn head stands for: an ornament's realisation, a chord's notes, or itself. */
  // (two voices: notes of one voice starting together with one length are drawn as one head group — staffItems.ts)
  // (staffItems.itemGroup: exactly the heads lineItems draws for the item — one voice, every note of its onset)
  const groupOf = (n: ExpNote, ns: ExpNote[]): ExpNote[] => ornGroup.get(n) ?? itemGroup(n, ns);
  // FIXES-FROM-PRACTICE 12: held notes over / under a moving line of the same hand are drawn as two voices (staffItems)
  // SPEC-LH-FOUNDATIONS Q6 (owner 2026-12-19, mock-lh-foundations-pending.html frame 5): a one-hand (part) item draws the
  // other hand on its own staff, greyed (NoteStaff `along`); it sounds with the take (backingEvents) and is never graded
  // (no result or live mark reads it: the grade's notes are drill.notes)
  // owner 2026-12-19: the same for EVERY one-hand step (otherHand.ts: a part item, a piece's hand-separate passage, a scale / arpeggio /
  // Hanon / five-finger item in one hand — the other hand from the item's `along` or from its hands-together source)
  const askedHand = oneHandOf(drill);
  const alongHand: 'L' | 'R' | null = askedHand ? OPP[askedHand] : null;
  const alongSrc = askedHand ? alongOf(drill) : [];
  const alongNotes: ExpNote[] = alongHand && alongSrc.length ? alongSrc.map((a) => ({ pitch: a.pitch, beat: a.beat, dur: a.dur ?? 1, hand: alongHand })) : [];
  // the keyboard heard the other hand too (both hands graded, bothHands.ts): its notes carry the same marks as the asked hand's
  const alongGraded = result?.both ? takeOtherHand(result.both.id) : null;
  const voiced = inferVoices(alongNotes.length ? [...drill.notes, ...alongNotes].sort((a, b) => a.beat - b.beat || a.pitch - b.pitch) : drill.notes);
  const noteIndex = new Map(drill.notes.map((n, i) => [noteKey(n), i] as [string, number]));
  const rh = withOrns(voiced.filter((n) => n.hand === 'R' && (upTo === undefined || n.beat < upTo - 1e-6)));
  const timingMs = result ? markWin(result) : 0;
  // each note against the click as heard — the grade's own offsets (heads, ticks and the "+110" labels alike)
  const perNote = result ? result.perNote : [];
  // (the other hand's own graded notes join the lookup; every note keeps its own offset, nothing is averaged)
  const marked = alongGraded && alongNotes.length ? [...perNote, ...alongGraded.m.perNote] : perNote;
  const byKey = new Map<string, NoteResult>();
  for (const r of marked) byKey.set(noteKey(r.exp), r);
  // (by the written note itself too: a unison's two notes share a key)
  const byExp = new Map(marked.map((r) => [r.exp, r] as const));
  /** A chord shows its worst note's mark. */
  const markFor = (n: ExpNote, ns: ExpNote[]): NoteMark => {
    if (!result) return undefined;
    const group = groupOf(n, ns);
    const ms = group.map((x) => markOf(byKey.get(noteKey(x)), timingMs));
    return worstMark(ms);
  };
  /** Owner 2026-12-05: a chord's marks per head (the wrong / missing note itself), in the drawn heads' order. */
  // (a unison — two written notes of one pitch — has two heads: each takes its own written note and its own mark)
  const headMarks = (items: { n: ExpNote | null; extra?: number[] }[], ns: ExpNote[]): (HeadMark[] | undefined)[] | undefined => {
    if (!result || !items.some((x) => x.n && x.extra?.length)) return undefined;
    return items.map((x) => (x.n && x.extra?.length ? headResults([x.n.pitch + shift, ...x.extra], groupOf(x.n, ns), shift, (g) => byExp.get(g) ?? byKey.get(noteKey(g)), timingMs) : undefined));
  };
  const lv = result ? null : liveIndex(live);
  /** Live: a chord's heads, each marked once its own note is settled (owner 2026-12-13: never the lowest head alone). */
  const liveHeads = (items: { n: ExpNote | null; extra?: number[] }[], ns: ExpNote[]): (HeadMark[] | undefined)[] | undefined => {
    if (!lv || !items.some((x) => x.n && x.extra?.length)) return undefined;
    return items.map((x) => (x.n && x.extra?.length ? headResults([x.n.pitch + shift, ...x.extra], groupOf(x.n, ns), shift, (g) => lv.get(noteKey(g)), live!.win) : undefined));
  };
  /** Live: a chord shows once all its notes are settled, with its worst note's mark. */
  const liveFor = (n: ExpNote, ns: ExpNote[]): { mk: NoteMark; dev: number | null } => {
    if (!lv) return { mk: undefined, dev: null };
    const group = groupOf(n, ns);
    if (!group.every((x) => lv.has(noteKey(x)))) return { mk: undefined, dev: null };
    const ms = group.map((x) => markOf(lv.get(noteKey(x)), live!.win));
    const mk = worstMark(ms);
    // B15: an 'ok' note keeps its offset too, for the faint tick between one and two SD limits
    return { mk, dev: mk === 'early' || mk === 'late' || mk === 'ok' ? (lv.get(noteKey(group[ms.indexOf(mk)]))?.dev ?? null) : null };
  };
  const lh = withOrns(voiced.filter((n) => n.hand === 'L'));
  const pf = result ? priorFor(prior) : null;
  // MEASUREMENT-AUDIT: the touch marks of the take (a short / ringing note, a rolled or voiced chord, a jump in a shape,
  // a soft note, a bump after a crossing, a blurred pedal change), by note index.
  const touchAt = new Map<number, TouchMark>((result?.touch?.marks ?? []).map((x) => [x.i, x.mark] as [number, TouchMark]));
  // The count-in cue: the first note's beat (both staves pulse when both hands start together).
  const firstBeat = cue && !result && drill.notes.length ? Math.min(...drill.notes.map((n) => n.beat)) : null;
  // A long item (a whole head, AUDIT-DEPTH-3): two lines at a time with a pager, like the bass (one phone screen).
  // Hands together (one phone screen at 320×720): one system at a time — the RH line and the LH line of the same bars —
  // paged like the bass, never four or more staff cards in a scrolling box.
  const ht = !bass && rh.length > 0 && lh.length > 0;
  // Owner 2026-11-28 (the cursor must always be on the note due): a run longer than 8 bars (a chromatic scale over 3
  // octaves, 4 octaves in 8ths) is paged too — it used to show only its first 8 bars, so its last notes were never drawn.
  const long8 = longerThan8Bars(drill);
  // A one-staff run with grace notes drawn one bar a line on a phone (a grace takes a column, so a bar of graced quarters
  // is "dense"): its four lines filled the 46vh score box and pushed Play off the screen (fingers-9's acciaccatura,
  // 79 px) — paged two lines at a time, like a long run.
  const graceRun = !bass && !ht && phone() && drill.notes.some((n) => n.graces?.length) && denseOnPhone(drill, drill.meter || 4);
  const paged = bass || !!drill.paged || ht || long8 || graceRun;
  // Owner 2026-11-20 (desktop): one system at a time hid the next line, so the cursor jumped to music never seen —
  // a phone keeps one system (one screen), a wide screen shows the next one too (faded, the look-ahead).
  const winSize = ht && phone() ? 1 : 2;
  const k = keyName(drill.keySig);
  const firstOfChord = (ns: typeof rh) => ns.filter((n, i) => n.chordId === undefined || ns.findIndex((m) => m.chordId === n.chordId) === i);
  /** Under a marked note (0.52): what was really played — the note name for a wrong pitch, ms early / late off time. */
  const playedLabel = (n: ExpNote): string => {
    const r = byKey.get(noteKey(n));
    if (!r) return '';
    // The ✕ and the ghost head are drawn on the staff; the label names the note really played.
    // (spelled in the key, as the coach's line names it: "G♭ instead of D" under a G♭, never an F♯ label)
    if (r.played && r.played.pitch !== n.pitch) {
      const sp = spellIn(r.played.pitch, k, drill.sharps);
      return `${sp.letter}${sp.acc === 1 ? '♯' : sp.acc === -1 ? '♭' : ''}${Math.floor(r.played.pitch / 12) - 1}`;
    }
    if (!r.played) return '';
    // L-128 (owner 2026-12-06): plain words under the head, never a raw "+62" (the tick beside it shows how far)
    if (r.dev !== null && Math.abs(r.dev) > timingMs) return r.dev > 0 ? (lang === 'he' ? 'מאוחר' : 'late') : lang === 'he' ? 'מוקדם' : 'early';
    return '';
  };
  // Lines by bars (0.52): two bars a line, bar lines and the time signature — never a lone note on its own line.
  // Positions are in quarter notes (eighth-note meters: beats × ½).
  const meter = (drill.meter || 4) * qk;
  const sig = drill.pulse === 8 ? `${drill.meter}/8` : undefined;
  // COURSE-FEEDBACK-UI §4.1 (the score as hero): on a phone, one bar a line when a bar holds 8+ notes, so heads read
  // at ~9 px instead of ~5 px.
  // Hands together on a phone: one bar a system always (two staves share the height; heads ≥ 9 px).
  const boxRef = useRef<HTMLDivElement>(null);
  const tailRef = useRef<HTMLDivElement>(null);
  const htPhone = ht && phone();
  // Hands together on a phone: the two staves of a system share one width and line up bar for bar. Each staff reports
  // the width it was drawn at (a dense bar widens itself: NoteStaff); both are then drawn at the wider of the two (the
  // 3:2 polyrhythm's right hand came out 340 units wide over a 300-unit left hand, its bar lines off). Per item.
  // (keyed by the item, its key / transposition (the notes drawn) and the screen width: a replay in another key or a
  // rotation never keeps a stale width)
  const htKey = `${drill.itemId}|${drill.spec?.key ?? ''}|${drill.notes.length}|${drill.notes[0]?.pitch ?? ''}|${typeof window !== 'undefined' ? window.innerWidth : 0}`;
  const [htW, setHtW] = useState<{ item: string; w: Record<number, number> }>({ item: htKey, w: {} });
  const htWidth = (li: number): number | undefined => (htW.item === htKey ? htW.w[li] : undefined);
  const onHtWidth = (li: number) => (w: number) =>
    setHtW((p) => {
      const cur = p.item === htKey ? p.w : {};
      return (cur[li] ?? 0) >= w ? (p.item === htKey ? p : { item: htKey, w: cur }) : { item: htKey, w: { ...cur, [li]: w } };
    });
  const bq = (n: ExpNote) => n.beat * qk;
  const dq = (n: ExpNote) => n.dur * qk;
  // Owner 2026-12-01 (a wide screen: "the staff is centred with very large empty space on both sides"): from 700 px the
  // lines are fitted to the room the score really has — as many bars a line as read at a comfortable staff space
  // (fitBars), drawn at that scale, the lines in view kept inside one screen's height — instead of two bars a line
  // stretched or shrunk by a height cap. A phone keeps its own layout.
  const room = useStaffRoom(boxRef, drill.itemId);
  const phoneFit = usePhoneFit(boxRef, ht && phone(), `${drill.itemId}|${result ? 'r' : ''}`);
  const tl = hasTimeline(drill);
  const wideFit = useMemo((): (FitOut & { perQ: number; win: number }) | null => {
    if (!room || phone()) return null;
    const bars = tl ? staffLines(drill, 0).flatMap((l) => l.bars.map((b) => [b.from, b.from + b.len] as [number, number])) : evenBars(meter, Math.ceil(Math.max(0, ...drill.notes.map((n) => (n.beat + n.dur) * qk)) / meter - 1e-6));
    // a switch drill's scale lane never lifts the 8-bar cut (one phone screen): over 32 beats it is paged instead
    const shownBars = drill.chart || paged || tl ? bars : bars.slice(0, 8);
    if (!shownBars.length) return null;
    const hands = [rh, lh].filter((h) => h.length);
    // FIXES-FROM-PRACTICE 12: the columns the staff really draws (two voices, ties over a beat, split rests), never fewer
    // than the onset count — a line fitted to fewer columns than it draws came out wider than the room
    const colsOf = hands.map((h) => { const c = barColumns(firstOfChord(h), shownBars, qk); const dr = drawnBarColumns(h, shownBars, qk); return c.map((x, i) => Math.max(x, dr[i] ?? 0)); });
    const barCols = shownBars.map((_, i) => Math.max(1, ...colsOf.map((c) => c[i])));
    // the staves of a line (hands together: a system of two) and their cropped heights from the written range, and the
    // lines in view (a paged score shows its window)
    const labelled = fingering && drill.notes.some((n) => n.finger);
    const units = [rh.length ? staffUnitsFor(rh.map((n) => n.pitch + shift), rhClef, labelled) : 0, lh.length ? staffUnitsFor(lh.map((n) => n.pitch + shift), 'bass', labelled) : 0].filter((u) => u > 0);
    // the marks' room per line (all the item's marks: a page that has fewer only gets a little air)
    const marksPx = marksFitPx(drillPerfKinds(drill.notes, drill.pedalMarks), units.length);
    // (an unpaged score's further lines scroll in its box, as before: the height fits two at most)
    const fitWith = (win: number) => {
      const linesFor = (b: number) => Math.min(win, Math.ceil(shownBars.length / b));
      // the score box also holds the pager (more lines than in view) and a song's chord chart
      const extra = (b: number) => (paged && Math.ceil(shownBars.length / b) > win ? FIT_PAGER_PX : 0) + (drill.chart || drill.lane ? FIT_CHORDS_PX * linesFor(b) : 0) + marksPx * linesFor(b);
      return fitBars({ width: room.w, barCols, spacing: FIT_SPACING, heightSS: (b) => staffSpaceForHeight((room.h - extra(b)) * 0.92, units, linesFor(b)) });
    };
    // A paged score whose two systems would only fit tiny (a wide-range scale, hands together): one system at a time
    // with the pager, as on a phone — readable heads beat seeing the next system.
    let win = paged ? winSize : 2;
    let f = fitWith(win);
    if (paged && win > 1 && f.ss < WIDE_FIT_SS * 0.85) {
      const one = fitWith(1);
      if (one.ss > f.ss) {
        f = one;
        win = 1;
      }
    }
    const maxLen = Math.max(...shownBars.map(([a, z]) => z - a));
    return { ...f, perQ: f.bars * maxLen, win };
  }, [room, drill, meter, qk, paged, tl, ht, winSize, fingering, upTo]); // eslint-disable-line react-hooks/exhaustive-deps
  const per = wideFit && !tl ? meter * wideFit.bars : meter * (meter >= 6 || htPhone || denseOnPhone(drill, meter / qk) ? 1 : 2);
  // Mixed meters / a tempo map (prog timeline): lines of whole bars from the engine, bar lines and time signatures per bar.
  const sl = tl ? staffLines(drill, wideFit ? wideFit.perQ : 8) : null;
  const lineAtQ = (q: number) => (sl ? Math.max(0, sl.findIndex((l) => q < l.to - 1e-6) < 0 ? sl.length - 1 : sl.findIndex((l) => q < l.to - 1e-6)) : Math.floor(q / per + 1e-6));
  const lineOf = (n: ExpNote) => lineAtQ(bq(n));
  // A song shows all of itself (≤ 96 notes); a bass drill all of itself in a moving window (B2); others their first 8 bars.
  // A paged item (a piece's long section) all of itself too.
  const shown = (ns: ExpNote[]) => firstOfChord(ns).filter((n) => drill.chart || paged || bq(n) < meter * 8);
  const nLines = Math.max(1, ...shown(paged ? [...rh, ...lh] : rh).map((n) => lineOf(n) + 1));
  const firstBad = result ? shown(rh).find((n) => markFor(n, rh) && markFor(n, rh) !== 'ok') : undefined;
  // Owner 2026-11-20: reading-play must be perfect — while a take runs, every line is drawn and the score box scrolls
  // smoothly: the line being played near the top, the next one or two below it, the scroll easing in over the last part
  // of each line and landing as the next line starts (tied to the beat, not to a clock), as score-following apps do.
  const playing = beat >= 0 && !result;
  // the lines in view at once (a wide screen may show one system at a time: wideFit.win)
  const winN = wideFit ? wideFit.win : winSize;
  // (the pager counts bars when every line is one bar — hands together on a phone — else lines)
  const oneBarLines = sl ? sl.every((l) => l.bars.length === 1) : per <= meter + 1e-6;
  const win = useLineWindow(nLines, beat >= 0 ? (sl ? lineAtQ(beat * qk) * per : beat * qk) : -1, per, firstBad ? lineOf(firstBad) : 0, winN, { lang: lang === 'he' ? 'he' : 'en', bars: oneBarLines });
  /** Items per line of each staff (hands together: both lines of a system are drawn as wide as the fuller one). */
  const lineItems = new Map<string, number>();
  // Owner 2026-12-05 (ii–V–I with triads: the chart row's four equal cells stood apart from the narrower staff): the
  // chords on the item's clock, each drawn over the onset it names on the top staff of its line (chordSpots.ts)
  const barStarts = sl ? sl.flatMap((l) => l.bars.map((b) => ({ from: b.from, len: b.len }))) : null;
  // (a guitar chart that writes only its first bars, upTo: the chart under it names the rest)
  // the chart row: a song's chords, or a switch drill's scale lane (SPEC-SCALE-SWITCHING §8.3: folded into the chart row)
  // (the lane keeps the staff's 8-bar cut: only the chips of the bars on screen)
  const rowChart = drill.chart?.length ? drill.chart : paged || tl ? drill.lane : drill.lane?.slice(0, 8);
  const chords = rowChart?.length ? chartChords(rowChart, (k) => barStarts?.[k]?.from ?? k * meter, (k) => barStarts?.[k]?.len ?? meter).filter((c) => upTo === undefined || c.q < upTo * qk - 1e-6) : null;
  const topStaff = rh.length ? rh : lh;
  // Performance marks (owner 2026-12-12, one shared staff renderer): dynamics, hairpins, articulations, slurs, pedal,
  // octave lines and clef changes, per drawn item (engine/perfMarks.ts); the "Marks" legend lists exactly the kinds shown.
  // (a paged item: only the marks on the page in view — the legend follows the ‹ › pages and the take's moving window)
  const onPage = (n: ExpNote) => !paged || nLines <= winN || (lineOf(n) >= win.from && lineOf(n) < win.from + winN);
  const perfShown = drill.notes.filter((n) => (upTo === undefined || n.beat < upTo - 1e-6) && (drill.chart || paged || n.beat * qk < meter * 8) && onPage(n));
  const pageQ = !paged || nLines <= winN ? null : sl ? [sl[win.from]?.from ?? 0, sl[Math.min(sl.length, win.from + winN) - 1]?.to ?? Infinity] : [win.from * per, (win.from + winN) * per];
  const pedShown = pageQ && drill.pedalMarks ? drill.pedalMarks.filter((m) => m.end * qk > pageQ[0] + 1e-6 && m.start * qk < pageQ[1] - 1e-6) : drill.pedalMarks;
  const perfKindsAll = drillPerfKinds(perfShown, pedShown);
  const perfOn = perfKindsAll.length > 0;
  const dynOf = new Map<ExpNote[], Map<ExpNote, Dyn>>();
  const linePerf = (items: StaffItem[], ns: ExpNote[], staffClef: string, lineStart: number, lineEnd: number): { perf: ItemPerf[]; open: { hair: boolean; ped: boolean; hairIn: boolean } } => {
    let dm = dynOf.get(ns);
    if (!dm) dynOf.set(ns, (dm = shownDynamics(ns)));
    const def: Clef2 | undefined = staffClef === 'bass' ? 'bass' : staffClef === 'treble' ? 'treble' : undefined;
    const sorted = [...ns].sort((a, b) => a.beat - b.beat);
    // the clef in force where the line starts (a clef change on an earlier line holds)
    let c: Clef2 | undefined = def;
    for (const n of sorted) {
      if (bq(n) > lineStart + 1e-6) break;
      c = def ? (n.clef ?? def) : undefined;
    }
    // hands together: the pedal is written once, under the bass staff; a dynamic or hairpin the right hand already shows
    // at the same beat is not written again under the left hand
    const lower = ht && ns === lh;
    const upper = ht && ns === rh;
    // the right hand's dynamic in force at a beat (its latest note there or before)
    const rhDyn = (beat: number) => [...rh].filter((m) => m.beat <= beat + 1e-6 && m.dynMark).sort((a, b) => b.beat - a.beat)[0]?.dynMark;
    const rhAt = (beat: number) => (lower ? rh.filter((m) => Math.abs(m.beat - beat) < 1e-6) : []);
    const perf = items.map((x) => {
      if (x.n && def) c = x.n.clef ?? def;
      const under = !x.n && x.p !== undefined ? [...sorted].reverse().find((m) => m.pitch + shift === x.p && bq(m) < x.at - 1e-6) : undefined;
      let dyn = x.n ? groupOf(x.n, ns).map((g) => dm!.get(g)).find(Boolean) : undefined;
      if (dyn && x.n && lower && rhDyn(x.n.beat) === dyn) dyn = undefined;
      const p = itemPerf(x.n, { dyn, ped: upper ? undefined : pedalAt(drill.pedalMarks, x.at / qk), clef: c, under });
      if (p.hair && x.n && rhAt(x.n.beat).some((m) => m.hair === p.hair)) delete p.hair;
      return p;
    });
    const lastP = perf[perf.length - 1];
    const nextNote = sorted.find((m) => bq(m) >= lineEnd - 1e-6);
    const pk = pedalAt(drill.pedalMarks, lineEnd / qk - 1e-3);
    const firstP = perf.find((p) => p && !p.rest);
    const prevNote = [...sorted].reverse().find((m) => bq(m) < lineStart - 1e-6);
    const hairIn = !!(firstP?.hair && prevNote?.hair === firstP.hair && (prevNote.hairSeg ?? 0) === (firstP.hairSeg ?? 0));
    return { perf, open: { hairIn, hair: !!(lastP?.hair && nextNote?.hair === lastP.hair && (nextNote.hairSeg ?? 0) === (lastP.hairSeg ?? 0)), ped: !upper && pk !== undefined && drill.pedalMarks![pk].end > lineEnd / qk + 1e-6 } };
  };
  const draw = (ns: typeof rh, clef: 'treble' | 'bass' | 'tenor', windowed: boolean, sysWidth?: (li: number) => number | undefined) => {
    const all = shown(ns);
    const lines: (typeof all)[] = [];
    for (const n of all) (lines[lineOf(n)] ??= []).push(n);
    // a line with no new note but a note tied over from the line before is still drawn (the tie's continuation)
    for (let li = 0; li < nLines; li++) {
      const ls = sl ? (sl[li]?.from ?? li * per) : li * per;
      if (!lines[li] && all.some((n) => bq(n) < ls - 1e-6 && bq(n) + dq(n) > ls + 0.24)) lines[li] = [];
    }
    // A short last line (one bar, a held note) is drawn at the same scale as the others: every line of a staff gets at
    // least the widest line's natural width, so the SVG is not stretched to the full width (a 1-bar line came out huge).
    // A grace note takes a column (NoteStaff draws it so). One staff on a phone with graces: every line at the spacing
    // of the widest one (graceSpacing), cropped to the drawn music like a hands-together system — a bar of graced
    // quarters used to come out ~120 px tall (fingers-9's acciaccatura).
    const cols = (l?: typeof all) => (l ?? []).reduce((a, n) => a + 1 + (n.graces?.length ?? 0), 0);
    const maxCols = Math.max(0, ...lines.map(cols));
    const graced = !htPhone && phone() && all.some((n) => n.graces?.length);
    const sp = htPhone ? 0 : wideFit ? FIT_SPACING : graced ? graceSpacing(maxCols) : phone() ? 32 : 44;
    // FIXES-FROM-PRACTICE 12: a fitted score draws every line at the fit's own width (its columns, as fitBars counted
    // them) — counting each note (two held fingers, a second voice) made the card wider than the room: a sideways scroll
    // that never followed the playhead
    const evenW = wideFit ? wideFit.units : !htPhone && lines.filter(Boolean).length > 1 ? 90 + maxCols * sp : undefined;
    return lines.map((xs, li) => {
      if (!xs || (windowed && !playing && (li < win.from || li >= win.from + winN))) return null;
      const fing = fingering && xs.some((n) => n.finger);
      const labels = result ? xs.map((n) => playedLabel(n) || (fing && n.finger ? String(n.finger) : '')) : fing ? xs.map((n) => (n.finger ? String(n.finger) : '')) : undefined;
      const marks = result ? xs.map((n) => markFor(n, ns)) : undefined;
      const devs = result ? xs.map((n) => byKey.get(noteKey(n))?.dev ?? null) : undefined;
      const lives = lv ? xs.map((n) => liveFor(n, ns)) : null;
      const priors = pf ? xs.map((n) => pf.at(groupOf(n, ns))) : null;
      const ghosts = result ? xs.map((n) => { const p = byKey.get(noteKey(n))?.played; return p && p.pitch !== n.pitch ? p.pitch + shift : null; }) : undefined;
      // The line's items (notes, tied continuations, rests), each with where it really starts (staffItems.ts: pure, so the
      // guard tests check the item the now-cue is on against the note due).
      const lineStart = sl ? sl[li].from : li * per;
      const lineEnd = sl ? sl[li].to : lineStart + per;
      const barEnd = (q: number) => (sl ? (sl[li].bars.find((b) => q < b.from + b.len - 1e-6) ?? sl[li].bars[sl[li].bars.length - 1]).from + (sl[li].bars.find((b) => q < b.from + b.len - 1e-6) ?? sl[li].bars[sl[li].bars.length - 1]).len : Math.ceil(q / meter - 1e-6) * meter);
      const { items, tins, carry, two } = staffLineItems({ xs, all, ns, lineStart, lineEnd, barEnd, qk, shift, ornCode });
      const lp = perfOn ? linePerf(items, ns, clef, lineStart, lineEnd) : null;
      const idx = (n: ExpNote) => xs.indexOf(n);
      // The now-cue: the item (note or rest) the running take is on, in this line.
      const cur = beat >= 0 && !result ? beat * qk : -1;
      const lineChords: StaffChord[] | undefined =
        chords && ns === topStaff
          ? lineChordSpots(chords, items.map((x) => x.at), lineStart, lineEnd, items.map((x) => !!x.n)).map((c, k, a) => {
              const dots = !result && (k === 0 || a[k - 1].bar !== c.bar) ? roles?.[c.bar] : undefined;
              return { item: c.item, sym: c.sym, bar: c.bar, q: c.q, now: cur >= c.q - 1e-6 && cur < c.end - 1e-6, ...(dots?.length ? { dots } : {}) };
            })
          : undefined;
      // L-084 (owner: "a blue bar after the notes"): the cue stops on the line's last item at its onset and stands
      // there — it never glides on through the last note's length into the empty staff before the line's end.
      const now = cur >= lineStart - 0.03 && cur < lineEnd - 0.03 ? Math.min(glidePos(items.map((x) => x.at), lineEnd, cur, 0), Math.max(0, items.length - 1)) : -1;
      // Look-ahead: while playing, every line but the one being played is drawn faded.
      const ahead = beat >= 0 && !result && now < 0;
      // Played notes not in the score (§4.1): a small ✕ above this staff where they were played (hands together: the
      // treble staff takes notes from middle C up, the bass staff the rest).
      const exAts = items.map((x) => x.at);
      const exIdx = (result ? result.extras : live?.extras ?? [])
        ?.filter((e) => (!ht || (clef === 'bass') === e.pitch < 60) && e.beat * qk >= lineStart - 1e-6)
        .map((e) => extraIndex(exAts, e.beat * qk, lineEnd))
        .filter((f): f is number => f !== null);
      return (
        <NoteStaff
          perf={lp?.perf}
          perfOpen={lp?.open}
          chords={lineChords}
          extras={exIdx?.length ? exIdx : undefined}
          now={now}
          ahead={ahead}
          spacing={htPhone ? htSpacing(items) : sp}
          minWidth={(lineItems.set(`${clef}${li}`, items.length), sysWidth?.(li) ?? evenW ?? (htPhone ? htWidth(li) : undefined))}
          onWidth={htPhone ? onHtWidth(li) : undefined}
          fit={htPhone || graced || !!wideFit}
          // the labels under the heads (a finger; after a take the note played, "late" / "מאוחר") never widen a drill's
          // line: its width comes from the music alone, so the review keeps the take's heads and Hebrew draws the same
          // size as English (2026-12-09: a Hebrew review at 390 px was drawn smaller)
          tightLabels
          boxW={wideFit ? Math.min(room ? room.w - 20 : Infinity, (Math.max(220, sysWidth?.(li) ?? evenW ?? 90 + cols(xs) * sp) * wideFit.ss) / 10) : undefined}
          key={`${clef}${li}`}
          along={alongNotes.length > 0 && (alongHand === 'L') === (clef === 'bass')}
          notes={items.map((x) => (x.n ? x.n.pitch + shift : (x.p ?? 71)))}
          rests={items.map((x) => !x.n && x.p === undefined)}
          extra={items.some((x) => x.extra?.length) ? items.map((x) => x.extra) : undefined}
          ties={items.some((x) => x.tie) ? items.map((x) => !!x.tie) : undefined}
          tieIn={!two && !!carry}
          tieIns={two && tins.size ? items.map((_, k) => tins.has(k)) : undefined}
          vox={two ? items.map((x) => x.v) : undefined}
          graces={items.some((x) => x.n?.graces?.length) ? items.map((x) => x.n?.graces) : undefined}
          sharps={drill.sharps}
          spells={items.some((x) => x.n?.spell) ? items.map((x) => x.n?.spell) : undefined}
          orns={items.some((x) => x.orn) ? items.map((x) => x.orn) : undefined}
          arps={items.some((x) => x.n?.arp && x.extra?.length) ? items.map((x) => !!(x.n?.arp && x.extra?.length)) : undefined}
          chord={false}
          keyPc={rhythmOnly ? null : k}
          clef={clef}
          perc={rhythmOnly}
          durs={items.map((x) => x.dur)}
          tups={items.some((x) => x.tup !== undefined) ? items.map((x) => x.tup) : undefined}
          ratios={items.some((x) => x.ratio) ? items.map((x) => x.ratio) : undefined}
          labels={labels ? items.map((x) => (x.n ? labels[idx(x.n)] : '')) : undefined}
          marks={marks ? items.map((x) => (x.n ? marks[idx(x.n)] : undefined)) : undefined}
          heads={result ? headMarks(items, ns) : undefined}
          touch={touchAt.size ? items.map((x) => (x.n ? groupOf(x.n, ns).map((g) => touchAt.get(noteIndex.get(noteKey(g)) ?? -1)).find(Boolean) : undefined)) : undefined}
          devs={devs ? items.map((x) => (x.n ? devs[idx(x.n)] : null)) : undefined}
          ghosts={ghosts ? items.map((x) => (x.n ? ghosts[idx(x.n)] : null)) : undefined}
          win={result ? timingMs : (live?.win ?? timingMs)}
          live={lives ? { marks: items.map((x) => (x.n ? lives[idx(x.n)].mk : undefined)), devs: items.map((x) => (x.n ? lives[idx(x.n)].dev : null)), heads: liveHeads(items, ns) } : undefined}
          prior={priors ? { marks: items.map((x) => (x.n ? priors[idx(x.n)].mk : undefined)), devs: items.map((x) => (x.n ? priors[idx(x.n)].dev : null)) } : undefined}
          lit={soundKeys ? items.map((x) => (x.n && groupOf(x.n, ns).some((g) => soundKeys.has(`${g.pitch}@${g.beat.toFixed(4)}`)) ? x.n.hand : undefined)) : undefined}
          cue={firstBeat !== null ? (() => { const c = items.findIndex((x) => x.n && Math.abs(x.n.beat - firstBeat) < 1e-6); return c >= 0 ? c : undefined; })() : undefined}
          meter={meter}
          timeSig={li === 0 || (windowed && li === win.from) || !!sl?.[li].bars[0].sig}
          sig={sl ? sl[li].bars[0].cur : (drill.sigText ?? sig)}
          bars={sl ? sl[li].bars.map((b) => ({ len: b.len, sig: b.sig })) : undefined}
        />
      );
    });
  };
  // L-087: room under the last system (a phone, hands together, while playing and on the review), so the box can page
  // the last system to its top too — without it the scroll stopped short and the system before showed cut at the top
  useLayoutEffect(() => {
    const t = tailRef.current;
    const box = boxRef.current;
    if (!t || !box) return;
    const sys = box.querySelectorAll<HTMLElement>(':scope > .ht-system');
    const last = sys[sys.length - 1];
    const h = `${last && sys.length > 1 ? Math.max(0, box.clientHeight - last.offsetHeight - 14) : 0}px`;
    if (t.style.height !== h) t.style.height = h;
  });
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    if (!playing) return;
    const q = beat * qk;
    const L = lineAtQ(q);
    const from = sl ? (sl[L]?.from ?? L * per) : L * per;
    const to = sl ? (sl[L]?.to ?? from + per) : from + per;
    const f = to > from ? Math.min(1, Math.max(0, (q - from) / (to - from))) : 0;
    const lineEl = (i: number) => box.querySelector<HTMLElement>(`[data-ht-system="${i}"], [data-staff-line="${i}"]`);
    const cur = lineEl(L);
    if (!cur) return;
    const next = lineEl(L + 1);
    const b0 = box.getBoundingClientRect().top - box.scrollTop;
    const top = (el: HTMLElement) => el.getBoundingClientRect().top - b0 - 6;
    const ease = (u: number) => u * u * (3 - 2 * u);
    let y: number;
    if (ht) {
      // L-087 (phone, a two-octave take): the system being played is always whole in the box. The old glide over the
      // last 40% of each line slid the system being played half out of the box (5 of 77 cursor samples off screen) and
      // left the previous one cut at the top. Now the box pages: when it holds two systems, the new line (already in
      // view below) glides up over the first quarter of its time while the finished one leaves; when it holds one (a
      // phone fitted to one system), the next system comes in at the line change.
      const prev = L > 0 ? lineEl(L - 1) : null;
      const two = prev ? cur.getBoundingClientRect().bottom - prev.getBoundingClientRect().top + 8 <= box.clientHeight : false;
      y = prev && two ? top(prev) + ease(Math.min(1, f / 0.25)) * (top(cur) - top(prev)) : top(cur);
    } else {
      // ease over the last 40% of the line (smoothstep), so the eye has the next line in place before it is due (a take
      // reads ahead). A preview (Listen, the coach's demo) is watched, not read ahead: owner 2026-12-05, the system being
      // played slid half out of the box while its last notes still sounded — there the glide waits for the line's last note.
      // (read, not subscribed: the staff already redraws every frame while the beat moves)
      const previewing = demoSounding.get()?.itemId === drill.itemId;
      const lastQ = previewing ? drill.notes.reduce((m, n) => (bq(n) >= from - 1e-6 && bq(n) < to - 1e-6 ? Math.max(m, bq(n)) : m), from) : from;
      const s0 = previewing ? Math.max(0.6, Math.min(0.97, to > from ? (lastQ - from) / (to - from) + 1e-3 : 0.6)) : 0.6;
      const s = ease(Math.min(1, Math.max(0, (f - s0) / (1 - s0))));
      y = next ? top(cur) + s * (top(next) - top(cur)) : top(cur);
    }
    box.scrollTop = Math.max(0, Math.min(y, box.scrollHeight - box.clientHeight));
  });
  return (
    <>
    {/* SPEC-VARIATIONS v2 §6.2: a combination take's one-line label over its staff */}
    {drill.goal.expr?.length || drill.goal.exprOff?.length ? <ExprLabel c={drill.goal.expr ?? []} off={drill.goal.exprOff ?? []} lang={lang === 'he' ? 'he' : 'en'} className="dt-combo" /> : null}
    <div ref={boxRef} className={`drill-staff ${ht ? 'ht' : ''} ${!ht && phone() && drill.notes.some((n) => n.graces?.length) ? 'graced' : ''} ${playing ? 'following' : ''} ${wideFit ? 'fitted' : ''}`} data-bars-per-line={wideFit ? (sl ? sl.map((l) => l.bars.length).join(',') : wideFit.bars) : undefined} data-staff-ss={wideFit ? wideFit.ss.toFixed(1) : undefined} data-staff-room={room ? `${room.w}x${room.h}` : undefined} style={wideFit && room ? { maxHeight: `${Math.max(140, room.h + 20)}px` } : phoneFit ? ({ maxHeight: `${phoneFit.h}px`, '--ht-svg': `${phoneFit.svg}px` } as React.CSSProperties) : undefined} data-ht-fit={phoneFit ? phoneFit.svg : undefined} data-fit-tight={phoneFit?.tight || room?.tight ? 1 : undefined} data-now-beat={playing ? beat.toFixed(3) : undefined} data-last-onset={drill.notes.length ? Math.max(...drill.notes.map((n) => n.beat)) : 0} data-clef={rhClef} data-hands-together={ht ? 1 : undefined} data-song-chart={drill.chart?.length || undefined}>
      <PlayProgress itemId={drill.itemId} />
      {/* The chords over the staff: each line's symbols are drawn by its top staff, over the onsets they name (lineChords). */}
      {ht
        ? (() => {
            // Hands together: each system is the RH line over the LH line of the same bars (2026-11-20: with two systems
            // on a wide screen, all the RH lines came first and the LH lines after them).
            draw(rh, rhClef, paged);
            draw(lh, 'bass', paged);
            const sp = htPhone ? undefined : wideFit ? FIT_SPACING : phone() ? 32 : 44;
            const sysOf = (li: number) => Math.max(lineItems.get(`${rhClef}${li}`) ?? 0, lineItems.get(`bass${li}`) ?? 0);
            // a wide screen: every system as wide as the fullest one (one scale, justified lines), as one staff's lines are
            const widest = wideFit ? Math.max(0, ...Array.from({ length: nLines }, (_, li) => sysOf(li))) : 0;
            const sys = (li: number) => (wideFit ? Math.max(wideFit.units, 90 + sp! * widest) : sp ? 90 + sp * sysOf(li) : undefined);
            const R = draw(rh, rhClef, paged, sys);
            const L = draw(lh, 'bass', paged, sys);
            return Array.from({ length: Math.max(R.length, L.length) }, (_, li) =>
              R[li] || L[li] ? (
                <div className="ht-system" key={`sys${li}`} data-ht-system={li}>
                  {R[li]}
                  {L[li]}
                </div>
              ) : null,
            );
          })()
        : draw(rh, rhClef, paged).map((el, li) => (el ? <div className="staff-line" key={`ln${li}`} data-staff-line={li}>{el}</div> : null))}
      {!ht && lh.length > 0 && draw(lh, 'bass', paged)}
      {htPhone && (playing || result) ? <div ref={tailRef} className="ht-tail" aria-hidden="true" /> : null}
      {paged && win.pager}
      {drill.ornaments?.length ? <OrnamentLegend drill={drill} lang={lang} /> : null}
      {/* owner rule 2026-12-11: a loudness take's velocities on the notes (the band, the notes outside it, the one named) */}
      {result?.vel && result.src !== 'mic' ? <VelGraph vel={result.vel} lang={lang === 'he' ? 'he' : 'en'} /> : null}
    </div>
    {/* SPEC-REHARM v2: the chord read in each slot, kept or broken, with its own key (under the score, never cut) */}
    {result?.rbr && drill.goal.rbr ? <RbrChordRow m={result.rbr} goal={drill.goal.rbr} lang={lang === 'he' ? 'he' : 'en'} /> : null}
    {/* the marks' key: outside the scrolling score box, so its list floats over the staff and is never cut */}
    {perfOn ? <PerfLegend kinds={perfKindsAll} lang={lang} titled={!!drill.goal.expr?.length} /> : null}
    {alongNotes.length > 0 && alongHand ? <AlongLegend other={alongHand} lang={lang} graded={!!alongGraded} /> : null}
    {result && result.perNote.length > 0 && !rhythmOnly ? (
      <div className="score-clear-row">
        <ClearMarksButton lang={lang === 'he' ? 'he' : 'en'} onClick={() => setClearedFor(markSrc)} />
      </div>
    ) : null}
    </>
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

/** One mark as a small picture (the same shapes the staff draws): a head, and the tick for early / late. */
function MarkIcon({ k }: { k: 'ok' | 'early' | 'late' | 'wrong' | 'missed' }) {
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

/** The key to the marks (shape + word in ink, never colour-only text; the shapes are LTR like the music). */
export function MarkLegend({ lang }: { lang: Lang }) {
  const L = lang === 'he' ? { ok: 'נכון', early: 'מוקדם', late: 'מאוחר', wrong: 'צליל שגוי', missed: 'חסר' } : { ok: 'Right', early: 'Early', late: 'Late', wrong: 'Wrong note', missed: 'Missed' };
  return (
    <p className="mark-legend" data-mark-legend="1">
      {(['ok', 'early', 'late', 'wrong', 'missed'] as const).map((k) => (
        <span key={k} className="ml-item">
          <MarkIcon k={k} />
          {L[k]}
        </span>
      ))}
    </p>
  );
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
/** SPEC-LH-FOUNDATIONS Q6 (owner 2026-12-19): the legend of a one-hand item's two hands, and that the other one sounds. */
export function AlongLegend({ other, lang, graded = false, sounds = true }: { other: 'L' | 'R'; lang?: Lang; /** The keyboard heard that hand too: it was graded, with the same marks (bothHands.ts). */ graded?: boolean; /** The other hand sounds with the take (a timed take); a no-tempo wait pass does not play it. */ sounds?: boolean; }) {
  const he = lang === 'he';
  const mine = other === 'R' ? (he ? 'יד שמאל' : 'Left hand') : he ? 'יד ימין' : 'Right hand';
  const theirs = other === 'R' ? (he ? 'יד ימין' : 'Right hand') : he ? 'יד שמאל' : 'Left hand';
  return (
    <div className="al-legend" data-along-legend={other}>
      <span className="al-t">{he ? 'סימנים' : 'Marks'}</span>
      <span>
        <Head along={false} />
        {he ? `${mine}: החלק שלך, נבדק` : `${mine}: your part, graded`}
      </span>
      <span>
        <Head along />
        {graded ? (he ? `${theirs}: ניגנתם גם אותה, נבדקת` : `${theirs}: you played it too, graded`) : sounds ? (he ? `${theirs}: מתנגנת איתך, לא נבדקת` : `${theirs}: plays along, not graded`) : he ? `${theirs}: להצגה, לא נבדקת` : `${theirs}: shown, not graded`}
      </span>
    </div>
  );
}

/**
 * Owner 2026-12-19 (SPEC-LH-FOUNDATIONS Q6 for every module): a one-hand step's other hand sounds softly with the take (greyed on
 * the staff; a note played in it leaves the take, analyze.ts alongOff) — on the same clock as the band, in its own list: it stops
 * the moment the learner plays that hand themselves (piano.playAlong).
 */
function alongEvents(drill: Drill, beatS: number, clock?: (beat: number) => number): NoteEvent[] {
  if (!oneHandOf(drill)) return [];
  const at = (b: number) => 0.06 + (clock ? clock(b) : (drill.meter + b) * beatS);
  const len = (b: number, l: number) => (clock ? clock(b + l) - clock(b) : l * beatS);
  return (drill.along ?? []).map((a) => ({ midi: a.pitch, start: at(a.beat), duration: len(a.beat, a.dur ?? 1), velocity: 0.42, inst: 'piano' as const }));
}
/** Takes of an item in which the learner played the other hand themselves: its soft playback does not start on the next take. */
const PLAYED_OTHER = new Map<string, boolean>();

/** The band part of a bass drill as audio events (B5 drums, B11 ear prompts), in seconds from the timeline's start. */
function backingEvents(drill: Drill, beatS: number, drums: boolean, clock?: (beat: number) => number): NoteEvent[] {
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

/** Items whose prep time has run (or was skipped) in this session: prep comes once per item, not before every take. */
const prepped = new Set<string>();
/** RSL Quick Study Piece: a prep countdown before the first take of a drill with `prep` seconds. */
function usePrep(drill: Drill): { left: number; skip: () => void } {
  const [left, setLeft] = useState(() => (drill.prep && !prepped.has(drill.itemId) ? drill.prep : 0));
  useEffect(() => {
    if (left <= 0) {
      if (drill.prep) prepped.add(drill.itemId);
      return;
    }
    const t = window.setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left, drill.prep, drill.itemId]);
  return { left, skip: () => setLeft(0) };
}

/** Play a drill once: count-in, metronome, record; resolves with the analysis. */
/** Owner 2026-12-03: a note this long before beat 0 (at most half a beat) still counts — early, not missing. */
export const PRE_ROLL_MS = 250;

export function DrillTake({ drill: drillIn, bpm, lang, onDone, onBeat, drumsOk, onDrums, kit, hold = false, startOn = 0, autoStart = false, liveMarks = false, onLive, onCount, onTaking, onHeard, hear = true, hearNote, onHear, brief, briefAutoMs, cal: calIn, help, tempoShown = false, ctlSlot, gateHost }: { /** Owner 2026-12-18: the host's slot at the top of the exercise for the one-time timing check (the piece coach: the score above would push it below the fold); undefined = the card stands in place of Start, null = the slot is not mounted yet. */ gateHost?: HTMLElement | null; /** Owner 2026-12-11: the coach strip's own row (key session, By topic, the workout) — the take's start/stop control is drawn there (TakeButton, sm), no second one at the foot of the screen. */ ctlSlot?: HTMLElement | null; /** A line under Listen (the piece coach, SPEC-REPERTOIRE-READING §3.1: listening before a passage's first read-through costs its reading credit). */ hearNote?: string; /** Called when Listen starts. */ onHear?: () => void; /** The host's task line already shows the take's tempo (the piece coach: "♩ = 82 / 140"): no second "♩ = 82" before the take. */ tempoShown?: boolean; /** A counter the host bumps when a note ended the speech that held this take: if it waits for a note to start, that note starts it (once the hold lifts, within 1.5 s). */ startOn?: number; /** Owner 2026-12-03 (the piece coach): Toni is speaking / the last result is on screen: a note on the keyboard does not start the take (only Play does). */ hold?: boolean; /** AUDIT-THEORY-HELP: the concept behind the take (undefined = the drill's level; null = none, e.g. a level test). */ help?: TheoryTarget | null; /** Owner 2026-11-26 (continuous practice): an open brief in a flowing run starts by itself after this long (the card shows a countdown; Ready or a note starts it sooner). */ briefAutoMs?: number; /** Owner 2026-11-24 (taskBrief.ts): the task's brief — open (a new kind: the card, and the count-in waits for Ready, never auto-starts) or only the compact line during the take. */ brief?: BriefProp; /** The Listen button beside Play (off in a level test: reading is measured). */ hear?: boolean; /** The count-in is running (true) or not: the score's first head pulses. */ onCount?: (on: boolean) => void; /** Owner rule 2026-12-18: the count-in or the take is running (the host's "at any moment of the take"). */ onTaking?: (on: boolean) => void; /** Rule-card items (§4.7 note roles): the improvised notes heard so far, in beats (null when the take ends). */ onHeard?: (notes: { beat: number; midi: number }[] | null) => void; /** Slice 5: grade each note as it is played and hand the marks to the score (practice); off = calm (the meter only). */ liveMarks?: boolean; /** The running take's settled notes (null when it ends). */ onLive?: (l: LiveTake | null) => void; /** Owner 2026-11-13: "Again" starts the take at once (count-in), no second Play press. */ autoStart?: boolean; drill: Drill; bpm: number; lang: Lang; cal: DrillCalibration; /** SPEC-DIAGNOSTIC-FEEDBACK §3.1: the third argument is the take's raw microphone frames (absent on MIDI / untimed takes). */ onDone: (m: TakeMetrics, played: PlayedNote[], frames?: readonly { t: number; hz: number | null }[]) => void; /** Beat index of the take (after the count-in; −1 when idle) — for a score cursor. */ onBeat?: (beat: number) => void; /** B5: headphones / line-in confirmed (undefined = never asked). An audio-routing choice only — it never passes anything. */ drumsOk?: boolean; onDrums?: (headphones: boolean) => void; /** Drums: the player's kit (map, velocity bands, practice-pad mode). */ kit?: KitProfile }) {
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
  const hearRoles = !!onHeard && !!drill.goal.improv?.spans.length && !!drill.chart?.length;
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
  const calNeeded = routeSt === 'needed' && !drill.untimed && !fakeTakeOn();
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
  const prep = usePrep(drill);
  const startRef = useRef<(() => Promise<void>) | null>(null);
  // 2026-12-09 (one take uploaded twice, k-sharm:hl-3b:9:R:op0): the auto count-in's start and a note on the keys (or Play)
  // could both start a take while the first still awaited the audio unlock (phase still 'ready'): two takes ran on the
  // same input and both were graded, stored and sent. One take at a time.
  const running = useRef(false);
  // An open brief (a new task kind) never auto-starts: the count-in waits for Ready (owner 2026-11-24).
  const briefOpen = !!brief?.open && !drill.untimed;
  // SPEC-PLAYBACK-VISUAL §2.5 (owner 2026-12-06, "basic squares while a passage plays, not in step with its length"): the
  // pocket meter measures the player's own timing — while a preview of this item plays it is hidden (its place kept),
  // the staff's playhead, lit heads and progress line carry the preview
  const previewing = useDemoProgress(drill.itemId) !== null;
  const autoGo = autoStart && !briefOpen && !drill.untimed && !askDrums && !drumBlocked && !pianoBlocked && !midiMissing && !calNeeded;
  // Owner 2026-11-26: in a flowing run (the coach) a new task's brief is read, then the count-in starts by itself.
  // Owner 2026-12-06 (Q41): about 4 s after the brief is spoken AND shown — the countdown waits for Toni's line (hold) —
  // with a Pause on the card; never a wait for Ready. Pause (or the "About" sheet) stops it: then Ready or a note.
  const [autoPaused, setAutoPaused] = useState(false);
  const briefAuto = briefAutoArmed({ autoMs: briefAutoMs, flowing: autoStart, open: briefOpen, noAuto: brief?.noAuto, hold, paused: autoPaused, blocked: !!drill.untimed || askDrums || drumBlocked || pianoBlocked || midiMissing || calNeeded });
  const [autoLeft, setAutoLeft] = useState(briefAuto ? Math.ceil((briefAutoMs ?? 0) / 1000) : 0);
  const autoTimer = useRef<number | null>(null);
  const briefAutoFired = useRef(false);
  useEffect(() => {
    if (!briefAuto || briefAutoFired.current) return;
    prep.skip();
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
  // A note on the keyboard (or any computer key) = Play: the count-in starts (owner 2026-11-21, hands stay on the keys);
  // on an open brief only after a reading moment.
  const noteStarts = noteStartsTake({ ready: phase === 'ready', held: hold, autoGo, silent, blocked: askDrums || drumBlocked || pianoBlocked || midiMissing || calNeeded || !!drill.untimed || theory.busy });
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
    prep.skip();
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
    const plan = clickPlan(drill, bpm, { drums });
    const tl = { clicks: plan.clicks, wood: plan.wood, sub: plan.sub, responseAt: plan.responseAt, responseEnd: plan.responseEnd };
    const backing = backingEvents(drill, beatS, drums, hasTimeline(drill) || plan.countIn > (drill.meter || 4) ? plan.at : undefined);
    // the other hand of a one-hand step (alongEvents): soft, until the learner plays it; not at all after a take in which they did
    const oneHand = !!oneHandOf(drill) && !!drill.along?.length;
    let otherPlayed = false;
    const alongEv = PLAYED_OTHER.get(drill.itemId) ? [] : alongEvents(drill, beatS, hasTimeline(drill) || plan.countIn > (drill.meter || 4) ? plan.at : undefined);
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
        if (oneHand && !otherPlayed && alongOff(drill, bpm, [p]).length === 0) otherPlayed = true;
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
              : () => analyzeTake(drill, bpm, notes.slice(), cal, { mic: !useMidi || !!drill.sung, voice: !!drill.sung });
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
      if (alongEv.length) void piano.playAlong(alongEv, plan.responseEnd + 0.5, abort.signal, () => otherPlayed).catch(() => {});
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
      if (oneHand) PLAYED_OTHER.set(drill.itemId, otherPlayed);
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
  const start = async () => {
    if (running.current) return;
    running.current = true;
    try {
      await startTake();
    } finally {
      running.current = false;
    }
  };
  startRef.current = start;
  return (
    <div className="drill-take" data-previewing={previewing ? 1 : undefined}>
      {/* 0.91 (one screen): when the take is blocked without MIDI, the warning below says it — no second MIDI line. */}
      {/* Input check: the microphone strip's MIDI link says what MIDI adds (it replaced the old MIDI hint line). */}
      {/* 2026-12-11 screenshot review: in a coach run (ctlSlot) the strip's own line says the take — the compact line here
          repeated it, cut short ("יד ימין, אוקטבה אחת. • יד ימין • אוקטבה…"): one message per screen */}
      {brief && !ctlSlot && (phase !== 'ready' || !briefOpen || calNeeded) && <BriefLine brief={brief.brief} lang={lang} back={!!brief.compact} />}
      {brief && phase === 'ready' && briefOpen && !askDrums && !calNeeded && <BriefCard brief={brief.brief} lang={lang} auto={autoLeft > 0 ? autoLeft : undefined} onPause={autoLeft > 0 ? pauseAuto : undefined} waitNote={!!brief.noAuto || autoPaused}>{ctlSlot ? null : theory.link}</BriefCard>}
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
      {velOn && (!pianoBlocked || fakeTakeOn()) && drill.notes.length <= 32 && <VelocityBars bars={velBars(drill, pocket?.perNote, cal)} />}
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
        <button className="link drums-route" onClick={() => onDrums(!drumsOk)} data-drums={drums ? 'on' : 'off'} data-band={drill.band && drums ? drill.band.style : undefined}>
          {drums ? (drill.band ? (lang === 'he' ? 'להקה באוזניות · להחליף לקליק' : 'Band in headphones · switch to the click') : lang === 'he' ? 'תופים באוזניות · להחליף לקליק' : 'Drums in headphones · switch to the click') : lang === 'he' ? 'קליק ברמקול · יש לי אוזניות' : 'Click on the speaker · I have headphones'}
        </button>
      )}
      {phase === 'ready' && drill.goal.free && drill.band && !drums && !askDrums && !drumBlocked && (
        // Trading (PIANO_JAZZ P2 / guitar g-impro 7): by mic on a speaker the band stays out under your bars — say why.
        <p className="field-hint" data-trade-silent="1">
          {lang === 'he' ? 'בתיבות שלכם הלהקה שותקת, כדי שהמיקרופון ישמע רק אתכם. עם אוזניות או MIDI היא מלווה אתכם.' : 'The band lays out under your bars so the mic hears only you. With headphones or MIDI it comps for you.'}
        </p>
      )}
      {phase === 'ready' && askDrums ? (
        // B5: the headphones gate — where the sound goes, so the mic hears only the player's instrument. Not a pass of anything.
        <div className="sheet-backdrop drums-gate-backdrop">
        <div className="sheet drums-gate" data-drums-gate="1" role="dialog" aria-modal="false">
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
            <button className="btn primary" onClick={() => onDrums!(true)} data-drums-choice="headphones">
              {lang === 'he' ? 'אוזניות / חיבור קווי' : 'Headphones / line-in'}
            </button>
            <button className="btn ghost" onClick={() => onDrums!(false)} data-drums-choice="speaker">
              {lang === 'he' ? 'רמקול: רק קליק' : 'Speaker: click only'}
            </button>
          </div>
        </div>
        </div>
      ) : phase === 'ready' && prep.left > 0 ? (
        // RSL Quick Study Piece: time to read the score first (the player may start sooner).
        <div className="drill-prep" data-prep={prep.left}>
          <p className="field-hint">{lang === 'he' ? `זמן הכנה: קראו את התווים · ${prep.left} שנ׳` : `Prep time: read the score · ${prep.left} s`}</p>
          <button className="btn primary" onClick={prep.skip} data-prep-ready="1">
            {lang === 'he' ? 'מוכנים' : 'Ready'}
          </button>
        </div>
      ) : phase === 'ready' ? (
        <>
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
              <button
                type="button"
                className="link"
                onClick={() => {
                  const v = useMidi ? 'mic' : 'midi';
                  setGuitarInputPref(v);
                  setGIn(v);
                }}
                data-guitar-input-switch="1"
              >
                {(useMidi ? GT.useMic : GT.useMidi)[lang]}
              </button>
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
              <button type="button" className="link" onClick={() => reopenRouteCalibration(input.src, input.device)} data-lat-recal="1">
                {lang === 'he' ? 'לכייל' : 'Calibrate'}
              </button>
            </p>
          )}
          {hear && hearNote && (
            <p className="field-hint hear-note" data-hear-note="1" dir="auto">
              {hearNote}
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
              <div className="take-start">
                {hear && <HearButton drill={drill} bpm={bpm} lang={lang === 'he' ? 'he' : 'en'} onBeat={onBeat} {...(onHear ? { onPlay: onHear } : {})} />}
                {!ctlSlot && theory.icon}
                {!ctlSlot && btn}
              </div>
            );
            return (
              <>
                {side || (!ctlSlot && <div className="take-start">{btn}</div>)}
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
                <div className="take-start">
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
export function silentTake(drill: Pick<Drill, 'notes'>, played: readonly unknown[]): boolean {
  return drill.notes.length > 0 && played.length === 0;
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
        <button className="btn" onClick={onAgain}>
          <Icon k="again" /> {tx.again}
        </button>
        {m.verdict !== 'clean' && !rushing && !free && (
          <button className="btn ghost" onClick={onSlower}>
            {tx.slower}
          </button>
        )}
        {onFree && !free && (
          <button className="btn ghost" onClick={onFree} data-to-rubato="1">
            {lang === 'he' ? 'פעם אחת בלי קצב' : 'Once in free time'}
          </button>
        )}
        {onNext && (
          <button className="btn primary" onClick={onNext}>
            {tx.next} <Icon k="fwd" />
          </button>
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
          <div className="take-start">
            <TakeButton state={{ k: 'stop' }} lang={lang === 'he' ? 'he' : 'en'} onClick={() => (ac.current?.abort(), setI(-1))} data-drill-stop="1" />
          </div>
        </>
      ) : (
        <>
          <p className="field-hint">{lang === 'he' ? `תו אחד בכל פעם, בלי קצב — עד ${maxMs / 1000} שניות לכל תו.` : `One note at a time, no beat — up to ${maxMs / 1000} s each.`}</p>
          <div className="take-start">
            <TakeButton state={{ k: 'play' }} lang={lang === 'he' ? 'he' : 'en'} onClick={run} data-drill-play="1" />
          </div>
        </>
      )}
    </div>
  );
}

/** The take's end after the last key is released (owner 2026-11-27): a moment for a stray extra note. */
const EARLY_END_MS = 150;
