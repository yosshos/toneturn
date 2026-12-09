// 2026-12-09 (the Hebrew staff at 390 px came out smaller than the English one): VexFlow 4's TextFormatter knows widths
// only for the Latin characters of its own metric tables; any other character (every Hebrew letter: "מאוחר", "מוקדם" under
// a head after a take) is measured as its widest glyph ('@'), about twice a real Hebrew letter. A Hebrew label so asked
// for far more room than it draws: the line widened (NoteStaff: `need` > the stave's end), its viewBox with it, and the
// staff, drawn at 100 % of the card, shrank — and the label was centred off its head. Here a character the tables lack is
// given its real advance width (the browser's own measure of the same font), so the language never changes the scale.

/** One glyph's text metrics, in the font's units (VexFlow's TextFormatter tables). */
export interface VfGlyphMetrics {
  x_min?: number;
  x_max?: number;
  y_min?: number;
  y_max?: number;
  ha?: number;
  leftSideBearing?: number;
  advanceWidth?: number;
}
/** A registered text font (TextFormatter.getInfo): its glyph table is the one every formatter of the family reads. */
export interface VfTextFontInfo {
  family: string;
  resolution: number;
  glyphs: Record<string, VfGlyphMetrics>;
  bold?: boolean;
  italic?: boolean;
}
/** A character's advance width in em for a family (null: unknown here). */
export type MeasureEm = (ch: string, family: string, bold: boolean, italic: boolean) => number | null;

/** When nothing can measure (tests without a canvas): a Hebrew letter's typical advance in a sans font. */
export const FALLBACK_EM = 0.6;
/** The reference for a new glyph's height (a Latin letter with an ascender and no descender, as Hebrew letters sit). */
const HEIGHT_REF = 'k';

/**
 * Give every character of `text` that `info` has no metrics for its real width (mutates `info.glyphs`, shared by every
 * formatter of the family). Characters are walked as VexFlow walks them (UTF-16 units). Returns the characters added.
 */
export function addMissingGlyphs(info: VfTextFontInfo, text: string, measure: MeasureEm): string[] {
  const added: string[] = [];
  const ref = info.glyphs[HEIGHT_REF] ?? info.glyphs.x ?? {};
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (info.glyphs[ch]) continue;
    const em = measure(ch, info.family, !!info.bold, !!info.italic);
    const w = Math.max(0, Math.round((em !== null && em > 0 ? em : FALLBACK_EM) * info.resolution));
    info.glyphs[ch] = { x_min: 0, x_max: w, y_min: ref.y_min ?? 0, y_max: ref.y_max ?? ref.ha ?? info.resolution, ha: ref.ha ?? ref.y_max ?? info.resolution, leftSideBearing: 0, advanceWidth: w };
    added.push(ch);
  }
  return added;
}

let ctx2d: CanvasRenderingContext2D | null | undefined;
/** The browser's own measure (a 2D canvas, the family with sans-serif behind it, as the SVG text falls back). */
export const canvasMeasureEm: MeasureEm = (ch, family, bold, italic) => {
  if (ctx2d === undefined) {
    try {
      // (jsdom has no canvas: its getContext only logs "not implemented")
      const dom = typeof document !== 'undefined' && !(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent));
      ctx2d = dom ? document.createElement('canvas').getContext('2d') : null;
    } catch {
      ctx2d = null;
    }
  }
  if (!ctx2d) return null;
  ctx2d.font = `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}100px ${family}, sans-serif`;
  const w = ctx2d.measureText(ch).width;
  return w > 0 ? w / 100 : null;
};

/** The part of VexFlow this needs (the loaded module's TextFormatter). */
export interface VfTextFormatterApi {
  getFontFamilies(): { family: string }[];
  getInfo(family: string): VfTextFontInfo | undefined;
}

/** Before a label is attached: every registered text font gets real widths for the label's unknown characters. */
export function measureLabelGlyphs(tf: VfTextFormatterApi, text: string, measure: MeasureEm = canvasMeasureEm): void {
  if (!text || /^[\x20-\x7e]*$/.test(text)) return;
  for (const { family } of tf.getFontFamilies()) {
    const info = tf.getInfo(family);
    if (info?.glyphs) addMissingGlyphs(info, text, measure);
  }
}
