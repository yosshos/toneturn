// Admin: recent client errors (platform floor, 2026-12-01) and the AI spend of the last days. Admins only; the server
// refuses everyone else (toneturn_errlog_recent / toneturn_ai_spend_recent check toneturn_is_admin). Phone-friendly:
// one card per error group, the stack folded.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../cloud/cloud';
import { countNoun } from '../engine/plural';

type Lang = 'en' | 'he';
export interface ErrRow {
  id: number;
  created_at: string;
  kind: string;
  message: string;
  stack: string;
  version: string;
  route: string;
  ua: string;
  device: string;
  fp: string;
  n: number;
}
export interface ErrGroup {
  fp: string;
  message: string;
  kind: string;
  last: string;
  total: number;
  devices: number;
  versions: string[];
  routes: string[];
  sample: ErrRow;
}

/** Groups rows by fingerprint (newest group first): counts, distinct devices, versions and screens. */
export function groupErrors(rows: ErrRow[]): ErrGroup[] {
  const by = new Map<string, ErrRow[]>();
  for (const r of rows) {
    const k = r.fp || r.message;
    by.set(k, [...(by.get(k) ?? []), r]);
  }
  return [...by.entries()]
    .map(([fp, list]) => {
      const sorted = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
      return {
        fp,
        message: sorted[0].message,
        kind: sorted[0].kind,
        last: sorted[0].created_at,
        total: list.reduce((s, r) => s + (r.n || 1), 0),
        devices: new Set(list.map((r) => r.device)).size,
        versions: [...new Set(list.map((r) => r.version))].slice(0, 4),
        routes: [...new Set(list.map((r) => r.route))].slice(0, 4),
        sample: sorted[0],
      };
    })
    .sort((a, b) => b.last.localeCompare(a.last));
}

async function loadErrors(): Promise<ErrRow[] | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data, error } = await sb.rpc('toneturn_errlog_recent', { p_limit: 200 });
  return error ? null : ((data ?? []) as ErrRow[]);
}
async function loadSpend(): Promise<{ day: string; usd: number; calls: number }[] | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data, error } = await sb.rpc('toneturn_ai_spend_recent');
  return error ? null : ((data ?? []) as { day: string; usd: number; calls: number }[]);
}

const ago = (iso: string, he: boolean) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (m < 60) return he ? `לפני ${m} ד׳` : `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return he ? `לפני ${h} שע׳` : `${h} h ago`;
  return he ? `לפני ${countNoun(Math.round(h / 24), 'ימים', 'he')}` : `${countNoun(Math.round(h / 24), 'days', 'en')} ago`;
};

export function ErrorsAdmin({ lang }: { lang: Lang }) {
  const he = lang === 'he';
  const [rows, setRows] = useState<ErrRow[] | null | 'loading'>('loading');
  const [spend, setSpend] = useState<{ day: string; usd: number; calls: number }[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(() => {
    setRows('loading');
    void loadErrors().then(setRows);
    void loadSpend().then(setSpend);
  }, []);
  useEffect(load, [load]);
  const groups = useMemo(() => (Array.isArray(rows) ? groupErrors(rows) : []), [rows]);
  return (
    <section className="set-card cm-admin" data-admin-errors="1">
      <h2>{he ? 'תקלות אחרונות' : 'Recent errors'}</h2>
      {spend && spend.length > 0 && (
        <p className="field-hint" data-admin-spend="1" dir="ltr">
          {he ? 'הוצאת AI היום: ' : 'AI spend today: '}${spend[0].usd.toFixed(2)} · {spend[0].calls} {he ? 'קריאות' : 'calls'}
          {spend.length > 1 && ` · ${he ? '14 ימים' : '14 days'}: $${spend.reduce((s, d) => s + d.usd, 0).toFixed(2)}`}
        </p>
      )}
      <button className="btn small ghost" onClick={load} data-admin-errors-reload="1">
        {he ? 'לרענן' : 'Refresh'}
      </button>
      {rows === 'loading' ? (
        <p className="field-hint">{he ? 'טוען…' : 'Loading…'}</p>
      ) : rows === null ? (
        <p className="field-hint">{he ? 'יומן התקלות דורש את עדכון השרת (errlog).' : 'The error log needs the errlog migration on the server.'}</p>
      ) : groups.length === 0 ? (
        <p className="field-hint">{he ? 'אין תקלות.' : 'No errors.'}</p>
      ) : (
        <ul className="cm-reports">
          {groups.map((g) => (
            <li key={g.fp} data-err-group={g.fp}>
              <span className="cm-rep-main">
                <b dir="ltr" style={{ overflowWrap: 'anywhere' }}>
                  {g.message}
                </b>
                <small dir="ltr">
                  {g.kind} · ×{g.total} · {g.devices} {g.devices === 1 ? 'device' : 'devices'} · {g.routes.join(', ')} · v{g.versions.join(', v')} · {ago(g.last, he)}
                </small>
              </span>
              <button className="btn small ghost" onClick={() => setOpen(open === g.fp ? null : g.fp)} aria-expanded={open === g.fp}>
                {open === g.fp ? (he ? 'לסגור' : 'Hide') : he ? 'פרטים' : 'Details'}
              </button>
              {open === g.fp && (
                <pre dir="ltr" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: 12, maxHeight: 320, overflowY: 'auto', margin: 0 }}>
                  {g.sample.stack || '(no stack)'}
                  {'\n\n'}
                  {g.sample.ua}
                </pre>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
