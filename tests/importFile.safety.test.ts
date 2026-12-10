// SPEC-MYSONG-IMPORT P1, MusicXML crash safety (A2, A3, A9, A32 in part): a file from anywhere never crashes the import.
// Every failure is one coded Error the upload page words; caps on the file, the inflated MXL, bars and notes; unusable
// notes are dropped and counted; what the reader does not follow yet (parts past two, TAB, D.C./D.S./Coda, cue notes)
// is named, never silently wrong. The rest of the hardening (part picker, TAB / cue skips, jumps) is P3
// (tests/importFile.real.test.ts); here P3 only changes what is named.
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { FILE_MAX_BYTES, readScoreReport } from '../src/engine/piece/importFile';
import { skippedLine } from '../src/ui/ScoreUpload';

const MINUET = readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8');
const enc = (s: string) => new TextEncoder().encode(s);
const codeOf = async (p: Promise<unknown>) => p.then(() => 'ok', (e: Error) => e.message);

/** A one-file zip (deflate), as a .mxl. */
function zipOf(name: string, data: Uint8Array, container?: string): Uint8Array {
  const files: { name: string; raw: Uint8Array; comp: Uint8Array }[] = [];
  if (container) files.push({ name: 'META-INF/container.xml', raw: enc(container), comp: deflateRawSync(enc(container)) });
  files.push({ name, raw: data, comp: deflateRawSync(data) });
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let off = 0;
  for (const f of files) {
    const nb = enc(f.name);
    const local = new Uint8Array(30 + nb.length);
    const dv = new DataView(local.buffer);
    dv.setUint32(0, 0x04034b50, true);
    dv.setUint16(8, 8, true);
    dv.setUint32(18, f.comp.length, true);
    dv.setUint32(22, f.raw.length, true);
    dv.setUint16(26, nb.length, true);
    local.set(nb, 30);
    const cd = new Uint8Array(46 + nb.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(10, 8, true);
    cv.setUint32(20, f.comp.length, true);
    cv.setUint32(24, f.raw.length, true);
    cv.setUint16(28, nb.length, true);
    cv.setUint32(42, off, true);
    cd.set(nb, 46);
    chunks.push(local, f.comp);
    central.push(cd);
    off += local.length + f.comp.length;
  }
  const cdSize = central.reduce((a, c) => a + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, off, true);
  const all = [...chunks, ...central, end];
  const out = new Uint8Array(all.reduce((a, c) => a + c.length, 0));
  let at = 0;
  for (const c of all) (out.set(c, at), (at += c.length));
  return out;
}

describe('MusicXML import never crashes (SPEC-MYSONG-IMPORT P1)', () => {
  it('a real file reads, with nothing skipped', async () => {
    const r = await readScoreReport('minuet.musicxml', enc(MINUET));
    expect(r.piece.notes.length).toBeGreaterThan(50);
    expect(r.skipped).toEqual([]);
  });

  it('corrupted files give one coded error, never a crash (A9)', async () => {
    expect(await codeOf(readScoreReport('cut.musicxml', enc(MINUET.slice(0, MINUET.length / 2))))).toMatch(/^(unreadable|no notes|ok)$/);
    expect(await codeOf(readScoreReport('noise.mxl', new Uint8Array([0x50, 0x4b, 3, 4, ...Array.from({ length: 200 }, (_, i) => (i * 37) % 256)])))).toBe('unreadable');
    expect(await codeOf(readScoreReport('noise.musicxml', new Uint8Array(Array.from({ length: 500 }, (_, i) => (i * 91) % 256))))).toBe('unreadable');
    expect(await codeOf(readScoreReport('bad.mid', new Uint8Array([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 2, 1, 0xe0, 0x4d, 0x54, 0x72, 0x6b, 0xff, 0xff, 0xff, 0xff, 0x90])))).toMatch(/^(unreadable|no notes)$/);
    expect(await codeOf(readScoreReport('timewise.musicxml', enc('<score-timewise><measure number="1"/></score-timewise>')))).toBe('unreadable');
    expect(await codeOf(readScoreReport('empty.xml', new Uint8Array()))).toBe('unreadable');
  });

  it('a file over 20 MB is refused before it is read (A2)', async () => {
    const big = new Uint8Array(FILE_MAX_BYTES + 1);
    expect(await codeOf(readScoreReport('huge.musicxml', big))).toBe('big');
  });

  it('a zip bomb stops at the inflate cap (A3)', async () => {
    const bomb = zipOf('score.xml', new Uint8Array(61 * 1024 * 1024).fill(0x20));
    expect(bomb.length).toBeLessThan(200_000);
    expect(await codeOf(readScoreReport('bomb.mxl', bomb))).toBe('big');
  }, 30_000);

  it('an MXL whose container points outside the archive is refused (A32)', async () => {
    const c = (p: string) => `<container><rootfiles><rootfile full-path="${p}"/></rootfiles></container>`;
    expect(await codeOf(readScoreReport('up.mxl', zipOf('score.xml', enc(MINUET), c('../score.xml'))))).toBe('unreadable');
    expect(await codeOf(readScoreReport('abs.mxl', zipOf('score.xml', enc(MINUET), c('/etc/score.xml'))))).toBe('unreadable');
    // the real container works
    expect(await codeOf(readScoreReport('ok.mxl', zipOf('score.xml', enc(MINUET), c('score.xml'))))).toBe('ok');
  });

  it('an entity in the file is not expanded (no billion laughs)', async () => {
    const lol = `<?xml version="1.0"?><!DOCTYPE lolz [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;">]>`;
    const t0 = Date.now();
    const r = await codeOf(readScoreReport('lol.musicxml', enc(lol + MINUET.replace(/^<\?xml[^>]*>/, '').replace('<work-title>', '<work-title>&lol2;'))));
    expect(r).toMatch(/^(ok|unreadable)$/);
    expect(Date.now() - t0).toBeLessThan(5000);
  });

  it('more than 1,500 bars: "too long" (the bar picker is P3)', async () => {
    const m = /<measure\b[\s\S]*?<\/measure>/.exec(MINUET.slice(MINUET.indexOf('<measure', MINUET.indexOf('<measure') + 1)))![0];
    const many = MINUET.replace(/<\/part>/, `${Array.from({ length: 1600 }, () => m).join('')}</part>`);
    expect(await codeOf(readScoreReport('long.musicxml', enc(many)))).toBe('too-long');
  });

  it('P3: what P1 named as not read yet is read now; only a jump with no sign to land on is named', async () => {
    const note = (st: string, extra = '') => `<note>${extra}<pitch><step>${st}</step><octave>4</octave></pitch><duration>1</duration></note>`;
    const x = `<score-partwise><part-list><score-part id="P1"><part-name>Flute</part-name></score-part></part-list>
      <part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>2</beats><beat-type>4</beat-type></time></attributes>${note('C')}${note('D', '<cue/>')}</measure>
      <measure number="2">${note('E')}${note('F')}<direction><sound dalsegno="segno"/></direction></measure></part></score-partwise>`;
    const r = await readScoreReport('ds.musicxml', enc(x));
    // the cue note is skipped (its time kept), the D.S. with no segno is played as written and named
    expect(r.piece.notes.map((n) => n.midi)).toEqual([60, 64, 65]);
    expect(r.piece.bars.map((b) => b.number)).toEqual(['1', '2']);
    expect(r.skipped).toEqual(['jumps']);
    expect(skippedLine(r, 'en')).toBe('a D.S. or To Coda with no sign to jump to (played as written)');
    expect(skippedLine(r, 'he')).toContain('D.S.');
    expect((await readScoreReport('minuet.musicxml', enc(MINUET))).skipped).toEqual([]);
  });

  it('unusable notes are dropped and counted, never passed to the coach', async () => {
    const r = await readScoreReport('minuet.musicxml', enc(MINUET), (p) => ({ ...p, notes: [...p.notes, { ...p.notes[0], midi: NaN }, { ...p.notes[0], dur: 0 }, { ...p.notes[0], bar: 9999 }] }));
    expect(r.skipped).toContain('bad-notes');
    expect(r.badNotes).toBe(3);
    expect(r.piece.notes.every((n) => Number.isFinite(n.midi) && n.dur > 0)).toBe(true);
  });
});
