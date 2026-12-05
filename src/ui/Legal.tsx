// The legal pages (privacy, terms, children's notice) as one full-screen layer above the app, mounted once beside it
// (main.tsx). In-app links call openLegal(): the page opens on its own history entry, so Back closes it and the screen
// underneath keeps its place (no route change). A deep link #/legal/<doc> opens it at start-up. DRAFT banner while
// LEGAL_DRAFT is on (src/engine/safety.ts).
import { useEffect, useState } from 'react';
import { LEGAL_DRAFT } from '../engine/safety';
import { LEGAL_LABELS, LEGAL_TEXT, type LegalDoc } from '../i18n/legalText';
import { Icon } from './icons';
import '../safety.css';
import { isTypingTarget } from './typingTarget';

type Lang = 'en' | 'he';
const EVENT = 'tt-legal';
const DOCS: LegalDoc[] = ['privacy', 'terms', 'children'];
const docLang = (): Lang => (typeof document !== 'undefined' && document.documentElement.lang === 'he' ? 'he' : 'en');
const fromHash = (): LegalDoc | null => {
  const m = typeof location !== 'undefined' ? /^#\/?legal\/(privacy|terms|children)\b/.exec(location.hash) : null;
  return (m?.[1] as LegalDoc | undefined) ?? null;
};

/** Opens a legal page above the current screen. */
export function openLegal(doc: LegalDoc, lang?: Lang): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { doc, lang } }));
}

/** The full-screen layer. Mounted once (main.tsx), outside the app's routes. */
export function LegalLayer() {
  const [open, setOpen] = useState<{ doc: LegalDoc; lang: Lang; deep: boolean } | null>(() => {
    const d = fromHash();
    return d ? { doc: d, lang: docLang(), deep: true } : null;
  });
  useEffect(() => {
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<{ doc: LegalDoc; lang?: Lang }>).detail;
      if (!d || !DOCS.includes(d.doc)) return;
      try {
        history.pushState({ ...(history.state ?? {}), ttLegal: d.doc }, '');
      } catch {
        /* history unavailable */
      }
      setOpen({ doc: d.doc, lang: d.lang ?? docLang(), deep: false });
    };
    const onPop = () => {
      if (!(history.state as { ttLegal?: string } | null)?.ttLegal) setOpen((o) => (o && !o.deep ? null : o));
    };
    const onHash = () => {
      const d = fromHash();
      if (d) setOpen({ doc: d, lang: docLang(), deep: true });
    };
    window.addEventListener(EVENT, onOpen);
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener(EVENT, onOpen);
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);
  const close = () => {
    if (!open) return;
    if (open.deep) {
      setOpen(null);
      try {
        history.replaceState(history.state, '', location.pathname + location.search);
      } catch {
        location.hash = '';
      }
      return;
    }
    history.back();
  };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => !isTypingTarget(e) && e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  if (!open) return null;
  return <LegalPageView doc={open.doc} lang={open.lang} onClose={close} onSwitch={(doc) => setOpen({ ...open, doc })} />;
}

export function LegalPageView({ doc, lang, onClose, onSwitch }: { doc: LegalDoc; lang: Lang; onClose: () => void; onSwitch?: (d: LegalDoc) => void }) {
  const page = LEGAL_TEXT[lang][doc];
  const L = LEGAL_LABELS[lang];
  return (
    <div className="legal-layer" role="dialog" aria-modal="true" aria-labelledby="legal-title" dir={lang === 'he' ? 'rtl' : 'ltr'} data-legal={doc}>
      <main className="panel-screen legal">
        <header className="screen-head">
          <button className="icon-btn" onClick={onClose} aria-label={L.close} data-legal-close="1">
            <Icon k="back" />
          </button>
          <h1 id="legal-title">{page.title}</h1>
        </header>
        {LEGAL_DRAFT && (
          <p className="legal-draft" role="note" data-legal-draft="1">
            {L.draft}
          </p>
        )}
        {onSwitch && (
          <nav className="legal-tabs" aria-label={page.title}>
            {DOCS.map((d) => (
              <button key={d} type="button" className={`btn small ${d === doc ? '' : 'ghost'}`} aria-current={d === doc ? 'page' : undefined} onClick={() => onSwitch(d)}>
                {L[d]}
              </button>
            ))}
          </nav>
        )}
        <p className="legal-meta">{page.updated}</p>
        <p className="legal-intro">{page.intro}</p>
        {page.sections.map((s) => (
          <section key={s.h} className="legal-sec">
            <h2>{s.h}</h2>
            {s.p.map((x, i) => (
              <p key={i}>{x}</p>
            ))}
          </section>
        ))}
        {LEGAL_DRAFT && page.review.length > 0 && (
          <section className="legal-sec legal-review" data-legal-review="1">
            <h2>{L.review}</h2>
            <ul>
              {page.review.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

/** A quiet row of links to the three pages (Settings, sign-in, onboarding). */
export function LegalLinks({ lang, className }: { lang: Lang; className?: string }) {
  const L = LEGAL_LABELS[lang];
  return (
    <p className={`legal-links ${className ?? ''}`} data-legal-links="1">
      {DOCS.map((d, i) => (
        <span key={d}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          <button type="button" className="link-btn" onClick={() => openLegal(d, lang)} data-legal-link={d}>
            {L[d]}
          </button>
        </span>
      ))}
    </p>
  );
}
