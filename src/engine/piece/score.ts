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
  /** Under an arpeggio sign (MusicXML <arpeggiate>): the chord is rolled, as written — not played together. */
  arpeggiate?: boolean;
  /** Dynamic in force (pp … ff) when the score says so. */
  dyn?: string;
  /** Under a hairpin (MusicXML <wedge>): crescendo or diminuendo. */
  hair?: 'cresc' | 'dim';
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
  /** Where it came from. */
  source: 'musicxml' | 'midi';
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
  fifths?: number;
  /** Sustain-pedal marks in the bar (quarter beats from its start). */
  pedal?: { at: number; type: 'start' | 'stop' | 'change' }[];
}

export function parseMusicXml(src: string): Piece {
  const doc = parseXml(src);
  const score = find(doc, 'score-partwise');
  if (!score) throw new Error('Not a MusicXML score (score-partwise)');
  const title = txt(find(score, 'work'), 'work-title') || txt(score, 'movement-title') || 'Untitled';
  const composer = kids(find(score, 'identification'), 'creator').find((c) => c.attrs.type === 'composer')?.text.trim();
  const parts = kids(score, 'part');
  // Multi-part scores: the first two parts become right / left hand (a piano is usually one part with two staves).
  const warnings: string[] = [];
  const rawParts = parts.slice(0, 2).map((p) => readPart(p, warnings));
  const base = rawParts[0];
  if (!base?.length) throw new Error('The score has no measures');
  if (rawParts[1]) base.forEach((b, i) => rawParts[1][i] && b.notes.push(...rawParts[1][i].notes.map((n) => ({ ...n, staff: 2 }))));
  const piece = expand(base, title, composer);
  return warnings.length ? { ...piece, warnings } : piece;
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

function readPart(part: XNode, warnings: string[] = []): RawBar[] {
  const out: RawBar[] = [];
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
  // 0.178: octave-shift lines, per staff and number
  const spans: ShiftSpan[] = [];
  const openShift = new Map<string, ShiftSpan>();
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
        const k = kid(el, 'key');
        if (k && txt(k, 'fifths') !== undefined) {
          bar.fifths = Number(txt(k, 'fifths'));
          if (out.length) bar.boundary = true;
        }
      } else if (el.name === 'backup') pos -= Number(txt(el, 'duration') ?? 0) / divisions;
      else if (el.name === 'forward') pos += Number(txt(el, 'duration') ?? 0) / divisions;
      else if (el.name === 'direction') {
        const snd = find(el, 'sound');
        if (snd?.attrs.tempo) bar.tempo = Number(snd.attrs.tempo);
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
      } else if (el.name === 'sound' && el.attrs.tempo) bar.tempo = Number(el.attrs.tempo);
      else if (el.name === 'barline') {
        const rep = kid(el, 'repeat');
        if (rep?.attrs.direction === 'forward') {
          bar.repeatStart = true;
          bar.boundary = true;
        }
        if (rep?.attrs.direction === 'backward') bar.repeatEnd = true;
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
          if (gp && !kid(el, 'chord')) {
            const gm = 12 * (octaveOf(txt(gp, 'octave')) + 1) + (STEP[txt(gp, 'step') ?? 'C'] ?? 0) + (Number(txt(gp, 'alter')) || 0);
            pendingGrace.set(st, [...(pendingGrace.get(st) ?? []), { pitch: Math.round(gm), ...(grace.attrs.slash === 'yes' ? { slash: true } : {}) }]);
          }
          continue;
        }
        const start = chord ? lastStart : pos;
        if (!chord) {
          lastStart = pos;
          pos += dur;
        }
        maxPos = Math.max(maxPos, pos);
        const p = kid(el, 'pitch');
        if (!p || kid(el, 'rest')) continue;
        const midi = 12 * (octaveOf(txt(p, 'octave')) + 1) + (STEP[txt(p, 'step') ?? 'C'] ?? 0) + (Number(txt(p, 'alter')) || 0);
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
          ...(kid(notations, 'arpeggiate') ? { arpeggiate: true } : {}),
          ...(dyn ? { dyn } : {}),
          ...(fg >= 1 && fg <= 5 ? { finger: fg } : {}),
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
  fillEndings(out);
  return out;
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

/** Repeats and voltas → the order the bars are played. */
export function performanceOrder(bars: Pick<RawBar, 'repeatStart' | 'repeatEnd' | 'ending'>[]): number[] {
  const order: number[] = [];
  const done = new Set<number>();
  let i = 0;
  let start = 0;
  let pass = 1;
  let inEnding = false;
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
    if (b.ending && !b.ending.includes(pass)) {
      i++;
      continue;
    }
    if (b.ending) inEnding = true;
    order.push(i);
    if (b.repeatEnd && !done.has(i)) {
      done.add(i);
      pass = 2;
      inEnding = false;
      i = start;
      continue;
    }
    if (b.repeatEnd) {
      pass = 1;
      start = i + 1;
    }
    i++;
  }
  return order;
}

function expand(raw: RawBar[], title: string, composer?: string): Piece {
  const order = performanceOrder(raw);
  const bars: PieceBar[] = [];
  const notes: PieceNote[] = [];
  let t = 0;
  const open = new Map<string, PieceNote>(); // tied notes: "midi:hand"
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
  order.forEach((ri, k) => {
    const rb = raw[ri];
    bars.push({ number: rb.number, start: t, beats: rb.beats, sig: rb.sig, ...(rb.boundary || (k > 0 && order[k - 1] !== ri - 1) ? { boundary: true } : {}), w: ri, ...(rb.repeatStart || rb.repeatEnd || rb.ending ? { rep: { ...(rb.repeatStart ? { start: true as const } : {}), ...(rb.repeatEnd ? { end: true as const } : {}), ...(rb.ending ? { ending: [...rb.ending] } : {}) } } : {}) });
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
      const pn: PieceNote = { midi: n.midi, start: t + n.at, dur: n.dur, bar: k, hand, ...(n.finger ? { finger: n.finger } : {}), ...(n.ott ? { ott: n.ott } : {}), ...(n.sub ? { sub: n.sub } : {}), ...(n.uc ? { uc: true } : {}), ...(n.hair ? { hair: n.hair } : {}), ...(n.slur !== undefined ? { slur: n.slur } : {}), ...(n.staccato ? { staccato: true } : {}), ...(n.accent ? { accent: true } : {}), ...(n.arpeggiate ? { arpeggiate: true } : {}), ...(n.dyn ? { dyn: n.dyn } : {}), ...(n.graces ? { graces: n.graces } : {}), ...(vv ? { voice: vv } : {}) };
      notes.push(pn);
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
  if (oneStaff) for (const n of notes) n.hand = n.midi < 60 && notes.some((m) => m.midi >= 60) ? 'L' : 'R';
  notes.sort((a, b) => a.start - b.start || a.midi - b.midi);
  if (pedDown !== null && t > pedDown) pedal.push({ start: pedDown, end: t });
  return { title, ...(composer ? { composer } : {}), bars, notes, tempo: raw.find((b) => b.tempo)?.tempo, fifths: raw[0].fifths ?? 0, source: 'musicxml', ...(pedal.length ? { pedal } : {}), ...(oneStaff ? { oneStaff: true as const } : {}) };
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
  return { title, bars, notes, tempo, fifths: 0, source: 'midi' };
}

/** Notes of bars [from, to] (inclusive), times relative to the first bar's start. */
export function notesIn(p: Piece, from: number, to: number): PieceNote[] {
  const t0 = p.bars[from]?.start ?? 0;
  return p.notes.filter((n) => n.bar >= from && n.bar <= to).map((n) => ({ ...n, start: n.start - t0 }));
}
export const beatsIn = (p: Piece, from: number, to: number) => p.bars.slice(from, to + 1).reduce((a, b) => a + b.beats, 0);
