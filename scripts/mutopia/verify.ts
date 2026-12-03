// Round trip: every generated MusicXML file through the app's own parser and the library import pipeline.
// usage: npx rolldown scripts/mutopia/verify.ts --platform node --format esm -o <scratch>/verify.mjs && node <scratch>/verify.mjs <outDir>
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseMusicXml } from '../../src/engine/piece/score';
import { importLibraryScore } from '../../src/engine/library/importScore';
import { errorsOf } from '../../src/engine/library/validate';

const dir = process.argv[2];
const frac = (s: string) => {
  const [a, b] = s.split('/').map(Number);
  return b ? a / b : a;
};
const out: Record<string, unknown> = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.musicxml'))) {
  const id = f.replace(/\.musicxml$/, '');
  const xml = readFileSync(join(dir, f), 'utf8');
  const meta = JSON.parse(readFileSync(join(dir, `${id}.meta.json`), 'utf8'));
  const exp = JSON.parse(readFileSync(join(dir, `${id}.expected.json`), 'utf8')) as [string, number, string, number][];
  const res: Record<string, unknown> = {};
  try {
    const p = parseMusicXml(xml);
    const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
    // a guitar file has one staff (expected: staff 1 for every note); the parser's middle-C split is not the score's
    const staffOf = (n: (typeof p.notes)[number]) => (meta.instrument === 'guitar' && p.oneStaff ? 1 : n.hand === 'R' ? 1 : 2);
    const got = p.notes.map((n) => [r6(n.start), n.midi, r6(n.dur), staffOf(n)] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
    const want = exp.map((e) => [r6(frac(e[0])), e[1], r6(frac(e[2])), e[3]] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
    let diff = 0;
    const first: unknown[] = [];
    const n = Math.max(got.length, want.length);
    for (let i = 0; i < n; i++) {
      const g = got[i];
      const w = want[i];
      if (!g || !w || Math.abs(g[0] - w[0]) > 1e-6 || g[1] !== w[1] || Math.abs(g[2] - w[2]) > 1e-6 || g[3] !== w[3]) {
        diff++;
        if (first.length < 4) first.push({ i, got: g, want: w });
      }
    }
    res.roundTrip = { got: got.length, want: want.length, diff, first };
    res.zeroLength = p.notes.filter((x) => !(x.dur > 0)).length;
    const r = importLibraryScore({ xml }, meta, 2026);
    res.ok = r.ok;
    res.error = r.error;
    res.rights = r.rights.errors;
    res.meta = r.meta;
    res.errors = errorsOf(r.issues).map((i) => `${i.code} bar ${i.bar}${i.hand ? ' ' + i.hand : ''}: ${i.detail}`);
    res.warns = r.issues.filter((i) => i.severity === 'warn').map((i) => `${i.code} bar ${i.bar}${i.hand ? ' ' + i.hand : ''}: ${i.detail}`);
    res.bars = r.piece?.bars.length;
    res.notes = r.piece?.notes.length;
    res.pedal = r.piece?.pedal?.length ?? 0;
    res.fingered = r.piece?.notes.filter((x) => x.finger).length;
    res.dyn = r.piece?.notes.filter((x) => x.dyn).length;
    res.hands = { R: r.piece?.notes.filter((x) => x.hand === 'R').length, L: r.piece?.notes.filter((x) => x.hand === 'L').length };
  } catch (e) {
    res.crash = (e as Error).message;
  }
  out[id] = res;
}
writeFileSync(join(dir, '_verify.json'), JSON.stringify(out, null, 1));
let pass = 0;
for (const [id, r] of Object.entries(out) as [string, any][]) {
  const good = !r.crash && r.ok && r.roundTrip?.diff === 0 && r.zeroLength === 0;
  if (good) pass++;
  else console.log('FAIL', id, JSON.stringify({ crash: r.crash, rt: r.roundTrip, errors: r.errors?.slice(0, 4), rights: r.rights, meta: r.meta }).slice(0, 600));
}
console.log(`${pass}/${Object.keys(out).length} pass`);
