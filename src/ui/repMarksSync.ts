// SPEC-REPERTOIRE-READING §2.10 (P7): the teacher's marks reach the student's pieces. The server keeps the log
// (toneturn_rep_marks); every sync folds the live marks into each stored piece's `plan.rep.teacher` (an undone mark
// drops out), and the pieces save only when something changed. Nothing runs before the migration (repMarksOn), and a
// failed read changes nothing (the marks already folded in stay until the next good read).

import { repMarksFor, repMarksOn } from '../cloud/teacher';
import { teacherOf, withTeacher } from '../engine/piece/teacherMarks';
import { pieceKeyOf } from '../engine/repertoireArea';
import { loadPieces, savePieces } from '../storage/pieceStore';

/** Reads the student's marks and folds them in; the number of pieces changed. Never throws. */
export async function syncRepMarks(): Promise<number> {
  if (!repMarksOn()) return 0;
  try {
    const marks = await repMarksFor(null);
    const ps = await loadPieces();
    const changed = ps.flatMap((sp) => {
      const plan = withTeacher(sp.plan, teacherOf(marks, pieceKeyOf(sp)));
      return plan === sp.plan ? [] : [{ ...sp, plan }];
    });
    if (changed.length) await savePieces(changed);
    return changed.length;
  } catch {
    return 0;
  }
}
