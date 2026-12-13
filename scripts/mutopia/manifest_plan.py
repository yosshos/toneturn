"""Rows for the proposal round (docs/REPERTOIRE-GAPS-2026-12-13.md §8): Mutopia files that are not in the library, each with a
CHECKED level (Henle HN 1669 Songs without Words, HN 1636 Lyric Pieces, HN 264 Mazurkas). Run build.py with MUTOPIA_PLAN=1.
Nothing here is added to the library."""
from manifest import ITEMS as _LIB, C, item as _item  # noqa: F401

ITEMS = []


def item(*a, **k):
    n = len(_LIB)
    _item(*a, **k)
    ITEMS.append(_LIB.pop())  # keep the library rows untouched


# level = HENLE_TO_LEVEL of the Henle level (HN 1669: Op. 19 No. 5 = 7, Op. 53 No. 5 = 6; appendix Op. 85/1 and Op. 102/3 = 5; HN 1636: Op. 65 No. 6 = 6; HN 264: Op. 6 No. 1 = 5)
item('Mendelssohn-BartholdyF/O19/5.Inquietude', 'plan-mendelssohn-19-5', 'Mendelssohn', 'Song without Words Op. 19 No. 5 (Inquietude)', 'שיר ללא מילים', 'Op. 19 No. 5', 8, 1832, ['voicing'], timing='flexible', levelBasis='Henle HN 1669 level 7')
item('Mendelssohn-BartholdyF/O53/SongWW_opus53no5', 'plan-mendelssohn-53-5', 'Mendelssohn', 'Song without Words Op. 53 No. 5', 'שיר ללא מילים', 'Op. 53 No. 5', 8, 1841, ['voicing'], timing='flexible', levelBasis='Henle HN 1669 level 6', match='53')
item('Mendelssohn-BartholdyF/O85/LiederOhneWorte_-_Op85_No1', 'plan-mendelssohn-85-1', 'Mendelssohn', 'Song without Words Op. 85 No. 1', 'שיר ללא מילים', 'Op. 85 No. 1', 7, 1851, ['voicing'], timing='flexible', levelBasis='Henle HN 1669 appendix level 5')
item('Mendelssohn-BartholdyF/O102/SongWW_opus102no3', 'plan-mendelssohn-102-3', 'Mendelssohn', 'Song without Words Op. 102 No. 3', 'שיר ללא מילים', 'Op. 102 No. 3', 7, 1851, ['voicing'], timing='flexible', levelBasis='Henle HN 1669 appendix level 5', match='102')
item('GriegE/O65/troldhaugen', 'plan-grieg-65-6', 'Grieg', 'Wedding Day at Troldhaugen', 'יום חתונה בטרולדהאוגן', 'Op. 65 No. 6', 8, 1896, ['octaves'], timing='flexible', levelBasis='Henle HN 1636 level 6', match='troldhaugen|65')
item('ChopinFF/O6/Mazurka-Op6-No1', 'plan-chopin-6-1', 'Chopin', 'Mazurka in F sharp minor Op. 6 No. 1', 'מזורקה', 'Op. 6 No. 1', 7, 1832, ['rubato'], timing='flexible', ccby='3.0', levelBasis='Henle HN 264 level 5')
