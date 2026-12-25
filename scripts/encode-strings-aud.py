"""Encoder step of scripts/build-strings.py, run inside Blender's own Python (its `aud` module writes and reads MP3, so
nothing has to be downloaded):

  blender -b --factory-startup --python scripts/encode-strings-aud.py -- <work dir> <out dir = public/samples>

Reads <work>/plan.json and <work>/wav/<set>__<stem>.wav, writes <out>/<set>/<stem>.mp3 (96 kbps, stereo, 44.1 kHz), then
decodes every file again and re-measures its pitch and attack on what will really ship: the pitch must agree with the plan
(within 12 cents) and the attack within 100 ms (a gradual or noisy start moves the onset threshold a little), or the file
is listed as BAD. The manifest takes the decoded numbers. Result: <work>/encoded.json.
"""
import json
import os
import sys

import aud
import numpy as np

sys.path.insert(0, os.path.join(os.getcwd(), 'scripts'))
import strings_dsp as D  # noqa: E402

work, out = sys.argv[sys.argv.index('--') + 1: sys.argv.index('--') + 3]
plan = json.load(open(os.path.join(work, 'plan.json'), encoding='utf-8'))
BITRATE = 96000
report = {}
bad = []
for sid, S in plan['sets'].items():
    os.makedirs(os.path.join(out, sid), exist_ok=True)
    sus = S['art'] == 'sus'
    for st in S['stems']:
        src = os.path.join(work, 'wav', f'{sid}__{st["stem"]}.wav')
        dst = os.path.join(out, sid, f'{st["stem"]}.mp3')
        aud.Sound.file(src).write(dst, 44100, 2, aud.FORMAT_S16, aud.CONTAINER_MP3, aud.CODEC_MP3, BITRATE)
        snd = aud.Sound.file(dst)
        y = np.asarray(snd.data(), dtype=np.float32)
        if y.ndim == 1:
            y = y[:, None]
        mono = y.mean(axis=1)
        rate = 44100
        onset, attack, _ = D.attack_info(mono, rate, sus)
        a, b = {'sus': (0.5, 2.5), 'spic': (0.02, 0.6), 'pizz': (0.03, 1.2)}[S['art']]
        hz = D.pitch_hz(mono[int((onset + a) * rate): int((onset + b) * rate)], rate, st['hz'] / 2 ** (3 / 12), st['hz'] * 2 ** (3 / 12))
        d_cents = 1200 * float(np.log2(hz / st['hz'])) if hz else None
        d_attack = (onset + attack) - st['attack']
        ok = d_cents is not None and abs(d_cents) <= 12 and abs(d_attack) <= 0.1
        report[f'{sid}/{st["stem"]}'] = {'bytes': os.path.getsize(dst), 'hz': round(hz, 3) if hz else None,
                                         'attack': round(onset + attack, 4), 'd_cents': round(d_cents, 1) if d_cents is not None else None, 'd_attack_ms': round(d_attack * 1000, 1), 'frames': int(len(y))}
        if not ok:
            bad.append((f'{sid}/{st["stem"]}', report[f'{sid}/{st["stem"]}']))
    print(sid, 'done', flush=True)
json.dump(report, open(os.path.join(work, 'encoded.json'), 'w', encoding='utf-8'), indent=0)
print('BAD', len(bad))
for b in bad[:40]:
    print('  ', b)
print('total bytes', sum(v['bytes'] for v in report.values()))
