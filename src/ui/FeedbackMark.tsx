// The feedback mark (zoom-out D #9, 2026-12-01): right / wrong / almost, each a solid disc in its token colour
// (src/feedback.css, the --fb-* tokens) carrying its own shape — a check, a cross, a dash — so the state never rests on colour alone.
import { Icon } from './icons';

export type FeedbackTone = 'right' | 'wrong' | 'almost';

/** The tone of an exercise's feedback kind; a sung note that was only sharp or flat is "almost". Null: no verdict. */
export function feedbackTone(kind: string, sung?: string | null): FeedbackTone | null {
  if (kind === 'correct' || kind === 'correct-retry') return 'right';
  if (kind === 'retry' || kind === 'reveal') return sung === 'sharp' || sung === 'flat' ? 'almost' : 'wrong';
  return null;
}

const SHAPE = { right: 'check', wrong: 'close', almost: 'minus' } as const;

export function FeedbackMark({ tone, size = 14 }: { tone: FeedbackTone; size?: number }) {
  return (
    <i className="fb-mark" data-fb-mark={tone} aria-hidden="true">
      <Icon k={SHAPE[tone]} size={size} />
    </i>
  );
}
