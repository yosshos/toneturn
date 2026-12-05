"""Unit tests for the repair rules of repair.py (each class, and no fix when the reading is not unique).
usage: python -I scripts/omr/test_repair.py"""
import os
import sys
import unittest
import xml.etree.ElementTree as ET
from fractions import Fraction as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import repair  # noqa: E402

Q, E, S = F(1), F(1, 2), F(1, 4)


def note(base, dots=0, omr=None, group=None, three=False):
    return dict(kind='note', base=base, dots=dots, group=group, three=three, omr=omr if omr is not None else (base, dots, False))


def rest(base, dots=0, omr='same'):
    return dict(kind='rest', base=base, dots=dots, group=None, three=False, omr=(base, dots, False) if omr == 'same' else omr)


class Decide(unittest.TestCase):
    def test_dot_added(self):
        # 3/4: half (printed dotted, OMR plain) -> half.
        new, cls = repair.decide([note(F(2), 1, omr=(F(2), 0, False))], F(3), (3, 4))
        self.assertEqual(new, [(F(2), 1, False)])
        self.assertEqual(cls, ['dot+'])

    def test_dot_removed(self):
        evs = [note(E), note(E), note(E, 0, omr=(E, 1, False)), note(E), note(Q), note(Q)]
        new, cls = repair.decide(evs, F(4), (4, 4))
        self.assertEqual(cls, ['dot-'])
        self.assertEqual(new[2], (E, 0, False))

    def test_value_from_beams(self):
        # four quarters read where the print beams eighths, plus a half: 4/4 fits only with the printed eighths
        evs = [note(E, omr=(Q, 0, False), group=1) for _ in range(4)] + [note(F(2))]
        new, cls = repair.decide(evs, F(4), (4, 4))
        self.assertEqual(set(cls), {'value'})
        self.assertEqual([n[0] for n in new], [E, E, E, E, F(2)])

    def test_implied_triplets_simple_time(self):
        evs = [note(E, group=1) for _ in range(3)] + [note(E, group=2) for _ in range(3)] + [note(F(2))]
        new, cls = repair.decide(evs, F(4), (4, 4))
        self.assertEqual(set(cls), {'triplet-beam'})
        self.assertEqual([n[2] for n in new], [True] * 6 + [False])

    def test_no_implied_triplets_in_compound_time(self):
        evs = [note(E, group=1) for _ in range(3)] + [note(E, group=2) for _ in range(3)] + [note(E)]
        new, why = repair.decide(evs, F(3), (6, 8))
        self.assertIsNone(new)
        self.assertIn('no unique fit', why)

    def test_printed_three(self):
        evs = [note(E, group=1, three=True) for _ in range(3)] + [note(Q), note(F(2))]
        new, cls = repair.decide(evs, F(4), (4, 4))
        self.assertEqual(set(cls), {'triplet-3'})

    def test_printed_three_over_wrong_group(self):
        evs = [note(E, group=1, three=True) for _ in range(2)] + [note(Q, group=1, three=True), note(F(2))]
        new, why = repair.decide(evs, F(4), (4, 4))
        self.assertIsNone(new)

    def test_untriplet(self):
        evs = [note(E, omr=(E, 0, True)) for _ in range(3)] + [note(Q, 1)]
        new, cls = repair.decide(evs, F(3), (6, 8))
        self.assertEqual(set(cls), {'untriplet'})

    def test_rest_added(self):
        evs = [note(E), note(E), note(E), rest(E, omr=None)]
        new, cls = repair.decide(evs, F(2), (2, 4))
        self.assertEqual(cls, ['rest+'])
        self.assertEqual(new[3], (E, 0, False))

    def test_printed_values_do_not_fit(self):
        # the print itself gives 5 quarters in 4/4 (a voice error of the OMR, not a value): no fix
        evs = [note(Q), note(F(2), omr=(F(2), 0, False)), note(Q), note(Q)]
        new, why = repair.decide(evs, F(4), (4, 4))
        self.assertIsNone(new)

    def test_unread_value(self):
        evs = [note(Q), dict(note(Q), base=None), note(F(2))]
        new, why = repair.decide(evs, F(4), (4, 4))
        self.assertIsNone(new)
        self.assertIn('not read', why)

    def test_forward_counts(self):
        evs = [dict(kind='forward', dur=F(1)), note(Q, omr=(E, 0, False)), note(F(2))]
        new, cls = repair.decide(evs, F(4), (4, 4))
        self.assertEqual(new[0], None)
        self.assertEqual(cls, ['value'])


class Helpers(unittest.TestCase):
    def test_columns(self):
        self.assertEqual(repair.columns([10.0, 10.1, 10.05], 1.5), 1)  # a chord's dots: one column
        self.assertEqual(repair.columns([10.0, 13.0], 1.5), 2)  # a double dot

    def test_simple_time(self):
        self.assertTrue(repair.simple_time((4, 4)))
        self.assertTrue(repair.simple_time((3, 8)))
        self.assertFalse(repair.simple_time((6, 8)))
        self.assertFalse(repair.simple_time((12, 8)))

    def test_set_value_triplet_and_dot(self):
        el = ET.fromstring('<note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice>'
                           '<type>eighth</type><stem>up</stem><staff>1</staff></note>')
        repair.set_value(el, E, 0, True, True, 6)
        self.assertEqual(el.findtext('duration'), '2')
        self.assertEqual(el.findtext('time-modification/actual-notes'), '3')
        tags = [c.tag for c in el]
        self.assertLess(tags.index('time-modification'), tags.index('stem'))
        repair.set_value(el, Q, 1, False, False, 6)
        self.assertEqual(el.findtext('duration'), '9')
        self.assertEqual(el.findtext('type'), 'quarter')
        self.assertEqual(len(el.findall('dot')), 1)
        self.assertIsNone(el.find('time-modification'))

    def test_one_divisions(self):
        root = ET.fromstring('<score-partwise><part id="P1"><measure><attributes><divisions>2</divisions></attributes>'
                             '<note><duration>4</duration></note></measure><measure><attributes><divisions>3</divisions>'
                             '</attributes><note><duration>3</duration></note><backup><duration>3</duration></backup>'
                             '</measure></part></score-partwise>')
        self.assertTrue(repair.one_divisions(root))
        self.assertEqual([d.text for d in root.iter('divisions')], ['6', '6'])
        self.assertEqual([d.text for d in root.iter('duration')], ['12', '6', '6'])

    def test_rest_element(self):
        el = repair.rest_element(dict(value=(E, 0, False), voice='5', staff=2), 4)
        self.assertIsNotNone(el.find('rest'))
        self.assertEqual((el.findtext('duration'), el.findtext('voice'), el.findtext('type'), el.findtext('staff')), ('2', '5', 'eighth', '2'))


if __name__ == '__main__':
    unittest.main()
