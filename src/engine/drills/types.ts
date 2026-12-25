// Technique drills (spec AI, docs/SPEC-TECHNIQUE.md): the contract between the drill engine and the screens.
// Pure types. Times are in ms; beats are quarter-note beats from the first note (beat 0).

export type Hand = 'R' | 'L';
export type FamilyId =
  | 'scales' // S
  | 'arpeggios' // A
  | 'cadences' // C
  | 'fingers' // F (five-finger, Hanon, trills, repeated notes)
  | 'control' // K (articulation, dynamics, voicing)
  | 'advanced' // X (octaves, double notes, leaps, polyrhythm)
  | 'harris' // H (Barry Harris)
  | 'jazz' // J (shells, rootless, guide tones, patterns)
  | 'voicings' // V (LH voicings and changes)
  | 'accomp' // M (stride, walking, boogie, Alberti)
  | 'k-ear' // the pianist's ear: hear it, play it back on the keys (PIANO_AUDIT §3)
  // PIANO_JAZZ (2026-11-10): Barry Harris harmony (6th-diminished), bebop lines over forms and trading, jazz-piano harmony.
  | 'k-sixdim'
  | 'k-bebop'
  | 'k-reharm'
  | 'k-rhythm' // AUDIT-CONTENT-THEORY R-1/R-2/R-5: subdivision → cross-rhythm, odd meters, displacement, hemiola, metric modulation
  // Voice leading as a performed skill (AUDIT-CONTENT-THEORY §ה.2, VL-1…VL-8): piano and guitar.
  | 'k-vl'
  | 'g-vl'
  // THEORY_PLAY (TP-1…TP-4): theory you play — pentatonic and triad-pair lines, upper structures, line clichés, reharm.
  | 'k-theory'
  // AUDIT-GAPS-2 High #1–#3, #7, #8, #10: bebop vocabulary — approach notes, enclosures, Harris lines, time (vocabDrills.ts).
  | 'k-vocab'
  // Phrases by ear (owner 2026-11-14): hear a phrase over its chords, play it back (phraseDrills.ts).
  | 'k-phrase'
  // Barry Harris lines (BARRY-HARRIS-METHOD Part D): chromatic scale, outlines, 5-4-3-2, rules, upbeats (harrisLineDrills.ts).
  | 'k-harrisline'
  // RESEARCH-TOP-TIERS §4.1: Harris lines at bebop tempo on the piano, T8 (harrisLineDrills.ts).
  | 'k-hlfast'
  // HARMONY-REHARM (colorDrills.ts): one note, many chords; chromatic mediants; organ comping in the Goldings style.
  | 'k-ctone'
  | 'k-rbr'
  | 'k-mediant'
  | 'k-organ'
  // Triad pairs, deep (owner 2026-11-16, tpairDrills.ts): patterns, voicings, lines over changes, side-slip.
  | 'k-tpair'
  // Colours of the diminished (docs/research/DIM-COLOURS.md, dimColours.ts): every dominant colour one dim chord holds.
  | 'k-dimcol'
  // SPEC-KEY-SESSION §1C, §1b (keyLicks.ts): the owner's approach licks through the harmonised scale; more in the key.
  | 'k-keylick'
  | 'k-keyx'
  // Solo jazz piano after Jeremy Siskind (docs/research/SISKIND-SOLO-PIANO.md Part C, soloPianoDrills.ts): the left hand
  // for solo piano, solo-piano textures through the heads, the comping vocabulary, improvisation habits.
  | 'k-lh'
  | 'k-tex'
  | 'k-comp'
  | 'k-impro'
  // SPEC-PRACTICE-BY-SUBAREA §5 (B5): the improvisation ladder's stages (engine/improv/stageGen.ts).
  | 'k-istage'
  // AUDIT-CONTENT-THEORY §ז.2: first steps at the piano — posture, finger numbers, C position, the thumb passing under.
  | 'k-first'
  // AUDIT-6 Stage B: graded sight-reading at the piano (keysFirst.ts); the guitar's first steps and riffs per grade.
  | 'k-read'
  | 'g-first'
  | 'g-riff'
  // AUDIT-7 #10, #11: pop accompaniment and pedal levels 2–4 on the keys; graded public-domain classical pieces.
  | 'k-pop'
  | 'k-pedal'
  | 'k-classic'
  // AUDIT-7 #2: the guitarist's jazz entry over the blues
  | 'g-jblues'
  // SPEC-JAZZ-NEIGHBOURS §2, §3 (latinStyles.ts): bossa and samba comping, the montuno (piano); the batida and samba,
  // the guajeo (guitar).
  | 'k-brazil'
  | 'k-montuno'
  | 'g-brazil'
  | 'g-guajeo'
  // SPEC-JAZZ-NEIGHBOURS §4, §5, §6: gospel and soul-jazz comping (soulStyles.ts), stride and boogie-woogie
  // (nolaStyles.ts), odd meters in jazz (oddJazz.ts) on the piano; soul-jazz and funk on the guitar.
  | 'k-gospel'
  | 'k-souljazz'
  | 'k-nola'
  | 'k-odd'
  | 'g-soul'
  // AUDIT-GAPS-2 #5/#6/#11/#12: key changes (common dim, pivot, ii–V, tritone, direct, pop) and turnarounds, performed.
  | 'k-keys'
  | 'g-keys'
  // The jazz cadence chart library (cadences.ts, cadenceLibrary.ts): every cadence in voicings, all 12 keys.
  | 'k-cadlib'
  | 'g-cadlib'
  // AUDIT-SCALES (owner 2026-11-14): hand independence (Philipp style) and the scale-harmonization ladder (piano, guitar).
  | 'k-indep'
  // SPEC-PRACTICE-KEYS §6: the major modes on a root as full scale items; the melodic / harmonic minor modes and the
  // symmetric scales (modeScales.ts).
  | 'k-modes'
  | 'k-mmhm'
  // SPEC-SCALE-SWITCHING §2.1 (switchFamily.ts): switching scales mid-line, SW0–SW6 (genSwitch).
  | 'k-switch'
  | 'k-sharm'
  | 'g-harm'
  // AUDIT-DEPTH-3 #2–#4, C1/C3/C4: heads — harmonise a melody (piano), chord-melody (guitar), comp a head step by step
  // and reharmonise it (piano, guitar; b-tune on the bass).
  | 'k-harm'
  | 'g-cmel'
  | 'k-tune'
  | 'g-tune'
  // AUDIT-DEPTH-3 C5–C7: improvising with the drilled vocabulary under rule cards, the written solo chorus, the
  // comp-and-solo duo (soloDrills.ts); #5/#6: jazz in context — the brothers, backdoor, triad pairs and pentatonics
  // over forms, the Coltrane sub, intros and endings, ballad comping (ctxDrills.ts).
  | 'k-solo'
  | 'k-ctx'
  | 'g-solo'
  | 'g-ctx'
  // AUDIT-DEPTH-3 #11, #12, C8: on the bandstand — intros, endings, the ballad ladder, the whole tune (gigDrills.ts).
  | 'k-gig'
  | 'g-gig'
  | 'custom' // the player's own drills
  // Licks & transcription (docs/SPEC-LICKS-TRANSCRIPTION.md): lick items per key / instrument, transcribed phrases.
  | 'licks'
  | 'transcribe'
  // Guitar (docs/SPEC-GUITAR-TECHNIQUE.md): pitches are SOUNDING MIDI; notes carry string / fret.
  | 'g-fretting' // spider / chromatic permutations, stretches, shifts
  | 'g-picking' // alternate, string changes, skipping, tremolo, sweep, hybrid
  | 'g-legato' // hammer-ons, pull-offs, trills, 3NPS legato, tapping
  | 'g-scales' // pentatonic boxes, CAGED positions, 3NPS, modes, one-string, sequences
  | 'g-arps' // triad / 7th arpeggios, CAGED shapes, string-set inversions
  | 'g-chords' // open / barre / power chords, one-minute changes
  | 'g-rhythm' // strumming and rhythm guitar by genre
  | 'g-lead' // slides, bends, vibrato, double stops, harmonics
  | 'g-fingerstyle' // PIMA, Travis, Giuliani, rest / free stroke, tremolo
  | 'g-flamenco' // rasgueado, picado, alzapúa, compás
  | 'g-jazz' // shells, drop 2 / 3, ii–V–I comping, guide tones, walking bass
  | 'g-reading' // reading by position
  | 'g-impro' // target notes over forms
  // GUITAR_DEEPENING (2026-11-11): the guitarist's ear, Barry Harris on the neck, prog / fusion.
  | 'g-ear' // call and response, answered on the guitar
  | 'g-harris' // Barry Harris applied to guitar (barry.ts)
  | 'g-bebop' // AUDIT-GAPS-2: bebop vocabulary and lines over forms on the neck (vocabDrills.ts)
  | 'g-phrase' // phrases by ear on the guitar (phraseDrills.ts)
  // STAGE C (AUDIT-6): the guitar above grade 8 — speed, fusion, chord-melody arranging, solo jazz guitar, Harris lines at tempo (guitarTop.ts).
  | 'g-speed' | 'g-fusion' | 'g-cmarr' | 'g-solojazz' | 'g-hlfast'
  | 'g-harrisline' // Barry Harris lines on the neck (BARRY-HARRIS-METHOD Part D, harrisLineDrills.ts)
  | 'g-ctone' // HARMONY-REHARM §2: one note, many chords on the neck (colorDrills.ts)
  | 'g-color' // HARMONY-REHARM §3–5: mediants, modal interchange, planing, side-slip, sus on the neck (colorDrills.ts)
  | 'g-tpair' // triad pairs on the neck: shapes and lines on string sets, comping, lines over ii–V–I (tpairDrills.ts)
  | 'g-theory' // THEORY_PLAY: theory you play on the neck (rootless, quartal, Giant Steps, UST, triad pairs, lines)
  | 'g-prog' // odd meters, polyrhythm, metric modulation, fusion lines, unisons (prog engine)
  | 'g-meter' // AUDIT-CONTENT-THEORY R-4/R-5: meter & cross-rhythm on the core path (subdivision → 7:4, odd meters, hemiola)
  | 'g-bass' // bass guitar subset (the 0.4x starter family; kept so old progress ids stay valid)
  // Bass course (docs/research/BASS_CURRICULUM.md §5, F1–F14): instrument bass, pitches SOUNDING MIDI.
  | BassFamilyId
  // Drums course (docs/research/DRUMS_CURRICULUM.md §4, v1 = F1–F5, F9, F14): pitches are the GM drum notes of the voices.
  | DrumFamilyId;

export type DrumFamilyId = 'd-strokes' | 'd-rolls' | 'd-diddles' | 'd-time' | 'd-rock' | 'd-fills' | 'd-read' | 'd-funk' | 'd-shuffle' | 'd-indep' | 'd-mideast' | 'd-feet' | 'd-ear' | 'd-jazz' | 'd-latin'
  // DRUMS_NICHE_PLAN (P1): songs and song forms, prog / fusion, and reading / theory played on the kit.
  | 'd-song' | 'd-prog' | 'd-count' | 'd-notation' | 'd-form'
  // AUDIT-6 Stage B: the drums' first steps (drumFirst.ts).
  | 'd-first'
  // STAGE C (AUDIT-6 DA-10): the advanced drum families (drumTop.ts).
  | 'd-pas' | 'd-stick' | 'd-synco' | 'd-chapin' | 'd-linear' | 'd-brush' | 'd-oddtempo' | 'd-trade';
/** A drum voice (DRUMS_CURRICULUM §3): what a hit is, whatever note the kit sends for it. */
export type DrumVoice = 'kick' | 'snare' | 'rim' | 'hihat' | 'hhOpen' | 'hhPedal' | 'ride' | 'crash' | 'tom1' | 'tom2' | 'tom3';
/** The limb that plays a drum note (sticking R / L stays in `hand`; feet are RF / LF). */
export type Limb = 'RH' | 'LH' | 'RF' | 'LF';

export type BassFamilyId =
  | 'b-pluck'
  | 'b-fret'
  | 'b-length'
  | 'b-time'
  | 'b-pocket'
  | 'b-ghost'
  | 'b-chord'
  | 'b-scale'
  | 'b-walk'
  | 'b-slap'
  | 'b-legato'
  | 'b-pick'
  | 'b-read'
  | 'b-styles'
  // 0.66: reading in positions (electric) and fills / solos on target notes.
  | 'b-posread'
  | 'b-impro'
  // BASS_NICHE_PLAN P1: the jazz track (swing time, Barry Harris, form, Afro-Cuban) and the prog track (odd meters,
  // riffs and unisons, polymeter and metric modulation).
  | 'b-swing'
  | 'b-barry'
  | 'b-jform'
  | 'b-latin'
  | 'b-odd'
  | 'b-prog'
  | 'b-poly'
  // BASS_NICHE_PLAN P2: the graded standards ladder (jazz track) and extended techniques (both tracks).
  | 'b-std'
  | 'b-ext'
  // AUDIT-GAPS-2: bebop vocabulary and lines over forms on the bass (jazz track, vocabDrills.ts).
  | 'b-bebop'
  // Phrases by ear on the bass (phraseDrills.ts).
  | 'b-phrase'
  // Barry Harris lines on the bass (BARRY-HARRIS-METHOD Part D, harrisLineDrills.ts).
  | 'b-harrisline'
  // RESEARCH-TOP-TIERS §4.3: Harris lines at tempo on the bass, T8 (harrisLineDrills.ts).
  | 'b-hlfast'
  // HARMONY-REHARM: the bass reharmonizes — pedals, roots of borrowed chords and mediants, the counter-line (colorDrills.ts).
  | 'b-counter'
  // Triad pairs on the bass: arpeggiated pair lines, inversions, ii–V–I, side-slip (tpairDrills.ts).
  | 'b-tpair'
  // 0.64 (track B): the bass-ear family F15 and the upright / double-bass track (BASS_CURRICULUM §5, §5.1).
  | 'b-ear'
  | 'b-up-pos'
  | 'b-up-arco'
  | 'b-up-scales'
  | 'b-up-pizz'
  | 'b-up-walk'
  | 'b-up-read'
  // AUDIT-GAPS-2 #6/#11/#12: the line under each key change, the turnarounds and the rhythm-changes bridge.
  | 'b-keys'
  | 'b-cadlib'
  // AUDIT-DEPTH-3 C3/C4: a head on the bass — roots, two-feel, walking, approaches, walking the reharm.
  | 'b-tune'
  // AUDIT-DEPTH-3: improvising with the vocabulary under rule cards (b-solo) and jazz in context (b-ctx) on the bass.
  | 'b-solo'
  | 'b-ctx'
  // AUDIT-6 Stage B: the bass's first steps (bassFirst.ts).
  | 'b-first'
  // AUDIT-7 #15: riffs by grade and the broken-feel / ballad ladder on the bass (bassRiffFeel.ts).
  | 'b-riff'
  | 'b-feel'
  // AUDIT-DEPTH-3 #11, #12, C8: the ballad in two, walked intros and endings, the whole tune (gigDrills.ts).
  | 'b-gig'
  // SPEC-JAZZ-NEIGHBOURS §4, §5: soul-jazz / gospel / funk bass (soulStyles.ts), the 2-feel and the tuba role (nolaStyles.ts).
  | 'b-soul'
  | 'b-nola';

export type Dyn = 'pp' | 'p' | 'mp' | 'mf' | 'f' | 'ff';
export type Articulation = 'legato' | 'staccato' | 'portato';
/**
 * Target dynamics. 'cresc' = crescendo out to the turning point, diminuendo back (MEASUREMENT-AUDIT E1: the two halves
 * graded as separate lines); 'dim-cresc' = the reverse (loud at the ends, soft at the turn); 'terraced' = each note's
 * written level (ExpNote.dynMark) held zone by zone, a step between zones and none inside them (E3b).
 */
export type DynamicsGoal = 'even-mf' | 'even-p' | 'even-f' | 'even-pp' | 'even-ff' | 'cresc' | 'dim-cresc' | 'terraced' | 'accent3' | 'accent4' | 'voicing';
export type Variant = 'even' | 'dotted' | 'rev-dotted' | 'groups3' | 'groups4' | 'accent-shift';
export type Motion = 'parallel' | 'contrary' | 'third' | 'sixth' | 'tenth' | 'formula';
export type ScaleType = 'major' | 'harmonic' | 'melodic' | 'natural' | 'chromatic' | 'mixolydian' | 'bebop-dom' | 'six-dim' | 'blues' | 'pentatonic'
  // AUDIT-SCALES: the other modes and the minor 6th-diminished scale (Cm6 + B°7) as scale items.
  | 'dorian' | 'phrygian' | 'lydian' | 'locrian' | 'six-dim-m'
  // Zoom-out A J13: the minor pentatonic as its own scale (in minor keys), not only the major form from another root.
  | 'minor-pent'
  // canon wave 6 (2026-12-08): Harris's two dominant 6th-dim scales in the scale engine (docs/BARRY-HARRIS-THEORY.md §5)
  | 'dom-dim' | 'dom5-dim';
/** 'fingering' (owner 2026-11-21): by fingering family — the white-key group, then the black-key thumbs, then F and the flats. */
export type KeyOrder = 'chromatic-up' | 'chromatic-down' | 'fifths-up' | 'fifths-down' | 'difficulty' | 'fingering';

/** One expected note of a drill. */
/**
 * A grace note (notation, 0.99): a small note just before its main note, sharing none of the bar's time. `slash` = an
 * acciaccatura (a slashed stem, crushed in before the beat); no slash = an appoggiatura / a plain grace as the source
 * writes it (unslashed, on or just before the beat). Never a separate graded note: a grace played just before the main
 * note is accepted (never wrong or extra), its timing never moves the main note's grade, and leaving it out is a soft
 * mark (engine/drills/grace.ts) unless the drill's goal makes graces strict.
 */
export interface Grace {
  pitch: number;
  slash?: boolean;
}

export interface ExpNote {
  pitch: number;
  /** Onset in beats from the start (beat 0 = first note). */
  beat: number;
  /** Written length in beats. */
  dur: number;
  hand: Hand;
  /** Suggested finger 1–5 (help only, never graded). */
  finger?: number;
  /** The note's written name when the key signature alone would spell it otherwise ("F♭", "B𝄫", "E♯"): modes spelled one letter per degree. */
  spell?: string;
  /** Notes sharing a chordId sound together (blocked chords, octaves, hands together). */
  chordId?: number;
  /** Louder than its neighbours (accent / melody / voicing top note). */
  accent?: boolean;
  /** Chord tone of the current harmony (Barry Harris, improvisation checks). */
  chordTone?: boolean;
  /** Hand independence (k-indep): a held note — kept down for its whole written length (goal.holds, MIDI only). */
  hold?: boolean;
  /** Borrowing (Barry Harris): the voice of a 4-note chord this note belongs to (0 = top … 3 = bottom), for feedback. */
  vox?: number;
  /** Borrowing: the voice's return to its chord tone after the borrowed note (false: the borrowed note, where it is part of a
   *  whole chord struck again). */
  ret?: boolean;
  /**
   * PIANO_JAZZ (trading fours): a landing inside the player's free bars — any of these pitch classes (the chord's tones),
   * any octave, near this beat. The written pitch is only the model line's note.
   */
  land?: number[];
  /** Guitar / bass: string (1 = highest-sounding) and fret (0 = open). */
  string?: number;
  fret?: number;
  /** Guitar: index-finger fret of the hand position this note is played in (fingering help). */
  pos?: number;
  /** Guitar: how the note is produced (help + analysis hints; pick direction is never graded). */
  technique?:
    | 'pick'
    | 'hammer'
    | 'pull'
    | 'slide'
    | 'bend'
    | 'prebend'
    | 'release'
    | 'vibrato'
    | 'tap'
    | 'harmonic'
    | 'mute'
    | 'dead'
    | 'strum-down'
    | 'strum-up'
    | 'rest-stroke'
    | 'free-stroke'
    | 'rasgueado';
  /** Guitar: bend / pre-bend amount above the fretted pitch (cents: 100 = half step, 200 = whole step). */
  bendCents?: number;
  /** Guitar: picking-hand stroke (help only): pick down / up, or the finger p i m a c (c = little finger / pick+fingers). */
  stroke?: 'D' | 'U' | 'p' | 'i' | 'm' | 'a' | 'c';
  // ---- drums (0.65): pitch = the voice's GM note; `hand` = the sticking (R / L) ----
  /** Drums: the voice to hit. */
  voice?: DrumVoice;
  /** Drums: the limb (help + per-limb timing). */
  limb?: Limb;
  /** Drums: a ghost note (soft, in the player's ghost band). */
  ghost?: boolean;
  /** Drums: the dynamic of this stroke (three-level drills). */
  dyn?: 'p' | 'mf' | 'f';
  /** Drums: first / second stroke of a double (the second must be ≥ goal.drum.ratio × the first). */
  dbl?: 1 | 2;
  /** Drums: grace notes before this stroke by the other hand — 1 = flam, 2 = drag (ruff). Not separate notes: the take's grace hits are measured against this one (goal.drum.flam). */
  grace?: 1 | 2;
  /** Drums: a swung skip note (jazz ride): judged by the swing ratio (goal.drum.swing), not against the triplet grid. */
  swing?: boolean;
  /** Grace notes before this note, in the order played (drawn small before the head; engine/drills/grace.ts grades them). */
  graces?: Grace[];
  /** Under an arpeggio sign (a piece's MusicXML <arpeggiate>): the staff draws the wavy roll line before the chord. Display only. */
  arp?: boolean;
  /**
   * Two voices on one staff (0.99): 2 = the hand's lower voice, drawn stems down with its own rests (a held bass under a
   * moving inner voice, a chorale's alto under the soprano). Absent = voice 1 (stems up when the staff has two voices).
   * Graded like any other note of the hand.
   */
  staffVoice?: 1 | 2;
  // ---- written touch (MEASUREMENT-AUDIT G1, E3b): graded as zones / passages by touch.ts, never note by note ----
  /** The dynamic in force for this note (pp … ff) as written; graded per zone of equal marks. */
  dynMark?: Dyn;
  /** Under a written hairpin: getting louder (cresc) or softer (dim) through the hairpin's notes. */
  hair?: 'cresc' | 'dim';
  /** Which hairpin of the line (a variation's hairpin span, expr.ts hairSegments): two in a row of one kind stay two. */
  hairSeg?: number;
  /** The notation of a long change (perfMarks hairNotation): the words "cresc. - - -", or "cresc. poco a poco". */
  hairText?: 'words' | 'poco';
  /** A staccato dot: released well before the next note (≤ 60 % of the gap). */
  stac?: boolean;
  /** Under a slur (its id, per hand): joined legato to the next note of the same slur. */
  slur?: number;
  /** MEASUREMENT-AUDIT G12: a sudden mark on this onset — sf / sfz / fz (a strong accent), fp / sfp (loud, then soft at once). */
  sub?: 'sf' | 'fp';
  /** MEASUREMENT-AUDIT G13: written under una corda (the soft pedal, CC67); "tre corde" ends it. */
  uc?: boolean;
  /** Performance marks (owner 2026-12-12, one shared staff renderer): a tenuto line over / under the head. Drawn only. */
  ten?: boolean;
  /** A pause (fermata) over the note. Drawn only (the grader's fermata tolerance is SPEC-SIGHT-READING-LADDER §7). */
  ferm?: boolean;
  /** The clef this note is written in when it is not its staff's own (a clef change inside a line: LH up into the treble). */
  clef?: 'treble' | 'bass';
  /** Under an octave-shift line: semitones from the drawn head to the sounding pitch (8va +12, 8vb −12); `pitch` sounds. */
  ott?: number;
  /** MEASUREMENT-AUDIT G14: the model take's velocity of this note (an Encore phrase from a recorded take); its shape is compared, never its level. */
  modelVel?: number;
  /**
   * SPEC-SCALE-SWITCHING §4.4: this note's role at switch or change `j` (Drill.switches[j]): the bar note (the first note
   * at the change), the tell note (the first note where the new-scale line and the stay line differ) and the note after
   * it. A tell on the bar note itself is marked 'tell' (Drill.switches[j].beat still gives the bar note).
   */
  sw?: { j: number; role: 'bar' | 'tell' | 'tell2' };
  /** A key note: what separates what was asked from its plain version (docs/SPEC-FOCUS-NOTES.md; verdict/keyNotes.ts
   *  withKeyNotes marks it, once, in generate()). */
  keyNote?: import('../verdict/keyNotes').KeyTag;
}

/** What a drill is: everything needed to generate its notes. */
export interface DrillSpec {
  family: FamilyId;
  /** Stable id of the drill kind inside the family, e.g. "scale", "hanon-1", "h2-dominant-from-3", "custom:abc". */
  kind: string;
  /** Tonic pitch class 0–11. */
  key: number;
  scale?: ScaleType;
  minor?: boolean;
  hands: 'R' | 'L' | 'RL';
  motion?: Motion;
  octaves?: 1 | 2 | 3 | 4;
  articulation?: Articulation;
  dynamics?: DynamicsGoal;
  variant?: Variant;
  /** SPEC-EAR-AND-READING §3.1: played by ear — 'continue' = hear the first two segments, continue the pattern (repMelody.hearAndContinue). */
  ear?: 'continue';
  /** Notes per beat (2 = eighths, 4 = sixteenths, 3 = triplets). */
  perBeat?: number;
  /** Swing the eighths (jazz families). */
  swing?: boolean;
  /** Inversion / chord tone to start from / level-specific option. */
  option?: number;
  /** SPEC-SKILL-MAP C5 (SPEC-REPERTOIRE-READING P5): the daily sight salt of a reading item on guitar, bass and drums —
   *  new material from the same spec (the generator's random stream takes it), apart from `option`. Absent = none (item
   *  ids unchanged). */
  seed?: number;
  /** Instrument of the drill (default piano; guitar families imply guitar / bass; 'd-' families drums). */
  instrument?: 'piano' | 'guitar' | 'bass' | 'drums';
  /** Guitar: tuning id from fretboard.ts TUNINGS (default 'standard' / 'bass'). */
  tuning?: string;
  /** Guitar: position / shape option (e.g. pentatonic box 1–5, CAGED shape 0–4, 3NPS pattern 0–6). */
  position?: number;
  /** Guitar: the drill needs a stretch wider than one finger per fret. */
  stretch?: boolean;
  /** Suggested start tempo (♩) for a new item (bass levels: the level's start tempo). Not part of the item id. */
  tempo?: number;
  /**
   * GUITAR_DEEPENING §2.2: this item's own target tempo (♩), preferred over the level's range — items of one level whose
   * natural tempo differs (reggae / ska, the flamenco palos). Equal to `tempo` = off the ladder (an untimed ring check,
   * harmonics, vibrato): it passes on 3 clean takes on 2 days at its start. Not part of the item id.
   */
  target?: number;
  /**
   * SPEC-SCALE-SWITCHING §4.2: which line of the item this take plays: an index into the kind's ordered draw table
   * (switchLines.ts drawTable: start degree, direction, partner side). Absent = 0 = the table's first entry. Not part of
   * the item id (like `tempo`).
   */
  vary?: number;
  /**
   * SPEC-SCALE-SWITCHING §4.4, §7: a sibling line for the diagnosis matcher, never served: 'stayA' = the whole line in the
   * anchor's scale, 'stayB' = the whole line in the partner's (the second segment's) scale, 'restart' = each segment
   * restarts on its tonic. Not part of the item id.
   */
  sib?: 'stayA' | 'stayB' | 'restart';
  /**
   * AUDIT-BY-EAR G1 (no memorisable items): the fresh-call salt of a by-ear take (freshCall.ts) — the generator's random
   * stream takes it, so every take hears a newly generated call under the same item. Absent = the item's fixed call (the
   * catalogue, goldens). Not part of the item id (like `tempo`): key mastery, retention and the pass records stay keyed
   * by the item.
   */
  salt?: string;
  /**
   * SPEC-SIGHT-READING-LADDER §4 (R1): the reading stage of a staged reading item — 'a' read it through (untimed, the
   * level's short length), 'b' on the click (short length, up to 75 % of the target). Absent = stage c (at tempo, the
   * exam length): the item as it always was, so every stored id stays the stage-c item. Part of the item id (`:sta` /
   * `:stb` at the end; reading/stages.ts).
   */
  stage?: 'a' | 'b';
  /** B3b (AUDIT-BY-EAR §4.4 `transpose`): a transposition call's source key (pitch class); the item's `key` is the
   *  target — the key the learner plays in. Not part of the item id: the item is the stage in its target key. */
  src?: number;
  /**
   * SPEC-STANDARDS-LIBRARY v1.8 §13.1 (an improvisation stage only, family k-istage): a jazz tune's Role take — the stage's
   * rule over the tune's whole form, one chorus. `std` = the standards record; `lh` = the left hand as a chart voicing and
   * rhythm (`stride-single~stride`, `rootless~charleston`: the Solo-piano Role's LH pattern, written out by the chart
   * engine and graded as notes); absent = roots (the Improvise Role, §13.1). Not part of the item id: the take is the
   * stage's item in its key (the Improv item of the take's rule, §13.5).
   */
  tune?: { std: string; lh?: string };
  /**
   * SPEC-LH-FOUNDATIONS §3 (the part filter): one hand's part of a two-hand item — the item's notes for that hand only,
   * graded through the one scorer; the other hand's notes ride as `Drill.along` (not graded, as a piece's hands
   * separate). Part of the item id (`:pL` / `:pR`), so a part item never shares a pass with its source.
   */
  part?: 'L' | 'R' | 'L+top';
  /**
   * SPEC-LH-FOUNDATIONS v0.2 §12.3: the RH rung over the item's LH pattern (rhRung.ts): 1 a guide tone a chord, 2 guide
   * tones in rhythm, 3 a short line; `rungOp` the rung's option. Part of the item id (`:r<n>`, `:r<n>o<op>`).
   */
  rung?: 1 | 2 | 3;
  rungOp?: number;
  /**
   * SPEC-LH-COMP-AXIS v0.2 §3.1 (red team H9): an improvisation stage take's comping hand — the learner's LH rung (voicing,
   * rhythm), chosen by lhRung.ts lhRungFor at the one stage-take seam (stageGen lhCompTake) and carried here so a replay,
   * a transcript or Encore regenerates the take as played. NOT part of the item id (itemIdOf never reads it: one RH item,
   * no RH evidence split by LH). Absent (takes saved before it, specs built by tests): the first rung (lhRung defaultLhComp).
   * (Not `rung`: that is SPEC-LH-FOUNDATIONS's RH rung, above.)
   */
  lhComp?: import('../improv/lhRung').LhComp;
}

/** SPEC-SCALE-SWITCHING §4.4: a scale switch (the pitch-class set changes) or a chord change that keeps the set. */
export interface DrillSwitch {
  j: number;
  kind: 'switch' | 'change';
  /** The bar note's beat. */
  beat: number;
  /** The bar (0-based) the bar note falls in. */
  bar: number;
  /** The tell note's beat (switches only; absent when no tell exists, which a switch rung never allows). */
  tellBeat?: number;
  from: { pcs: number[]; name: { en: string; he: string } };
  to: { pcs: number[]; name: { en: string; he: string }; tonic: number; chordTones?: number[] };
  /** The line's direction from the bar note on. */
  dir: 1 | -1;
  rule: 'next' | 'nearest';
  /** The line turned at the switch (the look-ahead or the range edge; never a fixed-direction form's written turn). */
  edge?: true;
  /** A cycle's flat/sharp junction (G♭ | B): the chip carries the enharmonic for one bar. */
  seam?: true;
  /**
   * SPEC-SCALE-SWITCHING §5.2 (P1): the stay line (the old scale continued, §3.3) where it differs from the written line
   * in this segment, from the tell on: the beat and the stay pitch minus the written pitch (so it holds for every hand of
   * a parallel line). The measure reads `stayed` / `late` against it.
   */
  stay?: { beat: number; d: number }[];
}

/** SPEC-SCALE-SWITCHING §5.2: the named error of one switch or change. */
export type SwitchWhy = 'repeat' | 'restart' | 'turn' | 'late' | 'stayed' | 'early' | 'no-ct' | 'other';

/** SPEC-SCALE-SWITCHING §5.2–§5.4 (P1): the switch measure of one take. */
export interface SwitchMetrics {
  /** Switches right (the tell and the note after it, and on the scale rungs the bar note) / switches with a tell. */
  ok: number;
  total: number;
  /** The chord rungs: chord changes right at the bar note / every chord change (real switches included). */
  chg?: { ok: number; total: number };
  /** The 2nd-largest switch delay ÷ the hand's median IOI (0 when no right switch waited above the floor). */
  hes: number;
  /** The named misses, each once at its first-failing note, in order. `bar` is 0-based; `played` / `want` MIDI. */
  misses: { j: number; bar: number; why: SwitchWhy; played?: number; want?: number }[];
  /** Free time: switches where the bar note came after a pause (information only, never graded). */
  paused?: number;
}

/** SPEC-SCALE-SWITCHING §4.4 (guitar, bass): the hand position from `beat` on, for the tab and the neck. Not a measure. */
export interface DrillWindow {
  beat: number;
  frets: [number, number];
  name: { en: string; he: string };
}

/** A generated drill: the notes to play and how it is judged. */
export interface Drill {
  /** HARMONY-REHARM §6 (k-organ): the instrument sound the item is played and demonstrated on ('tonewheel'); default the player's. */
  sound?: string;
  /**
   * A tune in any key (stdKey.ts): standards and charts take `spec.key` as an offset from the lead-sheet key (0 = the
   * lead sheet, so old item ids stay). `tonic` is the key the drill is really in, for key mastery and key labels.
   */
  tonic?: { key: number; minor?: boolean };
  /**
   * Transpose by ear (owner 2026-11-14, phase 8): the ear prompt of this item is it heard in another key — `notes` as
   * heard, `from` / `to` the heard and the played key (pitch classes; `minor` names them) — and the player plays it in
   * the item's own key. Read by the shared ear mode only (KeysDiagram heardOf); the item itself is unchanged.
   */
  heardIn?: { notes: ExpNote[]; from: number; to: number; minor?: boolean };
  /** Sung, not played (licks on the voice course): the microphone hears a voice, graded with the voice's timing tolerance (VOICE_TIMING). */
  sung?: boolean;
  /** A sung drill's pitch pass band (± cents; default vocal.passCents()): sungPitch.ts. Encore sets the phrase's own. */
  sungTolCents?: number;
  /**
   * SPEC-LH-FOUNDATIONS v0.2 §14.3 / §12.3 (the spec's `Drill.chords`): the chord symbol under every chord group, as a
   * timeline (chordSymbols.ts withHarmony, filled once in generate()). Data for the prerequisite reader and the RH rungs;
   * never graded (the graded symbol stays `chordSets[].chord`).
   */
  chords?: import('./chordSymbols').HarmonySpan[];
  /** The modes asked one after another, when the title names a family of them ("all the major modes on C"): SPEC-FOCUS-NOTES. */
  asks?: import('../verdict/keyNotes').AskedScale[];
  /** The keys the exercise moves through, each from its beat (a key change: SPEC-FOCUS-NOTES). */
  keyPath?: { at: number; key: number; minor?: boolean }[];
  /** Songs (songDrills.ts): chord names per bar, shown above the staff as a chart. */
  chart?: string[];
  /** SPEC-CHART-PLAYER §1.1: a chart drill's chart as a chart piece (pieceFromChart), when the drill was built from one. */
  piece?: import('../piece/score').Piece;
  /**
   * Always in free time (Siskind's stop-start rubato ballad, soloPianoDrills.ts): every take is a free-time take
   * (rubato.ts), graded on the notes only, and it counts toward the level (the item's target equals its start tempo).
   */
  rubatoOnly?: boolean;
  /** Chart drills, improv mode (owner 2026-11-08): notes at or above this pitch are the free right hand — not graded. */
  freeAbove?: number;
  /**
   * A piece's hands separate (owner 2026-12-03, Minuet): the other hand's written notes (beat, pitch). The other hand
   * playing along is not judged: a played note nearer its notes than the practised hand's leaves the take.
   */
  along?: { beat: number; pitch: number; /** As ExpNote.spell: the grey hand is spelled as the asked one. */ spell?: string; /** Its written length (a part item: SPEC-LH-FOUNDATIONS Q6, the other hand drawn greyed and heard). */ dur?: number }[];
  /** SPEC-LH-FOUNDATIONS Q8 (owner 2026-12-19, mock-lh-foundations-pending.html): a from-symbols item's voicing
   *  instruction at its level (typeInstruction.ts withInstruction): the mode, the type named, the A / B form per chord. */
  instruction?: import('./typeInstruction').DrillInstruction;
  spec: DrillSpec;
  /**
   * The fields a generator rewrote on `spec` (an item played by one hand only, a chart's hands read off its notes …):
   * what the level's template asked for, set by generate() only where it differs. levelOfDrill reads the drill back to its
   * step by `{ ...spec, ...asked }` — the item id and `spec` stay as the generator wrote them.
   */
  asked?: Partial<DrillSpec>;
  /** Stable id of this item (family + kind + key + hands + motion + options): progress is stored per item. */
  itemId: string;
  title: { en: string; he: string };
  /** The exercise signature (drills/exerciseSig.ts, its one writer): the glyphs that say what to play. */
  sig?: import('./exerciseSig').ExerciseSig;
  notes: ExpNote[];
  /** Length in beats (the take ends one beat after). */
  beats: number;
  /** Written sustain pedal, drawn as "Ped." brackets: down … up spans in drill beats (a span ending where the next starts = a change). */
  pedalMarks?: { start: number; end: number }[];
  /** Metronome after the count-in (bass time drills): every beat (default), only 2 and 4, only the off-beats, only beat 1, or a click that fades out. */
  click?: 'all' | '13' | '24' | 'and' | 'one' | 'fade' | 'gap';
  /** Drums time drills (click 'gap'): bars with the click, then bars without, repeating (e.g. [2, 2], [1, 3]). */
  gap?: [number, number];
  /** The one-line notice of a click that isn't full, when the family says it better than the engine's (timeline.ts clickNotice). */
  clickNotice?: { en: string; he: string };
  /** The first lesson: a keyboard with the note names stands under the staff (ui/KeysDiagram.tsx NamedKeys). Display only. */
  keyNames?: true;
  /** Beats per bar (count-in = one bar). */
  meter: number;
  /** Key signature for the staff (major-key tonic name like 'Eb', or 'C' for none). */
  keySig: string;
  /** What "good" means for this drill. */
  goal: DrillGoal;
  /** Suggested starting tempo (♩ bpm) when the item is new. */
  startBpm: number;
  // ---- added by the bass content track (B), 0.64: all optional, a drill without them runs as before ----
  /** B5: drums under the take (a GROOVES id), heard only with headphones / line-in / MIDI (else the click); bars in `fills` get a drum fill. */
  drums?: {
    groove: string;
    fills?: number[];
    /** Feel changes (pocket L7): from bar `bar` (0-based) on, the drums play `groove` (e.g. 8 bars in time, then 8 half-time). */
    sections?: { bar: number; groove: string }[];
  };
  /**
   * The harmony band under the take (bassBand.ts): the band engine's comping over `chart` in `style`, on the take's
   * clock. Like the drums it plays only with headphones / line-in / MIDI (else the click); it never changes the measure.
   */
  band?: { style: import('../band').BandStyle; /** Drums course: a bass line under the comping too (roots on the groove's kick, a walking line in swing; a tumbao under a montuno). */ bass?: boolean; /** false: the band's piano lays out (the player comps: a montuno, a batida); its bass and the drums still play. */ comp?: false; /** Beat ranges where the band lays out (a drum solo while trading 4s). */ rests?: [number, number][]; /** Road map: from bar `bar` (the band's bars) on, the band plays `style` ('tacet' = lays out, e.g. a drum solo; 'stop' = stop-time: one short hit on each 1). */ sections?: { bar: number; style: import('../band').BandStyle | 'tacet' | 'stop' }[] };
  /** Quick Study Piece (RSL): a timed look at the score before the first take (engine/reading/preview.ts sets the seconds). */
  quickStudy?: true;
  /** Written transcription after the take (ear L7): the line's sounding pitches, entered on the neck and graded note for note. */
  write?: { pitches: number[] };
  /**
   * B11 ear drills: what the band plays inside the take (beats from beat 0). The player answers in the other bars;
   * onsets inside `windows` (the band's bars) are ignored, so a speaker's sound is never taken for the answer.
   */
  listen?: { notes: { beat: number; dur: number; midi: number[]; inst?: 'bass' | 'piano'; perc?: import('../lesson').PercKind; vel?: number }[]; windows: [number, number][]; ask: { en: string; he: string } };
  /**
   * Phrases by ear (phraseDrills.ts): the answer (the drill's notes) starts at beat `at`, after the call; the take is
   * graded note by note by the transcription coach's comparer (pitch and rhythm on the player's own pulse, partial
   * credit). `level` is the ladder level (1–8). The call can be replayed, and slowed, before the take.
   */
  phrase?: { at: number; level: number };
  /**
   * Owner 2026-12-20 (earChunks.ts, AUDIT-BY-EAR §7.4): a long by-ear call grows in chunks. `len` = the notes this take's call
   * and answer hold, `of` = the whole call's notes; len < of is a chunk take (practice), len = of the whole call (measuring).
   */
  chunk?: { len: number; of: number };
  /**
   * Drums ear (d-ear): after the take, write what was heard — a step grid per voice (dictation), or pick the style's
   * name. Graded like the bass transcription (withWritten): it can only lower the take's verdict.
   */
  drumWrite?: { kind: 'grid'; sub: number; beats: number; lanes: { voice: DrumVoice; steps: boolean[] }[] } | { kind: 'pick'; options: { en: string; he: string }[]; answer: number };
  /** Eighth-pulse meters (pulse 8): the beat groups of a bar in eighths (9/8 = 2+2+2+3); the click sounds on each group's first eighth and the staff beams by group. */
  groups?: number[];
  /**
   * SPEC-PRESENTATION-MODES §2.2 (StepDef.modes): the step's own presentation modes, data the generator declares — a
   * narrowing of its sub-area's list (`subAreas.ts` modes). The take's mode is chosen from it by the one picker
   * (takeMode.ts takeModeOf → presentationMode.ts pickMode); the renderer draws that mode. ['ear'] = a heard call (or the
   * learner's own recording) played back, the notation hidden until the result; ['symbol'] = the chord chart (an
   * improvisation or a tune with no written answer: the chart only; a written line: its notes start hidden); ['staff'] =
   * the notation is the content (written-only).
   */
  modes?: readonly import('../presentationMode').Mode[];
  /**
   * With modes ['symbol']: the bars only — the drill's notes (a model, the landings) are shown only after the result,
   * never during the take (an improvisation, a tune over the chart). Absent: a chart step whose written / model line may
   * be shown on request during the take (Show notes). A renderer detail of the symbol mode, not a mode.
   */
  reveal?: 'after';
  /**
   * Guitar / bass / drums only (tests/presentationModes.test.ts PM2: allow-listed by file, "waits for its course pass";
   * the list only shrinks). Piano and shared content declares `modes`; channel.ts declaredModes reads this as the same
   * data, and the guitar / drum renderers read 'tab' / 'staff' as their forced view. B3 / B10 / B11: notation only,
   * only the chord chart, nothing until the result (ear); 'tab' = TAB only, whatever the player's view (AUDIT-6).
   */
  show?: 'staff' | 'chart' | 'none' | 'tab';
  /** B3: with show 'chart', the notes before this beat are written out (written bars, then free bars). */
  freeFrom?: number;
  /** B7: eighth-note meters (7/8, 10/8): one drill beat is an eighth and the tempo counts eighths (♪ = bpm). */
  pulse?: 8;
  /** B10: untimed note naming — one note at a time, each answered within maxMs. */
  untimed?: { maxMs: number };
  /** B16 upright track: bowed (arco) or plucked (pizz). */
  bow?: 'arco' | 'pizz';
  /** Drums: what the drill needs and how it is shown (DRUMS_CURRICULUM §3.8, §4.1). */
  drum?: DrumDrillInfo;
  // ---- the prog / band engine (docs/research/PROG_ENGINE.md): all optional; a drill without them runs as before ----
  /**
   * Meter per bar (mixed meters, groupings): from each change's bar on, bars are in its meter. `meter` stays the
   * FIRST bar's length in drill beats (the count-in). Build with timeline.ts `withBarPlan`.
   */
  meters?: import('./timeline').MeterChange[];
  /** Tempo map (metric modulation): from each change's bar on, tempo = the tempo before × ratio. The take's bpm is the first bar's. */
  tempoMap?: import('./timeline').TempoChange[];
  /** Polymeter: the band (drums + comping) counts its own bars in this meter (e.g. band in 4/4, the riff in 7/8); same beat clock. */
  bandMeter?: import('./timeline').MeterSpec;
  /** The band doubles a written line with the player (a unison riff), separate from the comping. */
  unison?: UnisonPart;
  /** A road map: named sections driving the band (style, feel, stops), measured per section (roadmap.ts). */
  form?: import('./roadmap').FormPlan;
  /**
   * GUITAR_DEEPENING §6 (closed-set chord recognizer): per chord of the drill, in order, the candidates the player may
   * have strummed and the index of the right one. The microphone's chroma names the chord among them (any voicing);
   * a wrong chord is "not", an unclear one asks to play it again. Without chroma it is not measured.
   */
  recognize?: { candidates: { root: number; quality: import('../chordRecognize').ChordQuality; bass?: number }[]; answer: number }[];
  /** Progressions by ear (harmonyGrade.ts): the answer's chords, graded per chord for root, colour and bass (partial credit). */
  harmony?: import('./harmonyGrade').HarmonyPlan;
  /**
   * Ornament signs (ornaments.ts): the staff draws one head with the sign over [beat, beat + dur) of that hand, and a
   * legend says how it is played; the notes inside stay the written-out realisation the take is graded on.
   */
  ornaments?: import('../ornaments').Ornament[];
  /** The time signature as printed when it is not meter/4 (a piece in alla breve: '2/2'); the bars stay `meter` beats. */
  sigText?: string;
  /** Pitch classes the score writes as sharps (a piece in A minor: G♯, not A♭); the staff spells them so. */
  sharps?: number[];
  /**
   * MEASUREMENT-AUDIT B2: the swing ratio the off-beat 8ths are graded against (the long note's share of the beat; an
   * Encore phrase's own measured ratio, e.g. 0.58). Absent on a swing drill: the player's own steady ratio inside the
   * tempo's stylistic range is accepted (touch.ts swingBand), the grid's 2/3 outside it.
   */
  swingRatio?: number;
  /** The printed number of the drill's first bar (a piece's chunk), for "bars 5–8" in the touch lines. */
  barBase?: number;
  /** SPEC-SCALE-SWITCHING §4.4: the switches and changes of a switch drill, in order (the measures, the cue lane, diagnosis). */
  switches?: DrillSwitch[];
  /** SPEC-SCALE-SWITCHING §8.2: the scale lane per bar (a chip on the bar a segment starts in, '' after it), drawn in the
   *  chart row above the staff. Display only: never read as harmony. */
  lane?: string[];
  /** SPEC-SCALE-SWITCHING §4.4: guitar / bass hand positions (display only). */
  windows?: DrillWindow[];
}

/** A unison part: the band's bass / guitar / keys play `line` (or the drill's own notes moved by `transpose`). */
export interface UnisonPart {
  inst: 'bass' | 'guitar' | 'keys';
  /** The written line (drill beats); absent = the drill's notes. */
  line?: { beat: number; dur: number; midi: number }[];
  /** Semitones added to the line (−12 = an octave below, −5 = a 5th below for 5th-below unisons). */
  transpose?: number;
  /** Velocity 0..1 (default 0.7). */
  vel?: number;
}

/** Drums: per-drill facts — the verdict tier, whether one surface (a practice pad by microphone) can play it. */
export interface DrumDrillInfo {
  /** Verdict tier (§4.1): 1 = beginner (L1–3), 2 = intermediate (L4–7), 3 = advanced (L8+). */
  tier: 1 | 2 | 3;
  /** One surface only (snare / pad): the microphone can measure it. Grooves and fills need MIDI. */
  mic: boolean;
  /** Show the sticking under the staff (tom fills with sticking marks); shown only, never graded. */
  sticking?: boolean;
  /** Our own transcription of a traditional pattern not yet checked by a teacher (mambo, songo, Mozambique): a note on the take. */
  teacherCheck?: boolean;
  /** An acoustic kit by microphone can measure this drill (games outside ACOUSTIC_LEVELS: drums told apart by sound). */
  acousticOk?: boolean;
  /** Swung skip notes (written on the triplet) are drawn as straight 8ths under a "Swing" marking. */
  swing8?: boolean;
  /**
   * Road map above the score (drill.form): 'live' lights the current section and cues the next one bar ahead;
   * 'written' shows the chart's signs (repeats, endings, D.S. al coda) and the bar count only — the player follows them.
   */
  roadmap?: 'live' | 'written';
  /** The written chart for 'written' road maps: one label per written block, in reading order ("‖: Verse", "1.", "D.S. al Coda"). */
  chartSigns?: string[];
  /** Tremolo slashes (reading): written as one head with `slashes` strokes over [beat, beat + dur); the notes are the strokes played. */
  trem?: { beat: number; dur: number; slashes: 1 | 2 | 3 }[];
  /** Repeat-bar signs (bar indices drawn as %) and multi-bar rests (first bar, number of bars) in the notation. */
  repeatBars?: number[];
  mbRests?: { bar: number; n: number }[];
}

export interface DrillGoal {
  /** Evenness matters (scales, patterns). */
  evenness: boolean;
  /** Grace notes (ExpNote.graces): 'strict' = a grace left out keeps the take from clean (an item about graces); default soft (reported, never a fail). */
  graces?: 'soft' | 'strict';
  /** Hands together matter (HT). */
  hands: boolean;
  /** Target dynamics (velocity band / shape), if any. */
  dynamics?: DynamicsGoal;
  articulation?: Articulation;
  /** SPEC-VARIATIONS v2 §5.1: a variation take's combination of axis values (expr.ts), each graded on its own (axisGrade.ts). */
  expr?: import('./expr').ExprCombo;
  /** A time-feel (`place`) take: the session's on-beat baseline (ms, + = late, the route delay in it), written on by the
   *  coach from the learner's last plain take (VS §10.2, owner 2026-12-14). Absent: the axis is not measured. */
  placeBase?: number;
  /** A step-down's easier take (SPEC-VARIATION-STEPS §6): the axis taken off for now — the label shows it struck through,
   *  with its legend. */
  exprOff?: import('./expr').ExprCombo;
  /** Chord tones must land on the beats (Barry Harris family). */
  chordTonesOnBeats?: boolean;
  /** Hand independence: notes marked `hold` must be kept down ≥ this share of their written length (0.8). MIDI only. */
  holds?: number;
  /**
   * MEASUREMENT-AUDIT G4: note lengths matter (reading, pieces, Alberti, pop LH) — long notes held ≥ 80 % of their written
   * length, a clean release where a rest follows. MIDI only; notes under the sustain pedal are not judged.
   */
  lengths?: boolean;
  /** MEASUREMENT-AUDIT G1: the written dynamics, hairpins, staccato dots and slurs of the notes are graded (pieces). */
  marks?: boolean | 'artic' | 'calibrated';
  /** MEASUREMENT-AUDIT G14: an Encore phrase from a recorded take — its dynamics contour, accents and staccato notes are compared to the model (soft information). */
  model?: boolean;
  /** Hand independence: a different touch per hand (legato in one, staccato in the other). MIDI only. */
  handArt?: { R?: Articulation; L?: Articulation };
  /** Voicing / chord correctness instead of exact pitches (voicing families): allowed pitch classes per chordId. */
  /** `chord`: the symbol's root and intervals — the voicing engine checks contradictions against it (SPEC-VOICING-ENGINE Q6). */
  /** `melody`: the written melody pcs played with the chord (the engine's ctx.melody): part of the written demand (the
   *  engine's setPcs adds them to required and allowed) and the reference of the melody-clash check (Q6). */
  chordSets?: { chordId: number; required: number[]; allowed: number[]; chord?: { root: number; iv: number[] }; melody?: number[]; /** A written tension (pc) and the other versions of it that count as it (♭9 ♮9 ♯9; ♭13 ♮13): voicing/judge.ts heardSet. */ or?: [number, number[]][]; /** Q8 exact level: the pc the chord's lowest note must be (rootless A the 3rd, B the 7th; typeInstruction.ts). */ bottom?: number; /** SPEC-LH-COMP-AXIS §3.3: the pc the chord's highest note must be (the 3rd on top, 1-7-10). */ top?: number }[];
  /**
   * Triad-pair voicings (tpairDrills.ts): per chordId the triad that must sit on top (its pitch classes = the three
   * highest notes played), and the lower triad's root and 5th as the two lowest notes, or the bass pitch class as the
   * lowest. Checked on top of the chord sets; MIDI only (the microphone hears the notes, not the voicing).
   */
  pairVoicing?: { chordId: number; top: number[]; low?: number[]; bass?: number }[];
  /**
   * Pedalling drills (spec AI §5.6): the sustain-pedal plan, for the CC64 analysis. `changes` = beats where the harmony
   * changes. Direct pedal: down with the chord, up before the next; legato (syncopated): up at the change, down just after.
   */
  // AUDIT-7 #10: 'half' = a half change at each change (a partial lift: CC64 values in between), so a held bass rings on.
  pedal?: { style: 'direct' | 'legato' | 'half'; changes: number[]; /** SPEC-REPERTOIRE-READING §2.8: a piece's written pedal is judged within this many beats of the mark (½), never tighter than the drill windows. */ tolBeat?: number };
  /** Bass measures on top of pitch + timing (bassAnalyze.ts); each can only lower the verdict. */
  bass?: BassGoal;
  /** Drum measures on top of per-limb timing (drumAnalyze.ts); each can only lower the verdict. */
  drum?: DrumGoal;
  /**
   * PIANO_JAZZ: free bars (trading fours with the band). Inside `windows` (beats) the player plays their own line: it
   * is not matched note for note. The written notes there are landings (ExpNote.land); the other notes played must sit
   * in the chord's scale or approach the next note by a half step (`scale`, pitch classes per stretch of beats), and
   * there must be at least `minPerBar` notes a bar. `model` is a line that passes (the band's style; tests play it).
   */
  /** The prog engine's measures (progAnalyze.ts `withProg`); each can only lower the verdict. */
  prog?: ProgGoal;
  free?: { windows: [number, number][]; scale: { from: number; to: number; pcs: number[] }[]; minPerBar: number; model: { beat: number; dur: number; pitch: number; /** Guitar: where the model's note sits (tab). */ string?: number; fret?: number }[] };
  /**
   * Free comping by rule (Siskind, soloPiano.ts freeCompCheck; k-comp): the written notes are only a model — the player
   * varies the rhythm; the take is graded by the density band, rhythm variety, repeats and anticipations.
   */
  /** Siskind's registers (soloPiano.ts): a missed note played an octave away gets the "muddy" / "thin" feedback line. */
  register?: boolean;
  /**
   * A wider timing window (Encore "as played" phrases, SPEC-PHRASE-STUDIO §5.5): the onset-SD, worst-onset and
   * hands-together limits × this factor (≥ 1), and a hesitation only past 1.5 × √factor of its share. Pitch rules stay.
   */
  timingTolerance?: number;
  freeComp?: { chords: { beat: number; beats: number; root: number; q: import('../voicing/build').SQ }[]; bars: number };
  /** Voice leading (k-vl / g-vl, voiceLead.ts): the learner chooses each voicing from chord symbols; graded by type + smallest motion. */
  vl?: import('./voiceLead').VLGoal;
  /**
   * One note, many chords — the player's own choice (k-ctone, ctFreeAnalyze.ts): `count` chords, each with the held
   * pitch on top, a chord that can carry it (voicing engine: holds), none repeated, the inner voices moving at most
   * `tol` semitones a voice on average from the chord before. `at` = the beat of each chord (timed takes).
   */
  ct?: { held: number; count: number; at: number[]; tol: number; /** The guitar: the held note anywhere in the chord, no motion check (gradeHeldChoices). */ loose?: boolean };
  /** Reharm by rule (k-rbr, SPEC-REHARM v2; drills/rbrDrills.ts): the rule, its context (slots, key) and the slot beats. */
  rbr?: import('./rbrDrills').RbrGoal;
  /**
   * AUDIT-DEPTH-3 C5: improvisation graded by rule cards (ruleCards.ts). The improvised notes are those at or above
   * `drill.freeAbove` (piano: the LH comps, the RH improvises), else those inside `free.windows`. `spans` = the chords
   * in drill beats (root pitch class, intervals above it); each card must reach its pass share.
   */
  /** Siskind / MTNA rubric (phraseOrg.ts): the phrasing bands that pass; any other band caps the verdict at 'almost'. */
  phrase?: { pass: import('../phraseOrg').PhraseBand[] };
  /** Play one / rest one (play 1, rest 1), play two / rest two (2, 2): bars of playing, then bars of rest (phraseOrg.ts playRestCheck). */
  playRest?: { play: number; rest: number };
  improv?: { cards: string[]; spans: { at: number; beats: number; root: number; iv: number[] }[]; /** A card's share to keep on this take when it is not the card's own (`RULE_CARDS[id].pass`): an improvisation stage's lighter share (B12). */ pass?: Record<string, number>; /** Mastered lick ids for the use-a-lick card (absent = the whole library; empty = none, B5 W5). */ licks?: string[]; /** lick-new-key: per pool lick, the keys it is closed in (vocab.closedKeys); a use in another key is a new key. */ closed?: Record<string, number[]>; /** todays-lick: the one lick this take asks for (improv/todayLick.ts names it; the brief draws it, improvChecks reads it). */ today?: string; /** A line that keeps the cards (the improvised part only; tests and the result's model). */ model?: { beat: number; dur: number; pitch: number }[]; /** AUDIT-DEPTH-3 C8: the tune's melody for the quote-head card (beats, MIDI). */ melody?: { beat: number; midi: number }[] };
  /**
   * AUDIT-DEPTH-3 C8 (the whole tune, gigDrills.ts): the take's sections on the beat line (intro, head, solo chorus, head
   * out, ending). Each is graded by its own checker as before; a section whose written notes slipped is named in the "Why".
   */
  sections?: { from: number; to: number; name: { en: string; he: string } }[];
  /** SPEC-PRACTICE-BY-SUBAREA §5.2 (B5): an improvisation stage's own measures (engine/improv/stageMeasure.ts). */
  stage?: import('../improv/stageMeasure').StageGoal;
}

/** Prog pass rules (PROG_ENGINE.md): metric modulation, unison lock, the road map. Absent fields are not checked. */
export interface ProgGoal {
  /** Tempo changes: the played tempo ratio within this share of the written one (0.02 = ±2 %), and the new 1 within ±landMs. */
  tempoRatio?: { tol: number; landMs?: number };
  /** Unison with the band: |mean offset| ≤ mean ms and SD ≤ sd ms against the band's line (12 / 18). */
  unison?: { mean: number; sd: number };
  /** Road map: lost bars allowed (0), the section starts landed within ±landMs, tempo drift across the form ≤ drift (0.02). */
  form?: { lost?: number; landMs?: number; drift?: number };
  /** Accent on the group starts (odd meters): the group-start notes louder than the others by ≥ this share of the velocity range. */
  groupAccent?: number;
}

/** Drum pass rules (DRUMS_CURRICULUM §4.2): absent = the tier's timing / hit-rate / wrong-voice rules only. */
export interface DrumGoal {
  /** Velocity CV across the take ≤ this (even strokes, e.g. 0.15). */
  velCv?: number;
  /** R / L velocity balance: |mean R − mean L| / mean ≤ this (e.g. 0.1). */
  balance?: number;
  /** Notes marked `dyn` land in their band (p / mf / f, from the calibration): share ≥ this. */
  levels?: number;
  /** Accent gap ≥ this share of the player's soft → loud range (e.g. 0.35). */
  accentGap?: number;
  /** Taps (unaccented) velocity CV ≤ this. */
  tapCv?: number;
  /** Accents on the right notes (and only there): share ≥ this. */
  accentPos?: number;
  /** Ghost notes inside the ghost band: share ≥ this. */
  ghost?: number;
  /** Doubles: the second stroke ≥ this × the first (share of doubles ≥ 0.85). */
  ratio?: number;
  /** Hi-hat open / closed on the right steps (open-hat notes open, the others closed). */
  hat?: boolean;
  /** Landing after fills: the crash + kick on these beats within ±ms. */
  landing?: { beats: number[]; ms: number };
  /** Gap-click bars: the mean offset of the hits in the silent bars within ±ms. */
  gapMs?: number;
  /**
   * Flams and drags (MIDI only): share of grace-note strokes in spec ≥ this — the grace hit(s) of the same drum 15–40 ms
   * before the main stroke (a drag's two graces inside 80 ms) and softer than it; the flam gaps' SD ≤ 8 ms.
   */
  flam?: number;
  /** Swing (jazz ride): the skip note's place inside the beat (0.5 straight … 0.75 dotted) has a median in [lo, hi] and an SD ≤ 0.07. */
  swing?: { lo: number; hi: number };
  // ---- DRUMS_NICHE_PLAN P1 (d-prog, d-song): the drum rules the prog engine left open ----
  /**
   * Linear grooves (d-prog 7): no two limbs together. Two played hits of different drums within `ms` of each other where
   * the part writes a single note count as a coincidence; their share of the hits must stay ≤ `max` (⚙ 15 ms, 0).
   */
  linear?: { ms: number; max: number };
  /** Accent positions judged on these voices only (an accented hi-hat line over kick and snare: d-prog 2–3). */
  accentVoices?: DrumVoice[];
  /**
   * Polyrhythm between limbs (d-prog 5): the played tempo of lane `a` against lane `b` (median played ÷ written IOI of
   * each lane) must match within `tol` (the written ratio is built in: 3:2 played as 3:2 gives 1).
   */
  poly?: { a: DrumVoice[]; b: DrumVoice[]; tol: number };
  /**
   * Songs (d-song, d-form): every section of `drill.form` with ≥ `section` of its notes on time; the fill zones
   * (beat ranges before section starts) with ≥ `fill` of their notes played; the dynamics arc — the median velocity of
   * the `hi` beat ranges ≥ `ratio` × that of the `lo` ranges (⚙ 1.15).
   */
  song?: { section: number; fills?: [number, number][]; fill?: number; arc?: { lo: [number, number][]; hi: [number, number][]; ratio: number }[]; /** Tempo drift per section (least-squares, sections of ≥ 2 bars) ≤ this (⚙ 0.02). */ drift?: number };
  /** Metric modulation (d-prog 6, 10): at each change of the tempo map, the played ratio (two bars each side, least squares) within ±tol of the written one. */
  modulation?: { tol: number };
  // ---- DRUMS_NICHE_PLAN P2 (the rest of the curriculum, §6.3) ----
  /**
   * Crescendo / decrescendo (d-strokes 7): in each zone of beats [from, to) the velocity's least-squares line rises
   * (dir 1) or falls (dir −1), with R² ≥ `r2` and a rise over the zone ≥ `range` × the soft → loud span (⚙ 0.8, 0.5).
   */
  swell?: { zones: { from: number; to: number; dir: 1 | -1 }[]; r2: number; range: number };
  /**
   * The pocket (d-time 8, d-funk 8): notes expected `ms` off the grid (+ = behind the beat) — per zone of beats, or only
   * on some voices (the lazy snare), else every note. The share of those notes within ±`tol` ms of their target must
   * be ≥ `share` (⚙ 8 ms, 0.7); the other timing rules are judged against the target too.
   */
  pocket?: { ms?: number; voices?: DrumVoice[]; zones?: { from: number; to: number; ms: number }[]; tol: number; share: number };
  /** Endurance (d-rolls 9, d-rock 9, d-feet 7): the timing SD of the last third ≤ (1 + rise) × the first third's, and the tempo over the take (least squares) within ±drift. */
  endure?: { rise: number; drift: number };
  /**
   * Two feet on one pad (double pedal, d-feet 6–8): the notes of `voices` alternate feet, which the kit can't tell apart
   * — so odd against even strokes: |Δ mean velocity| / mean ≤ `vel`, and the CV of their gaps (played ÷ written) ≤ `cv`.
   */
  alt?: { voices: DrumVoice[]; vel: number; cv: number };
  /** Improvised zones (d-fills 9): beat ranges with nothing written, where at least `min` hits (any drums) must be played. */
  impro?: { zones: [number, number][]; min: number };
  /** The buzz roll (AUDIT-6, d-first 8): every written stroke buzzes — at least `min` bounces (hits) inside it — on ≥ `share` of the strokes. */
  buzz?: { min: number; share: number };
  /**
   * Crash chokes (drumChoke.ts): each crash at these beats grabbed before `by` beats pass. Measured only when the kit
   * sends chokes (polyphonic aftertouch, 0xA0 — Roland and others); a kit that sends none is never failed for it.
   */
  choke?: { beats: number[]; by: number };
  /**
   * The foot splash, not a chick (drumSplash.ts, d-feet 5): the written pedal notes (`beats`, else every hi-hat pedal
   * note) played as a splash on ≥ `share` of them. MIDI only; measured when the kit sends a splash note or CC4.
   */
  splash?: { beats?: number[]; share: number };
}

/** Bass-specific pass rules (BASS_CURRICULUM §4–§5). Absent = the default pitch + timing rule only. */
export interface BassGoal {
  /** Even fingers / strokes: odd vs even notes, |Δ IOI| ≤ ms and |Δ loudness| ≤ dB. */
  asym?: { ms: number; db: number };
  /** Loudness SD across the take ≤ dB (even plucking). */
  loudSd?: number;
  /** String-crossing penalty ≤ ms (mean |offset| on crossing notes − on same-string notes). */
  crossing?: number;
  /** Every note must line up with the kick (the line is the kick lane): ±ms window, share ≥ 0.9. */
  kick?: number;
  /** Note lengths: each note's release must match its written class (short / full), share ≥ 0.85. */
  lengths?: boolean;
  /** Ghost notes ≥ dB quieter than the pitched notes. */
  ghostDb?: number;
  // ---- 0.64 (BASS_AUDIT §5): shared contract between the measurement track (A) and the content track (B) ----
  /** Expected dead notes must be unpitched/short and pitched notes pitched: share ≥ this (e.g. 0.9). */
  ghostClass?: number;
  /**
   * Free-choice line judged by rules instead of note for note (A5); the chart the rules read. target (0.66): scale
   * tones anywhere, and on every chord change a landing note — one of `land` (intervals above the root) when given,
   * else a chord tone (`tones` then holds the chord scale).
   */
  rules?: {
    kind: 'walk' | 'chordTones' | 'nearest' | 'target' | 'downbeatCt';
    chart: { chord: string; root: number; tones: number[]; beats: number; land?: number[] }[];
    maxRepeat?: number;
    maxMove?: number;
    /** downbeatCt (Barry Harris): the downbeats are every `every` beats (1 = each beat in an 8th line, 2 = beats 1 and 3 of a quarter walk). */
    every?: number;
    /** target: each chord's landing sounds this many beats EARLY (0.5 = an 8th: the anticipated "and" of 4 in a tumbao). */
    anticipate?: number;
    /** target: a note outside the scale passes when the next note is at most this many semitones away (enclosures, chromatic passing). */
    passing?: number;
  };
  /** Walking swing (b-swing): long quarters (each ≥ `long` × the beat, e.g. 0.85), placement vs the ride (ms, + = behind) in [lo, hi], drift over choruses ≤ `drift` (tempo share, e.g. 0.02). */
  swingWalk?: { long?: number; ride?: [number, number]; drift?: number; chorusBeats?: number };
  /** Double-stops / shells by chroma (b-ext 6–7): share of chords ringing all their notes ≥ this (e.g. 0.8). */
  doubleStops?: number;
  /** Pocket on purpose (A6): target offset per section in ms (+ = behind), share within ±12 ms ≥ 0.7. */
  pocket?: number[];
  /** Mean offset |timingMean| ≤ ms (no consistent rush/drag). */
  meanMs?: number;
  /** Silence before a shifted note ≤ ms (A8). */
  shiftGap?: number;
  /** IOI CV drift first vs last 2 bars ≤ ratio (stamina, A8). */
  drift?: number;
  /** Tempo drift with a sparse click (time L6): |offset slope| ≤ ms per bar (A8). */
  barDrift?: number;
  /** Landing after the drummer's fills (pocket L8): the downbeat after each fill bar within ±ms (B5). */
  landing?: number;
  /** Swing ratio target and tolerance (A8), 8ths or 16ths. */
  swing?: { ratio: number; tol: number; sub: 8 | 16 };
  /** Per-subdivision bias |mean| ≤ ms for each of these positions (A8). */
  subBias?: number;
  /** Note-length suite (A9): ring-through on rests allowed per 8 bars, release ±ms, overlap ≤ ms. */
  release?: { ms: number };
  ringThrough?: number;
  overlap?: number;
  /** Intonation (fretless / upright, B16): |cents| ≤ this on ≥ 85 % of notes. */
  cents?: number;
  /** Advice only, never gates: slap/pop class shown to the player (A13). */
  slapAdvice?: boolean;
  // ---- added by track A (A12) ----
  /** Plucking zone (A12): the second half (bridge) must be brighter than the first (neck): centroid ratio ≥ this (e.g. 1.2). */
  zone?: number;
  // ---- added by the content track (B), 0.64 ----
  /**
   * B5: the drum kick lane under the take, as beats from beat 0 of the drill (the drums play only with headphones /
   * line-in / MIDI; the lane is the same either way). Kick lock compares bass onsets with THESE, not with the written notes.
   */
  kickLane?: number[];
}

/** Free-choice rule verdict (A5), per slot of the model line (TakeMetrics.rules). */
export interface TakeRules {
  kind: 'walk' | 'chordTones' | 'nearest' | 'target' | 'downbeatCt';
  /** downbeatCt: share of the downbeats played on a chord tone. */
  downbeat?: number;
  /** target with `anticipate`: share of chord changes whose landing came early (on the anticipation). */
  anticipated?: number;
  /** Per slot: R / 3 / 5 / 7 / tension / chromatic / dominant / scale / other, or '-' when nothing was played. */
  labels: string[];
  /** Per slot: the note is allowed by the rules (false for a missing note). */
  valid: boolean[];
  /** Valid share of the played slots (0..1). */
  validShare: number;
  /** Chord changes that land on a chord tone (0..1). */
  beat1Ct: number;
  /** Share of notes repeating the note before (0..1). */
  repeats: number;
  /** N6: share of neighbours with the same pitch class (octave jumps included), and of played notes that aren't the root. */
  pcRepeats?: number;
  nonRoot?: number;
  /** Moves ≤ maxMove semitones (nearest), else null. */
  moves: number | null;
  /** The bar with the most invalid notes and its first invalid slot: the one-line "Why?" pointer (bar 0-based). */
  worst: { slot: number; bar: number; beatInBar: number; chord: string; label: string } | null;
}

/** Level meta for bass (0.64): exam / bagrut mapping shown on the level and used by badges (B14). */
export interface LevelExamTag {
  board: 'RSL' | 'Trinity' | 'ABRSM' | 'Bagrut' | 'Berklee';
  grade: string;
}

/** A note the player played (latency already removed; times relative to beat 0 of the drill). */
export interface PlayedNote {
  pitch: number;
  on: number;
  off: number | null;
  vel: number;
  /** GUITAR-AUDIT B7: the string and fret really played — a per-string MIDI guitar (channel = string); absent otherwise. */
  string?: number;
  fret?: number;
}

/** MEASUREMENT-AUDIT: the touch of one take (touch.ts) — dynamics shape, fingers, lengths, tempo, swing, pedal, chords. */
export type TouchMark = 'short' | 'long' | 'roll' | 'flat' | 'voiced' | 'soft' | 'thumb' | 'blur' | 'jump' | 'peak' | 'extra' | 'gap' | 'land';
/** Owner 2026-12-11: a loudness take's velocities for the graph under the staff — per played note (onset order), the
 *  written band it should sit in (null where the goal sets no level), and which notes the diagnosis names. */
export interface VelDiag {
  /** The take's target band (velocity), e.g. even-p's [34, 64]; null for shaped goals (the per-note target is `want`). */
  band: [number, number] | null;
  notes: { i: number; hand: 'R' | 'L'; vel: number; /** −1 under the band / its target, 1 over, 0 in. */ off: -1 | 0 | 1; /** Named by the diagnosis (a note that bumps every time, a crossing bump). */ flag?: true; /** A shaped goal's target velocity here. */ want?: number }[];
  /** The goal's level ('p', 'f', …) or shape ('cresc', …). */
  goal: string;
}
export interface TouchLine {
  /** What the line is about (also the profile's control kind). */
  id: 'cresc' | 'dim' | 'shape' | 'hands-dyn' | 'zones' | 'hair' | 'level' | 'creep' | 'finger' | 'late-finger' | 'thumb' | 'lengths' | 'release' | 'stac' | 'slur' | 'drift' | 'swing' | 'pedal' | 'blur' | 'roll' | 'voicing'
    // second round (G9–G14, melody balance, the microphone's touch)
    | 'accents' | 'trill' | 'leaps' | 'subito' | 'una-corda' | 'model' | 'melody' | 'legato' | 'mic';
  ok: boolean;
  /** One short line (few words). */
  text: { en: string; he: string };
  /** The "Why?" line, misses only. */
  why?: { en: string; he: string };
  /** Owner 2026-12-11 (no bare "not yet"): what it should have been, a few words with its number. */
  aim?: { en: string; he: string };
  /** SPEC-PIECE-TOUCH §6.2: the measured count and what it was counted of (staccato dots short, slurred notes joined, bars
   *  with the melody above), when the line counts. */
  n?: { ok: number; of: number };
  /** §6.2 a missed line: the beats (of the take) of the notes it missed, at most 16, and the hand when every miss is in one. */
  at?: number[];
  hand?: Hand;
}
export interface TouchReport {
  lines: TouchLine[];
  /** Note-level marks for the staff (index into drill.notes). */
  marks: { i: number; mark: TouchMark }[];
  /** Owner 2026-12-15: the beats [from, to] where a written mark (or a held length, a release, the pedal) was missed — only the
   *  lines that failed. The bar strip flags the bars they fall in (slice.ts touchBars), so a take named "Almost" for its
   *  staccato never shows an all-green strip. */
  spans?: [number, number][];
  /** Crescendo / diminuendo fit per half (the hand graded; both hands with `hands`). */
  shape?: { up: { slope: number; r2: number; range: number } | null; down: { slope: number; r2: number; range: number } | null; peakOff: number; jump: number; hands?: { corr: number | null; diff: number } };
  /** Per finger (hand + finger): velocity relative to the hand, mean onset offset relative to the hand (ms), notes. */
  fingers?: { key: string; vel: number; late: number; n: number }[];
  /** Tempo at the start and the end of the take (♩), from the played onsets. */
  drift?: { from: number; to: number };
  /** The measured swing ratio and the ratio graded against. */
  swing?: { ratio: number; target: number; lo: number; hi: number };
  /** Chords: rolled (spread over the limit) / all, top-voiced / all. */
  chords?: { rolled: number; total: number; voiced?: number };
  /** Lengths: held long notes / long notes, clean releases before rests / rests. */
  lengths?: { held: number; long: number; rel: number; rests: number };
  /** Pedal changes (CC64), when recorded. */
  pedal?: { beat: number; ok: boolean; why?: string }[];
  /** G9: accents on their notes / accents written; unaccented notes that came out accented. */
  accents?: { ok: number; total: number; extra: number };
  /** G10: trills and repeated notes — notes per second reached, the last third's slowing (IOI ratio) and fading (velocity). */
  trill?: { nps: number; slow: number; fade: number | null };
  /** G11: leaps landed late (≥ 25 ms after the note before) / leaps, the median landing delay (ms). */
  leaps?: { late: number; n: number; median: number };
  /** Item 2 (pieces): bars where the melody sat above the accompaniment in velocity / bars judged. */
  melody?: { bars: number; of: number };
  /** SPEC-PIECE-TOUCH §7 (SHADOW, owner Q3): the staccato dots, those short by the live rule (held ≤ 0.6 of the gap), and
   *  those short by the live rule or the short-gap floor (gap < 250 ms, silence ≥ 35 ms before the hand's next onset).
   *  Logged beside the live verdict; the live verdict never reads it. */
  stacFloor?: { n: number; live: number; floor: number };
  /** The piano by microphone (micTouch.ts): the loudness steps (dB) and the sounding share per note pair it measured. */
  mic?: { steps?: number[]; held?: number[] };
  /** Control score 0..1 of the take (the touch goals only), for the item EWMA and the profile. */
  control?: number;
  /** Tags of what went wrong, for the long-term profile (e.g. 'dim-early', 'cresc-flat', 'lh-shape'). */
  tags?: string[];
}

/** Per-device calibration (spec AI §2): latency and the player's velocity range. */
export interface DrillCalibration {
  latencyMs: number;
  /** ZOOMOUT-B: the route's timing calibration was skipped — `latencyMs` is a guess, so no absolute early / late
   *  (rushing, dragging, pocket placement) is judged; steadiness and evenness still are. */
  uncal?: boolean;
  velMin: number;
  velMax: number;
}

export type Verdict = 'clean' | 'almost' | 'not';

export interface NoteResult {
  exp: ExpNote;
  played: PlayedNote | null;
  /** Onset deviation vs the click (ms), + = late. */
  dev: number | null;
  /** IOI ratio to the hand's median IOI (glitch when > 1.15). */
  ioiRatio?: number;
  /** The right key was played (whatever the moment). */
  ok: boolean;
  /** SPEC-TAKE-VERDICT §1: this written note holds an error of the take, and which (verdict/count.ts). Absent: none. */
  err?: import('../verdict/count').ErrorKind;
  /** `err` 'replaced': the key played in this note's place (what the staff shows as the wrong note); the note itself has no `played`. */
  got?: number;
}

/** Everything measured in one take (spec AI §6). Missing metrics are null (not applicable to the drill). */
/**
 * One line of a take's Why? sheet. The voicing line (SPEC-VOICING-ENGINE §8.2) also carries its parts: the name (type or
 * chord, one isolate on screen) and the degrees low to high, each its own token joined by ", " outside any isolate.
 */
export interface WhyLine {
  en: string;
  he: string;
  name?: { en: string; he: string };
  degs?: string[];
}

export interface TakeMetrics {
  /** Owner 2026-12-18 (bothHands.ts): a one-hand (part) step whose keyboard heard BOTH hands — graded on both. */
  both?: import('./bothHands').BothHands;
  /** AUDIT-DEPTH-3 C5: the rule cards of an improvised take (goal.improv): notes that kept each card / notes judged. */
  /** AUDIT-DEPTH-3 C8 (goal.sections): written notes right / written notes per section, in play order. */
  sections?: { name: { en: string; he: string }; ok: number; total: number }[];
  improv?: { card: string; ok: number; total: number; pass: boolean; /** Slice 8: the bars (0-based) where the card was broken. */ bars?: number[] }[];
  /** SPEC-LICKS-IN-IMPROV §3: the improvised line of a rule-card take (beats on the drill's map) and its chart — the
   *  take boundary books the licks of mine in it (vocab.bookTake). */
  improvLine?: { notes: { beat: number; midi: number; dur: number }[]; spans: { at: number; beats: number; root: number; iv: number[] }[]; meter: number };
  /** Slice 8 (target cards: a guide tone on each change …): per change, its bar, the pitch classes asked for, the note landed on (MIDI; null = a rest) and whether it is one of them. */
  landings?: { bar: number; target: number[]; landed: number | null; hit: boolean }[];
  /** Siskind / MTNA rubric (phraseOrg.ts): phrase organisation and note choice of an improvised take. */
  phraseOrg?: import('../phraseOrg').PhraseOrgReport;
  /** Play one / rest one (goal.playRest): bars that kept the pattern / bars. */
  playRest?: { ok: number; total: number };
  /** SPEC-PRACTICE-BY-SUBAREA §5.2 (B5): an improvisation stage's measures — what was played against the target. */
  stage?: import('../improv/stageMeasure').StageMeasure;
  /** SPEC-IMPROV-FOLD (owner 2026-12-20): an improvisation take's every note as captured, with its rule verdict (stageMeasure
   *  capturedNotes): the played-line transcript and the two-hand takes read it; no grade does. */
  captured?: import('../improv/stageMeasure').CapturedNote[];
  /** Piano by microphone (PIANO_AUDIT A2): what the goal needs that the mic can't measure — the take doesn't count. */
  unmeasured?: ('dynamics' | 'articulation' | 'pedal' | 'voicing')[];
  bpm: number;
  nps: number;
  /** SPEC-TAKE-VERDICT §1 (owner 2026-12-23): 1 - errors / written notes (`errors.share`). A take whose unit is a decision, or
   *  a rule kept, has no `errors`: then the share of those. */
  accuracy: number;
  /** SPEC-STOPPED-TAKES: not a take played to its end but stopped ones (`n` of them), judged up to the last note played (`beat`): never
   *  clean, and `perNote` holds the notes of the part only. */
  stopped?: { n: number; beat: number };
  /** THE errors of the take, each by kind and place (verdict/count.ts). */
  errors?: import('../verdict/count').TakeErrors;
  /** A comping hand that never decides the take's verdict (SPEC-LH-COMP-AXIS §4): its own errors, for its part's credit. */
  lhErrors?: import('../verdict/count').TakeErrors;
  /** Keys played that nothing written took / written notes not found. Never add the two: a key played instead of a note is in
   *  both and is one error (`errors.n` is the count). */
  wrong: number;
  missing: number;
  /** Played in free time: no moment was asked, so no note is early or late, whatever tempo the take is handed on with. */
  free?: true;
  timingMean: number | null;
  timingSD: number | null;
  /** The spread of all the notes, where the take ran loose as a whole (verdict/say.ts spreadOf: the one number said and shown). */
  spread?: number;
  /** ZOOMOUT-B: graded on a route whose timing calibration was skipped ("timing may be off"): early / late not judged. */
  latUncal?: boolean;
  /** On such a route: every note right and only its time wavered. It counts by its notes: no tempo penalty (tempo/step.ts). */
  timeAlone?: true;
  /** Said after a clean take, and counted nowhere (verdict/topVoice.ts). */
  advice?: { en: string; he: string };
  /** An improvisation with rest bars: it played in them, or left its own bars empty (goal.playRest), so the tempo is not the matter. */
  playRestMiss?: true;
  /** An improvisation stage whose only fault was the shape of its line (a singing line) or its novelty (the same line again), every note and every other rule right: slower writes neither, so the tempo holds (tempo/step.ts noTempoPenalty). */
  lineOnly?: true;
  /** Owner 2026-12-13 (latency.ts steadyOffset): the take sat at a steady offset from the click (a sound delay, not
   *  rushing) and was judged with it removed: `timingMean`, `perNote[].dev` and the marks are the corrected ones; the raw
   *  mean is timingMean + ms. */
  steadyOffset?: { ms: number; sd: number };
  /** SPEC-VARIATION-STEPS §10.5: a time-feel take or the session's baseline take — graded with its own placement removed,
   *  its time-feel cards on the raw onsets; it never moves the route's stored delay (latency.ts steadyTakeOf). */
  feelRule?: true;
  /** Owner 2026-12-13 (latency.ts latencyNudge): this take and the one before agreed on a steady offset, so the route's
   *  stored latency was moved by `ms` (from → to); shown once. Set by the take screen, never by the grader. */
  latNudge?: { ms: number; from: number; to: number };
  /** SPEC-SOLO-PIANO §5.2 (SHADOW until the 2027-01-08 review): the two-role independence check (I1–I4) of a piano take
   *  whose plan holds an LH part and an RH part (drills/independence.ts). Nothing in the verdict reads it. */
  indep?: import('./independence').Independence;
  /** SPEC-SOLO-PIANO v0.6 §10.2 item 3: each LH component's own note verdict (lhParts.ts; only the parts the drill holds). */
  parts?: Partial<Record<import('../subAreas').TakePart, boolean>>;
  /** SPEC-IMPROV-FOLD §14.3: an improvisation take's free left hand graded as accompaniment (a bass line or voicings under
   *  the right hand's line); its verdict is `parts` (bass / chord). Absent: no free left hand. */
  lhAcc?: import('../improv/lhAccomp').LhAccomp;
  /** SPEC-LH-COMP-AXIS §4: the comping rung (or stage-form voicing) whose part `parts` holds — set only when the comping
   *  hand was measured (MIDI); the partLog entry carries it (ladder.ts). */
  lhRung?: string;
  /** Owner 2026-12-23: the take comped under its improvised line (the Solo piano row, spec.lhComp). */
  comped?: true;
  /** SPEC-LH-COMP-AXIS §4 (red team H3): a walking rung's left hand played voicings, not the asked line: no part credit
   *  (the result line names what was asked, B4). */
  lhMismatch?: true;
  /** §14.4: the take was played with both hands — the right hand's line over a left-hand accompaniment that counted (a
   *  written left hand of the stage, or a free one graded clean): a harder improvisation take (drillDifficulty). */
  twoHand?: true;
  /** Owner 2026-12-22: the learner comped under an improvisation; those notes are not the line (improv/ownComp.ts). */
  compOut?: true;
  /** IOI CV per hand (0..1). */
  cvR: number | null;
  cvL: number | null;
  /** The same evenness where the exercise does not ask for it (a piece, a chord drill): the less even hand. It sizes the next step
   *  (tempo/step.ts takeQuality), no verdict reads it. */
  ioiCv?: number;
  /** Evenness of touch (tempo/touchLine.ts; MIDI piano): the notes read against their line, their spread around it, how many broke
   *  it. It sizes the next step, no verdict reads it. */
  touchLine?: { n: number; dev: number; out: number };
  /** Hands together: mean signed Δ (RH − LH) and mean |Δ| in ms. */
  handsMean: number | null;
  handsAbs: number | null;
  /** Max onset spread inside chords (ms). */
  chordSpread: number | null;
  velSD: number | null;
  velMean: number | null;
  /** Share of notes inside the target band (0..1). */
  bandHit: number | null;
  /** Crescendo: velocity slope per note and R². */
  slope: number | null;
  r2: number | null;
  /** Accented − other velocity (accents / voicing). */
  accentGap: number | null;
  /** Legato key overlap (ms, median) and duration ratio (median). */
  kot: number | null;
  kdr: number | null;
  hesitations: number;
  /** Indices (into notes) of thumb-passage / crossing glitches. */
  glitches: number[];
  /** Share of beats with a chord tone where required. */
  chordToneOnBeats: number | null;
  /** Voice-leading distance (voicing families). */
  voiceLeading: number | null;
  perNote: NoteResult[];
  /** A free comping take (goal.freeComp): the voicing engine's marks per chord span and per hit (soloPiano VxMarks;
   *  owner 2026-12-18) — the chart's per-chord tabs and the review staff read them. */
  vx?: import('../soloPiano').VxMarks;
  /** Played notes that are not in the score (matched to no written note): pitch, onset (ms) and drill beat — drawn as a
   *  small ✕ above the staff (drums: a pink ✕ in the lane of `voice`). Absent when there are none. */
  extras?: { pitch: number; on: number; beat: number; voice?: DrumVoice; vel?: number }[];
  /** SPEC-TAKE-VERDICT §1: the free keys that were a very soft brush of a neighbour key beside a right note: a remark, never an
   *  error and never a mark. Absent when there are none. */
  brushes?: { pitch: number; on: number; beat: number }[];
  /** Grace notes (engine/drills/grace.ts): played / written, and the indexes (into notes) of the main notes whose graces were left out. */
  graces?: { ok: number; total: number; missed: number[] };
  /** The key notes of the take (docs/SPEC-FOCUS-NOTES.md): how many, how many missed; `led`: they are the take's one line. */
  key?: import('../verdict/keyNotes').KeyFault & { led?: true };
  verdict: Verdict;
  /** AUDIT-BY-EAR G3: a by-ear take's hearings of the call — the one inside the take plus every "Hear again" / "Slower"
   *  before it (absent on other takes). Recorded only: no pass rule reads it (pass-rule freeze). */
  hearings?: number;
  /** earChunks.ts: the notes of the call this by-ear take played (a chunk, or the whole call). Recorded with the take (`takeLog.ck`). */
  ck?: number;
  /** AUDIT-BY-EAR G1: the fresh-call salt the take's call was generated from (DrillSpec.salt; absent = the fixed call). */
  salt?: string;
  /** SPEC-INPUT-SOURCE R5: the input the take listened to (absent on older records and synthetic takes). */
  src?: 'midi' | 'mic';
  /** R5 / R6: not comparable — a microphone take on a keys item that expects MIDI: never a counting check, never
   *  calibration (the trace and the upload skip it). */
  nc?: boolean;
  /** Owner rule 2026-12-18: a take of a step played from chord symbols with Show notes on at any moment (count-in included) — practice only: no writer credits it (notesShown.ts). */
  notesShown?: true;
  /** The one-line reason (worst factor), EN / HE. */
  why: { en: string; he: string };
  /** Owner 2026-12-11 (no bare "not yet"): what the `why` line's measure should have been ("under 30 ms", "34–64"), on a
   *  take that is not clean — engine/diagnose/missWhy.ts composes the one line every verdict shows. */
  whyAim?: { en: string; he: string };
  /** Owner 2026-12-22: an improvisation take that did not pass — what happened, what to do, and the bars (improv/stageSay.ts). */
  say?: import('../improv/stageSay').StageSay;
  /** Reharm by rule (k-rbr): slots kept of all, the chord read per slot (root:q), the bars that broke the rule (the spot-fix). */
  rbr?: { kept: number; of: number; ok: boolean[]; chords: (string | null)[]; trouble: number[] };
  /** Owner 2026-12-11: the velocity diagnosis of a loudness goal (the graph under the staff: per note, the band). */
  vel?: VelDiag;
  /** Most notes were played exactly this many semitones off (±12, ±24): the keyboard is shifted by octaves. */
  octaveShift?: number;
  /** FIXES-FROM-PRACTICE 13: the right notes in another octave (one hand, a stretch, or the whole take when it is not a
   *  keyboard shift) — the line names it (diagnose/octave.ts). MIDI takes only. */
  octave?: { shift: number; scope: 'all' | 'hand' | 'run'; hand: 'R' | 'L' | null; bar: number; line: { en: string; he: string }; /** Owner 2026-12-06: right except for this whole-take displacement (graded again moved back: clean or almost) — not clean, no tempo penalty (tempoRule noTempoPenalty); wrong / missing / accuracy are the moved-back grade's. */ only?: true };
  /** Owner 2026-12-06: not clean only on 1–2 wrong or missing notes (the rest of the take within "almost") — no tempo penalty. */
  slip?: true;
  /** L-134 (owner 2026-12-07): both hands were asked and one hand was left out (at most a quarter of its notes), while the
   *  other hand's own notes were clean or almost (graded again on that hand alone). Another exercise played, not a miss:
   *  not clean, no tempo penalty, no stage change (tempoRule noTempoPenalty). `hand`: the hand left out. */
  oneHand?: { hand: 'R' | 'L'; played: 'clean' | 'almost' };
  /** SPEC-CLIMB-SYNC §9.2a: the worst factor other than the notes (hands, evenness, timing SD, touch …) as a multiple of
   *  its band threshold (1 = at the limit, 1.5 = the edge of "almost"); 0 = none. Read by tempoRule missGrade. */
  worst?: number;
  /** SPEC-LEVELS-BY-COMBINATION R5: the worst graded written mark (articulation, dynamics, hairpins, accents) as a
   *  multiple of its limit, when the drill grades its marks (goal.marks); read by the sight verdict. */
  marksSev?: number;
  /** The onset SD limit (ms) this take was graded against (tier / band / slow-tempo rules): the marks' window reads it
   *  (noteMarks markWin), so the staff and the verdict judge the time by the same number. */
  sdLim?: number;
  /** Levels 0-3: the wider limit the take was graded on instead (verdict/levelLimits.ts; read through sdLimOf). */
  sdRoom?: number;
  /** A timing factor (onset SD, one onset far off, IOI evenness, hands together) missed its limit (severity > 1). */
  timingFail?: true;
  /** Owner 2026-12-06 (L-143): the take ran steadily ahead of the click (− ms over the take) or fell behind it (+ ms);
   *  `only`: every note right and no other fault — it is said as rushing / dragging and the tempo holds (noTempoPenalty). */
  drift?: { ms: number; dir: 'rush' | 'drag'; only: boolean };
  /** Owner 2026-12-20: a dotted / reverse-dotted item played at another long:short ratio (about 2:1 for 3:1: a swing). `ratio`
   *  / `target` are the second onset's share of the pair (touch.ts measureDotted); `only`: graded again with the pairs as
   *  played, the take is clean or almost — not clean (the pass rules are frozen), no tempo penalty (noTempoPenalty), the
   *  line names the ratio instead of "early". `line` / `aim`: the measured ratio against 3:1. */
  ratio?: { ratio: number; target: number; only: boolean; line: { en: string; he: string }; aim: { en: string; he: string } };
  /** An item in straight eighths whose off-beats were all late by a swing's ratio, and nothing else kept the take from clean (graded again
   *  as swung it is better): the line says so in place of "late" (played review 2026-12-24). The verdict is the straight item's. */
  swung?: { ratio: number; /** Graded as swung it is clean: the swing was its only fault (the tempo holds, tempo/step.ts). */ only: boolean; line: { en: string; he: string }; aim: { en: string; he: string } };
  /** Display only (takeSpots.ts, owner 2026-12-05): the take's first fault named — "Bar 2, E♭: you played G♭ instead of G". Set by the screen after grading; never read by the grade. */
  mistake?: { en: string; he: string };
  /** Display only (takeSpots spotWhy, SPEC-VOICING-ENGINE §8.2): the Why? sheet's lines for the first voicing fault — the
   *  voicing by type and degree, the rule, the fix. Set by the screen with `mistake`; never read by the grade. */
  mistakeWhy?: WhyLine[];
  /** Pedalling drills (MIDI CC64): changes done right / total; per change (MEASUREMENT-AUDIT B5) for the marks. */
  pedal?: { ok: number; total: number; pass: boolean; perChange?: { beat: number; ok: boolean; why?: string }[] };
  /** MEASUREMENT-AUDIT: the touch report (dynamics shape, fingers, lengths, drift, swing, chords, pedal). */
  touch?: TouchReport;
  /** SPEC-VARIATIONS v2 §5.1: one verdict per axis of a variation take's combination (axisGrade.ts). */
  axes?: import('./axisGrade').AxisVerdict[];
  /** A plain MIDI take's on-beat placement (drills/placement.ts tfBaseline): the next time-feel take's baseline. */
  beatPlace?: { b: number; sd: number; n: number; valid: boolean; bpm: number };
  /** MEASUREMENT-AUDIT B3: the velocity spread was graded (a dynamics goal, a MIDI take) — only then it feeds the item. */
  vsdGraded?: boolean;
  /** Free-choice drills (goal.bass.rules, A5): per-slot labels and the worst bar for the "Why?" line. */
  rules?: TakeRules;
  /** Written transcription (ear L7): notes written right / total. */
  written?: { ok: number; total: number };
  /** Drums (drumAnalyze.ts): per-limb timing, wrong voices, dynamics, hat, landing. */
  drum?: DrumMetrics;
  /** SPEC-DIAGNOSTIC-FEEDBACK §3.1: the take's diagnosis (Phase 1a: shadow only — set by the call site, read by nothing). */
  diag?: import('../diagnose').Diagnosis;
  /** The prog engine (progAnalyze.ts): tempo-ratio checks, unison lock, the road-map report. */
  prog?: import('./progAnalyze').ProgMetrics;
  /** Voice leading (voiceLeadAnalyze.ts): the voicing chosen at each chord and its grade. */
  vl?: import('./voiceLeadAnalyze').VLReport;
  /** Phrases by ear (phraseGrade.ts): notes found, of those in time, the blended score (= accuracy) and the played tempo ÷ the call's. */
  phrase?: { pitchAcc: number; rhythmAcc: number; score: number; tempo: number };
  /** Progressions by ear (harmonyGrade.ts): per chord root / colour / bass, partial credit, the one-line verdict. */
  harmony?: import('./harmonyGrade').HarmonyReport;
  /** SPEC-SCALE-SWITCHING §5.4: the switch measure of a drill with `switches` (switchMeasure.ts). */
  switch?: SwitchMetrics;
}

/** What a drum take measured (DRUMS_CURRICULUM §3.6). */
export interface DrumMetrics {
  /** Per limb: mean signed offset (+ = late), SD, notes matched / expected. */
  limbs: { limb: Limb; mean: number | null; sd: number | null; n: number; of: number }[];
  /** Per voice: mean offset and notes matched / expected (for the one-line feedback). */
  voices: { voice: DrumVoice; mean: number | null; n: number; of: number }[];
  /** Hits inside the window / expected notes. */
  hitRate: number;
  /** Hits on another voice where a note was due (share of expected notes). */
  wrongVoice: number;
  /** Extra hits (no note due). */
  extra: number;
  /** The tier's window (ms) used for this take. */
  windowMs: number;
  velCv: number | null;
  balance: number | null;
  levels: number | null;
  accentGap: number | null;
  tapCv: number | null;
  accentPos: number | null;
  ghost: number | null;
  ratio: number | null;
  /** Open-hat steps played open, closed steps played closed (shares). */
  hatOpen: number | null;
  hatClosed: number | null;
  /** Landing offsets after each fill (ms, null = no crash / kick there). */
  landing: (number | null)[];
  /** Mean offset in the silent click bars. */
  gapMean: number | null;
  /** Flams / drags in spec (share), the flam gap mean and SD (ms). */
  flam?: number | null;
  flamGap?: number | null;
  flamSd?: number | null;
  /** Swing: median skip-note place in the beat and its SD. */
  swing?: number | null;
  swingSd?: number | null;
  /** The rules missed (ids), for the "Why?" expander. */
  missed: string[];
  /** Acoustic kit by microphone: share of the matched notes whose drum was not told apart (absent otherwise). */
  unsure?: number;
  /** Linear grooves: coincidences (two limbs together where one note is written) as a share of the hits. */
  coincide?: number | null;
  /** Polyrhythm: |played lane ratio ÷ written − 1|. */
  polyErr?: number | null;
  /** Songs: per section (play order) the share on time and the median velocity; fill zones played; arc ratios. */
  song?: { sections: { name: string; hit: number; vel: number | null; /** Played ÷ written tempo (> 1 = rushing). */ tempo?: number }[]; fills: number | null; arc: (number | null)[] };
  /** Metric modulation: per tempo change, played ratio ÷ written − 1 (> 0 = the new tempo too fast; 9 = not measured). */
  modErr?: number[];
  /** Swell zones: R² of the velocity line and its rise over the zone (share of the soft → loud span, signed by the zone's direction). */
  swell?: { r2: number | null; rise: number | null }[];
  /** Pocket: share of the pocket notes within ±tol of their target, and their mean offset from the grid (ms). */
  pocket?: number | null;
  pocketMean?: number | null;
  /** Endurance: SD rise last third ÷ first third − 1, and the played ÷ written tempo over the take. */
  endure?: { rise: number | null; tempo: number | null };
  /** Double pedal: odd / even velocity gap (share of the mean) and the gaps' CV. */
  alt?: { vel: number | null; cv: number | null };
  /** Improvised zones: hits played in each. */
  impro?: number[];
  /** The buzz roll: share of the strokes that buzzed (≥ goal.buzz.min bounces). */
  buzz?: number | null;
  /** Crash chokes: grabbed in time / asked; measured false = the kit sent no choke at all. */
  choke?: { ok: number; of: number; measured: boolean };
  /** Foot splashes played as splashes / written; measured false = the kit sent no splash note and no CC4. */
  splash?: { ok: number; of: number; measured: boolean };
}

/** Progress of one item (synced, small). */
export interface ItemState {
  itemId: string;
  /** SPEC-REHARM v2 §5 (k-rbr items): the cycle's stage (1 note / cell, 2 phrase rubato, 3 whole rubato, 4 tempo) and the
   *  rubato stage's piece-coach plan for its tune (rbrCycle.ts; dropped at the stage's clean run). Absent = S1. */
  rbrStage?: 0 | 1 | 2 | 3 | 4;
  rbrPlan?: import('./rbrCycle').RbCycleFields['rbrPlan'];
  family: FamilyId;
  key: number;
  hands: 'R' | 'L' | 'RL';
  /** Highest tempo (♩) of a clean take. */
  cleanBpm: number;
  /** Today's goal tempo. */
  goalBpm: number;
  /** Clean takes in a row at the goal. */
  streak: number;
  /** Failed sets in a row. */
  fails: number;
  /** §9.2a: the day and the tempo (♩) of those failed takes — a new day or another tempo starts the count over (the run
   *  semantics of tempoRule nextMissRun). */
  failsAt?: { day: string; bpm: number };
  /** The lowest tempo (♩) of a counted miss with no clean take over it since (ladder.ts): the learner was taken down from
   *  there, so a clean tempo under it is where they are, not only a lower bound (tempo/firstTempo.ts). Absent = none. */
  missedAt?: number;
  /** Smoothed metrics. */
  ewma: { cv: number; sd: number; vsd: number; hands: number; acc: number; /** MEASUREMENT-AUDIT G8: control score 0..1 (touch goals only). */ ctl?: number };
  takes: number;
  last: string;
  /** Tempo history (date, clean bpm) for the trends. `kind`: a warm-up or lead-in point (a day with no working take) —
   *  no evidence of the tempo reached (achievement.ts reads only unmarked points). */
  history: { at: string; bpm: number; cv: number; kind?: 'warm' | 'lead' }[];
  // ---- 0.64 level pass (BASS_AUDIT A4); absent on older items ----
  /** The level's target tempo for this item (♩); the ladder's goal stops here ("level tempo reached"). */
  targetBpm?: number;
  /** Clean takes that count toward the level (at or above the goal, never after "Slower"): time and tempo, newest last. */
  passLog?: { at: string; bpm: number; /** Owner 2026-12-23: comped under the line (TakeMetrics.comped): no pass of Improvisation (credit.ts entryCounts). */ comped?: true; /** SPEC-SPIRAL-PRACTICE §4.1: the take was cold (and clean). */ cold?: true; /** Owner Q44/Q46 (2026-12-06): the take was the item's measuring take (warmUp.ts) and clean. */ meas?: true; /** L-149 follow-up: the first qualifying take after a break, warmed up by one take of the item at this ♩ (ladder.ts passCold). */ wu?: number; /** SPEC-AREA-MEASURE §5 (absent = full click, no lens, MIDI, no band): the click heard, a touch lens, the input, a band take. Only full-click, lens-free, non-band entries count toward a rank pass (credit.ts entryCounts). */ click?: import('../credit').ClickKind; lens?: string; src?: 'midi' | 'mic'; band?: true }[];
  /** SPEC-SOLO-PIANO v0.6 §10.2 item 3: takes at a counting tempo whose LH components were clean on their own (whatever
   *  the whole take's verdict): the also-records of STEP_ALSO read them (alsoEvidence.ts). Newest last, capped. */
  partLog?: {
    at: string;
    bpm: number;
    bass?: true;
    chord?: true;
    /** SPEC-LH-COMP-AXIS §4 (red team H1): the comping rung (or stage-form voicing) an improvisation stage take served
     *  (StageGoal.lh.v): the entry then credits the rung's record `also:<sub>:lhcomp-<rung>:<tier>` (one source across
     *  stages and keys), never the step's. Absent: a legacy or non-rung entry (the per-step record, as before). */
    rung?: string;
  }[];
  /** The times of the rubato stage takes (free time, quarters: rubato.ts withStageTake), newest last, capped. They stay out
   *  of `takeLog` (its sessions drive the cold rule); the key round counts them as takes of a visit (practice/keyRound.ts),
   *  as the coach's visit does. */
  stageLog?: { at: string; /** The take was clean (kept since 2026-12-24). */ c?: true }[];
  /** Owner rule 2026-12-18 (notesShown.ts): takes of a step played from chord symbols with Show notes on — practice only, kept here (when, verdict, tempo) and read by nothing that credits. */
  notesLog?: { at: string; v: string; bpm?: number }[];
  // ---- Owner Q42/Q44/Q46 (2026-12-06) the measuring take (warmUp.ts; absent on items not played since 0.192) ----
  /** Last time's finishing tempo: the tempo (♩) of the item's last clean working take, and its local day. */
  endBpm?: { day: string; bpm: number; /** Owner 2026-12-09 (sessions): the take's time — the measuring take is due in a later session. */ at?: string };
  /** The last measuring take (whatever its verdict): one per item and local day. */
  measAt?: string;
  /** The first measuring take: from it on the item passes by measuring takes (ladder.ts itemPass). */
  measSince?: string;
  /** The first time a finishing tempo was kept (endBpm): from then on the item is under the measuring rule — takes from
   *  that time never pass it by the older rule (they had passed it the day after it reached its target, unmeasured). */
  endFrom?: string;
  // ---- SPEC-SPIRAL-PRACTICE §4 cold takes (absent on items never played since 0.174) ----
  /** The last qualifying take (pulsed, full click, not a challenge, probe, coordination-stage, warm-up or "Slower" take). */
  lastQual?: string;
  /** The last cold take: the first qualifying take ≥ 1 h after the one before, with no warm-up on the item that day. */
  coldAt?: string;
  /** The cold takes, newest last (at most 60): tempo, clean, and the ms since the previous qualifying take. */
  cold?: { at: string; bpm: number; clean: boolean; gap: number | null; /** The item's activeMs after this take (learner-rate cold gain: the minutes between two cold takes). */ ms?: number; /** An independent check (measureSession.ts independentCheck) — decided when written. */ ind?: boolean; /** SKILLS-FIX §1.7 (H13): the take's three-way verdict (absent before it). */ v?: Verdict; /** SKILLS-FIX §1.6: the announced round this take was a counted take of (TakeOpts.round). */ rid?: string }[];
  /** 2026-12-09, the cold record (ladder.ts coldRecord): the day's checks that are not cold by §4.1 — the first take after
   *  one light warm-up (`wu`: the warm-up's ♩) or the measuring take (`meas`) — whatever their verdict. */
  checks?: { at: string; bpm: number; clean: boolean; wu?: number; meas?: true; /** As `cold[].ind`. */ ind?: boolean; /** As `cold[].v`. */ v?: Verdict; /** As `cold[].rid`. */ rid?: string }[];
  /** The first qualifying take recorded under the cold rule: pass-log entries before it are cold-eligible (legacy). */
  coldSince?: string;
  /** The day (YYYY-MM-DD, as itemPass counts days) of the first clean take at ≥ 95 % of the target. */
  firstTargetDay?: string;
  /** Owner 2026-12-09 (sessions, not days): the time of that take — "a later session" counts from its session. */
  firstTargetAt?: string;
  /** Owner 2026-12-09: every take of the item (any kind, misses too) — its time and the active ms it added; newest last,
   *  at most 300. Sessions are derived from these times on read (measureSession.ts; never stored, so merges stay right). */
  takeLog?: { at: string; ms?: number; /** the practice session so far (measureSession.ts TakeStamp) */ r?: number; rms?: number; /** AUDIT-BY-EAR G3: a by-ear take's hearings of the call (TakeMetrics.hearings) */ h?: number; /** AUDIT-BY-EAR G1: its fresh-call salt (DrillSpec.salt) */ sd?: string; /** B3b: a salted take met fresh (page-sight / ear-fresh): clean 1 / not 0 — one fresh attempt per salt (readingRank.ts) */ fc?: 0 | 1; /** its ♩ */ fb?: number; /** its credited reading tier (readingTier.ts) */ fr?: number; /** earChunks.ts: the notes of the by-ear call the take played … */ ck?: number; /** … and whether it was clean (1) or not (0) */ ko?: 0 | 1 }[];
  /** Owner 2026-12-08 retention across keys: when another key of this exercise in the same fingering group passed by
   *  the normal rule (exerciseGroup.ts; a take time since 2026-12-09, a local day on older states). From then one session
   *  of clean takes at target, its cold take clean, passes the item (ladder.ts). */
  retainFrom?: string;
  /** The last warm-up take on the item (a warm-up that day makes no take of it cold). */
  warmAt?: string;
  /** The warm-up takes on the item since its last qualifying take that day (one light one keeps the next take cold for the pass). */
  warmN?: number;
  /** The fastest of those warm-up takes (♩). */
  warmBpm?: number;
  /** 0.88 rubato first (rubato.ts): clean free-time and quarter-note takes; absent on items played before. */
  rubato?: { free: number; quarters: number; skipped?: boolean };
  // ---- BUILD-PLAN-2026-11 phase 1: the take's channel and active time (absent on older items) ----
  /** Takes per channel (itemStatus.ts Channel): count, clean count, best clean tempo. */
  /** B11 (improvisation constraints, variationAxes.ts): a constraint item's marks per constraint, [kept takes, measured
   *  takes] — the selector's "weakest" evidence; never a pass rule. */
  con?: Record<string, [number, number]>;
  /** SPEC-VARIATIONS v2 §5.1 / SPEC-LEVELS-BY-COMBINATION §6A.4 (a combination item, `:x-` id): per axis value (expr.ts
   *  exprMark) the load-weighted [met, measured] of its takes — the selector's pooled share; never a pass rule. */
  ax?: Record<string, [number, number]>;
  /** §6A.4: the interaction residual the combination's misses under load left (the load model's learned cost). */
  axRes?: number;
  channels?: Partial<Record<'page-sight' | 'page-known' | 'ear-fresh' | 'ear-known' | 'unaided' | 'symbol' | 'diagram', { n: number; clean: number; best: number; /** SPEC-BADGES §1.1: set once, when `clean` first reaches 1 (merged earliest). */ at?: string; /** SPEC-REPERTOIRE-READING §3.1: the first take on this channel — when, its verdict and tempo (set once, merged earliest): a fresh reading attempt's day for the READING_PASS test. */ t0?: string; c0?: boolean; b0?: number; /** SPEC-REPERTOIRE-READING §3.3 (P5): the excerpt's reading tier and the credited R of that first take (measure/readingTier.ts); absent on older takes (the level's tier stands in). */ tr?: number; r0?: number }>>;
  /** SPEC-PRESENTATION-MODES §3.1: the newest takes' presentation modes (MODE_LOG, newest last): pickMode's evidence. */
  modeLog?: import('../presentationMode').ModeLogEntry[];
  /** Active milliseconds played on this item (the take lengths), for time per cell. */
  activeMs?: number;
  /** Learner rate (mastery/rateEvents.ts, 2026-12-08): clean working takes so far, counted only on an item first played
   *  since then, until acquisition; then the takes it took (SPIRAL D1: 2 clean working takes) and that day. */
  acqClean?: number;
  acq?: { takes: number; day: string };
  /** BUILD-PLAN §0.2 (phase 2): the coach's limit rule fired here — "a ceiling for now" at this tempo; the matrix doesn't
   *  serve the item again before `until` (a local day, 'YYYY-MM-DD') unless the player visits it by key. */
  ceiling?: { bpm: number; until: string };
  /** SPEC-KEY-SESSION-2 §4.3: the key session's stages passed on this item (stage codes, 'A-3', 'B-6' …), kept per key
   *  with the item itself (the item id carries the key) — the next session resumes the rung at its first unpassed stage. */
  stages?: string[];
  /** SPEC-VARIATION-STEPS §2.6: the step-down returns still owed on this item, by unit (challenge.ts StepOwed). Paid at the
   *  item's first visit of the next session (coachStart reads them back), then cleared. */
  owed?: import('../challenge').StepOwed;
  /** SPEC-CLIMB-SYNC §2.4: the ceiling estimate — the lowest challenge pulse missed on this item (notes per second) and
   *  when; cleared once a clean take reaches it. */
  /** SPEC-CLIMB-SYNC §5: this device's revision of the item, set when a merge from another device changed it — a save
   *  built on an older revision is merged, never written over it. Device-local: never synced, ignored when comparing. */
  rev?: string;
  ceil?: { nps: number; at: string; /** the notes per beat of the item's own tempo (♩ × npb / 60 = nps) */ npb?: number; /** SPEC-PRACTICE-LOOP §3.6.4: the graded edge of that miss (nps; absent = the base) */ e?: number };
  // ---- SPEC-DIAGNOSTIC-FEEDBACK (Phase 1b / 1b′); absent on older items ----
  /** §5.3 sounding: the newest moment the item was sounded without a take (a void, a diagnosis's identified item). */
  lastSoundAt?: string;
  /** §6.1 the "looked" mark: a void, Show me or Listen first — the next take is never a fresh channel. */
  lookedAt?: string;
  /** R6: side-take credit — clean re-grades of a take played for another item (sibling's units). Display-only today;
   *  never read by itemPass / itemStatus, never a pass or a best. */
  sideLog?: { at: string; bpm: number; v: 'clean' }[];
  /** SPEC-SCALE-SWITCHING §4.2: sounding takes of an item with a draw table (the next take's line = draw vyN mod N).
   *  Advanced by exactly 1 per take (applyTake with `opts.vary`, or the free / quarters stage branch); merged by max.
   *  Absent = 0; never set on items without a draw table. */
  vyN?: number;
  // ---- SPEC-BADGES §1.1: set-once item dates (written by applyTake on practice takes, merged at the earliest date) ----
  /** The first clean practice take: when and at what tempo (T02's start; F02 / F04 / F05 / F11 / F12 / F14–F17 dates). */
  firstClean?: { at: string; bpm: number };
  /** SPEC-BADGES A-PM-3 step 1: the level test's takes on the item (the only field a test take writes): takes, clean
   *  ones, at sight, by ear (fresh), the best clean tempo, the last. Merged max per field, latest `at`. */
  test?: { n: number; clean: number; sight: number; fresh: number; bestBpm: number; at: string };
  /** When the item first reached its target (closed). Kept after a later `targetBpm` rise. */
  closedAt?: string;
  /** When closed and clean ≥ 1.25 × target first held (T03). */
  overAt?: string;
  /** T02 slots, indexed by T02's tiers (×1.4, ×1.8): when the item's climb first reached each. */
  climbAt?: (string | null)[];
  /** D08: when the item's lick first reached the closed status (stamped on every item of the lick and instrument). */
  lickClosedAt?: string;
}

/** The player's own drill (spec AI §12 owner request): a pattern in scale degrees, run through every key. */
export interface CustomDrill {
  id: string;
  name: string;
  /** Scale the degrees refer to. */
  scale: ScaleType;
  /** The pattern: scale degree (1 = tonic; 8 = tonic an octave up; may be negative for below), length in beats, hand; chromatic alteration −1/0/+1. */
  pattern: { deg: number; alt?: -1 | 0 | 1; dur: number; hand: Hand }[];
  /** Repeat the pattern moving up the scale by step this many times (a sequence, like Hanon), then back down. */
  sequenceSteps: number;
  hands: 'R' | 'L' | 'RL';
  createdAt: string;
  // ── v2 (drill creator 2, custom.ts). All optional: a drill without them runs exactly as before. ──
  /** Shape version: 2 = the fields below may be present. */
  v?: 2;
  /** Per-note extras, parallel to `pattern` (same index; null = none): rest, accent, staccato, guitar technique / bend. */
  marks?: ({ rest?: boolean; acc?: boolean; stac?: boolean; tech?: ExpNote['technique']; bend?: number } | null)[];
  /** Independent left-hand pattern (handsMode 'independent'), in degrees from the LH tonic an octave below. */
  lh?: CustomDrill['pattern'];
  lhMarks?: CustomDrill['marks'];
  /** How the hands play (overrides `hands` + mixed-hand patterns): one hand, both in octaves, contrary motion, or an independent LH row. */
  handsMode?: 'R' | 'L' | 'octaves' | 'contrary' | 'independent';
  /** Sequence direction (default up-and-down), step in scale steps (1 = by step, 2 = by 3rd, 3 = by 4th), octaves 1–4. */
  direction?: 'up' | 'down' | 'updown';
  step?: 1 | 2 | 3;
  octaves?: 1 | 2 | 3 | 4;
  /** Only these tonics (0–11); absent = all 12 in the player's key order. */
  keys?: number[];
  /** Minor tonality (key names / order from A). */
  minor?: boolean;
  /** A scale beyond ScaleType (overrides `scale` for the pitches; `scale` stays as a fallback for old readers). */
  mode?: 'dorian' | 'phrygian' | 'lydian' | 'locrian' | 'altered' | 'whole-tone' | 'dim-hw' | 'dim-wh' | 'harmonic-major';
  /** Start tempo (♩) and the goal tempo the ladder climbs toward. */
  startBpm?: number;
  goalBpm?: number;
  dynamics?: DynamicsGoal;
  /** What is graded (absent = evenness on, hands when two hands, dynamics when a dynamics goal is set). */
  grade?: { evenness?: boolean; hands?: boolean; dynamics?: boolean };
  /** Include in Today / the daily workout / the path (absent = yes). */
  inToday?: boolean;
  inWorkout?: boolean;
  inPath?: boolean;
  /** Guitar / bass: the pattern on the neck. Tonic on `rootString` (default 6 guitar / 4 bass), allowed strings, wide stretch. */
  instrument?: 'piano' | 'guitar' | 'bass';
  tuning?: string;
  rootString?: number;
  strings?: number[];
  stretch?: boolean;
  /** Copied from a built-in drill (its kind), for reference. */
  from?: string;
}

/** Drills settings (spec AI, owner Q2 / Q5 / Q6 / Q7). */
export interface DrillSettings {
  showFingering: boolean;
  /** The player's left-handed neck (Settings): the drill's chord boxes are mirrored (the tab stays as it is). Derived, not stored. */
  leftHanded?: boolean;
  keyOrder: KeyOrder;
  /** SPEC-PRACTICE-BY-SUBAREA §3.4 (B3): each key round's start (ms) by `<inst>:<key>` (practice/keyRound.ts) — the
   *  only stored part of the round; synced with the drills settings so a reload never loses it. */
  keyRound?: Record<string, number>;
  /** Owner 2026-12-12 (lead rotation): the exercise that led the last session in each key, by `<inst>:<key>`
   *  (practice/keyRound.ts KeyLeadMap) — the next session in the key starts with a different one. Synced like keyRound. */
  keyLead?: Record<string, { r: string; at: number; a?: string }>;
  /** Build item 6 (AUDIT-IMPROV-FINAL §5): the improvisation closers played in By key — a count and the start of the
   *  session that played the last (improv/closer.ts withCloser); every third closer is the unseen stage. Synced like keyLead. */
  keyCloser?: { n: number; at: number };
  /** @deprecated Owner 2026-11-25: practice flows on its own everywhere — the old "continuous practice" switch is ignored
   *  (devices may still carry it; drillSettingsOf strips it). */
  continuous?: string;
  /** @deprecated ignored (see `continuous`). */
  continuousAccuracy?: number;
  inPath: boolean;
  inWorkout: boolean;
  /** Key mastery (owner 2026-11-14): Today / the workout lean on weak and untried keys (absent = on). */
  focusWeakKeys?: boolean;
  /** Owner 2026-12-06 (variation.ts): the coach varies acquired items with dynamics and approach licks (absent = on). */
  variations?: boolean;
  /** Instrument of the Drills hub (default piano). */
  instrument?: 'piano' | 'guitar' | 'bass' | 'drums';
  /** Drums: notation (percussion staff) or lanes (default notation). */
  drumView?: 'staff' | 'lanes';
  /** Guitar: genre filter; 'all' or absent = every family. */
  /** Piano by microphone only (0.67, owner): levels that need MIDI (loudness, release, pedal) are hidden. */
  pianoMicOnly?: boolean;
  /** Bass (BASS_NICHE_PLAN): the track the jazz / prog families open by — jazz, prog or both (absent = both). */
  bassTrack?: 'jazz' | 'prog' | 'both';
  guitarStyle?: 'all' | 'rock' | 'blues' | 'metal' | 'pop' | 'funk' | 'country' | 'jazz' | 'classical' | 'fingerstyle' | 'flamenco' | 'reggae' | 'latin';
  /** Guitar: what the drill shows — tab, notation, or both (default tab). */
  guitarView?: 'tab' | 'staff' | 'both';
  /** Guitar: show the picking-hand strokes (↓ ↑, p i m a) under the tab instead of the fretting fingers. */
  showPicking?: boolean;
  /**
   * Guitar (GUITAR_DEEPENING §5, owner 2026-11-11): the core path is always on; these add-ons add their families and
   * levels. Absent = migrated from the old `guitarStyle` (guitar.ts guitarAddOnsOf). The bass course still reads guitarStyle.
   */
  guitarAddOns?: GuitarAddOn[];
  /** COURSE-FEEDBACK-UI slice 5: marks on the score while a take runs — always, while an item is learned (absent), never. */
  liveMarks?: 'always' | 'learning' | 'never';
}
/** Guitar add-ons (tick boxes): jazz (g-jazz, g-harris, impro 5–6, bossa / Freddie Green), flamenco, fingerstyle / classical, prog / fusion. */
export type GuitarAddOn = 'jazz' | 'flamenco' | 'fingerstyle' | 'prog';
/** A title's variant number (" · 3"): a level's own options are small; a generated excerpt's option is a seed (the
 *  Reading round and the sight dose step it by thousands), and a seed is an internal id, never shown (owner 2026-12-11). */
export const VARIANT_SHOWN_BELOW = 100;
export const variantTag = (option?: number): string => ((option ?? 0) < VARIANT_SHOWN_BELOW ? ` · ${(option ?? 0) + 1}` : '');

export const DEFAULT_DRILL_SETTINGS: DrillSettings = { showFingering: true, keyOrder: 'fifths-up', inPath: true, inWorkout: true };
