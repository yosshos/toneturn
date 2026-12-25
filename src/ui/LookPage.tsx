// The look before a passage (docs/SPEC-READ-PREVIEW.md; owner decisions 2026-12-22). The take frame's own page state:
// a fresh reading passage (or a quick study) gets the whole screen for a timed look — a slim line (what, tempo, hands, the
// countdown), the line that says how to start, the score engraved so the WHOLE passage fits, and one Start button.
// Keys may be tried; a key never starts the take: Start, the sustain pedal or the end of the time does, and the
// count-in follows. Leaving or reloading during the look burns the passage (storage/lookStore.ts).
//
// The same file holds the first-meeting rule of every passage (owner 2026-12-22, approved): at the first meeting a key
// does not start the count-in (Start or the pedal does); a repeat starts on any key. One line says which.
import { handsServed } from '../engine/drills/handsServed';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Drill } from '../engine/drills/types';
import { READ_FAMILIES } from '../engine/drills/channel';
import { readFingers } from '../engine/reading/readFingers';
import { lookOf, passageKey, type LookStage } from '../engine/reading/preview';
import { readingLevelOfKind } from '../engine/reading/ladder';
import { isStagedReading, stageOfItemId } from '../engine/reading/stages';
import { itemTier } from '../engine/drills/tiers';
import { twoHandsOn } from '../engine/registry';
import { drillInst } from '../engine/drills/tierBounds';
import { drillPiece } from '../engine/notation/drillPiece';
import { layoutPiece } from '../engine/piece/layout';
import { pedalDown } from '../engine/drills/pedal';
import { midi } from '../speech/midi';
import { burnOpenLook, notePassageMet, openLook, passageMet, takeBurn } from '../storage/lookStore';
import { isReadingCall } from './freshReading';
import { isFreshCall } from '../storage/freshCall';
import { phoneBarUnits, ScoreView } from './ScoreView';
import { lookLayout, type LookPlan } from './lookLayout';
import { Button } from './kit';
import { Icon } from './icons';
import { specProfile } from '../engine/registry/owner';

type Lang = 'en' | 'he';

/** Where a host places the look (the level test: the probe's level, its burn scope and what a burn does). */
export interface LookCtx {
  level?: number | null;
  stage?: LookStage | null;
  /** The burn scope (the level test's step): burns are counted per scope. */
  scope?: string;
  /** A look was left (Back, reload, a hidden page): `burns` = the scope's count now; `same`: the passage on screen is the
   *  one burned (a hidden page) — the host draws a new one; else the screen already shows a new passage (a reload). */
  onBurn?: (burns: number, same: boolean) => void;
  /** "Too hard, next" (owner 2026-12-22): leaves this passage for the host's next item, so nobody waits out the time. */
  onSkip?: () => void;
  /** No clock: the player looks as long as he likes and starts it himself (the first check of someone new). */
  open?: boolean;
  /** The learner's finger numbers are on (the look shows what the take will: fingersShown). */
  fingers?: boolean;
}
/** The finger numbers a staff shows, by note index: all of them, or in sight-reading the places of the hand (engine/reading/readFingers.ts). */
export const fingersShown = (drill: Pick<Drill, 'notes' | 'spec'>): Map<number, number> =>
  READ_FAMILIES.has(String(drill.spec.family)) ? readFingers(drill.notes) : new Map(drill.notes.flatMap((n, i) => (n.finger ? [[i, n.finger] as [number, number]] : [])));
/** The one wording of that action (the look page, the level test). */
export const TOO_HARD: Record<Lang, string> = { en: 'Too hard — next', he: 'קשה מדי — הלאה' };

/** Is this drill a passage served fresh for reading measurement (a salted reading take)? */
export const freshReadingTake = (d: Drill): boolean => isReadingCall(d.spec) && !!d.spec.salt;

const levelOf = (d: Drill): number => readingLevelOfKind(String(d.spec.kind)) ?? Math.max(0, Math.min(8, itemTier(d)));

export interface LookState {
  /** The passage's identity (lookStore). */
  passage: string;
  /** Seconds of look for this passage (null: none). */
  seconds: number | null;
  /** The look is running. */
  on: boolean;
  /** Whole seconds left (never 0 on screen). */
  left: number;
  /** The look has not run yet: a start request begins it instead. */
  pending: boolean;
  /** This passage was never met in this session: a key does not start its count-in. */
  firstMeet: boolean;
  /** A passage burned on return: no more time — the host's start runs at once. */
  startNow: boolean;
  /** Ends the look now (Start, the pedal): the passage is met; the caller starts the count-in. */
  end: () => void;
  /** The take started (the count-in): the passage is met. */
  met: () => void;
}

/**
 * The look of a passage (engine/reading/preview.ts lookOf) and its clock. `ready`: nothing blocks the take (no question,
 * no missing keyboard, no hold) — the look begins then. `onEnd` runs when the time is up (the count-in).
 */
export function useLook(drill: Drill, o: { ready: boolean; ctx?: LookCtx; onEnd: () => void }): LookState {
  // (a by-ear call or an improvisation stage draws new notes every take: its item is the passage met; a reading passage
  // and every written exercise are their own notes)
  const passage = useMemo(() => (isFreshCall(drill.spec) && !freshReadingTake(drill) ? `${drill.itemId}#call` : passageKey(drill)), [drill]);
  const ctxRef = useRef(o.ctx);
  ctxRef.current = o.ctx;
  const endRef = useRef(o.onEnd);
  endRef.current = o.onEnd;
  // read once per passage, as it is shown
  const init = useMemo(() => {
    const met = passageMet(passage);
    const reading = freshReadingTake(drill);
    const stage: LookStage = o.ctx?.stage ?? (isStagedReading(drill.spec) ? stageOfItemId(drill.itemId) : 'c');
    const want = o.ctx?.open ? null : lookOf(drill, { reading, met, level: o.ctx?.level ?? null, stage, level0: levelOf(drill) });
    // a look of this item left open (Back, a reload): burned — this passage gets no more time; the scope counts it
    const burn = want !== null ? takeBurn(passage, drill.itemId, o.ctx?.scope) : { burned: false, same: false, burns: 0 };
    return { met, seconds: burn.same ? null : want, burn };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passage]);
  const [phase, setPhase] = useState<'wait' | 'on' | 'done'>(init.seconds === null ? 'done' : 'wait');
  const [metNow, setMetNow] = useState(init.met);
  const [left, setLeft] = useState(init.seconds ?? 0);
  const deadline = useRef(0);
  useEffect(() => {
    setPhase(init.seconds === null ? 'done' : 'wait');
    setMetNow(init.met);
    setLeft(init.seconds ?? 0);
    if (init.burn.burned && !init.burn.same) ctxRef.current?.onBurn?.(init.burn.burns, false);
  }, [init]);
  // the look begins when the take could start
  useEffect(() => {
    if (phase !== 'wait' || !o.ready || init.seconds === null) return;
    deadline.current = Date.now() + init.seconds * 1000;
    openLook(passage, drill.itemId, deadline.current, ctxRef.current?.scope);
    setPhase('on');
  }, [phase, o.ready, init, passage, drill.itemId]);
  const finish = (fire: boolean) => {
    notePassageMet(passage);
    setMetNow(true);
    setPhase('done');
    if (fire) endRef.current();
  };
  // the clock: an absolute deadline (a hidden tab never pauses it)
  useEffect(() => {
    if (phase !== 'on') return;
    const tick = () => {
      const ms = deadline.current - Date.now();
      if (ms <= 0) finish(true);
      else setLeft(Math.ceil(ms / 1000));
    };
    tick();
    const t = window.setInterval(tick, 250);
    // §9 (6): a hidden page counts as leaving — the look is burned; the host draws a new passage (or, with none, the
    // take counts in as the page comes back: the burned passage gets no more time)
    const vis = () => {
      if (document.visibilityState !== 'hidden') return;
      const burns = burnOpenLook(passage);
      setMetNow(true);
      setPhase('done');
      const h = ctxRef.current?.onBurn;
      if (h) h(burns, true);
      else {
        const back = () => {
          if (document.visibilityState === 'hidden') return;
          document.removeEventListener('visibilitychange', back);
          endRef.current();
        };
        document.addEventListener('visibilitychange', back);
      }
    };
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', vis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, passage]);
  return {
    passage,
    seconds: init.seconds,
    on: phase === 'on',
    left: Math.max(1, left),
    pending: phase === 'wait',
    firstMeet: !metNow,
    startNow: init.burn.same,
    end: () => finish(false),
    met: () => {
      if (metNow) return;
      notePassageMet(passage);
      setMetNow(true);
    },
  };
}

/** The sustain pedal (CC64) pressed down starts the take (the look, the first meeting). Armed after a moment. */
export function usePedalStart(on: boolean, fire: () => void): void {
  const ref = useRef(fire);
  ref.current = fire;
  useEffect(() => {
    if (!on) return;
    let armed = false;
    let was: boolean | null = null;
    const t = window.setTimeout(() => (armed = true), 400);
    const off = midi.onCC((cc, value) => {
      if (cc !== 64) return;
      const d = pedalDown(value);
      // (a rising edge only: a pedal already held when the page came up never starts it)
      if (armed && d && was === false) ref.current();
      was = d;
    });
    return () => {
      window.clearTimeout(t);
      off();
    };
  }, [on]);
}

/** The one line that says how this take starts: the first meeting (try freely; the button or the pedal) or a repeat (any key). */
export function StartWay({ first, pedal, lang, passage }: { first: boolean; pedal: boolean; lang: Lang; passage?: string }) {
  const he = lang === 'he';
  const text = first ? (pedal ? (he ? 'נסו בחופשיות. מתחילים בכפתור או בדוושה' : 'Try freely. Start with the button or pedal') : he ? 'נסו בחופשיות. מתחילים בכפתור' : 'Try freely. Start with the button') : he ? 'לחצו על מקש כלשהו כדי להתחיל' : 'Press any key to start';
  return (
    <p className={`start-way${first ? ' first' : ''}`} data-start-way={first ? 'first' : 'any'} data-passage={passage}>
      <span>{text}</span>
    </p>
  );
}

/** The title without its hand tag (" · RH", " · יד ימין"): the line says the hands once, after the tempo. */
export const lookTitle = (t: string): string => t.split(' · ').filter((p) => !/^(RH|LH|HT|יד ימין|יד שמאל|ידיים יחד|שתי ידיים)$/.test(p.trim())).join(' · ');

const HANDS: Record<'R' | 'L' | 'RL', Record<Lang, string>> = { R: { en: 'Right hand', he: 'יד ימין' }, L: { en: 'Left hand', he: 'יד שמאל' }, RL: { en: 'Both hands', he: 'שתי ידיים' } };

/** The look page: the slim line, the whole passage, how it starts (by itself, or now), Start. */
export function LookPage({ drill, bpm, lang, left, pedal, onStart, onSkip, fingers = false }: { fingers?: boolean; drill: Drill; /** null: free time (stage a) — the line says so. */ bpm: number | null; lang: Lang; left: number; pedal: boolean; onStart: () => void; onSkip?: () => void }) {
  const he = lang === 'he';
  // (two hands on keys: the instrument profile says so, engine/registry twoHandsOn)
  const hands = twoHandsOn(drillInst(drill)) ? HANDS[handsServed(drill)]?.[lang] : null;
  // the page holds the screen while it runs (nothing behind it scrolls)
  useEffect(() => {
    document.documentElement.setAttribute('data-glance', '1');
    return () => document.documentElement.removeAttribute('data-glance');
  }, []);
  const page: ReactNode = (
    <section className="look-page" dir={he ? 'rtl' : 'ltr'} aria-label={he ? 'הצצה בתווים' : 'Look at the music'} data-glance-page={left}>
      <div className="look-line">
        <p className="look-head">
          <b className="look-what" data-glance-what="1">{lookTitle(drill.title[lang])}</b>
          <span className="look-meta">
            {bpm ? (
              <bdi dir="ltr" className="look-tempo">
                {drill.pulse === 8 ? '♪' : '♩'} = {bpm}
              </bdi>
            ) : (
              <span className="look-tempo">{he ? 'בזמן חופשי' : 'Free time'}</span>
            )}
            {hands && (
              <>
                <span className="look-sep" aria-hidden="true">·</span>
                <span className="look-hands">{hands}</span>
              </>
            )}
          </span>
        </p>
        <span className="look-clock" role="timer" aria-live="off" data-glance-left={left}>
          <Icon k="clock" size={14} />
          {he ? (
            <>
              הצצה · <bdi>{left}</bdi> שנ׳
            </>
          ) : (
            `Look · ${left} s`
          )}
        </span>
      </div>
      <LookScore drill={drill} lang={lang} fingers={fingers} />
      <div className="look-foot">
        <span className="look-legend">
          <Icon k="clock" size={14} />
          {/* (free time has no count-in: the take itself starts) */}
          {bpm ? (he ? 'כשהזמן נגמר, הספירה מתחילה לבד.' : 'When the time ends, the count-in starts by itself.') : he ? 'כשהזמן נגמר, הנגינה מתחילה לבד.' : 'When the time ends, the take starts by itself.'}
          {pedal ? (he ? ' הדוושה או הכפתור: עכשיו' : ' The pedal or Start: now') : he ? ' הכפתור: עכשיו' : ' Start: now'}
        </span>
        {onSkip && (
          <Button size="md" variant="ghost" onClick={onSkip} data-glance-skip="1">
            {TOO_HARD[lang]}
          </Button>
        )}
        <Button size="md" variant="primary" icon={<Icon k="play" />} onClick={onStart} data-glance-start="1" autoFocus>
          {he ? 'התחל' : 'Start'}
        </Button>
      </div>
      <LookAnnounce left={left} lang={lang} />
    </section>
  );
  return typeof document === 'undefined' ? page : createPortal(page, document.body);
}

/** §6: a screen reader hears the time at the start, at 10 s and nothing else (the count-in announces itself). */
function LookAnnounce({ left, lang }: { left: number; lang: Lang }) {
  const first = useRef(left);
  const say = left === first.current || left === 10 ? (lang === 'he' ? `הצצה: ${left} שניות` : `Look: ${left} seconds`) : null;
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (say) setMsg(say);
  }, [say]);
  return (
    <span className="sr-only" aria-live="polite">
      {msg}
    </span>
  );
}

/** The whole passage, engraved to fit the room (ui/lookLayout.ts); a passage too long for one screen shows whole lines and says which. */
function LookScore({ drill, lang, fingers }: { drill: Drill; lang: Lang; fingers: boolean }) {
  const bass = specProfile(drill.spec).bassLine;
  const clef = bass ? (drill.spec.kind === 'tenor' ? 'tenor' : drill.spec.kind === 'treble' ? 'treble' : 'bass') : undefined;
  const dp = useMemo(() => drillPiece(drill, bass ? 12 : 0), [drill, bass]);
  const labels = useMemo(() => (fingers ? new Map([...fingersShown(drill)].map(([i, f]) => [dp.noteOf[i], String(f)])) : undefined), [fingers, drill, dp]);
  const layout = useMemo(() => layoutPiece(dp.piece), [dp]);
  const twoStaves = !!dp.greyHand || layout.some((b) => b.hands.L.some((e) => e.midis.length));
  const unitsPerBar = useMemo(() => {
    const onsets = (b: (typeof layout)[number]) => {
      const at = new Set<number>();
      for (const h of ['R', 'L'] as const) for (const e of [...b.hands[h], ...(b.hands2?.[h] ?? [])]) if (e.midis.length) at.add(Math.round(e.at * 1e4));
      return at.size;
    };
    const busiest = Math.max(1, ...layout.map(onsets));
    return Math.max(190, Math.min(320, phoneBarUnits(busiest) + 20));
  }, [layout]);
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  // one system's height in drawing units: a first guess, then measured on the drawing (at most twice: no loop)
  const [sysU, setSysU] = useState(twoStaves ? 250 : 125);
  const measured = useRef(0);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const read = () => setBox((b) => (b && Math.abs(b.w - el.clientWidth) < 2 && Math.abs(b.h - el.clientHeight) < 2 ? b : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  const plan: LookPlan | null = useMemo(() => (box && box.w > 0 && box.h > 0 ? lookLayout({ bars: layout.length, unitsPerBar, sysU, boxW: box.w - 4, boxH: box.h - 4 }) : null), [box, layout.length, unitsPerBar, sysU]);
  const onDrawn = () => {
    const svg = boxRef.current?.querySelector<SVGSVGElement>('.score-inner > div > svg');
    const vb = svg?.viewBox?.baseVal;
    if (!vb || !plan || measured.current >= 2) return;
    const u = vb.height / Math.ceil(layout.length / plan.k);
    if (u > 0 && Math.abs(u - sysU) / sysU > 0.04) {
      measured.current++;
      setSysU(u);
    }
  };
  // the page mark: which whole lines are in view
  const [first, setFirst] = useState(0);
  const onScroll = () => {
    const el = boxRef.current?.querySelector<HTMLElement>('.score-view');
    if (el && plan) setFirst(Math.max(0, Math.min(plan.lines - plan.shown, Math.round(el.scrollTop / (sysU * plan.scale)))));
  };
  const he = lang === 'he';
  return (
    <>
      <div ref={boxRef} className="look-score" data-glance-fit={plan ? (plan.paged ? 'paged' : 'whole') : undefined} data-glance-k={plan?.k} data-glance-gap={plan ? (plan.scale * 10).toFixed(1) : undefined} style={plan ? ({ '--look-w': `${plan.w}px`, ...(plan.paged ? { '--look-h': `${Math.floor(plan.shown * sysU * plan.scale)}px` } : {}) } as React.CSSProperties) : undefined} onScrollCapture={onScroll}>
        {plan && <ScoreView piece={dp.piece} barsPerLine={plan.k} units={unitsPerBar} cursorBeat={null} lang={he ? 'he' : 'en'} onStatus={(s) => s === 'drawn' && onDrawn()} {...(clef ? { clef } : {})} {...(dp.greyHand ? { greyHand: dp.greyHand } : {})} {...(labels?.size ? { labels } : {})} />}
      </div>
      {plan?.paged ? (
        <p className="score-page look-pagemark" data-glance-page-mark={`${first + 1}-${first + plan.shown}/${plan.lines}`}>
          {he ? 'שורות ' : 'Lines '}
          <bdi>{plan.shown > 1 ? `${first + 1}–${first + plan.shown}` : `${first + 1}`}</bdi>
          {he ? ' מתוך ' : ' of '}
          {plan.lines}
          {he ? ' · גללו לשאר' : ' · scroll for the rest'}
        </p>
      ) : null}
    </>
  );
}
