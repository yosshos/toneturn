"""One LilyPond file -> MusicXML on stdout (no MIDI cross-check), plus the sounding notes as JSON on stderr-free line 1.
Used by tests/mutopiaOttava.test.ts: the converter's behaviour on a small score. Output: first line = JSON
{"notes": [[start quarter, midi, staff]...]} of the final events, then the MusicXML.
usage: python -I scripts/mutopia/ly2xml.py <file.ly>"""
import json
import os
import sys
from fractions import Fraction as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import check
import toxml
from lyparse import Parser

path = sys.argv[1]
p = Parser(path, os.path.dirname(path))
sc = [s for s in p.scores if s['layout']][0]
tl = check.evaluate(p, sc)
evs = check.ly_notes(tl, False, False)
xml, info, final, _segs = toxml.build(tl, evs, None, 'probe')
names = [s for s in tl.staves if s in {e.staff for e in final}]
notes = sorted([[str(x.t * 4), x.p.midi(), 1 if x.staff == names[0] else 2] for x in final if not x.grace], key=lambda r: (F(r[0]), r[1], r[2]))
print(json.dumps({'notes': notes, 'octaveLines': info['octaveLines']}))
print(xml)
