// The step inside a level (owner 2026-12-13; engine/library/levelStep.ts): five rising bars, the first n filled, the rest
// drawn as outlines (shape, not colour, carries the step), plus its words for screen readers. One legend line explains
// the mark wherever it shows (symbol-legend rule).

import { STEPS } from '../engine/library/levelStep';

type Lang = 'en' | 'he';

export const stepWords = (n: number, lang: Lang): string => (lang === 'he' ? `שלב ${n} מתוך ${STEPS} ברמה` : `Step ${n} of ${STEPS} in the level`);

export function StepMark({ n, lang }: { n: number; lang: Lang }) {
  const w = 4;
  const gap = 2;
  const H = 11;
  return (
    <svg className="step-mark" width={STEPS * w + (STEPS - 1) * gap} height={H} viewBox={`0 0 ${STEPS * w + (STEPS - 1) * gap} ${H}`} role="img" aria-label={stepWords(n, lang)} data-step={n}>
      <title>{stepWords(n, lang)}</title>
      {Array.from({ length: STEPS }, (_, i) => {
        const h = 3 + (i * (H - 3)) / (STEPS - 1);
        const on = i < n;
        return <rect key={i} x={i * (w + gap) + 0.5} y={H - h + 0.5} width={w - 1} height={h - 1} rx={0.5} fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1} />;
      })}
    </svg>
  );
}

/** The legend line (under a list that shows the mark). */
export function StepLegend({ lang }: { lang: Lang }) {
  const he = lang === 'he';
  return (
    <p className="k-note lb-legend step-legend" data-step-legend="1">
      <StepMark n={2} lang={lang} />
      <span>{he ? 'שלב בתוך הרמה: עמודה מלאה אחת = הקלה ברמה, חמש = הקשה. הרשימות מהקלה לקשה.' : 'Step inside the level: 1 filled bar = easiest of the level, 5 = hardest. Lists run easiest first.'}</span>
    </p>
  );
}
