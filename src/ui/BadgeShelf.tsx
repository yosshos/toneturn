// SPEC-BADGES §5: the one shelf (Progress → Badges). Recent (3, by earned date), Next up (≤ 3 rows, bars ≤ 92 %),
// Earned by family (count-only headers, tiles with pips; the tier only in the disc's aria-label), the records strip,
// the empty state and a detail sheet (earned tiers with their dates, the next tier's remains, share). It reads
// `readLog(progress.badges)` plus the evaluation, one source, so the pips, Recent and Next up never disagree.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { BADGE_BY_ID } from '../engine/badgeCatalog';
import type { BadgeDef, BadgeEval, EarnedBadge, FactArgs, Lang, NextUp, SourceLink } from '../engine/badgeTypes';
import { badgeCount, badgeKicker, badgeName, courseName, dateText, FAMILY_HEADER, FAMILY_ORDER, factParts, factText, instCourse, P_ORDER, remainsText, shelfFamily, tierAria, tierRoman, type FactSeg } from '../engine/badgeText';
import type { CourseId } from '../engine/courses';
import { badgeSeen, markBadgesSeen } from '../storage/badgeEvidence';
import { BadgeDisc, FAMILY_HUE, glyphInk } from './BadgeDisc';
import { RecordsStrip } from './BadgeRecords';
import { shareCanvas } from './Stats';
import '../badges.css';
import { isTypingTarget } from './typingTarget';

const S = {
  recent: { en: 'Recent', he: 'לאחרונה' },
  next: { en: 'Next up', he: 'הבאים בתור' },
  empty: { en: 'Your first badges come with your first exercises.', he: 'התגים הראשונים מגיעים עם התרגילים הראשונים.' },
  start: { en: 'Start practising', he: 'להתחיל לתרגל' },
  thisCourse: { en: 'This course', he: 'הקורס הזה' },
  allCourses: { en: 'All courses', he: 'כל הקורסים' },
  share: { en: 'Share', he: 'שיתוף' },
  close: { en: 'Close', he: 'סגירה' },
  open: { en: 'Open', he: 'פתיחה' },
  newDot: { en: 'New', he: 'חדש' },
  title: { en: 'Badges', he: 'תגים' },
};

/** The fact line's segments: names in `data-name` spans, numbers in LTR islands. */
export function FactLine({ parts }: { parts: FactSeg[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.t === 'name' ? (
          <span key={i} data-name="">
            {p.s}
          </span>
        ) : p.t === 'num' ? (
          <bdi key={i} dir="ltr">
            {p.s}
          </bdi>
        ) : (
          <span key={i}>{p.s}</span>
        ),
      )}
    </>
  );
}

/** Tiers a def has for an instance (1 for a single). */
export function tiersOf(def: Pick<BadgeDef, 'tiers'>, course: CourseId | null): number {
  if (!def.tiers) return 1;
  if (Array.isArray(def.tiers)) return def.tiers.length || 1;
  return (course && def.tiers[course]?.length) || Math.max(1, ...Object.values(def.tiers).map((t) => t?.length ?? 0));
}

/** `<def>[:<inst>][#<tier>]` → its parts. A def id may itself hold colons (the K ids `tech:…`): the longest prefix
 *  the catalogue knows is the def. */
export function parseBadgeKey(key: string, has: (id: string) => boolean = (id) => BADGE_BY_ID.has(id)): { id: string; inst?: string; tier: number } {
  const [head, t] = key.split('#');
  const segs = head.split(':');
  let n = segs.length;
  while (n > 1 && !has(segs.slice(0, n).join(':'))) n--;
  const id = segs.slice(0, n).join(':');
  const inst = n < segs.length ? segs.slice(n).join(':') : undefined;
  return { id, inst, tier: t ? Number(t) || 1 : 1 };
}

/** Every logged key as an earned badge: the evaluation's when it has it, else rebuilt from the catalogue (a key earned
 *  before keeps its date and shows its date as the fact). */
export function shelfEntries(log: Record<string, string>, ev: BadgeEval | null): EarnedBadge[] {
  const byKey = new Map((ev?.earned ?? []).map((e) => [e.key, e]));
  const out: EarnedBadge[] = [];
  for (const [key, at] of Object.entries(log)) {
    const e = byKey.get(key);
    if (e) {
      out.push({ ...e, at });
      continue;
    }
    const k = parseBadgeKey(key);
    const def = BADGE_BY_ID.get(k.id);
    if (!def) continue;
    out.push({ key, def, inst: k.inst, tier: k.tier, of: tiersOf(def, instCourse(def, k.inst)), at, fact: { date: at } });
  }
  return out;
}

/** One tile per (def, instance): its highest earned tier; L02 / L03 keep only the highest level per area / course. */
export interface Tile {
  top: EarnedBadge;
  all: EarnedBadge[];
}
export function tilesOf(list: EarnedBadge[]): Tile[] {
  const m = new Map<string, EarnedBadge[]>();
  for (const e of list) {
    let g = `${e.def.id}:${e.inst ?? ''}`;
    if (e.def.id === 'L02') g = `L02:${(e.inst ?? '').split(':').slice(0, 2).join(':')}`;
    if (e.def.id === 'L03') g = `L03:${(e.inst ?? '').split(':')[0]}`;
    const a = m.get(g) ?? [];
    a.push(e);
    m.set(g, a);
  }
  const lv = (e: EarnedBadge) => (e.def.id === 'L02' ? Number((e.inst ?? '').split(':')[2]) || 0 : e.def.id === 'L03' ? Number((e.inst ?? '').split(':')[1]) || 0 : e.tier);
  return [...m.values()].map((all) => {
    const sorted = [...all].sort((a, b) => lv(a) - lv(b) || (a.at < b.at ? -1 : 1));
    return { top: sorted[sorted.length - 1], all: sorted };
  });
}

const inCourse = (e: { def: BadgeDef; inst?: string }, course: CourseId): boolean => {
  const c = instCourse(e.def, e.inst);
  if (c) return c === course;
  return e.def.courses === 'all' || e.def.courses.includes(course);
};

const LEVEL_ORDER = ['L03', 'L04', 'L06', 'L01', 'L02', 'L05'];
function tileOrder(a: Tile, b: Tile): number {
  const da = a.top.def;
  const db = b.top.def;
  if (da.family === 'P' && db.family === 'P') return P_ORDER.indexOf(da.id) - P_ORDER.indexOf(db.id);
  if (da.family === 'L' && db.family === 'L') {
    const ia = (a.top.inst ?? '').split(':').slice(0, 2).join(':');
    const ib = (b.top.inst ?? '').split(':').slice(0, 2).join(':');
    return LEVEL_ORDER.indexOf(da.id) - LEVEL_ORDER.indexOf(db.id) || (ia < ib ? -1 : ia > ib ? 1 : 0);
  }
  return da.id < db.id ? -1 : da.id > db.id ? 1 : (a.top.inst ?? '') < (b.top.inst ?? '') ? -1 : 1;
}

export interface BadgeShelfProps {
  lang: Lang;
  log: Record<string, string>;
  ev: BadgeEval | null;
  course: CourseId;
  courses: CourseId[];
  onStart?: () => void;
  onOpenSource?: (src: SourceLink, b: EarnedBadge) => void;
}

export function BadgeShelf({ lang, log, ev, course, courses, onStart, onOpenSource }: BadgeShelfProps) {
  const [scope, setScope] = useState<'course' | 'all'>('course');
  const [open, setOpen] = useState<Tile | null>(null);
  const all = useMemo(() => shelfEntries(log, ev), [log, ev]);
  const list = scope === 'all' || courses.length < 2 ? all : all.filter((e) => inCourse(e, course));
  const [seen] = useState(() => badgeSeen());
  // the "new" dot clears once the shelf has been opened
  useEffect(() => {
    markBadgesSeen(Object.keys(log));
  }, [log]);
  const recent = [...list].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, 3);
  const next = (ev?.next ?? []).filter((n) => !n.def.hidden && (scope === 'all' || courses.length < 2 || inCourse(n, course))).slice(0, 3);
  const tiles = tilesOf(list);
  const fams = FAMILY_ORDER.filter((f) => f !== 'K').map((f) => ({ f, tiles: tiles.filter((t) => shelfFamily(t.top.def.family) === f).sort(tileOrder) })).filter((x) => x.tiles.length);
  const filter =
    courses.length > 1 ? (
      <div className="seg-row bdg-filter" role="tablist">
        <button type="button" role="tab" aria-selected={scope === 'course'} className={scope === 'course' ? 'on' : ''} onClick={() => setScope('course')}>
          {`${S.thisCourse[lang]} · ${courseName(course, lang)}`}
        </button>
        <button type="button" role="tab" aria-selected={scope === 'all'} className={scope === 'all' ? 'on' : ''} onClick={() => setScope('all')}>
          {S.allCourses[lang]}
        </button>
      </div>
    ) : null;
  if (!all.length)
    return (
      <div className="bdg-shelf" data-badge-shelf="empty">
        {next.length > 0 && <NextUpCard next={next} lang={lang} />}
        <section className="set-card bdg-empty">
          <BadgeDisc family="F" size={64} outline of={1} />
          <p>{S.empty[lang]}</p>
          {onStart && (
            <button type="button" className="btn small" onClick={onStart}>
              {S.start[lang]}
            </button>
          )}
        </section>
        <RecordsStrip records={ev?.records} lang={lang} />
      </div>
    );
  return (
    <div className="bdg-shelf" data-badge-shelf>
      {filter}
      {recent.length > 0 && (
        <section className="set-card bdg-recent">
          <h2 className="bdg-h">{S.recent[lang]}</h2>
          <ul className="bdg-recent-list">
            {recent.map((e) => (
              <li key={e.key}>
                <button type="button" className="bdg-recent-row" onClick={() => setOpen(tilesOf(all).find((t) => t.all.some((x) => x.key === e.key)) ?? null)}>
                  <BadgeDisc family={e.def.family} size={72} tier={e.tier} of={e.of} course={instCourse(e.def, e.inst)} label={discLabel(e, lang)} />
                  <span className="bdg-recent-text">
                    <b>{badgeName(e, lang)}</b>
                    <small>
                      <FactLine parts={factParts(e.def, e.fact, lang)} />
                    </small>
                  </span>
                  {!seen[e.key] && <span className="bdg-dot" aria-label={S.newDot[lang]} />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {next.length > 0 && <NextUpCard next={next} lang={lang} />}
      {fams.map(({ f, tiles: ts }) => (
        <section key={f} className="set-card bdg-family" data-family={f}>
          <h2 className="bdg-h">
            {FAMILY_HEADER[f][lang]} <small className="bdg-count">{badgeCount(ts.length, lang)}</small>
          </h2>
          <ul className="bdg-tiles">
            {ts.map((t) => (
              <li key={t.top.key}>
                <button type="button" className="bdg-tile" onClick={() => setOpen(t)}>
                  <BadgeDisc family={t.top.def.family} size={64} tier={t.top.tier} of={t.top.of} course={instCourse(t.top.def, t.top.inst)} label={discLabel(t.top, lang)} />
                  <span className="bdg-tile-name">{badgeName(t.top, lang)}</span>
                  {t.all.some((x) => !seen[x.key]) && <span className="bdg-dot" aria-label={S.newDot[lang]} />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <RecordsStrip records={ev?.records} lang={lang} />
      {open && <BadgeSheet tile={open} next={ev?.next ?? []} lang={lang} onClose={() => setOpen(null)} onOpenSource={onOpenSource} />}
    </div>
  );
}

const discLabel = (e: EarnedBadge, lang: Lang): string => {
  const a = tierAria(e.tier, e.of, lang);
  return a ? `${badgeName(e, lang)} · ${a}` : badgeName(e, lang);
};

function NextUpCard({ next, lang }: { next: NextUp[]; lang: Lang }) {
  return (
    <section className="set-card bdg-next">
      <h2 className="bdg-h">{S.next[lang]}</h2>
      <ul className="bdg-next-list">
        {next.map((n) => (
          <li key={`${n.def.id}:${n.inst ?? ''}#${n.tier}`} className="bdg-next-row">
            <BadgeDisc family={n.def.family} size={40} outline tier={n.tier} of={tiersOf(n.def, instCourse(n.def, n.inst))} noPips />
            <span className="bdg-next-text">
              <b>{badgeName(n, lang)}</b>
              <small>{remainsText(n.remains, lang)}</small>
              <span className="bdg-bar" aria-hidden="true">
                <span style={{ width: `${Math.round(100 * Math.min(0.92, Math.max(0, n.into)))}%` }} />
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BadgeSheet({ tile, next, lang, onClose, onOpenSource }: { tile: Tile; next: NextUp[]; lang: Lang; onClose: () => void; onOpenSource?: (src: SourceLink, b: EarnedBadge) => void }) {
  const e = tile.top;
  const nx = next.find((n) => n.def.id === e.def.id && (n.inst ?? '') === (e.inst ?? ''));
  useEffect(() => {
    const k = (ev: KeyboardEvent) => !isTypingTarget(ev) && ev.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet bdg-sheet" role="dialog" aria-modal="true" aria-labelledby="bdg-sheet-title" onClick={(x) => x.stopPropagation()} data-badge-sheet={e.key}>
        <BadgeDisc family={e.def.family} size={96} tier={e.tier} of={e.of} course={instCourse(e.def, e.inst)} label={discLabel(e, lang)} />
        <h2 id="bdg-sheet-title">{badgeName(e, lang)}</h2>
        <ul className="bdg-sheet-tiers">
          {tile.all.map((x) => (
            <li key={x.key}>
              {x.of > 1 && <span className="bdg-sheet-tier" aria-hidden="true">{tierRoman(x.tier)}</span>}
              {tile.all.length > 1 && x.def.name === 'composed' && <b>{badgeName(x, lang)} · </b>}
              <FactLine parts={factParts(x.def, x.fact, lang)} />
              {!x.fact.date && <small> · {dateText(x.at, lang)}</small>}
            </li>
          ))}
        </ul>
        {nx && <p className="field-hint">{remainsText(nx.remains, lang)}</p>}
        <div className="bdg-sheet-actions">
          {onOpenSource && e.def.source !== 'none' && (
            <button type="button" className="btn small ghost" onClick={() => onOpenSource(e.def.source, e)}>
              {S.open[lang]}
            </button>
          )}
          <button type="button" className="btn small ghost" onClick={() => void shareBadge(e, lang)}>
            {S.share[lang]}
          </button>
          <button type="button" className="btn small" onClick={onClose}>
            {S.close[lang]}
          </button>
        </div>
      </div>
    </div>
  );
}

/** §5.8 the share card: 1080 × 1080, the disc's sheets, the name, the fact, date and course, the tier numeral and the
 *  wordmark. Never a metal, "unlocked!" or emoji. File `toneturn-badge-<slug>.png`. */
export function shareBadge(e: EarnedBadge, lang: Lang) {
  const name = badgeName(e, lang);
  const fact = factText(e.def, e.fact as FactArgs, lang);
  const hue = FAMILY_HUE[e.def.family];
  const course = instCourse(e.def, e.inst);
  return shareCanvas(
    (ctx, w) => {
      ctx.save();
      ctx.translate(w / 2, 360);
      const sheet = (rot: number, color: string, dy: number) => {
        ctx.save();
        ctx.rotate((rot * Math.PI) / 180);
        ctx.fillStyle = color;
        roundRect(ctx, -170, -170 + dy, 340, 340, 110);
        ctx.fill();
        ctx.restore();
      };
      sheet(-9, shade(hue, 0.35), 12);
      sheet(6, shade(hue, 0.15), -6);
      sheet(0, hue, 0);
      if (e.of > 1) {
        ctx.fillStyle = glyphInk(hue);
        ctx.font = '700 120px Rubik, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tierRoman(e.tier), 0, 8);
      }
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 64px Rubik, system-ui, sans-serif';
      ctx.fillText(name, w / 2, 660, w - 120);
      ctx.fillStyle = '#ddd3f5';
      ctx.font = '400 40px Rubik, system-ui, sans-serif';
      ctx.fillText(fact, w / 2, 740, w - 120);
      ctx.fillText(`${badgeKicker(course, lang)} · ${dateText(e.at, lang)}`, w / 2, 810, w - 120);
    },
    `toneturn-badge-${e.def.slug}.png`,
    `${name} · ${fact}`,
  );
}
function shade(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + ([30, 16, 51][i] - v) * t));
  return `rgb(${c.join(',')})`;
}
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A heading-less wrapper for places that only need the title. */
export const BADGES_TITLE = S.title;
export type { ReactNode };
