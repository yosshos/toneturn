"""Round 4 (Levels 4-5, docs/REPERTOIRE-GAPS-2026-12-13.md section 8): Mutopia files with a CHECKED board label. Run build.py with MUTOPIA_PLAN=manifest_round45.
Nothing here is added to the library."""
from manifest import ITEMS as _LIB, item as _item  # noqa: F401

ITEMS = []


def item(*a, **k):
    _item(*a, **k)
    ITEMS.append(_LIB.pop())


item('HandelGF/HWV585/sonatina-in-b-flat-major', 'r45-handel-585', 'Handel', 'Sonatina in B-flat Major', 'סונטינה בסי במול מז׳ור', 'HWV 585', 5, 1859, [], essential=False, type='piece',
     levelBasis='RCM Piano Syllabus 2022 Level 5: Handel, Sonatina in B flat Major, HWV 585', pubBasis='Handel\'s Werke (1859), the named edition')
