"""The classical string sets (VSCO 2 Community Edition, CC0), from the raw WAVs to the app's sample format.

Three steps; the raw folder is only ever read (as data), and all of them run under `python -I`, the encoder inside
Blender's own Python (no download needed: its `aud` module writes MP3):

  python -I scripts/build-strings.py measure <Strings dir> <work dir>
        Measures every file: real pitch (the names can be an octave out) and attack time -> <work>/measure.json.
  python -I scripts/build-strings.py prepare <Strings dir> <work dir>
        Chooses the web subset, trims / fades / levels it -> <work>/wav/*.wav and <work>/plan.json.
  blender -b --factory-startup --python scripts/encode-strings-aud.py -- <work dir> <out dir = public/samples>
        Encodes the plan to MP3, decodes it again and checks the pitch -> <out>/str-*/<stem>.mp3, <work>/encoded.json.
  python -I scripts/build-strings.py manifest <work dir> <manifest.json>
        Registers the sets (measured pitch, attack, level) and the credit.

Sets: str-<vln|vla|vc|cb>-<sus|spic|pizz>, in the stem format of bass-pizz (stems "<dyn>-<midi>-<rr>", `layers`),
with per-note `hz` (measured), `cents` (measured minus the note) and `attack` (s from the file start to 80 % of the
steady loudness; the player starts the note that much early).
"""
import json
import os
import re
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import strings_dsp as D  # noqa: E402

NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
# folder -> (set instrument, articulation)
FOLDERS = {
    'Violin Section/susVib': ('vln', 'sus'), 'Violin Section/Spic': ('vln', 'spic'), 'Violin Section/Pizz': ('vln', 'pizz'),
    'Viola Section/susvib': ('vla', 'sus'), 'Viola Section/spic': ('vla', 'spic'), 'Viola Section/pizz': ('vla', 'pizz'),
    'Cello Section/susvib': ('vc', 'sus'), 'Cello Section/spic': ('vc', 'spic'), 'Cello Section/pizzT': ('vc', 'pizz'),
    'Solo Contrabass/SusVib': ('cb', 'sus'), 'Solo Contrabass/Spic': ('cb', 'spic'), 'Solo Contrabass/Pizz': ('cb', 'pizz'),
}
FILE = re.compile(r'_([A-G])(#?)(\d)_v(\d)(?:_(?:rr|RR)?(\d))?\.wav$')


def name_midi(letter, sharp, octave):
    return 12 * (int(octave) + 1) + NOTE[letter] + (1 if sharp else 0)


def listing(strings_dir):
    out = []
    for folder, (inst, art) in FOLDERS.items():
        for f in sorted(os.listdir(os.path.join(strings_dir, folder))):
            m = FILE.search(f)
            if not m:
                raise SystemExit(f'unparsed file name: {folder}/{f}')
            out.append({'file': f'{folder}/{f}', 'inst': inst, 'art': art, 'name_midi': name_midi(m.group(1), m.group(2), m.group(3)),
                        'v': int(m.group(4)), 'rr': int(m.group(5) or 1)})
    return out


# pitch window after the onset (s): [from, to]
WINDOW = {'sus': (0.5, 2.5), 'spic': (0.02, 0.6), 'pizz': (0.03, 1.2)}


def measure_one(strings_dir, e, octave=None):
    """octave: the semitones the file names are out by, found from the sustained notes (None = search widely)."""
    x, rate = D.read_wav(os.path.join(strings_dir, e['file']))
    mono = x.mean(axis=1)
    sus = e['art'] == 'sus'
    onset, attack, ref = D.attack_info(mono, rate, sus)
    a, b = WINDOW[e['art']]
    seg = mono[int((onset + a) * rate): int((onset + b) * rate)]
    if octave is None:
        f0 = D.hz_of_midi(e['name_midi'])
        hz = D.pitch_hz(seg, rate, f0 / 2.3, f0 * 2.3)
    else:  # within +-3 semitones of the name's note, shifted: a file that is further off is not trusted (see prepare)
        f0 = D.hz_of_midi(e['name_midi'] + octave)
        hz = D.pitch_hz(seg, rate, f0 / 2 ** (3 / 12), f0 * 2 ** (3 / 12))
    mid = D.midi_of_hz(hz) if hz else None
    return {**e, 'rate': rate, 'ch': x.shape[1], 'dur': round(len(mono) / rate, 3), 'peak': round(float(np.abs(x).max()), 4),
            'onset': round(onset, 4), 'attack': round(attack, 4), 'hz': round(hz, 3) if hz else None,
            'midi_f': round(mid, 3) if mid is not None else None}


def cmd_measure(strings_dir, work):
    os.makedirs(work, exist_ok=True)
    rows = []
    files = listing(strings_dir)
    # pass 1: the sustained notes, searched widely -> how far each instrument's file names are out
    octs = {}
    for e in files:
        if e['art'] == 'sus':
            r = measure_one(strings_dir, e)
            rows.append(r)
            octs.setdefault(e['inst'], []).append(round((r['midi_f'] - e['name_midi']) / 12))
    octave = {k: int(np.median(v)) * 12 for k, v in octs.items()}
    print('file names are out by (semitones):', octave, {k: sorted(set(v)) for k, v in octs.items()})
    for i, e in enumerate(files):
        if e['art'] != 'sus':
            rows.append(measure_one(strings_dir, e, octave[e['inst']]))
        if i % 100 == 0:
            print(i, e['file'], flush=True)
    with open(os.path.join(work, 'measure.json'), 'w', encoding='utf-8') as fh:
        json.dump(rows, fh, indent=0)
    offs = {}
    for r in rows:
        if r['midi_f'] is None:
            print('NO PITCH', r['file'])
            continue
        d = r['midi_f'] - r['name_midi']
        k = (r['inst'], r['art'], round(d / 12))
        offs.setdefault(k, []).append(d - 12 * round(d / 12))
    for k, v in sorted(offs.items()):
        print(k, 'files', len(v), 'residual cents min/max', round(min(v) * 100), round(max(v) * 100))


# ---------------------------------------------------------------- prepare
SUS_SECONDS = 8.0  # a sustained note is kept this long from its onset; the player re-bows before it ends
CAP = {  # longest kept (s) of a short note, by (articulation, instrument)
    ('spic', 'vln'): 1.1, ('spic', 'vla'): 1.1, ('spic', 'vc'): 1.2, ('spic', 'cb'): 1.3,
    ('pizz', 'vln'): 1.6, ('pizz', 'vla'): 1.6, ('pizz', 'vc'): 2.4, ('pizz', 'cb'): 2.4,
}
TRUST_CENTS = 35  # a file whose measured pitch is further than this from the note its name gives (octave-corrected) is skipped
SUS_TARGET_DB = -20.0  # the loud layer of every sustained set settles at this RMS (sets balance against each other)
PRE = 0.005


def tail_end(mono, rate, start, longest, floor_db):
    peak = float(np.abs(mono).max()) or 1.0
    blk = int(0.02 * rate)
    seg = np.abs(mono[start:])
    n = len(seg) // blk
    env = seg[: n * blk].reshape(n, blk).max(axis=1)
    above = np.nonzero(env > peak * 10 ** (floor_db / 20))[0]
    end = start + ((above[-1] + 1) * blk if len(above) else len(seg))
    return min(end, start + int(longest * rate), len(mono))


def rms_db(y, rate, a, b):
    seg = y[int(a * rate): int(b * rate)]
    return float(20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-12))


def cmd_prepare(strings_dir, work):
    rows = json.load(open(os.path.join(work, 'measure.json'), encoding='utf-8'))
    octave = 12
    skipped = []
    keep = []
    for r in rows:
        if r['midi_f'] is None:
            skipped.append((r['file'], 'no pitch found'))
            continue
        true_mid = int(round(r['midi_f']))
        cents = round((r['midi_f'] - true_mid) * 100)
        if abs(r['midi_f'] - (r['name_midi'] + octave)) * 100 > TRUST_CENTS or abs(cents) > TRUST_CENTS:
            skipped.append((r['file'], f'measured {r["midi_f"]:.2f} against name+12 = {r["name_midi"] + octave}'))
            continue
        keep.append({**r, 'midi': true_mid, 'cents': cents})
    # one layer per dynamic: the lowest v of an instrument+articulation is 'p', the highest 'f'
    plan = {}
    os.makedirs(os.path.join(work, 'wav'), exist_ok=True)
    groups = {}
    for r in keep:
        groups.setdefault((r['inst'], r['art']), []).append(r)
    for (inst, art), items in sorted(groups.items()):
        vs = sorted({r['v'] for r in items})
        dyn_of = {vs[0]: 'p', vs[-1]: 'f'}
        cut = []
        for r in items:
            x, rate = D.read_wav(os.path.join(strings_dir, r['file']))
            mono = x.mean(axis=1)
            start = max(0, int((r['onset'] - PRE) * rate))
            if art == 'sus':
                end = min(len(x), start + int(SUS_SECONDS * rate))
                fade = 0.35
            else:
                end = tail_end(mono, rate, start, CAP[(art, inst)], -55)
                fade = 0.12 if art == 'spic' else 0.3
            y = x[start:end].copy()
            f = min(len(y), int(fade * rate))
            y[-f:] *= (np.cos(np.linspace(0, np.pi / 2, f)) ** 2)[:, None]
            # 30 ms of silence after the fade: the last MP3 frame of a file otherwise decodes with a burst at its very end
            y = np.concatenate([y, np.zeros((int(0.03 * rate), y.shape[1]), np.float32)])
            cut.append((r, y, rate, None))
        # one gain per set so the recorded dynamics stay as they were
        if art == 'sus':
            loud = [rms_db(y.mean(axis=1), rate, 1.0, 4.0) for (r, y, rate, _) in cut if r['v'] == vs[-1]]
            gain = 10 ** ((SUS_TARGET_DB - float(np.median(loud))) / 20)
        else:
            gain = 1.0
        gpeak = max(float(np.abs(y).max()) for _, y, _, _ in cut)
        gain = min(gain, 10 ** (-1 / 20) / gpeak) if art == 'sus' else 10 ** (-1 / 20) / gpeak
        sid = f'str-{inst}-{art}'
        stems = []
        for r, y, rate, lead in cut:
            y = y * gain
            stem = f'{dyn_of[r["v"]]}-{r["midi"]}-{r["rr"]}'
            if stem in {s['stem'] for s in stems}:
                raise SystemExit(f'duplicate stem {sid}/{stem}')
            win = (1.0, 3.0) if art == 'sus' else (0.0, 0.2)
            # the attack of what is shipped (gain does not move it): measured on the cut, from the file's own start
            onset, att, _ = D.attack_info(y.mean(axis=1), rate, art == 'sus')
            D.write_wav_f32(os.path.join(work, 'wav', f'{sid}__{stem}.wav'), y, rate)
            stems.append({'stem': stem, 'dyn': dyn_of[r['v']], 'midi': r['midi'], 'rr': r['rr'], 'hz': r['hz'], 'cents': r['cents'],
                          'attack': round(onset + att, 4), 'rate': rate, 'seconds': round(len(y) / rate, 3),
                          'db': round(rms_db(y.mean(axis=1), rate, *win), 2), 'src': r['file']})
        plan[sid] = {'inst': inst, 'art': art, 'gain_db': round(20 * float(np.log10(gain)), 2), 'stems': stems}
        print(sid, len(stems), 'stems', 'gain dB', plan[sid]['gain_db'], 'seconds', round(sum(s['seconds'] for s in stems), 1), flush=True)
    with open(os.path.join(work, 'plan.json'), 'w', encoding='utf-8') as fh:
        json.dump({'sets': plan, 'skipped': skipped}, fh, indent=0)
    print('skipped', len(skipped))
    for s in skipped:
        print('  skip', s)


# ---------------------------------------------------------------- manifest
CREDIT = ('Strings (violins, violas, cellos, double bass; sustained, spiccato, pizzicato): VSCO 2 Community Edition — Versilian Studios / Sam Gossner, '
          'Ivy Audio / Simon Dalzell (CC0 1.0, https://versilian-studios.com/vsco-community.html); trimmed, levelled and encoded to MP3.')


def cmd_manifest(work, manifest_path):
    plan = json.load(open(os.path.join(work, 'plan.json'), encoding='utf-8'))['sets']
    enc = json.load(open(os.path.join(work, 'encoded.json'), encoding='utf-8'))
    with open(manifest_path, encoding='utf-8') as fh:
        man = json.load(fh)
    for old in [k for k in man['sets'] if k.startswith('str-')]:
        del man['sets'][old]
    for sid, S in plan.items():
        layers = []
        for dyn in ('p', 'f'):
            by = {}
            for st in S['stems']:
                if st['dyn'] == dyn:
                    by.setdefault(st['midi'], []).append(st)
            if not by:
                continue
            notes = sorted(by)
            hz, cents, attack = [], [], []
            for m in notes:
                e = [enc[f'{sid}/{st["stem"]}'] for st in by[m]]
                h = float(np.mean([x['hz'] for x in e]))
                hz.append(round(h, 3))
                cents.append(int(round(1200 * np.log2(h / D.hz_of_midi(m)))))
                attack.append(round(float(np.mean([x['attack'] for x in e])), 3))
            layers.append({'dyn': dyn, 'notes': notes, 'hz': hz, 'cents': cents, 'attack': attack, 'rr': max(len(v) for v in by.values()),
                           'db': round(float(np.mean([st['db'] for ms in by.values() for st in ms])), 2)})
        man['sets'][sid] = {'ext': 'mp3', 'art': S['art'], 'inst': S['inst'], 'seconds': round(max(st['seconds'] for st in S['stems']), 2),
                            'notes': [st['stem'] for st in sorted(S['stems'], key=lambda t: (t['dyn'], t['midi'], t['rr']))], 'layers': layers}
        print(sid, [(L['dyn'], len(L['notes']), 'rr', L['rr'], 'db', L['db']) for L in layers])
    man['credits']['strings'] = CREDIT
    with open(manifest_path, 'w', encoding='utf-8') as fh:
        json.dump(man, fh, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'measure':
        cmd_measure(sys.argv[2], sys.argv[3])
    elif cmd == 'manifest':
        cmd_manifest(sys.argv[2], sys.argv[3])
    elif cmd == 'prepare':
        cmd_prepare(sys.argv[2], sys.argv[3])
    else:
        raise SystemExit('unknown step')
