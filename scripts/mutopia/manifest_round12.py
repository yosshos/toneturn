"""Round 2026-12-19 (Repertoire at Levels 1-2): Mutopia files with a CHECKED board label, added to the library with install.py --add.
Run build.py with MUTOPIA_PLAN=manifest_round12."""
from manifest import ITEMS as _LIB, item as _item  # noqa: F401

ITEMS = []


def item(*a, **k):
    _item(*a, **k)
    ITEMS.append(_LIB.pop())


item('HandelGF/Aylesford/03-gavotte', 'handel-gavotte-g-hwv491', 'Handel', 'Gavotte in G', 'גבוט בסול מז׳ור', 'HWV 491', 2, 1930, ['independence', 'staccato'], essential=False, type='piece', match=r'gavotte',
     levelBasis='RCM Piano Syllabus 2022 Level 3: Handel, Gavotte in G Major, HWV 491', pubBasis='Edition Schott (1930), the dated edition the Mutopia file names')
