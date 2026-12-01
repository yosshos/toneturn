// The real-recording regression corpus (docs/CORPUS-RECORDING-GUIDE.md): every case under tests/corpus/<instrument>/<case>/
// runs through the app's own mic graders offline. An active case that FAILs, or an invalid case folder, fails this
// test; "known-fail" cases are reported but never break CI. Report: test-results/corpus-report.{json,md}.
//
//   npx vitest run tests/corpus.test.ts

import { describe, expect, it } from 'vitest';
import { findCases, reportText, runCorpus, writeReport, type CorpusReport } from './corpus/runner';
import { decodeWav, encodeWav, resample } from './corpus/wav';
import { parseChord, parseNote, validateExpected, validateMeta } from './corpus/schema';
import { matchOnsets } from './corpus/graders';

describe('recording corpus: harness pieces', () => {
  it('WAV: 16-bit and float round-trip, stereo, 24-bit, extensible header, odd chunks', () => {
    const a = new Float32Array([0, 0.5, -0.5, 0.25, -1]);
    const b = new Float32Array([0.1, -0.1, 0.2, -0.2, 0.3]);
    const p = decodeWav(encodeWav([a, b], 16000, 'pcm16'));
    expect(p.channels).toBe(2);
    expect(p.sampleRate).toBe(16000);
    expect(Math.abs(p.data[0][1] - 0.5)).toBeLessThan(1e-4);
    expect(Math.abs(p.data[1][4] - 0.3)).toBeLessThan(1e-4);
    const f = decodeWav(encodeWav([a], 48000, 'float32'));
    expect(f.format).toBe('float');
    expect(f.data[0][3]).toBeCloseTo(0.25, 6);
    // 24-bit PCM in a WAVE_FORMAT_EXTENSIBLE header, with an odd-sized LIST chunk before the data.
    const samples = [0x400000, -0x400000];
    const fmt = new Uint8Array(40);
    const dv = new DataView(fmt.buffer);
    dv.setUint16(0, 0xfffe, true);
    dv.setUint16(2, 1, true);
    dv.setUint32(4, 44100, true);
    dv.setUint32(8, 44100 * 3, true);
    dv.setUint16(12, 3, true);
    dv.setUint16(14, 24, true);
    dv.setUint16(16, 22, true);
    dv.setUint16(24, 1, true); // sub-format PCM
    const list = new Uint8Array([0x4c, 0x49, 0x53, 0x54, 3, 0, 0, 0, 1, 2, 3, 0]);
    const data = new Uint8Array(6);
    samples.forEach((s, i) => {
      const u = s < 0 ? s + 0x1000000 : s;
      data[i * 3] = u & 255;
      data[i * 3 + 1] = (u >> 8) & 255;
      data[i * 3 + 2] = (u >> 16) & 255;
    });
    const chunk = (id: string, body: Uint8Array) => {
      const h = new Uint8Array(8);
      [...id].forEach((c, i) => (h[i] = c.charCodeAt(0)));
      new DataView(h.buffer).setUint32(4, body.length, true);
      return [h, body];
    };
    const parts = [...chunk('fmt ', fmt), list, ...chunk('data', data)];
    const len = 12 + parts.reduce((s, x) => s + x.length, 0);
    const file = new Uint8Array(len);
    file.set([0x52, 0x49, 0x46, 0x46], 0);
    new DataView(file.buffer).setUint32(4, len - 8, true);
    file.set([0x57, 0x41, 0x56, 0x45], 8);
    let o = 12;
    for (const x of parts) {
      file.set(x, o);
      o += x.length;
    }
    const w = decodeWav(file);
    expect(w.bitsPerSample).toBe(24);
    expect(w.data[0][0]).toBeCloseTo(0.5, 6);
    expect(w.data[0][1]).toBeCloseTo(-0.5, 6);
    expect(() => decodeWav(new TextEncoder().encode('ftypM4A not a wav file'))).toThrow(/not a RIFF\/WAVE/);
  });

  it('resampling keeps a tone at its pitch and level', () => {
    const sr = 16000;
    const x = new Float32Array(sr / 2).map((_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / sr));
    const y = resample(x, sr, 48000);
    expect(y.length).toBe(24000);
    let cross = 0;
    for (let i = 2400; i < 21600; i++) if (y[i - 1] < 0 && y[i] >= 0) cross++;
    expect(cross / 0.4).toBeGreaterThan(437);
    expect(cross / 0.4).toBeLessThan(443);
    expect(Math.max(...y.subarray(2400, 21600))).toBeGreaterThan(0.48);
  });

  it('schema: names, chords and clear validation errors', () => {
    expect(parseNote('C4')).toBe(60);
    expect(parseNote('F#3')).toBe(54);
    expect(parseNote('B♭2')).toBe(46);
    expect(parseChord('Am7')).toEqual({ root: 9, quality: 'm7' });
    expect(parseChord('C/E')).toEqual({ root: 0, quality: 'M', bass: 4 });
    expect(parseChord('Bbmaj7')).toEqual({ root: 10, quality: 'maj7' });
    expect(parseChord('H7')).toBeNull();
    expect(() => validateExpected({ kind: 'voice', notes: [{ note: 'X9', startMs: 5, endMs: 1 }] }, 'voice/bad')).toThrow(/notes\[0\]\.note[\s\S]*startMs < endMs/);
    expect(() => validateExpected({ kind: 'guitar-chord', chord: 'C', status: 'known-fail' }, 'g')).toThrow(/reason/);
    expect(() => validateMeta({ instrument: 'voice', device: 'x', mic: 'y', room: 'quiet', player: 'Jane Doe', date: '2026-1-1', consent: {} }, 'm')).toThrow(/player[\s\S]*date[\s\S]*consent/);
  });

  it('onset matching: nearest within tolerance, misses and extras', () => {
    const m = matchOnsets([100, 600, 1100], [110, 590, 615, 1300], 30);
    expect(m.pairs).toEqual([
      [100, 110],
      [600, 590],
    ]);
    expect(m.missed).toEqual([1100]);
    expect(m.extra).toEqual([615, 1300]);
  });
});

describe('recording corpus: every case', () => {
  let report: CorpusReport | null = null;
  it('finds the cases (at least the synthetic placeholders)', () => {
    expect(findCases().length).toBeGreaterThanOrEqual(1);
  });
  it('no active case fails, no case folder is invalid', () => {
    report = runCorpus();
    const out = writeReport(report);
    console.log(`${reportText(report)}\nReport: ${out.md}`);
    const bad = report.cases.filter((c) => c.verdict === 'FAIL' || c.verdict === 'INVALID');
    expect(bad.map((c) => `${c.verdict} ${c.id}\n    ${c.lines.filter((l) => c.verdict === 'INVALID' || l.startsWith('✗')).join('\n    ')}`)).toEqual([]);
  }, 120_000);
});
