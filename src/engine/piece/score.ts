// The piece model (SPEC-PIECE §3) and its importers: MusicXML (score-partwise, repeats and 1st / 2nd endings
// expanded to the order they are played) and Standard MIDI Files. Pure.
// Time is in quarter-note beats from the start of the performance order.

import { find, kid, kids, parseXml, txt, type XNode } from './xml';

export type PieceHand = 'R' | 'L';

export interface PieceNote {
  midi: number;
  /** Onset (quarter beats from the start, performance order). */
  start: number;
  /** Written length (quarter beats; tied notes merged). */
  dur: number;
  /** Index into Piece.bars (performance order). */
  bar: number;
  hand: PieceHand;
  /** Articulation marks on the note. */
  staccato?: boolean;
  accent?: boolean;
  /** A tenuto line (MusicXML <tenuto>). */
  tenuto?: boolean;
  /** A pause (MusicXML <fermata>). */
  fermata?: boolean;
  /** The clef in force on the note's staff when it is not that hand's own (R treble, L bass): a clef change (MusicXML <clef>). */
  clef?: 'treble' | 'bass';
  /** Under an arpeggio sign (MusicXML <arpeggiate>): the chord is rolled, as written — not played together. */
  arpeggiate?: boolean;
  /** Dynamic in force (pp … ff) when the score says so. */
  dyn?: string;
  /** Under a hairpin (MusicXML <wedge>): crescendo or diminuendo. */
  hair?: 'cresc' | 'dim';
  /** Which hairpin of the line (a drill's ExpNote.hairSeg): two in a row of one kind stay two. */
  hairSeg?: number;
  /** A long change written as words (a drill's ExpNote.hairText, perfMarks hairNotation): "cresc. - - -" / "poco a poco". */
  hairText?: 'words' | 'poco';
  /** Under a slur (MusicXML <slur>): its id, unique in the piece. */
  slur?: number;
  /** Grace notes before this note (drawn small; graded softly, engine/drills/grace.ts). */
  graces?: import('../drills/types').Grace[];
  /** Two voices on the hand's staff: 1 = upper (stems up), 2 = lower (stems down). Absent = the hand's only voice. */
  voice?: 1 | 2;
  /** MEASUREMENT-AUDIT G12: a sudden mark on this onset (sf / sfz / fz / rf → 'sf'; fp / sfp → 'fp'). */
  sub?: 'sf' | 'fp';
  /** MEASUREMENT-AUDIT G13: under una corda (until tre corde). */
  uc?: boolean;
  /** Written fingering (1–5; MusicXML <fingering>): a printed hint, never graded (fingering cannot be measured on MIDI). */
  finger?: number;
  /**
   * Under an octave-shift line (MusicXML <octave-shift>; 0.178): the semitones from the drawn note to the sounding one
   * (8va +12, 8vb −12, 15ma +24, 15mb −24). `midi` is always the sounding pitch (MusicXML writes sounding pitch and
   * the mark only moves the drawing); the score draws the head at `midi − ott` under the mark.
   */
  ott?: number;
  /** The note's written name where the key alone would spell it otherwise ("F♭", "B𝄫", "E♯": a drill's mode spelled one
   *  letter per degree, ExpNote.spell); the score writes the head so. */
  spell?: string;
}

export interface PieceBar {
  /** Bar number as printed (written order, 1-based). */
  number: string;
  /** Onset (quarter beats). */
  start: number;
  /** Length (quarter beats). */
  beats: number;
  /** Time signature in force. */
  sig: [number, number];
  /** A rehearsal mark / section start (double bar, repeat start, new key / time) — preferred chunk boundary. */
  boundary?: boolean;
  /** Index of the bar in written order (MusicXML; repeats unrolled): equal for every played copy of one written bar. */
  w?: number;
  /** The repeat signs written on this bar (drawn on its first played copy; piece/repeats.ts). */
  rep?: { start?: true; end?: true; ending?: number[] };
  /** This bar is reached by a written jump (D.C., D.S., To Coda), not by the next bar or a repeat sign. */
  via?: JumpVia;
  /** The key signature (fifths) in force from this bar when it differs from the bar played before (a key change; the piece's own `fifths` is the first). */
  fifths?: number;
  /** The tempo (quarter bpm) marked on this bar when it differs from the bar played before (the piece's own `tempo` is the first mark). */
  tempo?: number;
  /** A chart's form letter ('A', 'B' …; SPEC-CHART-PLAYER §1.1): a letter change sets `boundary`. */
  form?: string;
}

/**
 * One chord of a chart piece (SPEC-CHART-PLAYER §1.1): `at` / `dur` in beats within the bar / over it. The HarmonySpan
 * metadata of rotation.ts rides along, so the RBI menus, assignScales and rotationSheet read spans, never re-derive them.
 */
export interface PieceChord {
  bar: number;
  at: number;
  dur: number;
  sym: string;
  fn?: import('../rotation').Fn;
  sub?: import('../rotation').HarmonySpan['sub'];
  area?: import('../rotation').KeyCentre;
  /** The ladder device or reharm rule that wrote this chord (absent on base chords). */
  dev?: string;
}

/** A chart piece's own facts (SPEC-CHART-PLAYER §1.1). */
export interface PieceChartInfo {
  /** 'std:<id>' | 'folk:<id>' | 'drill:<id>' | 'reharm:<take id>' | 'txt:<id>'. */
  src: string;
  /** The record's original key: a catalogue fact used only to transpose. */
  orig: import('../stdKey').Home;
  /** The take key, from the shared rotation (§4). */
  key: import('../stdKey').Home;
  style: import('../charts').ChartStyle;
  meter: number;
  part: 'comp' | 'bass' | 'lines' | 'free' | 'listen';
  variant: import('../harmony/variant').VariantTag;
  /** The expected part's attacks a beat (the tempo floor's npb; never undefined, §1.1 step 6). */
  npb: number;
}

export interface Piece {
  title: string;
  composer?: string;
  bars: PieceBar[];
  notes: PieceNote[];
  /** Tempo marking (quarter bpm) when the score has one. */
  tempo?: number;
  /** Key signature (fifths, −7…7) at the start. */
  fifths: number;
  /** Where it came from ('chart': a chord chart, pieceFromChart; `fifths` = the take key's signature). */
  source: 'musicxml' | 'midi' | 'chart';
  /** How the score view draws it (default 'staff'; 'chart' = the running chord chart, SPEC-CHART-PLAYER §1.2). */
  layout?: 'staff' | 'chart';
  /** A chart's changes after the variant and the key are applied. */
  chords?: PieceChord[];
  chart?: PieceChartInfo;
  /** Ornament signs (quarter beats; engine/ornaments.ts): drawn as one head with the sign, the notes inside are the written-out realisation. */
  ornaments?: import('../ornaments').Ornament[];
  /** Pitch classes the score writes as sharps (G♯ in A minor), not flats. */
  sharps?: number[];
  /** Written sustain pedal (MusicXML <pedal>): down … up spans in quarter beats (performance order); a "change" ends one
   *  span and starts the next at the same beat. Graded on MIDI in the music layer (piece/toDrill.ts). */
  pedal?: { start: number; end: number }[];
  /** The score had one staff: its hands are a split by pitch around middle C, not the score's own (a guitar piece
   *  takes its parts from the voices instead; piece/instrument.ts guitarParts). */
  oneStaff?: true;
  /** What the reader had to guess (an octave-shift line that is never stopped …); the notes are still read. */
  warnings?: string[];
}

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** A pitch's octave (0 is a real octave: A0, B0 on the piano; missing → 4). */
const octaveOf = (o: string | undefined) => (o !== undefined && o.trim() !== '' && Number.isFinite(Number(o)) ? Number(o) : 4);

// ---------------------------------------------------------------- MusicXML

/** A note's ornament sign: <inverted-mordent> (the short trill, upper) = prall, <mordent> = mordent (lower), the turns, the trill. */
function ornOfXml(o: XNode | undefined): import('../ornaments').OrnKind | undefined {
  if (!o) return undefined;
  if (kid(o, 'trill-mark')) return 'trill';
  if (kid(o, 'inverted-mordent')) return 'prall';
  if (kid(o, 'mordent')) return 'mordent';
  if (kid(o, 'turn') || kid(o, 'inverted-turn') || kid(o, 'delayed-turn')) return 'turn';
  return undefined;
}

interface RawNote {
  midi: number;
  at: number; // within the bar, quarter beats
  dur: number;
  staff: number;
  tieStart: boolean;
  tieStop: boolean;
  staccato?: boolean;
  accent?: boolean;
  arpeggiate?: boolean;
  dyn?: string;
  hair?: 'cresc' | 'dim';
  slur?: number;
  /** The score's voice number (MusicXML <voice>). */
  voice?: string;
  /** Grace notes just before this note on its staff. */
  graces?: import('../drills/types').Grace[];
  sub?: 'sf' | 'fp';
  uc?: boolean;
  finger?: number;
  ott?: number;
  tenuto?: boolean;
  fermata?: boolean;
  /** The clef in force on the note's staff (G = treble, F = bass) as read. */
  clef?: 'treble' | 'bass';
  /** An ornament sign on the note (MusicXML <ornaments>): the sign only, the realisation not written out. */
  orn?: import('../ornaments').OrnKind;
}
interface RawBar {
  number: string;
  beats: number;
  sig: [number, number];
  notes: RawNote[];
  repeatStart: boolean;
  repeatEnd: boolean;
  /** Volta numbers on this bar ("1", "2", "1, 2"). */
  ending: number[] | null;
  /** An ending bracket opens on this bar / closes on it (stop or discontinue): the bars between inherit its numbers. */
  endingOpen?: boolean;
  endingClose?: boolean;
  boundary: boolean;
  tempo?: number;
  /** A <metronome> mark without <sound tempo>, converted to quarters. */
  metro?: number;
  /** A backward repeat played this many times in all (MusicXML repeat times; 2 when absent). */
  times?: number;
  jump?: BarJumps;
  fifths?: number;
  /** Sustain-pedal marks in the bar (quarter beats from its start). */
  pedal?: { at: number; type: 'start' | 'stop' | 'change' }[];
}

export function parseMusicXml(src: string, opts: XmlOptions = {}): Piece {
  return readMusicXml(src, opts).piece;
}

/** A part of the file, as the part picker lists it (SPEC-MYSONG-IMPORT §3.1). */
export interface PartInfo {
  id: string;
  /** <part-name> (else the instrument name; '' when the file names nothing). */
  name: string;
  /** Staves read (a TAB, cue or ossia staff beside a notation staff is not counted). */
  staves: number;
  /** Pitched notes read (sounding pitch). */
  notes: number;
  low: number;
  high: number;
  kind: 'keys' | 'guitar' | 'voice' | 'other';
  /** Read from TAB staves only. */
  tab?: true;
}
export interface XmlOptions {
  /** The part ids to read (1 or 2; the first is R, the second L). Absent or unknown: the default for the instrument. */
  parts?: string[];
  /** The kind of part the instrument reads first (piece/instrument.ts importPart): keys or guitar. */
  prefer?: PartInfo['kind'];
}
export interface XmlRead {
  piece: Piece;
  /** The parts with pitched notes, in score order (a TAB part that doubles a notation part is left out). */
  parts: PartInfo[];
  /** The part ids read. */
  chosen: string[];
  /** A D.S. with no segno, or a To Coda with no coda: played as written there. */
  unresolvedJump?: true;
}

const KEYS_RE = /piano|keyboard|klavier|pianoforte|harpsichord|cembalo|clavi|organ|orgel|celesta|e\.?\s*p\.?\b|rhodes|wurli|synth/i;
const GUITAR_RE = /guitar|gtr|gitarre|guitare|chitarra|guitarra|lute|laute|ukulele|banjo|mandolin/i;
const VOICE_RE = /voice|vocal|soprano|mezzo|alto\b|contralto|tenor|baritone|bass\s*voice|singer|chant|gesang|stimme|lead\s*vocal|melody|chorus|choir|coro/i;

function partKind(name: string, program: number | undefined): PartInfo['kind'] {
  if (GUITAR_RE.test(name)) return 'guitar';
  if (KEYS_RE.test(name)) return 'keys';
  if (VOICE_RE.test(name)) return 'voice';
  if (program !== undefined) {
    if (program >= 25 && program <= 32) return 'guitar';
    if ((program >= 1 && program <= 8) || (program >= 17 && program <= 24)) return 'keys';
    if (program >= 53 && program <= 55) return 'voice';
  }
  return 'other';
}

/** The parts read when the learner picks none: for keys the part on two staves (a keyboard one first), else one named
 *  for a keyboard, else two one-staff parts as R and L when the file has exactly two, else the first; for another
 *  preferred kind (a guitar) the first part of that kind. */
export function defaultParts(parts: PartInfo[], prefer: PartInfo['kind'] = 'keys'): string[] {
  if (!parts.length) return [];
  const own = prefer !== 'keys' ? parts.find((p) => p.kind === prefer) : undefined;
  if (own) return [own.id];
  const two = parts.filter((p) => p.staves >= 2 && p.kind !== 'voice' && p.kind !== 'guitar');
  const pick = two.find((p) => p.kind === 'keys') ?? two[0] ?? parts.find((p) => p.kind === 'keys');
  if (pick) return [pick.id];
  if (parts.length === 2 && parts.every((p) => p.staves === 1)) return parts.map((p) => p.id);
  return [parts[0].id];
}

/** The staves of a part before reading it: clef signs and staff types (TAB, cue, ossia). */
function staffPlan(part: XNode): { skip: Set<number>; map: Map<number, number>; tab: boolean; staves: number } {
  let staves = 1;
  const sign = new Map<number, string>();
  const type = new Map<number, string>();
  for (const m of kids(part, 'measure'))
    for (const at of kids(m, 'attributes')) {
      const s = Number(txt(at, 'staves'));
      if (s > staves) staves = s;
      for (const c of kids(at, 'clef')) {
        const n = Number(c.attrs.number) || 1;
        if (!sign.has(n)) sign.set(n, (txt(c, 'sign') ?? '').toUpperCase());
      }
      for (const d of kids(at, 'staff-details')) {
        const n = Number(d.attrs.number) || 1;
        const t = txt(d, 'staff-type');
        if (t) type.set(n, t);
      }
    }
  const all = Array.from({ length: staves }, (_, k) => k + 1);
  const notation = all.filter((n) => sign.get(n) !== 'TAB' && type.get(n) !== 'cue' && type.get(n) !== 'ossia' && type.get(n) !== 'editorial');
  // a part on TAB staves only is read from them (the tab carries the pitches)
  const tabOnly = !notation.length && all.some((n) => sign.get(n) === 'TAB');
  const kept = tabOnly ? all.filter((n) => sign.get(n) === 'TAB') : notation;
  const skip = new Set(all.filter((n) => !kept.includes(n)));
  const map = new Map(kept.map((n, k) => [n, k + 1]));
  return { skip, map, tab: tabOnly, staves: Math.max(1, kept.length) };
}

/** The whole read: the parts, the default or picked ones, the piece. */
export function readMusicXml(src: string, opts: XmlOptions = {}): XmlRead {
  const doc = parseXml(src);
  const score = find(doc, 'score-partwise');
  if (!score) throw new Error('Not a MusicXML score (score-partwise)');
  const title = txt(find(score, 'work'), 'work-title') || txt(score, 'movement-title') || 'Untitled';
  const composer = kids(find(score, 'identification'), 'creator').find((c) => c.attrs.type === 'composer')?.text.trim();
  const listed = new Map<string, XNode>();
  for (const sp of kids(find(score, 'part-list'), 'score-part')) listed.set(sp.attrs.id ?? '', sp);
  const warnings: string[] = [];
  const read = kids(score, 'part').map((p, k) => {
    const id = p.attrs.id ?? `P${k + 1}`;
    const sp = listed.get(id);
    const name = (txt(sp, 'part-name') || txt(find(sp, 'score-instrument'), 'instrument-name') || '').replace(/\s+/g, ' ');
    const program = Number(txt(find(sp, 'midi-instrument'), 'midi-program')) || undefined;
    const plan = staffPlan(p);
    const bars = readPart(p, warnings, plan);
    const ns = bars.flatMap((b) => b.notes);
    const info: PartInfo = { id, name, staves: plan.staves, notes: ns.length, low: ns.length ? Math.min(...ns.map((n) => n.midi)) : 0, high: ns.length ? Math.max(...ns.map((n) => n.midi)) : 0, kind: partKind(name, program), ...(plan.tab ? { tab: true as const } : {}) };
    return { info, bars };
  });
  if (!read.length || !read[0].bars.length) throw new Error('The score has no measures');
  // a TAB part that doubles a notation part (a linked tab): ≥ 90 % of its onsets match by time and pitch class
  const key = (bi: number, n: RawNote) => `${bi}:${Math.round(n.at * 48)}:${((n.midi % 12) + 12) % 12}`;
  const written = new Set(read.filter((r) => !r.info.tab).flatMap((r) => r.bars.flatMap((b, bi) => b.notes.map((n) => key(bi, n)))));
  const doubled = (r: (typeof read)[number]) => {
    if (!r.info.tab || !written.size) return false;
    const ks = r.bars.flatMap((b, bi) => b.notes.map((n) => key(bi, n)));
    return ks.length > 0 && ks.filter((k) => written.has(k)).length >= 0.9 * ks.length;
  };
  const usable = read.filter((r) => r.info.notes > 0 && !doubled(r));
  const parts = usable.map((r) => r.info);
  const wanted = (opts.parts ?? []).filter((id) => usable.some((r) => r.info.id === id)).slice(0, 2);
  const chosen = wanted.length ? wanted : defaultParts(parts, opts.prefer);
  const picked = chosen.map((id) => usable.find((r) => r.info.id === id)!);
  const base: RawBar[] = (picked[0] ?? read[0]).bars.map((b) => ({ ...b, notes: [...b.notes] }));
  if (picked[1]) base.forEach((b, i) => picked[1].bars[i] && b.notes.push(...picked[1].bars[i].notes.map((n) => ({ ...n, staff: 2 }))));
  // the tempo marks and jump signs are often written in the top part only: taken from any part, in score order
  base.forEach((b, i) => {
    for (const r of read) {
      const o = r.bars[i];
      if (!o) continue;
      if (b.tempo === undefined && o.tempo !== undefined) b.tempo = o.tempo;
      if (b.metro === undefined && o.metro !== undefined) b.metro = o.metro;
      if (o.jump) b.jump = { ...o.jump, ...b.jump };
    }
  });
  const { piece, unresolved } = expand(base, title, composer);
  if (unresolved) warnings.push('a D.S. or To Coda whose sign is missing is played as written');
  return { piece: warnings.length ? { ...piece, warnings } : piece, parts, chosen: picked.length ? chosen : [], ...(unresolved ? { unresolvedJump: true as const } : {}) };
}

const UNIT: Record<string, number> = { maxima: 32, long: 16, breve: 8, whole: 4, half: 2, quarter: 1, eighth: 0.5, '16th': 0.25, '32nd': 0.125, '64th': 0.0625 };
/** A <metronome> mark in quarters a minute (♩. = 60 → 90); undefined when it has no number (a beat = beat change). */
export function metronomeQuarters(m: XNode | undefined): number | undefined {
  if (!m) return undefined;
  const unit = UNIT[txt(m, 'beat-unit') ?? ''];
  const per = Number(/\d+(?:\.\d+)?/.exec(txt(m, 'per-minute') ?? '')?.[0]);
  if (!unit || !Number.isFinite(per) || per <= 0) return undefined;
  // the dots of the first beat unit only (a second <beat-unit> is a metric modulation, never present with per-minute)
  let dots = 0;
  let seen = false;
  for (const c of m.children) {
    if (c.name === 'beat-unit') {
      if (seen) break;
      seen = true;
    } else if (c.name === 'beat-unit-dot' && seen) dots++;
  }
  const len = unit * (2 - 1 / 2 ** dots);
  return Math.round(per * len * 100) / 100;
}

/** The jump signs a direction or a <sound> carries; the words alone when there is no <sound> (Finale often writes
 *  "D.S. al Coda" as words only). */
function jumpsOf(el: XNode, into: BarJumps): void {
  const snds = el.name === 'sound' ? [el] : kids(el, 'sound');
  let any = false;
  const ATTR: [string, keyof BarJumps][] = [['segno', 'segno'], ['coda', 'coda'], ['tocoda', 'tocoda'], ['dacapo', 'dc'], ['dalsegno', 'ds'], ['fine', 'fine']];
  for (const s of snds)
    for (const [a, k] of ATTR) {
      const v = s.attrs[a];
      if (v === undefined || (a === 'dacapo' && v !== 'yes')) continue;
      into[k] = true;
      any = true;
    }
  if (any || el.name === 'sound') return;
  const types = kids(el, 'direction-type');
  const words = types.flatMap((t) => kids(t, 'words')).map((w) => (w.text ?? '').trim()).join(' ');
  if (/\bto\s+coda\b/i.test(words) || /^\s*al\s+coda\s*$/i.test(words)) into.tocoda = true;
  else if (types.some((t) => kid(t, 'coda'))) into.coda = true;
  else if (/^\s*coda\s*$/i.test(words)) into.coda = true;
  if (types.some((t) => kid(t, 'segno'))) into.segno = true;
  if (/\bD\.\s?C\.|\bda\s+capo\b/i.test(words)) into.dc = true;
  else if (/\bD\.\s?S\.|\bdal\s+segno\b/i.test(words)) into.ds = true;
  else if (/^\s*fine\.?\s*$/i.test(words)) into.fine = true;
}

/** An octave-shift line of one staff, from its start to its stop (null = never stopped: to the part's end). */
interface ShiftSpan {
  staff: number;
  semis: number;
  from: { bar: number; at: number };
  to: { bar: number; at: number } | null;
}

/**
 * MusicXML <octave-shift> → the semitones from drawn to sounding pitch: type "down" (the notes are drawn lower than
 * they sound: 8va, 15ma) is positive, "up" (8vb, 15mb) negative; size 8 = one octave, 15 = two, 22 = three.
 */
export function octaveShiftSemis(type: string | undefined, size: string | undefined): number {
  const octs = Math.max(1, Math.round(((Number(size) || 8) - 1) / 7));
  return type === 'up' ? -12 * octs : 12 * octs;
}

/**
 * Each note's shift (0.178): a span covers the notes of its staff from its start to its stop (the stop's own place
 * excluded: a stop is written after the last note under the line), across bars. Spans of other numbers may nest: the
 * innermost (latest started) one counts.
 */
function applyShifts(bars: RawBar[], spans: ShiftSpan[]): void {
  if (!spans.length) return;
  const before = (a: { bar: number; at: number }, b: { bar: number; at: number }) => a.bar < b.bar || (a.bar === b.bar && a.at < b.at - 1e-9);
  bars.forEach((b, bi) => {
    for (const n of b.notes) {
      const here = { bar: bi, at: n.at };
      let best: ShiftSpan | null = null;
      for (const s of spans) {
        if (s.staff !== n.staff || before(here, s.from) || (s.to && !before(here, s.to))) continue;
        if (!best || before(best.from, s.from)) best = s;
      }
      if (best && best.semis) n.ott = best.semis;
    }
  });
}

function readPart(part: XNode, warnings: string[] = [], plan?: { skip: Set<number>; map: Map<number, number> }): RawBar[] {
  const out: RawBar[] = [];
  // a transposing instrument (<transpose>): semitones from written to sounding pitch, per staff (0 = every staff)
  const trans = new Map<number, number>();
  const transOf = (staff: number) => trans.get(staff) ?? trans.get(0) ?? 0;
  const skipStaff = (staff: number) => !!plan?.skip.has(staff);
  let divisions = 1;
  let sig: [number, number] = [4, 4];
  let dyn: string | undefined;
  // MEASUREMENT-AUDIT G1: hairpins and slurs in force, per staff (a direction without a staff applies to all).
  const hair = new Map<number, 'cresc' | 'dim'>();
  let hairAll: 'cresc' | 'dim' | undefined;
  const slurOpen = new Map<string, number>();
  let slurId = 0;
  /** Grace notes read, waiting for the next main note on their staff. */
  const pendingGrace = new Map<number, import('../drills/types').Grace[]>();
  // MEASUREMENT-AUDIT G12: a momentary mark (sf, fp …) belongs to the next onset of its staff (0 = every staff) and
  // never stays "in force" like p or f; fp / sfp leave the music at p (sfpp at pp).
  let pendingSub: { kind: 'sf' | 'fp'; staff: number } | null = null;
  let subAt: { staff: number; at: number; kind: 'sf' | 'fp' } | null = null;
  // G13: una corda … tre corde (written as words)
  let uc = false;
  // the clef in force per staff (a clef change inside a bar applies to the notes after it, in document order)
  const clefOf = new Map<number, 'treble' | 'bass'>();
  // 0.178: octave-shift lines, per staff and number
  const spans: ShiftSpan[] = [];
  const openShift = new Map<string, ShiftSpan>();
  // A position is a whole number of divisions over `divisions`: summed as floats, 18 sixteenth triplets (8/48 each) and the
  // <backup> to the bar's start left -8.9e-16, and the upload's `start >= 0` check dropped the second voice's first chord
  // (CI 0.228, Czerny Op. 849 No. 20). A value off the grid (divisions changed inside the bar) is left as it is.
  const onGrid = (x: number): number => {
    const u = x * divisions;
    const r = Math.round(u);
    return Math.abs(u - r) < 1e-6 ? r / divisions + 0 : x;
  };
  for (const m of kids(part, 'measure')) {
    subAt = null;
    let pos = 0;
    let maxPos = 0;
    let lastStart = 0;
    const bar: RawBar = { number: m.attrs.number ?? String(out.length + 1), beats: 0, sig, notes: [], repeatStart: false, repeatEnd: false, ending: null, boundary: out.length === 0 };
    for (const el of m.children) {
      if (el.name === 'attributes') {
        const d = txt(el, 'divisions');
        if (d) divisions = Number(d) || 1;
        const t = kid(el, 'time');
        if (t) {
          sig = [Number(txt(t, 'beats')) || 4, Number(txt(t, 'beat-type')) || 4];
          bar.sig = sig;
          bar.boundary = true;
        }
        for (const tr of kids(el, 'transpose')) {
          const semis = (Number(txt(tr, 'chromatic')) || 0) + 12 * (Number(txt(tr, 'octave-change')) || 0);
          trans.set(Number(tr.attrs.number) || 0, semis);
        }
        for (const c of kids(el, 'clef')) {
          const sg = (txt(c, 'sign') ?? '').toUpperCase();
          if (sg === 'G' || sg === 'F') clefOf.set(Number(c.attrs.number) || 1, sg === 'G' ? 'treble' : 'bass');
        }
        const k = kid(el, 'key');
        if (k && txt(k, 'fifths') !== undefined) {
          bar.fifths = soundingFifths(Number(txt(k, 'fifths')), transOf(1));
          if (out.length) bar.boundary = true;
        }
      } else if (el.name === 'backup') pos = onGrid(pos - Number(txt(el, 'duration') ?? 0) / divisions);
      else if (el.name === 'forward') pos = onGrid(pos + Number(txt(el, 'duration') ?? 0) / divisions);
      else if (el.name === 'direction') {
        const snd = find(el, 'sound');
        if (snd?.attrs.tempo) bar.tempo = Number(snd.attrs.tempo);
        const mq = metronomeQuarters(find(el, 'metronome'));
        if (mq && bar.metro === undefined) bar.metro = mq;
        const jp: BarJumps = {};
        jumpsOf(el, jp);
        if (Object.keys(jp).length) bar.jump = { ...bar.jump, ...jp };
        const dy = find(el, 'dynamics');
        if (dy?.children[0]) {
          const nm = dy.children[0].name;
          const st = Number(txt(el, 'staff')) || 0;
          if (['sf', 'sfz', 'sffz', 'fz', 'rf', 'rfz'].includes(nm)) pendingSub = { kind: 'sf', staff: st };
          else if (['fp', 'sfp', 'sfpp'].includes(nm)) {
            pendingSub = { kind: 'fp', staff: st };
            dyn = nm === 'sfpp' ? 'pp' : 'p';
          } else dyn = nm;
        }
        for (const w of kids(find(el, 'direction-type'), 'words')) {
          const t = (w.text ?? '').toLowerCase();
          if (/una\s+corda|(?:^|\s)u\.\s*c\./.test(t)) uc = true;
          if (/tre\s+corde|(?:^|\s)t\.\s*c\./.test(t)) uc = false;
        }
        const wedge = find(el, 'wedge');
        if (wedge) {
          const st = Number(txt(el, 'staff')) || 0;
          const v = wedge.attrs.type === 'crescendo' ? 'cresc' : wedge.attrs.type === 'diminuendo' ? 'dim' : undefined;
          if (st) v ? hair.set(st, v) : hair.delete(st);
          else hairAll = v;
          if (!v && !st) hair.clear();
        }
        if (find(el, 'rehearsal')) bar.boundary = true;
        // the sustain pedal (Ped. … *): a direction's <offset> moves it inside the bar
        const ped = find(el, 'pedal');
        if (ped && (ped.attrs.type === 'start' || ped.attrs.type === 'stop' || ped.attrs.type === 'change')) {
          const off = Number(txt(el, 'offset') ?? 0) / divisions || 0;
          (bar.pedal ??= []).push({ at: Math.max(0, pos + off), type: ped.attrs.type });
        }
        // octave-shift lines (8va / 8vb / 15ma / 15mb): start … stop matched by staff and number
        for (const os of kids(el, 'direction-type').flatMap((dt) => kids(dt, 'octave-shift'))) {
          const staff = Number(txt(el, 'staff')) || 1;
          const key = `${staff}:${os.attrs.number ?? '1'}`;
          const off = Number(txt(el, 'offset') ?? 0) / divisions || 0;
          const here = { bar: out.length, at: Math.max(0, pos + off) };
          const t = os.attrs.type;
          if (t === 'up' || t === 'down') {
            const prev = openShift.get(key);
            if (prev) {
              prev.to = here;
              warnings.push(`octave shift (staff ${staff}) from bar ${prev.from.bar + 1} restarted in bar ${out.length + 1} before its stop`);
            }
            const s: ShiftSpan = { staff, semis: octaveShiftSemis(t, os.attrs.size), from: here, to: null };
            spans.push(s);
            openShift.set(key, s);
          } else if (t === 'stop') {
            const s = openShift.get(key);
            if (s) {
              s.to = here;
              openShift.delete(key);
            } else warnings.push(`octave-shift stop (staff ${staff}) in bar ${out.length + 1} without a start`);
          }
        }
      } else if (el.name === 'sound') {
        if (el.attrs.tempo) bar.tempo = Number(el.attrs.tempo);
        const jp: BarJumps = {};
        jumpsOf(el, jp);
        if (Object.keys(jp).length) bar.jump = { ...bar.jump, ...jp };
      }
      else if (el.name === 'barline') {
        const rep = kid(el, 'repeat');
        if (rep?.attrs.direction === 'forward') {
          bar.repeatStart = true;
          bar.boundary = true;
        }
        if (rep?.attrs.direction === 'backward') {
          bar.repeatEnd = true;
          const times = Number(rep.attrs.times);
          if (Number.isInteger(times) && times > 2 && times <= 16) bar.times = times;
        }
        const end = kid(el, 'ending');
        if (end && (end.attrs.type === 'start' || !bar.ending)) bar.ending = (end.attrs.number ?? '1').split(/[,\s]+/).filter(Boolean).map(Number);
        if (end?.attrs.type === 'start') bar.endingOpen = true;
        if (end?.attrs.type === 'stop' || end?.attrs.type === 'discontinue') bar.endingClose = true;
        if (txt(el, 'bar-style') === 'light-light' || txt(el, 'bar-style') === 'light-heavy') {
          // a double bar ends a section: the next bar starts one (marked when it is read)
          (bar as RawBar & { endsSection?: boolean }).endsSection = true;
        }
      } else if (el.name === 'note') {
        const dur = Number(txt(el, 'duration') ?? 0) / divisions;
        const chord = !!kid(el, 'chord');
        const grace = kid(el, 'grace');
        if (grace) {
          // a grace note (0.99): kept for the next main note on its staff (a grace chord: its first note)
          const gp = kid(el, 'pitch');
          const st = Number(txt(el, 'staff')) || 1;
          if (gp && !kid(el, 'chord') && !kid(el, 'cue') && !skipStaff(st)) {
            const gm = 12 * (octaveOf(txt(gp, 'octave')) + 1) + (STEP[txt(gp, 'step') ?? 'C'] ?? 0) + (Number(txt(gp, 'alter')) || 0) + transOf(st);
            pendingGrace.set(st, [...(pendingGrace.get(st) ?? []), { pitch: Math.round(gm), ...(grace.attrs.slash === 'yes' ? { slash: true } : {}) }]);
          }
          continue;
        }
        const start = chord ? lastStart : pos;
        if (!chord) {
          lastStart = pos;
          pos = onGrid(pos + dur);
        }
        maxPos = Math.max(maxPos, pos);
        const p = kid(el, 'pitch');
        // a cue note (small, played by another instrument) and a TAB / cue / ossia staff keep their time, never sound
        if (!p || kid(el, 'rest') || kid(el, 'cue') || skipStaff(Number(txt(el, 'staff')) || 1)) continue;
        const midi = 12 * (octaveOf(txt(p, 'octave')) + 1) + (STEP[txt(p, 'step') ?? 'C'] ?? 0) + (Number(txt(p, 'alter')) || 0) + transOf(Number(txt(el, 'staff')) || 1);
        const ties = kids(el, 'tie');
        const notations = kid(el, 'notations');
        const art = kid(notations, 'articulations');
        const staff = Number(txt(el, 'staff')) || 1;
        const gs = chord ? undefined : pendingGrace.get(staff);
        if (gs) pendingGrace.delete(staff);
        const vo = txt(el, 'voice');
        const fg = Number(txt(kid(notations, 'technical'), 'fingering'));
        // slurs: a note between a slur's start and its stop (both included) belongs to it
        let slurOf: number | undefined;
        for (const sl of kids(notations, 'slur')) {
          const key = `${staff}:${sl.attrs.number ?? '1'}`;
          if (sl.attrs.type === 'start') slurOpen.set(key, ++slurId);
        }
        for (const [k2, id] of slurOpen) if (k2.startsWith(`${staff}:`)) slurOf = id;
        for (const sl of kids(notations, 'slur')) if (sl.attrs.type === 'stop') slurOpen.delete(`${staff}:${sl.attrs.number ?? '1'}`);
        const hp = hair.get(staff) ?? hairAll;
        // the momentary mark: the first onset of its staff after it (a chord: all its notes)
        let sub: 'sf' | 'fp' | undefined;
        if (subAt && subAt.staff === staff && Math.abs(subAt.at - start) < 1e-6) sub = subAt.kind;
        else if (pendingSub && (pendingSub.staff === 0 || pendingSub.staff === staff)) {
          sub = pendingSub.kind;
          subAt = { staff, at: start, kind: pendingSub.kind };
          pendingSub = null;
        } else if (subAt && subAt.staff === staff) subAt = null;
        bar.notes.push({
          ...(sub ? { sub } : {}),
          ...(uc ? { uc: true } : {}),
          ...(hp ? { hair: hp } : {}),
          ...(slurOf !== undefined ? { slur: slurOf } : {}),
          ...(gs ? { graces: gs } : {}),
          ...(vo ? { voice: vo } : {}),
          midi: Math.round(midi),
          at: start,
          dur,
          staff,
          tieStart: ties.some((t) => t.attrs.type === 'start'),
          tieStop: ties.some((t) => t.attrs.type === 'stop'),
          ...(kid(art, 'staccato') || kid(art, 'staccatissimo') ? { staccato: true } : {}),
          ...(kid(art, 'accent') || kid(art, 'strong-accent') ? { accent: true } : {}),
          ...(kid(art, 'tenuto') ? { tenuto: true } : {}),
          ...(kid(notations, 'fermata') ? { fermata: true } : {}),
          ...(clefOf.get(staff) ? { clef: clefOf.get(staff) } : {}),
          ...(kid(notations, 'arpeggiate') ? { arpeggiate: true } : {}),
          ...(dyn ? { dyn } : {}),
          ...(fg >= 1 && fg <= 5 ? { finger: fg } : {}),
          ...(ornOfXml(kid(notations, 'ornaments')) ? { orn: ornOfXml(kid(notations, 'ornaments'))! } : {}),
        });
      }
    }
    const full = (sig[0] * 4) / sig[1];
    bar.beats = m.attrs.implicit === 'yes' ? Math.max(maxPos, 0.25) : Math.max(full, maxPos);
    const prev = out[out.length - 1] as (RawBar & { endsSection?: boolean }) | undefined;
    if (prev?.endsSection) bar.boundary = true;
    out.push(bar);
  }
  for (const s of openShift.values())
    warnings.push(`octave shift (staff ${s.staff}) from bar ${s.from.bar + 1} is never stopped: it runs to the end of the part`);
  applyShifts(out, spans);
  // the kept staves renumbered 1, 2 … (a notation staff after a skipped TAB staff becomes staff 1)
  if (plan?.map.size) for (const b of out) for (const n of b.notes) n.staff = plan.map.get(n.staff) ?? n.staff;
  fillEndings(out);
  return out;
}

/** A written key signature as it sounds on a transposing instrument (B♭ clarinet: written D major → C major). */
export function soundingFifths(fifths: number, semis: number): number {
  let d = (((semis * 7) % 12) + 12) % 12;
  if (d > 6) d -= 12;
  let f = fifths + d;
  if (f > 7) f -= 12;
  if (f < -7) f += 12;
  return f;
}

/** A bracket that spans several bars is written on its first and last bar only: the bars between get its numbers.
 *  Only when the bracket is closed (stop / discontinue) before another bracket or repeat sign; an unclosed start stays
 *  on its own bar. */
function fillEndings(bars: RawBar[]): void {
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (!b.endingOpen || b.endingClose || !b.ending) continue;
    let j = i + 1;
    while (j < bars.length && !bars[j].endingClose && !bars[j].endingOpen && !bars[j].repeatStart && !bars[j].repeatEnd) j++;
    if (j >= bars.length || !bars[j].endingClose || bars[j].endingOpen) continue;
    if (bars[j].ending && bars[j].ending!.join() !== b.ending.join()) continue;
    for (let k = i + 1; k <= j; k++) bars[k].ending = [...b.ending];
    i = j;
  }
}

/** The jump signs on a written bar (SPEC-MYSONG-IMPORT §3.1): a segno or coda sign is where a jump lands (the bar's
 *  start); D.C., D.S., To Coda and Fine act at the bar's end. */
export interface BarJumps {
  segno?: true;
  coda?: true;
  tocoda?: true;
  dc?: true;
  ds?: true;
  fine?: true;
}
/** The jump that led into a played bar: back to the start (D.C.), back to the segno (D.S.), on to the coda. */
export type JumpVia = 'dc' | 'ds' | 'coda';
type OrderBar = Pick<RawBar, 'repeatStart' | 'repeatEnd' | 'ending'> & { times?: number; jump?: BarJumps };

/** Repeats and voltas → the order the bars are played. */
export function performanceOrder(bars: OrderBar[]): number[] {
  return playOrder(bars).order;
}

/**
 * Repeats, voltas (a backward repeat's `times`: played that many times) and the D.C. / D.S. / To Coda / Fine jumps →
 * the order the bars are played. The common convention [M]: To Coda and Fine count only after the D.C. / D.S. jump;
 * on the way back the repeats are not taken again and a volta group plays its last ending. Each D.C. / D.S. sign jumps
 * once. `via[k]`: the jump that led into order[k]. `unresolved`: a D.S. with no segno or a To Coda with no coda (played
 * as written there).
 */
export function playOrder(bars: OrderBar[]): { order: number[]; via: (JumpVia | undefined)[]; unresolved: boolean } {
  const order: number[] = [];
  const via: (JumpVia | undefined)[] = [];
  const taken = new Map<number, number>();
  const fired = new Set<number>();
  // a volta group (consecutive bars with ending numbers): its last number, the ending played on the way back
  const lastOf: number[] = [];
  for (let a = 0; a < bars.length; ) {
    if (!bars[a].ending) {
      a++;
      continue;
    }
    let e = a;
    while (e + 1 < bars.length && bars[e + 1].ending) e++;
    const max = Math.max(...bars.slice(a, e + 1).flatMap((b) => b.ending ?? [1]));
    for (let k = a; k <= e; k++) lastOf[k] = max;
    a = e + 1;
  }
  let i = 0;
  let start = 0;
  let pass = 1;
  let inEnding = false;
  let returning = false;
  let codaDone = false;
  let unresolved = false;
  let next: JumpVia | undefined;
  let guard = 0;
  while (i < bars.length && guard++ < 20000) {
    const b = bars[i];
    // The first bar after the last ending closes that repeat: back to pass 1, and a later backward repeat with no
    // forward sign of its own returns here (not to the earlier repeat's start). Checked before the forward sign so a
    // repeat that opens right after a 2nd ending is seen on pass 1.
    if (!b.ending && inEnding) {
      pass = 1;
      inEnding = false;
      start = i;
    }
    if (b.repeatStart && pass === 1) start = i;
    if (b.ending && !b.ending.includes(returning ? lastOf[i] : pass)) {
      i++;
      continue;
    }
    if (b.ending) inEnding = true;
    order.push(i);
    via.push(next);
    next = undefined;
    const n = taken.get(i) ?? 0;
    // a repeat at the end of an ending goes back while a later ending of its group is still to come (|1. :|2. :|3.);
    // a plain repeat goes back `times` − 1 times
    const again = b.ending ? pass < lastOf[i] : n < Math.max(2, b.times ?? 2) - 1;
    if (b.repeatEnd && !returning && again) {
      taken.set(i, n + 1);
      pass++;
      inEnding = false;
      i = start;
      continue;
    }
    if (b.repeatEnd) {
      pass = 1;
      start = i + 1;
    }
    const j = b.jump;
    if (j && returning && j.fine) break;
    if (j && returning && j.tocoda && !codaDone) {
      const after = bars.findIndex((x, k) => k > i && x.jump?.coda);
      const c = after >= 0 ? after : bars.findIndex((x, k) => k !== i && x.jump?.coda);
      if (c >= 0) {
        codaDone = true;
        returning = false;
        pass = 1;
        inEnding = false;
        start = c;
        i = c;
        next = 'coda';
        continue;
      }
      unresolved = true;
    }
    if (j && (j.dc || j.ds) && !fired.has(i)) {
      fired.add(i);
      const target = j.dc ? 0 : bars.findIndex((x) => x.jump?.segno);
      if (target >= 0) {
        returning = true;
        inEnding = false;
        start = target;
        i = target;
        next = j.dc ? 'dc' : 'ds';
        continue;
      }
      unresolved = true;
    }
    i++;
  }
  return { order, via, unresolved };
}

function expand(raw: RawBar[], title: string, composer?: string): { piece: Piece; unresolved: boolean } {
  const { order, via, unresolved } = playOrder(raw);
  const bars: PieceBar[] = [];
  const notes: PieceNote[] = [];
  let t = 0;
  const open = new Map<string, PieceNote>(); // tied notes: "midi:hand"
  const ornOf = new Map<PieceNote, import('../ornaments').OrnKind>();
  const pedal: { start: number; end: number }[] = [];
  let pedDown: number | null = null;
  // Two voices on a staff (0.99): its first voice number is voice 1 (stems up), any other voice 2 (stems down).
  const voiceIds: Record<PieceHand, string[]> = { R: [], L: [] };
  for (const rb of raw)
    for (const n of rb.notes) {
      const h: PieceHand = n.staff >= 2 ? 'L' : 'R';
      if (n.voice !== undefined && !voiceIds[h].includes(n.voice)) voiceIds[h].push(n.voice);
    }
  for (const h of ['R', 'L'] as PieceHand[]) voiceIds[h].sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
  const voiceOf = (h: PieceHand, v?: string): 1 | 2 | undefined => (voiceIds[h].length < 2 || v === undefined ? undefined : v === voiceIds[h][0] ? 1 : 2);
  // key and tempo in force on each written bar (a mark holds until the next one), to tell a change from a repeated mark
  const keyAt: (number | undefined)[] = [];
  const tempoAt: (number | undefined)[] = [];
  raw.forEach((b, i) => {
    keyAt[i] = b.fifths ?? keyAt[i - 1];
    tempoAt[i] = b.tempo || b.metro || tempoAt[i - 1];
  });
  order.forEach((ri, k) => {
    const rb = raw[ri];
    bars.push({ number: rb.number, start: t, beats: rb.beats, sig: rb.sig, ...(rb.boundary || (k > 0 && order[k - 1] !== ri - 1) ? { boundary: true } : {}), w: ri, ...(via[k] ? { via: via[k] } : {}),...(rb.repeatStart || rb.repeatEnd || rb.ending ? { rep: { ...(rb.repeatStart ? { start: true as const } : {}), ...(rb.repeatEnd ? { end: true as const } : {}), ...(rb.ending ? { ending: [...rb.ending] } : {}) } } : {}) });
    if (k > 0) {
      const prev = order[k - 1];
      const nb = bars[bars.length - 1];
      if ((keyAt[ri] ?? 0) !== (keyAt[prev] ?? 0)) nb.fifths = keyAt[ri] ?? 0;
      if (tempoAt[ri] !== undefined && tempoAt[prev] !== undefined && tempoAt[ri] !== tempoAt[prev]) nb.tempo = tempoAt[ri];
    }
    for (const n of [...rb.notes].sort((a, b) => a.at - b.at)) {
      const hand: PieceHand = n.staff >= 2 ? 'L' : 'R';
      const key = `${n.midi}:${hand}`;
      const prev = open.get(key);
      if (n.tieStop && prev && Math.abs(prev.start + prev.dur - (t + n.at)) < 1e-3) {
        prev.dur += n.dur;
        if (!n.tieStart) open.delete(key);
        continue;
      }
      const vv = voiceOf(hand, n.voice);
      const pn: PieceNote = { midi: n.midi, start: t + n.at, dur: n.dur, bar: k, hand, ...(n.finger ? { finger: n.finger } : {}), ...(n.ott ? { ott: n.ott } : {}), ...(n.sub ? { sub: n.sub } : {}), ...(n.uc ? { uc: true } : {}), ...(n.hair ? { hair: n.hair } : {}), ...(n.slur !== undefined ? { slur: n.slur } : {}), ...(n.staccato ? { staccato: true } : {}), ...(n.accent ? { accent: true } : {}), ...(n.tenuto ? { tenuto: true } : {}), ...(n.fermata ? { fermata: true } : {}), ...(n.clef && n.clef !== (hand === 'L' ? 'bass' : 'treble') ? { clef: n.clef } : {}), ...(n.arpeggiate ? { arpeggiate: true } : {}), ...(n.dyn ? { dyn: n.dyn } : {}), ...(n.graces ? { graces: n.graces } : {}), ...(vv ? { voice: vv } : {}) };
      notes.push(pn);
      if (n.orn) ornOf.set(pn, n.orn);
      if (n.tieStart) open.set(key, pn);
      else open.delete(key);
    }
    for (const pm of rb.pedal ?? []) {
      const at = t + pm.at;
      if (pm.type !== 'start' && pedDown !== null) {
        if (at > pedDown) pedal.push({ start: pedDown, end: at });
        pedDown = null;
      }
      if (pm.type !== 'stop') pedDown = at;
    }
    t += rb.beats;
  });
  // One staff only: split by pitch around middle C so "hands" still mean something.
  const oneStaff = !notes.some((n) => n.hand === 'L');
  if (oneStaff)
    for (const n of notes) {
      n.hand = n.midi < 60 && notes.some((m) => m.midi >= 60) ? 'L' : 'R';
      // a one-staff score's clef is the staff's, not a hand's: the split hands are drawn on their own staves
      delete n.clef;
    }
  notes.sort((a, b) => a.start - b.start || a.midi - b.midi);
  // owner 2026-12-13 (the Applicatio's mordents): each sign on its main note, the realisation not written out (`only`)
  const ornaments = [...ornOf].map(([n, kind]) => ({ beat: n.start, dur: n.dur, hand: n.hand, pitch: n.midi, kind, only: true as const }));
  if (pedDown !== null && t > pedDown) pedal.push({ start: pedDown, end: t });
  // the tempo: the first bar with a mark, <sound tempo> before a <metronome> of the same bar
  const marked = raw.find((b) => b.tempo || b.metro);
  const tempo = marked ? marked.tempo || marked.metro : undefined;
  const piece: Piece = { title, ...(composer ? { composer } : {}), bars, notes, tempo, fifths: raw[0].fifths ?? 0, source: 'musicxml', ...(pedal.length ? { pedal } : {}), ...(oneStaff ? { oneStaff: true as const } : {}), ...(ornaments.length ? { ornaments } : {}) };
  return { piece, unresolved };
}

// ---------------------------------------------------------------- Standard MIDI File

export function parseMidi(buf: Uint8Array, title = 'Untitled'): Piece {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const str = (o: number, l: number) => String.fromCharCode(...buf.slice(o, o + l));
  if (str(0, 4) !== 'MThd') throw new Error('Not a MIDI file');
  const ntr = dv.getUint16(10);
  const div = dv.getUint16(12);
  if (div & 0x8000) throw new Error('SMPTE time in MIDI files is not supported');
  let o = 8 + dv.getUint32(4);
  let tempo: number | undefined;
  let sig: [number, number] = [4, 4];
  let key: number | undefined;
  const sigs: { tick: number; sig: [number, number] }[] = [];
  const tracks: { midi: number; on: number; off: number; ch: number; vel: number }[][] = [];
  for (let tr = 0; tr < ntr && o < buf.length; tr++) {
    if (str(o, 4) !== 'MTrk') break;
    const len = dv.getUint32(o + 4);
    let p = o + 8;
    // a track length past the file's end (a cut or broken file) reads to the end, never billions of empty bytes
    const end = Math.min(buf.length, p + len);
    o = end;
    let tick = 0;
    let run = 0;
    const open = new Map<string, { on: number; vel: number }>();
    const notes: { midi: number; on: number; off: number; ch: number; vel: number }[] = [];
    const vlq = () => {
      let v = 0;
      let b: number;
      do {
        b = buf[p++];
        v = (v << 7) | (b & 0x7f);
      } while (b & 0x80 && p < end);
      return v;
    };
    while (p < end) {
      tick += vlq();
      let st = buf[p];
      if (st & 0x80) p++;
      else st = run;
      if (st === 0xff) {
        const type = buf[p++];
        const l = vlq();
        if (type === 0x51 && l === 3 && tempo === undefined) tempo = Math.round(60000000 / ((buf[p] << 16) | (buf[p + 1] << 8) | buf[p + 2]));
        if (type === 0x58 && l >= 2) sigs.push({ tick, sig: [buf[p], 2 ** buf[p + 1]] });
        if (type === 0x59 && l >= 2 && key === undefined) key = (buf[p] << 24) >> 24; // sf: sharps (+) or flats (−)
        if (type === 0x03 && tr === 0 && l) title = title === 'Untitled' ? new TextDecoder().decode(buf.slice(p, p + l)) || title : title;
        p += l;
        continue;
      }
      if (st === 0xf0 || st === 0xf7) {
        p += vlq();
        continue;
      }
      run = st;
      const kind = st & 0xf0;
      const ch = st & 0x0f;
      if (kind === 0x90 || kind === 0x80) {
        const m = buf[p];
        const v = buf[p + 1];
        p += 2;
        const k = `${ch}:${m}`;
        if (kind === 0x90 && v > 0) open.set(k, { on: tick, vel: v });
        else {
          const s = open.get(k);
          if (s) {
            notes.push({ midi: m, on: s.on, off: tick, ch, vel: s.vel });
            open.delete(k);
          }
        }
      } else p += kind === 0xc0 || kind === 0xd0 ? 1 : 2;
    }
    if (notes.length) tracks.push(notes);
  }
  if (sigs.length) sig = sigs[0].sig;
  // Two tracks → right / left hand; one track → split at middle C.
  const all = tracks.flatMap((ns, ti) => ns.filter((n) => n.ch !== 9).map((n) => ({ ...n, hand: (tracks.length >= 2 ? (ti === 0 ? 'R' : 'L') : n.midi < 60 ? 'L' : 'R') as PieceHand })));
  if (!all.length) throw new Error('The MIDI file has no notes');
  const q = (ticks: number) => Math.round((ticks / div) * 48) / 48;
  const barBeats = (sig[0] * 4) / sig[1];
  const last = Math.max(...all.map((n) => q(n.off)));
  const nBars = Math.max(1, Math.ceil(last / barBeats - 1e-6));
  const bars: PieceBar[] = Array.from({ length: nBars }, (_, i) => ({ number: String(i + 1), start: i * barBeats, beats: barBeats, sig, ...(i === 0 ? { boundary: true } : {}) }));
  const notes: PieceNote[] = all
    .map((n) => ({ midi: n.midi, start: q(n.on), dur: Math.max(1 / 12, q(n.off) - q(n.on)), bar: Math.min(nBars - 1, Math.floor(q(n.on) / barBeats + 1e-6)), hand: n.hand }))
    .sort((a, b) => a.start - b.start || a.midi - b.midi);
  return { title, bars, notes, tempo, fifths: key !== undefined && key >= -7 && key <= 7 ? key : 0, source: 'midi' };
}

/** Notes of bars [from, to] (inclusive), times relative to the first bar's start. */
export function notesIn(p: Piece, from: number, to: number): PieceNote[] {
  const t0 = p.bars[from]?.start ?? 0;
  return p.notes.filter((n) => n.bar >= from && n.bar <= to).map((n) => ({ ...n, start: n.start - t0 }));
}
export const beatsIn = (p: Piece, from: number, to: number) => p.bars.slice(from, to + 1).reduce((a, b) => a + b.beats, 0);
