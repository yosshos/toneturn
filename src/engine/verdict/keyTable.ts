// What each exercise type asks for beyond its plain version, and why (docs/SPEC-FOCUS-NOTES.md, the one table; owner
// 2026-12-23). Data only: the notes are found by the shared detectors and read by the one reader of verdict/keyNotes.ts. A
// family without a row fails tests/keyNotes.test.ts, so a new exercise type says here what it is about.
//   'a'  asks for something with key notes (`asks`);
//   'b'  the notes as written are the exercise: the 95 % of the whole take covers it;
//   'c'  not about which notes: its own measure (evenness, touch, time, reading at sight, a decision).

/** What a type can ask:
 *  switch: the tell notes of a scale switch · scale: a named mode or non-plain scale · newKey: the new key's notes after a key
 *  change · borrowed: a borrowed voice and its return · colour: the colors the chord symbol names, inside chords ·
 *  colourLine: the same in a line that spells the chord · pair: the named triad on top · grace: a grace note that is the
 *  subject · improv: the mode asked or shown over each chord of an improvisation: played in a modal task (MODAL_TASKS), not
 *  contradicted in a progression. */
export type Ask = 'switch' | 'scale' | 'newKey' | 'borrowed' | 'colour' | 'colourLine' | 'pair' | 'grace' | 'improv';

export interface KeyRow {
  cls: 'a' | 'b' | 'c';
  why: string;
  asks?: readonly Ask[];
  /** Kinds of the family that ask for something else (the first that matches; an empty list: nothing, with its reason). */
  kinds?: readonly { of: RegExp; asks: readonly Ask[]; why: string }[];
}

const a = (why: string, asks: readonly Ask[], kinds?: KeyRow['kinds']): KeyRow => ({ cls: 'a', why, asks, ...(kinds ? { kinds } : {}) });
const b = (why: string): KeyRow => ({ cls: 'b', why });
const c = (why: string): KeyRow => ({ cls: 'c', why });

const LINE = 'a written line with chord tones on the beats: they are over half of it (owner: out)';
const WHOLE = 'the figure, the chords or the pattern as written are most of the notes; nothing beyond the plain version is named';
const FIRST = 'first steps: the few written notes are the exercise';
const CHORD_TONES = 'plain chords and their inversions: ordinary chord notes stay on the 95 %';
const EVEN = 'technique: evenness, fingering and speed have their own measures';
const TOUCH = 'touch and articulation: own measures';
const SIGHT = 'reading at sight: its own bar (SPEC-TAKE-VERDICT §5)';
const EAR = 'by ear, no mode or color is named';
const DECIDE = 'the unit is a decision (SPEC-TAKE-VERDICT §5): the rule itself is what is graded';
const FREE = 'improvised by rule cards; no mode is named or shown';
const DRUM = 'drums: which voice and when, own measures per class (accent, ghost, flam, landing)';
const TIME = 'time and rhythm: own measures';

const SCALE = 'names a mode or a non-plain scale: the notes its plain version has not';
const COLOUR = 'chords from symbols: the colors and extensions the symbol names';
const LINES_OUT = { asks: [] as readonly Ask[], why: LINE };

export const KEY_TABLE: Readonly<Record<string, KeyRow>> = {
  // ───────── piano
  'k-first': b(FIRST),
  scales: a(SCALE, ['scale']),
  arpeggios: b(CHORD_TONES),
  cadences: b(CHORD_TONES),
  fingers: a('finger exercises: evenness; the one about grace notes asks for them', ['grace']),
  control: a('touch: own measures; the block chords on the 6th-diminished scale: its added note', [], [
    { of: /^balance-(block|locked)$/, asks: ['scale'], why: 'the added note of the scale' },
    { of: /./, asks: [], why: TOUCH },
  ]),
  advanced: a(`double notes and octaves: ${SCALE}`, ['scale']),
  harris: a('the 6th-diminished scale and its chords: the added note', [], [
    { of: /^(h1-linear|h9-sixdim|h10-minor6dim|h18-sixfive|h24-m6chain)$/, asks: ['scale'], why: 'the added note of the scale, or of each chord’s own' },
    { of: /./, ...LINES_OUT },
  ]),
  'k-sixdim': a('the 6th-diminished scale of chords, chords borrowed from the diminished, and the dominant 7♭9 it makes', ['borrowed', 'colour', 'scale']),
  voicings: a(`${COLOUR}; a named mode`, ['colour', 'scale']),
  'k-reharm': a(`${COLOUR}; a named mode`, ['colour', 'scale']),
  'k-theory': a('pentatonics and triad pairs that spell a named color or mode', ['colourLine', 'scale']),
  jazz: a('the jazz scales and the 6th-diminished block chords', [], [
    { of: /^(jscale|scale|locked)/, asks: ['scale'], why: SCALE },
    { of: /./, asks: ['grace'], why: 'a line; the one about grace notes asks for them' },
  ]),
  'k-bebop': b(LINE),
  accomp: a(COLOUR, ['colour']),
  'k-ear': a('by ear; only the exercise that names altered dominants', [], [
    { of: /^prog-altered$/, asks: ['colour'], why: 'altered dominants are named' },
    { of: /./, asks: [], why: EAR },
  ]),
  'k-rhythm': c(TIME),
  'k-vl': a(COLOUR, ['colour']),
  'k-keys': a('a key change: the new key’s notes, and the ♭9 the symbol names; the line on the 6th-diminished scales, their added note', ['colour', 'newKey', 'scale']),
  'k-vocab': b(LINE),
  'k-indep': a(`held notes and two voices over a named scale: ${SCALE}`, ['scale']),
  'k-sharm': a('a named mode through the harmony, the borrowed voices, the named extensions', ['scale', 'colour'], [
    { of: /^(bw-|sf-borrow$)/, asks: ['borrowed', 'scale'], why: 'the borrowed voice and its return, and the added note of the scale it moves on' },
    { of: /^sf-(line|minor)$/, asks: ['scale'], why: 'a line on each chord’s own Harris scale: its added note' },
    { of: /^sf-/, asks: [], why: CHORD_TONES },
  ]),
  'k-phrase': b(`${EAR}; under 20 notes`),
  'k-harm': b('a melody and its voicings: they hold the chord tones, not the colors of the chart'),
  'k-tune': a(COLOUR, ['colour']),
  'k-solo': c(FREE),
  'k-ctx': a(`${COLOUR}; the lines are out`, ['colour']),
  'k-harrisline': a('written lines by the half-step rules; Barry’s chromatic scale on the minor 6th-diminished', [], [
    { of: /(^|>)hl-chrom$/, asks: ['scale'], why: 'the one on the minor 6th-diminished scale: its two sixths' },
    { of: /./, ...LINES_OUT },
  ]),
  'k-hlfast': a('the lines by the half-step rules at speed', [], [
    { of: /(^|>)hl-chrom$/, asks: ['scale'], why: 'the one on the minor 6th-diminished scale: its two sixths' },
    { of: /./, ...LINES_OUT },
  ]),
  'k-ctone': a('the held note as a named extension', ['colour']),
  'k-mediant': b(CHORD_TONES),
  'k-organ': a('organ comping: touch; the one about grace notes asks for them', ['colour', 'grace']),
  'k-rbr': c(DECIDE),
  'k-tpair': a('triad pairs over a named mode or color, the named triad on top', ['pair', 'colourLine', 'scale']),
  'k-dimcol': a('the colors of the diminished: the note raised', ['colour']),
  'k-keylick': a(SCALE, ['scale']),
  'k-keyx': a(SCALE, ['scale']),
  'k-lh': b(WHOLE),
  'k-tex': b(WHOLE),
  'k-comp': a(COLOUR, ['colour']),
  'k-impro': a('drone and play-and-rest improvisation; the mode where the task names it', ['improv']),
  'k-istage': a('improvisation: the mode the task names or the sheet shows over a chord', ['improv']),
  'k-read': c(SIGHT),
  'k-pop': b(WHOLE),
  'k-brazil': a(COLOUR, ['colour']),
  'k-montuno': b(WHOLE),
  'k-gospel': a(COLOUR, ['colour', 'grace']),
  'k-souljazz': a(COLOUR, ['colour']),
  'k-nola': b(WHOLE),
  'k-odd': b(WHOLE),
  'k-pedal': c('the pedal: own measure'),
  'k-classic': c('written pieces: their passages and marks (owner: pieces are out)'),
  'k-gig': a(COLOUR, ['colour']),
  'k-modes': a(SCALE, ['scale']),
  'k-mmhm': a(SCALE, ['scale']),
  'k-switch': a('a scale switch: its tell notes', ['switch']),
  'k-cadlib': a(COLOUR, ['colour']),
  // ───────── guitar
  'g-first': b(FIRST),
  'g-riff': b(WHOLE),
  'g-fretting': c(EVEN),
  'g-picking': a(`${EVEN}; ${SCALE}`, ['scale']),
  'g-legato': c(EVEN),
  'g-scales': a(SCALE, ['scale']),
  'g-arps': a('arpeggios of a chord that names a color; the plain ones have none', ['colourLine']),
  'g-chords': b(CHORD_TONES),
  'g-rhythm': c(TIME),
  'g-lead': c(EVEN),
  'g-fingerstyle': b(WHOLE),
  'g-flamenco': a(SCALE, ['scale']),
  'g-jazz': b(LINE),
  'g-jblues': b(LINE),
  'g-theory': a('voicings, upper structures and triad pairs over a named mode or color', ['colourLine', 'scale']),
  'g-harris': a('the 6th-diminished scale and its chords, the borrowed voices', [], [
    { of: /^(sixdim-|v7-d2$|sf-(line|minor)$|cm-|vl-ladder$|el-borrow$|sixth5$|tm-res$)/, asks: ['scale'], why: 'the added note of the scale, or of each chord’s own' },
    { of: /^(bw-|sf-borrow$)/, asks: ['borrowed', 'scale'], why: 'the borrowed voice and its return, and the added note of the scale it moves on' },
    { of: /./, ...LINES_OUT },
  ]),
  'g-harm': a('a named mode through the harmony, the borrowed voices, the named extensions', ['scale', 'colour'], [{ of: /^bw-/, asks: ['borrowed', 'scale'], why: 'the borrowed voice and its return, and the added note of the scale it moves on' }]),
  'g-harrisline': a('written lines by the half-step rules; Barry’s chromatic scale on the minor 6th-diminished', [], [
    { of: /(^|>)hl-chrom$/, asks: ['scale'], why: 'the one on the minor 6th-diminished scale: its two sixths' },
    { of: /./, ...LINES_OUT },
  ]),
  'g-ctone': a('the held note as a named extension', ['colour']),
  'g-color': a(`${COLOUR}; a named mode`, ['colour', 'scale']),
  'g-tpair': a('triad pairs over a named mode or color', ['colourLine', 'scale']),
  'g-reading': c(SIGHT),
  'g-ear': a('by ear; only the exercise that names altered dominants', [], [
    { of: /^prog-altered$/, asks: ['colour'], why: 'altered dominants are named' },
    { of: /./, asks: [], why: EAR },
  ]),
  'g-impro': b(LINE),
  'g-prog': a(SCALE, ['scale']),
  'g-meter': b(WHOLE),
  'g-vl': b(CHORD_TONES),
  'g-keys': a('a key change: the new key’s notes, and the ♭9 the symbol names; the line on the 6th-diminished scales, their added note', ['colour', 'newKey', 'scale']),
  'g-cadlib': a(COLOUR, ['colour']),
  'g-bebop': b(LINE),
  'g-phrase': b(`${EAR}; under 20 notes`),
  'g-cmel': a(COLOUR, ['colour']),
  'g-tune': a(COLOUR, ['colour']),
  'g-ctx': a(`${COLOUR}; the lines are out`, ['colour']),
  'g-solo': c(FREE),
  'g-gig': a(COLOUR, ['colour']),
  'g-brazil': a(COLOUR, ['colour']),
  'g-guajeo': b(WHOLE),
  'g-soul': a(COLOUR, ['colour']),
  'g-speed': a(`${EVEN}; ${SCALE}`, ['scale']),
  'g-fusion': a('a named scale or an altered triad pair at speed', ['colourLine', 'scale']),
  'g-cmarr': a(COLOUR, ['colour']),
  'g-solojazz': b(LINE),
  'g-hlfast': a('the lines by the half-step rules at speed', [], [
    { of: /(^|>)hl-chrom$/, asks: ['scale'], why: 'the one on the minor 6th-diminished scale: its two sixths' },
    { of: /./, ...LINES_OUT },
  ]),
  'g-bass': a(SCALE, ['scale']),
  // ───────── bass
  'b-first': b(FIRST),
  'b-pluck': b(WHOLE),
  'b-time': c(TIME),
  'b-fret': c(EVEN),
  'b-chord': a('arpeggios of a chord that names a color or runs through a named scale; the plain ones have none', ['colourLine', 'scale']),
  'b-ear': b(`${EAR}; the colors by ear are under 20 notes`),
  'b-scale': a(SCALE, ['scale']),
  'b-length': c('note lengths: own measure'),
  'b-pocket': c(TIME),
  'b-read': c(SIGHT),
  'b-posread': c(SIGHT),
  'b-styles': b(WHOLE),
  'b-ghost': c(TOUCH),
  'b-walk': b(LINE),
  'b-impro': a('solo lines over a named mode or altered dominant; the other lines are out', [], [
    { of: /^(modal|fus-vamp|altered|alt16|constant|ust)$/, asks: ['colourLine', 'scale'], why: 'the mode or the color is named' },
    { of: /./, ...LINES_OUT },
  ]),
  'b-swing': b(LINE),
  'b-barry': a('the 6th-diminished scales: the added note', [], [
    { of: /^sixdim$/, asks: ['scale'], why: 'the added note of the scale' },
    { of: /./, ...LINES_OUT },
  ]),
  'b-jform': b(LINE),
  'b-latin': b(WHOLE),
  'b-std': b(LINE),
  'b-keys': a('a key change: the new key’s notes; the line on the 6th-diminished scales, their added note', ['newKey', 'scale']),
  'b-cadlib': b(LINE),
  'b-bebop': b(LINE),
  'b-phrase': b(`${EAR}; under 20 notes`),
  'b-tune': b(LINE),
  'b-ctx': b(LINE),
  'b-solo': c(FREE),
  'b-gig': b(LINE),
  'b-harrisline': b(LINE),
  'b-hlfast': b(LINE),
  'b-counter': b(CHORD_TONES),
  'b-tpair': a('triad pairs over a named mode or color', ['colourLine', 'scale']),
  'b-soul': b(WHOLE),
  'b-nola': b(WHOLE),
  'b-legato': c(EVEN),
  'b-ext': b(WHOLE),
  'b-pick': c(EVEN),
  'b-odd': b(WHOLE),
  'b-prog': a(SCALE, ['scale']),
  'b-poly': c(TIME),
  'b-slap': b(WHOLE),
  'b-riff': b(WHOLE),
  'b-feel': b(LINE),
  'b-up-pos': c(EVEN),
  'b-up-arco': c(EVEN),
  'b-up-scales': b('plain scales and arpeggios'),
  'b-up-pizz': c(EVEN),
  'b-up-walk': b(LINE),
  'b-up-read': c(SIGHT),
  // ───────── drums
  ...Object.fromEntries(
    'first strokes rolls diddles time rock fills read funk shuffle indep mideast feet ear jazz latin song prog count notation form pas stick synco chapin linear brush oddtempo trade'
      .split(' ').map((f) => [`d-${f}`, c(DRUM)]),
  ),
};

/** The takes graded outside the exercise catalogue (docs/SPEC-FOCUS-NOTES.md §3), each with where the rule meets it. */
export const KEY_MODULES: Readonly<Record<string, KeyRow>> = {
  'voice-scales': a(`sung scales: ${SCALE}`, ['scale']),
  'voice-other': b('single tones, arpeggios, songs and scat: the sung note is the item, or no mode is named'),
  'rotation-studio': a('the scale the sheet shows over each chord', ['improv']),
  'chart-comping': a('comping from symbols, the voicing free: a named extension that never sounds', ['colour']),
  games: c('games: a score, points and lives, no verdict and no step (owner’s round for games)'),
  'my-song': c('the target is the learner’s own recording'),
  transcription: b('by ear, note for note; the chords are shown, no mode or color is asked'),
  licks: b('written licks (owner: out)'),
  pieces: b('pieces and their passages (owner: out)'),
};

/**
 * The modal improvisations (owner 2026-12-23): one mode over a held chord, a vamp or a modal tune, so its telling note is played.
 * Every other improvisation is functional: its modes color the chords of a progression, and only the note that contradicts one
 * is a miss. By stage code (stageLadder.ts; `c1`: ladder chart 1), exercise kind, or standard id; a tune's own class goes before
 * the stage's that plays it. `names`: the task itself names its mode, below the level the sheet does.
 */
export const MODAL_TASKS: Readonly<Record<string, { why: string; names?: true }>> = {
  '1a': { why: 'a vamp on one chord', names: true },
  '3c': { why: 'a vamp, Dorian or Lydian', names: true },
  '4e': { why: 'a modal tune', names: true },
  c1: { why: 'one chord: the Dorian vamp', names: true },
  'im-drone-dor': { why: 'Dorian over a drone', names: true },
  'so-what': { why: 'a modal tune: Dorian, 8 bars and more a chord' },
  impressions: { why: 'a modal tune: Dorian, 8 bars and more a chord' },
  maiden: { why: 'a modal tune: 4 bars a chord, no cadence' },
  cantaloupe: { why: 'a modal tune: 4 bars a chord, no cadence' },
  'modal-a': { why: 'a two-mode form: Dorian, Lydian' },
  chameleon: { why: 'a two-chord Dorian vamp' },
  'dorian-vamp': { why: 'a two-chord Dorian vamp' },
};
export const isModalTask = (id: string): boolean => !!MODAL_TASKS[id];
export const namesMode = (id: string): boolean => !!MODAL_TASKS[id]?.names;

/** What an exercise asks for (its family's row, its kind's own line first). */
export function asksOf(family: string, kind: string): readonly Ask[] {
  const r = KEY_TABLE[family];
  if (!r) return [];
  // (a fast form carries its source's kind after its family: "g-picking>tremolo")
  const own = kind.split('>').pop()!;
  return r.kinds?.find((x) => x.of.test(own))?.asks ?? r.asks ?? [];
}
