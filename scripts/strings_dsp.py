"""Measurements shared by the string-sample build (scripts/build-strings.py) and its post-encode check
(scripts/encode-strings-aud.py, which runs inside Blender's Python): WAV reading, real pitch, attack time.

Only numpy is used, so it runs under `python -I` and under Blender's bundled Python.
"""
import wave

import numpy as np


def read_wav(path):
    """-> (float32 array [frames, channels] in -1..1, rate). PCM 16/24/32 bit."""
    with wave.open(path, 'rb') as w:
        ch, width, rate, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = w.readframes(n)
    if width == 2:
        x = np.frombuffer(raw, dtype='<i2').astype(np.float32) / 32768.0
    elif width == 3:
        b = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 3).astype(np.int32)
        v = b[:, 0] | (b[:, 1] << 8) | (b[:, 2] << 16)
        v = np.where(v & 0x800000, v - 0x1000000, v)
        x = v.astype(np.float32) / 8388608.0
    elif width == 4:
        x = np.frombuffer(raw, dtype='<i4').astype(np.float32) / 2147483648.0
    else:
        raise ValueError(f'sample width {width}')
    return x.reshape(-1, ch), rate


def write_wav_f32(path, y, rate):
    """Intermediate file for the encoder step: 16-bit would add noise, so 32-bit PCM."""
    v = np.clip(y, -1.0, 1.0)
    i = np.round(v * 2147483647.0).astype('<i4')
    with wave.open(path, 'wb') as w:
        w.setnchannels(y.shape[1])
        w.setsampwidth(4)
        w.setframerate(rate)
        w.writeframes(i.tobytes())


def envelope(mono, rate, win=0.02, hop=0.005):
    """RMS envelope: (times of window starts, values)."""
    wn, hp = int(win * rate), int(hop * rate)
    n = max(1, (len(mono) - wn) // hp + 1)
    sq = np.cumsum(np.concatenate([[0.0], mono.astype(np.float64) ** 2]))
    idx = np.arange(n) * hp
    e = np.sqrt((sq[idx + wn] - sq[idx]) / wn)
    return idx / rate, e


def attack_info(mono, rate, sustained):
    """Onset and attack of a sample.

    The level a note settles at: for a sustained note the median of its 100 ms RMS envelope between 1 s and 4 s (an
    ensemble beats +-5 dB around it, so the median, not the maximum); for a short note its peak (2 ms RMS).
    Onset = the envelope first passes 3 % of that level (-30 dB). Attack = the time from the onset until the envelope
    first reaches 71 % of it (-3 dB) for a sustained note, 80 % of the peak for a short one: "most of its loudness".
    Returns (onset s, attack s, steady level RMS).
    """
    if sustained:
        t, e = envelope(mono, rate, 0.1, 0.01)
        i0, i1 = int(1.0 / 0.01), min(len(e), int(4.0 / 0.01))
        ref = float(np.median(e[i0:i1]))
        goal = 0.71
    else:
        t, e = envelope(mono, rate, 0.004, 0.001)
        ref = float(e.max()) or 1e-9
        goal = 0.8
    on = int(np.argmax(e > 0.03 * ref))
    at = int(np.argmax(e >= goal * ref))
    return float(t[on]), float(max(0.0, t[at] - t[on])), ref


def pitch_hz(mono, rate, lo_hz, hi_hz):
    """Fundamental by normalised autocorrelation (FFT), the first peak within 10 % of the best, parabolic refinement.

    The range lo..hi is wide on purpose (the file names may be an octave out), so the answer is the signal's own."""
    x = mono.astype(np.float64)
    x = x - x.mean()
    n = len(x)
    if n < rate * 0.05:
        return None
    w = np.hanning(n)
    xw = x * w
    size = 1 << (2 * n - 1).bit_length()
    f = np.fft.rfft(xw, size)
    ac = np.fft.irfft(f * np.conj(f))[:n]
    # normalise by the window's own autocorrelation so long lags are not penalised
    wf = np.fft.rfft(w * w, size)
    wac = np.fft.irfft(wf * np.conj(wf))[:n]
    r = ac / (ac[0] + 1e-12) / (wac / (wac[0] + 1e-12) + 1e-9)
    lo = max(2, int(rate / hi_hz))
    hi = min(n - 2, int(rate / lo_hz))
    if hi <= lo + 2:
        return None
    seg = r[lo:hi]
    # local maxima
    pk = np.nonzero((seg[1:-1] >= seg[:-2]) & (seg[1:-1] > seg[2:]))[0] + 1
    if len(pk) == 0:
        return None
    best = float(seg[pk].max())
    first = next(p for p in pk if seg[p] >= 0.9 * best)
    i = lo + int(first)
    a, b, c = r[i - 1], r[i], r[i + 1]
    d = a - 2 * b + c
    off = 0.5 * (a - c) / d if d != 0 else 0.0
    return float(rate / (i + off))


def midi_of_hz(hz):
    return 69.0 + 12.0 * float(np.log2(hz / 440.0))


def hz_of_midi(m):
    return 440.0 * 2.0 ** ((m - 69.0) / 12.0)
