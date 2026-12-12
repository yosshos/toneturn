// The piece coach's end-of-session card (docs/SPEC-SESSION-SUMMARY.he.md §5): what moved in plain words, two honest
// numbers (how much of the piece, the tempo on one passage), the bars before → now, accuracy take by take, the bars to
// work on with one way to practise them, and the next session from the coach itself. Props only — the words and
// numbers come from engine/piece/summary.ts. One screen on a phone, calm (no count-up, no confetti, no emoji).

import type { ReactNode } from 'react';
import { ltrRuns, type PieceSummaryData, type SummaryWords } from '../engine/piece/summary';

type Lang = 'en' | 'he';

const T = {
  ofPiece: { en: 'of the piece clean,', he: 'מהיצירה נקי,' },
  at: { en: 'at', he: 'בקצב' },
  orFaster: { en: 'or faster', he: 'ומעלה' },
  newToday: { en: 'new today', he: 'חדש היום' },
  same: { en: 'same as at the start', he: 'כמו בתחילת התרגול' },
  was: { en: 'was', he: 'היה' },
  started: { en: 'started at', he: 'התחלת ב־' },
  accRep: { en: 'accuracy, repeated passages', he: 'דיוק בקטעים שחזרת עליהם' },
  before: { en: 'Before', he: 'לפני' },
  now: { en: 'Now', he: 'עכשיו' },
  barsMap: { en: 'Bars at a clean tempo, before and after this session', he: 'תיבות בטמפו נקי, לפני התרגול ואחריו' },
  accTitle: { en: 'Accuracy, take by take', he: 'דיוק, טייק אחר טייק' },
  tempoTitle: { en: 'Tempo, take by take', he: 'טמפו, טייק אחר טייק' },
  clean: { en: 'clean', he: 'נקי' },
  work: { en: 'To work on next', he: 'לעבוד עליהן בפעם הבאה' },
  practise: { en: 'Practise these bars', he: 'לתרגל את התיבות האלה' },
  done: { en: 'Done', he: 'סיום' },
  carry: { en: 'Carry on', he: 'להמשיך' },
  whole: { en: 'whole piece, of', he: 'כל היצירה, מתוך' },
  wholeSame: { en: 'same as at the start', he: 'כמו בתחילת התרגול' },
} as const;

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** A number tile: the big figure, what it is, and where it came from. */
function Tile({ big, label, sub, k }: { big: string; label: ReactNode; sub?: ReactNode; k: string }) {
  return (
    <div className="pc-sum-tile" data-sum-tile={k}>
      <b dir="ltr">{big}</b>
      <span>{label}</span>
      {sub && <small>{sub}</small>}
    </div>
  );
}
/** A tempo or a share inside a sentence of either direction ("♩ 70+" never turns into "+70 ♩" in Hebrew). */
const Num = ({ children }: { children: string }) => <bdi dir="ltr">{children}</bdi>;
/** A line from the engine: each \u2066…\u2069 run (Hebrew tempos and bar ranges, summary.ts ltrRuns) becomes <bdi dir="ltr">. */
function Iso({ text }: { text: string }) {
  // English too: there the isolate only keeps a tempo or a range on one line
  const parts = ltrRuns(text).split(/\u2066([^\u2069]*)\u2069/);
  return <>{parts.map((x, i) => (i % 2 ? <Num key={i}>{x}</Num> : x))}</>;
}

/** Two thin rows of the bars, before and now (the heat map's colour: share of the target tempo); new bars underlined. */
function BarsBeforeAfter({ before, after, labels, lang }: { before: number[]; after: number[]; labels: string[]; lang: Lang }) {
  const row = (xs: number[], now: boolean) => (
    <div className="pc-sum-row">
      <small>{now ? T.now[lang] : T.before[lang]}</small>
      <span className="pc-heat pc-sum-heat" dir="ltr" aria-hidden="true">
        {xs.map((m, i) => (
          <span key={i} className={now && m > 0 && !(before[i] > 0) ? 'up' : ''} style={{ ['--m' as string]: m }} title={labels[i]} />
        ))}
      </span>
    </div>
  );
  const n = after.length || 1;
  const a = before.filter((m) => m > 0).length;
  const b = after.filter((m) => m > 0).length;
  return (
    <div className="pc-sum-bars" role="img" aria-label={`${T.barsMap[lang]}: ${pct(a / n)} → ${pct(b / n)}`} data-sum-bars={`${a}-${b}`}>
      {row(before, false)}
      {row(after, true)}
    </div>
  );
}

/** One thin line through the takes, dots filled when clean; accuracy carries the clean mark (95 %) as a dashed rule.
 *  Shared with the drills' end-of-session summary (DrillSummary.tsx, S-151). */
export function TakeLine({ spark, lang }: { spark: NonNullable<PieceSummaryData['spark']>; lang: Lang }) {
  const w = 300;
  const h = 54;
  const pad = { l: 30, r: 8, t: 6, b: 6 };
  const acc = spark.kind === 'acc';
  const vs = spark.pts.map((p) => p.v);
  const lo = acc ? Math.max(0, Math.min(0.9, ...vs) - 0.02) : Math.min(...vs) - 2;
  const hi = acc ? 1 : Math.max(...vs) + 2;
  const x = (i: number) => pad.l + (i / Math.max(1, vs.length - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / Math.max(1e-9, hi - lo)) * (h - pad.t - pad.b);
  const fmt = (v: number) => (acc ? pct(v) : `♩${Math.round(v)}`);
  const title = acc ? T.accTitle[lang] : T.tempoTitle[lang];
  const label = `${title}: ${fmt(vs[0])} → ${fmt(vs[vs.length - 1])}`;
  return (
    <figure className="pc-sum-line" data-sum-spark={spark.kind} dir="ltr">
      <figcaption dir="auto">{title}</figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
        {acc && (
          <g className="pc-sum-clean">
            <line x1={pad.l} x2={w - pad.r} y1={y(0.95)} y2={y(0.95)} />
            <text x={pad.l - 4} y={y(0.95) + 3} textAnchor="end">
              95%
            </text>
          </g>
        )}
        <text className="pc-sum-tick" x={pad.l - 4} y={h - pad.b} textAnchor="end">
          {fmt(lo + (acc ? 0.02 : 2))}
        </text>
        <polyline points={vs.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} fill="none" className="pc-sum-path" />
        {spark.pts.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.v)} r={2.6} className={p.clean ? 'pc-sum-dot on' : 'pc-sum-dot'} />
        ))}
      </svg>
    </figure>
  );
}

export interface PieceSummaryProps {
  lang: Lang;
  data: PieceSummaryData;
  words: SummaryWords;
  /** The next session as the coach will serve it ("Next time: bars 9–12, ♩ = 58."), and the weekly nudge. */
  next?: string | null;
  nudge?: string | null;
  /** Printed bar numbers (the map's titles). */
  barLabels: string[];
  /** A bar range in words ("bars 1–4"). */
  bars: (from: number, to: number) => string;
  /** Bars named in the weak list can be practised now (absent: no button). */
  onPractise?: () => void;
  onDone: () => void;
  /** The last session shown on opening: Done carries on practising. */
  stale?: boolean;
  /** S-146: what the session books — XP and the day streak with today counted (absent: no line). */
  reward?: { xp: number; streak: number };
  /** Owner 2026-12-12: the whole piece's clean tempo at the session's start and now, and its target (ui/pieceStage.ts);
   *  present, its tile replaces the playable-share tile. */
  whole?: { from: number | null; to: number; target: number } | null;
}

export function PieceSummary({ lang, data: s, words, next, nudge, barLabels, bars, onPractise, onDone, stale, reward, whole }: PieceSummaryProps) {
  const tempoTile = s.tempo ? (
      <Tile k="tempo" big={`♩ ${s.tempo.b}`} label={<Iso text={ltrRuns(bars(s.tempo.from, s.tempo.to))} />} sub={
          <>
            {T.was[lang]} <Num>{`♩ ${s.tempo.a}`}</Num>
            {s.tempo.first ? (
              <>
                {' · '}
                {T.started[lang]}
                {lang === 'he' ? '' : ' '}
                <Num>{`♩ ${s.tempo.first}`}</Num>
              </>
            ) : null}
          </>
        }
      />
    ) : null;
  const accTile = !s.tempo && s.accuracy?.rose ? <Tile k="accuracy" big={pct(s.accuracy.to)} label={T.accRep[lang]} sub={<>{T.was[lang]} <Num>{pct(s.accuracy.from)}</Num></>} /> : null;
  const wholeTile = whole ? (
    <Tile
      k="whole"
      big={whole.from !== null && whole.from !== whole.to ? `♩${whole.from} → ♩${whole.to}` : `♩${whole.to}`}
      label={
        <>
          {T.whole[lang]} <Num>{`♩${whole.target}`}</Num>
        </>
      }
      sub={whole.from === whole.to ? T.wholeSame[lang] : undefined}
    />
  ) : null;
  const playTile = wholeTile
    ? wholeTile
    : s.playable.after > 0 ? (
      <Tile
        k="playable"
        big={pct(s.playable.after)}
        label={
          <>
            {/* "at ♩ = 70" stays on one line: the tempo never opens a line on its own, where Hebrew would read its 70 first */}
            {T.ofPiece[lang]}{' '}
            <span className="pc-sum-nw">
              {T.at[lang]} <Num>{`♩ = ${s.playable.minTempo}`}</Num>
            </span>{' '}
            {T.orFaster[lang]}
          </>
        }
        sub={s.playable.after <= s.playable.before + 1e-9 ? T.same[lang] : s.playable.before > 0 ? <>{T.was[lang]} <Num>{pct(s.playable.before)}</Num></> : T.newToday[lang]}
      />
    ) : null;
  // the tiles say tempo / share / accuracy: their lines are not repeated below
  const inTiles = new Set([tempoTile && 'tempo', playTile && 'playable', accTile && 'accuracy'].filter(Boolean));
  const lines = words.lines.filter((l) => !inTiles.has(l.k));
  const showBars = s.mastery.after.some((m) => m > 0) || s.mastery.before.some((m) => m > 0);
  return (
    <section className="set-card pc-sum" data-session-debrief="1" data-summary-stale={stale ? '1' : undefined}>
      <h2 className="pc-sum-title" dir="auto">
        {words.title}
      </h2>
      {(playTile || tempoTile || accTile) && (
        <div className="pc-sum-tiles">
          {playTile}
          {tempoTile ?? accTile}
        </div>
      )}
      {showBars && <BarsBeforeAfter before={s.mastery.before} after={s.mastery.after} labels={barLabels} lang={lang} />}
      {(lines.length > 0 || words.streak) && (
        <ul className="pc-sum-lines">
          {lines.map((l) => (
            <li key={l.k} dir="auto" data-sum-line={l.k}>
              <Iso text={l.text} />
            </li>
          ))}
          {words.streak && (
            <li className="pc-sum-streak" dir="auto" data-sum-line="streak">
              <Iso text={words.streak} />
            </li>
          )}
        </ul>
      )}
      {s.spark && <TakeLine spark={s.spark} lang={lang} />}
      <p className="pc-sum-small" dir="auto" data-sum-small="1">
        {words.small}
        {/* S-146: the XP and the streak on the same small line (never "+0 XP": no line without XP) */}
        {reward && reward.xp > 0 && (
          <span className="pc-sum-reward" data-sum-reward="1">
            {' · '}
            <bdi dir="ltr">+{reward.xp} XP</bdi>
            {reward.streak > 0 && (lang === 'he' ? ` · רצף ${reward.streak} ימים` : ` · ${reward.streak === 1 ? 'day 1 of a streak' : `${reward.streak}-day streak`}`)}
          </span>
        )}
      </p>
      {words.weak.length > 0 && (
        <div className="pc-sum-weak" data-sum-weak={words.weak.length}>
          <h3>{T.work[lang]}</h3>
          <ul>
            {words.weak.map((w) => (
              <li key={w} dir="auto">
                <Iso text={w} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {(next || nudge) && (
        <p className="pc-sum-next" dir="auto" data-sum-next="1">
          <Iso text={[next, nudge].filter(Boolean).join(' ')} />
        </p>
      )}
      <div className="pc-sum-go">
        {onPractise && (
          <button className="btn ghost" onClick={onPractise} data-sum-practise="1">
            {T.practise[lang]}
          </button>
        )}
        <button className="btn primary" onClick={onDone} data-debrief-done="1" autoFocus>
          {stale ? T.carry[lang] : T.done[lang]}
        </button>
      </div>
    </section>
  );
}
