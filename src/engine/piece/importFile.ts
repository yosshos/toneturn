// One score file → the notation engine's Piece (SPEC-PIECE): MusicXML (.musicxml / .xml), compressed MusicXML (.mxl, a
// zip) or MIDI (.mid). Shared by My pieces and the teacher's upload, so both convert the same way.
//
// SPEC-MYSONG-IMPORT P1 (crash safety): a file from any notation app never crashes the import. Every failure is one
// Error whose message is a code the upload page words ('PDF', 'big', 'too-long', 'unreadable', 'no notes'); caps on the
// file, the inflated MXL, bars and notes; a note the coach could not use (not finite, outside MIDI, no length) is dropped
// and counted; and what the reader does not follow yet is named (`skipped`): parts past the first two, a TAB staff,
// D.C. / D.S. / Coda jumps, cue notes. Reading those properly is P3 (part picker, TAB / cue skips, jumps).

import { unzipMxl } from '../leadsheet';
import { parseMidi, parseMusicXml, type Piece } from './score';

/** The file types the picker offers. PDF is not one: there is no in-app OMR yet. */
export const SCORE_ACCEPT = '.musicxml,.xml,.mxl,.mid,.midi,application/vnd.recordare.musicxml,application/vnd.recordare.musicxml+xml,audio/midi';

/** §4.2 caps. */
export const FILE_MAX_BYTES = 20 * 1024 * 1024;
export const MAX_BARS = 1500;
export const MAX_NOTES = 30000;

/** What the reader left out or did not follow (the upload page names it in one line). */
export type Skipped = 'parts' | 'tab' | 'jumps' | 'cue' | 'bad-notes';
export interface ScoreReport {
  piece: Piece;
  skipped: Skipped[];
  /** Parts in the file past the two read (with `parts`). */
  extraParts?: number;
  /** Notes dropped as unusable (with `bad-notes`). */
  badNotes?: number;
}

/** What a MusicXML text holds that the reader does not follow yet. Pure. */
export function xmlSkipped(xml: string): Pick<ScoreReport, 'skipped' | 'extraParts'> {
  const skipped: Skipped[] = [];
  const parts = (xml.match(/<score-part\b/g) ?? []).length;
  if (parts > 2) skipped.push('parts');
  if (/<sign>\s*TAB\s*<\/sign>/i.test(xml)) skipped.push('tab');
  if (/<sound\b[^>]*\b(dacapo|dalsegno|tocoda|fine)\s*=/i.test(xml) || /<(segno|coda)\s*\/?>/i.test(xml)) skipped.push('jumps');
  if (/<cue\s*\/>/i.test(xml)) skipped.push('cue');
  return parts > 2 ? { skipped, extraParts: parts - 2 } : { skipped };
}

const okNum = (x: unknown) => typeof x === 'number' && Number.isFinite(x);

/** Read a score file. Never throws anything but the coded errors above. */
export async function readScoreReport(fileName: string, bytes: Uint8Array, prepare: (p: Piece) => Piece = (p) => p): Promise<ScoreReport> {
  const name = fileName.replace(/\.[^.]+$/, '');
  if (/\.pdf$/i.test(fileName) || (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) throw new Error('PDF');
  if (bytes.length > FILE_MAX_BYTES) throw new Error('big');
  const zip = bytes[0] === 0x50 && bytes[1] === 0x4b; // .mxl is a zip
  const midi = /\.(mid|midi)$/i.test(fileName) || (bytes[0] === 0x4d && bytes[1] === 0x54 && bytes[2] === 0x68 && bytes[3] === 0x64);
  let raw: Piece;
  let found: Pick<ScoreReport, 'skipped' | 'extraParts'> = { skipped: [] };
  try {
    if (midi) raw = parseMidi(bytes, name);
    else {
      const xml = zip ? await unzipMxl(bytes) : new TextDecoder().decode(bytes);
      found = xmlSkipped(xml);
      raw = parseMusicXml(xml);
    }
    raw = prepare(raw);
  } catch (e) {
    throw new Error((e as Error)?.message === 'too large' ? 'big' : 'unreadable');
  }
  if (!raw || !Array.isArray(raw.bars) || !Array.isArray(raw.notes)) throw new Error('unreadable');
  if (raw.bars.length > MAX_BARS || raw.notes.length > MAX_NOTES) throw new Error('too-long');
  const nb = raw.bars.length;
  const notes = raw.notes.filter((n) => n && okNum(n.midi) && n.midi >= 0 && n.midi <= 127 && okNum(n.start) && n.start >= 0 && okNum(n.dur) && n.dur > 0 && Number.isInteger(n.bar) && n.bar >= 0 && n.bar < nb);
  const bad = raw.notes.length - notes.length;
  const piece: Piece = { ...raw, notes, ...(okNum(raw.tempo) && raw.tempo! > 0 ? {} : { tempo: undefined }), fifths: okNum(raw.fifths) ? Math.max(-7, Math.min(7, Math.round(raw.fifths))) : 0 };
  if (piece.tempo === undefined) delete piece.tempo;
  if (!piece.title || piece.title === 'Untitled') piece.title = name;
  if (!piece.notes.length) throw new Error('no notes');
  const skipped = [...found.skipped, ...(bad ? (['bad-notes'] as const) : [])];
  return { piece, skipped, ...(found.extraParts ? { extraParts: found.extraParts } : {}), ...(bad ? { badNotes: bad } : {}) };
}

export async function readScoreFile(fileName: string, bytes: Uint8Array, prepare: (p: Piece) => Piece = (p) => p): Promise<Piece> {
  return (await readScoreReport(fileName, bytes, prepare)).piece;
}
