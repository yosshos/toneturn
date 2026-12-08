"""A LilyPond lexer for the subset used by Mutopia piano scores. Data only: nothing in a .ly file is executed;
Scheme expressions are skipped as opaque text."""
import re


class LyError(Exception):
    pass


class Tok:
    __slots__ = ('k', 'v', 'pos', 'src')

    def __init__(self, k, v, pos, src=''):
        self.k = k  # 'STR' 'SCM' 'CMD' 'WORD' 'NUM' 'SYM' 'VSEP'
        self.v = v
        self.pos = pos
        self.src = src

    def __repr__(self):
        return f'{self.k}:{self.v!r}@{self.src}:{self.pos}'


SYMS = ['<<', '>>', '{', '}', '<', '>', '(', ')', '[', ']', '~', '|', '=', "'", ',', '-', '^', '_', '.', '*', '/', ':', '!', '?', '+', '#']


def _skip_scheme(s, i):
    """s[i] is the first char after '#' or '$'. Returns the end index of the Scheme datum."""
    n = len(s)
    while i < n and s[i] in "'`,@#":  # quote prefixes, ## (2.18 #'#t style)
        i += 1
        if s[i - 1] in "'`" :
            while i < n and s[i] in ' \t':
                i += 1
    while i < n and s[i] in ' \t':  # '# 0': the Scheme reader skips the blank after '#' (Mutopia BWV 791, 796, 799, 800)
        i += 1
    if i >= n:
        return i
    c = s[i]
    if c == '(':
        depth = 0
        while i < n:
            c = s[i]
            if c == '"':
                i += 1
                while i < n and s[i] != '"':
                    i += 2 if s[i] == '\\' else 1
            elif c == ';':
                while i < n and s[i] != '\n':
                    i += 1
                continue
            elif c == '(':
                depth += 1
            elif c == ')':
                depth -= 1
                if depth == 0:
                    return i + 1
            elif c == '#' and i + 1 < n and s[i + 1] == '\\':  # #\( character literal
                i += 3
                continue
            i += 1
        return i
    if c == '"':
        i += 1
        while i < n and s[i] != '"':
            i += 2 if s[i] == '\\' else 1
        return i + 1
    if c == '{':  # #{ ... #} embedded LilyPond (rare): skip to #}
        j = s.find('#}', i)
        return n if j < 0 else j + 2
    m = re.compile(r'[^\s(){}"\[\]]+').match(s, i)
    return m.end() if m else i + 1


def lex(s, src=''):
    toks = []
    i = 0
    n = len(s)
    while i < n:
        c = s[i]
        if c in ' \t\r\n\f﻿':
            i += 1
            continue
        if c == '%':
            if i + 1 < n and s[i + 1] == '{':
                j = s.find('%}', i + 2)
                i = n if j < 0 else j + 2
            else:
                j = s.find('\n', i)
                i = n if j < 0 else j + 1
            continue
        if c == '"':
            j = i + 1
            buf = []
            while j < n and s[j] != '"':
                if s[j] == '\\' and j + 1 < n:
                    buf.append(s[j + 1])
                    j += 2
                else:
                    buf.append(s[j])
                    j += 1
            toks.append(Tok('STR', ''.join(buf), i, src))
            i = j + 1
            continue
        if c in '#$':
            j = _skip_scheme(s, i + 1)
            toks.append(Tok('SCM', s[i:j], i, src))
            i = j
            continue
        if c == '\\':
            if i + 1 < n and s[i + 1] == '\\':
                toks.append(Tok('VSEP', '\\\\', i, src))
                i += 2
                continue
            m = re.compile(r'[A-Za-z]+(?:[-_][A-Za-z]+)*').match(s, i + 1)
            if m:
                toks.append(Tok('CMD', m.group(0), i, src))
                i = m.end()
            else:
                toks.append(Tok('CMD', s[i + 1], i, src))
                i += 2
            continue
        if c == '<' and s.startswith('<<', i):
            toks.append(Tok('SYM', '<<', i, src))
            i += 2
            continue
        if c == '>' and s.startswith('>>', i):
            toks.append(Tok('SYM', '>>', i, src))
            i += 2
            continue
        if c.isdigit():
            m = re.compile(r'\d+').match(s, i)
            toks.append(Tok('NUM', int(m.group(0)), i, src))
            i = m.end()
            continue
        if c.isalpha() or ord(c) > 127:
            m = re.compile(r'[A-Za-z\u0080-￿]+(?:[-_][A-Za-z]+)*').match(s, i)
            w = m.group(0)
            toks.append(Tok('WORD', w, i, src))
            i = m.end()
            continue
        if c in SYMS:
            toks.append(Tok('SYM', c, i, src))
            i += 1
            continue
        if c == '@':
            i += 1
            continue
        raise LyError(f'lexer: unexpected {c!r} at {src}:{i}')
    return toks
