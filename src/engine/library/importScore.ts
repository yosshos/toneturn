// The library's import pipeline (RESEARCH-CLASSICAL-PIECES §4): a MusicXML file (or a Standard MIDI File) + its
// metadata record → the piece coach's model (both hands, bars, dynamics, articulation, pedal, fingering slots), the
// transcription checks and the rights check, in one report. A file is admitted to the library only when the report is
// ok (no error-level issue, a valid rights record and schema); warnings go to the human check against the edition.
// Used by scripts/library-check.ts and the library tests. Pure.

import { guitarParts } from '../piece/instrument';
import { parseMidi, parseMusicXml, type Piece } from '../piece/score';
import { metaErrors, rightsCheck, type LibraryMeta, type RightsCheck } from './schema';
import { checkPiece, checkVoiceFill, errorsOf, type ScoreIssue } from './validate';
import { countNoun } from '../plural';

export interface ImportReport {
  piece: Piece | null;
  issues: ScoreIssue[];
  rights: RightsCheck;
  meta: string[];
  ok: boolean;
  /** The parser's own error (not a score). */
  error?: string;
}

/** Import one library score: `xml` (MusicXML text, an .mxl already unzipped) or `midi` (file bytes). */
export function importLibraryScore(src: { xml: string } | { midi: Uint8Array }, meta: LibraryMeta, year?: number): ImportReport {
  const rights = rightsCheck(meta, year);
  const metaE = metaErrors(meta);
  let piece: Piece | null = null;
  let issues: ScoreIssue[] = [];
  try {
    piece = 'xml' in src ? parseMusicXml(src.xml) : parseMidi(src.midi, meta.title.en);
    // the record names the piece (the file's own title / composer lines vary by edition)
    piece = { ...piece, title: meta.title.en, composer: meta.composer.en, ...(meta.tempo ? { tempo: meta.tempo } : {}) };
    // a guitar piece is checked in its own parts (melody / bass from the voices), as the coach will hold it
    if (meta.instrument === 'guitar') piece = guitarParts(piece);
    issues = [...checkPiece(piece, meta.level, meta.instrument), ...('xml' in src ? checkVoiceFill(src.xml) : [])];
  } catch (e) {
    return { piece: null, issues, rights, meta: metaE, ok: false, error: (e as Error).message };
  }
  return { piece, issues, rights, meta: metaE, ok: rights.ok && metaE.length === 0 && errorsOf(issues).length === 0 };
}

/** The report as plain lines (the check script prints them). */
export function reportLines(r: ImportReport): string[] {
  const out: string[] = [];
  if (r.error) out.push(`ERROR  the file could not be read: ${r.error}`);
  for (const e of r.rights.errors) out.push(`ERROR  rights: ${e}`);
  for (const e of r.meta) out.push(`ERROR  metadata: ${e}`);
  for (const i of r.issues) out.push(`${i.severity === 'error' ? 'ERROR' : 'warn '}  bar ${i.bar}${i.hand ? ` ${i.hand}H` : ''}  ${i.code}: ${i.detail}`);
  if (r.piece) out.push(`${r.ok ? 'OK' : 'NOT ADMITTED'}  ${countNoun(r.piece.bars.length, 'bars', 'en')}, ${r.piece.notes.length} notes, pedal spans ${r.piece.pedal?.length ?? 0}, fingered notes ${r.piece.notes.filter((n) => n.finger).length}`);
  return out;
}
