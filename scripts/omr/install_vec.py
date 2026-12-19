"""Add the études read by scripts/omr/vecscore.py + check.py to the library WITHOUT touching the records already in
src/content/library/imslpOmr.ts (install.py rewrites that whole file from one OMR run; this one appends): copies
<id>.musicxml and adds the record (sorted by id among the Burgmüller ones, after the existing records). An id already in
the piano library is refused. The record's `part` and `level` come from manifest_omr.py (check.py puts them in the meta).

usage: python -I scripts/omr/install_vec.py <outDir> <repo> <id> [<id> ...]"""
import json
import os
import re
import shutil
import sys

sys.stdout.reconfigure(encoding='utf-8')
S, W, IDS = sys.argv[1], sys.argv[2], sys.argv[3:]
lib = os.path.join(W, 'src', 'content', 'library')
v = json.load(open(os.path.join(S, '_verify.json'), encoding='utf-8'))
path = os.path.join(lib, 'imslpOmr.ts')
text = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in text
text = text.replace('\r\n', '\n')
have = set(re.findall(r"\{ id: '([^']+)'", text)) | set(re.findall(r"\{ id: '([^']+)'", open(os.path.join(lib, 'mutopia.ts'), encoding='utf-8').read()))


def ts(x):
    if isinstance(x, dict):
        return '{ ' + ', '.join(f'{k}: {ts(y)}' for k, y in x.items()) + ' }'
    if isinstance(x, list):
        return '[' + ', '.join(ts(y) for y in x) + ']'
    if isinstance(x, bool):
        return 'true' if x else 'false'
    if isinstance(x, (int, float)):
        return str(x)
    return "'" + str(x).replace('\\', '\\\\').replace("'", "\\'") + "'"


new = []
for eid in sorted(IDS):
    r = v[eid]
    assert not r.get('crash') and r.get('ok') and r['roundTrip']['diff'] == 0 and r['zeroLength'] == 0 and not r.get('ott', {}).get('diff') and not r.get('parseWarnings'), eid
    assert eid not in have, f'{eid} is already in the library'
    meta = json.load(open(os.path.join(S, f'{eid}.meta.json'), encoding='utf-8'))
    assert meta.get('part') in ('fingers', 'figures'), eid
    shutil.copyfile(os.path.join(S, f'{eid}.musicxml'), os.path.join(lib, f'{eid}.musicxml'))
    new.append('  ' + ts(meta) + ',')
end = text.rindex('];')
text = text[:end] + '\n'.join(new) + '\n' + text[end:]
open(path, 'w', encoding='utf-8', newline='').write(text.replace('\n', '\r\n') if crlf else text)
print(len(new), 'études added')
