// The voice course's "Find my level" (0.84): sections of the course's own families, adaptive, one take per step —
// the same rules as the playing tests (docs/SPEC-LEVEL-TEST.md). Each take runs in the real exercise screen (count-in,
// click and now-cue included); the screen only hands its score back.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { StrandState } from '../engine/drills/levelTest';
import type { VoiceRange } from '../engine/vocal';
import { savedVoiceStart, voiceStartState, voiceStrands, voiceStrandStart, voiceTake, withFirstSteps, withRelatedStarts, type VoiceRung } from '../engine/voiceLevelTest';
import type { VoiceTestMode } from './VoiceTimed';
import { SIMULATED } from './services';
import { setRecScreenKind } from './recKeep';
import { Icon } from './icons';
import { axisOfFamily } from '../engine/axes';
import { axisNameText } from './AxisName';

/** SPEC-DESIGN-PASS §6.9: a section is named by its skill area (English, as on Progress). */
const voiceArea = (family: string): ReactNode => {
  const ax = axisOfFamily('voice', family);
  return ax ? (
    <bdi dir="ltr" lang="en" translate="no" data-test-area={ax}>
      {axisNameText('voice', ax)}
    </bdi>
  ) : null;
};
import { LevelTestSummary } from './LevelTestSummary';
import { placedRecsOf, testFacts, type LevelTestResult } from './levelTestWrite';
import { lowerRows, measuredFamilies, strandStartStep, testPlacement, type KnownFacts, type Run } from '../engine/testPlacement';
import type { Progress } from '../storage/progress';
import { startsOfV2 } from '../storage/drillStarts';
import { ReportButton } from './ReportProblem';

type Lang = 'he' | 'en';
const TX = {
  en: {
    title: 'Find my level',
    intro: 'About 15 minutes: a few short takes in each area. A good take moves you ahead; a miss simply moves the test on. Your voice path then starts where you are.',
    start: 'Start',
    resume: 'Continue — section {n}',
    over: 'Start over',
    later: 'Not now',
    section: 'Section',
    skipSection: 'Skip this section',
    done: 'Your voice path starts here',
    none: 'Every area starts at its first level — the right place to begin.',
    level: 'level {n}',
    save: 'Save and finish',
    clean: 'Passed — on to a harder one.',
    almost: 'Almost — one more take.',
    not: 'Measured — on to the next area.',
  },
  he: {
    title: 'מציאת הרמה',
    intro: 'כ-15 דקות: כמה ביצועים קצרים בכל תחום. ביצוע טוב מקדם אתכם, החטאה פשוט מעבירה את המבחן הלאה. מסלול השירה יתחיל איפה שאתם נמצאים.',
    start: 'להתחיל',
    resume: 'להמשיך — חלק {n}',
    over: 'להתחיל מחדש',
    later: 'לא עכשיו',
    section: 'חלק',
    skipSection: 'לדלג על החלק',
    done: 'מסלול השירה שלכם מתחיל כאן',
    none: 'כל תחום מתחיל בשלב הראשון — זה המקום הנכון להתחיל בו.',
    level: 'שלב {n}',
    save: 'לשמור ולסיים',
    clean: 'עבר — לשלב קשה יותר.',
    almost: 'כמעט — עוד ביצוע אחד.',
    not: 'נמדד — לתחום הבא.',
  },
};

/** Left half-way (Back, reload), the test continues at the same section and step (never lose progress). */
const SAVE_KEY = 'toneturn.voiceTest.v1';
/** SPEC-LEVEL-TEST §7: a save older than this, or made with another range, is dropped. */
const SAVE_DAYS = 7;
interface Saved {
  families: string[];
  si: number;
  st: StrandState;
  starts: Record<string, number>;
  take: number;
  /** §7: every finished section's final state (placedTier is computed from all of them). */
  runs?: { family: string; st: StrandState; skipped?: true }[];
  takes?: number;
  clean?: number;
  /** The test reached its summary. */
  summary?: Record<string, number>;
  range?: VoiceRange;
  savedAt?: number;
}
const loadSaved = (families: string[], range: VoiceRange): Saved | null => {
  try {
    const v = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as Saved | null;
    if (!v || v.families.join() !== families.join() || (v.si >= families.length && !v.summary)) return null;
    if (v.savedAt !== undefined && Date.now() - v.savedAt > SAVE_DAYS * 86400000) return null;
    if (v.range && JSON.stringify(v.range) !== JSON.stringify(range)) return null;
    return v;
  } catch {
    return null;
  }
};
const clearSaved = () => {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* private mode */
  }
};
/** Ask for the microphone once, before the first take (no permission prompt in the middle of a take). */
const warmMic = async () => {
  if (SIMULATED || typeof navigator === 'undefined' || !navigator.mediaDevices) return;
  try {
    // Never wait long here: a prompt left open must not block the start.
    const st = await Promise.race([navigator.mediaDevices.getUserMedia({ audio: true }), new Promise<null>((r) => setTimeout(() => r(null), 8000))]);
    st?.getTracks().forEach((t) => t.stop());
  } catch {
    /* the take shows its own microphone message */
  }
};

export function VoiceLevelTest({
  lang,
  range,
  renderTake,
  onDone,
  onBack,
  onTestActive,
  progress,
  legacyStarts,
  report,
}: {
  lang: Lang;
  range: VoiceRange;
  /** SPEC-LEVEL-TEST §3.1: the facts read once at Start. */
  progress?: Progress;
  legacyStarts?: Record<string, number>;
  report?: 'new' | 'bit' | 'well' | null;
  /** The exercise screen for one step (VocalSession or TimedSession in test mode). */
  renderTake: (rung: VoiceRung, test: VoiceTestMode, key: string) => ReactNode;
  /** TV §4.2 step 5 (A-LT-TV-1): `counts` = the test's takes and clean takes (the one `test` row needs ≥ 1 take). */
  onDone: (starts: Record<string, number>, counts: { takes: number; clean: number }, result: LevelTestResult) => void;
  onBack: () => void;
  /** Step 6: the test is open (the clock books its time under kind `test`). */
  onTestActive?: (on: boolean) => void;
}) {
  const tx = TX[lang];
  const strands = useMemo(() => voiceStrands(range), [range]);
  const families = strands.map((x) => x.family);
  const [saved, setSaved] = useState(() => loadSaved(families, range));
  const known = useRef<KnownFacts | null>(null);
  const runs = useRef<{ family: string; st: StrandState; skipped?: true }[]>([]);
  const [lowerAreas, setLowerAreas] = useState<Set<string>>(new Set());
  const startOf = (k: number): number | undefined => (strands[k] ? strandStartStep('voice', strands[k], known.current) : undefined);
  const [started, setStarted] = useState(false);
  const [si, setSi] = useState(0);
  const [st, setSt] = useState<StrandState>(() => voiceStartState(strands[0]));
  const [take, setTake] = useState(0);
  const [summary, setSummary] = useState<Record<string, number> | null>(null);
  const [note, setNote] = useState<'clean' | 'almost' | 'not' | null>(null);
  const starts = useRef<Record<string, number>>({});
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
  useEffect(() => {
    if (!started) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ families, si, st, starts: starts.current, take, runs: runs.current, takes: counts.current.takes, clean: counts.current.clean, ...(summary ? { summary } : {}), range, savedAt: Date.now() } satisfies Saved));
    } catch {
      /* private mode */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, si, st, take, summary]);
  const begin = (from: Saved | null) => {
    // §3.1: the facts are read once, at Start (a resumed test keeps the starts it already chose)
    known.current = progress ? testFacts(progress, 'voice', legacyStarts, report) : null;
    if (from) {
      setSi(from.si);
      setSt(from.st);
      starts.current = { ...from.starts };
      runs.current = [...(from.runs ?? [])];
      counts.current = { takes: from.takes ?? 0, clean: from.clean ?? 0 };
      setTake(from.take + 1);
      if (from.summary) setSummary(from.summary);
    } else {
      clearSaved();
      runs.current = [];
      setSt(voiceStartState(strands[0], startOf(0)));
    }
    setSaved(null);
    void warmMic().then(() => setStarted(true));
  };
  const strand = strands[si];
  const rung = strand && st.at >= 0 ? strand.rungs[st.at] : null;

  const finishStrand = (s: StrandState, skipped = false) => {
    const start = voiceStrandStart(strand, s);
    // §4.1: a skipped section keeps its measured takes as raising evidence only
    if (start) starts.current[strand.family] = start;
    runs.current = [...runs.current, { family: strand.family, st: s, ...(skipped ? { skipped: true as const } : {}) }];
    const k = si + 1;
    if (k >= strands.length) {
      // §7: the save stays until Done (a resume at the summary shows it again)
      // The first steps are not a section: the passed steps of the others prove them (withFirstSteps); so are the
      // families a section's steps ask the same of (withRelatedStarts: harmony singing from the ear's harmony steps).
      // SPEC-VOICE-2 §6.2: the related levels are refs (placedlv), added at Done
      return setSummary(withFirstSteps({ ...starts.current }));
    }
    setSi(k);
    setSt(voiceStartState(strands[k], startOf(k)));
    setTake((t) => t + 1);
  };
  const onTake = (score: number, pass: number) => {
    const s = voiceTake(st, strand, score, pass);
    counts.current = { takes: counts.current.takes + 1, clean: counts.current.clean + (s.last === 'clean' ? 1 : 0) };
    setNote(s.last === 'clean' ? 'clean' : s.last === 'almost' && s.at === st.at ? 'almost' : 'not');
    if (s.at < 0) return finishStrand(s);
    setSt(s);
    setTake((t) => t + 1);
  };

  if (!strands.length) return null;
  if (!started)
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
        <ol className="lt-sections">
          {strands.map((x) => (
            <li key={x.family}>{x.title[lang]}</li>
          ))}
        </ol>
        <div className="vocal-actions">
          {saved ? (
            <>
              <button className="btn primary take-btn take-btn-lg" onClick={() => begin(saved)} data-test-resume="1">
                <Icon k="play" /> {tx.resume.replace('{n}', String(saved.si + 1))}
              </button>
              <button className="btn ghost" onClick={() => begin(null)} data-test-start="1">
                {tx.over}
              </button>
            </>
          ) : (
            <button className="btn primary take-btn take-btn-lg" onClick={() => begin(null)} data-test-start="1">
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
    // §4.3–§4.6: the voice areas' placedTier (records after the write), confirm rows for lowered measured families
    const saved = Object.fromEntries(Object.entries(summary).map(([f, n]) => [f, savedVoiceStart(f, n)]));
    const setup = { byMic: true };
    const testRuns: Run[] = runs.current.flatMap((r) => {
      const x = strands.find((y) => y.family === r.family);
      return x ? [{ kind: 'section' as const, x, s: r.st, ...(r.skipped ? { skipped: true as const } : {}) }] : [];
    });
    const prev = progress ? placedRecsOf(progress.axisRows, 'voice') : {};
    const preview = testPlacement('voice', testRuns, setup, prev, new Date().toISOString());
    // SPEC-VOICE-2 §6.2: without progress, the legacy starts are read through startsOfV2 too (voice translated)
    const cur = known.current?.starts ?? startsOfV2(undefined, legacyStarts);
    const confirm = lowerRows('voice', cur, saved, measuredFamilies('voice', testRuns, setup));
    const fams = strands.filter((x) => summary[x.family]).map((x) => ({ id: x.family, title: x.title[lang], stage: summary[x.family] }));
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
          confirm={confirm}
          families={fams}
          lowerAreas={lowerAreas}
          onLower={(a, on) =>
            setLowerAreas((c) => {
              const n = new Set(c);
              if (on) n.add(a);
              else n.delete(a);
              return n;
            })
          }
          doneLabel={tx.save}
          onDone={() => {
            clearSaved();
            onDone(saved, { ...counts.current }, { course: 'voice', starts: saved, runs: testRuns, setup, lowerAreas: [...lowerAreas], placedRefs: withRelatedStarts(summary), ...counts.current });
          }}
        />
      </main>
    );
  }
  if (!rung) return null;
  const head = (
    <div className="vlt-head" data-test-strand={strand.family} data-test-probe={rung.level}>
      <ol className="vlt-steps" aria-label={`${tx.section} ${si + 1}/${strands.length}`}>
        {strands.map((x, k) => (
          <li key={x.family} className={k < si ? 'done' : k === si ? 'now' : ''} title={x.title[lang]} />
        ))}
      </ol>
      <p className="field-hint">
        {tx.section} {si + 1}/{strands.length} · <b>{voiceArea(strand.family) ?? strand.title[lang]}</b>
      </p>
      {note && <p className={`lt-verdict v-${note}`}>{tx[note]}</p>}
      <button className="link vlt-skip" onClick={() => (setNote(null), finishStrand(st, true))}>
        {tx.skipSection}
      </button>
    </div>
  );
  return <>{renderTake(rung, { title: tx.title, head, onTake, autoStart: note === 'almost' }, `${strand.family}:${take}`)}</>;
}
