// The release notes list (the menu's What's new and the gift pop-over). Its own module (startup 2026-12-06) so the
// tab bar's gift pop-over does not pull the whole menu sheet into the first chunk; Menu.tsx re-exports it.
import { CHANGELOG } from '../version';

export function Changelog({ lang, entries = CHANGELOG, bare = false }: { lang: 'he' | 'en'; entries?: typeof CHANGELOG; bare?: boolean }) {
  return (
    <ol className={`changelog ${bare ? 'bare' : ''}`}>
      {entries.map((c) => (
        <li key={c.version}>
          {!bare && (
            <>
              <b dir="ltr">{c.version}</b> <small>{c.date}</small>
            </>
          )}
          <ul>
            {c[lang].map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
