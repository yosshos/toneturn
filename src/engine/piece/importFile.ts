// One score file → the notation engine's Piece (SPEC-PIECE): MusicXML (.musicxml / .xml), compressed MusicXML (.mxl, a
// zip) or MIDI (.mid). Shared by My pieces and the teacher's upload, so both convert the same way.

import { unzipMxl } from '../leadsheet';
import { parseMidi, parseMusicXml, type Piece } from './score';

/** The file types the picker offers. PDF is not one: there is no in-app OMR yet. */
export const SCORE_ACCEPT = '.musicxml,.xml,.mxl,.mid,.midi,application/vnd.recordare.musicxml,application/vnd.recordare.musicxml+xml,audio/midi';

export async function readScoreFile(fileName: string, bytes: Uint8Array, prepare: (p: Piece) => Piece = (p) => p): Promise<Piece> {
  const name = fileName.replace(/\.[^.]+$/, '');
  if (/\.pdf$/i.test(fileName) || (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) throw new Error('PDF');
  const zip = bytes[0] === 0x50 && bytes[1] === 0x4b; // .mxl is a zip
  const piece = prepare(/\.(mid|midi)$/i.test(fileName) ? parseMidi(bytes, name) : parseMusicXml(zip ? await unzipMxl(bytes) : new TextDecoder().decode(bytes)));
  if (piece.title === 'Untitled') piece.title = name;
  if (!piece.notes.length) throw new Error('no notes');
  return piece;
}
