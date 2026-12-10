// One score file → the notation engine's Piece (SPEC-PIECE): MusicXML (.musicxml / .xml), compressed MusicXML (.mxl, a
// zip) or MIDI (.mid). Shared by My pieces and the teacher's upload, so both convert the same way.
//
// SPEC-MYSONG-IMPORT P1 (crash safety): a file from any notation app never crashes the import. Every failure is one
// Error whose message is a code the upload page words ('PDF', 'big', 'too-long', 'unreadable', 'no notes', 'slow'); caps
// on the file, the inflated MXL, bars and notes; a note the coach could not use (not finite, outside MIDI, no length) is
// dropped and counted.
// P3 (real MusicXML): the parts are listed for the part picker (the default part for the instrument is read), TAB / cue
// / ossia staves and cue notes are skipped, D.C. / D.S. / Coda / Fine are played out (score.ts playOrder), <metronome>
// and <transpose> are read, an MXL with several scores lists them (`movements`), and the read runs in a worker with a
// timeout (readScoreOffThread) so a huge file never freezes the page.

import { openMxl } from '../leadsheet';
import { parseMidi, readMusicXml, type PartInfo, type Piece } from './score';

/** The file types the picker offers. PDF is not one: there is no in-app OMR yet. */
export const SCORE_ACCEPT = '.musicxml,.xml,.mxl,.mid,.midi,application/vnd.recordare.musicxml,application/vnd.recordare.musicxml+xml,audio/midi';

/** §4.2 caps. */
export const FILE_MAX_BYTES = 20 * 1024 * 1024;
export const MAX_BARS = 1500;
export const MAX_NOTES = 30000;
/** §4.2: the read gives up after this long (in the worker). */
export const PARSE_TIMEOUT_MS = 10_000;

/** What the reader could not follow (the upload page names it in one line): a jump whose sign is missing, unusable
 *  notes. */
export type Skipped = 'jumps' | 'bad-notes';
export interface ReadOptions {
  /** Part ids to read (1 or 2: the first is the right hand / melody, the second the left hand / bass). */
  parts?: string[];
  /** The rootfile of a multi-score MXL (a movement). */
  movement?: string;
  /** The instrument the default part is chosen for. */
  instrument?: 'piano' | 'guitar';
}
export interface ScoreReport {
  piece: Piece;
  skipped: Skipped[];
  /** Notes dropped as unusable (with `bad-notes`). */
  badNotes?: number;
  /** The file's pitched parts, when there is more than one (the part picker), and the ids read. */
  parts?: PartInfo[];
  chosen?: string[];
  /** The scores of an MXL with several (movements), and the one read. */
  movements?: { path: string; title: string }[];
  movement?: string;
}

/** A score's title, cheaply (the movement list of an MXL): movement-title, else work-title. */
export function mxlTitle(xml: string): string {
  const head = xml.slice(0, 20000);
  const t = /<movement-title>([^<]*)<\/movement-title>/.exec(head)?.[1] || /<work-title>([^<]*)<\/work-title>/.exec(head)?.[1] || '';
  return t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\s+/g, ' ').trim();
}

const okNum = (x: unknown) => typeof x === 'number' && Number.isFinite(x);

/** Read a score file. Never throws anything but the coded errors above. */
export async function readScoreReport(fileName: string, bytes: Uint8Array, prepare: (p: Piece) => Piece = (p) => p, opts: ReadOptions = {}): Promise<ScoreReport> {
  const name = fileName.replace(/\.[^.]+$/, '');
  if (/\.pdf$/i.test(fileName) || (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) throw new Error('PDF');
  if (bytes.length > FILE_MAX_BYTES) throw new Error('big');
  const zip = bytes[0] === 0x50 && bytes[1] === 0x4b; // .mxl is a zip
  const midi = /\.(mid|midi)$/i.test(fileName) || (bytes[0] === 0x4d && bytes[1] === 0x54 && bytes[2] === 0x68 && bytes[3] === 0x64);
  let raw: Piece;
  let extra: Pick<ScoreReport, 'parts' | 'chosen' | 'movements' | 'movement'> = {};
  let unresolved = false;
  try {
    if (midi) raw = parseMidi(bytes, name);
    else {
      let xml: string;
      if (zip) {
        const z = await openMxl(bytes);
        const path = opts.movement && z.rootfiles.includes(opts.movement) ? opts.movement : z.rootfiles[0];
        if (z.rootfiles.length > 1) {
          const movements: { path: string; title: string }[] = [];
          for (const p of z.rootfiles) movements.push({ path: p, title: mxlTitle(await z.read(p)) || p.replace(/^.*\//, '').replace(/\.[^.]+$/, '') });
          extra = { movements, movement: path };
        }
        xml = await z.read(path);
      } else xml = new TextDecoder().decode(bytes);
      const r = readMusicXml(xml, { parts: opts.parts, instrument: opts.instrument });
      raw = r.piece;
      unresolved = !!r.unresolvedJump;
      if (r.parts.length > 1) extra = { ...extra, parts: r.parts, chosen: r.chosen };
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
  const skipped: Skipped[] = [...(unresolved ? (['jumps'] as const) : []), ...(bad ? (['bad-notes'] as const) : [])];
  return { piece, skipped, ...(bad ? { badNotes: bad } : {}), ...extra };
}

export async function readScoreFile(fileName: string, bytes: Uint8Array, prepare: (p: Piece) => Piece = (p) => p): Promise<Piece> {
  return (await readScoreReport(fileName, bytes, prepare)).piece;
}

/** The worker's messages (engine/piece/importWorker.ts). */
export type ImportRequest = { fileName: string; bytes: Uint8Array; opts: ReadOptions };
export type ImportReply = { ok: true; report: ScoreReport } | { ok: false; code: string };

/** The worker, made on demand (a test or an old browser without workers reads on the page). */
let makeWorker: (() => Worker) | null = typeof Worker !== 'undefined' ? () => new Worker(new URL('./importWorker.ts', import.meta.url), { type: 'module' }) : null;
/** Tests: replace the worker factory (null = read on the page). */
export const setImportWorker = (f: (() => Worker) | null) => {
  makeWorker = f;
};

/**
 * §4.2: the read in a Web Worker with a timeout, so a huge or hostile file never freezes the page. Past `ms` the worker
 * is stopped and the read fails with 'slow'. The bytes are copied to the worker (the caller keeps its own, to re-read
 * with another part or movement). Without a worker it reads on the page.
 */
export async function readScoreOffThread(fileName: string, bytes: Uint8Array, opts: ReadOptions = {}, ms = PARSE_TIMEOUT_MS): Promise<ScoreReport> {
  let w: Worker | null = null;
  try {
    w = makeWorker ? makeWorker() : null;
  } catch {
    w = null;
  }
  if (!w) return readScoreReport(fileName, bytes, undefined, opts);
  const worker = w;
  return new Promise<ScoreReport>((resolve, reject) => {
    const done = (f: () => void) => {
      clearTimeout(timer);
      worker.terminate();
      f();
    };
    const timer = setTimeout(() => done(() => reject(new Error('slow'))), ms);
    worker.onmessage = (e: MessageEvent<ImportReply>) => done(() => (e.data?.ok ? resolve(e.data.report) : reject(new Error(e.data?.code || 'unreadable'))));
    worker.onerror = () => done(() => reject(new Error('unreadable')));
    worker.postMessage({ fileName, bytes, opts } satisfies ImportRequest);
  });
}
