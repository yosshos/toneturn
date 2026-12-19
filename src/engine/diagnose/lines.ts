// Diagnostic feedback §6 (docs/SPEC-DIAGNOSTIC-FEEDBACK.md): the one-line he / en catalogue. One line in two parts — what
// was played, then what this task is; en ≤ 12 words; no emoji; Latin runs isolated (FSI … PDI) in Hebrew. Pure.
// Phase 1a shows none of these lines: they go on `m.diag` and into the calibration label question only.

import { isoLatin } from '../drills/isoLatin';
import type { CaseId } from './cases';

export interface Line {
  en: string;
  he: string;
  /** Fixed spoken parts (coachPhraseList ids); from Phase 1b. */
  say?: string[];
}

type H = 'R' | 'L';
const HAND_EN: Record<H, string> = { R: 'right', L: 'left' };
const HAND_HE: Record<H, string> = { R: 'ימין', L: 'שמאל' };
const OCT_EN = ['', 'one octave', 'two octaves', 'three octaves', 'four octaves'];
const OCT_N_EN = ['', 'one', 'two', 'three', 'four'];
const OCT_HE = ['', 'אוקטבה אחת', 'שתי אוקטבות', 'שלוש אוקטבות', 'ארבע אוקטבות'];
const OCT_N_HE = ['', 'אחת', 'שתיים', 'שלוש', 'ארבע'];
const APART_EN = { third: 'a 3rd', sixth: 'a 6th', tenth: 'a 10th' } as const;
const APART_HE = { third: 'טרצה', sixth: 'סקסטה', tenth: 'דצימה' } as const;
export type Apart = keyof typeof APART_EN;
export type KindName = 'scale' | 'arpeggio' | 'thirds' | 'triads' | 'sevenths';
const KIND_EN: Record<KindName, string> = { scale: 'the scale', arpeggio: 'the arpeggio', thirds: 'the broken thirds', triads: 'the broken triads', sevenths: 'the broken 7th chords' };
const KIND_HE: Record<KindName, [string, string]> = {
  scale: ['סולם', 'הסולם'],
  arpeggio: ['ארפג׳ו', 'הארפג׳ו'],
  thirds: ['טרצות שבורות', 'הטרצות השבורות'],
  triads: ['משולשים שבורים', 'המשולשים השבורים'],
  sevenths: ['ספטאקורדים שבורים', 'הספטאקורדים השבורים'],
};
export type BlockWhat = 'thirds' | 'triads' | 'sevenths';
const BLOCK_EN: Record<BlockWhat, string> = { thirds: 'the thirds', triads: 'the triads', sevenths: 'the 7th chords' };
const BLOCK_HE: Record<BlockWhat, [string, string, string]> = {
  // the noun, "broken" and "together" in its gender
  thirds: ['טרצות', 'שבורות', 'יחד'],
  triads: ['משולשים', 'שבורים', 'יחד'],
  sevenths: ['ספטאקורדים', 'שבורים', 'יחד'],
};
const SUB_EN: Record<number, string> = { 1: 'quarters', 2: 'eighths', 3: 'triplets', 4: 'sixteenths' };
const SUB_HE: Record<number, string> = { 1: 'רבעים', 2: 'שמיניות', 3: 'טריולות', 4: 'שש־עשריות' };
const TYPE_EN: Record<string, string> = { harmonic: 'Harmonic minor', melodic: 'Melodic minor', natural: 'Natural minor', major: 'Major' };
const TYPE_HE: Record<string, string> = { harmonic: 'מינור הרמוני', melodic: 'מינור מלודי', natural: 'מינור טבעי', major: 'מז׳ור' };

/** A key as a name: "A major", "F♯ minor". */
export interface KeyRef {
  name: string;
  minor: boolean;
}
const keyEn = (k: KeyRef) => `${k.name} ${k.minor ? 'minor' : 'major'}`;
const keyHe = (k: KeyRef) => `${k.name} ${k.minor ? 'מינור' : 'מז׳ור'}`;

/** Every line's parameters (what each case needs to name). */
export type LineParams =
  | { case: 'motion'; played: 'contrary' | 'parallel' }
  | { case: 'hands-missing'; missing: H }
  | { case: 'hands-extra'; intended: H }
  | { case: 'hands-other'; played: H }
  | { case: 'octaves-fewer' | 'octaves-more'; played: number; intended: number }
  | { case: 'apart'; played: Apart | 'octave'; intended: Apart | 'octave' }
  | { case: 'key' | 'relative' | 'mode'; played: KeyRef; intended: KeyRef }
  | { case: 'scale-type'; played: string; type: string; has: string }
  | { case: 'kind'; played: KindName; intended: KindName }
  | { case: 'previous-item'; what: { en: string; he: string } }
  | { case: 'direction' }
  | { case: 'broken-block'; what: BlockWhat; played: 'broken' | 'block' }
  | { case: 'subdivision-faster' | 'subdivision-slower'; played: number; intended: number }
  | { case: 'swing'; played: 'swung' | 'straight' }
  | { case: 'beat-offset'; beats: number }
  // SPEC-VOICING-ENGINE §8.1 (the voicing engine: src/engine/voicing/lines.ts fills them)
  | { case: 'vx-avoid'; type?: VxType; note: string; chord: string; against: VxDeg }
  | { case: 'vx-outside'; type?: VxType; note: string; chord: string }
  | { case: 'vx-contradiction'; note: string; chord: string; with: string; melody: boolean }
  | { case: 'vx-missing'; bar: number; chord: string; missing: VxDeg[] }
  | { case: 'vx-thin'; bar: number }
  | { case: 'vx-type'; played: VxType; intended: VxType }
  // a written item (exact): a colour tone (available / altered) the written voicing does not have; `deg` its tension name
  | { case: 'vx-colour'; note: string; deg: string; bar?: number }
  // `bar`: where (the take review's spot line); `has`: the written hits of that bar (default one)
  | { case: 'vx-extra-hit'; beat: number; bar?: number; has?: number };

/** A voicing type's display name in both languages (SPEC-VOICING-ENGINE §8.1: the glossary's words). */
export type VxType = { en: string; he: string };
/** A chord degree named in a voicing line. */
export type VxDeg = 'root' | '3rd' | '4th' | '5th' | '6th' | '7th';
const DEG_EN: Record<VxDeg, string> = { root: 'root', '3rd': '3rd', '4th': '4th', '5th': '5th', '6th': '6th', '7th': '7th' };
const DEG_HE: Record<VxDeg, string> = { root: 'השורש', '3rd': 'הטרצה', '4th': 'הקוורטה', '5th': 'הקווינטה', '6th': 'הסקסטה', '7th': 'הספטימה' };
const DEG_HE_BARE: Record<VxDeg, string> = { root: 'שורש', '3rd': 'טרצה', '4th': 'קוורטה', '5th': 'קווינטה', '6th': 'סקסטה', '7th': 'ספטימה' };

/** Cases whose line names a value that is not recorded (a key, a pitch, the previous item): a generic spoken part. */
const GENERIC_SAY: Partial<Record<LineParams['case'], string>> = {
  key: 'That was another key.',
  relative: 'That was another key.',
  mode: 'That was another scale.',
  'scale-type': 'That was another scale.',
  'previous-item': 'You played the last exercise.',
};
/** §6.1: the line's spoken parts — fixed English sentences (each in coachPhraseList, so each is recorded); a value that is
 *  not recorded is shown only, with a generic part. Hebrew is shown, never spoken. */
export function sayOf(p: LineParams, en: string): string[] {
  const g = GENERIC_SAY[p.case];
  if (g) return [g];
  return en.split(/(?<=[.!?])\s+/).filter((x) => x.trim());
}

/** The voicing engine's cases (SPEC-VOICING-ENGINE §8.1). */
const VX_CASES: ReadonlySet<LineParams['case']> = new Set(['vx-avoid', 'vx-outside', 'vx-contradiction', 'vx-missing', 'vx-thin', 'vx-type', 'vx-colour', 'vx-extra-hit']);
/** A phase 1a line (the cases its matchers can name), with its spoken parts. */
export function lineFor(p: LineParams): Line {
  const l = lineText(p);
  // the voicing lines name values that are not recorded (notes, chords, bars): shown only, never spoken
  if (VX_CASES.has(p.case)) return { ...l, say: [] };
  return { ...l, say: sayOf(p, l.en) };
}

/** Every spoken part a line can have (the voice inventory records each one: coachPhraseList). */
export function diagSayList(): string[] {
  const H: H[] = ['R', 'L'];
  const ps: LineParams[] = [];
  for (const played of ['contrary', 'parallel'] as const) ps.push({ case: 'motion', played });
  for (const h of H) ps.push({ case: 'hands-missing', missing: h }, { case: 'hands-extra', intended: h }, { case: 'hands-other', played: h });
  for (let a = 1; a <= 4; a++) for (let b = 1; b <= 4; b++) if (a !== b) ps.push({ case: a < b ? 'octaves-fewer' : 'octaves-more', played: a, intended: b });
  const ap: (Apart | 'octave')[] = ['octave', 'third', 'sixth', 'tenth'];
  for (const a of ap) for (const b of ap) if (a !== b) ps.push({ case: 'apart', played: a, intended: b });
  const ks: KindName[] = ['scale', 'arpeggio', 'thirds', 'triads', 'sevenths'];
  for (const a of ks) for (const b of ks) if (a !== b) ps.push({ case: 'kind', played: a, intended: b });
  for (const what of ['thirds', 'triads', 'sevenths'] as const) for (const played of ['broken', 'block'] as const) ps.push({ case: 'broken-block', what, played });
  ps.push({ case: 'direction' });
  for (let a = 1; a <= 4; a++) for (let b = 1; b <= 4; b++) if (a !== b) ps.push({ case: a > b ? 'subdivision-faster' : 'subdivision-slower', played: a, intended: b });
  for (const played of ['swung', 'straight'] as const) ps.push({ case: 'swing', played });
  for (const beats of [1, -1, 0.5]) ps.push({ case: 'beat-offset', beats });
  const out = new Set<string>(Object.values(GENERIC_SAY) as string[]);
  for (const p of ps) for (const x of lineFor(p).say ?? []) out.add(x);
  return [...out];
}

function lineText(p: LineParams): Line {
  const two = (en: string, he: string): Line => ({ en, he: isoLatin(he) });
  switch (p.case) {
    case 'motion':
      return p.played === 'contrary' ? two('You played contrary motion. This one is parallel.', 'ניגנתם בתנועה נגדית. כאן — במקביל.') : two('You played in parallel. This one is contrary motion.', 'ניגנתם במקביל. כאן — בתנועה נגדית.');
    case 'hands-missing':
      return two(`The ${HAND_EN[p.missing]} hand is missing. This one is both hands.`, `חסרה יד ${HAND_HE[p.missing]}. כאן — שתי ידיים.`);
    case 'hands-extra':
      return two(`You played both hands. This one is ${HAND_EN[p.intended]} hand alone.`, `ניגנתם בשתי ידיים. כאן — יד ${HAND_HE[p.intended]} לבד.`);
    case 'hands-other': {
      const o: H = p.played === 'R' ? 'L' : 'R';
      return two(`You played the ${HAND_EN[p.played]} hand. This one is the ${HAND_EN[o]}.`, `ניגנתם ביד ${HAND_HE[p.played]}. כאן — יד ${HAND_HE[o]}.`);
    }
    case 'octaves-fewer':
    case 'octaves-more':
      return two(`You played ${OCT_EN[p.played] ?? `${p.played} octaves`}. This one is ${OCT_N_EN[p.intended] ?? p.intended}.`, `ניגנתם ${OCT_HE[p.played] ?? `${p.played} אוקטבות`}. כאן — ${OCT_N_HE[p.intended] ?? p.intended}.`);
    case 'apart':
      if (p.played === 'octave' && p.intended !== 'octave') return two(`You played in octaves. This one is ${APART_EN[p.intended]} apart.`, `ניגנתם באוקטבות. כאן — בהפרש ${APART_HE[p.intended]}.`);
      // the tie line: the hands were apart where the octave was asked (or another distance)
      return two("Your hands weren't in octaves. This one is in octaves.", 'הידיים לא היו באוקטבה. כאן — באוקטבות.');
    case 'key':
    case 'relative':
    case 'mode':
      return two(`You played ${keyEn(p.played)}. This one is ${keyEn(p.intended)}.`, `ניגנתם ב־${keyHe(p.played)}. כאן — ${keyHe(p.intended)}.`);
    case 'scale-type':
      return two(`You played ${p.played}. ${TYPE_EN[p.type] ?? p.type} has ${p.has}.`, `ניגנתם ${p.played}. ב${TYPE_HE[p.type] ?? p.type} יש ${p.has}.`);
    case 'kind':
      return two(`You played ${KIND_EN[p.played]}. This one is ${KIND_EN[p.intended]}.`, `ניגנתם ${KIND_HE[p.played][0]}. כאן — ${KIND_HE[p.intended][1]}.`);
    case 'previous-item':
      return two(`You played the last exercise (${p.what.en}).`, `ניגנתם את התרגיל הקודם (${p.what.he}).`);
    case 'direction':
      return two('You went up only. This one comes back down.', 'עליתם בלבד. כאן — עולים ויורדים.');
    case 'broken-block': {
      const [n, broken, together] = BLOCK_HE[p.what];
      return p.played === 'broken' ? two(`You played ${BLOCK_EN[p.what]} broken. This one is together.`, `ניגנתם ${n} ${broken}. כאן — ${together}.`) : two(`You played ${BLOCK_EN[p.what]} together. This one is broken.`, `ניגנתם ${n} ${together}. כאן — ${broken}.`);
    }
    case 'subdivision-faster':
    case 'subdivision-slower':
      return two(`You played ${SUB_EN[p.played]}. This one is ${SUB_EN[p.intended]}.`, `ניגנתם ${SUB_HE[p.played]}. כאן — ${SUB_HE[p.intended]}.`);
    case 'swing':
      return p.played === 'swung' ? two('You swung the eighths. This one is straight.', 'ניגנתם בסווינג. כאן — שמיניות ישרות.') : two('You played straight. This one swings.', 'ניגנתם ישר. כאן — בסווינג.');
    case 'beat-offset':
      if (Math.abs(p.beats) === 0.5) return two('You played on the off-beats. This one is on the beat.', 'ניגנתם בין הפעמות. כאן — על הפעמה.');
      return p.beats > 0 ? two('You started a beat late. The first note is on 1.', 'התחלתם פעמה מאוחר. הצליל הראשון על 1.') : two('You started a beat early. The first note is on 1.', 'התחלתם פעמה מוקדם. הצליל הראשון על 1.');
    case 'vx-avoid': {
      const [te, th] = p.type ? [`${p.type.en}. `, `${p.type.he}. `] : ['', ''];
      return two(`${te}${p.note} over ${p.chord} clashes with the ${DEG_EN[p.against]}.`, `${th}${p.note} מעל ${p.chord} מתנגש עם ${DEG_HE[p.against]}.`);
    }
    case 'vx-outside': {
      const [te, th] = p.type ? [`${p.type.en}. `, `${p.type.he}. `] : ['', ''];
      return two(`${te}${p.note} is not in ${p.chord}.`, `${th}${p.note} לא שייך ל־${p.chord}.`);
    }
    case 'vx-contradiction':
      return p.melody ? two(`${p.note} over ${p.chord} clashes with the melody's ${p.with}.`, `${p.note} מעל ${p.chord} מתנגש עם ${p.with} של המנגינה.`) : two(`${p.note} and ${p.with} over ${p.chord} clash.`, `${p.note} ו־${p.with} מעל ${p.chord} מתנגשים.`);
    case 'vx-missing': {
      const [a, b] = p.missing;
      return b ? two(`Bar ${p.bar}, ${p.chord}: no ${DEG_EN[a]} or ${DEG_EN[b]}.`, `תיבה ${p.bar}, ${p.chord}: אין ${DEG_HE_BARE[a]} ואין ${DEG_HE_BARE[b]}.`) : two(`Bar ${p.bar}, ${p.chord}: no ${DEG_EN[a]}.`, `תיבה ${p.bar}, ${p.chord}: אין ${DEG_HE_BARE[a]}.`);
    }
    case 'vx-thin':
      return two(`Bar ${p.bar}: one note. Play at least the 3rd and 7th.`, `תיבה ${p.bar}: צליל אחד. נגנו לפחות טרצה וספטימה.`);
    case 'vx-type':
      return two(`You played ${p.played.en}. This one is ${p.intended.en}.`, `ניגנתם ${p.played.he}. כאן — ${p.intended.he}.`);
    case 'vx-colour':
      return p.bar ? two(`Bar ${p.bar}: ${p.note} (${p.deg}) is colour, not in this voicing.`, `תיבה ${p.bar}: ${p.note} (${p.deg}) הוא צבע, לא בפריסה הזאת.`) : two(`${p.note} (${p.deg}) is colour, not in this voicing.`, `${p.note} (${p.deg}) הוא צבע, לא בפריסה הזאת.`);
    case 'vx-extra-hit': {
      const [we, wh] = p.bar ? [`Bar ${p.bar}: extra hit`, `תיבה ${p.bar}: מכה נוספת`] : ['Extra hit', 'מכה נוספת'];
      const [he_, hh] = !p.has || p.has === 1 ? ['This rhythm has one.', 'בקצב הזה יש אחת.'] : [`This bar has ${p.has}.`, `בתיבה הזאת יש ${p.has}.`];
      return two(`${we} on beat ${p.beat}. ${he_}`, `${wh} בפעמה ${p.beat}. ${hh}`);
    }
  }
}

/** §9.3: the calibration label question — the line's first part as a question ("You played contrary motion?"). */
export function askOf(l: Line): Line {
  const first = (s: string) => {
    const k = s.search(/[.!?](\s|$)/);
    return (k < 0 ? s : s.slice(0, k)).trim() + '?';
  };
  return { en: first(l.en), he: first(l.he) };
}

/**
 * The full §6.2 catalogue as data, with its example values (the later phases fill the values from their matchers).
 * diag-lines reads every row: en ≤ 12 words, no emoji, Latin runs isolated in Hebrew.
 */
export const CATALOGUE: readonly { case: CaseId; en: string; he: string }[] = [
  // piano technique
  { case: 'motion', en: 'You played contrary motion. This one is parallel.', he: 'ניגנתם בתנועה נגדית. כאן — במקביל.' },
  { case: 'motion', en: 'You played in parallel. This one is contrary motion.', he: 'ניגנתם במקביל. כאן — בתנועה נגדית.' },
  { case: 'hands-missing', en: 'The left hand is missing. This one is both hands.', he: 'חסרה יד שמאל. כאן — שתי ידיים.' },
  { case: 'hands-extra', en: 'You played both hands. This one is right hand alone.', he: 'ניגנתם בשתי ידיים. כאן — יד ימין לבד.' },
  { case: 'hands-other', en: 'You played the left hand. This one is the right.', he: 'ניגנתם ביד שמאל. כאן — יד ימין.' },
  { case: 'octaves-fewer', en: 'You played one octave. This one is two.', he: 'ניגנתם אוקטבה אחת. כאן — שתיים.' },
  { case: 'apart', en: 'You played in octaves. This one is a 3rd apart.', he: 'ניגנתם באוקטבות. כאן — בהפרש טרצה.' },
  { case: 'apart', en: "Your hands weren't in octaves. This one is in octaves.", he: 'הידיים לא היו באוקטבה. כאן — באוקטבות.' },
  { case: 'key', en: 'You played G major. This one is A major.', he: 'ניגנתם ב־G מז׳ור. כאן — A מז׳ור.' },
  { case: 'relative', en: 'You played F♯ minor. This one is A major.', he: 'ניגנתם ב־F♯ מינור. כאן — A מז׳ור.' },
  { case: 'mode', en: 'You played A minor. This one is A major.', he: 'ניגנתם ב־A מינור. כאן — A מז׳ור.' },
  { case: 'scale-type', en: 'You played G. Harmonic minor has G♯.', he: 'ניגנתם G. במינור הרמוני יש G♯.' },
  { case: 'kind', en: 'You played the arpeggio. This one is the scale.', he: 'ניגנתם ארפג׳ו. כאן — הסולם.' },
  { case: 'previous-item', en: 'You played the last exercise (contrary motion).', he: 'ניגנתם את התרגיל הקודם (תנועה נגדית).' },
  { case: 'direction', en: 'You went up only. This one comes back down.', he: 'עליתם בלבד. כאן — עולים ויורדים.' },
  { case: 'broken-block', en: 'You played the thirds broken. This one is together.', he: 'ניגנתם טרצות שבורות. כאן — יחד.' },
  { case: 'articulation', en: 'You played legato. This one is staccato.', he: 'ניגנתם לגאטו. כאן — סטקטו.' },
  { case: 'rhythm-variant', en: 'You played it even. This one is dotted.', he: 'ניגנתם בערכים שווים. כאן — מנוקד.' },
  // rhythm and time
  { case: 'subdivision-slower', en: 'You played triplets. This one is eighths.', he: 'ניגנתם טריולות. כאן — שמיניות.' },
  { case: 'subdivision-faster', en: 'You played sixteenths. This one is eighths.', he: 'ניגנתם שש־עשריות. כאן — שמיניות.' },
  { case: 'swing', en: 'You swung the eighths. This one is straight.', he: 'ניגנתם בסווינג. כאן — שמיניות ישרות.' },
  { case: 'swing', en: 'You played straight. This one swings.', he: 'ניגנתם ישר. כאן — בסווינג.' },
  { case: 'beat-offset', en: 'You started a beat late. The first note is on 1.', he: 'התחלתם פעמה מאוחר. הצליל הראשון על 1.' },
  { case: 'beat-offset', en: 'You played on the off-beats. This one is on the beat.', he: 'ניגנתם בין הפעמות. כאן — על הפעמה.' },
  // harmony, lines, reading, pieces
  { case: 'inversion', en: 'You played root position. This one is first inversion.', he: 'ניגנתם במצב יסודי. כאן — היפוך ראשון.' },
  { case: 'voicing', en: 'You played close position. This one is drop 2.', he: 'ניגנתם בפריסה צפופה. כאן — דרופ 2.' },
  { case: 'voicing', en: 'You played the full chord. This one is a shell.', he: 'ניגנתם אקורד מלא. כאן — שלד.' },
  { case: 'cadence-key', en: 'You played it in F. This one is in B♭.', he: 'ניגנתם ב־F. כאן — ב־B♭.' },
  { case: 'progression', en: 'You played IV–V–I. This one is ii–V–I.', he: 'ניגנתם IV–V–I. כאן — ii–V–I.' },
  { case: 'comp-pattern', en: 'You played on the beat. This one anticipates.', he: 'ניגנתם על הפעמה. כאן — מקדימים.' },
  { case: 'lick-key', en: 'You played it in the heard key. Play it in A♭.', he: 'ניגנתם בסולם ששמעתם. כאן — ב־A♭.' },
  { case: 'line-scale', en: 'You played F♯ over D–7. This one uses F.', he: 'ניגנתם F♯ מעל D–7. כאן — F.' },
  { case: 'read-octave', en: 'You read it an octave low. Count the ledger lines.', he: 'קראתם אוקטבה נמוכה מדי. ספרו את קווי העזר.' },
  { case: 'read-clef', en: 'You read it as treble clef. This one is bass clef.', he: 'קראתם במפתח סול. כאן — מפתח פה.' },
  { case: 'read-accidental', en: 'You played F. The key has F♯.', he: 'ניגנתם F. בסולם יש F♯.' },
  { case: 'section', en: 'You played bars 9–12. This chunk is bars 5–8.', he: 'ניגנתם תיבות ⁨9–12⁩. כאן — תיבות ⁨5–8⁩.' },
  // guitar, bass, voice
  { case: 'string', en: 'Right notes, other string. This one is on B.', he: 'הצלילים נכונים, מיתר אחר. כאן — מיתר B.' },
  { case: 'position', en: 'You played in position 2. This one is position 5.', he: 'ניגנתם במצב 2. כאן — מצב 5.' },
  { case: 'shape', en: 'You played the E shape. This one is the A shape.', he: 'ניגנתם בצורת E. כאן — צורת A.' },
  { case: 'bass-role', en: 'You played roots only. This one walks.', he: 'ניגנתם רק שורשים. כאן — הליכה.' },
  { case: 'sung-octave', en: 'You sang an octave low. Here the octave counts.', he: 'שרתם אוקטבה נמוכה מדי. כאן האוקטבה חשובה.' },
  { case: 'sung-interval', en: 'You sang a major 3rd. This one is a minor 3rd.', he: 'שרתם טרצה גדולה. כאן — טרצה קטנה.' },
  { case: 'sung-start', en: 'Right tune, other start. This one starts on D.', he: 'המנגינה נכונה, מצליל אחר. כאן מתחילים ב־D.' },
  // ear and theory
  { case: 'ear-concept', en: "You hear 6ths as 3rds: they're inversions.", he: 'אתם שומעים סקסטות כטרצות: הן היפוכים.' },
  { case: 'ear-concept', en: 'Major and minor swap: listen to the 3rd.', he: 'מז׳ור ומינור מתחלפים: הקשיבו לטרצה.' },
  { case: 'ear-concept', en: 'Maj7 and dom7 swap: listen to the 7th.', he: 'maj7 ו־7 מתחלפים: הקשיבו לספטימה.' },
  { case: 'ear-concept', en: 'Right interval, other direction.', he: 'המרווח נכון, הכיוון הפוך.' },
  { case: 'ear-concept', en: 'Right shape, from another degree. The first is 3.', he: 'הצורה נכונה, מדרגה אחרת. הראשון הוא 3.' },
  // drums
  { case: 'drum-voice', en: 'You played the ride. This one is on the hi-hat.', he: 'ניגנתם על הרייד. כאן — על ההיי־האט.' },
  { case: 'drum-voice', en: 'You played the hi-hat by hand. This one is the pedal.', he: 'ניגנתם היי־האט ביד. כאן — בפדל.' },
  { case: 'groove', en: 'You played a rock beat. This one is a funk beat.', he: 'ניגנתם ביט רוק. כאן — ביט פאנק.' },
  // voicing engine (SPEC-VOICING-ENGINE §8.1)
  { case: 'vx-avoid', en: 'Rootless B. F over Cmaj7 clashes with the 3rd.', he: 'בלי שורש B. F מעל Cmaj7 מתנגש עם הטרצה.' },
  { case: 'vx-outside', en: 'Drop 2. D♭ is not in Cmaj7.', he: 'דרופ 2. D♭ לא שייך ל־Cmaj7.' },
  { case: 'vx-contradiction', en: "A over G7 clashes with the melody's A♭.", he: 'A מעל G7 מתנגש עם A♭ של המנגינה.' },
  { case: 'vx-missing', en: 'Bar 3, Dm7: no 3rd or 7th.', he: 'תיבה 3, Dm7: אין טרצה ואין ספטימה.' },
  { case: 'vx-thin', en: 'Bar 3: one note. Play at least the 3rd and 7th.', he: 'תיבה 3: צליל אחד. נגנו לפחות טרצה וספטימה.' },
  { case: 'vx-type', en: 'You played Rootless B. This one is Rootless A.', he: 'ניגנתם בלי שורש B. כאן — בלי שורש A.' },
  { case: 'vx-colour', en: 'Bar 2: A (13) is colour, not in this voicing.', he: 'תיבה 2: A (13) הוא צבע, לא בפריסה הזאת.' },
  { case: 'vx-extra-hit', en: 'Extra hit on beat 3. This rhythm has one.', he: 'מכה נוספת בפעמה 3. בקצב הזה יש אחת.' },
].map((r) => ({ ...r, case: r.case as CaseId, he: isoLatin(r.he) }));
