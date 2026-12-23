// SPEC-LEVELS-BY-COMBINATION §6.4–§6.6 (M15; mockup docs/mock-piece-variants.html): a learned piece's variants on its
// page — the one-line offer (Play / Another / Not now), the Variants row with its legend — and the variant take: one
// section on the piece's own staff (ScoreView) with the variant's marks and the swing sign, the legend, one goal line,
// the shared take (DrillTake: count-in and click), and the report (the shared axis lines, the credited sub-area, "stays
// learned"). The engine is engine/piece/pieceVariants.ts; nothing here judges or tiers.

import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { AreaSubName } from './AxisName';
import { TitleText } from './BidiText';
import { Icon } from './icons';
import { DrillTake } from './DrillTake';
import { AxisLines } from './ExprTake';
import { ScoreView } from './ScoreView';
import { DEFAULT_CAL } from './drillSettings';
import { axisFeedback } from '../engine/drills/axisGrade';
import type { Drill, DrillCalibration, TakeMetrics } from '../engine/drills/types';
import type { Piece } from '../engine/piece/score';
import { SESSION_GAP_MS } from '../engine/drills/load';
import { creditNames, GLYPH_LEGEND, variantGoal, variantHow, variantShort, type PlayedVariant, type VariantGlyph, type VariantOffer } from '../engine/piece/pieceVariants';
import '../pieceVariants.css';

type Lang = 'en' | 'he';
const INK = 'currentColor';

/** The swing sign (two beamed 8ths = a triplet quarter and 8th), as engraved over the first system. Always LTR. */
export function SwingSign({ size = 1, title }: { size?: number; title?: string }) {
  const s = size;
  const head = (cx: number, cy: number) => <ellipse cx={cx} cy={cy} rx={4 * s} ry={3 * s} transform={`rotate(-20 ${cx} ${cy})`} fill={INK} />;
  const x = 6 * s;
  const y = 28 * s;
  const x2 = x + 34 * s;
  return (
    <svg className="pv-swing-sign" width={64 * s} height={34 * s} viewBox={`0 0 ${64 * s} ${34 * s}`} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} style={{ direction: 'ltr' }}>
      {head(x, y)}
      {head(x + 12 * s, y)}
      <path d={`M${x + 3.6 * s} ${y}V${y - 16 * s}M${x + 15.6 * s} ${y}V${y - 16 * s}`} stroke={INK} strokeWidth={1.2} />
      <path d={`M${x + 3.6 * s} ${y - 16 * s}H${x + 15.6 * s}`} stroke={INK} strokeWidth={3 * s} />
      <text x={x + 21 * s} y={y - 3 * s} fontSize={13 * s} fontFamily="serif" fill={INK}>
        =
      </text>
      {head(x2, y)}
      <path d={`M${x2 + 3.6 * s} ${y}V${y - 16 * s}`} stroke={INK} strokeWidth={1.2} />
      {head(x2 + 12 * s, y)}
      <path d={`M${x2 + 15.6 * s} ${y}V${y - 16 * s}`} stroke={INK} strokeWidth={1.2} />
      <path d={`M${x2 + 15.6 * s} ${y - 16 * s}q${5 * s} ${4 * s} ${3 * s} ${9 * s}`} stroke={INK} strokeWidth={1.2} fill="none" />
      <path d={`M${x2 - 2 * s} ${y - 20 * s}v-3h${19 * s}v3`} stroke={INK} strokeWidth={0.9} fill="none" />
      <text x={x2 + 6 * s} y={y - 24 * s} fontSize={9 * s} fontStyle="italic" fontFamily="serif" fill={INK}>
        3
      </text>
    </svg>
  );
}

/** A variant's small glyph (the Variants row and its legend). LTR, the current colour. */
export function VariantGlyphIcon({ g, size = 18 }: { g: VariantGlyph; size?: number }) {
  const s = { stroke: INK, fill: 'none', strokeWidth: 1.6, strokeLinecap: 'round' as const };
  const body = (() => {
    switch (g) {
      case 'swing':
        return (
          <>
            <ellipse cx={5} cy={14} rx={3.6} ry={2.6} fill={INK} />
            <ellipse cx={17} cy={14} rx={3.6} ry={2.6} fill={INK} />
            <path d="M8.2 14V2M20.2 14V2" {...s} strokeWidth={1.3} />
            <path d="M8.2 2.5H20.2" stroke={INK} strokeWidth={2.6} />
          </>
        );
      case 'stac':
        return <circle cx={13} cy={9} r={3} fill={INK} />;
      case 'split':
        return (
          <>
            <path d="M4 7Q13 0 22 7" {...s} />
            <circle cx={13} cy={13} r={2.4} fill={INK} />
          </>
        );
      case 'cresc':
        return <path d="M3 9L23 4M3 9L23 14" {...s} />;
      case 'echo':
        return <path d="M3 5H11V12H23" {...s} />;
      case 'accent':
        return <path d="M7 4L20 9L7 14" {...s} strokeLinecap="butt" />;
      case 'balance':
        return <path d="M8 16V3M18 16V10" {...s} strokeWidth={3} strokeLinecap="butt" />;
      case 'slow':
        return <path d="M8 16L11 3H15L18 16ZM13 13L19 5" {...s} strokeLinejoin="round" />;
      case 'click':
        return <path d="M5 6V12M13 6V12M21 6V12" {...s} strokeWidth={2} />;
      case 'place':
        return <path d="M4 9H20M15 4L21 9L15 14" {...s} />;
    }
  })();
  return (
    <svg className="pv-glyph" width={(26 * size) / 18} height={size} viewBox="0 0 26 18" aria-hidden="true" style={{ direction: 'ltr' }}>
      {body}
    </svg>
  );
}

/** "Time · Subdivision" (each name its own isolate; two sub-areas joined by "and"). */
function Credits({ o, lang }: { o: Pick<VariantOffer, 'credits'>; lang: Lang }) {
  const xs = creditNames(o.credits);
  return (
    <>
      {xs.map((x, i) => (
        <Fragment key={x.sub}>
          {i > 0 ? (lang === 'he' ? ' ו־' : ' and ') : null}
          <AreaSubName area={x.area} sub={x.sub} />
        </Fragment>
      ))}
    </>
  );
}

const NOT_NOW_KEY = (key: string) => `tt.pv.notNow.${key}`;
/** "Not now": hidden for the rest of the session, back next session (≥ 2 h, the app's one session gap). */
function hiddenNow(key: string, now: number): boolean {
  try {
    const t = Number(localStorage.getItem(NOT_NOW_KEY(key)) ?? 0);
    return t > 0 && now - t < SESSION_GAP_MS;
  } catch {
    return false;
  }
}

/** The one-line offer (§6.4): the variant, its start tempo, Play; Another (up to 3), Not now. */
export function VariantOfferCard({ offers, pieceKey, lang, onPlay }: { offers: readonly VariantOffer[]; pieceKey: string; lang: Lang; onPlay: (o: VariantOffer) => void }) {
  const [i, setI] = useState(0);
  const [hidden, setHidden] = useState(() => hiddenNow(pieceKey, Date.now()));
  if (!offers.length || hidden) return null;
  const o = offers[i % offers.length];
  const he = lang === 'he';
  const how = variantHow(o.combo)[lang];
  const g = o.combo[o.combo.length - 1];
  const glyph = g ? (o.combo.length === 1 ? GLYPHS(o)[0] : null) : null;
  const notNow = () => {
    try {
      localStorage.setItem(NOT_NOW_KEY(pieceKey), String(Date.now()));
    } catch {
      /* storage blocked: hidden for this screen only */
    }
    setHidden(true);
  };
  return (
    <section className="k-card pv-offer" data-pv-offer={o.recordId} data-pv-offer-id={o.id} data-pv-offer-bpm={o.bpm}>
      <div className="pv-offer-line">
        {glyph ? <VariantGlyphIcon g={glyph} /> : null}
        <span className="pv-offer-txt" dir={he ? 'rtl' : 'ltr'}>
          {he ? (
            <>
              {how} · מתחילים ב־<bdi dir="ltr">♩{o.bpm}</bdi>
            </>
          ) : (
            <>
              Play it {how} · <bdi dir="ltr">♩{o.bpm}</bdi> start
            </>
          )}
        </span>
        <button type="button" className="pv-pill" onClick={() => onPlay(o)} data-pv-play="1">
          {he ? 'נגנו' : 'Play'}
        </button>
      </div>
      <p className="pv-offer-small">
        {o.feel ? (he ? 'תרגיל תחושה עבור ' : 'A feel exercise for ') : he ? 'תרגיל עבור ' : 'An exercise for '}
        <Credits o={o} lang={lang} />. {he ? 'היצירה נשארת נלמדת.' : 'The piece stays learned.'}
      </p>
      <div className="pv-offer-links">
        {offers.length > 1 && (
          <button type="button" className="link" onClick={() => setI((x) => (x + 1) % offers.length)} data-pv-another="1">
            {he ? 'אחרת' : 'Another'}
          </button>
        )}
        <button type="button" className="link dim" onClick={notNow} data-pv-not-now="1">
          {he ? 'לא עכשיו' : 'Not now'}
        </button>
      </div>
    </section>
  );
}
const GLYPHS = (o: Pick<VariantOffer, 'combo'>): VariantGlyph[] => o.combo.map((v) => (v.axis === 'swing' ? 'swing' : v.axis === 'slow' ? 'slow' : v.axis === 'click' ? 'click' : v.axis === 'place' ? 'place' : v.axis === 'balance' ? 'balance' : v.axis === 'accent' ? 'accent' : v.axis === 'artic' ? (v.value === 'split' ? 'split' : 'stac') : v.value === 'terraced' ? 'echo' : 'cresc'));

/** §6.6 the Variants row: one mark per variant played (filled: mastered; ring: played), "Played in", the legend. */
export function VariantHistory({ played, lang }: { played: readonly PlayedVariant[]; lang: Lang }) {
  if (!played.length) return null;
  const he = lang === 'he';
  const kinds = [...new Set(played.flatMap((p) => p.glyphs))];
  return (
    <section className="k-card pv-history" data-pv-history={played.length}>
      <p className="pv-h3">{he ? 'גרסאות שניגנתם' : 'Variants you played'}</p>
      <div className="pv-marks">
        {played.map((p) => (
          <span key={p.suffix} className={`pv-mk ${p.mastered ? 'full' : 'ring'}`} data-pv-mark={p.mastered ? 'full' : 'ring'} title={variantShort(p.combo)[lang]}>
            {p.glyphs.slice(0, 2).map((g, k) => (
              <VariantGlyphIcon key={k} g={g} size={p.glyphs.length > 1 ? 12 : 16} />
            ))}
          </span>
        ))}
      </div>
      <p className="pv-played" data-pv-played="1">
        {he ? 'נוגנה ב: ' : 'Played in: '}
        {played.map((p) => variantShort(p.combo)[lang]).join(' · ')}
      </p>
      <ul className="pv-legend" role="list" data-pv-legend="1">
        <li className="pv-lg-title">{he ? 'סימנים' : 'Marks'}</li>
        <li>
          <span className="pv-lg-dot full" aria-hidden="true" />
          {he ? 'מלא: נקייה בטמפו העליון שלה בשני אימונים' : 'Filled: clean at its top tempo in 2 sessions'}
        </li>
        <li>
          <span className="pv-lg-dot ring" aria-hidden="true" />
          {he ? 'טבעת: נוגנה, עוד לא נקייה בטמפו העליון' : 'Ring: played, not yet clean at its top tempo'}
        </li>
        {kinds.map((k) => (
          <li key={k}>
            <VariantGlyphIcon g={k} />
            {GLYPH_LEGEND[k][lang]}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The learned line of the page (mockup: "Learned · ♩112 · 12 Dec"). */
export function LearnedLine({ tempo, at, lang }: { tempo: number; at?: string; lang: Lang }) {
  const he = lang === 'he';
  const day = at ? new Date(at).toLocaleDateString(he ? 'he-IL' : 'en-GB', { day: 'numeric', month: he ? 'long' : 'short' }) : null;
  return (
    <section className="k-card pv-status" data-pv-learned="1">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="9" fill="var(--ok)" />
        <path d="M5.5 10.2l3 3 6-6.4" stroke="#fff" strokeWidth="2" fill="none" />
      </svg>
      <span>
        <b>{he ? 'נלמדה' : 'Learned'}</b> · <bdi dir="ltr">♩{tempo}</bdi>
        {day ? <> · {day}</> : null}
      </span>
    </section>
  );
}

/**
 * The marks a variant writes, on the piece's own staff: the section's notes (the variant drill's notes, one for one, in
 * the same order as notesIn) carry the variant's dynamics, hairpins, dots, accents and slurs in place of the written ones.
 */
export function variantView(p: Piece, d: Drill, from: number, to: number): Piece {
  let k = 0;
  const notes = p.notes.map((n) => {
    if (n.bar < from || n.bar > to) return n;
    const x = d.notes[k++];
    const { dyn: _d, hair: _h, staccato: _s, accent: _a, slur: _l, ...rest } = n;
    void _d, void _h, void _s, void _a, void _l;
    return { ...rest, ...(x?.dynMark ? { dyn: x.dynMark } : {}), ...(x?.hair ? { hair: x.hair } : {}), ...(x?.stac ? { staccato: true } : {}), ...(x?.accent ? { accent: true } : {}), ...(x?.slur !== undefined ? { slur: 9000 + x.slur * 2 + (n.hand === 'L' ? 1 : 0) } : {}) };
  });
  return { ...p, notes };
}

/** The bar the first missed note is in (a note slip names the bar, never a spot-fix: a learned piece is never pulled back). */
function slipBar(m: TakeMetrics, d: Drill): number | null {
  const miss = m.perNote.find((r) => !r.played || (r.played && r.played.pitch !== r.exp.pitch));
  if (!miss) return null;
  return (d.barBase ?? 1) + Math.floor(miss.exp.beat / Math.max(1, d.meter || 4) + 1e-6);
}

/**
 * The variant take (§6.4): the header (the piece, then the combination in the accent colour), the section on the
 * piece's staff with the variant's marks and their legend, one goal line, the shared take, and after it the report.
 */
export function VariantTake({ lang, title, piece, drill, offer, cal = DEFAULT_CAL, onBack, onTake, last }: {
  lang: Lang;
  title: string;
  piece: Piece;
  drill: Drill;
  offer: VariantOffer;
  cal?: DrillCalibration;
  onBack: () => void;
  /** A take ended (the host writes the pv: record and the next tempo). */
  onTake: (m: TakeMetrics) => void;
  /** The last take's metrics (the report), null before the first. */
  last: TakeMetrics | null;
}) {
  const he = lang === 'he';
  const [gen, setGen] = useState(0);
  const [beat, setBeat] = useState<number | null>(null);
  const [auto, setAuto] = useState(false);
  const view = useMemo(() => variantView(piece, drill, offer.from, offer.to), [piece, drill, offer.from, offer.to]);
  const t0 = piece.bars[offer.from]?.start ?? 0;
  const swing = offer.combo.some((v) => v.axis === 'swing');
  const goal = variantGoal(offer.combo)[lang];
  const fb = last?.axes?.length ? axisFeedback([...last.axes]) : null;
  const allMet = !!last && !!fb && !fb.lines.length && fb.met.length > 0;
  const slip = last && last.verdict !== 'clean' && allMet ? slipBar(last, drill) : null;
  const barA = piece.bars[offer.from]?.number ?? String(offer.from + 1);
  const barB = piece.bars[offer.to]?.number ?? String(offer.to + 1);
  const legend: { k: string; icon: ReactNode; label: string }[] = swing ? [{ k: 'swing', icon: <SwingSign size={0.62} />, label: he ? 'סימן סווינג: זוגות שמיניות, ארוך–קצר' : 'Swing sign: play 8th pairs long–short' }] : [];
  const report = last ? (
    <div className="pv-report" data-pv-report={allMet ? 'met' : 'miss'} aria-live="polite">
      {allMet ? (
        <div className="pv-okbox" data-pv-ok="1">
          {/* each met axis's own measured-vs-target line (the shared grader's), as the mockup's "Swing held: … (aim …)" */}
          {fb!.met.map((v) => (
            <span key={v.axis + v.value} dir="auto" data-pv-met={v.axis}>
              {v.line[lang]}
            </span>
          ))}
          <span className="pv-credit">
            {he ? 'נספר עבור ' : 'Counts for '}
            <Credits o={{ credits: fb!.met.map((v) => offer.credits[offer.combo.findIndex((c) => c.axis === v.axis)] ?? offer.credits[0]) }} lang={lang} />.
          </span>
        </div>
      ) : (
        <AxisLines axes={last.axes ?? []} lang={lang} />
      )}
      {slip !== null && (
        <p className="pv-slip" data-pv-slip={slip}>
          {he ? (
            <>
              תיבה <bdi dir="ltr">{slip}</bdi>: צליל לא נכון או חסר.
            </>
          ) : (
            <>Bar {slip}: a note wrong or missing.</>
          )}
        </p>
      )}
      <p className="pv-stays" data-pv-stays="1">
        {he ? 'היצירה נשארת נלמדת.' : (
          <>
            <TitleText text={title} /> stays learned.
          </>
        )}
      </p>
    </div>
  ) : null;
  const take = (
    <div className="pv-take-ctl">
      <DrillTake
        stops={{ kind: 'practice' }}
        key={`${offer.recordId}-${offer.bpm}-${gen}`}
        drill={drill}
        bpm={offer.bpm}
        lang={lang}
        cal={cal}
        hear={false}
        tempoShown
        autoStart={auto}
        help={null}
        onBeat={(b) => setBeat(b >= 0 ? b : null)}
        onDone={(m) => {
          setBeat(null);
          setAuto(false);
          onTake(m);
        }}
      />
    </div>
  );
  return (
    <main className="panel-screen pieces pv-take" data-pv-take={offer.recordId} dir={he ? 'rtl' : 'ltr'}>
      <header className="screen-head pv-head">
        <button className="icon-btn" onClick={onBack} aria-label={he ? 'חזרה ליצירה' : 'Back to the piece'}>
          <Icon k="back" />
        </button>
        <div className="pc-title">
          <h1 dir="auto" className="fit-title">
            <TitleText text={title} />
          </h1>
          <span className="pv-combo" data-pv-combo={offer.combo.length}>
            {variantShort(offer.combo)[lang]} · {he ? <>מתחילים ב־<bdi dir="ltr">♩{offer.bpm}</bdi></> : <><bdi dir="ltr">♩{offer.bpm}</bdi> start</>}
          </span>
        </div>
      </header>
      <div className="pv-body">
        <div className="pv-main">
          <section className="k-card pv-staff">
            <p className="pv-h3" data-pv-bars="1">
              {he ? 'תיבות ' : 'Bars '}
              <bdi dir="ltr">
                {barA}–{barB}
              </bdi>
            </p>
            {swing && (
              <div className="pv-sign-row" dir="ltr" data-pv-swing-sign="1">
                <SwingSign size={0.85} title={he ? 'סימן סווינג' : 'Swing sign'} />
              </div>
            )}
            <ScoreView piece={view} from={offer.from} to={offer.to} cursorBeat={beat === null ? null : beat + t0} activeBar={null} rangeFrom={offer.from} rangeTo={offer.to} focusKey={gen} fitNext lang={lang} legendTitled legendExtra={legend} />
          </section>
        </div>
        <div className="pv-side">
          {!last && (
            <section className="k-card pv-goal" data-pv-goal="1">
              <span dir="auto">{goal}</span>
              <span className="pv-count">{he ? 'ספירה, קליק על כל פעמה.' : 'A count-in, a click on every beat.'}</span>
            </section>
          )}
          {report}
          <div className={last ? 'pv-cta' : 'pv-cta pre'}>
            <button type="button" className="btn ghost pv-back" onClick={onBack} data-pv-back="1">
              {he ? 'חזרה ליצירה' : 'Back to the piece'}
            </button>
            {last ? (
              <button
                type="button"
                className="btn primary pv-again"
                onClick={() => {
                  setAuto(true);
                  setGen((g) => g + 1);
                }}
                data-pv-again="1"
              >
                {he ? 'שוב' : 'Again'}
              </button>
            ) : null}
          </div>
          {!last || auto ? take : null}
        </div>
      </div>
    </main>
  );
}
