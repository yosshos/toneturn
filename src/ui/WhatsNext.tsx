// Progress › What's next (IA 2026-12-07, owner): the path screen is gone, its concept order stays — the next steps of the
// current unit, in road order, then the unit after it. Each row opens its step through the same opener the path used.
import type { PathUnit, UnitStep } from '../engine/path';
import { LineIcon } from './LineIcon';

type Lang = 'en' | 'he';

/** The steps still ahead in a unit, road order, bonus steps left out. */
export const stepsAhead = (u: PathUnit): UnitStep[] => u.steps.filter((x) => !x.step.bonus && x.state !== 'done' && x.state !== 'mastered' && x.state !== 'tested' && x.state !== 'placed');

const TX = {
  en: { title: "What's next", now: 'Next', later: 'After the step before it', known: 'Known from your playing', unit: 'Unit {n}', then: 'Then: unit {n}', none: 'Every step of this unit is done. The next unit opens with your next practice.' },
  he: { title: 'מה הבא', now: 'הבא', later: 'אחרי השלב שלפניו', known: 'מוכר מהנגינה', unit: 'יחידה {n}', then: 'אחר כך: יחידה {n}', none: 'כל השלבים ביחידה הזו הושלמו. היחידה הבאה נפתחת באימון הבא.' },
} as const;

export function WhatsNext({ lang, units, title, onOpen, max = 4 }: { lang: Lang; units: PathUnit[]; title: (x: UnitStep) => string; onOpen: (x: UnitStep, unit: PathUnit) => void; max?: number }) {
  const t = TX[lang];
  const cur = units.find((u) => u.status === 'current');
  const next = units.find((u) => u.status === 'projected');
  if (!cur && !next) return null;
  const unit = cur ?? next!;
  const ahead = stepsAhead(unit).slice(0, max);
  const no = (u: PathUnit) => String(u.no ?? u.n);
  return (
    <section className="c2-next" aria-label={t.title} data-whats-next={unit.id}>
      <div className="c2-gt">{t.title}</div>
      <div className="c2-rows">
        {ahead.map((x, i) => {
          const known = x.status === 'known';
          const locked = x.state === 'locked';
          return (
            <button key={x.step.id} type="button" className="c2-row" onClick={() => onOpen(x, unit)} disabled={locked} data-next-step={x.step.id} data-next-state={x.state}>
              <span className="c2-g">{i === 0 && !locked ? <LineIcon k="next" size={20} /> : <span className="c2-num">{i + 1}</span>}</span>
              <span className="c2-txt">
                <span dir="auto">{title(x)}</span>
                <small>{known ? t.known : locked ? t.later : i === 0 ? `${t.now} · ${t.unit.replace('{n}', no(unit))}` : t.unit.replace('{n}', no(unit))}</small>
              </span>
              {!locked && <LineIcon k="chev" size={16} className="c2-chev" />}
            </button>
          );
        })}
        {!ahead.length && <p className="c2-note">{t.none}</p>}
      </div>
      {cur && next && <p className="c2-note" data-next-unit={next.id}>{t.then.replace('{n}', no(next))}</p>}
    </section>
  );
}
