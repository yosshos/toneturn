"""Audition render of the prepared strings: the SHIPPED MP3s, played the way PianoEngine.playString plays them
(layer from the velocity, nearest recorded note retuned by its measured cents, started early by its measured attack,
re-bowed with a cross-fade, damped at the end). A numpy mirror of src/audio/piano.ts playString and
src/audio/strings.ts planBows; the browser plays the real thing.

  blender -b --factory-startup --python scripts/render-strings-check.py -- <samples dir> <out dir>

Writes <out>/strings-C-major-sustained.wav (cello C3, viola G3, violins C4 and E4, held 4 s in two-second bars,
so re-bowed once) and <out>/strings-bass-pizz-C-G-C.wav (double bass pizzicato C2, G2, C2).
"""
import json
import os
import sys
import wave

import aud
import numpy as np

SAMPLES, OUT = sys.argv[sys.argv.index('--') + 1: sys.argv.index('--') + 3]
RATE = 44100
MAN = json.load(open(os.path.join(SAMPLES, 'manifest.json'), encoding='utf-8'))['sets']
CACHE = {}
RELEASE = {'sus': 0.18, 'spic': 0.06, 'pizz': 0.12}
TRIM = 0.8
rng = np.random.default_rng(7)
last_rr = {}


def mp3(sid, stem):
    k = (sid, stem)
    if k not in CACHE:
        y = np.asarray(aud.Sound.file(os.path.join(SAMPLES, sid, stem + '.mp3')).data(), dtype=np.float64)
        CACHE[k] = y if y.ndim == 2 else np.stack([y, y], axis=1)
    return CACHE[k]


def layer_of(v, n):
    return max(0, min(n - 1, int(np.floor(max(0.0, min(0.9999, v)) * n))))


def layer_gain(v, dbs, i):
    n = len(dbs)
    c = lambda k: (k + 0.5) / n
    x = max(0.0, min(1.0, v))
    if x <= c(0):
        t = dbs[0] - (c(0) - x) * 24
    elif x >= c(n - 1):
        t = dbs[n - 1] + (x - c(n - 1)) * 6
    else:
        k = int(np.floor(x * n - 0.5))
        t = dbs[k] + (x - c(k)) / (c(k + 1) - c(k)) * (dbs[k + 1] - dbs[k])
    return 10 ** ((t - dbs[i]) / 20)


def plan_bows(held, length, attack, rebow, xfade=0.12):
    attack = max(0.0, min(attack, length / 2))
    period = max(0.5, min(rebow if rebow else 1e9, length - attack - 2 * xfade))
    bows = [(-attack, 0.0, 0.0)]
    t = period
    while t < held - xfade:
        bows.append((t - xfade / 2, attack, xfade))
        t += period
    return bows


def resample(y, rate):
    n = int((len(y) - 1) / rate)
    pos = np.arange(n) * rate
    i = pos.astype(int)
    f = (pos - i)[:, None]
    return y[i] * (1 - f) + y[i + 1] * f


def play(mix, inst, art, midi, v, start, dur, bar=None):
    sid = f'str-{inst}-{art}'
    S = MAN[sid]
    want = layer_of(v, len(S['layers']))
    L = S['layers'][want]
    k = int(np.argmin([abs(n - midi) for n in L['notes']]))
    assert abs(L['notes'][k] - midi) <= 3 if art == 'sus' else 4, (sid, midi)
    note = L['notes'][k]
    pick = rng.integers(0, L['rr'])
    if L['rr'] > 1 and last_rr.get((sid, note)) == pick:
        pick = (pick + 1) % L['rr']
    last_rr[(sid, note)] = pick
    name = f"{L['dyn']}-{note}-{pick + 1}"
    if name not in S['notes']:
        name = f"{L['dyn']}-{note}-1"
    rate = 2 ** ((midi - note - L['cents'][k] / 100) / 12)
    y = resample(mp3(sid, name), rate)
    attack = L['attack'][k] / rate
    length = len(y) / RATE
    rel = RELEASE[art]
    bows = plan_bows(dur, length, attack, bar) if art == 'sus' else [(-attack, 0.0, 0.0)]
    peak = layer_gain(v, [l['db'] for l in S['layers']], want) * TRIM
    total = int((start + dur + rel * 3 + 1) * RATE)
    acc = np.zeros((total, 2))
    for n, (at, offset, fade_in) in enumerate(bows):
        i0 = int((start + at) * RATE)
        seg = y[int(offset * RATE):].copy()
        if fade_in > 0:
            m = int(fade_in * RATE)
            seg[:m] *= np.sin(np.linspace(0, np.pi / 2, m))[:, None]
        end = int((start + bows[n + 1][0] + 0.12) * RATE) if n + 1 < len(bows) else len(seg) + i0
        if n + 1 < len(bows):
            m = int(0.12 * RATE)
            cut = int((start + bows[n + 1][0]) * RATE) - i0
            seg = seg[: cut + m]
            seg[cut:] *= np.cos(np.linspace(0, np.pi / 2, len(seg) - cut))[:, None]
        j0 = max(0, i0)
        seg = seg[j0 - i0:]
        acc[j0: j0 + len(seg)] += seg[: max(0, total - j0)]
    t = np.arange(total) / RATE
    env = np.where(t < start + dur, 1.0, np.exp(-(t - (start + dur)) / (rel / 3)))
    out = acc * env[:, None] * peak
    if len(mix) < len(out):
        mix.resize((len(out), 2), refcheck=False)
    mix[: len(out)] += out
    return name, round(rate, 4), [(round(b[0], 3), round(b[1], 3)) for b in bows]


def save(path, mix):
    mix = mix / max(1e-9, np.abs(mix).max()) * 0.7
    pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(pcm.tobytes())
    print('wrote', path, round(len(mix) / RATE, 2), 's')


os.makedirs(OUT, exist_ok=True)
BEAT = 2.5  # the chord's beat, after 2.5 s of nothing: the early starts (up to 1.9 s for the soft violins) begin before it
mix = np.zeros((1, 2))
for inst, midi, v in [('vc', 48, 0.5), ('vla', 55, 0.45), ('vln', 60, 0.4), ('vln', 64, 0.4)]:
    print(inst, midi, play(mix, inst, 'sus', midi, v, BEAT, 4.0, bar=2.0))
save(os.path.join(OUT, 'strings-C-major-sustained.wav'), mix)

mix = np.zeros((1, 2))
for k, midi in enumerate([36, 43, 36]):
    print('cb', midi, play(mix, 'cb', 'pizz', midi, 0.7, 0.5 + k * 0.8, 0.7))
save(os.path.join(OUT, 'strings-bass-pizz-C-G-C.wav'), mix)
