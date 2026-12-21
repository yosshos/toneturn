// SPEC-HAND-BALANCE §1 (B0): the piano's hand-form rule as data. Every symmetric technique kind of the piano's Drills is
// taught in the right hand, the left hand and hands together (R, L, RL); the exceptions E1–E6 below, each with its
// reason, are the only ones. tests/handForms.test.ts reads this list over the whole catalogue (catalog()), so a new kind
// either has its three forms or names its exception here. Piano data only: the instrument seam (LimbPairProfile, B4)
// comes later, and no shared code reads this module.

/** A hand form of a drill item (DrillSpec.hands; a part item of a two-hand item counts as its hand). */
export type HandForm = 'R' | 'L' | 'RL';

/** One family of the symmetric technique scope, or some of its kinds (§1.1 rule 2). */
export interface HandFormScope {
  family: string;
  /** Only these kinds of the family (absent = every kind). */
  kinds?: readonly string[];
  /** Every kind of the family but these. */
  except?: readonly string[];
}

/**
 * §1.1 rule 2: the symmetric technique scope (target R + L + RL). A kind the catalogue already teaches in each hand (a
 * plain R item and a plain L item) joins it too: the catalogue's own judgement that the kind is symmetric.
 */
export const PIANO_TECH_SCOPE: readonly HandFormScope[] = [
  { family: 'scales' },
  { family: 'arpeggios' },
  { family: 'fingers' },
  { family: 'k-modes' },
  { family: 'k-switch' },
  { family: 'k-keylick' },
  { family: 'k-first' },
  { family: 'advanced' },
  { family: 'control', kinds: ['five', 'voicing', 'art-group', 'reading', 'scale'] },
  { family: 'k-indep', kinds: ['ind-hold', 'ind-voices'] },
  { family: 'jazz', kinds: ['jscale', 'scale', 'digital'] },
];

/** How a kind outside the scope is placed in an exception by its forms (no name needed): see `HandFormException.shape`. */
export type HandFormShape =
  /** taught in the left hand and never in the right alone (L, or L and RL) */
  | 'lh-role'
  /** taught in the right hand and never in the left alone (R, or R and RL) */
  | 'rh-role'
  /** hands together only, or with one-hand part items (part.ts) of the two-hand item */
  | 'two-hand';

export interface HandFormException {
  id: 'E1' | 'E2' | 'E3' | 'E4' | 'E5' | 'E6';
  /** What the exception is (SPEC-HAND-BALANCE §1.4). */
  title: string;
  /** Why the forms it waives are not required. */
  reason: string;
  /** The forms not required of its kinds. */
  waives: readonly HandForm[];
  /** Kinds by `family:kind` (spec family, as itemIdOf writes it). */
  kinds?: readonly string[];
  /** Whole families. */
  families?: readonly string[];
  /** Kinds outside the technique scope placed by their forms. */
  shape?: HandFormShape;
}

/** E1–E6 (SPEC-HAND-BALANCE §1.3, §1.4; owner 2026-12-21: defaults Q2 and Q3 approved). */
export const PIANO_HAND_EXCEPTIONS: readonly HandFormException[] = [
  {
    id: 'E1',
    title: 'Left-hand roles',
    reason: 'Bass register, stride, walking bass, boogie and pop LH patterns, LH comping and the LH cadence library: the skill is the left hand\'s role in the style, not a finger pattern; no method teaches it in the right hand.',
    waives: ['R', 'RL'],
    shape: 'lh-role',
  },
  {
    id: 'E2',
    title: 'Right-hand roles',
    reason: 'Bebop and Harris lines, phrases, lick vocabulary, RH block-chord melody: the improvised line is the right hand\'s role over LH comping. A left-hand form is optional (owner Q2, 2026-12-21): only where the catalogue already has one.',
    waives: ['L', 'RL'],
    shape: 'rh-role',
  },
  {
    id: 'E2',
    title: 'Lines already taught in each hand',
    reason: 'Jazz lines (Harris scale outlines, context lines, vocabulary) are the right hand\'s role; their left-hand forms are technique extras, so hands together would only double the line (owner Q2, 2026-12-21: optional).',
    waives: ['RL'],
    kinds: [
      'harris:h2-dominant',
      'harris:h3-triads',
      'harris:h5-pivots',
      'harris:h6-approach',
      'harris:h11-arp-scale',
      'harris:h14-rules',
      'harris:h16-chains',
      'harris:h17-chromatic',
      'k-ctx:cx-bro-all',
      'k-ctx:cx-backdoor',
      'k-ctx:cx-tune',
      'k-ctx:cx-trane',
      'k-ctx:cx-intro',
      'k-harrisline:hl-chrom',
      'k-vocab:v-time',
    ],
  },
  {
    id: 'E3',
    title: 'Two-hand textures',
    reason: 'Chorale cadences, solo textures, two-hand comping, reharmonisation, tunes, independence, polyrhythm, balance, pedalling, grand-staff reading: the skill is the coordination of two different parts; a one-hand form is the hands-separate study of one part (part.ts), not a skill of its own.',
    waives: ['R', 'L'],
    shape: 'two-hand',
  },
  {
    id: 'E3',
    title: 'Two-hand kinds inside the technique families',
    reason: 'The first pieces (hands together by definition) and polyrhythm (two different rhythms, one in each hand).',
    waives: ['R', 'L'],
    kinds: ['k-first:kf-tog', 'k-first:kf-piece', 'k-first:kf-pop', 'advanced:polyrhythm'],
  },
  {
    id: 'E3',
    title: 'Orientation steps whose hands-together form is its own kind',
    reason: 'Black-key groups, five-finger positions, first reading and block chords from symbols are taught in each hand; hands together is the separate kinds "Hands separately, then together" (kf-tog) and pop accompaniment (kf-pop).',
    waives: ['RL'],
    kinds: ['k-first:kf-black', 'k-first:kf-pos', 'k-first:kf-read', 'k-first:kf-block'],
  },
  {
    id: 'E3',
    title: 'Reading figures whose hands-together form is its own kind',
    reason: 'One-hand reading figures; reading with both hands is the separate two-hand kinds (melody over held notes or a moving bass, LH chords, minor keys).',
    waives: ['RL'],
    kinds: ['k-read:kr-five', 'k-read:kr-five8', 'k-read:kr-shift', 'k-read:kr-acc'],
  },
  {
    id: 'E3',
    title: 'Montuno and comp cells whose hands-together form is its own kind',
    reason: 'An RH comp figure taught in each hand (the LH form is SOLO §1.5); the two hands together is the separate montuno kinds (mt-hands, cc-hands).',
    waives: ['RL'],
    kinds: ['k-montuno:mt-ponch', 'k-montuno:mt-broken', 'k-montuno:mt-songo', 'k-montuno:cc-beats', 'k-montuno:cc-oct'],
  },
  {
    id: 'E3',
    title: 'Key exercises whose hands-together form is its own kind',
    reason: 'Broken octaves, register leaps and the gig ending are taught in each hand; their two-hand versions are separate kinds (kx-leaphold, the gig tune\'s two-hand sections).',
    waives: ['RL'],
    kinds: ['k-keyx:kx-boct', 'k-keyx:kx-leap', 'k-gig:gg-end'],
  },
  {
    id: 'E4',
    title: 'One-hand figures',
    reason: 'Trills, ornaments, tremolo, rotation, repeated chords and notes, held notes, an inner voice brought out, one-hand independence: the figure trains one hand\'s fingers; hands together would only double it and adds no coordination the hands-together Hanon and scale kinds do not train (owner Q3, 2026-12-21).',
    waives: ['RL'],
    kinds: [
      'fingers:held',
      'fingers:trill',
      'fingers:repeated',
      'fingers:ornament',
      'fingers:rep-chords',
      'fingers:rotation',
      'fingers:tremolo',
      'control:voicing',
      'k-indep:ind-hold',
      'k-indep:ind-voices',
    ],
  },
  {
    id: 'E5',
    title: 'Ear',
    reason: 'The hand only answers; the skill is hearing.',
    waives: ['R', 'L', 'RL'],
    families: ['k-ear'],
  },
  {
    id: 'E6',
    title: 'Hand over hand',
    reason: 'Both hands by definition; each hand already crosses inside the item, so the mirror is built in.',
    waives: ['R', 'L'],
    kinds: ['arpeggios:arp-hoh'],
  },
];
