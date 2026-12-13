"""RCM Piano Syllabus 2022 (text of the PDF, .claude/downloads/rcm-2026-12-13/rcm.txt, pdftotext -layout): the repertoire lines per
level (Celebration Series lists, pages headed 'Level N'), for matching pool files by composer and designator.

usage (import): level_windows(path) -> [(level, line_index, window_text)]"""
import re


def level_windows(path):
    lines = open(path, encoding='utf-8', errors='replace').read().split('\n')
    out = []
    lv = None
    for i, ln in enumerate(lines):
        m = re.match(r'^\s{25,}Level (\d+)\s*$', ln)
        if m:
            lv = int(m.group(1))
            continue
        if re.match(r'^\s*(CONTENTS|Complete Repertoire|Level \d+ Requirements)', ln) and 'Repertoire' not in ln:
            pass
        if lv is not None and 1 <= lv <= 10:
            out.append((lv, i, re.sub(r'\s+', ' ', ' '.join(lines[max(0, i - 1):i + 3]))))
    return out
