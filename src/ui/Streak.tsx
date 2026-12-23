// Streak 2.0 UI (spec addendum N): flame states, the streak screen after the first session of the day,
// the streak sheet (calendar, freezes, gems, shop) and the "freeze used" notice. Reduced motion respected.

import { Toni } from './Toni';
import { Icon } from './icons';
import { Close } from './kit';
import { forwardRef, useEffect, useRef, useState } from 'react';
import { useAmbient, usePlayOnMount } from './paper/motion';
import { PaperSheets } from './paper/Sheets';
import { addDays, canBuy, canBuyCosmetic, COSMETICS, daysBetween, FRAMES, MAX_FREEZES, ownsCosmetic, PRICES, weekStartOf, type Purchase, type StreakState } from '../engine/streak';
import type { Strings } from '../i18n/strings';
import { intlTag } from '../i18n/translate';

const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
const reduced = () => document.documentElement.dataset.motion === 'reduced';

/** The streak mark (0.61, SPEC-REDESIGN): a streak is counted in bars — a measure with two notes, coloured once today is in.
 *  (The name stays Flame for the callers.)
 *  Its two note heads flicker when it plays (src/paper-motion.css): on a tap, as the streak goes up, and softly on the
 *  home screen while the streak is lit (the only ambient motion besides the current path node). */
export const Flame = forwardRef<SVGSVGElement, { lit: boolean; size?: number }>(function Flame({ lit, size = 22 }, ref) {
  return (
    <svg ref={ref} className={`flame bars ${lit ? 'lit' : 'cold'}`} width={size * 1.3} height={size} viewBox="0 0 30 22" fill="none" aria-hidden="true">
      {/* 0.65 (owner): no pale-yellow block behind the mark — it made the chip unreadable. */}
      <path fill="none" d="M2 5H28M2 9H28M2 13H28M2 17H28" stroke="currentColor" strokeWidth="1.2" opacity={lit ? 0.5 : 0.35} />
      <path fill="none" d="M2 2V20M15 2V20M28 2V20" stroke="currentColor" strokeWidth="2.2" />
      <g className="fl-n fl-n1">
        <ellipse cx="8.5" cy="14" rx="3.4" ry="2.5" transform="rotate(-20 8.5 14)" fill={lit ? 'var(--purple, #6D28D9)' : 'currentColor'} opacity={lit ? 1 : 0.45} />
      </g>
      <g className="fl-n fl-n2">
        <ellipse cx="21.5" cy="9.5" rx="3.4" ry="2.5" transform="rotate(-20 21.5 9.5)" fill={lit ? 'var(--coral, #FF8A3D)' : 'currentColor'} opacity={lit ? 1 : 0.3} />
      </g>
    </svg>
  );
});

/** The streak chip in the top bar. `home`: on the home screen the lit flame flickers softly while on screen. */
export function StreakChip({ t, st, onOpen, home = false }: { t: Strings; st: StreakState; onOpen: () => void; home?: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  useAmbient(ref, 'flicker', home && st.practicedToday && st.count > 0);
  return (
    <button ref={ref} className={`chip streak streak-chip ${st.practicedToday ? 'done' : 'todo'}`} onClick={onOpen} aria-label={st.count > 0 ? `${t.streak}: ${st.count}${st.practicedToday ? '' : ` · ${t.streakTodo}`}` : t.streakTodo}>
      <Flame lit={st.practicedToday} />
      {/* (no discouraging zero: after a break, or on day one, the flame alone) */}
      {st.count > 0 && <b>{st.count}</b>}
    </button>
  );
}

/** Days practiced in the current run (counting back from today, skipping freeze / repaired days). */
export function runDays(st: StreakState, today: string): Set<string> {
  const freeze = new Set(st.freezeDays);
  const repaired = new Set(st.repairedDays);
  const out = new Set<string>();
  let d = st.practicedToday ? today : addDays(today, -1);
  let left = st.count;
  while (left > 0) {
    if (!freeze.has(d) && !repaired.has(d)) {
      out.add(d);
      left--;
    }
    d = addDays(d, -1);
  }
  return out;
}

/** A day's letter in the app's language (the page's lang, not the browser's locale): א–ש in Hebrew, S M T … in English. */
export function dayLetter(day: string, lang: 'he' | 'en' = typeof document !== 'undefined' && document.documentElement.lang === 'he' ? 'he' : 'en'): string {
  const w = new Date(day + 'T12:00:00').getDay();
  return (lang === 'he' ? ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'])[w];
}

function WeekStrip({ st, today, t }: { st: StreakState; today: string; t: Strings }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const freeze = new Set(st.freezeDays);
  const fermata = new Set(st.fermataDays ?? []);
  const run = runDays(st, today);
  return (
    <ol className="week-strip" dir="ltr" aria-label={t.thisWeek}>
      {days.map((d, i) => {
        const isToday = i === 6;
        const done = run.has(d);
        return (
          <li key={d} className={`${done ? 'done' : ''} ${freeze.has(d) ? 'freeze' : ''} ${fermata.has(d) ? 'fermata' : ''} ${isToday ? 'today' : ''}`} style={{ ['--i' as string]: i }} data-held={fermata.has(d) ? 'fermata' : freeze.has(d) ? 'freeze' : undefined}>
            <span>{dayLetter(d)}</span>
            <i aria-hidden="true">{fermata.has(d) ? <Icon k="fermata" size={14} /> : freeze.has(d) ? <Icon k="snow" size={14} /> : done ? <Icon k="flame" size={14} /> : null}</i>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Full-screen moment after the first qualifying session of the day (spec N.2 / N.5). Zoom-out D (2026-12-01): solid and
 * mature — a milestone raises the Paper sheets behind the mark (no particles), and no gem count here (`gemsGained` is
 * still passed by the callers; the gem economy belongs to the progress-model build).
 */
export function StreakCelebration({ t, before, after, today, onDone }: { t: Strings; before: number; after: StreakState; gemsGained: number; today: string; onDone: () => void }) {
  const [shown, setShown] = useState(reduced() ? after.count : before);
  const milestone = after.milestones.find((m) => m.day === today && m.days === after.count);
  // The streak goes up: the flame grows and flickers as the count rolls.
  const flame = useRef<SVGSVGElement>(null);
  usePlayOnMount(flame, 650, after.count);
  useEffect(() => {
    if (reduced()) return;
    const id = window.setTimeout(() => setShown(after.count), 650);
    try {
      navigator.vibrate?.(30);
    } catch {
      /* not supported */
    }
    return () => window.clearTimeout(id);
  }, [after.count]);
  return (
    <div className="streak-celebrate" role="dialog" aria-modal="true" aria-label={t.streakExtended}>
      <div className="sc-flame ps-host" data-sc-milestone={milestone ? milestone.days : undefined}>
        {milestone && <PaperSheets tone="sun" />}
        <Flame ref={flame} lit size={132} />
        <span className="sc-toni">
          <Toni state="streak" size={78} />
        </span>
      </div>
      <div className="sc-count" dir="ltr" aria-live="polite">
        <span key={shown} className="roll">
          {shown}
        </span>
      </div>
      <h1>{milestone ? fmt(t.milestoneReached, { n: milestone.days }) : t.streakExtended}</h1>
      <WeekStrip st={after} today={today} t={t} />
      {after.next && <p className="sc-next">{fmt(t.daysToMilestone, { n: after.next.left, m: after.next.days })}</p>}
      <p className="field-hint">{t.seeYouTomorrow}</p>
      <button className="btn primary" onClick={onDone} autoFocus>
        {t.continue}
      </button>
    </div>
  );
}

/**
 * Slice 7 (COURSE-FEEDBACK-UI §4.6): the day's streak as a bottom sheet AFTER the recap (it used to cover the recap on
 * the first finish of the day). Opened by the recap's exit, its Continue carries on with that exit.
 */
export function StreakAfterSheet({ t, before, after, today, onDone }: { t: Strings; before: number; after: StreakState; gemsGained: number; today: string; onDone: () => void }) {
  const [shown, setShown] = useState(reduced() ? after.count : before);
  const milestone = after.milestones.find((m) => m.day === today && m.days === after.count);
  const flame = useRef<SVGSVGElement>(null);
  usePlayOnMount(flame, 450, after.count);
  useEffect(() => {
    if (reduced()) return;
    const id = window.setTimeout(() => setShown(after.count), 450);
    return () => window.clearTimeout(id);
  }, [after.count]);
  return (
    <div className="sheet-backdrop streak-after-backdrop" onClick={onDone}>
      <div className="sheet streak-after" role="dialog" aria-modal="true" aria-label={t.streakExtended} data-streak-sheet="1" onClick={(e) => e.stopPropagation()}>
        <div className="sa-head">
          <span className="ps-host sa-mark">
            {milestone && <PaperSheets tone="sun" />}
            <Flame ref={flame} lit size={34} />
          </span>
          <span className="sa-count" dir="ltr" aria-live="polite">
            <span key={shown} className="roll">
              {shown}
            </span>
          </span>
          <h2>{milestone ? fmt(t.milestoneReached, { n: milestone.days }) : t.streakExtended}</h2>
        </div>
        <WeekStrip st={after} today={today} t={t} />
        {after.next && <p className="sa-line">{fmt(t.daysToMilestone, { n: after.next.left, m: after.next.days })}</p>}
        <button className="btn primary" onClick={onDone} autoFocus data-streak-continue="1">
          {t.continue}
        </button>
      </div>
    </div>
  );
}

/** Streak sheet: calendar, freezes, gems, next milestone, shop (spec N.3–N.5). */
export function StreakSheet({
  t,
  st,
  gems,
  today,
  lang,
  onBuy,
  purchases = [],
  frame,
  onBuyCosmetic,
  onFrame,
  onClose,
}: {
  t: Strings;
  st: StreakState;
  gems: number;
  today: string;
  lang: 'he' | 'en';
  onBuy: (kind: 'freeze' | 'repair') => void;
  purchases?: Purchase[];
  frame?: string | null;
  onBuyCosmetic?: (item: string) => void;
  onFrame?: (frame: string | null) => void;
  onClose: () => void;
}) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const first = `${month}-01`;
  const startDow = daysBetween(weekStartOf(first), first); // the first of the month's column in a Monday-first grid
  const nDays = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  const freeze = new Set(st.freezeDays);
  const repaired = new Set(st.repairedDays);
  const milestoneDays = new Set(st.milestones.map((m) => m.day));
  const practiced = runDays(st, today);
  const shift = (n: number) => {
    const [y, m] = month.split('-').map(Number);
    const dt = new Date(y, m - 1 + n, 1);
    setMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet streak-sheet" role="dialog" aria-modal="true" aria-label={t.streak} onClick={(e) => e.stopPropagation()}>
        <div className="menu-head">
          <h2>
            <Flame lit={st.practicedToday} size={26} /> {fmt(t.dayStreak, { n: st.count })}
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label={t.back}>
            <Icon k="close" />
          </button>
        </div>
        {!st.practicedToday && st.count > 0 && <p className="streak-risk">{t.streakTodo}</p>}
        <div className="streak-facts">
          <div>
            <small>{t.best}</small>
            <b>{st.best}</b>
          </div>
          <div>
            <small>{t.freezes}</small>
            <b data-freezes={st.freezes}>
              {Array.from({ length: st.freezes }, (_, i) => (
                <Icon key={i} k="snow" />
              ))}
              <span className="dim">
                {Array.from({ length: MAX_FREEZES - st.freezes }, (_, i) => (
                  <Icon key={i} k="snow" />
                ))}
              </span>
              {(st.fermatas ?? 0) > 0 &&
                Array.from({ length: st.fermatas ?? 0 }, (_, i) => <Icon key={`f${i}`} k="fermata" />)}
            </b>
            {(st.fermatas ?? 0) > 0 && (
              <small data-fermatas={st.fermatas}>
                {lang === 'he' ? `פרמטות מחברים: ${st.fermatas}` : `Fermatas from friends: ${st.fermatas}`}
              </small>
            )}
          </div>
          <div>
            <small>{t.gems}</small>
            <b><Icon k="gem" /> {gems}</b>
          </div>
        </div>
        {st.next && (
          <div className="milestone-ring" style={{ ['--p' as string]: `${(100 * (st.next.days - st.next.left)) / st.next.days}%` }}>
            <span>{fmt(t.daysToMilestone, { n: st.next.left, m: st.next.days })}</span>
          </div>
        )}
        <div className="cal-head">
          <button className="icon-btn small" onClick={() => shift(-1)} aria-label={lang === 'he' ? 'החודש הקודם' : 'Previous month'}>
            <Icon k="back" />
          </button>
          <b>{new Date(first + 'T12:00:00').toLocaleDateString(intlTag(lang), { month: 'long', year: 'numeric' })}</b>
          <button className="icon-btn small" onClick={() => shift(1)} aria-label={lang === 'he' ? 'החודש הבא' : 'Next month'} disabled={month >= today.slice(0, 7)}>
            <Icon k="fwd" />
          </button>
        </div>
        <ol className="streak-cal" dir="ltr">
          {Array.from({ length: startDow }, (_, i) => (
            <li key={`e${i}`} className="empty" />
          ))}
          {Array.from({ length: nDays }, (_, i) => {
            const d = `${month}-${String(i + 1).padStart(2, '0')}`;
            const cls = freeze.has(d) ? 'freeze' : repaired.has(d) ? 'repaired' : practiced.has(d) ? 'done' : '';
            const ferm = (st.fermataDays ?? []).includes(d);
            return (
              <li key={d} className={`${cls} ${ferm ? 'fermata' : ''} ${d === today ? 'today' : ''} ${milestoneDays.has(d) ? 'milestone' : ''}`} title={d} data-held={ferm ? 'fermata' : cls === 'freeze' ? 'freeze' : undefined} data-day={d}>
                {ferm ? <Icon k="fermata" size={14} /> : cls === 'freeze' ? <Icon k="snow" size={14} /> : i + 1}
              </li>
            );
          })}
        </ol>
        <section className="menu-card shop">
          <h3>{t.shop}</h3>
          <div className="shop-row">
            <div>
              <b><Icon k="snow" /> {t.streakFreeze}</b>
              <small>{t.freezeHint}</small>
            </div>
            <button className="btn primary small" disabled={!canBuy('freeze', gems, st)} onClick={() => onBuy('freeze')}>
              {PRICES.freeze} <Icon k="gem" />
            </button>
          </div>
          {st.repairable && (
            <div className="shop-row repair">
              <div>
                <b>{t.streakRepair}</b>
                <small>{fmt(t.repairHint, { n: st.repairable.lost })}</small>
              </div>
              <button className="btn primary small" disabled={!canBuy('repair', gems, st)} onClick={() => onBuy('repair')}>
                {PRICES.repair} <Icon k="gem" />
              </button>
            </div>
          )}
          <p className="field-hint">{t.gemsHint}</p>
        </section>
        {onBuyCosmetic && onFrame && (
          <section className="menu-card shop frames">
            <h3>{t.framesTitle}</h3>
            <div className="frame-grid">
              {FRAMES.map((id) => {
                const item = `frame-${id}`;
                const owned = ownsCosmetic(purchases, item);
                return (
                  <div key={id} className={`frame-opt ${frame === id ? 'on' : ''}`} data-frame-opt={id}>
                    <span className={`frame-preview avatar-frame fr-${id}`} aria-hidden="true" />
                    <b>{t.frameNames[id]}</b>
                    {owned ? (
                      <button className="btn ghost small" onClick={() => onFrame(frame === id ? null : id)}>
                        {frame === id ? t.frameNone : t.frameUse}
                      </button>
                    ) : (
                      <button className="btn primary small" disabled={!canBuyCosmetic(item, gems, purchases)} onClick={() => onBuyCosmetic(item)}>
                        {COSMETICS[item]} <Icon k="gem" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="field-hint">{t.framesHint}</p>
          </section>
        )}
      </div>
    </div>
  );
}

/** "Your freeze kept your 12-day streak" — shown once per used freeze. SPEC-DESIGN-PASS §6.1: a one-line kit Card with
 *  the kit Close (no boxed X). */
export function FreezeToast({ t, count, onClose, lang = 'en' }: { t: Strings; count: number; onClose: () => void; lang?: 'he' | 'en' }) {
  return (
    <div className="k-card freeze-k" role="status" data-freeze-toast="1">
      <span className="freeze-k-ic" aria-hidden="true">
        <Icon k="fermata" size={20} />
      </span>
      <span className="freeze-k-tx">{fmt(t.freezeUsed, { n: count })}</span>
      <Close lang={lang} onClick={onClose} />
    </div>
  );
}
