// The promotion round's screens (docs/SPEC-SKILLS-FIX.md §1.4, §1.5, §1.9; chunk K7), in the new design language:
//   • RoundBriefCard — the TaskBrief round variant: "Level 3 check · Technique", one compact line (the protocol), Start
//     (the take card) and a small Later. Start waits for a tap, or a MIDI note after BRIEF_ARM_MS (brief-before-task).
//   • RoundScreen — the brief and the round's end as one screen (fits one phone screen, no scroll).
//   • RoundEndRow — the module end screen's quiet row ("Level 3 check · Harmony · 3 min", one small Start).
//   • RoundNextNote — Check now's one line when no cold round can be drawn now: it opens the next session (owner 2026-12-20).
// The area name renders only through AxisName (English in every locale, SM D10); every level word through LevelText.

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { CourseId } from '../engine/courses';
import type { Drill } from '../engine/drills/types';
import type { RoundRecord, RoundStatus } from '../engine/promotion';
import type { RoundCand } from '../engine/roundPlan';
import { runStep, type RoundBriefKey, type RoundRun, type RunStep } from '../engine/roundRun';
import { roundMiss, roundMissLines } from '../engine/roundMiss';
import { MissLines } from './MissText';
import type { RoundTakeStep } from './Drills';
import { AxisName, axisNameText } from './AxisName';
import { LevelText } from './LevelText';
import { lw } from '../engine/levelLabel';
import { TakeButton } from './kit';
import { BRIEF_ARM_MS } from './TaskBrief';
import { useAnyNote } from './anyNote';
import { Icon } from './icons';
import { ExitLevelUp } from './session/ExitLevelUp';
import { RetryOnlyLine } from './SkillMap';
import { titleHead } from '../engine/drills/coach';

type Lang = 'en' | 'he';

/** The extra line under the protocol line: the learner's pick leads the round, or By key leaves its key for it. */
export type RoundNote = { k: 'counts' } | { k: 'otherKeys'; key: string } | null;

export function RoundTitle({ course, area, t, lang }: { course: CourseId; area: string; t: number; lang: Lang }) {
  return (
    <>
      <LevelText k="roundBrief" lang={lang} vars={{ n: t }} /> · <AxisName course={course} axis={area} />
    </>
  );
}

/** The round variant of the task brief (§1.4 step 1). */
export function RoundBriefCard({ cand, line, note, lang, onStart, onLater }: { cand: RoundCand; line: RoundBriefKey; note?: RoundNote; lang: Lang; onStart: () => void; onLater: () => void }) {
  // brief-before-task: the count-in waits for Start, or a note on MIDI once the card has been readable for BRIEF_ARM_MS
  useAnyNote(true, () => onStart(), BRIEF_ARM_MS);
  return (
    <div className="task-brief round-brief" data-round-brief={cand.area} data-round-kind={cand.kind} data-round-tier={cand.t} role="note">
      <p className="tb-what">
        <RoundTitle course={cand.course} area={cand.area} t={cand.t} lang={lang} />
      </p>
      <p className="tb-how">
        <LevelText k={line} lang={lang} vars={{ m: Math.max(1, cand.items.length) }} />
      </p>
      {cand.nextWait ? (
        <p className="tb-why" data-round-next={cand.nextWait}>
          <LevelText k="roundNextTry" lang={lang} vars={{ k: cand.nextWait }} />
        </p>
      ) : null}
      {note && (
        <p className="tb-why" data-round-note={note.k}>
          {note.k === 'counts' ? <LevelText k="roundCounts" lang={lang} vars={{ n: cand.t }} /> : <LevelText k="roundOtherKeys" lang={lang} vars={{ key: note.key }} />}
        </p>
      )}
      <div className="round-act">
        <TakeButton block state={{ k: 'ready' }} lang={lang} label={lw('roundStart', lang)} onClick={onStart} data-round-start="1" />
        <button type="button" className="btn ghost small round-later" onClick={onLater} data-round-later="1">
          {lw('roundLater', lang)}
        </button>
      </div>
    </div>
  );
}

/** A failed round's one line (never a bare not-yet): the step that missed, measured against its target, when the check
 *  comes back and what to practise meanwhile (roundMiss.ts, built from the round record). */
export function RoundMissLine({ cand, record, retryIn, lang }: { cand: RoundCand; record: Pick<RoundRecord, 'takes'> | null; retryIn: number | null; lang: Lang }) {
  const lines = roundMissLines(roundMiss(record, cand, retryIn), lang, axisNameText(cand.course, cand.area));
  return (
    <p className="tb-how round-miss" data-round-miss={cand.area}>
      <MissLines lines={lines} lang={lang} />
    </p>
  );
}

/** The round's end (§1.4 step 5): the confirmed level, the failed round's one line, or stopped; one Continue. */
export function RoundEndCard({ cand, status, lang, onContinue, line, record, retryIn }: { cand: RoundCand; status: RoundStatus | null; lang: Lang; onContinue: () => void; /** What the round measured against the target (Sight-reading / By ear: FreshRound's result line). */ line?: ReactNode; /** The round's record (its takes carry what each missed measured) and the retry wait: the failed round's one line. */ record?: Pick<RoundRecord, 'takes'> | null; retryIn?: number | null }) {
  const passed = status === 'passed';
  return (
    <div className={`task-brief round-brief round-end ${passed ? 'is-pass' : ''}`} data-round-end={status ?? 'none'} role="status">
      <p className="tb-what">
        {passed ? <Icon k="check" size={18} /> : null}
        {passed ? <LevelText k="roundPassed" lang={lang} vars={{ n: cand.t }} /> : <RoundTitle course={cand.course} area={cand.area} t={cand.t} lang={lang} />}
        {passed ? (
          <>
            {' · '}
            <AxisName course={cand.course} axis={cand.area} />
          </>
        ) : null}
      </p>
      {line ? (
        <div className="tb-how round-end-line">{line}</div>
      ) : (
        !passed &&
        (status === 'failed' ? (
          <>
            <RoundMissLine cand={cand} record={record ?? null} retryIn={retryIn ?? null} lang={lang} />
            {/* owner 2026-12-20: the retry tests only what missed; the clean ones stay passed */}
            {record && <RetryOnlyEnd cand={cand} record={record} lang={lang} />}
          </>
        ) : (
          <p className="tb-how">
            <LevelText k="roundStopped" lang={lang} />
          </p>
        ))
      )}
      <div className="round-act">
        <button type="button" className="btn primary" onClick={onContinue} data-round-continue="1" autoFocus>
          {lw('roundContinue', lang)}
        </button>
      </div>
    </div>
  );
}

/** Owner 2026-12-20: a failed round's end names what the retry tests (the takes that were not clean, and served items never
 *  played), when some take stays passed; nothing when no take was clean or the failed round was itself a retry (the next
 *  round is then a whole one). */
function RetryOnlyEnd({ cand, record, lang }: { cand: RoundCand; record: Pick<RoundRecord, 'takes'> & Partial<Pick<RoundRecord, 'kept'>>; lang: Lang }) {
  // default 2026-12-20: kept takes hold for one retry — a failed retry is followed by a whole fresh round (nothing to name)
  if (cand.kept) return null;
  const all = [...(record.kept ?? []), ...record.takes];
  if (!all.some((x) => x.verdict === 'clean')) return null;
  const ok = new Set(all.filter((x) => x.verdict === 'clean').map((x) => x.exerciseId));
  const names: string[] = [];
  for (const it of [...cand.items, ...cand.spares]) {
    if (it.kind !== 'drill' && it.kind !== 'fresh') continue;
    const id = it.kind === 'drill' ? it.exerciseId : it.drill.itemId;
    const played = all.some((x) => x.exerciseId === id);
    if (ok.has(id) || (!played && !cand.items.includes(it))) continue;
    names.push(titleHead(it.drill.title[lang]));
  }
  return names.length ? <RetryOnlyLine names={names} lang={lang} /> : null;
}

/** The brief or the end as one screen over the app (the take screen in between is the normal one). */
export function RoundScreen({ children, lang }: { children: ReactNode; lang: Lang }) {
  return (
    <div className="round-screen" dir={lang === 'he' ? 'rtl' : 'ltr'} data-round-screen="1">
      <div className="round-screen-in">{children}</div>
    </div>
  );
}

/** §1.5 rule 3: the module end screen's row (only when the deferred area had no take this session). */
export function RoundEndRow({ course, area, t, minutes, lang, onStart }: { course: CourseId; area: string; t: number; minutes: number; lang: Lang; onStart: () => void }) {
  const label = `${lw('roundBrief', lang, { n: t })} · ${axisNameText(course, area)}`;
  return (
    <div className="round-end-row" data-round-end-row={area}>
      <span className="round-end-row-tx">
        {/* two lines: what (the check and the area, kept whole), then the minutes; never a line that starts with "·" */}
        <span className="round-end-row-what">
          <LevelText k="roundBrief" lang={lang} vars={{ n: t }} /> · <AxisName course={course} axis={area} />
        </span>
        <span className="round-end-row-min">
          <LevelText k="roundMin" lang={lang} vars={{ m: minutes }} />
        </span>
      </span>
      <button type="button" className="btn primary small" onClick={onStart} aria-label={label} data-round-end-start="1">
        {lw('roundStart', lang)}
      </button>
    </div>
  );
}

/** §1.5 rule 7: Check now when no round can be drawn now (too few items rested 2 h): the round is folded into the next
 *  session as its first takes (owner 2026-12-20). */
export function RoundNextNote({ lang }: { lang: Lang }) {
  return (
    <p className="round-next-note" role="status" data-round-next-session="1">
      <LevelText k="roundNextSession" lang={lang} />
    </p>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// The host's view: brief → the round's takes (the normal take screen, one take per step) → end

/** What the host holds (App): the run, the step counter (a new take screen per step) and the brief's extra line. */
export interface RoundHostLike {
  run: RoundRun;
  step: number;
  note: RoundNote;
}

/** The take screen's step for one runner step (null: not a step the take screen plays). */
export function roundTakeStep(st: RunStep, lang: Lang, h: { onTook: RoundTakeStep['onTake']; onNext: () => void }, cand?: Pick<RoundCand, 'folded' | 't'>): { step: RoundTakeStep; drill: Drill } | null {
  if (st.kind !== 'warm' && st.kind !== 'take' && st.kind !== 'lead-in') return null;
  const it = st.item;
  if (it.kind !== 'drill' && it.kind !== 'fresh') return null;
  const labelIn = (l: Lang) => (st.kind === 'warm' ? lw('roundWarm', l) : st.kind === 'lead-in' ? lw('roundLeadIn', l) : lw('roundTake', l, { n: st.n, m: st.of }));
  const d = it.drill;
  // a fresh item's take already carries its round title ("Level 3 check · 1 of 2", progressView freshRoundDrills)
  const own = it.kind === 'fresh' && st.kind === 'take';
  // the run header: the step ("Check 2 of 3") as the title, the exercise as its subtitle
  const drill: Drill = own ? d : { ...d, title: { en: `${labelIn('en')} · ${d.title.en}`, he: `${labelIn('he')} · ${d.title.he}` } };
  // K6: Sight-reading and By ear keep no record: their salted takes are the round (no rid on the take)
  const opts = st.kind === 'lead-in' || it.kind === 'fresh' ? {} : st.opts;
  const bpm = st.kind === 'lead-in' ? null : st.bpm;
  // owner 2026-12-20: a folded round (the session's first cold takes, no brief screen) says so on its take's brief
  const note = cand?.folded ? { en: lw('roundFolded', 'en', { n: cand.t }), he: lw('roundFolded', 'he', { n: cand.t }) } : undefined;
  return { drill, step: { kind: st.kind, bpm, opts, label: own ? '' : labelIn(lang), onTake: h.onTook, onNext: h.onNext, ...(note ? { note } : {}) } };
}

export function RoundHostView({ host, lang, drills, external, onStart, onLater, onTook, onNext, onDone, endLine, endExtra, retryIn }: { retryIn?: number | null; host: RoundHostLike; lang: Lang; drills: (step: RoundTakeStep, d: Drill) => ReactNode; /** Ear's SPRT round: the module's own item screen for the `external` step. */ external?: (run: RoundRun) => ReactNode; onStart: () => void; onLater: () => void; onTook: RoundTakeStep['onTake']; onNext: () => void; onDone: () => void; endLine?: ReactNode; /** Over the end card (a passed round's level moment). */ endExtra?: ReactNode }) {
  const run = host.run;
  // the step on screen is fixed per step counter: the runner moves on at the take (its record is written at once) while
  // the take screen still says its one line
  const brief = run.phase === 'brief';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const shown = useMemo(() => runStep(run), [host.step, run.rid, brief]);
  if (brief && shown.kind === 'brief')
    return (
      <RoundScreen lang={lang}>
        <RoundBriefCard cand={run.cand} line={shown.line} note={host.note} lang={lang} onStart={onStart} onLater={onLater} />
      </RoundScreen>
    );
  if (run.phase === 'later') return null;
  if (shown.kind === 'external' && run.phase === 'running')
    return (
      <div className="round-run" data-round-run={run.cand.area} data-round-step="external">
        {external?.(run)}
      </div>
    );
  const ts = roundTakeStep(shown, lang, { onTook, onNext }, run.cand);
  if (ts)
    return (
      <div className="round-run" data-round-run={run.cand.area} data-round-step={shown.kind}>
        {drills(ts.step, ts.drill)}
      </div>
    );
  return (
    <RoundScreen lang={lang}>
      <RoundEndCard cand={run.cand} status={run.status} lang={lang} onContinue={onDone} line={run.status === 'passed' || run.status === 'failed' ? endLine : undefined} record={run.record} retryIn={retryIn ?? null} />
      {endExtra}
      {/* a passed round raises its level here: the shared session-end moment (Ear hosts its own, App.tsx earEnd) */}
      {run.status === 'passed' && run.cand.kind !== 'ear-sprt' && <ExitLevelUp lang={lang} course={run.cand.course} />}
    </RoundScreen>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// §1.5 rule 3: the end row on the module end screens (SessionEnd, the drill summary), through one context

export interface RoundEndRowApi {
  row: () => { area: string; t: number; minutes: number } | null;
  start: (area: string) => void;
}
export const RoundEndRowContext = createContext<RoundEndRowApi | null>(null);

/** The end row where a module's end screen has room for it (nothing without a deferred, untouched area). */
export function RoundEndRowSlot({ course, lang }: { course: CourseId; lang: Lang }) {
  const api = useContext(RoundEndRowContext);
  const [row] = useState(() => api?.row() ?? null);
  if (!api || !row) return null;
  return <RoundEndRow course={course} area={row.area} t={row.t} minutes={row.minutes} lang={lang} onStart={() => api.start(row.area)} />;
}
