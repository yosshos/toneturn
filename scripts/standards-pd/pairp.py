"""Like pair.py but pitch-only: per bar the sequence of note pitches (ties merged), so a pair of readings that differ only in rhythm notation shows up.
usage: python -I scripts/standards-pd/pairp.py <a> <b> [min-run]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pair
sys.stdout.reconfigure(encoding='utf-8')
a, b = pair.load(sys.argv[1]), pair.load(sys.argv[2])
mr = int(sys.argv[3]) if len(sys.argv) > 3 else 4
A, B = a['measures'], b['measures']
P = lambda m, off=0: tuple(h[0] + off for h in m['heads'] if h[2] == 'n')
res = []
for j in range(len(A)):
    for i in range(len(B)):
        if not P(A[j]) or not P(B[i]): continue
        off = P(B[i])[0] - P(A[j])[0]
        n = 0
        while j + n < len(A) and i + n < len(B) and (P(A[j + n], off) == P(B[i + n]) or (not P(A[j + n]) and not P(B[i + n]))):
            n += 1
        if n >= mr: res.append((n, j, i, off))
res.sort(reverse=True)
print(a['title'], len(A), '|', b['title'], len(B))
for n, j, i, off in res[:4]: print('  pitch run', n, 'a m%s' % A[j]['n'], 'b m%s' % B[i]['n'], 'transp', off)
