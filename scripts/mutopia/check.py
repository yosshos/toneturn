"""Parse every piece folder, evaluate its scores and compare with the MIDI. Prints one line per score."""
import os
import re
import sys
import traceback
from collections import Counter
from fractions import Fraction as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import smf
import cmpmidi
from lylex import LyError
from lyparse import Parser
from lyeval import PitchPass, Timeline, merge_ties
from lyparse import P


def main_lys(folder):
    lys = []
    for root, _, files in os.walk(folder):
        for f in files:
            if f.endswith('.ly'):
                p = os.path.join(root, f)
                t = open(p, 'rb').read().decode('latin-1')
                if '\\score' in t or re.search(r'(?m)^\s*\\(new|context)\s+(Piano|Grand)?Staff', t):
                    lys.append(p)
    # prefer A4 over letter variants
    a4 = [p for p in lys if 'let' not in os.path.basename(p).lower()]
    return sorted(a4 or lys)


def midis(folder):
    out = {}
    for root, _, files in os.walk(folder):
        for f in files:
            if f.lower().endswith('.mid'):
                out[f] = os.path.join(root, f)
    return out


# the guitar build (build.py --instrument guitar): a score without \new Staff has one implicit staff
IMPLICIT_STAFF = False


def evaluate(parser, score, unfold=False, rd='version'):
    pp = PitchPass(parser.version)
    if rd == 'c1':
        pp.rel_default = P(0, 0, 0)
    elif rd == 'f':
        pp.rel_default = P(-1, 3, 0)
    music = pp.run(score['music'])
    tl = Timeline(unfold=unfold, implicit_staff=IMPLICIT_STAFF).run(music)
    return tl


def analyse(p, sc, ms, m, rd='version'):
    a = analyse1(p, sc, ms, m, rd, False)
    if a['c']['missing'] or a['c']['extra'] or a['c']['longer']:
        b = analyse1(p, sc, ms, m, rd, True)
        if b['score'] < a['score']:
            return b
    return a


def analyse1(p, sc, ms, m, rd='version', cross=False):
    """Evaluate a layout score and its MIDI score, compare with the MIDI in printed and in performance order."""
    tl = evaluate(p, sc, rd=rd)
    wait = 'tieWaitForNote' in p.flags
    evs = ly_notes(tl, wait, cross)
    tlm = evaluate(p, ms, rd=rd) if ms is not sc else tl
    evm = ly_notes(tlm, wait, cross) if ms is not sc else evs
    printed = [(e.t, e) for e in evm]
    c1 = cmpmidi.compare(printed, m)
    c2 = c1
    if tlm.repeats:
        perf, _ = to_perf(evm, perf_segments(tlm))
        c2 = cmpmidi.compare(perf, m)
    c = c1 if c1['missing'] + c1['extra'] <= c2['missing'] + c2['extra'] else c2
    return {'tl': tl, 'evs': evs, 'tlm': tlm, 'c': c, 'mode': 'printed' if c is c1 else 'perf',
            'score': c['missing'] + c['extra'] + c['longer'] * 0.5 + (0 if rd == 'version' else 0.25) + (0.1 if cross else 0), 'rd': rd, 'cross': cross}


def ly_notes(tl, wait, cross=False):
    import copy as _c
    evs = merge_ties([_c.copy(e) for e in tl.events], wait, cross)
    return evs


def perf_segments(tl):
    """Printed timeline -> performance order segments [(s, e)]."""
    reps = sorted(tl.repeats, key=lambda r: r['start'])
    segs = []
    cur = F(0)
    for r in reps:
        if r['start'] < cur:
            raise LyError('nested or overlapping repeats')
        segs.append((cur, r['start']))
        n = r['n']
        alts = r['alts']
        for i in range(n):
            segs.append((r['start'], r['end']))
            if alts:
                ai = max(0, i - (n - len(alts)))
                segs.append(alts[ai])
        cur = alts[-1][1] if alts else r['end']
    segs.append((cur, tl.end))
    return [s for s in segs if s[1] > s[0]]


def to_perf(evs, segs):
    out = []
    off = F(0)
    for s, e in segs:
        for x in evs:
            if s <= x.t < e:
                out.append((x.t - s + off, x))
        off += e - s
    return out, off


def compare(ly, m, mode_evs):
    """ly: [(t, ev)], m: Midi. Returns dict of counts."""
    want = Counter()
    durs = {}
    graces = []
    for t, e in ly:
        if e.grace:
            graces.append((t, e.p.midi()))
            continue
        want[(t, e.p.midi())] += 1
        durs.setdefault((t, e.p.midi()), []).append(e)
    got = Counter()
    mdur = {}
    for tr in m.tracks:
        for on, off, pitch, vel, ch in tr['notes']:
            if ch == 9:
                continue
            k = (smf.whole(m, on), pitch)
            got[k] += 1
            mdur.setdefault(k, []).append(smf.whole(m, off - on))
    # unisons written in two voices sound once in the MIDI
    want = Counter({k: 1 for k in want})
    got = Counter({k: 1 for k in got})
    missing = want - got
    extra = got - want
    # grace notes: an extra MIDI note near a written grace of the same pitch
    gl = list(graces)
    ex2 = Counter()
    for (t, p), c in extra.items():
        for _ in range(c):
            hit = None
            for i, (gt, gp) in enumerate(gl):
                if gp == p and gt - F(1, 2) <= t <= gt + F(1, 4):
                    hit = i
                    break
            if hit is None:
                ex2[(t, p)] += 1
            else:
                gl.pop(hit)
    longer = 0
    shorter = 0
    for k, es in durs.items():
        if k not in mdur:
            continue
        x = max(e.dur for e in es)
        y = max(mdur[k])
        if y > x:
            longer += 1
        elif y < x:
            shorter += 1
    return {'want': sum(want.values()), 'missing': sum(missing.values()), 'extra': sum(ex2.values()),
            'graces': len(graces), 'grace_unmatched': len(gl), 'longer': longer, 'shorter': shorter,
            'miss_list': sorted(missing.items())[:6], 'extra_list': sorted(ex2.items())[:6]}


def check_folder(folder, verbose=False):
    rows = []
    mids = midis(folder)
    for ly in main_lys(folder):
        try:
            p = Parser(ly, os.path.dirname(ly))
        except LyError as e:
            rows.append((ly, None, f'PARSE {e}'))
            continue
        except Exception as e:
            rows.append((ly, None, f'CRASH {type(e).__name__} {e}'))
            if verbose:
                traceback.print_exc()
            continue
        base = os.path.splitext(os.path.basename(ly))[0]
        midi_scores = [s for s in p.scores if s['midi']]
        for si, sc in enumerate(p.scores):
            if not sc['layout']:
                continue
            # the MIDI score: this one, or the next MIDI-only score
            if sc['midi']:
                ms = sc
            else:
                later = [s for s in p.scores[si + 1:] if s['midi'] and not s['layout']]
                ms = later[0] if later else None
            if ms is None:
                rows.append((ly, si, 'NO MIDI SCORE'))
                continue
            k = midi_scores.index(ms)
            mname = f'{base}.mid' if k == 0 else f'{base}-{k}.mid'
            if mname not in mids and len(midi_scores) == 1 and len(mids) == 1:
                mname = list(mids)[0]
            if mname not in mids:
                rows.append((ly, si, f'MIDI FILE {mname} missing (have {sorted(mids)})'))
                continue
            try:
                m = smf.read(mids[mname])
                best = None
                for rd in ('version', 'c1', 'f'):
                    r = analyse(p, sc, ms, m, rd)
                    if best is None or r['score'] < best['score']:
                        best = r
                tl, c, mode = best['tl'], best['c'], best['mode']
                rows.append((ly, si, f"{mname} {mode} notes={c['want']} miss={c['missing']} extra={c['extra']} "
                                     f"gr={c['graces']}/{c['grace_unmatched']} dur+={c['longer']} dur-={c['shorter']} "
                                     f"staves={tl.staves} reps={len(tl.repeats)} orn={tl.orn} trem={tl.tremolo} "
                                     f"{c['miss_list'] if c['missing'] else ''} {c['extra_list'] if c['extra'] else ''}"))
            except LyError as e:
                rows.append((ly, si, f'EVAL {e}'))
            except Exception as e:
                rows.append((ly, si, f'CRASH {type(e).__name__} {e}'))
                if verbose:
                    traceback.print_exc()
    return rows


if __name__ == '__main__':
    root = sys.argv[1]
    only = sys.argv[2] if len(sys.argv) > 2 else None
    folders = set()
    for r, ds, fs in os.walk(root):
        if any(f.endswith('.mid') or f.endswith('.zip') for f in fs):
            folders.add(r)
    for f in sorted(folders):
        if f.endswith('_x'):
            continue
        if only and only not in f.replace('\\', '/'):
            continue
        for ly, si, msg in check_folder(f, verbose=bool(only)):
            print(os.path.relpath(ly, root).replace('\\', '/'), si, msg)
