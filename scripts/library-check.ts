// The classical library's import check (RESEARCH-CLASSICAL-PIECES §4): runs the import pipeline on one score against
// its metadata record and prints the rights check, the schema check and every transcription flag, bar by bar.
//   npm run library-check -- <score.musicxml | score.mxl | score.mid> <meta.json>
// meta.json is one LibraryMeta record (src/engine/library/schema.ts). Exit code 1 when the piece is not admitted.
// A passing check is not the end: every warning is looked at against the edition, then the piece's record joins
// src/content/classicalLibrary.ts and its file src/content/library/.

import { readFileSync } from 'node:fs';
import { importLibraryScore, reportLines } from '../src/engine/library/importScore';
import type { LibraryMeta } from '../src/engine/library/schema';
import { unzipMxl } from '../src/engine/leadsheet';

const [file, metaFile] = process.argv.slice(2);
if (!file || !metaFile) {
  console.error('usage: npm run library-check -- <score.musicxml|.mxl|.mid> <meta.json>');
  process.exit(2);
}
const meta = JSON.parse(readFileSync(metaFile, 'utf8')) as LibraryMeta;
const bytes = new Uint8Array(readFileSync(file));
const zip = bytes[0] === 0x50 && bytes[1] === 0x4b;
const src = /\.(mid|midi)$/i.test(file) ? { midi: bytes } : { xml: zip ? await unzipMxl(bytes) : new TextDecoder().decode(bytes) };
const r = importLibraryScore(src, meta);
console.log(`${meta.id} — ${meta.composer.en}: ${meta.title.en} (${meta.catalogue})`);
for (const l of reportLines(r)) console.log(l);
process.exit(r.ok ? 0 : 1);
