"""Copy the scan-checked pieces (scan_build.py output that passed scripts/mutopia/verify.ts) into the repo:
src/content/library/<id>.musicxml + src/content/library/scanChecked.ts (SCAN_META). A re-install replaces the files the
previous scanChecked.ts listed. Ids never change; an id already in another library file is refused.

usage: python -I scripts/omr/install_scan.py <outDir> <repo> [--classical]
(--classical: only the classical shelf's rows, scripts/omr/scan_rows_classical.py, into src/content/library/scanClassical.ts
(SCAN_CLASSICAL_META); --jazzroots: only scripts/omr/scan_rows_jazzroots.py's rows, into scanJazzRoots.ts
(SCAN_JAZZROOTS_META); without a flag both sets are left out of scanChecked.ts.)"""
import json
import os
import re
import shutil
import sys

sys.stdout.reconfigure(encoding='utf-8')
CLASSICAL = '--classical' in sys.argv
JAZZROOTS = '--jazzroots' in sys.argv
S, W = [a for a in sys.argv[1:] if a not in ('--classical', '--jazzroots')][:2]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scan_rows_classical import ROWS as CLASSICAL_ROWS  # noqa: E402
CLASSICAL_IDS = {r['id'] for r in CLASSICAL_ROWS}
from scan_rows_jazzroots import ROWS as JAZZROOTS_ROWS  # noqa: E402
JAZZROOTS_IDS = {r['id'] for r in JAZZROOTS_ROWS}
SHELF = 'classical' if CLASSICAL else 'jazzroots' if JAZZROOTS else 'base'
TARGET = {'classical': 'scanClassical.ts', 'jazzroots': 'scanJazzRoots.ts', 'base': 'scanChecked.ts'}


def shelf_of(k):
    return 'classical' if k in CLASSICAL_IDS else 'jazzroots' if k in JAZZROOTS_IDS else 'base'


v = json.load(open(os.path.join(S, '_verify.json'), encoding='utf-8'))
ok = sorted(k for k, r in v.items() if not r.get('crash') and r.get('ok') and r['roundTrip']['diff'] == 0 and r['zeroLength'] == 0
            and not r.get('ott', {}).get('diff') and not r.get('parseWarnings') and shelf_of(k) == SHELF)
lib = os.path.join(W, 'src', 'content', 'library')
others = set()
for f in ('mutopia.ts', 'imslpOmr.ts', 'chorales.ts', *(t for s, t in TARGET.items() if s != SHELF)):
    if os.path.exists(os.path.join(lib, f)):
        others |= set(re.findall(r"\{ id: '([^']+)'", open(os.path.join(lib, f), encoding='utf-8').read()))
prev = os.path.join(lib, TARGET[SHELF])
if os.path.exists(prev):
    for f in re.findall(r"file: '([^']+\.musicxml)'", open(prev, encoding='utf-8').read()):
        if os.path.exists(os.path.join(lib, f)):
            os.remove(os.path.join(lib, f))
metas = []
for k in ok:
    assert k not in others, f'{k} is already in the library'
    shutil.copyfile(os.path.join(S, f'{k}.musicxml'), os.path.join(lib, f'{k}.musicxml'))
    metas.append(json.load(open(os.path.join(S, f'{k}.meta.json'), encoding='utf-8')))
metas.sort(key=lambda m: (m['level'], not m['essential'], m['id']))


# SPEC-ETUDES §2.2: every piano étude carries an explicit part; a row without one gets its family's default
PART_OF_FAMILY = {'fingers': 'fingers', 'scales': 'fingers', 'advanced': 'fingers', 'arpeggios': 'figures', 'k-indep': 'figures', 'control': 'figures', 'accomp': 'figures'}
for _m in metas:
    if _m.get('type') == 'etude' and _m.get('instrument') == 'piano' and 'part' not in _m and _m.get('family') in PART_OF_FAMILY:
        _m['part'] = PART_OF_FAMILY[_m['family']]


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


lines = [
    '// The classical shelf (2026-12-09): pieces and studies transcribed from public-domain scans, checked bar by bar.',
    '// Rows: scripts/omr/scan_rows_classical.py; built and installed with --classical (scan_build.py, install_scan.py).',
    '// No OMR draft: each piece was read from the scan by hand into scripts/omr/scan-checks/<id>.txt (scantext.py',
    '// format), then compared bar by bar with a second public-domain edition where the record says so (editionCheck',
    "// 'single-source-hand-checked' = one scan only). Ornaments are not written out. qa stays 'unchecked'.",
    '',
    "import type { LibraryMeta } from '../../engine/library/schema';",
    '',
    'export const SCAN_CLASSICAL_META: LibraryMeta[] = [',
] if CLASSICAL else [
    '// The jazz roots shelf, scans the owner downloaded by hand (2026-12-10): pieces read bar by bar by hand from',
    '// public-domain first-edition scans (no Audiveris draft) into scripts/omr/scan-checks/<id>.txt (scantext.py format).',
    '// Rows: scripts/omr/scan_rows_jazzroots.py; built and installed with --jazzroots (scan_build.py, install_scan.py).',
    "// editionCheck 'single-source-hand-checked' (one scan only). qa stays 'unchecked'.",
    '',
    "import type { LibraryMeta } from '../../engine/library/schema';",
    '',
    'export const SCAN_JAZZROOTS_META: LibraryMeta[] = [',
] if JAZZROOTS else [
    '// Pieces transcribed from public-domain scans and checked bar by bar against the scan by hand (2026-12-08).',
    '// GENERATED by scripts/omr/ (scan_draft.py, scantext.py, scan_build.py, scripts/mutopia/verify.ts, install_scan.py).',
    '// The notes are the text files scripts/omr/scan-checks/<id>.txt: a first draft read by Audiveris 5.11 from the',
    '// scan, then every bar compared with the scan and corrected by hand. editionCheck says how many editions were',
    "// compared ('single-source-hand-checked': one scan only). Ornaments are not written out. qa stays 'unchecked'",
    '// until a person has checked the notes against a scan. Hanon Part I (hanon-vp-*): no OMR draft; the text files are',
    '// written by hanon_draft.py from the figures read on the Schirmer scan, then checked against it. Joplin, School of',
    "// Ragtime (joplin-school-of-ragtime-*, the jazz roots shelf): the 1908 first-edition raster scan, every bar read by",
    '// hand at 3x from the scan (the Audiveris draft a start only; no vector glyphs for a second reading).',
    '',
    "import type { LibraryMeta } from '../../engine/library/schema';",
    '',
    'export const SCAN_META: LibraryMeta[] = [',
]
lines += ['  ' + ts(m) + ',' for m in metas]
lines.append('];')
open(prev, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
print(len(metas), 'scan-checked pieces installed:', ', '.join(m['id'] for m in metas))
