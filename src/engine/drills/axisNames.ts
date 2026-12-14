// The one axis-name table of the expression and time axes (SPEC-VARIATIONS v2 §2, §6.2; SPEC-BADGES §12.3): what each
// axis is called when a line names the axis itself rather than one of its values (exprName in expr.ts names values).
// Kept apart from expr.ts as pure data so the badge words (badgeText.ts, in the first chunk) can read it without the
// variation engine; expr.ts re-exports it. Pure.

import type { ExprAxis } from './expr';

export const AXIS_NAME: Readonly<Record<ExprAxis, { en: string; he: string }>> = {
  loud: { en: 'Even loudness', he: 'עוצמה אחידה' },
  'loud-shape': { en: 'Loudness shape', he: 'צורת עוצמה' },
  accent: { en: 'Accents', he: 'הטעמות' },
  balance: { en: 'Hand balance', he: 'איזון ידיים' },
  artic: { en: 'Articulation', he: 'ארטיקולציה' },
  'artic-shape': { en: 'Length shape', he: 'צורת אורך' },
  pedal: { en: 'Pedal', he: 'פדל' },
  swing: { en: 'Swing', he: 'סווינג' },
  click: { en: 'Sparse click', he: 'קליק דליל' },
  place: { en: 'Time feel', he: 'מיקום בפעמה' },
  slow: { en: 'Slow tempo', he: 'טמפו איטי' },
};

/** The 10 VAR v2 expression axes a badge counts (SPEC-BADGES §12.1): every axis but `slow` (F23's own first). */
export const EXPRESSION_AXES: readonly ExprAxis[] = ['loud', 'loud-shape', 'accent', 'artic', 'artic-shape', 'balance', 'pedal', 'swing', 'click', 'place'];
