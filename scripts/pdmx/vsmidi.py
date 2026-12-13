"""Check a PDMX score against an independent MIDI of the same piece (a Mutopia MIDI used only to compare notes, never as data).
Both are reduced to the sorted pitch sequence per onset (chords as sets) in order of onset; repeats are compared by taking the
MIDI in performance order and the score in the app's performance order (repeat signs unrolled by omr/mxl.performance_order).
Prints the number of onsets in each and where they first differ.

usage: python -I scripts/pdmx/vsmidi.py <score.mxl> <file.mid>"""
import os
import sys
from fractions import Fraction as F

sys.stdout.reconfigure(encoding='utf-8')
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(here, '..', 'omr'))
sys.path.insert(0, os.path.join(here, '..', 'mutopia'))
import mxl  # noqa: E402
import smf  # noqa: E402


def score_onsets(path):
    _, parts = mxl.parse(path)
    bars = parts[0]
    mxl.fill_endings(bars)
    order = mxl.performance_order(bars)
    t = F(0)
    ons = {}
    for ri in order:
        b = bars[ri]
        full = F(b['state']['time'][0] * 4, b['state']['time'][1])
        for n in b['notes']:
            if 'midi' in n and not n['grace'] and not n['rest'] and not (n['tie_stop']):
                ons.setdefault(t + n['at'], set()).add(n['midi'])
        t += max(full, b['length']) if b['length'] >= full or True else full
    return [sorted(v) for _, v in sorted(ons.items())]


def midi_onsets(path):
    m = smf.read(path)
    ons = {}
    for tr in m.tracks:
        for (on, off, pitch, vel, ch) in tr['notes']:
            ons.setdefault(F(on, m.ppq), set()).add(pitch)
    return [sorted(v) for _, v in sorted(ons.items())]


if __name__ == '__main__':
    a, b = score_onsets(sys.argv[1]), midi_onsets(sys.argv[2])
    print('onsets score', len(a), 'midi', len(b))
    d = [(i, x, y) for i, (x, y) in enumerate(zip(a, b)) if x != y]
    print('first differences', d[:6], 'total', len(d))
