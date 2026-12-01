"""Minimal Standard MIDI File reader (data only; nothing is executed)."""
from fractions import Fraction
import struct


class Midi:
    def __init__(self):
        self.ppq = 384
        self.tracks = []  # list of dict(name, notes=[(on, off, pitch, vel, ch)])
        self.tempos = []  # (tick, us_per_quarter)
        self.timesigs = []  # (tick, num, den)
        self.keysigs = []  # (tick, sf, mi)
        self.fmt = 1


def read(path):
    b = open(path, 'rb').read()
    if b[:4] != b'MThd':
        raise ValueError('not a MIDI file')
    hl = struct.unpack('>I', b[4:8])[0]
    fmt, ntr, div = struct.unpack('>HHH', b[8:14])
    if div & 0x8000:
        raise ValueError('SMPTE')
    m = Midi()
    m.ppq = div
    m.fmt = fmt
    o = 8 + hl
    for _ in range(ntr):
        if b[o:o + 4] != b'MTrk':
            break
        ln = struct.unpack('>I', b[o + 4:o + 8])[0]
        p = o + 8
        end = p + ln
        o = end
        tick = 0
        run = 0
        name = ''
        open_ = {}
        notes = []

        def vlq():
            nonlocal p
            v = 0
            while True:
                c = b[p]
                p += 1
                v = (v << 7) | (c & 0x7F)
                if not c & 0x80 or p >= end:
                    return v
        while p < end:
            tick += vlq()
            st = b[p]
            if st & 0x80:
                p += 1
            else:
                st = run
            if st == 0xFF:
                typ = b[p]
                p += 1
                ln2 = vlq()
                data = b[p:p + ln2]
                p += ln2
                if typ == 0x51 and ln2 == 3:
                    m.tempos.append((tick, (data[0] << 16) | (data[1] << 8) | data[2]))
                elif typ == 0x58 and ln2 >= 2:
                    m.timesigs.append((tick, data[0], 2 ** data[1]))
                elif typ == 0x59 and ln2 == 2:
                    sf = data[0] - 256 if data[0] > 127 else data[0]
                    m.keysigs.append((tick, sf, data[1]))
                elif typ == 0x03:
                    name = data.decode('latin-1')
                continue
            if st in (0xF0, 0xF7):
                p += vlq()
                continue
            run = st
            kind = st & 0xF0
            ch = st & 0x0F
            if kind in (0x80, 0x90):
                pitch, vel = b[p], b[p + 1]
                p += 2
                k = (ch, pitch)
                if kind == 0x90 and vel > 0:
                    if k in open_:  # retrigger without release: close the old one
                        on, v0 = open_.pop(k)
                        notes.append((on, tick, pitch, v0, ch))
                    open_[k] = (tick, vel)
                else:
                    if k in open_:
                        on, v0 = open_.pop(k)
                        notes.append((on, tick, pitch, v0, ch))
            elif kind in (0xC0, 0xD0):
                p += 1
            else:
                p += 2
        m.tracks.append({'name': name, 'notes': notes})
    return m


def whole(m, tick):
    """Ticks -> whole notes (Fraction)."""
    return Fraction(tick, m.ppq * 4)
