"""The classical shelf's scan-checked rows (2026-12-09, owner: thicken the classical piano repertoire and études; the
gap map is .claude/docs-src/classical-gaps.md). Each set lives in its own module so parallel work never touches the
same lines; this module only gathers them. Built with `scan_build.py <out> --classical`, installed with
`install_scan.py <out> <repo> --classical` into src/content/library/scanClassical.ts.

Every row has the LibraryMeta fields (engine/library/schema.ts) except `notes` (scan_build.py fills it); the notes are
scripts/omr/scan-checks/<id>.txt (scantext.py format)."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

ROWS = []
for _mod in ('scan_rows_bach_lp', 'scan_rows_gurlitt', 'scan_rows_etudes', 'scan_rows_misc', 'scan_rows_turk', 'scan_rows_etudes_a', 'scan_rows_etudes_b', 'scan_rows_etudes_c', 'scan_rows_etudes_e', 'scan_rows_etudes_f', 'scan_rows_etudes_g'):
    try:
        ROWS += __import__(_mod).ROWS
    except ModuleNotFoundError as e:
        if e.name != _mod:
            raise
