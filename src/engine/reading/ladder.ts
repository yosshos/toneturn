// The sight-reading ladder's passages (docs/SPEC-SIGHT-READING-LADDER.md, owner-approved Q1–Q3; owner 2026-12-12: no
// new written passages — excerpts of the public-domain library and of existing exercises, transposed, never the learner's
// own pieces or a piece already seen; the rule-based generator fills the gaps). Pure.
//
//   • `pickLadderExcerpt(o)`: the selection step — an excerpt of a library piece (its reading window at the level) or of
//     an existing exercise, transposed to key K, cut to the stage's length (a / b short, c the exam length), its marks
//     set to the level (reading/phraseMarks.ts: marks above it off, the phrase rules fill what the source lacks); never
//     one of the learner's pieces (`own`) or a source already seen (`seen`). Null when none is left.
//   • `ladderDrill(o)`: the item's passage — the excerpt when there is one, else the k-read generator's passage at the
//     level (with the same marks).

import type { Drill, ExpNote } from '../drills/types';
import type { Piece } from '../piece/score';
import type { LibraryItem } from '../library/schema';
import { chunkDrill } from '../piece/toDrill';
import { windowsOf } from '../library/excerpts';
import { LEVEL_TARGET, phraseMarks, readMarksGoal, stageBars, stripMarks, type Stage } from './phraseMarks';
import { familyOwner } from '../registry/owner';
import { familyById } from '../drills/plan';
import { contentTier } from '../contentTier';
import { localKey } from '../piece/passageFigures';

const LEVEL_OF_KIND = new Map<string, number | null>();
/** The reading level (content tier) of a k-read kind; null = not a graded reading step. */
export function readingLevelOfKind(kind: string): number | null {
  if (LEVEL_OF_KIND.has(kind)) return LEVEL_OF_KIND.get(kind)!;
  // looked up in the k-read family itself (no kind-prefix check: courseWiring CR-PREFIX-2); memoized per kind
  const lv = familyById('k-read')?.levels.find((l) => l.specs.some((s) => s.kind === kind));
  const t = lv ? contentTier(lv.id) : null;
  LEVEL_OF_KIND.set(kind, t);
  return t;
}

/** The instrument whose library pieces the reading ladder excerpts: the owner of the k-read family, from the registry
 *  (today the piano), never an instrument literal (courseWiring ratchets). */
export const READING_INST: string | null = familyOwner({ family: 'k-read' })?.instrument ?? null;
/** The reading sources load on this Drill hub (unset = the default hub, the keys course's piano). */
export const readsLibraryOn = (inst: string | undefined): boolean => inst === undefined || inst === READING_INST;

export { LEVEL_BARS, LEVEL_TARGET, MARK_LEVEL, markAllowed, phraseMarks, stageBars, stripMarks, type Stage } from './phraseMarks';

// ---------------------------------------------------------------- the selection step

const tonicOfFifths = (f: number) => (((f * 7) % 12) + 12) % 12;
const FIFTHS_NAME = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
/** The major key signature (fifths, −6…6: flats from G♭, sharps to B; F♯ for the tritone) of a tonic pitch class. */
export const fifthsOfTonic = (pc: number): number => {
  const f = ((((pc % 12) + 12) % 12) * 7) % 12; // C0 G1 D2 A3 E4 B5 F♯6 C♯7 …
  return f > 6 ? f - 12 : f;
};

export interface ExcerptSource {
  /** `lib:<id>` or `ex:<itemId>`: what counts as seen. */
  id: string;
  /** The passage (beats from its start), its key signature as fifths. */
  drill: Drill;
  fifths: number;
  /** The passage's own mode (an exercise: its spec; a library window: what its notes say); null: neither plain mode. */
  minor: boolean | null;
}

export interface LadderPick {
  source: string;
  drill: Drill;
}

export interface LadderIn {
  level: number;
  stage: Stage;
  /** The item's key: the major tonic of its key signature (a minor key: its relative major, as the signature reads). */
  key: number;
  /** The item's mode: only passages in that mode are drawn (audit 2026-12-22: a B minor item showed B major's signature). */
  minor?: boolean;
  salt: string;
  /** Library items with their loaded scores (piano, score kind). */
  library?: readonly { item: LibraryItem; piece: Piece }[];
  /** Existing exercises usable as excerpts (written passages already in the app). */
  exercises?: readonly Drill[];
  /** The learner's own pieces (library ids or piece ids): never excerpted. */
  own: ReadonlySet<string>;
  /** Sources already seen (`lib:<id>`, `ex:<itemId>`): never again. */
  seen: ReadonlySet<string>;
}

/** Shift a passage by `iv` semitones (an octave is added or taken away when it would leave the keyboard's middle). */
export function transposeDrill(d: Drill, iv: number, fifths: number): Drill {
  const hi = Math.max(-Infinity, ...d.notes.filter((n) => n.hand === 'R').map((n) => n.pitch + iv));
  const lo = Math.min(Infinity, ...d.notes.filter((n) => n.hand === 'L').map((n) => n.pitch + iv));
  let oct = 0;
  if (hi > 88) oct = -12;
  else if (lo < 31) oct = 12;
  const t = iv + oct;
  const notes = d.notes.map((n) => {
    const m: ExpNote = { ...n, pitch: n.pitch + t };
    delete m.spell; // spelled for the old key
    if (m.graces) m.graces = m.graces.map((g) => ({ ...g, pitch: g.pitch + t }));
    return m;
  });
  const out: Drill = { ...d, notes, keySig: FIFTHS_NAME[Math.max(0, Math.min(14, fifths + 7))] };
  delete out.sharps;
  return out;
}

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** A passage's first `bars` bars (beats from 0; a note ringing past the cut is shortened to it). */
function cutBars(d: Drill, bars: number): Drill {
  const meter = d.meter || 4;
  const end = bars * meter;
  const notes = d.notes.filter((n) => n.beat < end - 1e-6).map((n) => (n.beat + n.dur > end + 1e-6 ? { ...n, dur: end - n.beat } : n));
  const out: Drill = { ...d, notes, beats: Math.min(d.beats, end) };
  if (out.pedalMarks) out.pedalMarks = out.pedalMarks.filter((p) => p.start < end - 1e-6).map((p) => ({ start: p.start, end: Math.min(end, p.end) }));
  return out;
}

/** A library window's mode: its local key when that agrees with its key signature, else null (it modulates). */
function windowMode(d: Drill, fifths: number): boolean | null {
  const lk = localKey(d.notes.map((n) => ({ midi: n.pitch, dur: n.dur })), fifths);
  const tonic = tonicOfFifths(fifths);
  return lk.minor ? (lk.key === (tonic + 9) % 12 ? true : null) : lk.key === tonic ? false : null;
}

/** The selection step: pick an excerpt, transpose it to K, cut it to the stage's length, set its marks to the level. */
export function pickLadderExcerpt(o: LadderIn): LadderPick | null {
  const want = stageBars(o.level, o.stage);
  const cands: ExcerptSource[] = [];
  for (const { item, piece } of o.library ?? []) {
    if (item.instrument !== READING_INST || o.own.has(item.id) || o.seen.has(`lib:${item.id}`)) continue;
    // the piece's reading window at this level (§3.3 tier = level), as long as the stage asks (the bars after it)
    const w = windowsOf(item.id).find((x) => x.tier === o.level);
    if (!w) continue;
    const to = w.from + want - 1;
    if (to >= piece.bars.length) continue;
    const drill = chunkDrill(piece, item.id, w.from, to, LEVEL_TARGET[o.level] ?? 90);
    const minor = windowMode(drill, piece.fifths);
    if (o.minor !== undefined && minor !== o.minor) continue;
    cands.push({ id: `lib:${item.id}`, drill, fifths: piece.fifths, minor });
  }
  for (const d of o.exercises ?? []) {
    if (o.own.has(d.itemId) || o.seen.has(`ex:${d.itemId}`)) continue;
    // the exercise is at the item's own reading level, as a library piece's window is (walk 2026-12-20: a Level 2 passage drew
    // a written-out-ornaments exercise of a higher level: key signature, bass clef, mordents, trill)
    if (readingLevelOfKind(String(d.spec.kind)) !== o.level) continue;
    const meter = d.meter || 4;
    if (d.beats < want * meter - 1e-6) continue;
    const f = fifthsOfName(d.keySig);
    if (f === null) continue;
    const minor = !!d.spec.minor;
    if (o.minor !== undefined && minor !== o.minor) continue;
    cands.push({ id: `ex:${d.itemId}`, drill: cutBars(d, want), fifths: f, minor });
  }
  if (!cands.length) return null;
  const pick = [...cands].sort((a, b) => hash(`${o.salt}|${a.id}`) - hash(`${o.salt}|${b.id}`))[0];
  // to K: the nearest way (−6 … +5 semitones)
  const k = ((o.key % 12) + 12) % 12;
  let iv = (k - tonicOfFifths(pick.fifths) + 12) % 12;
  if (iv > 5) iv -= 12;
  const moved = transposeDrill(pick.drill, iv, fifthsOfTonic(k));
  // a minor passage: its raised 7th written as a sharp, as the reading generators write it (G♯ in A minor, not A♭)
  if (pick.minor) moved.sharps = [(k + 8) % 12];
  const marked = phraseMarks(stripMarks(cutBars(moved, want), o.level), o.level, { salt: o.salt });
  return { source: pick.id, drill: itemOf(marked, o) };
}

const fifthsOfName = (name: string): number | null => {
  const i = FIFTHS_NAME.indexOf(name);
  return i < 0 ? null : i - 7;
};

/** The item fields: the ladder's id (level stage × key), the stage's starting tempo, not graded on written marks yet. */
function itemOf(d: Drill, o: Pick<LadderIn, 'level' | 'stage' | 'key'>): Drill {
  const target = LEVEL_TARGET[Math.max(0, Math.min(8, o.level))];
  const k = ((o.key % 12) + 12) % 12;
  return {
    ...d,
    spec: { ...d.spec, family: 'k-read', kind: 'ladder', key: k },
    itemId: `read:L${o.level}${o.stage}@${k}`,
    startBpm: Math.round(target * (o.stage === 'c' ? 0.75 : 0.6)),
    // reading "clean" is notes and continuity (Q1), and from Level 3 the written marks (SPEC-LEVELS-BY-COMBINATION R5);
    // the pedal mark is drawn, not graded (no device pedal flag yet)
    goal: { ...d.goal, marks: readMarksGoal(o.level), pedal: undefined },
  };
}

/**
 * The item's passage: an excerpt when one is left, else the rule-based generator's passage (`generate`, the k-read
 * level's own generator in key K) cut to the stage's length, with the level's marks. `source` is null for a generated one.
 */
export function ladderDrill(o: LadderIn & { generate: (key: number, salt: string) => Drill }): { source: string | null; drill: Drill } {
  const ex = pickLadderExcerpt(o);
  if (ex) return ex;
  const want = stageBars(o.level, o.stage);
  // the generator's phrases (each its own salt) one after another until the stage's length
  const k = ((o.key % 12) + 12) % 12;
  let g = o.generate(k, o.salt);
  const meter = g.meter || 4;
  for (let i = 1; g.beats < want * meter - 1e-6 && i < 12; i++) {
    const nx = o.generate(k, `${o.salt}.${i}`);
    const off = Math.ceil(g.beats / meter - 1e-6) * meter;
    const ids = Math.max(-1, ...g.notes.map((n) => n.chordId ?? -1)) + 1;
    const ped = [...(g.pedalMarks ?? []), ...(nx.pedalMarks ?? []).map((s) => ({ start: s.start + off, end: s.end + off }))];
    g = { ...g, notes: [...g.notes, ...nx.notes.map((n) => ({ ...n, beat: n.beat + off, ...(n.chordId !== undefined ? { chordId: n.chordId + ids } : {}) }))], beats: off + nx.beats, ...(ped.length ? { pedalMarks: ped } : {}) };
  }
  const marked = phraseMarks(stripMarks(cutBars(g, want), o.level), o.level, { salt: o.salt });
  return { source: null, drill: itemOf(marked, o) };
}
