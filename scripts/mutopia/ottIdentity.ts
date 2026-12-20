// Proof for the \ottava import (scripts/mutopia/lyparse.py): regenerating a piece adds octave lines (<octave-shift>), and
// the SOUNDING notes do not move. usage: npx rolldown scripts/mutopia/ottIdentity.ts --platform node --format esm -o <x>.mjs
//   && node <x>.mjs <oldDir> <newDir> <id> [<id> ...]     (a directory holding <id>.musicxml; old = the installed files)
// For each id: the notes of both files through parseMusicXml, compared field by field with `ott` left out, the bar list
// (numbers, start, length), and the sounding-pitch sequence as one SHA-256 (midi, start, dur, hand in playing order).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseMusicXml } from '../../src/engine/piece/score';

const [oldDir, newDir, ...ids] = process.argv.slice(2);
let bad = 0;
for (const id of ids) {
  const a = parseMusicXml(readFileSync(join(oldDir, `${id}.musicxml`), 'utf8'));
  const b = parseMusicXml(readFileSync(join(newDir, `${id}.musicxml`), 'utf8'));
  const sounding = (p: typeof a) => p.notes.map((n) => [n.midi, n.start, n.dur, n.hand]);
  const hash = (p: typeof a) => createHash('sha256').update(JSON.stringify(sounding(p))).digest('hex').slice(0, 16);
  const strip = (p: typeof a) => p.notes.map((n) => JSON.stringify({ ...n, ott: undefined }));
  const sa = strip(a);
  const sb = strip(b);
  const fields = new Set<string>();
  let diff = 0;
  for (let i = 0; i < Math.max(sa.length, sb.length); i++) {
    if (sa[i] !== sb[i]) {
      diff++;
      const x = a.notes[i] as unknown as Record<string, unknown>;
      const y = b.notes[i] as unknown as Record<string, unknown>;
      for (const k of new Set([...Object.keys(x ?? {}), ...Object.keys(y ?? {})])) if (k !== 'ott' && JSON.stringify(x?.[k]) !== JSON.stringify(y?.[k])) fields.add(k);
    }
  }
  const bars = (p: typeof a) => JSON.stringify(p.bars);
  const ottNotes = b.notes.filter((n) => n.ott).length;
  const same = hash(a) === hash(b) && a.notes.length === b.notes.length;
  if (!same || bars(a) !== bars(b)) bad++;
  console.log(
    `${id}: notes ${a.notes.length}/${b.notes.length} sounding-sha ${hash(a)}/${hash(b)} ${same ? 'IDENTICAL' : 'DIFFERENT'}; bars ${a.bars.length}/${b.bars.length} ${bars(a) === bars(b) ? 'same' : 'DIFFERENT'}; ` +
      `other-field diffs ${diff}${fields.size ? ' [' + [...fields].join(',') + ']' : ''}; old ott ${a.notes.filter((n) => n.ott).length}, new ott ${ottNotes}`,
  );
}
console.log(bad ? `${bad} piece(s) differ` : 'all sounding pitches and bars identical');
process.exit(bad ? 1 : 0);
