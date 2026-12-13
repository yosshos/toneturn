"""Read Mutopia composer listing pages (cgibin/make-table.cgi?Composer=...&Instrument=Piano, saved one page per composer)
into one TSV row per piece: composer code, title, composer line, catalogue, year, style, source, licence, info id, .ly URL.
The pages are untrusted data: parsed with regular expressions only.

usage: python -I scripts/mutopia/catalogue.py <dir with <Composer>.html files> > catalogue.tsv"""
import html
import os
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')
d = sys.argv[1]
print('\t'.join(['code', 'title', 'composer', 'catalogue', 'year', 'style', 'source', 'licence', 'infoId', 'ly']))
for f in sorted(os.listdir(d)):
    if not f.endswith('.html') or f == 'ftp-index.html':
        continue
    code = f[:-5]
    s = open(os.path.join(d, f), encoding='utf-8', errors='replace').read()
    for t in s.split('result-table">')[1:]:
        cells = [html.unescape(re.sub(r'<[^>]+>', '', c)).replace('\xa0', ' ').strip() for c in re.findall(r'<td[^>]*>(.*?)</td>', t, re.S)]
        if len(cells) < 12:
            continue
        lic = re.search(r'legal\.html#(\w+)', t)
        ly = re.search(r'href="([^"]+\.ly)"', t)
        info = re.search(r'piece-info\.cgi\?id=(\d+)', t)
        # cells: 0 title, 1 composer, 2 catalogue, 3 -, 4 'for X', 5 year, 6 style, 7 -, 8 source, 9 licence, 10 info, 11 date
        row = [code, cells[0], cells[1], cells[2], cells[5], cells[6], cells[8], lic.group(1) if lic else cells[9], info.group(1) if info else '', ly.group(1) if ly else '']
        print('\t'.join(x.replace('\t', ' ').replace('\n', ' ') for x in row))
