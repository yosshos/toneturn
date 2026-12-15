// SPEC-REHARM v2 §7: per-slot chord feedback of a rule take — the chord the reader heard in each slot (bar number above,
// the chord symbol LTR in its own isolate), kept or broken, and the key to the two marks (memory symbol-legend). Shape and
// word, never colour alone: a broken slot has a dashed edge and its chord in the bad ink; a slot with nothing read says so.
import type { RbrGoal } from '../engine/drills/rbrDrills';
import type { TakeMetrics } from '../engine/drills/types';
import { rbChordName, type RbQ } from '../engine/reharmRules';

const TX = {
  en: { kept: 'Keeps the rule', broke: 'Breaks the rule', none: 'no chord', bar: 'Bar', aria: 'Chords per bar' },
  he: { kept: 'שומר על הכלל', broke: 'שובר את הכלל', none: 'אין אקורד', bar: 'תיבה', aria: 'אקורדים לפי תיבה' },
};

export function RbrChordRow({ m, goal, lang }: { m: NonNullable<TakeMetrics['rbr']>; goal: RbrGoal; lang: 'en' | 'he' }) {
  const t = TX[lang];
  return (
    <div className="rbr-feedback" data-rbr-row={m.ok.map((x) => (x ? 1 : 0)).join('')}>
      <ul className="rbr-row" aria-label={t.aria}>
        {goal.ctx.slots.map((s, i) => {
          const c = m.chords[i];
          const [root, q] = c ? c.split(':') : [];
          const name = c ? rbChordName({ root: Number(root), q: q as RbQ }, goal.ctx) : null;
          return (
            <li key={i} className={m.ok[i] ? 'ok' : 'bad'} data-rbr-slot={i}>
              <span className="rb-bar">{`${t.bar} ${s.bar + 1}`}</span>
              {name ? <b><bdi dir="ltr">{name}</bdi></b> : <b>{t.none}</b>}
            </li>
          );
        })}
      </ul>
      <p className="mark-legend rbr-legend" data-rbr-legend="1">
        <span className="ml-item"><span className="sw" aria-hidden="true" />{t.kept}</span>
        <span className="ml-item"><span className="sw bad" aria-hidden="true" />{t.broke}</span>
      </p>
    </div>
  );
}
