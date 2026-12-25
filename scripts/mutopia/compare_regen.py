"""Compare the installed library scores with a regeneration (build.py output) before anything is installed.

  python -I scripts/mutopia/compare_regen.py <build-out-dir> [<library-dir>] > compare.tsv

Per piece: slurs and fermatas (installed -> regenerated), whether every note and rest is the same (pitch, duration, voice, staff,
chord, grace: the must-be-none column), and how many pitches are written with another spelling (E-flat against D-sharp).
A piece with no regenerated file is listed as such (hand-made or from another source). Installs nothing.
"""
import os
import re
import sys
import xml.etree.ElementTree as ET

STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def load(p):
    return ET.fromstring(re.sub(r'<!DOCTYPE[^>]*>', '', open(p, encoding='utf-8').read()))


def info(root):
    notes, slur, ferm, spell = [], 0, 0, []
    for part in root.iter('part'):
        for m in part.iter('measure'):
            for n in m.iter('note'):
                ferm += len(list(n.iter('fermata')))
                slur += sum(1 for x in n.iter('slur') if x.get('type') == 'start')
                if n.find('rest') is not None:
                    notes.append(('r', n.findtext('duration'), n.findtext('voice'), n.findtext('staff')))
                    continue
                p = n.find('pitch')
                alt = int(float(p.findtext('alter') or '0'))
                midi = (int(p.findtext('octave')) + 1) * 12 + STEP[p.findtext('step')] + alt
                notes.append((midi, n.findtext('duration'), n.findtext('voice'), n.findtext('staff'), n.find('chord') is not None, n.find('grace') is not None))
                spell.append((p.findtext('step'), alt))
    return notes, slur, ferm, spell


def main():
    new = sys.argv[1]
    lib = sys.argv[2] if len(sys.argv) > 2 else os.path.join('src', 'content', 'library')
    print('id\tslurs_now\tslurs_new\tfermatas_now\tfermatas_new\tnotes_same\tspelled_differently')
    for f in sorted(os.listdir(lib)):
        if not f.endswith('.musicxml'):
            continue
        pid = f[:-9]
        q = os.path.join(new, pid + '.musicxml')
        if not os.path.exists(q):
            print(f'{pid}\t-\t-\t-\t-\tno regenerated file\t-')
            continue
        a, b = info(load(os.path.join(lib, f))), info(load(q))
        sp = sum(1 for x, y in zip(a[3], b[3]) if x != y) if len(a[3]) == len(b[3]) else -1
        print(f'{pid}\t{a[1]}\t{b[1]}\t{a[2]}\t{b[2]}\t{"yes" if a[0] == b[0] else "NO"}\t{sp}')


main()
