// Notation polish 2026-12-13: room on an item's right that VexFlow's formatter keeps free (NoteStaff: a played-instead
// head shown beside its written one). No DOM, no styles: the formatter's geometry is tested in node.
import type { VF } from './vexflowLoad';

/**
 * An invisible right-side modifier `px` wide: the formatter counts it in the item's width (so the next item starts after
 * it) and draws nothing. (A Vibrato is the one right-side modifier whose width is set directly; its drawing is switched
 * off.)
 */
export const roomOf = (VF: Pick<VF, 'Vibrato'>, px: number) => {
  const v = new VF.Vibrato().setVibratoWidth(px);
  (v as unknown as { draw: () => void }).draw = function (this: { setRendered?: () => void }) {
    this.setRendered?.();
  };
  return v;
};
