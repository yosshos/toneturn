"""Rows of the ABRSM Piano 2025 & 2026 syllabus (text of the PDF, .claude/downloads/abrsm-2026-12-13/raw.txt): per grade, every
piece row's text and its designators (op, no) / K / BWV / Hob / D, for matching pool files by work identity.

usage (import): rows(path) -> [{grade, text, des:set}]"""
import re


def designators(t):
    d = set()
    t1 = re.sub(r'\s+', ' ', t)
    m_no = re.search(r'\bNo\.? ?(\d+)', t1)
    for m in re.finditer(r'Op\.? ?(\d+)(?:,? ?(?:No|N)\.? ?(\d+))?', t1):
        op = int(m.group(1))
        no = int(m.group(2)) if m.group(2) else (int(m_no.group(1)) if m_no else 0)
        d.add(('op', op, no))
    for m in re.finditer(r'\bK\.? ?V?\.? ?(\d+[a-z]?)', t1):
        d.add(('k', m.group(1), 0))
    for m in re.finditer(r'BWV ?(\d+)', t1):
        d.add(('bwv', int(m.group(1)), 0))
    for m in re.finditer(r'Hob\.? ?XVI[:/]([A-Za-z]*\d+)', t1):
        d.add(('hob', m.group(1), 0))
    for m in re.finditer(r'\bD\.? ?(\d+)(?:,? ?No\.? ?(\d+))?', t1):
        d.add(('d', int(m.group(1)), int(m.group(2) or 0)))
    return d


def rows(path):
    txt = open(path, encoding='utf-8', errors='replace').read()
    pos = {}
    for g in range(0, 9):
        m = re.search(r'\n%s\n' % ('INITIAL GRADE' if g == 0 else 'GRADE %d' % g), txt)
        pos[g] = m.start() if m else None
    out = []
    for g in range(1, 9):
        a = pos[g]
        b = pos[g + 1] if g < 8 else txt.index('\nINITIAL GRADE', a + 10)
        blk = txt[a:b]
        for p in re.split(r'\n(?=\d{1,2} [A-Z])', blk)[1:]:
            t = re.sub(r'\s+', ' ', p).strip()
            out.append(dict(grade=g, text=t, des=designators(t)))
    return out
