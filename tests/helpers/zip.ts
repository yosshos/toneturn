// A minimal zip writer for tests (deflate entries): an .mxl built from files in memory.
import { deflateRawSync } from 'node:zlib';

const enc = (s: string) => new TextEncoder().encode(s);

export function zipFiles(entries: { name: string; data: Uint8Array | string }[]): Uint8Array {
  const files = entries.map((e) => {
    const raw = typeof e.data === 'string' ? enc(e.data) : e.data;
    return { name: e.name, raw, comp: deflateRawSync(raw) };
  });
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
