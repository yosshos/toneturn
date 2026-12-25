// The voice course's level test on the ONE level-test engine (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4 §2.1, §12): the
// registry's voice units (testUnits('voice'): the voice areas, steps = the vocal levels one take can judge in this
// range), the same bracket, seeds, agreement, sittings and scopes as every course (engine/levelTest/run.ts). Each probe
// is sung in the real exercise screen (count-in, click and now-cue included); the screen only hands its score back.
// The state is saved before every probe (a reload shows the same probe).

import { countNoun } from '../engine/plural';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { VoiceRange } from '../engine/vocal';
import { savedVoiceStart, verdictOf, voiceRungOf, withFirstSteps, withRelatedStarts, type VoiceRung } from '../engine/voiceTestSteps';
import type { VoiceTestMode } from './VoiceTimed';
import { SIMULATED } from './services';
import { setRecScreenKind } from './recKeep';
import { Icon } from './icons';
import { axisNameText } from './AxisName';
import { LevelTestSummary } from './LevelTestSummary';
import { keptLevels, placedRecsOf, testFacts, type LevelTestResult } from './levelTestWrite';
import { partWriter } from './levelTestSaved';
import { lowerRows, measuredFamilies, SELF_REPORT_WELL_TIER, testPlacement } from '../engine/testPlacement';
import type { Progress } from '../storage/progress';
import { startsOfV2 } from '../storage/drillStarts';
import { ReportButton } from './ReportProblem';
import { testEdges, testUnits, unitStarts } from '../engine/testUnits';
import { nextProbe, nextSitting, openLevelTest, progressOf, recordTake, stopHere, testSeed, type Move, type TestCtx, type TestState } from '../engine/levelTest/run';
import { unitsRun } from '../engine/levelTest/write';
import { NEAR_ACC } from '../engine/levelTest/game';
import type { Outcome, Scope } from '../engine/levelTest/types';
import { placedT } from '../engine/placedRec';

type Lang = 'he' | 'en';
const TX = {
  en: {
    title: 'Find my level',
    intro: 'A few short takes in each area. A good take moves you up; a miss moves the test down. Your voice path then starts where you are.',
    start: 'Start',
    resume: 'Continue',
    over: 'Start over',
    later: 'Not now',
    level: (n: number) => `Level\u00a0${n}`,
    stop: 'Stop here',
    tooHard: 'Too hard — next',
    done: 'Done',
    up: (n: number) => `Clean — up to Level\u00a0${n}`,
    upRoom: (n: number) => `Clean with room — up to Level\u00a0${n}`,
    miss: (a: number, b: number) => `Level\u00a0${a} missed — down to Level\u00a0${b}`,
    almost: (a: number, b: number) => `Almost at Level\u00a0${a} — down to Level\u00a0${b}`,
    confirm: (n: number) => `Borderline — one more check at Level\u00a0${n}`,
    placed: (n: number) => `Level\u00a0${n}`,
    just: 'just starting',
    agree: (n: number) => `agrees at Level\u00a0${n} — the rest placed with it`,
    progFirst: (n: number, m: number) => `${countNoun(n, 'areas', 'en')} · about ${m} min`,
    prog: (d: number, n: number, m: number) => `${d} done · ${n} to go · about ${m} min left`,
  },
  he: {
    title: 'מציאת הרמה',
    intro: 'כמה ביצועים קצרים בכל תחום. ביצוע נקי מעלה רמה, החטאה מורידה. מסלול השירה יתחיל איפה שאתם נמצאים.',
    start: 'להתחיל',
    resume: 'להמשיך',
    over: 'להתחיל מחדש',
    later: 'לא עכשיו',
    level: (n: number) => `רמה\u00a0${n}`,
    stop: 'לעצור כאן',
    tooHard: 'קשה מדי — הלאה',
    done: 'סיום',
    up: (n: number) => `נקי — עולים לרמה\u00a0${n}`,
    upRoom: (n: number) => `נקי עם מרווח — עולים לרמה\u00a0${n}`,
    miss: (a: number, b: number) => `רמה\u00a0${a} לא יצאה — יורדים לרמה\u00a0${b}`,
    almost: (a: number, b: number) => `כמעט ברמה\u00a0${a} — יורדים לרמה\u00a0${b}`,
    confirm: (n: number) => `על הגבול — עוד בדיקה אחת ברמה\u00a0${n}`,
    placed: (n: number) => `רמה\u00a0${n}`,
    just: 'בהתחלה',
    agree: (n: number) => `מסכים על רמה\u00a0${n} — השאר ממוקם איתו`,
    progFirst: (n: number, m: number) => `${countNoun(n, 'תחומים', 'he')} · עוד כ-${m} דק׳`,
    prog: (d: number, n: number, m: number) => `${d} נעשו · עוד ${n} · עוד כ-${m} דק׳`,
  },
};

/** Left half-way (Back, reload), the test continues at the same probe (never lose progress). */
const SAVE_KEY = 'toneturn.voiceTest.v2';
/** A save older than this, or made with another range or scope, is dropped. */
const SAVE_DAYS = 7;
interface Saved {
  st: TestState;
  range: VoiceRange;
  savedAt: number;
}
const loadSaved = (range: VoiceRange, scope: Scope): Saved | null => {
  try {
    const v = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as Saved | null;
    if (!v || v.st?.v !== 1 || Date.now() - v.savedAt > SAVE_DAYS * 86400000) return null;
    if (JSON.stringify(v.range) !== JSON.stringify(range) || JSON.stringify(v.st.scope) !== JSON.stringify(scope)) return null;
    return v;
  } catch {
    return null;
  }
};
const save = (st: TestState | null, range: VoiceRange) => {
  try {
    if (!st) localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY, JSON.stringify({ st, range, savedAt: Date.now() } satisfies Saved));
  } catch {
    /* private mode */
  }
};
/** Ask for the microphone once, before the first take (no permission prompt in the middle of a take). */
const warmMic = async () => {
  if (SIMULATED || typeof navigator === 'undefined' || !navigator.mediaDevices) return;
  try {
    const st = await Promise.race([navigator.mediaDevices.getUserMedia({ audio: true }), new Promise<null>((r) => setTimeout(() => r(null), 8000))]);
    st?.getTracks().forEach((t) => t.stop());
  } catch {
    /* the take shows its own microphone message */
  }
};

/** A take's outcome for the engine: clean (near-clean within NEAR_ACC of the pass mark), almost, or miss. */
export function voiceOutcome(score: number, pass: number): Outcome {
  const v = verdictOf(score, pass);
  return v === 'clean' ? ((score - pass) / 100 < NEAR_ACC ? 'near' : 'clean') : v === 'almost' ? 'almost' : 'miss';
}

/** An area name (English, in its own isolate, as on Progress). */
const areaName = (area: string): ReactNode => (
  <bdi dir="ltr" lang="en" translate="no" data-test-area={area}>
    {axisNameText('voice', area)}
  </bdi>
);

export function VoiceLevelTest({
  lang,
  range,
  scope = { kind: 'course' },
  renderTake,
  onPart,
  onDone,
  onBack,
  onTestActive,
  progress: progressNow,
  legacyStarts,
  report,
}: {
  lang: Lang;
  range: VoiceRange;
  /** §2.3: whole course, some areas or some units. */
  scope?: Scope;
  progress?: Progress;
  legacyStarts?: Record<string, number>;
  report?: 'new' | 'bit' | 'well' | null;
  /** The exercise screen for one probe (VocalSession or TimedSession in test mode). */
  renderTake: (rung: VoiceRung, test: VoiceTestMode, key: string) => ReactNode;
  /** The test (or a part) ended: written at once (levelTestSaved.ts partWriter), not by a button after it. `xp` = what its takes
   *  earned (the one `test` row needs ≥ 1 take). */
  onPart: (result: LevelTestResult, xp: number) => void | Promise<unknown>;
  /** The test's screen is left. */
  onDone: () => void;
  onBack: () => void;
  /** The test is open (the clock books its time under kind `test`). */
  onTestActive?: (on: boolean) => void;
}) {
  const tx = TX[lang];
  const units = useMemo(() => testUnits('voice', { voiceRange: range }), [range]);
  // (as it stood before the part was written: the summary compares with that)
  const kept = useRef(progressNow);
  const ended = useRef(false);
  if (!ended.current) kept.current = progressNow;
  const progress = kept.current;
  const prev = useMemo(() => (progress ? placedRecsOf(progress.axisRows, 'voice') : {}), [progress]);
  const ctx = useMemo<TestCtx>(
    () => ({
      units,
      edges: testEdges(units),
      known: () => null,
      knownArea: (a) => placedT(prev[a]),
      selfLevel: report === 'well' ? SELF_REPORT_WELL_TIER : report === 'new' ? 0 : null,
      cleanSteps: new Set(),
      use: { takes: {} },
      keysOf: () => [],
      secondsOf: () => 30,
    }),
    [units, prev, report],
  );
  const [saved, setSaved] = useState(() => loadSaved(range, scope));
  const [st, setSt0] = useState<TestState | null>(null);
  const setSt = (s: TestState) => {
    setSt0(s);
    save(s, range);
  };
  const [take, setTake] = useState(0);
  const [summary, setSummary] = useState<TestState | null>(null);
  const counts = useRef({ takes: 0, clean: 0 });
  const active = useRef(onTestActive);
  active.current = onTestActive;
  useEffect(() => {
    active.current?.(true);
    return () => active.current?.(false);
  }, []);
  // My recordings: the test's sung takes are kept as level-test takes (tagged "מבחן רמה" in the library).
  useEffect(() => {
    setRecScreenKind('level-test');
    return () => setRecScreenKind(null);
  }, []);
  const begin = (from: Saved | null) => {
    const s0 = from ? (from.st.sitting.ended ? nextSitting(from.st) : from.st) : openLevelTest(scope, ctx, { seed: testSeed(`voice:${Date.now()}`), catalogue: 'voice' });
    setSt(s0);
    setSaved(null);
    void warmMic();
  };
  const partRef = useRef(onPart);
  partRef.current = onPart;
  const xp = useRef(0);
  const [writePart] = useState(() => partWriter((r) => partRef.current(r, xp.current)));
  const cleanOf = (s: TestState): number => Object.values(s.units).reduce((n, r) => n + r.probes.filter((p) => p.o === 'clean' || p.o === 'near').length, 0);
  /** §6.1: the part's placement, its starts, and the saved test dropped once the whole test is written. */
  const savePart = (s: TestState) => {
    const run = unitsRun(units, s, '');
    const starts = withFirstSteps(unitStarts('voice', run) as Record<string, number>);
    const savedStarts = Object.fromEntries(Object.entries(starts).map(([f, n]) => [f, savedVoiceStart(f, n)]));
    // the takes' XP is the engine's (run.ts takeXp, kept in the state over every sitting): the row carries it
    xp.current = s.xp ?? 0;
    const written = writePart(s, () => ({ course: 'voice', starts: savedStarts, runs: [run], setup: { byMic: true }, lowerAreas: [], placedRefs: withRelatedStarts(starts), takes: s.takes, clean: cleanOf(s) }), !!s.done);
    if (s.done) void written.then(() => save(null, range), () => undefined);
    else save(s, range);
  };
  const nx = st && !summary ? nextProbe(st, ctx) : null;
  useEffect(() => {
    if (!nx || !st) return;
    if (nx.kind === 'probe' && nx.state.pending !== st.pending) save(nx.state, range);
    if (nx.kind !== 'probe') {
      ended.current = true;
      setSummary(nx.state);
      savePart(nx.state);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nx?.kind, nx?.kind === 'probe' ? nx.probe : null]);

  if (!units.some((u) => u.steps.length)) return null;
  if (!st)
    return (
      <main className="panel-screen vocal vtimed" data-voice-test="1">
        <header className="screen-head">
          <button className="icon-btn" onClick={onBack} aria-label={lang === 'he' ? 'חזרה' : 'Back'}>
            <Icon k="back" />
          </button>
          <h1>{tx.title}</h1>
          <ReportButton />
        </header>
        <p className="vocal-instr">{tx.intro}</p>
        <div className="vocal-actions">
          {saved ? (
            <>
              <button className="k-take k-take-lg k-take-go k-block" onClick={() => begin(saved)} data-test-resume="1">
                <Icon k="play" /> {tx.resume}
              </button>
              <button className="btn ghost" onClick={() => begin(null)} data-test-start="1">
                {tx.over}
              </button>
            </>
          ) : (
            <button className="k-take k-take-lg k-take-go k-block" onClick={() => begin(null)} data-test-start="1">
              <Icon k="play" /> {tx.start}
            </button>
          )}
          <button className="btn ghost" onClick={onBack}>
            {tx.later}
          </button>
        </div>
      </main>
    );
  if (summary) {
    // §6.1: the voice areas' placedTier from the units run; a lower start only after the learner confirms
    const run = unitsRun(units, summary, '');
    const starts = withFirstSteps(unitStarts('voice', run) as Record<string, number>);
    const savedStarts = Object.fromEntries(Object.entries(starts).map(([f, n]) => [f, savedVoiceStart(f, n)]));
    const setup = { byMic: true };
    const preview = testPlacement('voice', [run], setup, prev, new Date().toISOString());
    const known = progress ? testFacts(progress, 'voice', legacyStarts, report) : null;
    const cur = known?.starts ?? startsOfV2(undefined, legacyStarts);
    const confirm = lowerRows('voice', cur, savedStarts, measuredFamilies('voice', [run], setup));
    return (
      <main className="panel-screen vocal vtimed">
        <header className="screen-head">
          <h1>{tx.title}</h1>
          <ReportButton />
        </header>
        <LevelTestSummary
          lang={lang}
          course="voice"
          lines={preview.lines}
          keep={progress ? keptLevels(progress, { course: 'voice', runs: [run], setup }, new Date().toISOString()) : {}}
          confirm={confirm}
          families={[]}
          lowerAreas={new Set()}
          onLower={() => undefined}
          doneLabel={tx.done}
          onDone={onDone}
        />
      </main>
    );
  }
  if (!nx || nx.kind !== 'probe') return null;
  const probe = nx.probe;
  const ref = Number(probe.step.replace(/^vocal:/, ''));
  const rung = voiceRungOf(ref, range);
  if (!rung) return null;
  const unit = units.find((u) => u.key === probe.unit);
  const pr = progressOf(nx.state, ctx);
  const mv: Move | null = st.last;
  const moveText = (m: Move | null): ReactNode => {
    if (!m) return null;
    if (m.kind === 'up') return m.room ? tx.upRoom(m.to) : tx.up(m.to);
    if (m.kind === 'down') return m.almost ? tx.almost(m.from, m.to) : tx.miss(m.from, m.to);
    if (m.kind === 'confirm') return tx.confirm(m.at);
    if (m.kind === 'agree')
      return (
        <>
          {areaName(m.area)} {tx.agree(m.level)}
        </>
      );
    const u = units.find((x) => x.key === m.unit);
    return (
      <>
        {u ? areaName(u.area) : null}: {m.level === null ? tx.just : tx.placed(m.level)}
      </>
    );
  };
  const onTake = (score: number, pass: number) => {
    const o = voiceOutcome(score, pass);
    counts.current = { takes: counts.current.takes + 1, clean: counts.current.clean + (o === 'clean' || o === 'near' ? 1 : 0) };
    setSt(recordTake(nx.state, ctx, o));
    setTake((t) => t + 1);
  };
  const head = (
    <div className="vlt-head" data-test-unit={probe.unit} data-test-step={probe.step} data-test-probe={probe.level}>
      <p className="field-hint lt-probe-head">
        {unit ? areaName(unit.area) : null} · <b>{tx.level(probe.level)}</b>
      </p>
      <p className="field-hint lt-prog">{pr.first || pr.done === 0 ? tx.progFirst(pr.toGo, pr.minLeft) : tx.prog(pr.done, pr.toGo, pr.minLeft)}</p>
      {mv && (
        <p className="lt-verdict" data-lt-move={mv.kind}>
          {moveText(mv)}
        </p>
      )}
      <span className="vlt-links">
        {/* the instrument runner's "Too hard — next": a miss at this level, the bracket moves down (same engine) */}
        <button className="link" onClick={() => (setSt(recordTake(nx.state, ctx, 'miss', undefined, undefined, { tooHard: true })), setTake((t) => t + 1))} data-test-too-hard="1">
          {tx.tooHard}
        </button>
        {probe.firstOfUnit && pr.done > 0 && (
          <button className="link vlt-skip" onClick={() => setSummary(stopHere(nx.state))} data-lt-stop="1">
            {tx.stop}
          </button>
        )}
      </span>
    </div>
  );
  return <>{renderTake(rung, { title: tx.title, head, onTake }, `${probe.unit}:${probe.step}:${take}`)}</>;
}
