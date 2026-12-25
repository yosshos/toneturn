// What a short phrase of an exercise's name says (a leaf module: the brief and the exercise signature both read it).
import type { ExerciseSig } from './exerciseSig';

/** What a short phrase of a title or the how line says (hands, octaves, motion, note value, feel), or null. The brief
 *  says each once (coordinator 2026-12-22, level test walk: "תנועה מקבילה · 3 אוק׳ · ידיים יחד · שתי ידיים · תנועה
 *  מקבילה · 3 אוקטבות"): a title phrase the how line also says is dropped; the how line is where it lives. */
export function briefMeaning(seg: string): 'hands' | 'octaves' | 'motion' | 'per' | 'feel' | 'number' | null {
  const x = seg.trim().replace(/[.,;:]+$/, '');
  if (/^\d+$/.test(x)) return 'number';
  if (/^(?:יד ימין|יד שמאל|שתי ידיים|ידיים יחד|ידיים נפרדות|כל יד לחוד|RH|LH|HT|HS|right hand|left hand|hands together|both hands|hands separately|hands apart)$/i.test(x)) return 'hands';
  if (/^(?:\d+\s*(?:אוק['׳]?|אוקטבות|אוקטבה|oct\.?|octaves?)|אוקטבה אחת|שתי אוקטבות|one octave|two octaves)$/i.test(x)) return 'octaves';
  if (/^(?:תנועה (?:מקבילה|נגדית)|parallel(?: motion)?|contrary(?: motion)?|in contrary motion|in parallel|בהפרש (?:טרצה|סקסטה|דצימה)|a (?:3rd|6th|10th) apart|תבנית פורמולה|formula pattern)$/i.test(x)) return 'motion';
  if (/^(?:ב?(?:רבעים|שמיניות|טריולות|חצאים|שש־עשריות)|(?:in )?(?:quarters|eighths|triplets|half notes|sixteenths))$/i.test(x)) return 'per';
  if (/^(?:סווינג|ישר|שמיניות ישרות|swing|straight|straight eighths)$/i.test(x)) return 'feel';
  return null;
}

/**
 * A phrase of a title a surface may leave out because the glyphs beside it say it: the hands, the motion, the octaves.
 * It only drops words; no glyph is ever read from a title.
 */
export function sigSays(s: ExerciseSig, phrase: string): boolean {
  const m = briefMeaning(phrase.replace(/[\u2060\u2066-\u2069]/g, ''));
  return m === 'hands' ? !!s.hands : m === 'octaves' ? !!s.range : m === 'motion' ? !!s.hands?.startsWith('motion-') : false;
}
