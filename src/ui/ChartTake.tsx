// The chart player's coached take (SPEC-CHART-PLAYER §5, mockup docs/mock-chart-player.html): a standard on the one
// notation engine (ScoreView layout 'chart'), its bars chosen by the one piece coach (segment, troubleOf, the hard-bar
// loop), its key from the shared key engine (no home key), its chords from the HarmonicVariant ladder, the take on the
// one take clock (useTakeClock) and graded by the one comping matcher (gradeChartComp → gradeHits). After the take: the
// result tabs and the one-line feedback with Again / Next. At 1280 px a side panel: the level's keys, the changes in
// this take with "Show base chords", the last take.

import { notesClean, verdictOf } from '../engine/verdict/bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Settings } from '../storage/progress';
import type { StandardEntry } from '../engine/standardsLib';
import { pieceFromChart, pieceChartSlice } from '../engine/piece/fromChart';
import { initPlan, nextTask, recordRep, recordSpotFree, startDay, type PlanState, type RepResult, type Task } from '../engine/piece/coach';
import { adoptBalanced, planStopBreak } from '../engine/piece/balanced';
import { partOfOther } from '../engine/stoppedTake';
import { useStops, type StopHost } from './useStops';
import { chartCompHits, chartFeedback, chartRepResult, gradeChartComp, gradeChartUntimed, type ChartCompTake, type Seg } from '../engine/piece/chartTake';
import { noteIn } from '../engine/stdKey';
import { chartTakeKey, homeOfKey } from '../engine/piece/chartKeys';
import { openSteps, pickStep, stepEvidence, STEP_NAME, STEP_SHORT, variantSeed, type VariantStep } from '../engine/harmony/variant';
import { keyLabel, toKeyRef, type Home } from '../engine/stdKey';
import { chartBacking } from '../engine/charts';
import { NO_COUNT_IN } from '../engine/drills/timeline';
import { COMP_WIN, groupAttacks, RHYTHM_NAME, type RhythmId } from '../engine/compCaller';
import type { PassLike } from '../engine/practice/keyState';
import { localDayOf } from '../engine/localDay';
import { ScoreView } from './ScoreView';
import { ExtSwitch, useChartExt } from './ChartPrefs';
import { Icon } from './icons';
import { Button, IconButton, Tap, TakeButton, Toggle } from './kit';
import { countNoun } from '../engine/plural';
import { useTakeClock } from './useTakeClock';
import { HeText } from './BidiText';
import { listenNotes, type Heard } from './instCapture';

type Lang = 'en' | 'he';
const RHYTHM: RhythmId = 'charleston';
const STORE = (id: string) => `tt.chartCoach.v1.${id}.comp`;

const T = {
  en: {
    sub: (lv: number | null) => (lv !== null ? `· Level ${lv} · chords only` : '· chords only'),
    tuneTempo: 'tune tempo',
    goalOf: 'goal',
    key: 'Key:',
    keyOf: (n: number, of: number) => (n > 0 ? ` · ${n} of ${countNoun(of, 'keys', 'en')}` : ''),
    free: ' · extra key',
    changes: 'Changes:',
    spotBars: (one: boolean) => (one ? 'Bar' : 'Bars'),
    goal: (r: string) => `Comp the changes: ${r} rhythm, 3rd and 7th in every chord.`,
    start: 'Start',
    stop: 'Stop',
    again: 'Again',
    next: 'Next',
    why: 'Why this chord?',
    keysH: (lv: number | null) => (lv !== null ? `Keys for Level ${lv}` : 'Keys'),
    keysS: (extra: boolean) => `Filled: learned · yellow ring: now${extra ? ' · dashed: extra key' : ''}`,
    base: 'Show base chords',
    chH: 'Changes in this take',
    step: 'Step:',
    bar: 'Bar',
    last: 'Last take',
    noLast: 'Your first take on these bars comes next.',
    count: 'Count-in',
    back: 'Back',
    minor: 'minor',
    major: 'major',
  },
  he: {
    sub: (lv: number | null) => (lv !== null ? `· רמה ${lv} · אקורדים בלבד` : '· אקורדים בלבד'),
    tuneTempo: 'טמפו השיר',
    goalOf: 'יעד',
    key: 'סולם:',
    keyOf: (n: number, of: number) => (n > 0 ? ` · ${n} מתוך ${countNoun(of, 'סולמות', 'he')}` : ''),
    free: ' · סולם נוסף',
    changes: 'אקורדים:',
    spotBars: (one: boolean) => (one ? 'תיבה' : 'תיבות'),
    goal: (r: string) => `ליווי על האקורדים: ריתמוס ${r}, טרצה וספטימה בכל אקורד.`,
    start: 'התחלה',
    stop: 'עצירה',
    again: 'שוב',
    next: 'הבא',
    why: 'למה האקורד הזה?',
    keysH: (lv: number | null) => (lv !== null ? `סולמות לרמה ${lv}` : 'סולמות'),
    keysS: (extra: boolean) => `מלא: נלמד · טבעת צהובה: עכשיו${extra ? ' · מקווקו: סולם נוסף' : ''}`,
    base: 'הצג את אקורדי הבסיס',
    chH: 'האקורדים בביצוע הזה',
    step: 'שלב:',
    bar: 'תיבה',
    last: 'הביצוע האחרון',
    noLast: 'הביצוע הראשון על התיבות האלה עוד לפניכם.',
    count: 'ספירה',
    back: 'חזרה',
    minor: 'מינור',
    major: 'מז׳ור',
  },
};

/** The reason a spot is looped, from the faults logged on its bars (§1.6), in a few words. */
const REASON: Record<string, { en: string; he: string }> = {
  late: { en: 'fast change', he: 'החלפה מהירה' },
  early: { en: 'fast change', he: 'החלפה מהירה' },
  voicing: { en: 'guide tones', he: 'צלילי מפתח' },
  'missed-change': { en: 'two changes in a bar', he: 'שתי החלפות בתיבה' },
  rule: { en: 'stage rule', he: 'כלל השלב' },
  none: { en: 'next part', he: 'החלק הבא' },
  whole: { en: 'the whole tune', he: 'כל השיר' },
};

const SegLine = ({ s }: { s: Seg[] }) => (
  <>
    {s.map((x, i) => (x.iso ? <bdi key={i} dir="ltr">{x.t}</bdi> : <span key={i}>{x.t}</span>))}
  </>
);
const range = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`);
/** A graded take with the bars and tempo it was played on (the plan moves on after it). */
type TakeShown = { g: ChartCompTake; from: number; to: number; tempo: number };
/** The next step's bars (1-based): the bar and the one before it, inside the take's bars (two bars when it has them). */
const nextBars = (bar: number, from: number, to: number): [number, number] => (bar - 1 >= from ? [bar, bar + 1] : [bar + 1, Math.min(to, bar + 1) + 1]);
const pretty = (c: string) => c.replace(/([A-G])b/g, '$1♭').replace(/([A-G])#/g, '$1♯').replace(/b(\d)/g, '♭$1').replace(/#(\d)/g, '♯$1');

function loadPlan(id: string): PlanState | null {
  try {
    const s = localStorage.getItem(STORE(id));
    return s ? (JSON.parse(s) as PlanState) : null;
  } catch {
    return null;
  }
}

export function ChartTake({ lang, entry, settings, learner, onBack, demo }: {
  lang: Lang;
  entry: StandardEntry;
  settings: Settings;
  /** The learner's Comping level and passes (the key engine and the variant gate read them). */
  learner?: () => { level: number | null; passes: readonly PassLike[] } | null;
  onBack: () => void;
  /** Screenshot and test hook: a finished take to show (no audio). */
  demo?: { beat?: number; take?: TakeShown; plan?: PlanState };
}) {
  const t = T[lang];
  const he = lang === 'he';
  const [ext] = useChartExt();
  const [lv] = useState<{ level: number | null; passes: readonly PassLike[] }>(() => learner?.() ?? { level: null, passes: [] });
  const day = localDayOf();
  const [takeNo, setTakeNo] = useState(0);
  const seed = variantSeed(entry.id, day, 0);
  // the session's key and variant (a reload the same day resumes them: the seed is the tune, the day, take 0)
  const keyPlan = useMemo(() => chartTakeKey({ entry, sub: 'comping', level: lv.level ?? 0, seed, passes: lv.passes, item: `chart~std:${entry.id}~` }), [entry, lv, seed]);
  const key: Home = keyPlan.key ? homeOfKey(keyPlan.key) : entry.home;
  const step: VariantStep = useMemo(() => {
    // (dev builds only: a stored step for design screenshots, stripped from production)
    const dev = import.meta.env.DEV ? (localStorage.getItem('tt.dev.chartStep') as VariantStep | null) : null;
    // by the tune's own take log (use, measured clean share, the last step): the one variation ranker
    return dev ?? pickStep(openSteps({ area: 'comp', level: lv.level ?? 0 }), seed, stepEvidence(loadPlan(entry.id)?.log ?? []));
  }, [lv.level, seed, entry.id]);
  const [showBase, setShowBase] = useState(false);
  const piece = useMemo(() => pieceFromChart({ kind: 'std', entry }, { key, variant: { kind: 'ladder', step: showBase ? 'V0' : step, seed }, part: 'comp', bpm: entry.bpm }), [entry, key.key, key.minor, step, seed, showBase]); // eslint-disable-line react-hooks/exhaustive-deps
  const [plan, setPlan] = useState<PlanState>(() => {
    if (demo?.plan) return demo.plan;
    // the piece coach's own frame, as Pieces runs it: the scheduler adopted, today's session opened (a new session ≥ 2 h
    // after the last take)
    const base = loadPlan(entry.id) ?? initPlan(piece, { target: entry.bpm }, day, `chart:${entry.id}`);
    return startDay(adoptBalanced(base, piece, `chart:${entry.id}`), day, { now: new Date() });
  });
  useEffect(() => {
    if (demo) return;
    try {
      localStorage.setItem(STORE(entry.id), JSON.stringify(plan));
    } catch {
      /* storage full: the plan lives for this visit */
    }
  }, [plan, entry.id, demo]);
  const task: Task = useMemo(() => nextTask(plan) ?? { chunk: 'all', kind: 'review', from: 0, to: piece.bars.length - 1, tempo: plan.target }, [plan, piece.bars.length]);
  const clock = useTakeClock();
  const clockSource = clock.cursorSource;
  const [take, setTake] = useState<TakeShown | null>(demo?.take ?? null);
  const [why, setWhy] = useState(false);
  const [wide, setWide] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(min-width: 900px)').matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const m = matchMedia('(min-width: 900px)');
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  const midi = !!settings.midiInput;
  // the take clock counts from the take's first bar; the score counts from the chart's
  const takeAt = piece.bars[task.from]?.start ?? 0;
  const cursorSource = useCallback(() => {
    const b = clockSource();
    return b === null ? null : b + takeAt;
  }, [clockSource, takeAt]);
  const tempo = Math.round(task.tempo || plan.target);

  /** A timed take of the task, in the one coach's record. */
  const log = (res: RepResult) => setPlan((x) => recordRep(x, task, res, new Date()).state);
  // SPEC-STOPPED-TAKES: a comping take stopped before its end is judged on the bars it had finished (its unit: a chord struck)
  const chartPart = useMemo(() => partOfOther({ id: `chart:${entry.id}:${task.from}-${task.to}`, fam: 'charts', played: [] }), [entry.id, task.from, task.to]);
  const stoppedAt = useRef<{ g: ChartCompTake; to: number } | null>(null);
  const stopHost: StopHost = { kind: 'practice', onStop: (s) => s.effect === 'break' && setPlan((x) => planStopBreak(x, task.from, task.to, new Date().toISOString())) };
  const stop = useStops(chartPart.drill, tempo, stopHost, (m) => {
    // its third stop in a row: one take that was not clean, through the coach's own record
    const s = stoppedAt.current;
    if (!s) return;
    setTake({ g: { ...s.g, clean: false, verdict: m.verdict }, from: task.from, to: s.to, tempo });
    log({ ...chartRepResult({ verdict: m.verdict, acc: m.accuracy, timingOk: true, faults: s.g.faults, from: task.from, to: s.to, key: key.key, step, seed, mic: !midi }), stopped: true, part: true });
  });

  const start = async () => {
    setTake(null);
    setWhy(false);
    const from = task.from;
    const to = task.to;
    const beats = piece.bars[to].start + piece.bars[to].beats - piece.bars[from].start;
    const meter = piece.chart?.meter ?? 4;
    // the band without its piano (the learner comps): bass and drums on the take clock's t0
    // an untimed pass (the coach's spot pass): no band, no click, twice the bars' time to play the changes in order
    const free = task.spot === 'free';
    // countIn NO_COUNT_IN: the take clock counted in already (useTakeClock), the band starts on beat 0
    const band = free ? [] : chartBacking(pieceChartSlice(piece, from, to), entry.style, tempo, 1, meter, { countIn: NO_COUNT_IN }).events.filter((e) => e.perc || e.inst);
    const heard: Heard[] = [];
    const ac = new AbortController();
    void listenNotes(ac.signal, midi ? 'midi' : 'mic', settings, heard);
    const attacksOf = (zero: number) => groupAttacks(heard.map((h) => ({ ms: h.perf - h.lat - zero, midi: h.midi })), tempo).map((a) => (midi ? a : { beat: a.beat }));
    let beat0: number | null = null;
    stop.run((why) => {
      ac.abort();
      clock.stop();
      if (beat0 === null) return;
      const zero = beat0;
      const played = heard.map((h) => ({ pitch: h.midi, on: h.perf - h.lat - zero, off: null, vel: 64 })).filter((n) => n.on > -250);
      if (!played.length) return;
      const attacks = attacksOf(zero);
      const last = Math.max(...attacks.map((a) => a.beat));
      const at = (b: number) => piece.bars[b].start + piece.bars[b].beats - piece.bars[from].start;
      let done = from - 1;
      while (done < to && at(done + 1) <= last + 1e-6) done++;
      const kept = attacks.filter((a) => done >= from && a.beat < at(done) - 1e-6);
      const g = free || done < from ? null : gradeChartComp(piece, from, done, RHYTHM, kept, { win: COMP_WIN, bpm: tempo, key });
      stoppedAt.current = g ? { g, to: done } : null;
      const of = g?.hits.length ?? 0;
      stop.end(why, { played, src: midi ? 'midi' : 'mic', grade: () => null, part: partOfOther({ id: chartPart.drill.itemId, fam: 'charts', played, beat: last, total: chartCompHits(piece, from, to, RHYTHM).length, ...(g ? { errors: Math.round((1 - g.acc) * of), of } : {}) }) });
    });
    const zero = await clock.run({ bpm: free ? tempo / 2 : tempo, beats, meter, band, noClick: free, onZero: (perf) => (beat0 = perf) });
    ac.abort();
    if (zero === null) return stop.over();
    stop.over();
    const attacks = attacksOf(zero);
    setTakeNo((n) => n + 1);
    if (free) {
      const u = gradeChartUntimed(piece, from, to, attacks);
      const w = u.worst;
      const fault = w?.missing ? ('voicing' as const) : ('missed-change' as const);
      const col = !w && u.key.line ? { bar: u.key.at![0] - 1, sym: u.key.sym!, fault: 'colour' as const } : null;
      const g: ChartCompTake = { hits: [], marks: [], barMarks: u.barMarks, changes: [], faults: { cf: {}, be: {}, errorBar: w?.bar ?? null }, verdict: verdictOf({ right: u.acc, faults: u.key.faults }), clean: notesClean(u.acc) && !u.key.faults, acc: u.acc, key: u.key, extras: 0, worst: w ? { bar: w.bar, sym: w.sym, fault, ...(w.missing ? { missing: { tone: w.missing.tone, name: noteIn(w.missing.pc, key).replace('#', '♯').replace(/([A-G])b/, '$1♭') } } : {}) } : col };
      setTake({ g, from, to, tempo });
      setPlan((s) => recordSpotFree(s, { acc: u.acc }).state);
      return;
    }
    const g = gradeChartComp(piece, from, to, RHYTHM, attacks, { win: COMP_WIN, bpm: tempo, key });
    setTake({ g, from, to, tempo });
    log(chartRepResult({ verdict: g.verdict, acc: g.acc, timingOk: !g.faults.errorBar || !Object.values(g.faults.cf).flat().some((f) => f === 'late' || f === 'early'), faults: g.faults, from, to, key: key.key, step, seed, mic: !midi }));
  };

  const shown = demo?.take ?? take;
  // after a take everything on screen is about that take (its bars, tempo, results); before it, the coach's next task
  const view = shown ? { from: shown.from, to: shown.to, tempo: shown.tempo } : { from: task.from, to: task.to, tempo };
  const loopBars: [number, number] | null = view.from > 0 || view.to < piece.bars.length - 1 ? [view.from, view.to] : null;
  // the spot's reason: the most frequent fault logged on its bars; else the whole tune or the next part
  const reason = useMemo(() => {
    if (!loopBars) return REASON.whole;
    const n = new Map<string, number>();
    for (const r of plan.log) for (const [b, fs] of Object.entries(r.cf ?? {})) if (+b >= view.from && +b <= view.to) for (const f of fs) n.set(f, (n.get(f) ?? 0) + 1);
    const top = [...n.entries()].sort((a, b) => b[1] - a[1])[0];
    return REASON[top?.[0] ?? 'none'];
  }, [plan.log, view.from, view.to, loopBars]);
  const cleanRun = useMemo(() => {
    let k = 0;
    for (let i = plan.log.length - 1; i >= 0; i--) {
      const r = plan.log[i];
      if (r.from !== view.from || r.to !== view.to || !r.clean) break;
      k++;
    }
    return k;
  }, [plan.log, view.from, view.to]);
  const around = task.bps?.around;
  const spotSub: Seg[] = he
    ? [...(cleanRun > 0 ? [{ t: `${cleanRun} נקיים ברצף ב־` }, { t: `♩${view.tempo}`, iso: true }, { t: '.' }] : [{ t: 'לופ ב־' }, { t: `♩${view.tempo}`, iso: true }, { t: '.' }]), ...(around ? [{ t: ' אחר כך תיבות ' }, { t: range(around[0] + 1, around[1] + 1), iso: true }, { t: '.' }] : [])]
    : [...(cleanRun > 0 ? [{ t: `${cleanRun} clean in a row at ` }, { t: `♩${view.tempo}`, iso: true }, { t: '.' }] : [{ t: 'Loop at ' }, { t: `♩${view.tempo}`, iso: true }, { t: '.' }]), ...(around ? [{ t: ' Then bars ' }, { t: range(around[0] + 1, around[1] + 1), iso: true }, { t: '.' }] : [])];
  const fb: Seg[] | null = shown
    ? chartFeedback(
        shown.g.worst
          ? { bar: shown.g.worst.bar + 1, sym: shown.g.worst.sym, fault: shown.g.worst.fault, bpm: shown.tempo, win: COMP_WIN, ms: shown.g.worst.ms, missing: shown.g.worst.missing, key: shown.g.key.line, next: nextBars(shown.g.worst.bar, shown.from, shown.to), mic: !midi }
          : { bar: shown.from + 1, sym: '', fault: 'clean', bpm: shown.tempo, win: COMP_WIN, bars: shown.to - shown.from + 1 },
        lang,
      )
    : null;
  const worst = shown?.g.worst;
  /** The coach's next take is on the same bars: Again repeats them; else Next shows the coach's next bars. */
  const sameNext = !!shown && task.from === shown.from && task.to === shown.to;
  const worstChanged = worst ? (piece.chords ?? []).find((c) => c.bar === worst.bar && c.sym === worst.sym && c.dev) : undefined;
  const changed = piece.chart?.variant.changed ?? [];
  const keyName = (h: Home) => {
    const l = keyLabel(h).replace(/m$/, '');
    return he ? (
      <>
        <bdi dir="ltr">{l}</bdi> {h.minor ? t.minor : t.major}
      </>
    ) : (
      `${l} ${h.minor ? t.minor : t.major}`
    );
  };
  const stepShort = STEP_SHORT[step][lang];
  const barMarks = shown?.g.barMarks;
  const head = (
    <>
      <div className="ct-top">
        <IconButton boxed className="ct-ib" icon={<Icon k="back" />} label={t.back} onClick={onBack} />
        <div className="ct-ttl">
          <h2>
            <bdi>{entry.title[lang]}</bdi>
          </h2>
          <span className="ct-sub">
            <bdi>{he ? 'Comping' : 'Comping'}</bdi> {t.sub(lv.level)}
          </span>
        </div>
        <span className="ct-tempo">
          <bdi dir="ltr">♩{view.tempo}</bdi> ·{' '}
          {view.tempo === plan.target ? (
            t.tuneTempo
          ) : (
            <>
              {t.goalOf} <bdi dir="ltr">♩{plan.target}</bdi>
            </>
          )}
        </span>
      </div>
      <div className="ct-meta">
        <span>
          <span className="k">{t.key}</span>{' '}
          <span className="v" data-ct-key={keyLabel(key)}>
            {keyName(key)}
            {keyPlan.required ? t.keyOf(keyPlan.learned, keyPlan.keys.length) : t.free}
          </span>
        </span>
        <span>
          <span className="k">{t.changes}</span>{' '}
          <span className="v" data-ct-step={step}>
            <bdi dir="ltr">{showBase ? STEP_SHORT.V0[lang] : stepShort}</bdi>
          </span>
        </span>
      </div>
    </>
  );
  const spot = (
    <div className="ct-card ct-spot" data-ct-spot={`${view.from}-${view.to}`}>
      <i className="ct-ic" aria-hidden="true" />
      <div className="ct-t">
        {t.spotBars(view.from === view.to)} <bdi dir="ltr">{range(view.from + 1, view.to + 1)}</bdi> · {reason[lang]}
        <small>
          <SegLine s={spotSub} />
        </small>
      </div>
    </div>
  );
  const score = (
    <div className="ct-card">
      {/* owner 2026-12-18: the chord names with the voicing's extensions (remembered on this device) */}
      <ExtSwitch lang={lang} />
      <ScoreView ext={ext} piece={piece} cursorSource={clock.running ? cursorSource : undefined} cursorBeat={demo?.beat !== undefined ? demo.beat - piece.bars[0].start : null} rangeFrom={loopBars?.[0]} rangeTo={loopBars?.[1]} barMarks={barMarks} lang={lang} />
    </div>
  );
  const feedback = fb && (
    <div className={`ct-fb${shown?.g.clean ? ' ok' : ''}`} role="status" data-ct-feedback="1">
      <SegLine s={fb} />
      {worstChanged && (
        <>
          <Tap className="ct-why" onClick={() => setWhy((w) => !w)} aria-expanded={why}>
            {t.why}
          </Tap>
          {why && (
            <span className="ct-why-t">
              <bdi dir="ltr">{pretty(worstChanged.sym)}</bdi>: <HeText text={STEP_NAME[step][lang]} lang={lang} />
            </span>
          )}
        </>
      )}
    </div>
  );
  const cta = (
    <div className="ct-cta">
      {clock.running ? (
        <TakeButton className="ct-sec" state={{ k: 'stop' }} lang={lang} icon={clock.counting ? null : undefined} label={clock.counting ? `${t.count} ${clock.counting}` : t.stop} onClick={() => stop.stop('stop')} />
      ) : shown && sameNext ? (
        <>
          <Button size="lg" variant="tonal" className="ct-sec" onClick={() => setTake(null)}>
            {t.next}
          </Button>
          <TakeButton className="ct-main" state={{ k: 'play' }} lang={lang} icon="again" label={t.again} onClick={() => void start()} />
        </>
      ) : shown ? (
        <TakeButton className="ct-main" state={{ k: 'play' }} lang={lang} icon={null} label={t.next} onClick={() => setTake(null)} />
      ) : (
        <TakeButton className="ct-main" state={{ k: 'play' }} lang={lang} label={t.start} onClick={() => void start()} />
      )}
    </div>
  );
  const goal = <p className="ct-goal">{t.goal(RHYTHM_NAME[RHYTHM][lang])}</p>;
  const changedBars = changed.map((b) => (piece.chords ?? []).filter((c) => c.bar === b).map((c) => pretty(c.sym)).join(' '));
  return (
    <main className={`chart-take${wide ? ' wide' : ''}`} data-chart-take={entry.id} data-take={takeNo}>
      {head}
      <div className="ct-body">
        <div className="ct-main-col">
          {spot}
          {score}
          {!wide && shown ? feedback : goal}
          {cta}
        </div>
        {wide && (
          <div className="ct-side">
            <div className="ct-card">
              <p className="ct-h3">{t.keysH(lv.level)}</p>
              <div className="ct-keyset">
                {keyPlan.keys.map(({ key: k, learned }) => (
                  <span key={`${k.pc}${k.minor}`} className={`ct-kc${learned ? ' done' : ''}${k.pc === toKeyRef(key).pc && k.minor === !!key.minor ? ' cur' : ''}`} dir="ltr">
                    {keyLabel(homeOfKey(k))}
                  </span>
                ))}
                {!keyPlan.required && (
                  <span className="ct-kc cur extra" dir="ltr">
                    {keyLabel(key)}
                  </span>
                )}
              </div>
              <p className="ct-h3 ct-note">{t.keysS(!keyPlan.required)}</p>
            </div>
            <div className="ct-card">
              <p className="ct-h3">{t.chH}</p>
              <div className="ct-ch">
                {t.step} <HeText text={STEP_NAME[step][lang]} lang={lang} />.
                {changed.slice(0, 2).map((b, i) => (
                  <span key={b}>
                    {' '}
                    {t.bar} {b + 1}: <bdi dir="ltr">{changedBars[i]}</bdi>.
                  </span>
                ))}
              </div>
              <Toggle className="ct-toggle" checked={showBase} onChange={setShowBase} disabled={clock.running} label={t.base} />
            </div>
            <div className="ct-card">
              <p className="ct-h3">{t.last}</p>
              {feedback ?? <p className="ct-goal">{t.noLast}</p>}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
