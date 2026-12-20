// The voicing engine's lines (SPEC-VOICING-ENGINE §8): case parameters for the one diagnostic catalogue
// (diagnose/lines.ts, cases vx-*) — no strings of its own beyond names — plus the Why? expander. Pure.

import { NOTE_NAMES } from '../keyNames';
import { lineFor, type Line, type LineParams, type VxDeg } from '../diagnose/lines';
import { isoLatin, LRI, PDI } from '../drills/isoLatin';
import { chordLabel } from '../drills/chartCells';
import type { WhyLine } from '../drills/types';
import { mod12, type VChord } from './chord';
import { rolesByInterval, type VCtx } from './tensions';
import type { VType } from './classify';
import type { JudgedNote, SpanDemand } from './judge';

const NOTE = NOTE_NAMES;
export const noteName = (p: number): string => NOTE[mod12(p)];
const defaultName = noteName;

/** A voicing type's display name (the Latin forms the app shows; en). */
export const VTYPE_NAME: Record<VType, string> = {
  'shell-13': 'Shell 1–3', 'shell-17': 'Shell 1–7', 'shell-137': 'Shell 1–3–7', 'shell-173': 'Shell 1–7–3', guide: 'Guide tones',
  'rootless-A': 'Rootless A', 'rootless-B': 'Rootless B', 'two-hand-A': 'Two-hand A', 'two-hand-B': 'Two-hand B',
  close: 'Close', drop2: 'Drop 2', drop3: 'Drop 3', quartal: 'Quartal', 'so-what': 'So What', sus: 'Sus',
  ust: 'Upper structure', spread: 'Spread', 'tritone-sub': 'Tritone sub', cluster: 'Cluster',
  'six-nine': '6/9', tenth: 'Tenth', locked: 'Locked hands', 'filled-octave': 'Filled octave', shared: 'Shared hands',
  bass: 'Bass', other: '',
};
/** Hebrew names (the glossary's words: שלד, בלי שורש, דרופ 2 / דרופ 3, קוורטלי). */
export const VTYPE_NAME_HE: Record<VType, string> = {
  'shell-13': 'שלד ⁨1–3⁩', 'shell-17': 'שלד ⁨1–7⁩', 'shell-137': 'שלד ⁨1–3–7⁩', 'shell-173': 'שלד ⁨1–7–3⁩', guide: 'צלילים מנחים',
  'rootless-A': 'בלי שורש A', 'rootless-B': 'בלי שורש B', 'two-hand-A': 'שתי ידיים A', 'two-hand-B': 'שתי ידיים B',
  close: 'צפוף', drop2: 'דרופ 2', drop3: 'דרופ 3', quartal: 'קוורטלי', 'so-what': 'So What', sus: 'sus',
  ust: 'מבנה עליון', spread: 'פתוח', 'tritone-sub': 'תחליף טריטון', cluster: 'אשכול',
  'six-nine': '6/9', tenth: 'דצימה', locked: 'ידיים נעולות', 'filled-octave': 'אוקטבה מלאה', shared: 'ידיים משותפות',
  bass: 'בס', other: '',
};
const nameOf = (t: VType) => ({ en: VTYPE_NAME[t], he: VTYPE_NAME_HE[t] });

/** The degree an interval names (for the avoid line: the chord tone a half step below the avoid note). */
const DEG: Record<number, VxDeg> = { 0: 'root', 3: '3rd', 4: '3rd', 5: '4th', 6: '5th', 7: '5th', 8: '5th', 9: '6th', 10: '7th', 11: '7th' };

/** The line of the first wrong note of an event (null when nothing is wrong). */
export function noteLine(notes: readonly JudgedNote[], c: VChord, sym: string, ctx: VCtx = {}, type?: VType, noteName: (p: number) => string = defaultName): LineParams | null {
  const w = notes.find((n) => n.wrong);
  if (!w) return null;
  const t = type && VTYPE_NAME[type] ? nameOf(type) : undefined;
  const note = noteName(w.pitch);
  if (w.cls === 'avoid') {
    const below = mod12(w.pitch - 1 - c.root);
    return { case: 'vx-avoid', ...(t ? { type: t } : {}), note, chord: sym, against: DEG[below] ?? '3rd' };
  }
  if (w.cls === 'contradiction') {
    const mel = (ctx.melody ?? []).map(mod12);
    const other = [...notes.map((n) => mod12(n.pitch)), ...mel].find((p) => p !== mod12(w.pitch) && Math.abs(mod12(p - c.root) - mod12(w.pitch - c.root)) === 1);
    return { case: 'vx-contradiction', note, chord: sym, with: noteName(other ?? w.pitch), melody: other !== undefined && mel.includes(other) && !notes.some((n) => mod12(n.pitch) === other) };
  }
  return { case: 'vx-outside', ...(t ? { type: t } : {}), note, chord: sym };
}

/** The line of a span demand that failed (Q5). */
export function demandLine(d: SpanDemand, bar: number, sym: string): LineParams | null {
  if (d.ok) return null;
  if (d.kind === 'thin') return { case: 'vx-thin', bar };
  return { case: 'vx-missing', bar, chord: sym, missing: d.missing.map((x) => DEG[x] ?? '3rd') };
}

/** A written role played as another type (§7.2): the line, through the catalogue. */
export const typeLine = (played: VType, intended: VType): LineParams | null => (played !== intended && VTYPE_NAME[played] && VTYPE_NAME[intended] ? { case: 'vx-type', played: nameOf(played), intended: nameOf(intended) } : null);

export const vxLine = (p: LineParams): Line => lineFor(p);

const DEG_TXT: Record<number, string> = { 0: '1', 1: '♭9', 2: '9', 3: '♭3', 4: '3', 5: '11', 6: '♯11', 7: '5', 8: '♭13', 9: '13', 10: '♭7', 11: '7' };
const degTxt = (c: VChord, p: number): string => {
  const i = mod12(p - c.root);
  if (c.family === 'dom' && i === 3) return '♯9';
  if ((c.family === 'hdim' || c.family === 'dim') && i === 6) return '♭5';
  if (c.six && i === 9) return '6';
  if (c.family === 'sus' && i === 5) return '4';
  return DEG_TXT[i];
};

/** The tension or degree a pitch names over a chord (♭9, 13, ♯11, 6 …). */
export const degreeName = (c: VChord, p: number): string => degTxt(c, p);

const FAMILY_SUFFIX: Record<VChord['family'], string> = { maj: 'maj7', dom: '7', min: 'm7', hdim: 'm7♭5', dim: '°7', sus: '7sus4', aug: '+', majAug: 'maj7♯5', minMaj: 'm(maj7)' };
/** A plain symbol for a chord shown with no chart symbol (the take review's lines): root + quality. */
export function symbolOf(c: VChord, name: (pc: number) => string = noteName): string {
  const tri = c.family === 'maj' ? '' : c.family === 'min' ? 'm' : c.family === 'dim' ? '°' : c.family === 'sus' ? 'sus4' : FAMILY_SUFFIX[c.family];
  const suf = c.six ? (c.family === 'min' ? 'm6' : '6') : c.triad ? tri : FAMILY_SUFFIX[c.family];
  return chordLabel({ root: c.root, suffix: suf, rootName: name(c.root) });
}

/**
 * The Why? expander (§8.2) for the first wrong chord: the type and its notes by degree, the rule in one sentence, and
 * the fix. Lines are short; Hebrew isolates every Latin run (no isolate holds a list).
 */
export function whyOf(pitches: readonly number[], notes: readonly JudgedNote[], c: VChord, sym: string, ctx: VCtx = {}, type?: VType, noteName: (p: number) => string = defaultName): WhyLine[] {
  const ps = [...pitches].sort((a, b) => a - b);
  const out: WhyLine[] = [];
  const t = type && VTYPE_NAME[type] ? nameOf(type) : null;
  // each degree once, low to high (a doubled root is one degree); the type, else the chord, names the voicing
  // (the degrees are separate tokens joined by ", ", outside any isolate: no isolate holds a list; a token with a sign,
  // "♭9", is its own left-to-right isolate so the sign stays in front of its number in a Hebrew line)
  const degs = [...new Set(ps.map((p) => degTxt(c, p)))];
  const name = t ? { en: t.en, he: t.he } : { en: sym, he: sym };
  const heDeg = (d: string) => (/^\d+$/.test(d) ? d : `${LRI}${d}${PDI}`);
  out.push({ en: `${name.en}: ${degs.join(', ')}`, he: `${isoLatin(name.he)}: ${degs.map(heDeg).join(', ')}`, name, degs });
  const w = notes.find((n) => n.wrong);
  if (w && w.cls === 'avoid') {
    const d = degTxt(c, w.pitch);
    out.push({ en: `The ${d} sits a half step above a chord tone: an avoid note.`, he: isoLatin(`ה־${d} חצי טון מעל צליל של האקורד: צליל שנמנעים ממנו.`) });
    const row = rolesByInterval(c, ctx);
    const fix = [6, 7, 2, 9].map((x) => mod12(c.root + x)).find((p) => row[mod12(p - c.root)] !== 'avoid' && row[mod12(p - c.root)] !== 'outside' && Math.abs(mod12(p - w.pitch)) <= 2);
    if (fix !== undefined) out.push({ en: `Use ${noteName(fix)} instead.`, he: isoLatin(`במקום זה: ${noteName(fix)}.`) });
  } else if (w && w.cls === 'outside') {
    out.push({ en: `${noteName(w.pitch)} is in no scale of ${sym}.`, he: isoLatin(`${noteName(w.pitch)} לא נמצא באף סולם של ${sym}.`) });
  } else if (w && w.cls === 'contradiction') {
    out.push({ en: 'Two versions of one degree: no chord-scale holds both.', he: 'שתי גרסאות של אותה דרגה: אין סולם אקורד שמחזיק את שתיהן.' });
  } else if (w) {
    // a written item (exact, owner 2026-12-17): a tone the chord could carry, but not in the written voicing
    out.push({ en: `${degTxt(c, w.pitch)} fits ${sym}, but this voicing is written: play its notes only.`, he: isoLatin(`${degTxt(c, w.pitch)} מתאים ל־${sym}, אבל הפריסה כתובה: מנגנים רק את הצלילים שלה.`) });
  } else {
    const colour = notes.filter((n) => n.cls === 'altered').map((n) => degTxt(c, n.pitch));
    if (colour.length) {
      const into = ctx.next ? ` into ${noteName(ctx.next.root)}${ctx.next.family === 'min' || ctx.next.family === 'hdim' ? ' minor' : ''}` : '';
      out.push({ en: `${colour.join(' ')} on ${sym}: colour${into}.`, he: isoLatin(`${colour.join(' ')} על ${sym}: צבע.`) });
    }
  }
  return out;
}
