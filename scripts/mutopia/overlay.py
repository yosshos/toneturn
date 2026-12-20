"""Add what a converter fix changed to the files already installed, and nothing else (a 3-way merge at element level).
A library file is a generated file that later converter work (slurs, tenuto, rests) did not reach; regenerating it whole would
change more than the fix. So: build the piece with the OLD converter (base) and the NEW one (new), and apply base -> new onto
the installed file. Used for the \\ottava octave lines (2026-12-20): installed + <octave-shift> directions, byte for byte.
usage: python -I scripts/mutopia/overlay.py <installedDir> <baseDir> <newDir> <outDir> <id> [<id> ...]
Then prove it: scripts/mutopia/ottIdentity.ts <installedDir> <outDir> <id> ... (sounding pitches, bars, every other field)."""
import os
import subprocess
import sys

inst, base, new, out, *ids = sys.argv[1:]
os.makedirs(out, exist_ok=True)


def split(s):  # one element per line; an original line break is kept as a marker line
    return s.replace('\r\n', '\n').replace('\n', '\n\x01\n').replace('><', '>\n<')


def join(s):
    return s.replace('\n\x01\n', '\x00').replace('>\n<', '><').replace('\x00', '\n')


bad = []
for i in ids:
    paths = []
    for n, d in (('a', inst), ('b', base), ('n', new)):
        p = os.path.join(out, f'_{n}.txt')
        open(p, 'w', encoding='utf-8', newline='\n').write(split(open(os.path.join(d, f'{i}.musicxml'), encoding='utf-8', newline='').read()))
        paths.append(p)
    r = subprocess.run(['git', 'merge-file', '-p'] + paths, capture_output=True)
    if r.returncode:
        bad.append(i)
        continue
    open(os.path.join(out, f'{i}.musicxml'), 'w', encoding='utf-8', newline='\n').write(join(r.stdout.decode('utf-8')))
for n in 'abn':
    os.remove(os.path.join(out, f'_{n}.txt'))
print('conflicts:', bad or 'none')
sys.exit(1 if bad else 0)
