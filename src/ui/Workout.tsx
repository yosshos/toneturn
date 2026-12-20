// Today's workout (spec AH): the first card on Home and the run screen for blocks that are not lessons (practice timer,
// game, vocal) plus the end summary with one-tap feedback (W11). SPEC-WORKOUT-PICKER §12.2 (owner 2026-12-20): one
// automatic plan — the block editor and saved defaults are gone.

import { Icon } from './icons';
import { Sheet } from './kit';
import { WorkoutDebrief, type WorkoutDebriefProps } from './session/WorkoutDebrief';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { Strings } from '../i18n/strings';
import type { PathView } from '../engine/path';
import { TOPIC_GEN } from '../engine/topicKit';
import { plusFive, plusFiveOffer, blockLeftMs, blockSummary, focusIdOf, LIMITS, parseFocus, runLeftMs, total, WHY_WORD, whyOf, type Block, type BlockTarget, type FocusMode, type WorkoutRun } from '../engine/workout2';
import { keyName } from '../engine/drills/generate';
import { familyById } from '../engine/drills/plan';
import { clickRun } from '../engine/drills/timeline';
import type { FamilyId } from '../engine/drills/types';
import type { CellState, FocusSheet } from '../engine/drills/focusSheet';
import { ROLE_NAME } from './PracticeKeys';
import type { DomainId } from '../engine/rating';
import { domainTopic } from './labels';
import { DOMAIN_HUE, GAMES2 } from './Arcade';
import { piano } from './services';
import { slotLabelOf, type ListenCard } from '../engine/practiceMethod';
import { studioText, sfill } from '../i18n/studioText';
import { axisName } from './dailyPlan';
import { lw } from '../engine/levelLabel';
import type { Pace, PaceLabel } from '../engine/dailyAllocation';
import { isTypingTarget } from './typingTarget';
import { BidiText, HeText } from './BidiText';
import type { TrackId } from '../engine/styles';
import { trackName } from './trackName';
import { Handoff } from './handoff';
import { SUB_AREA, subOf as subAreaOf } from '../engine/subAreas';

type Lang = 'he' | 'en';
const W = {
  en: {
    title: "Today's workout",
    start: 'Start',
    cont: 'Continue',
    left: '{m} min left',
    edited: 'Edited for today',
    reset: 'Back to suggested',
    min: 'min',
    next: 'Next',
    ctx: { nomic: 'No mic', quiet: 'Quiet place', noinst: 'No instrument' },
    // the legend of the three switches (every set of marks has one): what each changes (contextSwap)
    ctxNote: 'Tap what is true today: the plan swaps out what that rules out (singing, the game, the instrument).',
    // SPEC-PATH-ROLE §3: three blocks — New (the path), Strengthen (depth on what is opened), Review.
    kinds: { path: 'New', warmup: 'Review', vocal: 'Vocal warm-up', practice: 'My instrument', mistakes: 'Fix my mistakes', strengthen: 'Strengthen', keys: 'Key work', teacher: 'From the teacher', rubato: 'Warm-up', key: 'Key', rung: 'One exercise', item: 'One item', family: 'Family' } as Record<string, string>,
    improv: { improv: 'Improvise', repertoire: 'Repertoire', grooves: 'Grooves, fills and trading' } as Record<string, string>,
    blockSub: { path: 'Your next new steps', warmup: 'Spaced review', strengthen: 'Opened steps, weakest keys first', keys: 'Half in the key of the week, the rest weakest first', teacher: 'Your class assignments', improv: 'In the key of the week', rubato: 'Slowly, in free time: the start of today’s main item', key: 'Every open exercise in the key', rung: 'Through the 12 keys, weakest first', item: 'Up its tempo ladder, then its other keys', family: 'The family’s levels at your level' } as Record<string, string>,
    slipped: 'Closed items that slipped this week',
    practiceHint: 'Practice on your own instrument. The metronome helps; write what you worked on.',
    metronome: 'Metronome',
    note: 'What did you work on?',
    blockDone: 'Block done',
    go: 'Go',
    finished: 'Workout done!',
    plusQ: 'Keep going? +5 min',
    plusSub: 'One more block: {b}.',
    plusYes: '+5 min',
    plusNo: 'Finish',
    howWas: 'How was it?',
    fb: { easy: 'Too easy', right: 'Just right', hard: 'Too hard', long: 'Too long' },
    end: 'End workout',
    skipBlock: 'Skip this block',
    home: 'Home',
    blockOver: '{b} done',
    more: '+2 min',
    runLeft: '{m} min left in the workout',
    sumLine: '{m} min · {n} items · {r} right',
    sumMin: '{m} min',
    // SPEC-PRACTICE-SESSION §2: the card before Start
    practiceToday: "Today's workout",
    length: 'Length today',
    otherLen: 'Another length',
    focus: 'Focus',
    myPlan: 'My plan',
    split: 'Today’s split',
    startN: 'Start · {m} min',
    adjust: 'Focus and pace',
    // §12: the course's other shares, and the sheets for a key, an exercise or a family
    modeName: { improv: 'Improvise', repertoire: 'Repertoire', grooves: 'Grooves', licks: 'Licks' } as Record<FocusMode, string>,
    // 2026-12-05: "Key…" read as cut text (owner) — whole words
    pick: { key: 'One key', exercise: 'One exercise', family: 'One family' },
    parts: '{n} parts',
    where: 'Where you are today',
    first: 'first:',
    shorter: 'Shorter',
    longer: 'Longer',
    sheet: { key: 'Practise one key', exercise: 'One exercise through the keys', family: 'One family' },
    close: 'Close',
    group: { major: 'major', minor: 'minor' },
    state: { working: 'Working', closed: 'Closed', due: 'Due' } as Record<Exclude<CellState, 'new'>, string>,
    sheetEmpty: 'Nothing open here yet',
    minorRow: 'Minor',
  },
  he: {
    title: 'האימון של היום',
    start: 'להתחיל',
    cont: 'להמשיך',
    left: 'נשארו {m} דק׳',
    edited: 'נערך להיום',
    reset: 'חזרה להצעה',
    min: 'דק׳',
    next: 'הבא',
    ctx: { nomic: 'בלי מיקרופון', quiet: 'מקום שקט', noinst: 'בלי כלי' },
    ctxNote: 'לחצו על מה שנכון להיום: התוכנית מחליפה את מה שזה שולל (שירה, המשחק, הכלי).',
    kinds: { path: 'חדש', warmup: 'חזרה', vocal: 'חימום קולי', practice: 'הכלי שלי', mistakes: 'לתקן טעויות', strengthen: 'חיזוק', keys: 'עבודה בסולם', teacher: 'מהמורה', rubato: 'חימום', key: 'סולם', rung: 'תרגיל אחד', item: 'פריט אחד', family: 'משפחה' } as Record<string, string>,
    improv: { improv: 'אלתור', repertoire: 'רפרטואר', grooves: 'גרובים, מעברים וחילופים' } as Record<string, string>,
    blockSub: { path: 'הצעדים החדשים הבאים', warmup: 'חזרה מרווחת', strengthen: 'צעדים שנפתחו, הסולמות החלשים קודם', keys: 'חצי בסולם השבוע, השאר מהחלש', teacher: 'המשימות מהכיתה', improv: 'בסולם השבוע', rubato: 'לאט ובזמן חופשי: הפתיחה של הפריט המרכזי של היום', key: 'כל התרגילים הפתוחים בסולם', rung: 'בכל 12 הסולמות, החלש קודם', item: 'במעלה סולם הטמפו, ואחר כך בסולמות האחרים', family: 'השלבים של המשפחה ברמה שלכם' } as Record<string, string>,
    slipped: 'פריטים סגורים שהחליקו השבוע',
    practiceHint: 'נגנו על הכלי שלכם. המטרונום עוזר; כתבו על מה עבדתם.',
    metronome: 'מטרונום',
    note: 'על מה עבדתם?',
    blockDone: 'הבלוק הושלם',
    go: 'קדימה',
    finished: 'האימון הושלם!',
    plusQ: 'להמשיך? עוד 5 דקות',
    plusSub: 'עוד בלוק אחד: {b}.',
    plusYes: '5 דק׳ נוספות',
    plusNo: 'לסיים',
    howWas: 'איך היה?',
    fb: { easy: 'קל מדי', right: 'בדיוק', hard: 'קשה מדי', long: 'ארוך מדי' },
    end: 'לסיים את האימון',
    skipBlock: 'לדלג על הבלוק',
    home: 'בית',
    blockOver: '{b} הושלם',
    more: '+2 דק׳',
    runLeft: 'נשארו {m} דק׳ באימון',
    sumLine: '{m} דק׳ · {n} פריטים · {r} נכונים',
    sumMin: '{m} דק׳',
    practiceToday: 'האימון של היום',
    length: 'אורך היום',
    otherLen: 'אורך אחר',
    focus: 'מיקוד',
    myPlan: 'התוכנית שלי',
    split: 'החלוקה של היום',
    startN: 'להתחיל · {m} דק׳',
    adjust: 'מיקוד וקצב',
    modeName: { improv: 'אלתור', repertoire: 'רפרטואר', grooves: 'גרובים', licks: 'ליקים' } as Record<FocusMode, string>,
    pick: { key: 'סולם אחד', exercise: 'תרגיל אחד', family: 'משפחה אחת' },
    parts: '{n} חלקים',
    where: 'איפה אתם היום',
    first: 'קודם:',
    shorter: 'קצר יותר',
    longer: 'ארוך יותר',
    sheet: { key: 'אימון בסולם אחד', exercise: 'תרגיל אחד בכל הסולמות', family: 'משפחה אחת' },
    close: 'סגירה',
    group: { major: 'מז׳ור', minor: 'מינור' },
    state: { working: 'בעבודה', closed: 'סגור', due: 'לחזרה' } as Record<Exclude<CellState, 'new'>, string>,
    sheetEmpty: 'עוד אין כאן תרגילים פתוחים',
    minorRow: 'מינור',
  },
};
const fill = (s: string, v: Record<string, string | number>) => Object.entries(v).reduce((a, [k, x]) => a.replaceAll(`{${k}}`, String(x)), s);

/** The active course for the new daily workout's area names (App sets it with the active course). */
let courseOfLabel = 'keys';
export const setLabelCourse = (c: string) => {
  courseOfLabel = c;
};
export function blockLabel(t: Strings, b: BlockTarget, lang: Lang, id?: string): string {
  const tx = W[lang];
  // The four-slot session's Tunes and Recordings blocks (practiceMethod.ts) are named by their block id.
  const slot = slotLabelOf(id);
  if (slot) return slot[lang];
  switch (b.kind) {
    case 'area':
      return domainTopic(b.area, lang);
    case 'skill':
      return t.skillNames[b.skill] ?? b.skill;
    case 'topic':
      // the daily plan's Ear segment is named by its area, as every segment of the plan (the topic is its sub-line)
      return b.axis ? axisName(courseOfLabel, b.axis, lang) : (TOPIC_GEN[b.topic]?.title[lang] ?? b.topic);
    case 'game':
      if (b.game === 'licks') return lang === 'he' ? 'חזרה על ליקים' : 'Lick review';
      if (b.game === 'pieces' || b.game === 'rep-review') return lang === 'he' ? 'חזרה על יצירה' : 'Piece review';
      if (b.game === 'encore') return lang === 'he' ? 'ליקים · המשפטים שלי' : 'Licks · my phrases';
      if (b.game === 'transcribe') return lang === 'he' ? 'תמלול' : 'Transcribe';
      return GAMES2.find((g) => g.id === b.game)?.[lang][0] ?? b.game;
    case 'improv':
      return b.root !== undefined ? `${tx.improv[b.mode ?? 'improv']} · ${keyName(b.root, b.group === 'minor')} ${tx.group[b.group ?? 'major']}` : tx.improv[b.mode ?? 'improv'];
    case 'key':
      return `${keyName(b.root, b.group === 'minor')} ${tx.group[b.group]}`;
    case 'family':
      if (b.axis) return axisName(courseOfLabel, b.axis, lang);
      return familyById(b.family as FamilyId)?.title[lang] ?? tx.kinds.family;
    case 'rung':
      return b.axis ? axisName(courseOfLabel, b.axis, lang) : (tx.kinds.rung ?? 'rung');
    case 'round':
      // SKILLS-FIX §1.9: "Level 3 check · Harmony" (the area's English name, SM D10)
      // (a no-break space keeps "· Technique" together: a wrapped line never ends on the dot)
      return `${lw('roundBrief', lang, { n: b.t })} ·\u00a0${axisName(courseOfLabel, b.area, lang)}`;
    case 'path':
      return b.gated ? (lang === 'he' ? 'מה הבא' : "What's next") : tx.kinds.path; // IA 2026-12-07: no path screen; the path's order is "What's next"
    case 'vocal':
      // SPEC-VOICE-2 §4.4: a daily-plan voice segment is named by its area (the warm-up keeps the kind's name)
      return b.axis && !b.warm ? axisName(courseOfLabel, b.axis, lang) : (tx.kinds[b.kind] ?? b.kind);
    default:
      return tx.kinds[b.kind] ?? b.kind;
  }
}
const hueOf = (b: BlockTarget) => (b.kind === 'area' ? DOMAIN_HUE[b.area] : b.kind === 'path' ? 'var(--mint)' : b.kind === 'strengthen' || b.kind === 'keys' || b.kind === 'key' || b.kind === 'rung' || b.kind === 'item' || b.kind === 'family' ? 'var(--hue-instrument)' : b.kind === 'rubato' ? 'var(--amber)' : b.kind === 'improv' ? 'var(--hue-creative)' : b.kind === 'teacher' ? 'var(--purple)' : b.kind === 'warmup' || b.kind === 'mistakes' ? 'var(--amber)' : b.kind === 'game' ? 'var(--hue-creative)' : b.kind === 'vocal' ? 'var(--hue-voice)' : b.kind === 'practice' ? 'var(--hue-instrument)' : b.kind === 'round' ? 'var(--lilac)' : 'var(--hue-pitch)');

/** The stacked bar of blocks. */
function BlockBar({ blocks, run }: { blocks: Block[]; run?: WorkoutRun | null }) {
  const T = total(blocks) || 1;
  return (
    <div className="wk-bar" aria-hidden="true">
      {blocks.map((b, i) => {
        const usedPct = run ? Math.min(1, (run.used[b.id] ?? 0) / (b.minutes * 60000)) : 0;
        return (
          <span key={b.id} className={`wk-seg ${run && i < run.at ? 'past' : ''}`} style={{ flexGrow: b.minutes / T, ['--hue' as string]: hueOf(b.target), ['--used' as string]: `${usedPct * 100}%` }}>
            <i />
          </span>
        );
      })}
    </div>
  );
}

/** True while nothing the learner played is measured yet (a new learner, day one): no block "needs strengthening" then. */
export const FreshWorkoutContext = createContext(false);
/** Nothing measured: no take of any item, no history (the progress record of a new learner). */
export const nothingMeasured = (p: { drillItems?: Record<string, { takes?: number }>; history?: unknown[] } | null | undefined): boolean =>
  !p || ((p.history?.length ?? 0) === 0 && !Object.values(p.drillItems ?? {}).some((x) => (x.takes ?? 0) > 0));
/** "Why today" (SPEC-PATH-TODAY-PRACTICE §2): a small chip on a block — new from the path, from your teacher, … */
export function WhyChip({ target, lang }: { target: BlockTarget; lang: Lang }) {
  const fresh = useContext(FreshWorkoutContext);
  const w0 = whyOf(target);
  const w = w0 === 'strengthen' && fresh ? 'fresh' : w0;
  if (!w) return null;
  return (
    <span className={`wk-why why-${w}`} data-why={w}>
      {WHY_WORD[w][lang]}
    </span>
  );
}
/** A block's second line: what the caller knows about it (the key of the week, the teacher …), else the kind's line. */
const subOf = (tx: (typeof W)['en'], b: BlockTarget, leadsTo?: string | null, subs?: Partial<Record<string, string>>): string | undefined =>
  // SPEC-WORKOUT-PICKER §6: the Repertoire block names its item, or asks what to play (the caller's `repertoire` line)
  b.kind === 'improv' && b.mode === 'repertoire' && b.root === undefined ? subs?.repertoire : (b.kind === 'rung' && b.axis) || (b.kind === 'family' && b.axis) || (b.kind === 'topic' && b.axis) || (b.kind === 'improv' && b.root === undefined && b.mode && b.mode !== 'improv') ? undefined : b.kind === 'strengthen' && leadsTo ? leadsTo : b.kind === 'rubato' && b.items?.length ? tx.slipped : b.kind === 'improv' && b.root !== undefined ? undefined : (subs?.[b.kind] ?? tx.blockSub[b.kind]);

/** W10: where you are today (no mic / quiet place / no instrument) — kept for the day, on Today's card. */
export type WorkoutCtx = { nomic: boolean; quiet: boolean; noinst: boolean };
export function WorkoutCtxChips({ ctx, onCtx, lang }: { ctx: WorkoutCtx; onCtx: (c: WorkoutCtx) => void; lang: Lang }) {
  const tx = W[lang];
  return (
    <>
    <div className="wk-ctx" role="group" aria-label={lang === 'he' ? 'איפה אתם היום' : 'Where you are today'} data-wk-ctx="1">
      {(['nomic', 'quiet', 'noinst'] as const).map((k) => (
        <button key={k} type="button" className={`chip small ${ctx[k] ? 'on' : ''}`} aria-pressed={ctx[k]} onClick={() => onCtx({ ...ctx, [k]: !ctx[k] })} data-wk-ctx-k={k}>
          <Icon k={k === 'nomic' ? 'mute' : k === 'quiet' ? 'phones' : 'pads'} size={16} />
          {tx.ctx[k]}
        </button>
      ))}
    </div>
    <small className="wk-ctx-note" dir="auto" data-wk-ctx-note="1">
      {tx.ctxNote}
    </small>
    </>
  );
}
/** Today's workout (W1): the hero of Today, with today's context switches (no mic / quiet / no instrument). */
/** SPEC-WORKOUT-PICKER §3.1, §6: the plan card's Repertoire line — the ask ("Choose what to play") or the item in progress
 *  and a quiet Change (hidden while a teacher's assignment owns the block). */
export interface PlanRep {
  label: string;
  minutes: number;
  /** The item's short title (a tune: its title and its Role, each its own isolate); null = nothing in progress (the ask). */
  item: string[] | null;
  onOpen: () => void;
  onChange?: () => void;
}
/** §12.1: today's track chips (All + one per track of the learner's record; absent with one track). */
export interface TrackChips {
  chips: { id: string; label: string }[];
  on: string;
  onPick: (id: string) => void;
}
export function WorkoutCard({ t, lang, blocks, run, nextLine, edited, onStart, onReset, leadsTo, subs, ctx, onCtx, focus, focusAreas, onFocus, onLength, reason, focusModes, loadSheet, focusLabel, da, rep, trackChips, onElse }: {
  /** SPEC-WORKOUT-PICKER §6: the Repertoire line on the plan card. */
  rep?: PlanRep | null;
  /** §12.1: today's track chips. */
  trackChips?: TrackChips | null;
  /** §12.3: Practise something else (to Practice). */
  onElse?: () => void;
  /** docs/BUILD-DA-SLICE-1.md: the new daily workout's pace, status and the classic switch (null: the classic workout). */
  da?: DaCardInfo | null;
  /** SPEC-PRACTICE-SESSION §2: today's focus in the active course ('plan', one of its areas, or a §12 target). */
  focus?: string;
  /** The active course's areas the focus picker offers. */
  focusAreas?: DomainId[];
  onFocus?: (f: string) => void;
  /** §3.2: the one reason line for the biggest need-based move (my plan only). */
  reason?: { en: string; he: string } | null;
  /** §12: the course's other shares as a focus (Improvise / Repertoire / Grooves, Licks). */
  focusModes?: FocusMode[];
  /** §12: the sheets — a key or an exercise (piano, guitar, bass), a family (drums); null when unavailable. */
  loadSheet?: (which: SheetWhich) => SheetData | null;
  /** The name of today's target focus (a key, an exercise, an item, a family). */
  focusLabel?: string | null;
  /** The minutes sheet: re-split today at this length; `keep` also makes it the daily length. */
  onLength?: (minutes: number, keep: boolean) => void;
  /** W10: where you are today (kept for the day). */
  ctx?: WorkoutCtx;
  onCtx?: (c: WorkoutCtx) => void;
  /** SPEC-PATH-ROLE §8: what the strengthen block leads to. */
  leadsTo?: string | null;
  /** A block kind's own second line today ("Key of the week: E♭ · 6 exercises"). */
  subs?: Partial<Record<string, string>>;
  t: Strings; lang: Lang; blocks: Block[]; run: WorkoutRun | null; view?: PathView; nextLine: string | null; edited: boolean; onStart: () => void; onReset: () => void }) {
  const active = (run && !run.finished && run.at > 0) || (run && Object.keys(run.used).length > 0 && !run.finished);
  const leftMin = run && !run.finished ? Math.ceil(runLeftMs(run) / 60000) : total(blocks);
  const at = run && !run.finished ? run.at : -1;
  const extra = ctx && onCtx && !run?.finished ? <WorkoutCtxChips ctx={ctx} onCtx={onCtx} lang={lang} /> : null;
  // Before Start (§2): length, focus, the split and Start. Running or done: the card as it was.
  // 2026-12-05 (owner: "too many chips"): the plan card folds today's conditions behind one small icon in its header
  if (!active && !run?.finished && onLength && onFocus) return <PlanCard {...{ t, lang, blocks, nextLine, edited, onStart, onReset, leadsTo, subs, onLength, onFocus, reason, loadSheet, focusLabel, da, ctx, onCtx, rep, trackChips, onElse }} focus={focus ?? 'plan'} focusAreas={focusAreas ?? []} focusModes={focusModes ?? []} />;
  return <StudioWorkoutCard {...{ t, lang, blocks, run, nextLine, edited, onStart, onReset, leadsTo, subs, active: !!active, leftMin, at, extra }} />;
}


/**
 * SPEC-PRACTICE-SESSION §2: the card before Start — one row of length chips (… opens a 5–180 stepper), the focus
 * (my plan or one of the active course's areas), the split as one bar with minutes (a block's "why today" on tap),
 * Start · N min.
 */
/** §12: which sheet the focus row opens. */
export type SheetWhich = 'key' | 'exercise' | 'family';
/** §12: what a sheet lists — the matrix's keys and exercises (piano, guitar, bass) or the drums' families. */
export type SheetData = { kind: 'matrix'; data: FocusSheet } | { kind: 'families'; families: { id: string; title: { en: string; he: string }; state: CellState }[] };

/** The sheet a target focus belongs to (its pill shows the target's name). */
const sheetOfFocus = (focus: string): SheetWhich | null => {
  const f = parseFocus(focus);
  return !f ? null : f.kind === 'key' ? 'key' : f.kind === 'rung' || f.kind === 'item' ? 'exercise' : f.kind === 'family' ? 'family' : null;
};

/** The new daily workout on Today's card (DA §10): the pace pill and sheet, one status line, the minimum line. */
export interface DaCardInfo {
  course: string;
  courseName: string;
  pace: Pace;
  presets: Record<Exclude<PaceLabel, 'custom'>, Pace>;
  below: boolean;
  minimum: { sessions: number; minutes: number };
  axes: string[];
  waiting: string[];
  weekly: number;
  noInput: boolean;
  /** SPEC-MULTI-TRACK §2.2, §3.1: two or more tracks — today's lead track and the shared core minutes (today's track
   *  chips, SPEC-WORKOUT-PICKER §12.1, replaced the swap). */
  lead?: { track: TrackId; shared: number };
  onPace: (label: Exclude<PaceLabel, 'custom'>) => void;
  onClassic: () => void;
}
const DA_TX = {
  en: { pace: 'Pace', daily: 'daily', x3: '3× a week', x1: 'weekly', custom: 'custom', title: 'Your pace', sub: 'How often each skill comes up. The minutes follow.', rowDaily: 'Every skill, every day · about {T} min a day', row3: 'Every skill 3 times a week · about {T} min, {d} days a week', row1: 'Every skill once a week · about {T} min, {d} days a week · each skill progresses more slowly', min: 'For the best results in {course}: at least 5 sessions a week of {m} minutes.', all: 'Today covers all {n} skills', some: 'Today: {n} skills · on pace for {k} this week', noInput: "Connect your instrument or allow the microphone to measure today's practice", classic: 'Classic daily workout' },
  he: { pace: 'קצב', daily: 'יומי', x3: '3 בשבוע', x1: 'שבועי', custom: 'מותאם אישית', title: 'הקצב שלכם', sub: 'כל כמה זמן כל מיומנות עולה. הדקות נגזרות מזה.', rowDaily: 'כל מיומנות, כל יום · כ־{T} דק׳ ביום', row3: 'כל מיומנות 3 פעמים בשבוע · כ־{T} דק׳, {d} ימים בשבוע', row1: 'כל מיומנות פעם בשבוע · כ־{T} דק׳, {d} ימים בשבוע · כל מיומנות מתקדמת לאט יותר', min: 'לתוצאות הטובות ביותר ב־{course}: לפחות 5 אימונים בשבוע, {m} דקות כל אחד.', all: 'היום מכסה את כל {n} המיומנויות', some: 'היום: {n} מיומנויות · בקצב של {k} השבוע', noInput: 'חברו את הכלי או אפשרו מיקרופון כדי למדוד את האימון של היום', classic: 'האימון היומי הקלאסי' },
};
const timesWord = (k: number, lang: Lang) => (lang === 'he' ? (k === 1 ? 'פעם אחת' : k === 2 ? 'פעמיים' : `${k} פעמים`) : k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`);
/** DA §10's one status line ("Today covers all 7 skills"); under the plan's bar since 2026-12-05. */
const daStatus = (da: DaCardInfo, lang: Lang): string => {
  const tx = DA_TX[lang];
  const n = da.axes.length;
  return da.noInput ? tx.noInput : da.waiting.length === 0 ? fill(tx.all, { n }) : fill(tx.some, { n, k: timesWord(Math.min(7, da.weekly), lang) });
};
/** The pace pill (in the plan card's control row) and, open, its sheet. */
function DaPanel({ da, lang, open, setOpen }: { da: DaCardInfo; lang: Lang; open: boolean; setOpen: (v: boolean) => void }) {
  const tx = DA_TX[lang];
  const name = (l: PaceLabel) => (l === 'daily' ? tx.daily : l === '3x' ? tx.x3 : l === '1x' ? tx.x1 : tx.custom);
  const minLine = fill(tx.min, { course: da.courseName, m: da.minimum.minutes });
  if (!open && !da.below) return null;
  return (
    <div className="wk-da" data-da="1">
      {da.below && !open && (
        <p className="wk-da-min field-hint" dir="auto" data-da-min="1">
          {minLine}
        </p>
      )}
      {open && (
        <div className="wk-da-sheet" role="radiogroup" aria-label={tx.title} data-da-sheet="1">
          <b dir="auto">{tx.title}</b>
          <small dir="auto">{tx.sub}</small>
          {(['daily', '3x', '1x'] as const).map((l) => {
            const p = da.presets[l];
            const line = fill(l === 'daily' ? tx.rowDaily : l === '3x' ? tx.row3 : tx.row1, { T: p.minutes, d: p.sessions });
            return (
              <button key={l} type="button" role="radio" aria-checked={da.pace.label === l} className={`wk-da-row ${da.pace.label === l ? 'on' : ''}`} onClick={() => (da.onPace(l), setOpen(false))} data-da-row={l}>
                <span dir="auto">{name(l)}</span>
                <small dir="auto">{line}</small>
                {l === '1x' && (
                  <small className="field-hint" dir="auto">
                    {minLine}
                  </small>
                )}
              </button>
            );
          })}
          <button type="button" className="link st-tlink" onClick={da.onClassic} data-da-classic="1">
            {tx.classic}
          </button>
        </div>
      )}
    </div>
  );
}

/** Blocks that are not one of the skills (the path's new steps, review, the teacher, the warm-up): the legend names
 *  them after the skills, so "all 7 skills" beside 9 colours reads right. */
const NOT_A_SKILL = new Set(['path', 'warmup', 'mistakes', 'teacher', 'rubato']);

/** SPEC-MULTI-TRACK §2.2 "Today: Jazz leads · shared core 10 min" (the swap gave way to the track chips, §12.1);
 *  the dot is the lead mark, its legend beside it. */
function LeadLine({ lead, lang }: { lead: NonNullable<DaCardInfo['lead']>; lang: Lang }) {
  const he = lang === 'he';
  const n = trackName(lead.track, lang);
  return (
    <div className="trk-lead" data-lead-track={lead.track}>
      <i aria-hidden="true" />
      <span>{he ? `היום: ${n} מוביל` : `Today: ${n} leads`}</span>
      {lead.shared > 0 && (
        <>
          <span aria-hidden="true">·</span>
          <span>{he ? `ליבה משותפת ${lead.shared} דק׳` : `shared core ${lead.shared} min`}</span>
        </>
      )}
      <span className="trk-lg" style={{ margin: 0, width: '100%' }}>
        <span>
          <i className="sw-dot" />
          {he ? 'מוביל היום: מקבל את רוב דקות המסלולים' : 'Leads today: gets most of the track minutes'}
        </span>
      </span>
    </div>
  );
}

/** Owner 2026-12-20: today's length from the minutes chip — presets (the current one marked), a −5 / +5 stepper for other
 *  values (5–180), and "Also make this my daily length" (off: today only, the today-edit slot). Each tap re-splits the
 *  plan at once by the same allocation. The kit sheet. */
const LEN_PRESETS = [15, 20, 30, 45, 60, 90];
function LengthSheet({ lang, minutes, onLength, onClose }: { lang: Lang; minutes: number; onLength: (m: number, keep: boolean) => void; onClose: () => void }) {
  const he = lang === 'he';
  const tx = W[lang];
  const [keep, setKeep] = useState(false);
  const set = (m: number) => onLength(Math.max(LIMITS.minTotal, Math.min(LIMITS.maxTotal, m)), keep);
  return (
    <Sheet lang={lang} onClose={onClose} title={he ? 'כמה זמן היום?' : 'How long today?'} data-wk-len-sheet={minutes} actions={<button type="button" className="btn primary" onClick={onClose} data-wk-len-done="1">{he ? 'סיום' : 'Done'}</button>}>
      <div className="wk-len-presets" role="radiogroup" aria-label={tx.length}>
        {LEN_PRESETS.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={minutes === m} className={minutes === m ? 'on' : ''} onClick={() => set(m)} data-wk-len-preset={m}>
            <bdi dir="ltr">{m}</bdi> {tx.min}
          </button>
        ))}
      </div>
      <div className="wk-len-other" role="group" aria-label={tx.length} dir="ltr">
        <button type="button" className="icon-btn" onClick={() => set(minutes - 5)} disabled={minutes <= LIMITS.minTotal} aria-label={tx.shorter} data-len-step="-1">
          <Icon k="minus" size={14} />
        </button>
        <b dir="auto">
          {minutes} {tx.min}
        </b>
        <button type="button" className="icon-btn" onClick={() => set(minutes + 5)} disabled={minutes >= LIMITS.maxTotal} aria-label={tx.longer} data-len-step="1">
          <Icon k="plus" size={14} />
        </button>
      </div>
      <label className="wk-len-keep" dir="auto">
        <input type="checkbox" checked={keep} onChange={(e) => (setKeep(e.target.checked), e.target.checked && onLength(minutes, true))} data-wk-len-keep="1" />
        <span>{he ? 'גם כאורך היומי שלי' : 'Also make this my daily length'}</span>
      </label>
    </Sheet>
  );
}

function PlanCard({ t, lang, blocks, nextLine, edited, onStart, onReset, leadsTo, subs, extra, focus, focusAreas, onFocus, onLength, reason, focusModes, loadSheet, focusLabel, da, ctx, onCtx, rep, trackChips, onElse }: { rep?: PlanRep | null; trackChips?: TrackChips | null; onElse?: () => void; ctx?: WorkoutCtx; onCtx?: (c: WorkoutCtx) => void; da?: DaCardInfo | null; t: Strings; lang: Lang; blocks: Block[]; nextLine: string | null; edited: boolean; onStart: () => void; onReset: () => void; leadsTo?: string | null; subs?: Partial<Record<string, string>>; extra?: React.ReactNode; focus: string; focusAreas: DomainId[]; onFocus: (f: string) => void; onLength: (m: number, keep: boolean) => void; reason?: { en: string; he: string } | null; focusModes: FocusMode[]; loadSheet?: (which: SheetWhich) => SheetData | null; focusLabel?: string | null }) {
  const tx = W[lang];
  const T = total(blocks);
  const [sel, setSel] = useState<string | null>(null);
  const [focusOpen, setFocusOpen] = useState(false);
  const [paceOpen, setPaceOpen] = useState(false);
  const [legend, setLegend] = useState(false);
  const [ctxOpen, setCtxOpen] = useState(false);
  const [lenOpen, setLenOpen] = useState(false);
  // Polish 2026-12-08 (owner: Today too busy): the length / focus / pace row folds behind one quiet link; it stays open
  // while a focus other than my plan is chosen, so today's choice is always in sight
  const [adjust, setAdjust] = useState(false);
  const [sheet, setSheet] = useState<{ which: SheetWhich; data: SheetData } | null>(null);
  const curSheet = sheetOfFocus(focus);
  // the sheets this course has: a key and an exercise on the piano, the guitar and the bass; a family on the drums
  const [sheets] = useState<SheetWhich[]>(() => (loadSheet ? (focusModes.includes('grooves') ? ['family'] : ['key', 'exercise']) : []));
  const openSheet = (which: SheetWhich) => {
    const data = loadSheet?.(which);
    if (data) setSheet({ which, data });
  };
  const pick = (f: string) => {
    setSheet(null);
    setSel(null);
    setFocusOpen(false);
    onFocus(f);
  };
  const selB = blocks.find((b) => b.id === sel) ?? null;
  const selSub = selB ? subOf(tx, selB.target, leadsTo, subs) : undefined;
  const T1 = T || 1;
  const hasFocus = focusAreas.length + focusModes.length + sheets.length > 0;
  // the current focus by name (the one pill that opens the list)
  const fm = parseFocus(focus);
  const focusName = focus === 'plan' ? tx.myPlan : curSheet ? (focusLabel ?? tx.pick[curSheet]) : fm?.kind === 'mode' ? tx.modeName[fm.mode] : focusAreas.includes(focus as DomainId) ? domainTopic(focus as DomainId, lang) : tx.myPlan;
  const paceName = da ? (da.pace.label === 'daily' ? DA_TX[lang].daily : da.pace.label === '3x' ? DA_TX[lang].x3 : da.pace.label === '1x' ? DA_TX[lang].x1 : DA_TX[lang].custom) : '';
  // the skills first, then what is not a skill (review, the path's new steps …) — so the caption's count matches
  const skillBs = blocks.filter((b) => !NOT_A_SKILL.has(b.target.kind));
  const otherBs = blocks.filter((b) => NOT_A_SKILL.has(b.target.kind));
  const plus = otherBs.length ? ` + ${otherBs.map((b) => blockLabel(t, b.target, lang, b.id)).join(lang === 'he' ? ' ו' : ', ')}` : '';
  const caption = (da ? daStatus(da, lang) : fill(tx.parts, { n: skillBs.length })) + (da?.noInput ? '' : plus);
  const ctxOn = !!ctx && (ctx.nomic || ctx.quiet || ctx.noinst);
  const ctxNames = ctx ? (['nomic', 'quiet', 'noinst'] as const).filter((k) => ctx[k]).map((k) => tx.ctx[k]) : [];
  const legendItem = (b: Block) => (
    <button key={b.id} type="button" className={`wk-split-item ${sel === b.id ? 'on' : ''}`} style={{ ['--hue' as string]: hueOf(b.target) }} onClick={() => setSel(sel === b.id ? null : b.id)} aria-pressed={sel === b.id}>
      <i aria-hidden="true" />
      {blockLabel(t, b.target, lang, b.id)} <bdi dir="ltr">{b.minutes}</bdi>
    </button>
  );
  return (
    <section className="wk-card wk-hero st-plan wk-plan2" aria-label={tx.practiceToday} data-plan-card="1">
      <div className="st-plan-h">
        <span className="st-eyebrow">{tx.practiceToday}</span>
        {/* owner 2026-12-20: the minutes chip opens today's length (presets, a stepper, "also my daily length") */}
        <button type="button" className="wk-min-chip" onClick={() => setLenOpen(true)} aria-label={`${tx.length}: ${T} ${tx.min}`} aria-haspopup="dialog" data-wk-len={T}>
          <Icon k="clock" size={15} />
          <bdi dir="ltr">{T}</bdi> {tx.min}
          <Icon k="down" size={12} className="wk-min-ed" />
        </button>
        {ctx && onCtx && (
          <button type="button" className={`icon-btn wk-ctx-btn ${ctxOn ? 'on' : ''}`} aria-expanded={ctxOpen} aria-label={tx.where} title={tx.where} onClick={() => setCtxOpen((x) => !x)} data-wk-ctx-open="1">
            <Icon k="settings" size={16} />
          </button>
        )}
      </div>
      {trackChips && trackChips.chips.length > 1 && (
        <>
          <div className="trk-chips" role="radiogroup" aria-label={lang === 'he' ? 'מסלולים היום' : 'Tracks today'} data-trk-chips={trackChips.on}>
            {trackChips.chips.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={trackChips.on === c.id} className={trackChips.on === c.id ? 'on' : ''} onClick={() => trackChips.onPick(c.id)} data-trk-chip={c.id}>
                {c.label}
              </button>
            ))}
          </div>
          {trackChips.on !== 'all' && (
            <p className="trk-note" dir="auto" data-trk-note="1">
              {lang === 'he' ? 'להיום בלבד. טכניקה, קריאה ושמיעה נשארות.' : 'Today only. Technique, reading and ear stay in.'}
            </p>
          )}
        </>
      )}
      {/* 2026-12-05 (owner: the heading read only "Review"): one clear line — the length, then what Start opens first */}
      <h2 className="wk-title wk-plan-next" data-plan-head="1">
        <bdi dir="ltr">{T}</bdi> {tx.min}
        {nextLine && (
          <>
            {' · '}
            {tx.first}{' '}
            <span data-plan-next="1">
              <HeText text={nextLine} lang={lang} />
            </span>
          </>
        )}
      </h2>
      {/* one track chosen for today: its chip already names it (mockup 'chipsjazz': no lead line) */}
      {da?.lead && (!trackChips || trackChips.on === 'all') && <LeadLine lead={da.lead} lang={lang} />}
      {ctx && onCtx && (ctxOpen ? <WorkoutCtxChips ctx={ctx} onCtx={onCtx} lang={lang} /> : ctxOn && <p className="wk-ctx-line" dir="auto" data-wk-ctx-line="1">{ctxNames.join(' · ')}</p>)}
      {/* one row of controls: the length (− / +), the focus and the pace — each one small pill, nothing cut */}
      {(adjust || focus !== 'plan') && (
      <div className="wk-ctl-row" data-wk-adjust-row="1">
        {hasFocus && (
          <button type="button" className={`wk-pill wk-ctl-pill ${focus !== 'plan' ? 'on' : ''}`} aria-expanded={focusOpen} onClick={() => (setFocusOpen((x) => !x), setPaceOpen(false))} data-focus-open={focus}>
            <span dir="auto">{focusName}</span> <Icon k="down" size={12} />
          </button>
        )}
        {da && (
          <button type="button" className="wk-pill wk-ctl-pill wk-da-pace" aria-expanded={paceOpen} onClick={() => (setPaceOpen((x) => !x), setFocusOpen(false))} data-da-pace={da.pace.label}>
            <span dir="auto">
              {DA_TX[lang].pace}: {paceName}
            </span>{' '}
            <Icon k="down" size={12} />
          </button>
        )}
      </div>
      )}
      {da && <DaPanel da={da} lang={lang} open={paceOpen} setOpen={setPaceOpen} />}
      {hasFocus && focusOpen && (
        <div className="wk-focus" role="radiogroup" aria-label={tx.focus} data-wk-focus={focus}>
          {(['plan', ...focusAreas] as ('plan' | DomainId)[]).map((f) => (
            <button key={f} type="button" role="radio" aria-checked={focus === f} className={`wk-pill ${focus === f ? 'on' : ''}`} onClick={() => pick(f)} data-focus={f}>
              {f === 'plan' ? tx.myPlan : domainTopic(f, lang)}
            </button>
          ))}
          {focusModes.map((m) => {
            const id = focusIdOf({ kind: 'mode', mode: m });
            return (
              <button key={id} type="button" role="radio" aria-checked={focus === id} className={`wk-pill ${focus === id ? 'on' : ''}`} onClick={() => pick(id)} data-focus={id}>
                {tx.modeName[m]}
              </button>
            );
          })}
          {sheets.map((w) => (
            <button key={w} type="button" role="radio" aria-checked={curSheet === w} aria-haspopup="dialog" className={`wk-pill wk-pill-sheet ${curSheet === w ? 'on' : ''}`} onClick={() => openSheet(w)} data-focus-sheet={w}>
              <span>{curSheet === w && focusLabel ? focusLabel : tx.pick[w]}</span>
            </button>
          ))}
        </div>
      )}
      {sheet && <FocusSheetPanel t={t} lang={lang} which={sheet.which} data={sheet.data} focus={focus} onPick={pick} onClose={() => setSheet(null)} />}
      <div className="wk-split" role="group" aria-label={tx.split}>
        <div className="wk-split-bar">
          {blocks.map((b) => (
            <button key={b.id} type="button" className={`wk-split-seg ${sel === b.id ? 'on' : ''}`} style={{ flexGrow: b.minutes / T1, ['--hue' as string]: hueOf(b.target) }} onClick={() => setSel(sel === b.id ? null : b.id)} aria-pressed={sel === b.id} aria-label={`${blockLabel(t, b.target, lang, b.id)} · ${b.minutes} ${tx.min}`} data-seg={b.target.kind} data-min={b.minutes} />
          ))}
        </div>
        {/* the legend folds under one caption ("Today covers all 7 skills + Review, New on the path"); a tap opens it */}
        <button type="button" className="wk-split-cap" aria-expanded={legend} onClick={() => setLegend((x) => !x)} data-da-status={da ? '1' : undefined} data-split-cap="1">
          <span dir="auto">{caption}</span> <Icon k="down" size={12} />
        </button>
        {legend && (
          <p className="wk-split-legend" dir="auto" data-split-legend="1">
            {skillBs.map(legendItem)}
            {otherBs.length > 0 && <span className="wk-split-sep" aria-hidden="true" />}
            {otherBs.map(legendItem)}
          </p>
        )}
        {selB && (
          <p className="wk-split-why" dir="auto" data-why-of={selB.id}>
            <WhyChip target={selB.target} lang={lang} />
            <span>{selSub ?? blockLabel(t, selB.target, lang, selB.id)}</span>
          </p>
        )}
        {!selB && reason && focus === 'plan' && (
          <p className="wk-reason" dir="auto" data-wk-reason="1">
            <BidiText text={reason[lang]} />
          </p>
        )}
      </div>
      {rep && (
        <div className="wk-rep" data-wk-rep={rep.item ? 'set' : 'ask'}>
          <button type="button" className="wk-rep-tx" onClick={rep.onOpen} data-wk-rep-open="1">
            <b dir="auto">{rep.label}</b>
            {rep.item ? (
              <small dir="auto">
                {rep.item.map((x, i) => (
                  <span key={i}>
                    {i > 0 && ' · '}
                    <bdi>{x}</bdi>
                  </span>
                ))}
              </small>
            ) : (
              <small className="ask" dir="auto">
                <span>{lang === 'he' ? 'בחרו מה לנגן' : 'Choose what to play'}</span>
                <Icon k="fwd" size={14} />
              </small>
            )}
          </button>
          {rep.item && rep.onChange && (
            <button type="button" className="wk-rep-chg" onClick={rep.onChange} data-wk-rep-change="1">
              {lang === 'he' ? 'להחליף' : 'Change'}
            </button>
          )}
          <span className="wk-rep-min">
            {rep.minutes} {tx.min}
          </span>
        </div>
      )}
      {extra}
      <button className="btn primary wk-start st-cta" data-continue="1" onClick={onStart}>
        <Icon k="play" size={18} />
        <span>{fill(tx.startN, { m: T })}</span>
      </button>
      {onElse && (
        <button type="button" className="wk-else" onClick={onElse} data-wk-else="1">
          <span>{lang === 'he' ? 'לתרגל משהו אחר' : 'Practise something else'}</span>
          <Icon k="fwd" size={16} />
        </button>
      )}
      {lenOpen && <LengthSheet lang={lang} minutes={T} onLength={onLength} onClose={() => setLenOpen(false)} />}
      <div className="wk-plan-foot">
        {edited && (
          <button className="link wk-edited st-tlink" onClick={onReset}>
            {tx.edited} · {tx.reset}
          </button>
        )}
        <button type="button" className="link st-tlink wk-adjust-link" aria-expanded={adjust || focus !== 'plan'} onClick={() => (setAdjust((x) => !x), setFocusOpen(false), setPaceOpen(false))} data-wk-adjust="1">
          {tx.adjust}
        </button>
      </div>
    </section>
  );
}

/**
 * §12: the compact sheet behind "Key…", "Exercise…" (piano, guitar, bass) and "Family…" (drums). Keys: the 12 keys of
 * each row group the matrix has open; exercises: the rungs by role, as on the key page; each marked new / working /
 * closed / due. A tap sets today's focus.
 */
function FocusSheetPanel({ lang, which, data, focus, onPick, onClose }: { t: Strings; lang: Lang; which: SheetWhich; data: SheetData; focus: string; onPick: (f: string) => void; onClose: () => void }) {
  const tx = W[lang];
  const closeRef = useRef<HTMLButtonElement>(null);
  const cur = parseFocus(focus);
  const groups = data.kind === 'matrix' ? data.data.groups : [];
  const [group, setGroup] = useState<'major' | 'minor'>(() => (cur?.kind === 'key' && groups.includes(cur.group) ? cur.group : groups[0] ?? 'major'));
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => !isTypingTarget(e) && e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // owner 2026-12-18: a cell with no takes (state 'new') carries no word at all
  const mark = (s: CellState) =>
    s === 'new' ? null : (
      <small className={`wk-sh-st st-${s}`} data-state={s}>
        {tx.state[s]}
      </small>
    );
  let body: React.ReactNode = null;
  if (data.kind === 'families') {
    body = data.families.length ? (
      <ul className="wk-sh-list">
        {data.families.map((f) => {
          const id = focusIdOf({ kind: 'family', family: f.id });
          return (
            <li key={f.id}>
              <button type="button" className={`wk-sh-row ${focus === id ? 'on' : ''}`} aria-pressed={focus === id} onClick={() => onPick(id)} data-sheet-family={f.id}>
                <span dir="auto">{f.title[lang]}</span>
                {mark(f.state)}
              </button>
            </li>
          );
        })}
      </ul>
    ) : null;
  } else if (which === 'key') {
    const keys = data.data.keys.filter((k) => k.group === group);
    body = (
      <>
        {groups.length > 1 && (
          <div className="wk-sh-groups" role="radiogroup" aria-label={tx.sheet.key}>
            {groups.map((g) => (
              <button key={g} type="button" role="radio" aria-checked={group === g} className={`wk-pill ${group === g ? 'on' : ''}`} onClick={() => setGroup(g)} data-sheet-group={g}>
                {tx.group[g]}
              </button>
            ))}
          </div>
        )}
        {keys.length > 0 && (
          <div className="wk-sh-keys">
            {keys.map((k) => {
              const id = focusIdOf({ kind: 'key', root: k.root, group: k.group });
              return (
                <button key={id} type="button" className={`wk-sh-key ${focus === id ? 'on' : ''}`} aria-pressed={focus === id} aria-label={`${keyName(k.root, k.group === 'minor')} ${tx.group[k.group]}${k.state === 'new' ? '' : ` · ${tx.state[k.state]}`}`} onClick={() => onPick(id)} data-sheet-key={k.root}>
                  <b dir="ltr">{keyName(k.root, k.group === 'minor')}</b>
                  {mark(k.state)}
                </button>
              );
            })}
          </div>
        )}
      </>
    );
    if (!keys.length) body = null;
  } else {
    // the exercises by role, as on the key page (the minor rows' after the major ones)
    const rows: { head: string; rungs: FocusSheet['rungs'] }[] = [];
    for (const r of data.data.rungs) {
      const head = `${r.group === 'minor' ? `${tx.minorRow} · ` : ''}${ROLE_NAME[r.role][lang]}`;
      const last = rows[rows.length - 1];
      if (last?.head === head) last.rungs.push(r);
      else rows.push({ head, rungs: [r] });
    }
    const curRung = cur?.kind === 'rung' ? focusIdOf(cur) : null;
    body = rows.length ? (
      <div className="wk-sh-rows">
        {rows.map((row) => (
          <section key={row.head} className="wk-sh-role">
            <h4 dir="auto">{row.head}</h4>
            <ul className="wk-sh-list">
              {row.rungs.map((r) => {
                const id = focusIdOf({ kind: 'rung', rung: r.rung, group: r.group });
                return (
                  <li key={id}>
                    <button type="button" className={`wk-sh-row ${curRung === id ? 'on' : ''}`} aria-pressed={curRung === id} onClick={() => onPick(id)} data-sheet-rung={r.rung}>
                      <span dir="auto">{r.title[lang]}</span>
                      {mark(r.state)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    ) : null;
  }
  return (
    <div className="wk-sh-back" onClick={(e) => e.target === e.currentTarget && onClose()} data-focus-sheet-open={which}>
      <section className="wk-sh" role="dialog" aria-modal="true" aria-label={tx.sheet[which]}>
        <header className="wk-sh-h">
          <h3 dir="auto">{tx.sheet[which]}</h3>
          <button ref={closeRef} type="button" className="icon-btn" onClick={onClose} aria-label={tx.close}>
            <Icon k="close" size={18} />
          </button>
        </header>
        {body ?? <p className="field-hint">{tx.sheetEmpty}</p>}
      </section>
    </div>
  );
}

/**
 * The Today hero (redesign 2026-11): "Today's workout", the blocks as numbered steps (done / now / next)
 * with their minutes, a thin bar of time used, and one lemon button "Continue · <step>". Toni is not on it every day.
 */
function StudioWorkoutCard({ t, lang, blocks, run, nextLine, edited, onStart, onReset, leadsTo, subs, active, leftMin, at, extra }: { extra?: React.ReactNode; t: Strings; lang: Lang; blocks: Block[]; run: WorkoutRun | null; nextLine: string | null; edited: boolean; onStart: () => void; onReset: () => void; leadsTo?: string | null; subs?: Partial<Record<string, string>>; active: boolean; leftMin: number; at: number }) {
  const tx = W[lang];
  const sx = studioText(lang);
  const T = total(blocks);
  const finished = !!run?.finished;
  const cur = finished ? -1 : Math.max(0, at);
  const usedPct = finished ? 100 : T ? Math.round((100 * Math.max(0, T - leftMin)) / T) : 0;
  const curLabel = cur >= 0 && blocks[cur] ? blockLabel(t, blocks[cur].target, lang, blocks[cur].id) : '';
  return (
    <section className="wk-card wk-hero st-plan" aria-label={tx.title}>
      <div className="st-plan-h">
        <span className="st-eyebrow">{sx.todayWorkout}</span>
        <span className="st-chip" dir="auto">
          <Icon k="clock" size={14} />
          {active ? fill(tx.left, { m: leftMin }) : `${T} ${sx.min}`}
        </span>
      </div>
      <h2 className="wk-title">
        <HeText text={nextLine ?? tx.title} lang={lang} />
      </h2>
      <ol className="st-steps">
        {blocks.map((b, i) => {
          const state = finished || i < cur ? 'done' : i === cur ? 'cur' : '';
          const sub = subOf(tx, b.target, leadsTo, subs);
          return (
            <li key={b.id} className={state} data-step-state={state || 'next'} data-block-kind={b.target.kind}>
              <span className="st-sn" aria-hidden="true">
                {state === 'done' ? <Icon k="check" size={14} /> : i + 1}
              </span>
              <span className="st-st">
                <span className="st-st-h">
                  <b dir="auto">{blockLabel(t, b.target, lang, b.id)}</b>
                  <WhyChip target={b.target} lang={lang} />
                </span>
                {sub && (
                  <small dir="auto" data-leads-to={b.target.kind === 'strengthen' && leadsTo ? '1' : undefined}>
                    {sub}
                  </small>
                )}
              </span>
              <span className="st-min" dir="ltr">
                {sfill(sx.minShort, { m: b.minutes })}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="st-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={usedPct} aria-label={tx.title}>
        <i style={{ width: `${usedPct}%` }} />
      </div>
      {extra}
      <button className="btn primary wk-start st-cta" data-continue="1" onClick={onStart}>
        <Icon k="play" size={18} />
        <span>{curLabel ? `${active ? sx.cont : sx.start} · ${curLabel}` : active ? sx.cont : sx.start}</span>
      </button>
      {edited && (
        <button className="link wk-edited st-tlink" onClick={onReset}>
          {tx.edited} · {tx.reset}
        </button>
      )}
    </section>
  );
}

/**
 * A block's own sub-line for the hand-over line "Next: <area> — <sub-area>": the sub-area a technique segment trains, the
 * topic an Ear segment asks, the piece a Repertoire block plays. Null when the block has none (its area name stands alone).
 */
export function blockSubName(b: BlockTarget, lang: Lang, pieceName?: (id: string) => string | null | undefined): string | null {
  if (b.kind === 'topic') return TOPIC_GEN[b.topic]?.title[lang] ?? null;
  if (b.kind === 'rung' && b.cells?.length) {
    const sub = subAreaOf(b.cells[0].split(':').slice(2).join(':'));
    return sub ? SUB_AREA[sub].name[lang] : null;
  }
  if (b.kind === 'improv' && b.piece) return pieceName?.(b.piece) ?? null;
  if (b.kind === 'game' && b.game === 'rep-review' && b.piece) return pieceName?.(b.piece) ?? null;
  return null;
}

/**
 * §5 / W20: between two blocks — the finished block's one-line summary, the time left in the workout, and the next
 * block starting on its own after the shared hand-over countdown (handoff.tsx: Toni says "Next: area — sub-area";
 * touching the screen pauses it, Stay stops it, Go now starts the block); +2 min · End.
 */
function BetweenBlocks({ t, lang, run, onNext, onMore, onEnd, pieceName }: { t: Strings; lang: Lang; run: WorkoutRun; onNext: () => void; onMore: () => void; onEnd: () => void; pieceName?: (id: string) => string | null | undefined }) {
  const tx = W[lang];
  const done = run.blocks.find((b) => b.id === run.between);
  const next = run.blocks[run.at];
  const [paused, setPaused] = useState(false);
  if (!done || !next) return null;
  const sum = blockSummary(run, done.id);
  return (
    <main className="wk-run wk-between" style={{ ['--hue' as string]: hueOf(next.target) }} onPointerDown={(e) => !(e.target as HTMLElement).closest('.wk-handoff') && setPaused(true)} data-between={done.id}>
      <BlockBar blocks={run.blocks} run={run} />
      <h1>
        <Icon k="check" size={18} /> {fill(tx.blockOver, { b: blockLabel(t, done.target, lang, done.id) })}
      </h1>
      <p className="wk-sum" dir="auto" data-block-summary="1">
        {sum.items ? fill(tx.sumLine, { m: sum.minutes, n: sum.items, r: sum.right }) : fill(tx.sumMin, { m: sum.minutes })}
      </p>
      <p className="field-hint" dir="auto" data-run-left="1">
        {fill(tx.runLeft, { m: Math.ceil(runLeftMs(run) / 60000) })}
      </p>
      <Handoff lang={lang} area={blockLabel(t, next.target, lang, next.id)} sub={blockSubName(next.target, lang, pieceName)} paused={paused} onGo={onNext} />
      <div className="wk-run-actions">
        <button className="btn small ghost" onClick={onMore} data-more="1">
          {tx.more}
        </button>
        <button className="btn small ghost" onClick={onEnd}>
          {tx.end}
        </button>
      </div>
    </main>
  );
}

/** §5: "How was it?" — one tap, the chosen chip stays marked (tomorrow's session follows it: W11). */
function FeedbackChips({ lang, onFeedback }: { lang: Lang; onFeedback: (f: 'easy' | 'right' | 'hard' | 'long') => void }) {
  const tx = W[lang];
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="wk-howwas">
      <h2>{tx.howWas}</h2>
      <div className="intake-chips" role="radiogroup" aria-label={tx.howWas}>
        {(['easy', 'right', 'hard', 'long'] as const).map((f) => (
          <button key={f} type="button" role="radio" aria-checked={picked === f} className={`chip ${picked === f ? 'on' : ''}`} onClick={() => (setPicked(f), onFeedback(f))} data-feedback={f}>
            {tx.fb[f]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The run screen for blocks that are not lessons (practice timer, game, vocal), between blocks, and the finish summary. */
export function WorkoutRunScreen({ t, lang, run, onGo, onBlockDone, onSkip, onEnd, onFeedback, listen, subs, onNext, onMore, endCard, end, onPlusFive, onFinish, resumable, pieceName }: { /** A piece's name for the hand-over line ("Next: Repertoire — <piece>"). */ pieceName?: (id: string) => string | null | undefined; /** Owner 2026-11-25: the block's run was stopped earlier today — Go continues it where it stopped. */ resumable?: boolean; /** SPEC-PRACTICE-SESSION §5: the end screen's content and actions (engine/sessionReward.ts, engine/momentum.ts). */ end?: Omit<WorkoutDebriefProps, 'lang' | 'feedback'>; /** §4: "Keep going? +5 min" taken: one more block of the most needed area. */ onPlusFive?: (block: string) => void; /** §4: the offer declined — on to the end screen. */ onFinish?: () => void; /** SPEC-STYLE-FOCUS §9.1: a card at the end of the session (the style taster), never inside an exercise. */ endCard?: React.ReactNode; /** §5: the countdown ran out or Next now (the next block starts). */ onNext?: () => void; /** §5: "+2 min" on the block that just ended. */ onMore?: () => void; /** A block kind's own line today (the key of the week …). */ subs?: Partial<Record<string, string>>; t: Strings; lang: Lang; run: WorkoutRun; onGo: () => void; onBlockDone: (ms: number, note?: string) => void; onSkip: () => void; onEnd: () => void; onFeedback: (f: 'easy' | 'right' | 'hard' | 'long') => void; /** The four-slot session's Recordings card (practiceMethod.ts listenCard). */ listen?: ListenCard }) {
  const tx = W[lang];
  const b = run.blocks[run.at];
  const [t0] = useState(() => performance.now());
  const [now, setNow] = useState(() => performance.now());
  const [bpm, setBpm] = useState(80);
  const [metro, setMetro] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 500);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (!metro) return;
    // the one click engine (timeline.ts clickRun): the bar's first beat accented, a slow beat's half-beat sounding; ten
    // minutes of beats scheduled on the audio clock at once (a timer per click drifted with the page's load)
    const beat = 60 / bpm;
    const ctl = new AbortController();
    void piano.play(clickRun({ beat, perBar: 4, through: Math.min(2000, Math.ceil(600 / beat)), midi: 76, take: [0.6, 0.45] }), 600, ctl.signal).catch(() => {});
    return () => ctl.abort();
  }, [metro, bpm]);
  // SPEC-PRACTICE-SESSION §4: the last block ran out on its own — "Keep going? +5 min" once, before the end screen
  if (run.finished && plusFiveOffer(run) && onPlusFive && onFinish) {
    const last = run.blocks.find((x) => x.id === run.between);
    const sum = last ? blockSummary(run, last.id) : null;
    const added = plusFive(run).blocks;
    const nextB = added[added.length - 1];
    return (
      <main className="wk-run wk-between wk-plus5" data-plus5-offer="1">
        <BlockBar blocks={run.blocks} run={run} />
        {last && (
          <h1>
            <Icon k="check" size={18} /> {fill(tx.blockOver, { b: blockLabel(t, last.target, lang, last.id) })}
          </h1>
        )}
        {sum && (
          <p className="wk-sum" dir="auto">
            {sum.items ? fill(tx.sumLine, { m: sum.minutes, n: sum.items, r: sum.right }) : fill(tx.sumMin, { m: sum.minutes })}
          </p>
        )}
        <h2>{tx.plusQ}</h2>
        {nextB && (
          <p className="field-hint" dir="auto">
            {fill(tx.plusSub, { b: blockLabel(t, nextB.target, lang, nextB.id) })}
          </p>
        )}
        <button className="btn primary" onClick={() => onPlusFive(nextB?.id ?? '')} data-plus5="1">
          <Icon k="play" /> {tx.plusYes}
        </button>
        <div className="wk-run-actions">
          <button className="btn small ghost" onClick={onFinish} data-plus5-no="1">
            {tx.plusNo}
          </button>
        </div>
      </main>
    );
  }
  if (run.finished || !b) {
    if (!end) return null;
    // §5: the end screen (also after "End" early); "How was it?" and the style card sit in its feedback slot
    return (
      <WorkoutDebrief
        lang={lang}
        {...end}
        feedback={
          <>
            <FeedbackChips lang={lang} onFeedback={onFeedback} />
            {endCard}
          </>
        }
      />
    );
  }
  if (run.between && onNext && onMore) return <BetweenBlocks key={run.between} t={t} lang={lang} run={run} onNext={onNext} onMore={onMore} onEnd={onEnd} pieceName={pieceName} />;
  const leftMs = Math.max(0, blockLeftMs(run) - (b.target.kind === 'practice' ? now - t0 : 0));
  const mm = Math.floor(leftMs / 60000);
  const ss = Math.floor((leftMs % 60000) / 1000);
  return (
    <main className="wk-run" style={{ ['--hue' as string]: hueOf(b.target) }}>
      <BlockBar blocks={run.blocks} run={run} />
      <h1>{blockLabel(t, b.target, lang, b.id)}</h1>
      {(subs?.[b.target.kind] || whyOf(b.target)) && (
        <p className="wk-run-sub" dir="auto">
          <WhyChip target={b.target} lang={lang} />
          {subs?.[b.target.kind] && <span>{subs[b.target.kind]}</span>}
        </p>
      )}
      <p className="wk-timer" dir="ltr">
        {mm}:{String(ss).padStart(2, '0')}
      </p>
      {b.target.kind === 'practice' ? (
        <>
          {b.id.startsWith('listen-') && listen ? (
            <div className="wk-listen" data-listen-card={listen.concept ?? 'any'}>
              <p className="field-hint">
                <b>{lang === 'he' ? 'להקשיב: ' : 'Put on: '}</b>
                {listen.who[lang]}
              </p>
              <ol className="field-hint">
                {listen.prompts.map((q, i) => (
                  <li key={i}>{q[lang]}</li>
                ))}
              </ol>
            </div>
          ) : (
            <p className="field-hint">{tx.practiceHint}</p>
          )}
          {!b.id.startsWith('listen-') && (
            <>
          <label className="toggle-row">
            <input type="checkbox" checked={metro} onChange={(e) => setMetro(e.target.checked)} />
            <span>
              {tx.metronome} <b dir="ltr">♩ = {bpm}</b>
            </span>
          </label>
          <input type="range" min={40} max={200} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} aria-label={tx.metronome} />
            </>
          )}
          <textarea className="wk-note" placeholder={tx.note} value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
          <button className="btn primary" onClick={() => onBlockDone(now - t0, note.trim() || undefined)}>
            ✓ {tx.blockDone}
          </button>
        </>
      ) : (
        <button className="btn primary" onClick={onGo} data-wk-go={resumable ? 'resume' : 'go'}>
          <Icon k="play" /> {resumable ? (lang === 'he' ? 'להמשיך מאיפה שעצרתם' : 'Continue where you stopped') : tx.go}
        </button>
      )}
      <div className="wk-run-actions">
        <button className="btn small ghost" onClick={onSkip}>
          ⇥ {tx.skipBlock}
        </button>
        <button className="btn small ghost" onClick={onEnd}>
          {tx.end}
        </button>
      </div>
    </main>
  );
}

export const workoutText = W;
