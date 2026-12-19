// The side menu on a computer or tablet (SPEC-DESKTOP §3.1): replaces the phone's bottom tab bar and the menu sheet from
// 700 px wide. Sections with children expand in place (one at a time, following the current screen); Tools and Check
// yourself group what the menu sheet held. The start side follows the language (right in Hebrew, left in English) —
// all positioning is logical. Below 1100 px (or when collapsed) it is a narrow rail of icons with tooltips.
import { CourseChip } from './CourseSwitcher';
import { useCourse } from './courseContext';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { LineIcon } from './LineIcon';
import { Logo } from './brand/Logo';
import { Icon } from './icons';
import { openReportSheet, REPORT_TX } from './ReportProblem';
import { isHere, navCtxOf, navTree, sectionOf, type NavId, type NavSection, type SectionKey } from './navRegistry';
import { countNoun } from '../engine/plural';

// 2026-12-04 (owner): every item comes from the navigation registry (navRegistry.ts), the same lists the screens' own
// menus render: Practice's places and tools, Progress's links, the menu sheet's check-yourself group.
export type { NavId };
export { sectionOf };

/** Each section's symbol: the chrome's one thin-line set (IA 2026-12-07, LineIcon.tsx), the same as the bottom nav. */
const SECTION_ICON: Record<SectionKey, ReactNode> = {
  home: <LineIcon k="today" size={22} />,
  arcade: <LineIcon k="practice" size={22} />,
  skills: <LineIcon k="progress" size={22} />,
  friends: <LineIcon k="community" size={22} />,
  me: <LineIcon k="me" size={22} />,
  badges: <LineIcon k="badge" size={22} />,
  tools: <LineIcon k="tools" size={22} />,
  check: <LineIcon k="check" size={22} />,
  settings: <LineIcon k="settings" size={22} />,
};

const COLLAPSE_KEY = 'tt.side.collapsed';
const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
};

export function Sidebar({ route, lang, onNav, badges, me, extra }: { route: string; lang: 'en' | 'he'; onNav: (id: NavId) => void; badges?: Partial<Record<NavId, number | boolean>>; me: { name: string | null; streak: number; onOpen: () => void }; extra?: ReactNode }) {
  const here = sectionOf(route);
  // Screens outside the menu (a lesson, a game) keep the last section lit.
  const [last, setLast] = useState<SectionKey | null>(here ?? 'home');
  useEffect(() => {
    if (here) setLast(here);
  }, [here]);
  const lit = here ?? last;
  const [open, setOpen] = useState<string | null>(lit);
  useEffect(() => {
    if (lit) setOpen(lit);
  }, [lit]);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  // The rail (tablet width, or collapsed) has no room for nested items: a group opens the screen that holds them.
  const [wide, setWide] = useState(() => typeof matchMedia === 'undefined' || matchMedia('(min-width: 1100px)').matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const m = matchMedia('(min-width: 1100px)');
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  const rail = collapsed || !wide;
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      } catch {
        /* private mode */
      }
      return !c;
    });
  };
  const course = useCourse();
  const tree = useMemo(() => navTree(navCtxOf(course)), [course.active, course.examPrep, course.jazzOn, course.jazzFocus, course.tracks?.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const badge = (id: NavId) => {
    const b = badges?.[id];
    if (!b) return null;
    return <span className="sn-badge">{typeof b === 'number' ? b : ''}</span>;
  };
  const section = (s: NavSection) => {
    const key = s.key;
    const isOpen = open === key && !!s.children?.length;
    const on = lit === key;
    const label = s.head.label[lang];
    const current = !s.group && isHere(s.head, route, course.active);
    return (
      <div key={key} className={`sn-sec ${on ? 'on' : ''} ${isOpen ? 'open' : ''}`}>
        <div className="sn-row">
          <button
            className={`sn-item ${on && current ? 'current' : ''}`}
            onClick={() => (s.group ? (rail ? onNav(s.group.rail) : setOpen(isOpen ? null : key)) : (s.children && setOpen(key), onNav(s.head.id)))}
            aria-current={current ? 'page' : undefined}
            aria-expanded={s.group ? isOpen : undefined}
            title={label}
            data-nav={s.group ? `group:${key}` : s.head.id}
          >
            {SECTION_ICON[key]}
            <span className="sn-label">{label}</span>
            {!s.group && badge(s.head.id)}
          </button>
          {s.children && !s.group && (
            <button className="sn-chev" onClick={() => setOpen(isOpen ? null : key)} aria-expanded={isOpen} aria-label={label}>
              <Icon k="fwd" size={20} />
            </button>
          )}
          {s.group && <span className="sn-chev passive" aria-hidden="true"><Icon k="fwd" size={20} /></span>}
        </div>
        {isOpen && (
          <div className="sn-sub" role="group" aria-label={label}>
            {s.children!.map((c) => {
              const cur = isHere(c, route, course.active);
              return (
                <button key={c.id} className={`sn-subitem ${cur ? 'current' : ''}`} onClick={() => onNav(c.id)} aria-current={cur ? 'page' : undefined} data-nav={c.id}>
                  {c.label[lang]}
                  {badge(c.id)}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };
  const zone = (z: NavSection['zone']) => tree.filter((s) => s.zone === z).map(section);
  return (
    <nav className={`side-nav ${collapsed ? 'collapsed' : ''}`} aria-label={lang === 'he' ? 'ניווט' : 'Navigation'} data-side-nav="1">
      <div className="sn-brand" dir="ltr">
        <span className="sn-logo" aria-hidden="true">
          <Logo size={32} />
        </span>
        <span className="sn-label sn-word">
          The 7<span className="wordmark-th">th</span> Sense
        </span>
      </div>
      {!collapsed && <CourseChip active={course.active} lang={lang} onOpen={course.open} variant="side" />}
      <button className="sn-search sn-label-wrap" onClick={() => dispatchEvent(new Event('tt-open-search'))} title={lang === 'he' ? 'חיפוש (Ctrl K)' : 'Search (Ctrl K)'} data-nav-search="1">
        <Icon k="search" size={16} />
        <span className="sn-label">{lang === 'he' ? 'חיפוש' : 'Search'}</span>
        <kbd className="sn-label">Ctrl K</kbd>
      </button>
      <div className="sn-list">
        <div className="sn-cap">{lang === 'he' ? 'הקורס' : 'Course'}</div>
        {zone('course')}
        <div className="sn-cap">{lang === 'he' ? 'של כולם' : 'Shared'}</div>
        {zone('shared')}
        <div className="sn-hr" />
        {zone('tools')}
        {zone('check')}
        <div className="sn-hr" />
        {zone('settings')}
        {/* Report a problem (closed beta): an action, not a screen, so it is not a registry entry; the phone menu sheet has the same row */}
        <div className="sn-sec">
          <div className="sn-row">
            <button className="sn-item" onClick={() => openReportSheet('menu')} title={REPORT_TX[lang === 'he' ? 'he' : 'en'].title} data-action="report">
              <Icon k="flag" size={20} />
              <span className="sn-label">{REPORT_TX[lang === 'he' ? 'he' : 'en'].title}</span>
            </button>
          </div>
        </div>
      </div>
      {extra && <div className="sn-extra">{extra}</div>}
      <div className="sn-foot">
        <button className="sn-me" onClick={me.onOpen} title={me.name ?? (lang === 'he' ? 'הפרופיל שלי' : 'My profile')}>
          <span className="sn-avatar" aria-hidden="true">
            {(me.name ?? '♪').slice(0, 1)}
          </span>
          <span className="sn-label sn-me-text">
            <b>{me.name ?? (lang === 'he' ? 'הפרופיל שלי' : 'My profile')}</b>
            {me.streak > 0 && <small>{lang === 'he' ? (me.streak === 1 ? 'רצף: יום אחד' : `רצף: ${countNoun(me.streak, 'ימים', 'he')}`) : `${me.streak}-day streak`}</small>}
          </span>
        </button>
        <button className="sn-collapse" onClick={toggleCollapsed} aria-label={lang === 'he' ? (collapsed ? 'להרחיב את התפריט' : 'לכווץ את התפריט') : collapsed ? 'Expand the menu' : 'Collapse the menu'} aria-pressed={collapsed}>
          <Icon k="sidebar" size={20} />
        </button>
      </div>
    </nav>
  );
}
