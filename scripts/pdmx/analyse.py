"""First check of PDMX MusicXML files (MuseScore exports): parts, staves, bars, key / time changes, tempo marks, ornaments,
and the bar-sum rule of scripts/omr/check.py (every voice of every bar fills the bar; a pickup bar and its closing short bar
are the only short bars allowed). Prints one block per file. Files are untrusted data: parsed only (entities refused).

usage: python -I scripts/pdmx/analyse.py <file.mxl ...>"""
import os
import sys
from collections import Counter, defaultdict
from fractions import Fraction as F

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'omr'))
import mxl  # noqa: E402


def analyse(path):
    root, parts = mxl.parse(path)
    res = {'file': os.path.basename(path), 'parts': len(parts)}
    res['title'] = (root.findtext('work/work-title') or root.findtext('movement-title') or '').strip()
    res['creators'] = [(c.get('type'), (c.text or '').strip()) for c in root.findall('identification/creator')]
    res['rights'] = [(r.text or '').strip() for r in root.findall('identification/rights')]
    res['software'] = (root.findtext('identification/encoding/software') or '').strip()
    p = parts[0]
    res['bars'] = len(p)
    staves = {n['staff'] for b in p for n in b['notes']}
    res['staves'] = sorted(staves)
    keys, times = [], []
    bad, short = [], []
    sums = []
    for b in p:
        st = b['state']
        if not keys or keys[-1][1] != st['key']:
            keys.append((b['index'] + 1, st['key']))
        if not times or times[-1][1] != st['time']:
            times.append((b['index'] + 1, st['time']))
        full = F(st['time'][0] * 4, st['time'][1])
        tot = defaultdict(F)
        iv = defaultdict(list)
        for n in b['notes']:
            if n['grace'] or n['chord']:
                continue
            tot[(n['staff'], n['voice'])] += n['dur']
            iv[(int(n['voice']) - 1) // 4].append((n['at'], n['at'] + n['dur']))  # MuseScore: voices 1-4 staff 1, 5-8 staff 2 (a note may be drawn on the other staff)
        # per staff: the voices together cover the bar from 0 to its length, and no voice runs past it
        cover = {}
        for stf, xs in iv.items():
            xs.sort()
            t, gap = F(0), False
            for a_, e_ in xs:
                if a_ > t:
                    gap = True
                t = max(t, e_)
            cover[stf] = (t, gap)
        over = [k for k, x in tot.items() if x > full]
        sums.append((full, cover, over))
    # a MuseScore export leaves a further voice's rests out, so a voice may stop early; what must hold is full cover of every
    # staff and no voice past the bar. A short bar is allowed at the start, at the end and when its neighbour carries the rest
    # of it (a bar split by a repeat sign).
    for i, (full, cover, over) in enumerate(sums):
        if not cover:
            bad.append((i + 1, 'empty', str(full)))
            continue
        problems = [(stf, str(t), 'gap' if gap else '') for stf, (t, gap) in cover.items() if t != full or gap] + [('over', k) for k in over]
        if not problems:
            continue
        edge = i == 0 or i == len(sums) - 1
        paired = any(0 <= j < len(sums) and sums[j][1] and set(sums[j][1]) == set(cover)
                     and all(cover[stf][0] + sums[j][1][stf][0] == full for stf in cover) for j in (i - 1, i + 1))
        (short if (edge or paired) else bad).append((i + 1, problems[:3], str(full)))
    res['keys'], res['times'] = keys, times
    res['badBars'] = bad
    res['shortEnds'] = short
    # tempo and ornaments, read straight from the XML
    tempos, words, orn = [], [], Counter()
    for m in root.iter('measure'):
        for d in m.iter('direction'):
            s = d.find('sound')
            if s is not None and s.get('tempo'):
                tempos.append((m.get('number'), float(s.get('tempo'))))
            for w in d.iter('words'):
                if (w.text or '').strip():
                    words.append((m.get('number'), w.text.strip()))
            mm = d.find('direction-type/metronome')
            if mm is not None:
                words.append((m.get('number'), 'metronome ' + (mm.findtext('beat-unit') or '') + '=' + (mm.findtext('per-minute') or '')))
        for s in m.iter('sound'):
            if s.get('tempo') and (m.get('number'), float(s.get('tempo'))) not in tempos:
                tempos.append((m.get('number'), float(s.get('tempo'))))
    for tag in ('trill-mark', 'mordent', 'inverted-mordent', 'turn', 'inverted-turn', 'delayed-turn', 'tremolo', 'wavy-line', 'arpeggiate', 'fermata'):
        c = sum(1 for _ in root.iter(tag))
        if c:
            orn[tag] = c
    orn['grace'] = sum(1 for _ in root.iter('grace'))
    res['tempos'] = tempos[:6]
    res['words'] = words[:8]
    res['orn'] = {k: v for k, v in orn.items() if v}
    res['repeats'] = sum(1 for b in p if b['repeat_end'])
    res['endings'] = sum(1 for b in p if b['ending'])
    res['notes'] = sum(1 for b in p for n in b['notes'] if 'midi' in n)
    mids = [n['midi'] for b in p for n in b['notes'] if 'midi' in n]
    res['range'] = (min(mids), max(mids)) if mids else None
    return res


if __name__ == '__main__':
    for f in sys.argv[1:]:
        try:
            r = analyse(f)
        except Exception as e:  # noqa: BLE001
            print(f, 'ERROR', e)
            continue
        print(r['file'], '|', r['title'], '|', r['creators'], '|', r['software'])
        print('  rights:', r['rights'])
        print('  parts', r['parts'], 'staves', r['staves'], 'bars', r['bars'], 'notes', r['notes'], 'range', r['range'], 'repeats', r['repeats'], 'endings', r['endings'])
        print('  keys', r['keys'], 'times', r['times'])
        print('  tempo', r['tempos'], 'words', r['words'])
        print('  ornaments', r['orn'])
        print('  BAD bars', len(r['badBars']), r['badBars'][:4], '| short ends', r['shortEnds'])
