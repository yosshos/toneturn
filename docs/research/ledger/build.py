"""The research ledger: every table row and every listed point of the two piano researches, one line each.

Run: python -I docs/research/ledger/build.py
It only ADDS what is missing: a line that is already in the ledger keeps its status, proof and notes. Nothing is ever removed.
status: unsorted | info (nothing to build) | question (waits for the owner) | rejected (reason + who decided) |
        todo | building | built (in the code, with its `code` path and a test where one was found, but nobody has SEEN it work: never counts as done) |
        done (needs `code`, `test` that exists, and `seen`: played / screenshot / data)
notes start with [PACKAGE] on a todo line (the packages are in docs/research/RESEARCH-COMPARISON-2026-12-24.md). A line that repeats another
requirement is `info` with "same as <id>". Lines added by hand for requirements the research wrote as prose (ids XP or XI and the line) are kept.
"""
import csv, hashlib, io, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SRC = [('P', 'docs/research/PIANO-ORDER-FABLE-2026-12-23.md'), ('I', 'docs/research/IMPROV-PATH-FABLE-REV2-2026-12-23.md')]
OUT = os.path.join(ROOT, 'docs/research/ledger/ledger.csv')
COLS = ['id', 'line', 'section', 'kind', 'text', 'status', 'decision', 'code', 'test', 'seen', 'notes']
INFO = re.compile(r'^(contents|sources|what was and was not checked|self-check|checks|\d+\. sources|\d+\. checks|\d+\. self-check)', re.I)

def rows():
    for tag, path in SRC:
        lines = io.open(os.path.join(ROOT, path), encoding='utf-8').read().split('\n')
        rnd, sec, n = '0', '', {}
        for i, l in enumerate(lines):
            m = re.match(r'# Round (\d+) of', l)
            if m: rnd = m.group(1)
            h = re.match(r'#{1,4} (.*)', l)
            if h: sec = re.sub(r'\s+', ' ', h.group(1)).strip()[:90]; continue
            sep = lambda s: bool(re.match(r'^\|[\s:|-]+\|\s*$', s))
            if l.startswith('|'):
                if sep(l) or (i + 1 < len(lines) and sep(lines[i + 1])): continue
                kind, text = 'row', l.strip('| ').strip()
            elif re.match(r'^\s*(\d+\.|-) \S', l):
                kind, text = 'point', re.sub(r'^\s*(\d+\.|-) ', '', l).strip()
            else: continue
            text = re.sub(r'\s+', ' ', text)
            key = hashlib.sha1((path + '|' + sec + '|' + text).encode()).hexdigest()[:8]
            n[key] = n.get(key, 0) + 1
            yield dict(id=f'{tag}{int(rnd):02d}-{key}' + (f'-{n[key]}' if n[key] > 1 else ''), line=str(i + 1), section=sec, kind=kind, text=text,
                       status='info' if INFO.match(sec) else 'unsorted', decision='', code='', test='', seen='', notes='')

def main():
    old = {}
    if os.path.exists(OUT):
        with io.open(OUT, encoding='utf-8', newline='') as f: old = {r['id']: r for r in csv.DictReader(f)}
    new = {r['id']: r for r in rows()}
    out = [{**r, **{k: old[i][k] for k in ('status', 'decision', 'code', 'test', 'seen', 'notes')}} if i in old else r for i, r in new.items()]
    out += [r for i, r in old.items() if i not in new]
    with io.open(OUT, 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, COLS, lineterminator='\n'); w.writeheader(); w.writerows(out)
    c = {}
    for r in out: c[r['status']] = c.get(r['status'], 0) + 1
    print(len(out), c)

main()
