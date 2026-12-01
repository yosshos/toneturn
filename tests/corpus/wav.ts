// A small pure WAV (RIFF / WAVE) decoder and encoder for the recording corpus. No dependencies.
// Reads PCM 8 / 16 / 24 / 32-bit integer and IEEE float 32 / 64-bit, plain or WAVE_FORMAT_EXTENSIBLE, any channel
// count; chunks other than fmt / data are skipped (odd-sized chunks are padded per RIFF).

export interface DecodedWav {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  format: 'pcm' | 'float';
  /** One Float32Array per channel, −1..1. */
  data: Float32Array[];
  durationSec: number;
}

export class WavError extends Error {}

const tag = (b: Uint8Array, o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);

export function decodeWav(bytes: Uint8Array): DecodedWav {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 12 || tag(bytes, 0) !== 'RIFF' || tag(bytes, 8) !== 'WAVE') {
    const head = bytes.length >= 12 ? `${tag(bytes, 0)}…${tag(bytes, 8)}` : `${bytes.length} bytes`;
    throw new WavError(`not a RIFF/WAVE file (header ${JSON.stringify(head)}); export WAV, not M4A / MP3 / CAF`);
  }
  let fmt: { code: number; channels: number; rate: number; bits: number; align: number } | null = null;
  let data: { off: number; len: number } | null = null;
  let o = 12;
  while (o + 8 <= bytes.length) {
    const id = tag(bytes, o);
    const size = dv.getUint32(o + 4, true);
    const body = o + 8;
    if (id === 'fmt ') {
      if (size < 16) throw new WavError('fmt chunk too short');
      let code = dv.getUint16(body, true);
      const channels = dv.getUint16(body + 2, true);
      const rate = dv.getUint32(body + 4, true);
      const align = dv.getUint16(body + 12, true);
      const bits = dv.getUint16(body + 14, true);
      // WAVE_FORMAT_EXTENSIBLE: the real format is the first two bytes of the sub-format GUID.
      if (code === 0xfffe && size >= 40) code = dv.getUint16(body + 24, true);
      fmt = { code, channels, rate, bits, align };
    } else if (id === 'data') {
      // Some recorders write 0 or 0xFFFFFFFF while streaming: take the rest of the file.
      const len = size === 0 || size === 0xffffffff || body + size > bytes.length ? bytes.length - body : size;
      data = { off: body, len };
    }
    o = body + size + (size & 1);
    if (data && fmt) break;
  }
  if (!fmt) throw new WavError('no fmt chunk');
  if (!data) throw new WavError('no data chunk');
  const { code, channels, rate, bits } = fmt;
  if (channels < 1) throw new WavError('zero channels');
  const isFloat = code === 3;
  if (code !== 1 && code !== 3) throw new WavError(`unsupported WAV format code ${code} (only PCM = 1 and IEEE float = 3; re-export as 16-bit PCM)`);
  if (isFloat ? bits !== 32 && bits !== 64 : ![8, 16, 24, 32].includes(bits)) throw new WavError(`unsupported ${isFloat ? 'float' : 'PCM'} bit depth ${bits}`);
  const bps = bits / 8;
  const frameBytes = fmt.align || bps * channels;
  const n = Math.floor(data.len / frameBytes);
  const out = Array.from({ length: channels }, () => new Float32Array(n));
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < channels; c++) {
      const p = data.off + i * frameBytes + c * bps;
      let v: number;
      if (isFloat) v = bits === 32 ? dv.getFloat32(p, true) : dv.getFloat64(p, true);
      else if (bits === 8) v = (bytes[p] - 128) / 128;
      else if (bits === 16) v = dv.getInt16(p, true) / 32768;
      else if (bits === 24) {
        let x = bytes[p] | (bytes[p + 1] << 8) | (bytes[p + 2] << 16);
        if (x & 0x800000) x -= 0x1000000;
        v = x / 8388608;
      } else v = dv.getInt32(p, true) / 2147483648;
      out[c][i] = v;
    }
  }
  return { sampleRate: rate, channels, bitsPerSample: bits, format: isFloat ? 'float' : 'pcm', data: out, durationSec: n / rate };
}

/** Channels averaged to one (as a Web Audio analyser down-mixes a stereo input: the speakers rule, (L + R) / 2). */
export function toMono(w: DecodedWav): Float32Array {
  if (w.channels === 1) return w.data[0];
  const n = w.data[0].length;
  const out = new Float32Array(n);
  for (const ch of w.data) for (let i = 0; i < n; i++) out[i] += ch[i] / w.channels;
  return out;
}

/** Encode channels to a WAV file (16-bit PCM or 32-bit float). */
export function encodeWav(channels: Float32Array[], sampleRate: number, format: 'pcm16' | 'float32' = 'pcm16'): Uint8Array {
  const nc = channels.length;
  const n = channels[0].length;
  const bps = format === 'pcm16' ? 2 : 4;
  const dataLen = n * nc * bps;
  const buf = new Uint8Array(44 + dataLen);
  const dv = new DataView(buf.buffer);
  const w = (o: number, s: string) => [...s].forEach((c, i) => (buf[o + i] = c.charCodeAt(0)));
  w(0, 'RIFF');
  dv.setUint32(4, 36 + dataLen, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, format === 'pcm16' ? 1 : 3, true);
  dv.setUint16(22, nc, true);
  dv.setUint32(24, sampleRate, true);
  dv.setUint32(28, sampleRate * nc * bps, true);
  dv.setUint16(32, nc * bps, true);
  dv.setUint16(34, bps * 8, true);
  w(36, 'data');
  dv.setUint32(40, dataLen, true);
  let p = 44;
  for (let i = 0; i < n; i++)
    for (let c = 0; c < nc; c++) {
      const v = Math.max(-1, Math.min(1, channels[c][i]));
      if (format === 'pcm16') dv.setInt16(p, Math.round(v < 0 ? v * 32768 : v * 32767), true);
      else dv.setFloat32(p, v, true);
      p += bps;
    }
  return buf;
}

/**
 * Resample to `to` Hz with a windowed-sinc (Blackman, 16 zero crossings each side) low-pass interpolator. The browser
 * runs the analysers at the AudioContext rate (44.1 / 48 kHz), so other rates are brought to 48 kHz first.
 */
export function resample(x: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return x;
  const ratio = to / from;
  const n = Math.floor(x.length * ratio);
  const out = new Float32Array(n);
  const cutoff = Math.min(1, ratio); // relative to the input Nyquist
  const Z = 16;
  const half = Math.ceil(Z / cutoff);
  for (let i = 0; i < n; i++) {
    const c = i / ratio;
    const k0 = Math.floor(c);
    let s = 0;
    let wsum = 0;
    for (let k = k0 - half + 1; k <= k0 + half; k++) {
      if (k < 0 || k >= x.length) continue;
      const d = (c - k) * cutoff;
      const sinc = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d);
      const u = (c - k) / half; // −1..1
      const win = Math.abs(u) >= 1 ? 0 : 0.42 + 0.5 * Math.cos(Math.PI * u) + 0.08 * Math.cos(2 * Math.PI * u);
      const wgt = sinc * win * cutoff;
      s += x[k] * wgt;
      wsum += wgt;
    }
    out[i] = wsum !== 0 ? (s / wsum) * 1 : 0;
  }
  return out;
}
