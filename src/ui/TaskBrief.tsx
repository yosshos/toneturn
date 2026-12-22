// The task brief on screen (owner 2026-11-24, src/engine/drills/taskBrief.ts): when the task kind changes, a short card
// (what to do · hands, tempo, meter) sits above the take and its count-in waits for Ready (a tap, a key, or a note on
// MIDI, armed late enough for a slow reader). During the take the same instruction stays as one compact line — it never
// lives only in a typed narrator line that vanishes.
import { useState, type ReactNode } from 'react';
import { BidiText, plainText } from './BidiText';
import { Button } from './kit';
import { briefStateOf, recalledBriefs, rememberBrief, type BriefGlyph, type TaskBrief } from '../engine/drills/taskBrief';

type Lang = 'en' | 'he';

/** What a take receives: the brief, and whether it is open (a new kind: wait for Ready) or only the compact line. */
export interface BriefProp {
  brief: TaskBrief;
  open: boolean;
  /** SPEC-DIAGNOSTIC-FEEDBACK B8: a return to a kind briefed earlier in the run (not the last one played). No brief page
   *  (owner rule: return visits get none) — the compact line is marked as the changed task (the coach says its phrase). */
  compact?: boolean;
  /** The player pressed Ready (the take starts): the kind counts as briefed. */
  onReady?: () => void;
  /** SPEC-DIAGNOSTIC-FEEDBACK V12 / §5.3: the brief reopened after a void — it never auto-starts (waits for Ready or a
   *  MIDI note), even in a flowing coach run. Cleared when the take starts. */
  noAuto?: boolean;
  /** Owner 2026-12-22 (level test): the card says the task in ONE line — what, hands and tempo — and keeps the rest (why,
   *  the legend, how it starts) behind "More". */
  oneLine?: boolean;
}

/**
 * SPEC-DIAGNOSTIC-FEEDBACK §7.3: the variant glyph, Paper style (tonal strips, no outlines). The RH strip above the LH
 * strip: rising together (parallel), apart from one point (contrary), offset (a 3rd / 6th / 10th apart), or one strip
 * (one hand); humps for the octaves; a beamed group for the note value, a long-short pair for swing. The axes that changed
 * from the item before are drawn in the accent colour.
 */
export function VariantGlyph({ g, size = 24 }: { g: BriefGlyph; size?: number }) {
  const ch = (a: string) => (g.changed.includes(a) ? 'vg-on' : 'vg-off');
  const H = 24;
  const oct = Math.max(1, Math.min(4, g.octaves ?? 1));
  const per = g.per && g.per >= 2 ? Math.min(4, Math.round(g.per)) : 0;
  const motion = g.motion ?? 'parallel';
  const handsCls = ch('hands');
  const motionCls = ch('motion');
  const strips: ReactNode[] = [];
  const strip = (d: string, cls: string, k: string) => <path key={k} d={d} className={`vg-strip ${cls}`} strokeWidth={3} strokeLinecap="round" fill="none" />;
  if (g.hands === 'RL') {
    if (motion === 'contrary') strips.push(strip('M3 12 L29 4', motionCls, 'r'), strip('M3 12 L29 20', motionCls, 'l'));
    else if (motion === 'parallel') strips.push(strip('M3 10 L29 4', motionCls, 'r'), strip('M3 20 L29 14', motionCls, 'l'));
    // a 3rd / 6th / 10th apart: the strips close together, the lower one offset
    else strips.push(strip('M3 9 L29 3', motionCls, 'r'), strip('M9 16 L29 11', motionCls, 'l'));
  } else {
    strips.push(strip(g.hands === 'R' ? 'M3 10 L29 4' : 'M3 20 L29 14', handsCls, 'one'));
    // the hand not played: a faint dotted trace
    strips.push(<path key="ghost" d={g.hands === 'R' ? 'M3 20 L29 14' : 'M3 10 L29 4'} className={`vg-ghost ${handsCls}`} strokeWidth={1.5} strokeDasharray="1.5 3" fill="none" />);
  }
  const humps: ReactNode[] = [];
  if (g.octaves) {
    const w = 16 / oct;
    let d = 'M34 20';
    for (let i = 0; i < oct; i++) d += ` q ${w / 2} -10 ${w} 0`;
    humps.push(<path key="h" d={d} className={`vg-hump ${ch('octaves')}`} strokeWidth={2.2} fill="none" strokeLinecap="round" />);
  }
  const group: ReactNode[] = [];
  if (g.swing) {
    group.push(<rect key="s1" x={55} y={14} width={5} height={6} rx={2} className={`vg-note ${ch('swing')}`} />, <rect key="s2" x={64} y={16} width={3.5} height={4} rx={1.5} className={`vg-note ${ch('swing')}`} />, <path key="sb" d="M57 6 L66 6" className={`vg-beam ${ch('swing')}`} strokeWidth={2} />);
  } else if (per) {
    const gap = 14 / (per - 1);
    for (let i = 0; i < per; i++) group.push(<rect key={`n${i}`} x={54 + i * gap} y={15} width={3.5} height={5} rx={1.5} className={`vg-note ${ch('per')}`} />);
    group.push(<path key="b" d={`M55.5 6 L${55.5 + (per - 1) * gap} 6`} className={`vg-beam ${ch('per')}`} strokeWidth={2} />);
  }
  const W = group.length ? 72 : g.octaves ? 52 : 32;
  return (
    <svg className="variant-glyph" data-variant-glyph={g.changed.join(',') || 'none'} width={(W * size) / H} height={size} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      {strips}
      {humps}
      {group}
    </svg>
  );
}

/** A note or key counts as Ready only after this long on an open brief (a slow reader; the last note of a take). */
export const BRIEF_ARM_MS = 2500;

/** The open brief: two short lines and when the count-in starts. */
export function BriefCard({ brief, lang, free = false, auto, onPause, waitNote = false, bare = false, oneLine = false, children }: { /** BriefProp.oneLine: the one line, the rest behind "More". */ oneLine?: boolean; brief: TaskBrief; lang: Lang; free?: boolean; /** A page whose own Start button is the gate (a game's cover): the card has no "starts on Ready" line. */ bare?: boolean; /** Owner 2026-11-26: seconds until the count-in starts by itself (a flowing run). */ auto?: number; /** Q41 (2026-12-06): stops that countdown (then Ready or a note). */ onPause?: () => void; /** §5.3: reopened after a void — it waits for Ready. */ waitNote?: boolean; /** AUDIT-THEORY-HELP: the "About: <concept>" link (TheoryHelp.tsx), under the two lines. */ children?: ReactNode }) {
  const [more, setMore] = useState(false);
  if (oneLine) {
    const rest = brief.plays ?? brief.why ?? brief.needs ?? brief.legend;
    return (
      <div className="task-brief tb-one" data-task-brief={brief.mode} data-tb-one={more ? 'more' : '1'} role="note">
        <p className="tb-what" title={`${plainText(brief.what[lang])} · ${plainText(brief.how[lang])}`}>
          {/* (two lines at most, coordinator 2026-12-22: the what on one line — cut short, whole under More — then the
              hands and the tempo on their own line, never cut) */}
          <span className="tb-one-w" data-tb-one-w="1">
            <BidiText text={brief.what[lang]} />
          </span>
          <bdi className="tb-how-in" data-tb-one-h="1">
            <BidiText text={brief.how[lang]} />
          </bdi>
        </p>
        {more && (
          <>
            {brief.plays && <p className="tb-why tb-plays" data-tb-plays><BidiText text={brief.plays[lang]} /></p>}
            {brief.why && <p className="tb-why" data-tb-why><BidiText text={brief.why[lang]} /></p>}
            {brief.needs && <p className="tb-why tb-needs" data-tb-needs><BidiText text={brief.needs[lang]} /></p>}
            {brief.legend && <p className="tb-why tb-legend" data-tb-legend><BidiText text={brief.legend[lang]} /></p>}
            {children}
            {!bare && <p className="tb-when">{free ? (lang === 'he' ? 'מתחילים כשמוכנים — או נגנו צליל' : 'Start when ready — or play a note') : lang === 'he' ? 'הספירה מתחילה ב״מוכנים״ — או צליל' : 'The count-in starts on Ready — or a note'}</p>}
          </>
        )}
        <div className="tb-one-acts">
          {auto && onPause ? (
            <Button size="sm" variant="ghost" className="tb-pause" onClick={onPause} data-brief-pause="1">
              {lang === 'he' ? 'השהיה' : 'Pause'}
            </Button>
          ) : null}
          {(rest || !bare || children) && (
            <Button size="sm" variant="ghost" className="tb-more" onClick={() => setMore((x) => !x)} aria-expanded={more} data-tb-more="1">
              {more ? (lang === 'he' ? 'פחות' : 'Less') : lang === 'he' ? 'עוד' : 'More'}
            </Button>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="task-brief" data-task-brief={brief.mode} role="note">
      {/* the full line is the tooltip: on a short phone the line is clamped to two lines (studio-screens.css) */}
      <p className="tb-what" title={plainText(brief.what[lang])}>
        <BidiText text={brief.what[lang]} />
      </p>
      {/* the "About" link shares the how-line when it fits (a short "♩ 56"), else wraps under it: its own line ran a
          brief 22 px past a 320×720 phone (Stage C e2e) */}
      <div className="tb-how">
        {brief.glyph && <VariantGlyph g={brief.glyph} size={24} />}
        <bdi><BidiText text={brief.how[lang]} /></bdi>
        {children}
      </div>
      {/* owner 2026-12-06: why it starts at this tempo, from the player's own data (the line after the take has no room) */}
      {/* a play-along: what the app plays and what the player does (the tap-along: the piece plays, you tap the beat) */}
      {brief.plays && <p className="tb-why tb-plays" data-tb-plays><BidiText text={brief.plays[lang]} /></p>}
      {brief.why && <p className="tb-why" data-tb-why><BidiText text={brief.why[lang]} /></p>}
      {/* SPEC-LH-FOUNDATIONS v0.2 §14.5: the steps it needs that are not yet clean; a Comping / Solo step
          whose Harmony step is not clean is closed on the browse surfaces (needs.ts closedSteps), this line names what it waits for */}
      {brief.needs && <p className="tb-why tb-needs" data-tb-needs><BidiText text={brief.needs[lang]} /></p>}
      {brief.legend && <p className="tb-why tb-legend" data-tb-legend><BidiText text={brief.legend[lang]} /></p>}
      {!bare && <p className="tb-when">
        {waitNote
          ? lang === 'he'
            ? 'שימו לב למה שהשתנה. מתחילים ב״מוכנים״ — או צליל'
            : 'Note what changed. Start on Ready — or a note'
          : auto && free
          ? lang === 'he'
            ? `מתחיל מעצמו בעוד ${auto} — או נגנו צליל`
            : `Starts by itself in ${auto} — or play a note`
          : auto
          ? lang === 'he'
            ? `הספירה מתחילה מעצמה בעוד ${auto} — או "מוכנים" / צליל`
            : `The count-in starts by itself in ${auto} — or Ready / a note`
          : free
          ? lang === 'he'
            ? 'מתחילים כשמוכנים — או נגנו צליל / הקישו על מקש'
            : 'Start when ready — or play a note / press a key'
          : lang === 'he'
            ? 'הספירה מתחילה רק אחרי "מוכנים" — או צליל / מקש'
            : 'The count-in starts only on Ready — or a note / key'}
      </p>}
      {auto && onPause ? (
        <button type="button" className="link tb-pause" onClick={onPause} data-brief-pause="1">
          {lang === 'he' ? 'השהיה' : 'Pause'}
        </button>
      ) : null}
    </div>
  );
}

/** The instruction during the take (and before Play when no brief is open): one compact line. */
export function BriefLine({ brief, lang, back = false }: { brief: TaskBrief; lang: Lang; /** B8: a return to an earlier variant — the line is marked (the task changed back). */ back?: boolean }) {
  return (
    <p className={back ? 'task-brief-line tb-back' : 'task-brief-line'} data-task-brief-line={brief.mode} {...(back ? { 'data-task-brief-back': '1', role: 'status' } : {})}>
      {brief.glyph && <VariantGlyph g={brief.glyph} size={16} />}
      <b>
        <BidiText text={brief.what[lang]} />
      </b>{' '}
      · <bdi><BidiText text={brief.how[lang]} /></bdi>
    </p>
  );
}

/**
 * The run's brief gate: which task kind the player last played or was briefed on, and the kinds briefed in this run.
 * `prop(brief)` says whether the take's brief is open; Ready marks the kind seen.
 */
export function useBriefGate(initial: string | null = null, opts: { /** FIXES-FROM-PRACTICE 18: start from the kinds briefed in the last minutes (a run opened again for the same exercise flows on); off in the level test. */ recall?: boolean } = {}): { prop: (b: TaskBrief) => BriefProp; seen: (kind: string) => void; last: string | null; reopen: (kind: string) => void; clearReopen: () => void } {
  const [st, setSt] = useState<GateState>(() => (opts.recall ? gateRecall(initial, recalledBriefs()) : gateStart(initial)));
  const seenKind = (kind: string) => {
    if (opts.recall) rememberBrief(kind);
    setSt((s) => gateSeen(s, kind));
  };
  return {
    last: st.last,
    seen: seenKind,
    reopen: (kind) => setSt((s) => gateReopen(s, kind)),
    clearReopen: () => setSt((s) => gateClear(s)),
    prop: (b) => gateProp(st, b, () => seenKind(b.kind)),
  };
}

/** A gate that starts from the recalled briefs (the last kind briefed and every kind briefed in the window). */
export function gateRecall(initial: string | null, r: { last: string | null; seen: ReadonlySet<string> }): GateState {
  const s = gateStart(initial ?? r.last);
  for (const k of r.seen) s.seen.add(k);
  return s;
}

/** The gate's state: the last kind, the kinds briefed, and (§5.3) a kind reopened after a void. */
export interface GateState {
  last: string | null;
  seen: Set<string>;
  forceOpen?: string;
  noAuto?: string;
}
export const gateStart = (initial: string | null): GateState => ({ last: initial, seen: new Set(initial ? [initial] : []) });
/** Ready (the take starts): the kind is briefed; a reopened kind's `forceOpen` / `noAuto` are cleared. */
export function gateSeen(s: GateState, kind: string): GateState {
  if (s.last === kind && s.seen.has(kind) && s.forceOpen === undefined && s.noAuto === undefined) return s;
  return { last: kind, seen: new Set(s.seen).add(kind) };
}
/** SPEC-DIAGNOSTIC-FEEDBACK §5.3 `reopen(kind)`: the brief opens for that kind even on a repeat ('none') or a return
 *  ('compact'), and it never auto-starts. */
export const gateReopen = (s: GateState, kind: string): GateState => ({ ...s, forceOpen: kind, noAuto: kind });
/** The run moved to another item: a reopen meant for the voided item's retake is dropped. */
export function gateClear(s: GateState): GateState {
  if (s.forceOpen === undefined && s.noAuto === undefined) return s;
  return { last: s.last, seen: s.seen };
}
export function gateProp(s: GateState, b: TaskBrief, onReady: () => void): BriefProp {
  const state = s.forceOpen === b.kind ? 'open' : briefStateOf(s.last, b.kind, s.seen);
  // (owner 2026-12-06: a change of hands, motion or octaves always opens the brief — briefStateOf; Q41: its count-in then
  // starts by itself after the reading pause, with a Pause on the card, like every flowing brief)
  return { brief: b, open: state === 'open', ...(state === 'compact' ? { compact: true } : {}), ...(s.noAuto === b.kind ? { noAuto: true } : {}), onReady };
}
