"""The silent hand-load log, read back (docs/SPEC-HAND-LOAD.md; owner 2026-12-24): how often each cause of a drop was called, and what
happened next. READ-ONLY: one SELECT, aggregate output, no ids, emails or tokens printed. Worth running after about 15 sessions.

Usage (from the main repo root, where .env.local lives):  python -I scripts/analysis/handLoadReport.py [--days N]
A saved export instead of the database:                   python -I scripts/analysis/handLoadReport.py --file rows.json

WHICH TAKES COUNT. Only rows that hold `d.hl`. Before 0.265 a paused take was not kept, so the older rows lean to clean takes (the owner:
about half of his takes, mostly the failing ones, were never recorded). `hl` is written only by versions after 0.265, so a row with it
comes from the log that keeps paused takes; a row without it is counted in the first line and used nowhere."""
import collections, datetime as D, json, pathlib, re, sys, urllib.request

REF = 'jgmahngenrpqnvbvpztf'
GAP = 2 * 3600          # a new session (sessions, not days)
REST, OTHER = 120, 60   # dropCause.ts REST_MIN_S / OTHER_WORK_S
CAUSES = ['load', 'theory', 'reading', 'technique', 'accident', 'unclear']


def query(sql):
    assert re.match(r'^\s*select\b', sql, re.I)
    env = pathlib.Path('.env.local').read_text(encoding='utf-8')
    tok = re.search(r'^\s*SUPABASE_TOKEN\s*=\s*(.+)$', env, re.M).group(1).strip().strip('"').strip("'")
    req = urllib.request.Request(f'https://api.supabase.com/v1/projects/{REF}/database/query', data=json.dumps({'query': sql}).encode(),
                                 headers={'Authorization': f'Bearer {tok}', 'User-Agent': 'toneturn-db', 'Content-Type': 'application/json'}, method='POST')
    return json.loads(urllib.request.urlopen(req).read().decode())


def rows(argv):
    if '--file' in argv:
        return json.loads(pathlib.Path(argv[argv.index('--file') + 1]).read_text(encoding='utf-8'))
    days = int(argv[argv.index('--days') + 1]) if '--days' in argv else 120
    # the learner is a running number here, never an id
    return query("select dense_rank() over (order by user_id) u, kind, item_id, at, verdict, tempo, d->'hl' hl, (d->>'dur')::float dur "
                 f"from toneturn_take_details where kind in ('drill','piece') and at > now() - interval '{days} days' order by at")


def secs(s):
    return D.datetime.fromisoformat(s.replace('Z', '+00:00').replace(' ', 'T').replace('+00:00', '+00').replace('+00', '+00:00')).timestamp()


def hand(hl):
    return 'RL' if 'R' in hl and 'L' in hl else 'R' if 'R' in hl else 'L'


def err(hl):
    return sum(hl.get('h2') or [0, 0]) / 2


def pct(n, of):
    return f'{n}/{of} ({round(100 * n / of)} %)' if of else '0'


def fits(cause, a, b):
    """Did the next take of the same exercise behave as the cause says it should? None: that take cannot tell."""
    same = bool(a['tempo'] and b['tempo']) and abs(b['tempo'] - a['tempo']) <= 0.05 * a['tempo']
    clean = b['verdict'] == 'clean'
    if cause == 'load':       # back after a rest or the other hand's work, at the same tempo: at least half better
        return err(b['hl']) <= err(a['hl']) / 2 if same and b['rested'] else None
    if cause == 'accident':   # the very next one is clean
        return clean
    if cause == 'technique':  # slower it holds
        return clean if a['tempo'] and b['tempo'] and b['tempo'] < 0.95 * a['tempo'] else None
    if cause in ('theory', 'reading'):  # playing it again, or slower, does not mend it by itself
        return not clean
    return None


def main(argv):
    every = rows(argv)
    log = [r for r in every if r.get('hl')]
    print(f'takes read {len(every)}; counted (with the load record, so from a version that keeps paused takes): {len(log)}')
    if not log:
        print('Nothing to report yet.')
        return
    for r in log:
        r['t'] = secs(r['at'])
        r['h'] = hand(r['hl'])
    by = collections.defaultdict(list)
    for r in log:
        by[r['u']].append(r)
    sessions, called, dropped, nxt, ok, tell, lead = 0, collections.Counter(), collections.Counter(), collections.defaultdict(collections.Counter), collections.Counter(), collections.Counter(), collections.Counter()
    loads = collections.defaultdict(list)
    share = collections.Counter()
    for xs in by.values():
        xs.sort(key=lambda r: r['t'])
        last = None
        for i, r in enumerate(xs):
            if last is None or r['t'] - last > GAP:
                sessions += 1
            last = r['t']
            for h in 'RL':
                if h in r['hl']:
                    share[h] += (r['dur'] or 0) / 60000
            if r['verdict'] != 'stopped':
                top = max(r['hl'][h][2] for h in 'RL' if h in r['hl'])
                loads['clean' if r['verdict'] == 'clean' else 'not clean'].append((top, r['hl'].get('rr', 0)))
            k = r['hl'].get('k')
            if not k:
                continue
            called[k] += 1
            dropped[k] += r['hl'].get('d', 0)
            if k == 'unclear' and r['hl'].get('t'):
                lead[r['hl']['t']] += 1
            b = next((x for x in xs[i + 1:] if x['item_id'] == r['item_id'] and x['kind'] == r['kind'] and x['verdict'] != 'stopped'), None)
            if b is None or b['t'] - r['t'] > GAP:
                nxt[k]['not played again in the session'] += 1
                continue
            between = [x for x in xs[i + 1:] if x['t'] < b['t'] and x['h'] in 'RL' and x['h'] != r['h']]
            gap = b['t'] - r['t']
            b = dict(b, rested=gap >= REST or (bool(between) and gap >= OTHER))
            word = 'clean' if b['verdict'] == 'clean' else 'better' if err(b['hl']) <= err(r['hl']) / 2 else 'the same or worse'
            nxt[k][word + (', after the other hand or a rest' if b['rested'] else ', at once')] += 1
            f = fits(k, r, b)
            if f is not None:
                tell[k] += 1
                ok[k] += f
    n = sum(called.values())
    print(f'learners {len(by)}, sessions {sessions}, takes stopped {sum(1 for r in log if r["verdict"] == "stopped")}, not clean {n}')
    print(f'minutes: right hand {share["R"]:.0f}, left hand {share["L"]:.0f} (hands together count for both)')
    print(f'best speed known from the learner\'s own takes: {pct(sum(1 for r in log if not r["hl"].get("pr")), len(log))}; velocity measured: {pct(sum(1 for r in log if r["hl"].get("c") == "full"), len(log))}')
    print('\nWhat each take that was not clean was called, and what the next take of the same exercise did:')
    for k in CAUSES:
        if not called[k]:
            print(f'  {k:10} never')
            continue
        print(f'  {k:10} {pct(called[k], n)}; {dropped[k]} a drop from something known; as the cause predicts: {pct(ok[k], tell[k]) if tell[k] else "no take that can tell"}')
        for w, c in nxt[k].most_common():
            print(f'             {c:4} {w}')
    if lead:
        print('  of the unclear ones, the leading cause was: ' + ', '.join(f'{k} {c}' for k, c in lead.most_common()))
    print('\nLoad at the start of a take against its result (near the hand\'s best speed only, tempo ratio 0.9 and over):')
    for lo, hi in [(0, 0.3), (0.3, 0.6), (0.6, 0.8), (0.8, 99)]:
        good = sum(1 for l, r in loads['clean'] if lo <= l < hi and r >= 0.9)
        bad = sum(1 for l, r in loads['not clean'] if lo <= l < hi and r >= 0.9)
        print(f'  load {lo} to {hi if hi < 9 else "more"}: not clean {pct(bad, good + bad)}')
    print('\nRead with care: every threshold behind these calls is a guess, and few learners stand behind the numbers.')


main(sys.argv[1:])
