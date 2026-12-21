// Hebrew titles: every Latin run (a key, a chord symbol, a dynamic mark — "C", "D♭", "mf") wrapped in Unicode isolates
// (FSI … PDI), the plain-text form of <bdi>. A leaf module (no imports): the coach phrases and the diagnosis lines read
// it while drills/generate.ts is still loading (an import cycle), so it must never sit behind that module.
export const FSI = '⁨';
export const PDI = '⁩';
/** LEFT-TO-RIGHT ISOLATE: a run that reads left to right whatever the line around it (closed by PDI). */
export const LRI = '⁦';
/**
 * A tempo as text — the one formatter for a ♩ with its number inside a line ("♩92"; `form` " = " gives "♩ = 92", " " gives "♩ 92"). Hebrew: one
 * left-to-right isolate, so the note stays in front of its number. In a right-to-left line the bare "♩92" put the neutral ♩
 * on the Hebrew side and showed "92♩" (the challenge chip, 2026-12-10), and "♩ = 92" showed "92 = ♩". The tempo bar's
 * <bdi dir="ltr">♩92</bdi> is the same isolation as markup.
 */
export const tempoMark = (bpm: number, lang: 'en' | 'he', form: '' | ' ' | ' = ' = ''): string => {
  const t = `♩${form}${Math.round(bpm)}`;
  return lang === 'he' ? `${LRI}${t}${PDI}` : t;
};
/**
 * Every BARE tempo in a Hebrew string ("♩92", "♩ = 92", "♩ 92"; "1 ♩ 2" stays: a symbol and a count) as one left-to-right isolate (tempoMark's form), the catch-all
 * behind <BidiText>: a tempo that reached the screen without its isolate showed "92♩" (the neutral ♩ took the Hebrew
 * side). Tempos already inside an LRI / FSI isolate are left alone; text without Hebrew letters is not touched, unless
 * `rtl` says the page itself reads right to left (a bare "♩52" alone in a Hebrew screen's chip or value has no Hebrew letter
 * to say so, and showed "52♩" all the same). Idempotent.
 */
export const isoTempos = (he: string, rtl = false): string =>
  he.includes('♩') && (rtl || /[֐-׿]/.test(he))
    ? he
        .split(/([⁦⁨][^⁩]*⁩)/)
        .map((part, i) => (i % 2 ? part : part.replace(/(?<!\d )♩(?: ?= ?| )?(?:\d+(?:\.\d+)?|—)/g, (m) => `${LRI}${m}${PDI}`)))
        .join('')
    : he;
/** True when the page itself reads right to left (the app sets <html dir="rtl"> for Hebrew); false outside a browser. */
export const rtlPage = (): boolean => typeof document !== 'undefined' && document.documentElement?.dir === 'rtl';
/** WORD JOINER (no line break on either side) and NO-BREAK SPACE. */
const WJ = '\u2060';
const NBSP = '\u00A0';
/**
 * Every tempo isolate in a Hebrew string ("⁦♩92⁩", "⁦♩ = 92⁩") glued to the word before it, for DISPLAY: a WORD JOINER in front
 * forbids the line break at the space there (the tempo moves with its word, never alone on a line of its own: owner
 * 2026-12-14), non-breaking spaces keep "♩ = 92" whole. The engine's strings stay as they are; the screens that show a
 * coach line apply this (BidiText, DiagLine, the coach bars). Idempotent; plain text (plainText) strips the joiner.
 */
export const glueTempo = (he: string): string =>
  he.includes('♩') ? he.replace(/⁠?⁦(♩[^⁩]*)⁩/g, (_m, t: string) => `${WJ}\u2066${t.replace(/ /g, NBSP)}\u2069`) : he;
/**
 * Notation polish 2026-12-13 (the G♭ double-thirds title read "♭G מז׳ור"): in a right-to-left line the accidental after a
 * key name is a neutral character, so it took the Hebrew side and showed in front of the letter. Every key / note name
 * that carries such a sign (♭ ♯ 𝄫 𝄪 ° ø: "G♭", "F♯m", "B♭–E♭", "C°7") becomes one isolate, a whole Latin run at once
 * (so "E♭ A♭" keeps its order); runs already isolated are left alone, and runs without such a sign ("ii–V–I", "C7")
 * are not touched (their order already holds). The one helper for this: <BidiText> applies it to every Hebrew text.
 */
export const isoKeyNames = (he: string): string =>
  /[֐-׿]/.test(he)
    ? he
        .split(/([⁦⁧⁨][^⁩]*⁩)/)
        .map((part, i) => (i % 2 ? part : part.replace(/(?<![A-Za-z0-9♭♯#°ø+/])[A-Za-z][A-Za-z0-9♭♯#°ø+/𝄫𝄪]*(?:[ –](?!\d+[-–]\d)[A-Za-z0-9♭♯#][A-Za-z0-9♭♯#°ø+/𝄫𝄪]*)*/gu, (m) => (/[♭♯°ø𝄫𝄪]/u.test(m) ? `${FSI}${m}${PDI}` : m))))
        .join('')
    : he;
/**
 * Every Latin or number token of a Hebrew string ("C", "G♭", "1-7-10", "ii–V–I", "6/9", "1–4") as its own isolate, one
 * token each (a space, a comma or a "·" ends a token, so an isolate never holds a list); runs already isolated and a
 * tempo's number ("♩92", "♩ = 92": isoTempos keeps it with its note) are left alone; a left-to-right isolate that holds
 * no tempo becomes a first-strong one; a WORD JOINER after each dash / slash inside a token keeps it on one line ("ii–V–I"
 * broke after "V–" at 390 px), so <BidiText> shows it as a <bdi> too (it shows each FSI run so). Idempotent. Text
 * without Hebrew letters is not touched.
 */
export const isoTokens = (he: string): string =>
  /[֐-׿]/.test(he)
    ? he
        .replace(/⁦([^⁩♩]*)⁩/g, `${FSI}$1${PDI}`)
        .split(/([⁦⁧⁨][^⁩]*⁩)/)
        .map((part, i) => (i % 2 ? part : part.replace(/(?<![♩=] ?|[A-Za-z0-9♭♯#°ø+/–\-])[A-Za-z0-9♭♯#°ø+𝄫𝄪](?:[A-Za-z0-9♭♯#°ø+/–\-𝄫𝄪]*[A-Za-z0-9♭♯#°ø+𝄫𝄪])?/gu, (m) => `${FSI}${m.replace(/([–\-/])(?!\u2060)/g, '$1\u2060')}${PDI}`)))
        .join('')
    : he;
export const isoLatin = (he: string): string => he.replace(/[A-Za-z][A-Za-z0-9♭♯#°ø+/]*(?:(?:\.(?= [A-Z\d]))? (?!\d+[-–]\d)[A-Za-z0-9♭♯#][A-Za-z0-9♭♯#°ø+/]*)*/g, (m) => `${FSI}${m}${PDI}`);

/** Every Latin run of a Hebrew string that is not inside an isolate yet, isolated (isoLatin on the plain parts only):
 *  the drill titles' builder (a standard's title, a key, "A/B" each its own isolate, never one isolate over a "·" list).
 *  Idempotent. */
export const isoLatinRest = (he: string): string => he.split(/([⁦⁧⁨][^⁩]*⁩)/).map((p, i) => (i % 2 ? p : isoLatin(p))).join('');
/**
 * A list of Latin items in a Hebrew line ("I, V7, vii°7", "C, G, F": each item its own isolate, the separator outside them)
 * joined by a middle dot, as <KeyNames> joins keys (keyNames.tsx, owner 2026-12-16): a comma between two isolates in a
 * right-to-left line sits at the left of the item before it ("F ,G ,C"), a middle dot is the same on either side. Only a
 * comma between two item isolates (FSI runs, not a tempo's LRI) changes; a comma next to Hebrew words stays. Idempotent.
 */
export const isoListSeps = (he: string): string => he.replace(/(\u2068[^\u2069]*\u2069)[,\u060C][ \u200f\u2060]*(?=\u2068)/g, '$1 \u00b7 ');
/** A form label inside a title's parentheses, never nested: "כל הצורה (AABA)" → "כל הצורה, AABA" (English the same). */
export const flatPartHe = (he: string): string => he.replace(/\s*\(([^()]*)\)\s*$/, ', $1');

/**
 * A Hebrew title's Latin runs (a chorale's „Wachet auf, ruft uns die Stimme”, an "Op. 100") as left-to-right isolates,
 * their own quotes, commas and accented letters inside: in one RTL run the neutral quotes took the Hebrew side and landed
 * on the wrong end of the German words (2026-12-09). Pure; the text split into plain strings and isolated runs.
 */
export function latinRuns(text: string): { s: string; ltr: boolean }[] {
  const out: { s: string; ltr: boolean }[] = [];
  const re = /[„“"«‚‘(]?[A-Za-zÀ-ɏ](?:[^֐-׿]*[A-Za-zÀ-ɏ0-9.!?)])?[”"»’)]?/g;
  let at = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > at) out.push({ s: text.slice(at, m.index), ltr: false });
    out.push({ s: m[0], ltr: true });
    at = m.index! + m[0].length;
  }
  if (at < text.length) out.push({ s: text.slice(at), ltr: false });
  return out;
}
/** A piece / library title for display: in a Hebrew title every Latin run (with its quotes) is one isolate; a title
 *  without Hebrew letters is left as it is. Render it with <TitleText> (BidiText). */
export const isoTitle = (text: string): string => (/[֐-׿]/.test(text) ? latinRuns(text).map((r) => (r.ltr ? `${FSI}${r.s}${PDI}` : r.s)).join('') : text);

/** A Hebrew meta line ("4/4 · 54 BPM · 3 תיבות"): every "·"-separated part without Hebrew letters (a meter, a
 *  tempo, "54 BPM") is one isolate, so its digits never join a Latin run across the dots and scramble the order; the
 *  Latin runs inside Hebrew parts are isolated as in isoLatin. Render it with <BidiText>. */
export const isoMeta = (he: string): string =>
  he
    .split(' · ')
    .map((p) => (/[֐-׿]/.test(p) ? isoLatin(p) : p.trim() && !p.includes(FSI) ? `${FSI}${p}${PDI}` : p))
    .join(' · ');

/** Number ranges and signed amounts in Hebrew text ("65–90", "±12", "-3") stay left-to-right: an RTL paragraph
 *  otherwise flips "65–90" to "90–65". Already-isolated runs are left alone. */
export const isoRanges = (he: string): string =>
  he.replace(/(?<![⁦⁨\d])[±+\-−]?\d+(?:[.,]\d+)?(?:\s?[–\-−]\s?[±+\-−]?\d+(?:[.,]\d+)?)+%?/g, (m) => (/[–\-−]/.test(m.replace(/^[±+\-−]/, '')) ? `${LRI}${m}${PDI}` : m));

/**
 * Every number range with an EN DASH ("3–6", "2–5", "4–8.5": the dash is a neutral character, so in a right-to-left line the
 * second number came first, "3–6 דקות" read "6–3 דקות", first-run audit S1 2026-12-19) of a Hebrew string as one FSI isolate. A
 * hyphen pattern ("1-2-3-5") keeps its order bare and is left alone. Runs already isolated are left alone, so it is idempotent;
 * text without Hebrew letters is not touched. <BidiText> applies it to every text it shows.
 */
export const isoDashRanges = (he: string): string =>
  /[֐-׿]/.test(he) && /\d–\d/.test(he)
    ? he
        .split(/([⁦⁧⁨][^⁩]*⁩)/)
        .map((part, i) => (i % 2 ? part : part.replace(/(?<![\d.])\d+(?:\.\d+)?(?:–\d+(?:\.\d+)?)+(?!\d|\.\d)/g, (m) => `${FSI}${m}${PDI}`)))
        .join('')
    : he;

/** Hebrew: each run of Latin words with its dashes and digits ("ii–V–I", "drop 2", "V–I") is ONE isolate, and so is a
 *  number range with an en dash ("2–5": bare in an RTL line it read "5–2", "האנון מס׳ 2–5" 2026-12-18; a hyphen
 *  pattern "1-2-3-5" keeps its order bare) — isoLatin
 *  isolates "ii" and "V" apart, and the RTL line then reads "V–ii". Hebrew-only text is left as it is. */
/** The values a line carries in either language (a tempo "♩85", a range "20–21", a share "50%", a signed amount "+4"), each as
 *  one isolate: the session frame keeps them whole in English too (a bare "♩85" next to a Hebrew name reorders). */
export const isoValues = (text: string): string =>
  text
    .split(/([⁦⁨][^⁩]*⁩)/)
    .map((part, k) => (k % 2 ? part : part.replace(/♩\d+(?:\.\d+)?|\d+[–-]\d+|[+−]?\d+%|(?<![\w.])[+−]\d+/g, (m) => (m.startsWith('♩') ? `${LRI}${m}${PDI}` : `${FSI}${m}${PDI}`))))
    .join('');

export const isoRuns = (he: string): string =>
  he
    .split(/(\u2068[^\u2069]*\u2069)/) // a run the data already isolated (with its word joiners) stays as it is, never nested
    .map((part, k) => (k % 2 ? part : isoPlainRuns(part)))
    .join('');

// A token of a Latin run: letters, digits, signs, and a decimal point between digits ("2.5s", "0.5": the point is no
// separator, so a number with its unit stays one isolate, never "5s.2"). A catalogue designation is one run too: an
// abbreviation's period before a number or a capital ("BWV Anh. 114", "Op. 10 No. 2", "K. 331", "Hob. XVI:50", "No. III").
const RUN_TOK = '[A-Za-z0-9♭♯](?:[A-Za-z0-9♭♯#°ø+/–-]|(?<=\\d)\\.(?=\\d))*(?::[A-Za-z0-9♭♯](?:[A-Za-z0-9♭♯#°ø+/–-]|(?<=\\d)\\.(?=\\d))*)*';
const RUN_RE = new RegExp(`(?:(?<![A-Za-z0-9♭♯#°ø+/–%-])[+−](?=\\d))?${RUN_TOK}(?:(?:\\.(?= [A-Z\\d]))? ${RUN_TOK})*%?`, 'g');
const isoPlainRuns = (he: string): string =>
  he.replace(RUN_RE, (m) => (/[A-Za-z♭♯]/.test(m) || /\d–\d/.test(m) || /^[+−]|%$/.test(m) ? `${FSI}${m}${PDI}` : m));

/**
 * Hebrew: every tempo ("♩ = 77", "♩ 70+") and number range ("9–12") as a left-to-right isolate, so a right-to-left
 * sentence never reorders it ("77 = ♩", "12–9"); a screen renders each isolate as <bdi dir="ltr">. (The piece coach's
 * helper, moved here with keepRanges: the one bidi helper set, design harvest A8 2026-12-21.)
 */
export const ltrRuns = (s: string): string => s.replace(/\u2066[^\u2069]*\u2069|♩\s*=?\s*\d+\+?|\d+\s*[–-]\s*\d+/g, (m) => (m.startsWith('\u2066') ? m : `\u2066${m}\u2069`));
/** A bar range ("2–3", "29–32") never breaks at its dash: a word joiner after each dash between digits (2026-12-09:
 *  "bars 2–" / "3." on a 320 px phone). Pure. */
export const keepRanges = <T extends string | null | undefined>(t: T): T => (t ? (t.replace(/(\d)([–-])(?=\d)/g, '$1$2\u2060') as T) : t);
/** A line for the screen in either language: Hebrew gets its tempos and ranges isolated (ltrRuns), both keep ranges whole. */
export const bidiLine = (s: string, lang: 'en' | 'he'): string => keepRanges(lang === 'he' ? ltrRuns(s) : s);
