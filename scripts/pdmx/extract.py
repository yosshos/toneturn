"""Pull chosen scores out of the PDMX archive (Zenodo 15571083, MuseScore.com public-domain / CC0 MusicXML, CC BY 4.0 dataset).
The archive and the files are untrusted data: members are only copied byte for byte (never executed, never extracted by path).
A name already in <outDir> is skipped; a cut-off archive (download still running) is read as far as it goes.

usage: python -I scripts/pdmx/extract.py <mxl.tar.gz> <wanted.json: {name: 'mxl/1/30/Qm...mxl'}> <outDir>"""
import json
import os
import sys
import tarfile

arc, wanted_file, out = sys.argv[1:4]
wanted = json.load(open(wanted_file, encoding='utf-8'))
os.makedirs(out, exist_ok=True)
want = {v.lstrip('./'): k for k, v in wanted.items() if not os.path.exists(os.path.join(out, k + '.mxl'))}
need = len(want)
found = 0
try:
    with tarfile.open(arc) as t:
        for m in t:
            n = m.name.lstrip('./')
            if n in want and m.isfile():
                open(os.path.join(out, want[n] + '.mxl'), 'wb').write(t.extractfile(m).read())
                found += 1
                print('got', want[n], m.size)
                if found == need:
                    break
except (EOFError, tarfile.ReadError) as e:
    print('archive ends early:', e)
print(found, 'of', need)
