"""Parse a Mutopia LilyPond score (subset) into an AST. Data only: no Scheme is evaluated, unknown constructs raise
LyError so the piece is skipped (better missing than wrong)."""
import copy
import os
import re
from fractions import Fraction as F

from lylex import LyError, Tok, lex
from fractions import Fraction as F

# ------------------------------------------------------------------ pitch names
BASE_NL = {'c': 0, 'd': 1, 'e': 2, 'f': 3, 'g': 4, 'a': 5, 'b': 6}


def _lang_tables():
    t = {}
    nl = {}
    for n, s in BASE_NL.items():
        nl[n] = (s, 0)
        nl[n + 'is'] = (s, 1)
        nl[n + 'isis'] = (s, 2)
        nl[n + 'es'] = (s, -1)
        nl[n + 'eses'] = (s, -2)
    nl.update({'es': (2, -1), 'eses': (2, -2), 'as': (5, -1), 'ases': (5, -2), 'ees': (2, -1), 'aes': (5, -1),
               'eeses': (2, -2), 'aeses': (5, -2)})
    t['nederlands'] = nl
    en = {}
    for n, s in BASE_NL.items():
        en[n] = (s, 0)
        for suf, a in (('s', 1), ('sharp', 1), ('-sharp', 1), ('x', 2), ('ss', 2), ('sharpsharp', 2), ('-sharpsharp', 2),
                       ('f', -1), ('flat', -1), ('-flat', -1), ('ff', -2), ('flatflat', -2), ('-flatflat', -2)):
            en[n + suf] = (s, a)
    t['english'] = en
    de = {}
    for n, s in {'c': 0, 'd': 1, 'e': 2, 'f': 3, 'g': 4, 'a': 5, 'h': 6}.items():
        de[n] = (s, 0)
        de[n + 'is'] = (s, 1)
        de[n + 'isis'] = (s, 2)
        de[n + 'es'] = (s, -1)
        de[n + 'eses'] = (s, -2)
    de.update({'b': (6, -1), 'heses': (6, -2), 'hes': (6, -1), 'es': (2, -1), 'eses': (2, -2), 'as': (5, -1),
               'ases': (5, -2), 'bb': (6, -2)})
    t['deutsch'] = de
    it = {}
    for n, s in {'do': 0, 're': 1, 'mi': 2, 'fa': 3, 'sol': 4, 'la': 5, 'si': 6}.items():
        it[n] = (s, 0)
        it[n + 'd'] = (s, 1)
        it[n + 'dd'] = (s, 2)
        it[n + 'b'] = (s, -1)
        it[n + 'bb'] = (s, -2)
    t['italiano'] = it
    ca = dict(it)
    for n, s in {'do': 0, 're': 1, 'mi': 2, 'fa': 3, 'sol': 4, 'la': 5, 'si': 6}.items():
        ca[n + 's'] = (s, 1)
        ca[n + 'ss'] = (s, 2)
    t['catalan'] = ca
    t['catalan'] = ca
    t['espanol'] = ca
    return t


LANGS = _lang_tables()
LANG_FILES = {'nederlands.ly': 'nederlands', 'english.ly': 'english', 'deutsch.ly': 'deutsch',
              'italiano.ly': 'italiano', 'catalan.ly': 'catalan', 'espanol.ly': 'espanol'}

DYNAMICS = {'ppppp', 'pppp', 'ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff', 'ffff', 'fffff', 'fp', 'sf', 'sff', 'sfz',
            'sp', 'spp', 'rfz', 'fz', 'sfp', 'rf', 'n', 'sfpp', 'ffp', 'pf'}
ARTIC_CMDS = {'staccato': 'staccato', 'staccatissimo': 'staccato', 'accent': 'accent', 'marcato': 'accent',
              'tenuto': 'tenuto', 'portato': None, 'espressivo': None}
POST_NOARG = {
    'fermata', 'shortfermata', 'longfermata', 'verylongfermata', 'fermataMarkup', 'trill', 'prall', 'mordent', 'turn',
    'reverseturn', 'prallprall', 'prallmordent', 'upprall', 'downprall', 'upmordent', 'downmordent', 'pralldown',
    'prallup', 'lineprall', 'startTrillSpan', 'stopTrillSpan', 'arpeggio', 'glissando', 'laissezVibrer', 'repeatTie',
    'noBeam', 'startTextSpan', 'stopTextSpan', 'startGroup', 'stopGroup', 'harmonic', 'open', 'flageolet', 'thumb',
    'stopped', 'segno', 'coda', 'varcoda', 'upbow', 'downbow', 'halfopen', 'snappizzicato', 'signumcongruentiae',
    'lheel', 'rheel', 'ltoe', 'rtoe', 'breathe', 'sostenutoOn', 'sostenutoOff', 'startTrillSpan', 'cresc', 'decresc',
    'dim', 'cr', 'decr', 'endcr', 'enddecr', 'sustainOn', 'sustainOff', 'sustainDown', 'sustainUp', 'unaCorda',
    'treCorde', 'staccato', 'staccatissimo', 'accent', 'marcato', 'tenuto', 'portato', 'espressivo', 'rest',
    'startPhrasingSlur', 'stopPhrasingSlur', 'ppppp', 'beamOn', 'beamOff', 'sempre', 'dolce', 'veryshortfermata',
    'henzeshortfermata', 'henzelongfermata', 'stopTextSpan', 'mf', 'f', 'p', 'pp', 'ff', 'tweak'}
POST_NOARG |= DYNAMICS
MUSIC_NOARG = {
    'stemUp', 'stemDown', 'stemNeutral', 'stemBoth', 'slurUp', 'slurDown', 'slurNeutral', 'slurBoth', 'tieUp', 'tieDown',
    'tieNeutral', 'tieBoth', 'voiceOne', 'voiceTwo', 'voiceThree', 'voiceFour', 'oneVoice', 'dynamicUp',
    'dynamicDown', 'dynamicNeutral', 'dynamicBoth', 'phrasingSlurUp', 'phrasingSlurDown', 'phrasingSlurNeutral',
    'autoBeamOff', 'autoBeamOn', 'melisma', 'melismaEnd', 'cadenzaOff', 'break', 'pageBreak', 'noBreak', 'pageTurn', 'noPageBreak',
    'noPageTurn', 'shiftOn', 'shiftOff', 'shiftOnn', 'shiftOnnn', 'tupletUp', 'tupletDown', 'tupletNeutral',
    'tupletBoth', 'hideNotes', 'unHideNotes', 'showStaffSwitch', 'hideStaffSwitch', 'arpeggioArrowUp',
    'arpeggioArrowDown', 'arpeggioNormal', 'arpeggioBracket', 'arpeggioParenthesis', 'textLengthOn', 'textLengthOff',
    'dotsUp', 'dotsDown', 'dotsNeutral', 'mergeDifferentlyHeadedOn', 'mergeDifferentlyHeadedOff',
    'mergeDifferentlyDottedOn', 'mergeDifferentlyDottedOff', 'crescTextCresc', 'crescHairpin', 'dimTextDim',
    'dimHairpin', 'dimTextDecresc', 'dimTextDecr', 'slurDashed', 'slurSolid', 'slurDotted', 'tieDashed', 'tieSolid',
    'tieDotted', 'phrasingSlurDashed', 'phrasingSlurSolid', 'phrasingSlurDotted', 'compressFullBarRests',
    'expandFullBarRests', 'stopStaff', 'startStaff', 'numericTimeSignature', 'defaultTimeSignature', 'breathe',
    'normalsize', 'small', 'tiny', 'teeny', 'large', 'huge', 'germanChords', 'semiGermanChords', 'improvisationOn',
    'improvisationOff', 'xNotesOn', 'xNotesOff', 'easyHeadsOn', 'easyHeadsOff', 'deadNotesOn', 'deadNotesOff',
    'tieWaitForNoteOn', 'textSpannerUp', 'textSpannerDown', 'textSpannerNeutral', 'tabFullNotation', 'sostenutoOn',
    'sostenutoOff', 'unaCorda', 'treCorde', 'sustainOn', 'sustainOff', 'sustainDown', 'sustainUp', 'fatText',
    'emptyText', 'markLengthOn', 'markLengthOff', 'partCombineApart', 'partcombineApart', 'bassFigureStaffAlignmentDown',
    'harmonicsOn', 'harmonicsOff', 'balloonLengthOn', 'balloonLengthOff', 'allowPageTurn', 'stemNeutral', 'cueClefUnset',
    'endSpanners', 'pointAndClickOff', 'pointAndClickOn', 'tabFullNotation', 'kievanOn', 'kievanOff', 'frenchChords',
    'italianChords', 'ignatzekExceptions', 'newSpacingSection', 'voiceNeutralStyle', 'scoreTweak', 'arpeggioParenthesisDashed',
    'RemoveEmptyStaves', 'setTextCresc', 'setTextDecresc', 'setTextDim', 'setHairpinCresc', 'setHairpinDim', 'setHairpinDecresc', 'shiftDurations', 'default', 'startGraceMusic', 'stopGraceMusic'}
NO_ARG_IGNORED_AT_TOP = {'version'}


class P:
    """A pitch: octave (LilyPond: 0 = the octave from middle C), step 0..6, alter (semitones)."""
    __slots__ = ('o', 's', 'a')

    def __init__(self, o, s, a):
        self.o, self.s, self.a = o, s, a

    def steps(self):
        return self.o * 7 + self.s

    def midi(self):
        return 60 + 12 * self.o + (0, 2, 4, 5, 7, 9, 11)[self.s] + self.a

    def __repr__(self):
        return f'P({self.o},{self.s},{self.a})'


class Parser:
    def __init__(self, path, top_dir):
        self.top_dir = top_dir
        self.lang = 'nederlands'
        self.vars = {}
        self.layout_fns = set()
        self.scores = []
        self.header = {}
        self.dur = F(1, 4)
        self.toks = []
        self.i = 0
        self.warn = []
        self.flags = set()
        self.version = None
        self.included = []
        # Scheme aliases of \rightHandFinger (#(define RH rightHandFinger)): guitar right-hand fingering, engraving only
        self.rh = {'rightHandFinger'}
        self.load(path)

    # ---------------------------------------------------------------- token stream
    def load(self, path):
        txt = open(path, 'rb').read()
        try:
            s = txt.decode('utf-8')
        except UnicodeDecodeError:
            s = txt.decode('latin-1')
        self.toks = lex(s, os.path.basename(path))
        self.i = 0
        self.cur_dir = os.path.dirname(path)
        self.parse_top()

    def peek(self, k=0):
        j = self.i + k
        return self.toks[j] if j < len(self.toks) else Tok('EOF', None, -1)

    def next(self):
        t = self.peek()
        self.i += 1
        return t

    def is_(self, k, v=None, off=0):
        t = self.peek(off)
        return t.k == k and (v is None or t.v == v)

    def expect(self, k, v=None):
        t = self.next()
        if t.k != k or (v is not None and t.v != v):
            raise LyError(f'expected {k} {v!r}, got {t!r}')
        return t

    def skip_block(self):
        """Skip a balanced { ... } block (the next token must be '{')."""
        self.expect('SYM', '{')
        depth = 1
        while depth:
            t = self.next()
            if t.k == 'EOF':
                raise LyError('unbalanced block')
            if t.k == 'SYM' and t.v in ('{', '<<') and t.v == '{':
                depth += 1
            elif t.k == 'SYM' and t.v == '}':
                depth -= 1

    def block_tokens(self):
        """Tokens of a balanced { ... } block (the next token must be '{')."""
        start = self.i
        self.skip_block()
        return self.toks[start + 1:self.i - 1]

    def skip_markup(self):
        """Skip one markup expression after \\markup; returns the dynamics written with \\dynamic inside it."""
        dyn = []
        while True:
            t = self.peek()
            if t.k == 'SYM' and t.v == '{':
                for x in self.block_tokens_list_dyn():
                    dyn.append(x)
                return dyn
            if t.k in ('STR', 'WORD', 'NUM'):
                self.next()
                return dyn
            if t.k == 'SCM':
                self.next()
                n2 = self.peek()
                if n2.k in ('WORD', 'NUM') or (n2.k == 'SYM' and n2.v != '{'):
                    return dyn  # a markup command whose last argument was this Scheme value
                continue
            if t.k == 'CMD':
                self.next()
                if t.v == 'dynamic':
                    n = self.peek()
                    if n.k == 'WORD' and n.v in DYNAMICS:
                        dyn.append(n.v)
                        self.next()
                        return dyn
                if t.v in self.vars and self.vars[t.v][0] in ('markup', 'str'):
                    return dyn
                continue
            return dyn

    def block_tokens_list_dyn(self):
        toks = self.block_tokens()
        dyn = []
        # the leading \dynamic X in a markup block is a real dynamic mark
        for j, t in enumerate(toks):
            if t.k == 'CMD' and t.v == 'dynamic' and j + 1 < len(toks) and toks[j + 1].k == 'WORD' and toks[j + 1].v in DYNAMICS:
                dyn.append(toks[j + 1].v)
                break
        return dyn

    # ---------------------------------------------------------------- top level
    def parse_top(self):
        while self.peek().k != 'EOF':
            t = self.peek()
            if t.k == 'CMD':
                v = t.v
                if v == 'version':
                    self.next()
                    self.set_version(self.expect('STR').v)
                elif v == 'include':
                    self.next()
                    self.do_include(self.expect('STR').v)
                elif v == 'language':
                    self.next()
                    self.set_lang(self.expect('STR').v)
                elif v == 'header':
                    self.next()
                    self.read_header()
                elif v in ('paper', 'layout', 'midi'):
                    self.next()
                    self.skip_block()
                elif v == 'score':
                    self.next()
                    self.parse_score()
                elif v == 'book' or v == 'bookpart':
                    self.next()
                    self.expect('SYM', '{')
                    self.parse_book_body()
                elif v == 'pointAndClickOff' or v == 'pointAndClickOn':
                    self.next()
                elif v in ('markup', 'markuplist'):
                    self.next()
                    self.skip_markup()
                elif v == 'parallelMusic':
                    self.next()
                    self.parallel_music()
                elif v in self.vars or v in ('new', 'context', 'relative', 'transpose', 'repeat'):
                    # a bare top-level music expression is an implicit score
                    m = self.parse_music()
                    self.scores.append({'music': m, 'layout': True, 'midi': False, 'implicit': True})
                else:
                    raise LyError(f'top level: unknown \\{v}')
            elif t.k == 'SCM':
                self.next()
                # a top-level Scheme helper whose whole body is one layout override (Chopin Op. 10/5's DynamikText):
                # calling it later moves a grob and plays nothing (the MIDI cross-check would catch any note it made)
                rh = re.fullmatch(r"#\(define\s+(\w+)\s+rightHandFinger\s*\)", t.v.strip())
                if rh:
                    self.rh.add(rh.group(1))
                m = re.fullmatch(r"#\(define\*?\s+\((\S+)[^)]*\)\s*\(ly:export\s+\(mus:override\s[^()]*(\([^()]*\)[^()]*)?\)\)\)", t.v.strip())
                if m:
                    self.layout_fns.add(m.group(1))
            elif t.k in ('WORD', 'STR') and self.is_('SYM', '=', 1):
                self.parse_assignment()
            elif t.k == 'WORD' and self.is_('SYM', '.', 1):
                # name.sub = value (rare): skip
                raise LyError(f'top level: dotted assignment {t.v}')
            elif t.k == 'SYM' and t.v in ('{', '<<'):
                m = self.parse_music()
                self.scores.append({'music': m, 'layout': True, 'midi': False, 'implicit': True})
            else:
                raise LyError(f'top level: unexpected {t!r}')

    def parse_book_body(self):
        while not self.is_('SYM', '}'):
            t = self.peek()
            if t.k == 'CMD' and t.v == 'score':
                self.next()
                self.parse_score()
            elif t.k == 'CMD' and t.v in ('header',):
                self.next()
                self.read_header()
            elif t.k == 'CMD' and t.v in ('paper', 'layout', 'midi'):
                self.next()
                self.skip_block()
            elif t.k == 'CMD' and t.v == 'markup':
                self.next()
                self.skip_markup()
            elif t.k == 'CMD' and t.v in ('bookpart',):
                self.next()
                self.expect('SYM', '{')
                self.parse_book_body()
            elif t.k == 'CMD' and t.v == 'pageBreak':
                self.next()
            else:
                raise LyError(f'book: unexpected {t!r}')
        self.next()

    def set_lang(self, name):
        if name not in LANGS:
            raise LyError(f'language {name}')
        self.lang = name

    def do_include(self, name):
        base = os.path.basename(name)
        if base == 'articulate.ly':  # LilyPond's own MIDI performance script (staccato lengths …), not part of the score
            return
        if base in LANG_FILES:
            self.set_lang(LANG_FILES[base])
            return
        cand = [os.path.join(self.cur_dir, name), os.path.join(self.top_dir, name)]
        for c in cand:
            c = os.path.normpath(c)
            # only files inside the piece's own folder
            if os.path.isfile(c) and os.path.commonpath([os.path.abspath(c), os.path.abspath(self.top_dir)]) == os.path.abspath(self.top_dir):
                saved = (self.toks, self.i, self.cur_dir)
                self.included.append(c)
                self.load(c)
                self.toks, self.i, self.cur_dir = saved
                return
        raise LyError(f'include {name} not found')

    def parallel_music(self):
        lst = self.expect('SCM').v
        m = re.fullmatch(r"#'\s*\(([^()]*)\)", lst)
        if not m:
            raise LyError(f'parallelMusic list {lst}')
        names = m.group(1).split()
        body = self.block_tokens()
        # split at bar checks (depth 0 inside the block); the chunks go to the voices in turn
        chunks = [[]]
        depth = 0
        for t in body:
            if t.k == 'SYM' and t.v in ('{', '<<'):
                depth += 1
            elif t.k == 'SYM' and t.v in ('}', '>>'):
                depth -= 1
            if t.k == 'SYM' and t.v == '|' and depth == 0:
                chunks.append([])
                continue
            chunks[-1].append(t)
        while chunks and not any(t.k == 'WORD' for t in chunks[-1]):
            chunks.pop()
        if len(chunks) % len(names):
            raise LyError(f'parallelMusic: {len(chunks)} chunks for {len(names)} voices')
        for vi, nm in enumerate(names):
            toks = [Tok('SYM', '{', -1)]
            for ci in range(vi, len(chunks), len(names)):
                toks += chunks[ci] + [Tok('SYM', '|', -1)]
            toks.append(Tok('SYM', '}', -1))
            saved = (self.toks, self.i)
            self.toks, self.i = toks, 0
            self.dur = F(1, 4)
            mus = self.parse_music()
            self.toks, self.i = saved
            self.vars[nm] = ('music', mus)

    def set_version(self, v):
        parts = [int(x) for x in re.findall(r'\d+', v)[:3]]
        if not hasattr(self, 'version') or self.version is None:
            self.version = tuple(parts + [0] * (3 - len(parts)))

    def splice_include(self, name):
        if os.path.basename(name) == 'articulate.ly':
            return
        cand = [os.path.join(self.cur_dir, name), os.path.join(self.top_dir, name)]
        for c in cand:
            c = os.path.normpath(c)
            if os.path.isfile(c) and os.path.commonpath([os.path.abspath(c), os.path.abspath(self.top_dir)]) == os.path.abspath(self.top_dir):
                b = open(c, 'rb').read()
                try:
                    txt = b.decode('utf-8')
                except UnicodeDecodeError:
                    txt = b.decode('latin-1')
                self.toks[self.i:self.i] = lex(txt, os.path.basename(c))
                self.included.append(c)
                return
        raise LyError(f'include {name} not found')

    def func_args(self, name):
        for pred in self.vars[name][1]:
            t = self.peek()
            if pred in ('markup?', 'markup-list?', 'cheap-markup?'):
                if t.k == 'CMD' and t.v in ('markup', 'markuplist'):
                    self.next()
                    self.skip_markup()
                elif t.k == 'STR':
                    self.next()
                elif t.k == 'CMD' and t.v in self.vars and self.vars[t.v][0] in ('markup', 'str'):
                    self.next()
                else:
                    raise LyError(f'function {name}: markup argument expected, got {t!r}')
            elif pred in ('string?',):
                if t.k not in ('STR', 'SCM'):
                    raise LyError(f'function {name}: string expected')
                self.next()
            elif pred in ('number?', 'integer?', 'real?', 'boolean?', 'symbol?', 'list?', 'pair?', 'number-pair?',
                          'scheme?', 'procedure?', 'symbol-list?', 'symbol-list-or-symbol?', 'index?', 'color?'):
                if t.k in ('SCM', 'NUM', 'STR', 'WORD'):
                    self.next()
                else:
                    raise LyError(f'function {name}: argument {pred} got {t!r}')
            else:
                raise LyError(f'function {name}: argument type {pred}')

    def read_header(self):
        toks = self.block_tokens()
        j = 0
        while j < len(toks):
            t = toks[j]
            if t.k == 'WORD' and j + 2 < len(toks) and toks[j + 1].k == 'SYM' and toks[j + 1].v == '=':
                v = toks[j + 2]
                if v.k == 'STR':
                    self.header.setdefault(t.v, v.v)
                j += 3
            else:
                j += 1

    def parse_assignment(self):
        name = self.next().v
        self.expect('SYM', '=')
        # no reset of the default duration here: LilyPond's parser carries it from one assignment to the next (a
        # variable that opens with a bare note takes the length of the last note written before it; Mutopia's own
        # MIDI confirms it for Tchaikovsky Op. 37a/1 and Chopin Op. 66, and no admitted piece changes)
        t = self.peek()
        if t.k == 'STR':
            self.next()
            self.vars[name] = ('str', t.v)
        elif t.k == 'NUM':
            self.next()
            if self.is_('SYM', '.'):
                self.next()
                self.expect('NUM')
            self.vars[name] = ('num', t.v)
        elif t.k == 'SCM':
            self.next()
            if 'make-dynamic-script' in t.v:
                self.vars[name] = ('post', [])
            elif re.match(r"#\(make-music\s+'(De)?[Cc]rescendoEvent", t.v):
                stop = 'STOP' in t.v
                self.vars[name] = ('post', [('hair', '!' if stop else ('>' if 'Decrescendo' in t.v else '<'))])
            elif re.match(r"#\(make-music\s+'(AbsoluteDynamicEvent|TextScriptEvent|ArticulationEvent)", t.v):
                self.vars[name] = ('post', [])
            else:
                self.vars[name] = func_sig(t.v) or ('scm', t.v)
        elif t.k == 'CMD' and t.v in ('markup', 'markuplist'):
            self.next()
            self.skip_markup()
            self.vars[name] = ('markup', None)
        elif t.k == 'CMD' and t.v in ('paper', 'layout', 'midi', 'header'):
            self.next()
            self.skip_block()
            self.vars[name] = ('block', None)
        elif t.k == 'SYM' and t.v == '-' and self.is_('CMD', None, 1):
            # e.g. name = -\markup ... or -\tweak ... (a post-event variable)
            self.next()
            posts = self.parse_posts_dirless()
            self.vars[name] = ('post', posts)
        elif t.k == 'CMD' and t.v in POST_NOARG and t.v not in self.vars and t.v not in MUSIC_NOARG:
            posts = self.parse_posts()
            self.vars[name] = ('post', posts)
        elif t.k == 'CMD' and t.v in self.rh:
            self.next()
            self.skip_value()
            self.vars[name] = ('post', [])
        else:
            m = self.parse_music()
            self.vars[name] = ('music', m)

    def parse_score(self):
        self.expect('SYM', '{')
        sc = {'music': None, 'layout': False, 'midi': False, 'implicit': False}
        while not self.is_('SYM', '}'):
            t = self.peek()
            if t.k == 'CMD' and t.v == 'layout':
                self.next()
                self.skip_block()
                sc['layout'] = True
            elif t.k == 'CMD' and t.v == 'midi':
                self.next()
                body = self.block_tokens()
                sc['midi'] = True
            elif t.k == 'CMD' and t.v == 'header':
                self.next()
                self.read_header_into(sc)
            elif t.k == 'SCM':
                self.next()
            else:
                if sc['music'] is not None:
                    raise LyError('score with two music expressions')
                sc['music'] = self.parse_music()
        self.next()
        if not sc['layout'] and not sc['midi']:
            sc['layout'] = True
        self.scores.append(sc)

    def read_header_into(self, sc):
        toks = self.block_tokens()
        h = {}
        for j in range(len(toks) - 2):
            if toks[j].k == 'WORD' and toks[j + 1].k == 'SYM' and toks[j + 1].v == '=' and toks[j + 2].k == 'STR':
                h[toks[j].v] = toks[j + 2].v
        sc['header'] = h

    # ---------------------------------------------------------------- durations
    def parse_dur_opt(self, set_default=True):
        """An optional duration at the cursor; returns a Fraction (whole notes) or None."""
        t = self.peek()
        base = None
        if t.k == 'NUM' and t.v in (1, 2, 4, 8, 16, 32, 64, 128):
            self.next()
            base = F(1, t.v)
        elif t.k == 'CMD' and t.v in ('breve', 'longa', 'maxima'):
            self.next()
            base = {'breve': F(2), 'longa': F(4), 'maxima': F(8)}[t.v]
        else:
            return None
        d = base
        add = base
        while self.is_('SYM', '.'):
            self.next()
            add /= 2
            d += add
        while self.is_('SYM', '*'):
            self.next()
            a = self.expect('NUM').v
            b = 1
            if self.is_('SYM', '/'):
                self.next()
                b = self.expect('NUM').v
            d = d * F(a, b)
        if set_default:
            self.dur = d
        return d

    def parse_dur(self):
        d = self.parse_dur_opt()
        return self.dur if d is None else d

    def parse_fraction(self):
        a = self.expect('NUM').v
        self.expect('SYM', '/')
        b = self.expect('NUM').v
        return a, b

    # ---------------------------------------------------------------- pitches
    def pitch_word(self, w):
        tab = LANGS[self.lang]
        if w in tab:
            return tab[w]
        return None

    def parse_pitch_entry(self):
        """A pitch name + octave marks (+ ! ? and =octave check). Returns a dict."""
        t = self.next()
        sa = self.pitch_word(t.v)
        if sa is None:
            raise LyError(f'not a pitch: {t!r}')
        marks = 0
        while self.peek().k == 'SYM' and self.peek().v in ("'", ','):
            marks += 1 if self.next().v == "'" else -1
        check = None
        while self.peek().k == 'SYM' and self.peek().v in ('!', '?'):
            self.next()
        if self.is_('SYM', '='):
            self.next()
            c = 0
            while self.peek().k == 'SYM' and self.peek().v in ("'", ','):
                c += 1 if self.next().v == "'" else -1
            check = c
        return {'s': sa[0], 'a': sa[1], 'marks': marks, 'check': check}

    def parse_bare_pitch(self):
        """A pitch used as an argument (\\relative c'', \\key d, \\transpose c d): absolute octave."""
        e = self.parse_pitch_entry()
        return P(e['marks'] - 1, e['s'], e['a'])

    # ---------------------------------------------------------------- post-events
    def parse_posts(self):
        posts = []
        while True:
            t = self.peek()
            if t.k == 'SYM' and t.v in ('-', '^', '_'):
                self.next()
                posts.extend(self.parse_posts_dirless(single=True))
            elif t.k == 'SYM' and t.v == '~':
                self.next()
                posts.append(('tie',))
            elif t.k == 'SYM' and t.v in ('(', ')', '[', ']'):
                self.next()
                posts.append(('slur' if t.v in '()' else 'beam', t.v))
            elif t.k == 'SYM' and t.v == ':':
                self.next()
                if self.is_('NUM'):
                    self.next()
                posts.append(('tremolo',))
            elif t.k == 'CMD' and t.v in ('<', '>', '!', '(', ')', '[', ']', '~'):
                self.next()
                if t.v in '<>!':
                    posts.append(('hair', t.v))
            elif t.k == 'CMD' and t.v in self.vars and self.vars[t.v][0] == 'post':
                self.next()
                posts.extend(self.vars[t.v][1])
            elif t.k == 'CMD' and t.v in self.vars and self.vars[t.v][0] == 'func' and not self.vars[t.v][2]:
                self.next()
                self.func_args(t.v)
            elif t.k == 'CMD' and t.v in POST_NOARG and t.v not in self.vars:
                self.next()
                posts.extend(self.post_cmd(t.v))
            elif t.k == 'CMD' and t.v == 'finger':
                self.next()
                if self.next().v == 'markup':
                    self.skip_markup()
            elif t.k == 'CMD' and str(t.v).isdigit():
                # a string number (guitar: c\2): engraving only
                self.next()
            elif t.k == 'CMD' and t.v in self.rh:
                self.next()
                self.skip_value()
            else:
                return posts

    def parse_posts_dirless(self, single=False):
        """After - ^ _: one articulation / fingering / text / command."""
        t = self.next()
        if t.k == 'SYM':
            if t.v == '.':
                return [('art', 'staccato')]
            if t.v in ('!', '|'):
                return [('art', 'staccato')]
            if t.v in ('>', '^'):
                return [('art', 'accent')]
            if t.v == '-':
                return [('art', 'tenuto')]
            if t.v in ('_', '+'):
                return [('art', None)]
            if t.v in ('(', ')', '[', ']'):
                return [('slur' if t.v in '()' else 'beam', t.v)]
            if t.v == '~':
                return [('tie',)]
            raise LyError(f'post: unexpected {t!r}')
        if t.k == 'NUM':
            return [('fing', t.v)]
        if t.k == 'STR':
            return []
        if t.k == 'CMD':
            if t.v in ('markup', 'markuplist'):
                return [('dyn', d) for d in self.skip_markup()]
            if t.v in ('<', '>', '!'):
                return [('hair', t.v)]
            if t.v in ('(', ')'):
                return []
            if t.v in self.vars:
                kind = self.vars[t.v][0]
                if kind == 'post':
                    return list(self.vars[t.v][1])
                if kind in ('markup', 'str'):
                    return []
                if kind == 'func' and not self.vars[t.v][2]:
                    self.func_args(t.v)
                    return []
                if kind == 'scm' and t.v in DYNAMICS:
                    return [('dyn', t.v)]
                raise LyError(f'post: variable \\{t.v} of kind {kind}')
            if t.v == 'tweak':
                self.skip_tweak()
                return self.parse_posts_dirless()
            if t.v == 'finger':
                if self.next().v == 'markup':
                    self.skip_markup()
                return []
            if t.v == 'bendAfter':
                self.next()
                return []
            if t.v in self.rh:
                # guitar right-hand fingering (p i m a): engraving only
                self.skip_value()
                return []
            if str(t.v).isdigit():
                return []
            if t.v in POST_NOARG:
                return self.post_cmd(t.v)
            raise LyError(f'post: unknown \\{t.v}')
        if t.k == 'SCM':
            return []
        raise LyError(f'post: unexpected {t!r}')

    def skip_tweak(self):
        # \tweak prop value  |  \tweak #'prop value  | \tweak Grob.prop value
        t = self.next()
        if t.k == 'WORD':
            while self.is_('SYM', '.'):
                self.next()
                self.expect('WORD')
        self.skip_value()

    def skip_value(self):
        t = self.next()
        if t.k == 'CMD' and t.v in ('markup',):
            self.skip_markup()
        elif t.k == 'SYM' and t.v == '-':
            self.next()
        elif t.k == 'NUM' and self.is_('SYM', '.') and self.is_('NUM', None, 1):
            self.next()
            self.next()

    def post_cmd(self, v):
        if v in DYNAMICS:
            return [('dyn', v)]
        if v in ('cresc', 'cr'):
            return [('hair', '<')]
        if v in ('decresc', 'dim', 'decr'):
            return [('hair', '>')]
        if v in ('endcr', 'enddecr'):
            return [('hair', '!')]
        if v in ('sustainOn', 'sustainDown'):
            return [('ped', 'on')]
        if v in ('sustainOff', 'sustainUp'):
            return [('ped', 'off')]
        if v == 'unaCorda':
            return [('uc', 'on')]
        if v == 'treCorde':
            return [('uc', 'off')]
        if v in ARTIC_CMDS:
            return [('art', ARTIC_CMDS[v])]
        if v in ('fermata', 'shortfermata', 'longfermata', 'verylongfermata', 'veryshortfermata', 'henzeshortfermata', 'henzelongfermata', 'fermataMarkup'):
            return [('fermata',)]
        if v in ('trill', 'startTrillSpan', 'prall', 'mordent', 'turn', 'reverseturn', 'prallprall', 'prallmordent',
                 'upprall', 'downprall', 'upmordent', 'downmordent', 'lineprall', 'pralldown', 'prallup'):
            return [('orn', v)]
        if v == 'tweak':
            self.skip_tweak()
            return []
        if v == 'rest':
            return [('isrest',)]
        if v == 'arpeggio':
            return [('arp',)]
        return []

    # ---------------------------------------------------------------- music
    def parse_music(self):
        t = self.peek()
        if t.k == 'SYM' and t.v == '{':
            self.next()
            items = []
            while not self.is_('SYM', '}'):
                if self.peek().k == 'EOF':
                    raise LyError('unterminated {')
                x = self.parse_item()
                if x is not None:
                    items.append(x)
            self.next()
            return ('seq', items)
        if t.k == 'SYM' and t.v == '<<':
            self.next()
            groups = [[]]
            vsep = False
            while not self.is_('SYM', '>>'):
                if self.peek().k == 'EOF':
                    raise LyError('unterminated <<')
                if self.is_('VSEP'):
                    self.next()
                    vsep = True
                    groups.append([])
                    continue
                x = self.parse_item()
                if x is not None:
                    groups[-1].append(x)
            self.next()
            if vsep:
                return ('voices', [('seq', g) for g in groups])
            return ('sim', groups[0])
        x = self.parse_item()
        if x is None:
            return ('seq', [])
        return x

    def parse_item(self):
        """One music item inside { } or << >>. Returns a node or None (ignored command)."""
        t = self.peek()
        if t.k == 'SYM':
            if t.v in ('{', '<<'):
                return self.parse_music()
            if t.v == '<':
                return self.parse_chord()
            if t.v == '|':
                self.next()
                return None
            if t.v in ('~', '(', ')', '[', ']', '-', '^', '_'):
                # stray post-events (e.g. after a variable): attach to nothing
                posts = self.parse_posts()
                return ('posts', posts)
            raise LyError(f'music: unexpected {t!r}')
        if t.k == 'WORD':
            return self.parse_note()
        if t.k == 'SCM':
            self.next()
            return None
        if t.k == 'STR':
            raise LyError(f'music: string {t.v!r}')
        if t.k == 'CMD':
            return self.parse_cmd()
        if t.k == 'NUM':
            raise LyError(f'music: number {t!r}')
        raise LyError(f'music: unexpected {t!r}')

    def parse_note(self):
        t = self.peek()
        w = t.v
        if w in ('r', 's', 'R'):
            self.next()
            d = self.parse_dur()
            posts = self.parse_posts()
            return ('rest' if w == 'r' else 'skip' if w == 's' else 'mmrest', d, posts)
        if w == 'q':
            self.next()
            d = self.parse_dur()
            posts = self.parse_posts()
            return ('q', d, posts)
        e = self.parse_pitch_entry()
        d = self.parse_dur()
        posts = self.parse_posts()
        if any(p[0] == 'isrest' for p in posts):
            return ('prest', e, d, posts)  # a rest placed at a pitch: the pitch still counts in \relative
        return ('note', [e], d, posts)

    def parse_chord(self):
        self.expect('SYM', '<')
        notes = []
        while not self.is_('SYM', '>'):
            t = self.peek()
            if t.k == 'WORD':
                e = self.parse_pitch_entry()
                e['posts'] = self.parse_posts()
                notes.append(e)
            elif t.k == 'CMD' and t.v == 'tweak':
                self.next()
                self.skip_tweak()
            elif t.k == 'CMD' and t.v in ('harmonic', 'parenthesize'):
                self.next()
            elif t.k == 'CMD' and t.v in ('stemUp', 'stemDown'):
                self.next()
            elif t.k == 'SYM' and t.v in ('~',):
                self.next()
                notes[-1].setdefault('posts', []).append(('tie',))
            else:
                raise LyError(f'chord: unexpected {t!r}')
        self.next()
        if not notes:
            self.parse_dur_opt(set_default=False)
            return ('posts', self.parse_posts())
        d = self.parse_dur()
        posts = self.parse_posts()
        return ('note', notes, d, posts)

    def ctx_name(self):
        """After \\new Type: optional = name and \\with { }."""
        name = None
        if self.is_('SYM', '='):
            self.next()
            t = self.next()
            if t.k not in ('STR', 'WORD'):
                raise LyError(f'context name {t!r}')
            name = t.v
        if self.is_('CMD', 'with'):
            self.next()
            self.skip_block()
        return name

    def parse_cmd(self):
        t = self.next()
        v = t.v
        if v in ('new', 'context'):
            typ = self.expect('WORD').v
            name = self.ctx_name()
            m = self.parse_music()
            return ('ctx', typ, name, m, v == 'new')
        if v == 'relative':
            ref = None
            if self.peek().k == 'WORD' and self.pitch_word(self.peek().v) is not None:
                ref = self.parse_bare_pitch()
            m = self.parse_music()
            return ('rel', ref, m)
        if v == 'fixed':
            ref = self.parse_bare_pitch()
            return ('fixed', ref, self.parse_music())
        if v == 'absolute':
            return ('abs', self.parse_music())
        if v == 'transposition':
            # the instrument's transposition: moves only LilyPond's MIDI, never the coded notes (the guitar build
            # matches the MIDI at a whole-octave offset instead)
            self.parse_bare_pitch()
            return None
        if v == 'sequential':
            return self.parse_music()
        if v in ('chordmode', 'chords', 'lyricmode', 'lyrics', 'figuremode', 'figures'):
            # chord names / lyrics / figures: no notes (their contexts are not played, lyeval)
            if self.peek().k == 'CMD' and self.peek().v == 'with':
                self.next()
                self.skip_block()
            self.skip_block()
            return None
        if v in self.rh:
            self.skip_value()
            return ('posts', [])
        if str(v).isdigit():
            return ('posts', [])
        if v == 'transpose':
            a = self.parse_bare_pitch()
            b = self.parse_bare_pitch()
            return ('transpose', a, b, self.parse_music())
        if v == 'repeat':
            tt = self.next()
            if tt.k not in ('WORD', 'STR'):
                raise LyError(f'repeat type {tt!r}')
            typ = tt.v
            n = self.expect('NUM').v
            body = self.parse_music()
            alts = []
            if self.is_('CMD', 'alternative'):
                self.next()
                self.expect('SYM', '{')
                while not self.is_('SYM', '}'):
                    alts.append(self.parse_music())
                self.next()
            return ('repeat', typ, n, body, alts)
        if v == 'times':
            a, b = self.parse_fraction()
            return ('scale', F(a, b), self.parse_music())
        if v == 'tuplet':
            if self.peek().k == 'SCM':
                self.next()
            a, b = self.parse_fraction()
            if self.is_('NUM'):
                self.parse_dur_opt(set_default=False)
            return ('scale', F(b, a), self.parse_music())
        if v in ('grace', 'acciaccatura', 'appoggiatura', 'slashedGrace'):
            return ('grace', v, self.parse_music())
        if v == 'afterGrace':
            if self.peek().k == 'SCM':
                self.next()
            main = self.parse_music()
            g = self.parse_music()
            return ('aftergrace', main, g)
        if v == 'change':
            self.expect('WORD', 'Staff')
            self.expect('SYM', '=')
            nm = self.next()
            return ('change', nm.v)
        if v == 'partial':
            d = self.parse_dur_opt(set_default=False)
            if d is None:
                raise LyError('partial without duration')
            return ('partial', d)
        if v == 'time':
            if self.peek().k == 'SCM':
                self.next()
            if self.is_('NUM') and self.is_('SYM', ',', 1):
                while not self.is_('SYM', '/', 1):
                    self.next()
            a, b = self.parse_fraction()
            return ('time', a, b)
        if v == 'key':
            if self.peek().k == 'CMD' and self.peek().v == 'default':
                self.next()
                return None
            p = self.parse_bare_pitch()
            mode = self.expect('CMD').v
            return ('key', p, mode)
        if v == 'clef':
            self.next()
            return None
        if v == 'bar':
            self.expect('STR')
            return None
        if v == 'tempo':
            self.parse_tempo()
            return None
        if v == 'mark':
            n = self.next()
            if n.k == 'CMD' and n.v == 'markup':
                self.skip_markup()
            return None
        if v in ('set', 'override'):
            self.pending_mpos = None
            self.skip_assign_like(v)
            if self.pending_mpos is not None:
                return ('mpos', self.pending_mpos)
            return None
        if v == 'unset':
            self.expect('WORD')
            while self.is_('SYM', '.'):
                self.next()
                self.expect('WORD')
            return None
        if v == 'revert':
            self.expect('WORD')
            while self.is_('SYM', '.'):
                self.next()
                self.expect('WORD')
            if self.peek().k == 'SCM':
                self.next()
            return None
        if v in ('omit', 'hide', 'undo'):
            if v == 'undo':
                return None
            self.expect('WORD')
            while self.is_('SYM', '.'):
                self.next()
                self.expect('WORD')
            return None
        if v in ('once', 'temporary', 'single'):
            return self.parse_item()
        if v == 'tweak':
            self.skip_tweak()
            return None
        if v == 'ottava':
            # \ottava #1 (8va) / #2 (15ma) / #-1 (8vb) / #-2 (15mb) / #0 (off): a Staff property. Only the octave line is
            # printed; the notes' pitches are the sounding ones as typed and never move (MusicXML: <octave-shift>).
            t = self.next()
            neg = False
            if t.k == 'SYM' and t.v == '-':
                neg = True
                t = self.next()
            if t.k == 'NUM':
                n = t.v
            elif t.k == 'SCM' and re.fullmatch(r'#\s*-?\d+', t.v):
                n = int(t.v[1:])
            else:
                raise LyError(f'\\ottava {t.v!r}')
            n = -n if neg else n
            if n not in (-2, -1, 0, 1, 2):
                raise LyError(f'\\ottava {n}')
            return ('ottava', n)
        if v == 'skip':
            d = self.parse_dur_opt(set_default=False)
            return ('skip', d, [])
        if v == 'articulate':  # articulate.ly's MIDI performance function: the music itself is unchanged
            return self.parse_music()
        if v == 'unfoldRepeats':
            return ('unfold', self.parse_music())
        if v == 'tag':
            self.next()
            return self.parse_music()
        if v in ('keepWithTag', 'removeWithTag'):
            raise LyError(f'\\{v}')
        if v == 'cadenzaOn':
            raise LyError('cadenza (bars without a time grid)')
        if v == 'parallelMusic':
            raise LyError('parallelMusic')
        if v == 'version':
            self.set_version(self.expect('STR').v)
            return None
        if v == 'shape':
            self.next()
            t2 = self.next()
            if t2.k == 'WORD':
                while self.is_('SYM', '.'):
                    self.next()
                    self.next()
            return None
        if v == 'applyMusic':
            f = self.next()
            if f.k == 'SCM' and f.v.strip() == '#unfold-repeats':
                return ('unfold', self.parse_music())
            raise LyError(f'applyMusic {f.v}')
        if v == 'overrideProperty':
            if self.is_('WORD'):
                self.next()
                while self.is_('SYM', '.'):
                    self.next()
                    self.next()
            while self.peek().k in ('SCM', 'STR'):
                self.next()
            return None
        if v == 'crossStaff':
            return self.parse_music()
        if v == 'finger':
            self.next()
            return None
        if v == 'scaleDurations':
            if self.peek().k == 'SCM':
                txt = self.next().v
                m = re.fullmatch(r"#'\s*\(\s*(\d+)\s*\.\s*(\d+)\s*\)", txt)
                if not m:
                    raise LyError(f'scaleDurations {txt}')
                return ('scale', F(int(m.group(1)), int(m.group(2))), self.parse_music())
            a, b = self.parse_fraction()
            return ('scale', F(a, b), self.parse_music())
        if v == 'tupletSpan':
            if not self.parse_dur_opt(set_default=False):
                if self.is_('CMD', 'default'):
                    self.next()
            return None
        if v == 'include':
            self.splice_include(self.expect('STR').v)
            return None
        if v == 'barNumberCheck':
            self.next()
            return None
        if v == 'octaveCheck':
            self.parse_bare_pitch()
            return None
        if v == 'accidentalStyle':
            self.next()
            while self.is_('SYM', '.') or self.is_('SYM', '-'):
                self.next()
                self.next()
            return None
        if v == 'override' or v == 'set':
            return None
        if v == 'markup':
            self.skip_markup()
            return None
        if v == 'tieWaitForNote':
            return None
        if v == 'repeatTie':
            return ('posts', [])
        if v in self.vars:
            kind, val = self.vars[v][0], self.vars[v][1]
            if kind == 'music':
                return copy.deepcopy(val)
            if kind == 'post':
                return ('posts', list(val))
            if kind in ('markup', 'str', 'block', 'num'):
                return None
            if kind == 'func' and not self.vars[v][2]:
                self.func_args(v)
                return None
            if kind == 'scm' and v in DYNAMICS:
                return ('posts', [('dyn', v)])
            if kind == 'scm' and re.match(r'#\((set-octavation|set-accidental-style)', val):
                return None
            # a home-made voice style (voiceFive = #(context-spec-music (make-voice-props-set 4) 'Voice)): stems and
            # rests only, like \voiceOne; it plays nothing
            if kind == 'scm' and re.match(r"#\(context-spec-music\s+\(make-voice-props-set\s+\d+\)\s+'Voice\)", val):
                return None
            if kind == 'scm' and re.match(r'#\((\S+)', val) and re.match(r'#\((\S+)', val).group(1) in self.layout_fns:
                return None
            raise LyError(f'variable \\{v} of kind {kind}')
        if v in ('<', '>', '!', '(', ')', '[', ']', '~'):
            return ('posts', [('hair', v)] if v in '<>!' else [])
        if v in ('deprecatedcresc', 'deprecateddim'):
            return None
        if v in ('deprecatedendcresc', 'deprecatedenddim', 'endcresc', 'enddim', 'enddecresc'):  # \endcresc: LilyPond 2.x before 2.12
            return ('posts', [('hair', '!')])
        if v in POST_NOARG and v not in MUSIC_NOARG:
            return ('posts', self.post_cmd(v))
        if v in MUSIC_NOARG:
            if v in ('sustainOn', 'sustainOff', 'sustainDown', 'sustainUp', 'unaCorda', 'treCorde'):
                return ('posts', self.post_cmd(v))
            if v == 'tieWaitForNoteOn':
                self.flags.add('tieWaitForNote')
            return None
        raise LyError(f'music: unknown \\{v}')

    def skip_assign_like(self, v):
        # \set [Ctx.]prop = value ; \override [Ctx.]Grob[.prop] = value | old: \override Grob #'prop = value
        while True:
            t = self.next()
            if t.k == 'SYM' and t.v == '=':
                break
            if t.k == 'EOF':
                raise LyError('unterminated \\set/\\override')
            if t.k == 'WORD' and t.v == 'tieWaitForNote':
                self.flags.add('tieWaitForNote')
            if t.k == 'WORD' and t.v == 'repeatCommands':
                raise LyError('manual volta brackets (repeatCommands)')
            if t.k == 'WORD' and t.v == 'measurePosition' and self.is_('SYM', '='):
                self.next()
                val = self.next()
                m = re.fullmatch(r'#\(ly:make-moment\s+(-?\d+)\s*[\s/]\s*(\d+)\s*\)', val.v if val.k == 'SCM' else '')
                if not m:
                    raise LyError(f'measurePosition {val!r}')
                self.pending_mpos = F(int(m.group(1)), int(m.group(2)))
                return
            if t.k == 'WORD' and t.v in ('measurePosition', 'measureLength', 'timing'):
                raise LyError(f'\\{v} {t.v} changes the bar grid')
        n = self.peek()
        if n.k == 'CMD' and n.v in ('markup', 'markuplist'):
            self.next()
            self.skip_markup()
        elif n.k == 'CMD' and n.v in self.vars:
            self.next()
        elif n.k == 'SYM' and n.v == '-':
            self.next()
            self.next()
        elif n.k == 'NUM':
            self.next()
            if self.is_('SYM', '.') and self.is_('NUM', None, 1):
                self.next()
                self.next()
        else:
            self.next()

    def parse_tempo(self):
        t = self.peek()
        if t.k == 'STR':
            self.next()
        elif t.k == 'CMD' and t.v == 'markup':
            self.next()
            self.skip_markup()
        if self.is_('NUM') or self.is_('CMD', 'breve'):
            self.parse_dur_opt(set_default=False)
            self.expect('SYM', '=')
            self.expect('NUM')
            if self.is_('SYM', '-') and self.is_('NUM', None, 1):
                self.next()
                self.next()
        elif t.k == 'SYM' and t.v == '(':
            raise LyError('tempo range syntax')


def func_sig(txt):
    """#(define-music-function (parser location a b) (pred? pred?) body) -> ('func', [preds], has_music_arg, body)."""
    m = re.match(r"#\(\s*define-(music|event|scheme|void)-function\s*", txt)
    if not m:
        return None
    rest = txt[m.end():]
    lists = []
    i = 0
    while len(lists) < 2 and i < len(rest):
        if rest[i] == '(':
            d = 0
            j = i
            while j < len(rest):
                if rest[j] == '(':
                    d += 1
                elif rest[j] == ')':
                    d -= 1
                    if d == 0:
                        break
                j += 1
            lists.append(rest[i + 1:j])
            i = j + 1
        elif rest[i].isspace():
            i += 1
        else:
            break
    if len(lists) < 2:
        return None
    args = lists[0].split()
    preds = re.findall(r'[\w:?-]+', lists[1])
    if args[:2] == ['parser', 'location']:
        args = args[2:]
    if len(preds) != len(args):
        return None
    music = any(p in ('ly:music?', 'ly:pitch?', 'ly:duration?') for p in preds)
    return ('func', preds, music, rest)


def parse_file(path):
    p = Parser(path, os.path.dirname(path))
    return p
