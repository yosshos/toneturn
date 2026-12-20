"""Evaluate a parsed LilyPond score: absolute pitches (\\relative, \\fixed, \\transpose, q), then a timeline of note
events per staff and thread, global time / key / partial events, marks (dynamics, hairpins, pedal) and repeats."""
from fractions import Fraction as F

from lylex import LyError
from lyparse import P

FIFTHS_OF_STEP = {0: 0, 1: 2, 2: 4, 3: -1, 4: 1, 5: 3, 6: 5}  # C D E F G A B (naturals) in fifths
MODE_OFFSET = {'major': 0, 'minor': -3, 'ionian': 0, 'aeolian': -3, 'dorian': -2, 'phrygian': -4, 'lydian': 1,
               'mixolydian': -1, 'locrian': -5}
NATURAL = (0, 2, 4, 5, 7, 9, 11)


def key_fifths(p, mode):
    if mode not in MODE_OFFSET:
        raise LyError(f'key mode {mode}')
    return FIFTHS_OF_STEP[p.s] + 7 * p.a + MODE_OFFSET[mode]


def transpose_pitch(p, a, b):
    dd = b.steps() - a.steps()
    sd = b.midi() - a.midi()
    st = p.steps() + dd
    o, s = divmod(st, 7)
    nat = 60 + 12 * o + NATURAL[s]
    return P(o, s, p.midi() + sd - nat)


def rel_pitch(prev, e):
    if e['check'] is not None:
        # an octave check (g='') puts the note in the checked octave (LilyPond warns and corrects): marks as absolute
        return P(e['check'] - 1, e['s'], e['a'])
    up = P(prev.o + (1 if prev.s > e['s'] else 0), e['s'], e['a'])
    down = P(prev.o - (1 if prev.s < e['s'] else 0), e['s'], e['a'])
    h = prev.steps()
    n = up if abs(up.steps() - h) < abs(down.steps() - h) else down
    return P(n.o + e['marks'], n.s, n.a)


class PitchPass:
    def __init__(self, version=None):
        self.last_chord = None
        # \relative without a pitch: from c' before LilyPond 2.18, from f since
        self.rel_default = P(0, 0, 0) if version and version < (2, 17, 0) else P(-1, 3, 0)

    def run(self, node):
        return self.pp(node, {'mode': 'abs', 'ref': None, 'fixed': None})

    def entry(self, e, c):
        if c['mode'] == 'abs':
            return P(e['check'] - 1 if e['check'] is not None else e['marks'] - 1, e['s'], e['a'])
        if c['mode'] == 'fixed':
            return P(c['fixed'].o + e['marks'], e['s'], e['a'])
        p = rel_pitch(c['ref'], e)
        c['ref'] = p
        return p

    def pp(self, n, c):
        k = n[0]
        if k == 'note':
            _, ents, d, posts = n
            ps = []
            first = None
            saved = c['ref']
            for e in ents:
                p = self.entry(e, c)
                if first is None:
                    first = p
                ps.append((p, e.get('posts', [])))
            if c['mode'] == 'rel' and len(ents) > 1:
                c['ref'] = first
            if len(ents) > 1:
                self.last_chord = [p for p, _ in ps]
            return ('N', ps, d, posts)
        if k == 'prest':
            self.entry(n[1], c)
            return ('rest', n[2], n[3])
        if k == 'q':
            if not self.last_chord:
                raise LyError('q without a chord')
            return ('N', [(p, []) for p in self.last_chord], n[1], n[2])
        if k in ('seq',):
            return ('seq', [self.pp(x, c) for x in n[1]])
        if k == 'sim':
            return ('sim', [self.pp(x, c) for x in n[1]])
        if k == 'voices':
            return ('voices', [self.pp(x, c) for x in n[1]])
        if k == 'rel':
            ref = n[1] if n[1] is not None else self.rel_default
            c2 = {'mode': 'rel', 'ref': ref, 'fixed': None}
            # a \relative nested in another is independent, and the outer one carries on from its own last pitch as if
            # the nested block were not there (LilyPond's Relative_octave_music hands back the pitch it was given;
            # Mutopia's own MIDI agrees: Grieg Op. 65/6 after \lowerrepeated)
            return self.pp(n[2], c2)
        if k == 'fixed':
            c2 = {'mode': 'fixed', 'ref': None, 'fixed': n[1]}
            return self.pp(n[2], c2)
        if k == 'abs':
            return self.pp(n[1], {'mode': 'abs', 'ref': None, 'fixed': None})
        if k == 'transpose':
            inner = self.pp(n[3], c)
            return transpose_node(inner, n[1], n[2])
        if k == 'repeat':
            body = self.pp(n[3], c)
            alts = [self.pp(a, c) for a in n[4]]
            return ('repeat', n[1], n[2], body, alts)
        if k == 'scale':
            return ('scale', n[1], self.pp(n[2], c))
        if k == 'grace':
            return ('grace', n[1], self.pp(n[2], c))
        if k == 'aftergrace':
            return ('aftergrace', self.pp(n[1], c), self.pp(n[2], c))
        if k == 'ctx':
            return ('ctx', n[1], n[2], self.pp(n[3], c), n[4])
        if k == 'unfold':
            return ('unfold', self.pp(n[1], c))
        if k == 'key':
            return n
        return n


def transpose_node(n, a, b):
    k = n[0]
    if k == 'N':
        return ('N', [(transpose_pitch(p, a, b), po) for p, po in n[1]], n[2], n[3])
    if k == 'key':
        return ('key', transpose_pitch(n[1], a, b), n[2])
    if k in ('seq', 'sim', 'voices'):
        return (k, [transpose_node(x, a, b) for x in n[1]])
    if k == 'repeat':
        return ('repeat', n[1], n[2], transpose_node(n[3], a, b), [transpose_node(x, a, b) for x in n[4]])
    if k in ('scale', 'grace'):
        return (k, n[1], transpose_node(n[2], a, b))
    if k == 'aftergrace':
        return (k, transpose_node(n[1], a, b), transpose_node(n[2], a, b))
    if k == 'ctx':
        return ('ctx', n[1], n[2], transpose_node(n[3], a, b), n[4])
    if k == 'unfold':
        return ('unfold', transpose_node(n[1], a, b))
    return n


class Ev:
    __slots__ = ('t', 'dur', 'p', 'staff', 'thread', 'role', 'grace', 'tie', 'posts', 'gidx', 'merged', 'id', 'open_tie', 'tie_open', 'home', 'ott')

    def __init__(self, **kw):
        for k in self.__slots__:
            setattr(self, k, kw.get(k))


class Timeline:
    """The timeline walk. Times are Fractions of a whole note."""

    def __init__(self, unfold=False, implicit_staff=False):
        # implicit_staff (guitar): notes written outside any \new Staff go to one implicit staff, as in LilyPond
        self.implicit_staff = implicit_staff
        self.events = []
        self.marks = []  # (t, staff, thread, kind, value)
        self.times = []  # (t, n, d)
        self.partials = []  # (t, dur)
        self.keys = []  # (t, fifths)
        self.repeats = []  # dict(start, end, alts=[(s,e)], n)
        self.staves = []  # names in declaration order
        self.thread_staff = {}
        self.thread_home = {}
        self.thread_role = {}
        self.unfold_all = unfold
        self.nthreads = 0
        self.gseq = 0
        self.orn = 0
        self.tremolo = 0
        self.end = F(0)

    def new_thread(self, base, role):
        self.nthreads += 1
        tid = f'{base}#{self.nthreads}'
        return tid

    def staff_of(self, thread):
        return self.thread_staff.get(thread)

    def run(self, node):
        self.thread_staff['top'] = None
        if self.implicit_staff:
            self.thread_staff['top'] = '@staff0'
            self.staves.append('@staff0')
        e = self.ev(node, F(0), {'thread': 'top', 'scale': F(1), 'grace': None, 'unfold': self.unfold_all})
        self.end = max(self.end, e)
        return self

    def add_marks(self, t, ctx, posts):
        for po in posts:
            if po[0] in ('dyn', 'hair', 'ped', 'uc'):
                self.marks.append((t, self.staff_of(ctx['thread']), ctx['thread'], po[0], po[1]))

    def ev(self, n, t, ctx):
        k = n[0]
        if k == 'seq':
            for x in n[1]:
                t = self.ev(x, t, ctx)
            return t
        if k == 'sim':
            end = t
            for x in n[1]:
                end = max(end, self.ev(x, t, ctx))
            return end
        if k == 'voices':
            end = t
            for i, x in enumerate(n[1]):
                # << a \ b >> enters the staff's voices "1", "2" ... (the same contexts each time)
                tid = f"{self.staff_of(ctx['thread'])}|{i + 1}"
                self.nthreads += 1
                self.thread_staff[tid] = self.staff_of(ctx['thread'])
                self.thread_home.setdefault(tid, self.thread_home.get(ctx['thread'], self.staff_of(ctx['thread'])))
                self.thread_role[tid] = i + 1
                c2 = dict(ctx, thread=tid)
                end = max(end, self.ev(x, t, c2))
            return end
        if k == 'N':
            _, ps, d, posts = n
            d = d * ctx['scale']
            staff = self.staff_of(ctx['thread'])
            if staff is None:
                raise LyError('a note outside any staff')
            tie_all = any(po[0] == 'tie' for po in posts)
            if ctx['grace']:
                self.gseq += 1
            for p, nposts in ps:
                allposts = list(posts) + list(nposts)
                if any(po[0] == 'orn' for po in allposts):
                    self.orn += 1
                if any(po[0] == 'tremolo' for po in allposts):
                    self.tremolo += 1
                self.events.append(Ev(t=t, dur=d, p=p, staff=staff, thread=ctx['thread'], home=self.thread_home.get(ctx['thread'], staff),
                                      role=self.thread_role.get(ctx['thread'], 0), grace=ctx['grace'],
                                      tie=tie_all or any(po[0] == 'tie' for po in nposts),
                                      posts=allposts if len(ps) == 1 else list(nposts) + [po for po in posts if po[0] not in ('fing',)],
                                      gidx=self.gseq if ctx['grace'] else None))
            if not ctx['grace']:
                self.add_marks(t, ctx, posts)
                return t + d
            return t
        if k in ('rest', 'skip', 'mmrest'):
            d = n[1]
            if d is None:
                raise LyError('skip without duration')
            d = d * ctx['scale']
            if ctx['grace']:
                return t
            self.add_marks(t, ctx, n[2])
            return t + d
        if k == 'posts':
            self.add_marks(t, ctx, n[1])
            return t
        if k == 'ctx':
            _, typ, name, m, is_new = n
            if typ == 'Staff':
                cur = self.staff_of(ctx['thread'])
                if name is None and not is_new and cur:
                    nm = cur  # \context Staff inside a staff: the same staff
                else:
                    nm = name if name is not None else f'@staff{len(self.staves) + 1}'
                if nm not in self.staves:
                    self.staves.append(nm)
                tid = f'staff:{nm}'
                if not is_new and tid in self.thread_staff:
                    pass
                self.thread_staff.setdefault(tid, nm)
                self.thread_staff[tid] = nm
                self.thread_home.setdefault(tid, nm)
                self.thread_role.setdefault(tid, 0)
                return self.ev(m, t, dict(ctx, thread=tid))
            if typ in ('PianoStaff', 'GrandStaff', 'StaffGroup', 'Score', 'ChoirStaff'):
                return self.ev(m, t, ctx)
            if typ == 'Voice':
                if name is not None and not is_new:
                    tid = f"voice:{self.staff_of(ctx['thread'])}:{name}"
                else:
                    tid = self.new_thread(f'voice:{name}', 0)
                if tid not in self.thread_staff or self.thread_staff[tid] is None:
                    self.thread_staff[tid] = self.staff_of(ctx['thread'])
                self.thread_home.setdefault(tid, self.thread_home.get(ctx['thread'], self.staff_of(ctx['thread'])))
                self.thread_role.setdefault(tid, 0)
                return self.ev(m, t, dict(ctx, thread=tid))
            if typ == 'Dynamics':
                tid = self.new_thread('dyn', 0)
                self.thread_staff[tid] = 0
                return self.ev_dyn(m, t, dict(ctx, thread=tid))
            if typ in ('Lyrics', 'FiguredBass', 'ChordNames', 'NullVoice'):
                return t
            raise LyError(f'context {typ}')
        if k == 'change':
            if ctx['thread'] == 'top':
                raise LyError('\\change Staff outside a voice')
            self.thread_staff[ctx['thread']] = n[1]
            return t
        if k == 'time':
            self.times.append((t, n[1], n[2]))
            return t
        if k == 'partial':
            self.partials.append((t, n[1]))
            return t
        if k == 'mpos':
            self.partials.append((t, ('mpos', n[1])))
            return t
        if k == 'ottava':
            # a Staff property: the octave line of the staff this voice is in (printed only, never a pitch change)
            staff = self.staff_of(ctx['thread'])
            if staff is None:
                raise LyError('\\ottava outside any staff')
            self.marks.append((t, staff, ctx['thread'], 'ott', n[1]))
            return t
        if k == 'key':
            self.keys.append((t, key_fifths(n[1], n[2])))
            return t
        if k == 'scale':
            return self.ev(n[2], t, dict(ctx, scale=ctx['scale'] * n[1]))
        if k == 'grace':
            self.ev(n[2], t, dict(ctx, grace=n[1]))
            return t
        if k == 'aftergrace':
            e = self.ev(n[1], t, ctx)
            self.ev(n[2], e, dict(ctx, grace='afterGrace'))
            return e
        if k == 'unfold':
            return self.ev(n[1], t, dict(ctx, unfold=True))
        if k == 'repeat':
            _, typ, cnt, body, alts = n
            if typ in ('unfold', 'percent', 'tremolo') or (typ == 'volta' and ctx['unfold']):
                if typ == 'tremolo':
                    # \repeat tremolo n { a b }: the notes alternate n times, the written values are kept
                    for i in range(cnt):
                        t = self.ev(body, t, ctx)
                    return t
                for i in range(cnt):
                    t = self.ev(body, t, ctx)
                    if alts:
                        ai = max(0, i - (cnt - len(alts)))
                        t = self.ev(alts[ai], t, ctx)
                return t
            if typ != 'volta':
                raise LyError(f'repeat {typ}')
            s = t
            t = self.ev(body, t, ctx)
            be = t
            ar = []
            for a in alts:
                a0 = t
                t = self.ev(a, t, ctx)
                ar.append((a0, t))
            rec = {'start': s, 'end': be, 'alts': ar, 'n': cnt}
            if rec not in self.repeats:
                self.repeats.append(rec)
            return t
        raise LyError(f'eval: {k}')

    def ev_dyn(self, n, t, ctx):
        """A Dynamics context: only marks and time."""
        k = n[0]
        if k in ('rest', 'skip', 'mmrest'):
            d = n[1] * ctx['scale']
            self.add_marks(t, ctx, n[2])
            return t + d
        if k == 'N':
            # a note in a Dynamics context is not printed or played: only its time counts
            self.add_marks(t, ctx, n[3])
            return t + n[2] * ctx['scale']
        if k == 'seq':
            for x in n[1]:
                t = self.ev_dyn(x, t, ctx)
            return t
        if k in ('sim', 'voices'):
            end = t
            for x in n[1]:
                end = max(end, self.ev_dyn(x, t, ctx))
            return end
        return self.ev(n, t, ctx)


def merge_ties(events, wait_for_note=False, cross=False):
    """Tied notes -> one note (same thread and pitch, starting where the tied one ends)."""
    by = {}
    for e in events:
        if e.grace:
            continue
        by.setdefault((e.thread, e.p.midi()), []).append(e)
    dead = set()
    for lst in by.values():
        lst.sort(key=lambda e: e.t)
        for i, e in enumerate(lst):
            if id(e) in dead or not e.tie:
                continue
            cur = e
            j = i + 1
            while cur.tie:
                end = cur.t + cur.dur
                nxt = None
                while j < len(lst):
                    c = lst[j]
                    j += 1
                    if c.t == end or (wait_for_note and c.t > end):
                        nxt = c
                        break
                    if c.t > end:
                        break
                if nxt is None or id(nxt) in dead:
                    e.open_tie = True
                    break
                e.dur = nxt.t + nxt.dur - e.t
                dead.add(id(nxt))
                cur = nxt
                e.tie = nxt.tie
            e.tie = False
    # a tie left open in its voice: continue into a note of the same pitch that starts right there in another voice
    alln = {}
    for x in (events if cross else []):
        if not x.grace and id(x) not in dead:
            alln.setdefault((x.p.midi(), x.t), []).append(x)
    for x in events:
        if id(x) in dead or x.grace or not getattr(x, 'open_tie', False):
            continue
        while True:
            nxt = [y for y in alln.get((x.p.midi(), x.t + x.dur), []) if id(y) not in dead and y is not x]
            if not nxt:
                break
            y = nxt[0]
            x.dur = y.t + y.dur - x.t
            dead.add(id(y))
            if not getattr(y, 'open_tie', False):
                break
    return [e for e in events if id(e) not in dead]
