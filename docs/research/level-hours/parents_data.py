# The 107 steps of today's Improvisation area that have no place of their own in the research path, each mapped to the parent
# whose rotation will carry it as a form (owner decision 2026-12-24, Barry Harris). 'P' = a path step code, 'T' = a technique exercise.
# conf: c = clear parent, w = weak (nearest parent; the owner or the outside reader may confirm), n = the content enters later than today
P = {}
def g(parent, kind, conf, ids):
    for i in ids.split(): P[i] = (parent, kind, conf)
g('5.3', 'P', 'c', 'harris-6 k-vocab-5 k-vocab-6 k-vocab-7 k-tune-11 k-tune-12 k-solo-4')
g('5.4', 'P', 'c', 'harris-7 harris-14 harris-15 k-vocab-9 k-harrisline-2 k-harrisline-4 k-harrisline-7 k-harrisline-12 k-harrisline-21 k-harrisline-28 k-harrisline-33 k-istage-42')
g('5.2', 'P', 'c', 'k-vocab-8 k-harrisline-35')
g('5.1', 'P', 'c', 'harris-29 k-harrisline-16')
g('5.7', 'P', 'c', 'k-harrisline-25')
g('6.2', 'P', 'c', 'harris-8 harris-27 harris-28 k-ctx-1 k-ctx-2 k-ctx-4 k-ctx-5')
g('6.7', 'P', 'c', 'harris-12')
g('6.6', 'P', 'c', 'jazz-6 jazz-7 k-istage-37')
g('7.1', 'P', 'w', 'k-ctx-6')
g('7.2', 'P', 'c', 'harris-19 harris-20 k-tune-13 k-solo-6 k-istage-44 k-harrisline-10 k-harrisline-13 k-harrisline-14 k-harrisline-18')
g('7.5', 'P', 'c', 'k-theory-7 k-solo-8 k-ctx-9')
g('8.1', 'P', 'c', 'k-theory-4 k-theory-6 k-solo-7 k-ctx-8 k-tune-14 k-tune-15 k-harrisline-19 k-harrisline-34')
g('8.1', 'P', 'n', 'k-tpair-1 k-tpair-2 k-tpair-3 k-tpair-4 k-tpair-5 k-tpair-6 k-tpair-7 k-tpair-9 k-tpair-11 k-tpair-13 k-tpair-15 k-tpair-16')
g('8.2', 'P', 'c', 'harris-16 harris-17 harris-21 harris-22 harris-23 harris-24 k-solo-5 k-hlfast-2 k-hlfast-3 k-hlfast-4')
g('8.3', 'P', 'c', 'k-harrisline-30')
g('8.3', 'P', 'w', 'k-ctx-10')
g('V2.1', 'P', 'w', 'jazz-10')
g('V8.1', 'P', 'c', 'k-keylick-16 k-keylick-17 k-keylick-18 k-keylick-19 k-keylick-20')
g('V8.3', 'P', 'w', 'k-solo-13')
g('V8.4', 'P', 'c', 'k-solo-9')
g('4.4', 'P', 'c', 'k-solo-2')
g('0.3', 'P', 'c', 'k-impro-4 k-impro-5 k-impro-7')
g('2.2', 'P', 'c', 'k-istage-22')
g('2.1', 'P', 'c', 'k-istage-24')
g('3.5', 'P', 'c', 'k-istage-60')
g('4.8', 'P', 'w', 'k-istage-25 k-istage-26')
g('6.8', 'P', 'c', 'k-istage-38')
g('7.8', 'P', 'c', 'k-istage-45')
g('8.8', 'P', 'c', 'k-istage-51')
# forms of technique exercises (jazz track only): the 6th-diminished family is a form of the scale
g('harris-1', 'T', 'c', 'harris-18 k-harrisline-6')   # major scale, 6th-diminished and Barry's chromatic (bebop major) forms
g('k-modes-3', 'T', 'c', 'k-harrisline-11')            # dominant: bebop dominant form
g('harris-25', 'T', 'c', 'k-sharm-28 k-sharm-29 k-harrisline-15')   # minor scale, minor 6th-diminished form
g('harris-26', 'T', 'c', 'k-sharm-27')                  # dominant, 7th-diminished and 7b5-diminished form
SCALE_FORMS = {'harris-1': 'the major scale (6th-diminished form)', 'harris-25': 'the minor scale (minor 6th-diminished form)', 'harris-26': 'the dominant scale (7th- and 7b5-diminished forms)'}
