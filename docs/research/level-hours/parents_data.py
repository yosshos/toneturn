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

# ---- v0.3 (owner question 2026-12-24 evening): the test. A step is a FORM only when it asks for the same musical idea as its
# parent and changes the notes' order, start, hand, range, register or key layout. A step that teaches an idea its parent does not
# teach is an exercise of its own at its own level, with its own keys. Inside a group of one idea one step is the exercise (the
# basic) and the others are its forms (they rotate once the basic is passed).
OWNIDEA = {}
def own(ids, group, why):
    for i in ids.split(): OWNIDEA[i] = (group, why)
own('k-solo-6', 'a pivot inside the line', 'the pivot used to shape a line is not the arpeggio exercise: it is one rule of the improvisation path ("a pivot inside the line"), one step at about L7; its other steps are its forms (owner correction 2026-12-24)')
own('k-harrisline-19', 'Barry\'s chromatic scale in two voices', 'two voices in 3rds, 6ths and 10ths on the chromatic bebop scale: an idea of its own; basic of the group')
own('harris-16', 'half step into each chord', 'a dominant as a line with a half step into each chord: a new approach idea, not a form of "bebop at tempo"')
own('harris-17', 'chromatic runs between chord tones', 'chromatic runs between chord tones: a different idea from the half-step rule')
own('harris-8', 'the brothers', 'dominants a minor 3rd apart (the four brothers as lines): the family idea 6.2 does not teach; basic of the group')
own('harris-29', 'the family of minor 6ths', 'a different chord family, not another order of the brothers')
own('harris-18', 'the important minor', 'lines through each chord\'s 6th-diminished scale (the important minor): its own idea; basic of the group')
own('k-harrisline-25', 'the triplet rules', 'a distinct rule (triplets) the half-step rule does not contain')
own('k-harrisline-21', 'seven down to the 3rd', 'a distinct rule')
own('k-harrisline-28', 'the miscellaneous rule', 'a distinct rule')
own('k-harrisline-4', 'the three important arpeggios', 'the three arpeggios are vocabulary of their own, not a way of playing the scale')
own('k-harrisline-10', 'scale outline of a tune', 'taking a tune\'s outline as one scale: an idea; basic of the group (the other tunes are its forms)')
own('k-tpair-1', 'triad pairs', 'the pair of triads over one root: the idea the rule triad-pair joins at 8.1, not taught by any earlier step; basic of the group')
own('k-tpair-16', 'symmetric pairs', 'symmetric pairs and the tritone pair in minor 3rds: new pairs, a new idea')
own('k-ctx-10', 'the Coltrane substitution', 'the Coltrane sub over ii-V-I: an idea; near 8.3 but not taught there')
own('jazz-10', 'blues turnarounds', 'turnarounds are an idea the riff steps do not teach')
for i in OWNIDEA: P.pop(i, None)
FORMGROUP = {}
def forms(basic, ids, group, why):
    for i in ids.split():
        P[i] = (basic, 'T', 'c'); FORMGROUP[i] = (group, why)
forms('k-sharm-11', 'harris-19 harris-21', 'pivot arpeggio', 'a pivot is a 7th chord arpeggiated in an inversion up the scale (BARRY-HARRIS-THEORY 7): a form of the 7th chords arpeggiated on every degree (major and modes); it enters when its speed and leap fit (L7-L8) although its parent is closed')
forms('k-sharm-12', 'harris-20', 'pivot arpeggio', 'the same for minor and the Harris scales (6 and diminished 7th): a form of k-sharm-12; late entry')
forms('k-solo-6', 'harris-22 harris-23 harris-24 k-tune-13 k-istage-44 k-harrisline-13', 'a pivot inside the line', 'the same pivot-in-a-line rule in a descending scale, with an enclosure, in a tune, in a stage or in a Barry line: another order, start or setting')
LATE = {'harris-19', 'harris-20', 'harris-21'}   # forms that enter late on purpose: the 2-level gap rule does not apply
forms('k-harrisline-19', 'k-harrisline-34', 'chromatic scale in two voices', 'the same two voices with every interval: another interval layout')
forms('harris-8', 'harris-27 harris-28 k-ctx-1 k-ctx-2 k-ctx-4 k-ctx-5', 'the brothers', 'the same brothers on the cycle, as a family, in a context or a turnaround: another key layout or setting')
forms('harris-18', 'k-vocab-9', 'the important minor', '"make it minor" is the important minor applied')
forms('k-harrisline-10', 'k-harrisline-14 k-harrisline-18 k-harrisline-30', 'scale outline of a tune', 'the same outline idea on other tunes: another key layout')
forms('k-tpair-1', 'k-tpair-2 k-tpair-3 k-tpair-4 k-tpair-5 k-theory-4 k-theory-6 k-solo-7 k-ctx-8', 'triad pairs', 'the same pairs in another order, inversion, voicing, setting or improvised')
forms('k-tpair-3', 'k-tpair-6 k-tpair-7 k-tpair-9 k-tpair-11 k-tpair-13 k-tpair-15', 'triad pairs', 'the same pairs over two octaves, across the hands, or in a progression or form: another range, hand or key layout (attached to k-tpair-3, within 2 levels)')
forms('k-ctx-4', 'harris-27 harris-28 k-ctx-5', 'the brothers', 'the same brothers at L8: another key layout or setting (attached to k-ctx-4, within 2 levels)')
forms('k-tpair-3', 'k-ctx-8 k-solo-7 k-theory-4 k-theory-6', 'triad pairs', 'the same pairs improvised, over ii-V-I or in inversions: another setting (attached to k-tpair-3, within 2 levels)')
forms('k-ctx-4', 'k-harrisline-35', 'the brothers', 'the 3-to-b9 line over two dominants a bar: the brothers in another bar layout')
own('k-sharm-29', 'the important minor as one sound', 'the important minor heard as one sound over ii-V, and the expressions mixed per bar: a chord idea of its own (its lines are harris-18)'); P.pop('k-sharm-29', None)
