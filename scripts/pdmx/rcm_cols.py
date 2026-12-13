"""RCM Piano Syllabus 2022: the 'Complete Repertoire' lists, read COLUMN BY COLUMN (PyMuPDF line boxes; page split at x = 306)
so that neighbouring entries of the two columns are never joined. One TSV row per piece:
level, page, column, composer-or-collection header, collection, piece line.

usage: python -I scripts/pdmx/rcm_cols.py <syllabus.pdf> <out.tsv> [max level]"""
import re
import sys

import fitz  # PyMuPDF

sys.stdout.reconfigure(encoding='utf-8')
MID = 306.0
HEAD = re.compile(r'^(Preparatory A|Preparatory B|Level (\d+))$')


def page_level(p):
    """The page heading (a centred line at the top) -> level key, or None"""
    for b in p.get_text('blocks'):
        if b[1] < 50 and 150 < b[0] < 400:
            t = b[4].strip().split('\n')[0].strip()
            m = HEAD.match(t)
            if m:
                return t
    return None


def column_lines(p):
    """(column, y, x0, text) of every text line below the header, bullets (ZapfDingbats l / u / n) kept as a leading mark."""
    out = []
    for blk in p.get_text('dict')['blocks']:
        for ln in blk.get('lines', []):
            spans = ln['spans']
            if not spans:
                continue
            x0, y0 = ln['bbox'][0], ln['bbox'][1]
            if y0 < 48 or y0 > 745:
                continue
            txt = ''
            for s in spans:
                t = s['text']
                if 'Zapf' in s['font'] or 'Dingbat' in s['font'] or 'Wingding' in s['font']:
                    t = '*'
                txt += t
            txt = txt.strip()
            if txt:
                out.append((0 if x0 < MID else 1, round(y0), round(x0), txt))
    return out


def main(path, out, maxlv):
    d = fitz.open(path)
    rows = []
    for i, p in enumerate(d):
        lv = page_level(p)
        if lv is None:
            continue
        n = 0 if lv == 'Preparatory A' else 0.5 if lv == 'Preparatory B' else int(lv.split()[1])
        if n > maxlv:
            continue
        lines = column_lines(p)
        for col in (0, 1):
            cl = sorted((l for l in lines if l[0] == col), key=lambda l: (l[1], l[2]))
            base = min((l[2] for l in cl), default=0)
            head, coll = '', ''
            for _, y, x, t in cl:
                ind = x - base
                bullet = t.startswith('*')
                if bullet or ind > 20:
                    rows.append((lv, i + 1, col, head, coll, t.lstrip('* ').strip()))
                elif ind < 8:
                    # a flush-left line: composer ("Surname, Given"), or a collection title (ends with a publisher code / has a comma-less title)
                    if re.match(r"^[A-ZÀ-Ý][^,]*, [A-ZÀ-Ý]", t) and not re.search(r'\b[A-Z]{3}\)?$', t):
                        head, coll = t, ''
                    else:
                        coll = t
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        for r in rows:
            f.write('\t'.join(str(x) for x in r) + '\n')
    print(len(rows), 'rows')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 4)
