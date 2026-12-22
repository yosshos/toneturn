// Progress › What's next of a course without tracks (IA 2026-12-07, owner): the path screen is gone, its concept order stays — the next steps of the
// current unit, in road order, then the unit after it. Each row opens its step through the same opener the path used.
import { useState, type ReactNode } from 'react';
import type { PathUnit, UnitStep } from '../engine/path';
import { LineIcon } from './LineIcon';
import type { ClosedBy } from '../engine/needs';
import { ClosedLegend, LockIcon, NeedsLine, openStep } from './ClosedStep';

type Lang = 'en' | 'he';

/** The steps still ahead in a unit, road order, bonus steps left out. */
const CLOSED = new Set<UnitStep['state']>(['done', 'mastered', 'tested', 'placed']);
export const stepsAhead = (u: PathUnit): UnitStep[] => u.steps.filter((x) => !x.step.bonus && !CLOSED.has(x.state));

const TX = {
  en: { title: "What's next", now: 'Next', later: 'After the step before it', known: 'Known from your playing', skipped: 'Skipped: you know this', unit: 'Unit {n}', then: 'Then: unit {n}', none: 'Every step of this unit is done. The next unit opens with your next practice.', rooms: 'Practice rooms and topics', roomsSub: 'Every topic and room of the course', hide: 'Hide', aboutUnit: 'About this unit', aboutCourse: 'About this course', promo: 'Open checkpoint · unit {n}' },
  he: { title: 'מה הבא', now: 'הבא', later: 'אחרי השלב שלפניו', known: 'מוכר מהנגינה', skipped: 'דילגת: מוכר לך', unit: 'יחידה {n}', then: 'אחר כך: יחידה {n}', none: 'כל השלבים ביחידה הזו הושלמו. היחידה הבאה נפתחת באימון הבא.', rooms: 'חדרי תרגול ונושאים', roomsSub: 'כל הנושאים והחדרים של הקורס', hide: 'הסתרה', aboutUnit: 'על היחידה', aboutCourse: 'על הקורס', promo: 'בדיקת שלב פתוחה · יחידה {n}' },
} as const;

export function WhatsNext({ lang, units, title, onOpen, max = 4, skips, rooms, onAboutUnit, onAboutCourse, bare, closed }: { lang: Lang; units: PathUnit[]; title: (x: UnitStep) => string; onOpen: (x: UnitStep, unit: PathUnit) => void; max?: number; /** Concepts skipped with "Skip, I know this" (settings.conceptSkips). */ skips?: Readonly<Record<string, string>>; /** The path's practice rooms and topics (PathExtras), opened from the last row. */ rooms?: ReactNode; /** Replays the unit opener (the path's "About this unit"). */ onAboutUnit?: (u: PathUnit) => void; /** Replays the course opener (once it has played). */ onAboutCourse?: () => void; /** A course with tracks: the cards of the one next step are the section (TrackNextCards over engine/nextStep.ts, under its own heading; owner 2026-12-22: one track too — this list knows no level); only the rooms row stays, with no second heading. */ bare?: boolean; /** The one gate (ClosedStep closedOfPathStep): a closed step keeps its place, dimmed, one Needs line, the tap opens its Harmony step. */ closed?: (x: UnitStep) => ClosedBy | null }) {
  const t = TX[lang];
  const [roomsOpen, setRoomsOpen] = useState(false);
  const cur = units.find((u) => u.status === 'current');
  const next = units.find((u) => u.status === 'projected');
  if (!cur && !next && !rooms) return null;
  const roomsRow = rooms ? (
    <>
      <button type="button" className="c2-row" onClick={() => setRoomsOpen((o) => !o)} aria-expanded={roomsOpen} data-next-rooms={roomsOpen ? 'open' : 'closed'}>
        <span className="c2-g">
          <LineIcon k="lessons" size={20} />
        </span>
        <span className="c2-txt">
          <span dir="auto">{t.rooms}</span>
          <small>{roomsOpen ? t.hide : t.roomsSub}</small>
        </span>
        <LineIcon k="chev" size={16} className={`c2-chev ${roomsOpen ? 'is-open' : ''}`} />
      </button>
      {roomsOpen && <div className="c2-rooms" data-next-rooms-list>{rooms}</div>}
    </>
  ) : null;
  if (!cur && !next)
    return (
      <section className="c2-next" aria-label={t.title} data-whats-next="">
        {!bare && <div className="c2-gt">{t.title}</div>}
        <div className="c2-rows">{roomsRow}</div>
      </section>
    );
  const unit = cur ?? next!;
  const ahead = stepsAhead(unit).slice(0, max);
  const no = (u: PathUnit) => String(u.no ?? u.n);
  // A past unit whose checkpoint is still open (not a gate: the next unit is already current) keeps it here, first.
  const pending = units.filter((u) => u.status === 'past').flatMap((u) => u.steps.filter((x) => x.step.kind === 'check' && !CLOSED.has(x.state)).map((x) => ({ x, u })));
  return (
    <section className="c2-next" aria-label={t.title} data-whats-next={unit.id}>
      <div className="c2-gt">{t.title}</div>
      <div className="c2-rows">
        {pending.map(({ x, u }) => (
          <button key={x.step.id} type="button" className="c2-row" onClick={() => onOpen(x, u)} data-next-step={x.step.id} data-next-state={x.state} data-next-promo={u.id}>
            <span className="c2-g">
              <LineIcon k="next" size={20} />
            </span>
            <span className="c2-txt">
              <span dir="auto">{title(x)}</span>
              <small>{t.promo.replace('{n}', no(u))}</small>
            </span>
            <LineIcon k="chev" size={16} className="c2-chev" />
          </button>
        ))}
        {ahead.map((x, i) => {
          const known = x.status === 'known';
          const skipped = !!skips?.[x.step.id];
          const locked = x.state === 'locked';
          const shut = !known && !skipped ? (closed?.(x) ?? null) : null;
          if (shut)
            return (
              <button key={x.step.id} type="button" className="c2-row cs-closed" onClick={() => openStep(shut.open)} data-next-step={x.step.id} data-next-state="closed" data-closed-open={shut.open}>
                <span className="c2-g cs-g">
                  <LockIcon size={18} />
                </span>
                <span className="c2-txt">
                  <span dir="auto">{title(x)}</span>
                  <NeedsLine c={shut} lang={lang} />
                </span>
                <LineIcon k="chev" size={16} className="c2-chev" />
              </button>
            );
          return (
            <button key={x.step.id} type="button" className="c2-row" onClick={() => onOpen(x, unit)} disabled={locked} data-next-step={x.step.id} data-next-state={x.state} {...(skipped ? { 'data-next-skipped': '1' } : {})}>
              <span className="c2-g">{i === 0 && !locked ? <LineIcon k="next" size={20} /> : <span className="c2-num">{i + 1}</span>}</span>
              <span className="c2-txt">
                <span dir="auto">{title(x)}</span>
                <small>{known ? t.known : skipped ? t.skipped : locked ? t.later : i === 0 ? `${t.now} · ${t.unit.replace('{n}', no(unit))}` : t.unit.replace('{n}', no(unit))}</small>
              </span>
              {!locked && <LineIcon k="chev" size={16} className="c2-chev" />}
            </button>
          );
        })}
        {!ahead.length && <p className="c2-note">{t.none}</p>}
        {roomsRow}
      </div>
      {closed && ahead.some((x) => closed(x)) && <ClosedLegend lang={lang} />}
      {cur && next && <p className="c2-note" data-next-unit={next.id}>{t.then.replace('{n}', no(next))}</p>}
      {(onAboutUnit || onAboutCourse) && (
        <div className="c2-next-about">
          {onAboutUnit && (
            <button type="button" className="c2-link" onClick={() => onAboutUnit(unit)} data-unit-about={unit.id}>
              {t.aboutUnit}
            </button>
          )}
          {onAboutCourse && (
            <button type="button" className="c2-link" onClick={onAboutCourse} data-course-intro="next">
              {t.aboutCourse}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
