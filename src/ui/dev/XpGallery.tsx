// Dev-only (#/dev/xp?lang=he|en&part=take|bonus): SPEC-XP §10 with the XP switch FORCED ON — the take lines (stretch,
// work, comfort with its ♩ hint, the floor, Why? open, a take that earned nothing) and a bonus moment (the level-up card
// with its XP chip, and the session end's bonus rows). For screenshots; not in the app's flow (the switch is off).
import { useEffect } from 'react';
import { BONUS, bonusLine, takeXp, type XpTake } from '../../engine/xp';
import type { LevelUp } from '../../engine/progressModel';
import { TakeLine, type TakeTip } from '../TakeLine';
import { LevelUpMoment } from '../LevelUp';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const part = q.get('part') ?? 'take';

const base: XpTake = { playMs: 30_000, verdict: 'clean', acc: 1, graded: 16, ended: true, band: 'work', nth: 1 };
const tip = (band: TakeTip['band'], reason: TakeTip['reason'], x: Partial<XpTake>, tryBpm?: number): TakeTip => ({ band, factor: 0, reason, ...(tryBpm ? { tryBpm } : {}), xp2: takeXp({ ...base, band, ...x }) });
const TAKES: { label: { he: string; en: string }; tip: TakeTip; open?: boolean }[] = [
  { label: { he: 'מתיחה, למה? פתוח', en: 'Stretch, Why? open' }, tip: tip('stretch', 'push', { playMs: 45_000, nth: 8 }), open: true },
  { label: { he: 'עבודה', en: 'Work' }, tip: tip('work', 'working', {}) },
  { label: { he: 'אזור נוחות', en: 'Comfort' }, tip: tip('comfort', 'closed', { playMs: 30_000 }, 96) },
  { label: { he: 'המינימום', en: 'The floor' }, tip: tip('stretch', 'push', { playMs: 90_000, acc: 0.4, verdict: 'not' }), open: true },
  { label: { he: 'נעצר לפני הסוף', en: 'Stopped before the end' }, tip: tip('work', 'working', { ended: false }) },
];

const UP: LevelUp = { id: 'keys:technique:3', course: 'keys', area: 'technique', from: 2, to: 3, at: '2026-12-21T10:00:00Z', day: '2026-12-21' };

export function XpGallery() {
  useEffect(() => {
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, []);
  const he = lang === 'he';
  const rows = [
    bonusLine(BONUS.areaLevelUp.xp, { he: 'רמה 3 · טכניקה', en: 'Level 3 · Technique' }),
    bonusLine(BONUS.keyPassed.xp, { he: 'עבר בסולם ⁦E♭⁩ מז׳ור', en: 'Key passed: E♭ major' }),
    bonusLine(BONUS.stay7.xp, { he: '7 ימים ברצף: ⁦Minuet in G⁩', en: '7 days in a row: Minuet in G' }),
  ];
  return (
    <main className="drills-screen" dir={he ? 'rtl' : 'ltr'} style={{ padding: 12, display: 'grid', gap: 12, maxWidth: 1180, margin: '0 auto', background: 'var(--bg)', color: 'var(--ink)', minHeight: '100vh', alignContent: 'start' }}>
      {part === 'take' && (
        <div className="drill-run" style={{ display: 'grid', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>{he ? 'שורת הטייק (המתג מופעל)' : 'Take line (switch on)'}</h2>
          {TAKES.map((t, i) => (
            <div key={i} style={{ display: 'grid', gap: 2 }}>
              <small style={{ color: 'var(--ink-dim)' }}>{t.label[lang]}</small>
              <TakeLine tip={t.tip} live lang={lang} defaultOpen={t.open} />
            </div>
          ))}
        </div>
      )}
      {part === 'bonus' && (
        <>
          <div className="drill-run" style={{ display: 'grid', gap: 6 }}>
            <h2 style={{ margin: 0, fontSize: 17 }}>{he ? 'סוף האימון' : 'Session end'}</h2>
            <p style={{ margin: 0, fontWeight: 700 }}>{he ? <><bdi dir="ltr">+350 XP</bdi> · השבוע <bdi dir="ltr">2,100</bdi></> : '+350 XP · this week 2,100'}</p>
            {rows.map((r, i) => (
              <p key={i} style={{ margin: 0 }} data-bonus-row={i}>
                {he ? r.he.split(/⁦([^⁩]*)⁩/).map((x, k) => (k % 2 ? <bdi key={k} dir="ltr">{x}</bdi> : x)) : r.en}
              </p>
            ))}
          </div>
          <LevelUpMoment records={[UP]} lang={lang} onContinue={() => {}} xp={BONUS.areaLevelUp.xp} />
        </>
      )}
    </main>
  );
}
