// The practice run of a phrase (SPEC-PHRASE-STUDIO §7.2, §8.1–8.3) on the drills engine: free time, quarters, then the
// tempo ladder with count-in, click and the now-cue (DrillTake), live marks on the notes, one-line feedback
// (TakeReview), the worst bar looped at 90 %, the ladder strip of this key. Each take is measured and handed to the
// app (XP with the phrase's own difficulty and daily cap, the rating event, the diary).

import { tempoMark } from '../../engine/drills/isoLatin';
import { useRef, useState } from 'react';
import { hasDrawTable } from '../../engine/drills/switchLines';
import type { Drill, ItemState, PlayedNote, TakeMetrics } from '../../engine/drills/types';
import { withDiag } from '../../engine/diagnose';
import { shadowDiag } from '../diagSite';
import { defaultChannel } from '../../engine/drills/channel';
import { LIST_RAISE_AFTER, newItem, type LadderResult } from '../../engine/drills/ladder';
import { applyListTake, listChalStart, listOpen, ownListTake, type ListChal } from '../../engine/drills/exerciseGroup';
import { OwnTempo, heldBy, useOwnSteps, useStepsAtTake } from '../OwnTempo';
import { SESSION_MIN } from '../../engine/drills/coach';
import { chalLabel } from '../../engine/challenge';
import { QUARTERS_BPM, skipRubato, withStageTake } from '../../engine/drills/rubato';
import { passCents } from '../../engine/vocal';
import { loopBpm, sliceDrill, touchBars } from '../../engine/drills/slice';
import { notesPerBeat } from '../../engine/drills/analyze';
import { slowerBpm } from '../../engine/drills/tempoRule';
import { RUN_LINES } from '../../engine/drills/coachPhrases';
import { bestBpmOf, reachedAt } from '../../engine/drills/itemStatus';
import type { RatingEvent } from '../../engine/rating';
import type { Lick, LickBook, LickInstrument } from '../../engine/licks';
import type { Settings } from '../../storage/progress';
import { barSpanBeats, finalHand, keyOrder, keyStage, keyStartBpm, phraseDrill, phraseHasQuarters, phraseNeck, phraseQuartersDrill, phraseRungs, planOf, type Hand } from '../../engine/encore/phrase';
import { midi } from '../../speech/midi';
import { phraseTake, type TakeOutcome } from '../../engine/encore/connect';
import { DrillTake } from '../DrillTake';
import { RubatoTake } from '../RubatoTake';
import { TakeReview } from '../TakeReview';
import { DiagLine } from '../DiagLine';
import { lineShown } from '../../engine/diagnose/cases';
import { DrillScore, drillSettingsOf } from '../Drills';
import { calOf } from '../LickTrainer';
import { barMarks, worstBar } from '../ErrorMap';
import { KeyB, Tempo, kName, type Lang } from './bits';
import { LickShareButton } from '../LickShare';
import type { LiveTake } from '../../engine/drills/liveGrade';
import { keepPhrase } from '../../engine/encore/takeSource';
import { badge } from '../../engine/encore/difficulty';
import { postPhraseYours } from '../../cloud/community';
import { recordTakeAnalysis } from '../../storage/analysis';
import { hasFingering } from '../../engine/drills/ownFingering';
import { FingerKeys } from '../OwnFingering';
import { NewBestTempo, newBestOf } from '../studio/NewBestTempo';
import { HF_OFF, hfShown, hfStep, useHandsFree } from '../handsFree';
import { sumTakeOf } from '../session/ListDebrief';
import type { DrillSumTake } from '../../engine/drills/sessionEnd';
import { T } from './bits';

export type EncoreTakeFn = (st: ItemState, evs: RatingEvent[], xp: number, m: { verdict: string; hands: string; cv: number | null }) => void;

export function EncoreRun({
  lang,
  settings,
  l,
  keyPc,
  hand: hand0,
  items,
  inst = 'piano',
  onTake,
  onBook,
  onYours,
  onNextKey,
  onSum,
}: {
  /** The session's end screen (ListDebrief, the one session frame): each take as the shared summary keeps it, with its XP. */
  onSum?: (t: DrillSumTake, xp: number) => void;
  lang: Lang;
  settings: Settings;
  l: Lick;
  keyPc: number;
  hand?: Hand;
  items: Record<string, ItemState>;
  inst?: LickInstrument;
  onTake: EncoreTakeFn;
  onBook: (b: LickBook) => void;
  onYours: () => void;
  onNextKey: (key: number, hand: Hand) => void;
  onClose?: () => void;
}) {
  const he = lang === 'he';
  const hand = hand0 ?? finalHand(l);
  // §5.6: a phrase planned with fingering shows its numbers, whatever the drills' own "show fingering" switch says
  const ds = planOf(l).fingering && (inst ?? 'piano') === 'piano' ? { ...drillSettingsOf(settings), showFingering: true } : drillSettingsOf(settings);
  const cal = calOf(settings);
  const local = useRef<Record<string, ItemState>>({});
  const all = (): Record<string, ItemState> => ({ ...items, ...local.current });
  // key k's phrase drill (the one builder: this key's and the next key's preview)
  const drillOf = (k: number): Drill => {
    const d0 = phraseDrill(l, k, hand, { inst, startBpm: keyStartBpm(l, all(), k, inst, hand), band: planOf(l).band });
    // sung: the course's pass band at the phrase's own rating (passCents: 65 ¢ below 1300, 60 ¢ from 1300) — sungPitch.ts
    return inst === 'voice' ? { ...d0, sungTolCents: passCents(badge(l, 'voice').D) } : d0;
  };
  const drill: Drill = drillOf(keyPc);
  const stateOf = () => local.current[drill.itemId] ?? items[drill.itemId] ?? newItem(drill);
  const plan = planOf(l);
  const [bpm, setBpm] = useState(() => Math.max(drill.startBpm, Math.min(plan.goalBpm, stateOf().goalBpm || drill.startBpm)));
  // owner 2026-12-10: the shared challenge take (../../engine/challenge.ts) on the tempo stage — the next take's, when one is due
  const chal = useRef<ListChal>(listChalStart());
  const [chalNext, setChalNext] = useState(false);
  // SPEC-PRACTICE-LOOP §3.7: the learner's own tempo on the tempo stage (the shared control; `bpm` stays the coach's ask)
  const [ownSteps, setOwnSteps] = useOwnSteps('encore');
  const [res, setRes] = useState<{ m: TakeMetrics; lad: LadderResult | null; out: TakeOutcome; stage: 'free' | 'quarters' | 'tempo'; line: string; bpm: number } | null>(null);
  const [take, setTake] = useState(0);
  const [again, setAgain] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [live, setLive] = useState<LiveTake | null>(null);
  const [counting, setCounting] = useState(false);
  const ownRunning = !res && (counting || beat >= 0);
  const stepsAt = useStepsAtTake(ownSteps, ownRunning);
  const [loop, setLoop] = useState<{ bar: number; res: TakeMetrics | null } | null>(null);
  const session = useRef(Date.now().toString(36));
  // The new-best-tempo moment: a tempo take above the key's previous best; one tap closes it.
  const [best, setBest] = useState<{ bpm: number; prev: number } | null>(null);
  const n = useRef(0);
  // practice flows (owner 2026-11-25): after a take one line, then the next take follows by itself (a sung phrase keeps
  // its buttons); the review's buttons stay and take over
  const hfx = useHandsFree(lang);
  const hfOn = !HF_OFF && inst !== 'voice' && !drill.sung;
  const played = useRef<PlayedNote[]>([]);
  const book = useRef<LickBook | undefined>(settings.lickBook);
  const stage = keyStage(l, all(), keyPc, inst, hand, phraseHasQuarters(drill));
  const takeDrill = stage === 'quarters' ? phraseQuartersDrill(drill) : drill;
  const order = keyOrder(l, plan, inst);
  const ki = order.indexOf(keyPc);
  const rungs = phraseRungs({ startBpm: drill.startBpm, goalBpm: plan.goalBpm });
  // §3.7: the take at the learner's own tempo (the one resolver; Encore's goal is the hard top) — faster arms a
  // self-announced challenge for the take
  const ownOf = (steps = stepsAt) => ownListTake(chal.current, { drill, ask: bpm, steps, target: plan.goalBpm, cap: plan.goalBpm, st: stateOf(), now: Date.now() });
  const ownNow = ownOf();
  // the control shows the learner's current choice at once (owner 2026-12-11), the take keeps the marks it started with
  const ownCtl = ownOf(ownSteps).plan;
  // SPEC-PRACTICE-LOOP P8 (Q7): a known key's first tempo take in a later session is the warm-up, then the measuring take
  // (exerciseGroup listOpen, the one rule of every list run; Encore's untimed first stage is keyStage)
  const open = stage ? null : listOpen(chal.current, stateOf(), drill, { now: Date.now(), ask: bpm, meet: false });
  const fixed = open && open.kind !== 'work' && open.kind !== 'meet' ? open.bpm : null;
  const playBpm = fixed ?? (ownNow.plan.kind === 'fast' || ownNow.plan.kind === 'slow' ? ownNow.plan.bpm : bpm);

  const settle = (m: TakeMetrics, st: 'free' | 'quarters' | 'tempo', usedBpm: number, p: PlayedNote[]) => {
    played.current = p;
    // SPEC-DIAGNOSTIC-FEEDBACK Phase 1a (shadow): the take's diagnosis on `m.diag` and a DiagTrace (rhythm only when timed)
    // the channel defaultChannel gives this phrase: Encore's phrase drill (phraseDrill: family 'licks') is always shown
    // with its notation, never hidden-and-heard and never from memory, so this is 'page-known' and D4 leaves it alone
    const dg = shadowDiag({ site: 'encore', drill, takeDrill: st === 'quarters' ? takeDrill : drill, m, played: p, clickBpm: usedBpm, timed: st !== 'free', channel: defaultChannel(drill, stateOf()) });
    const before = all();
    const st0 = stateOf();
    let lad: LadderResult | null = null;
    let next: ItemState;
    let chalBpmNext: number | null = null;
    const wasChal = chalNext;
    const arm = st === 'tempo' ? ownOf() : null;
    const opened = st === 'tempo' && open && open.kind !== 'work' && open.kind !== 'meet' ? open : null;
    const ownKind = !opened && arm && (arm.plan.kind === 'fast' || arm.plan.kind === 'slow') ? arm.plan.kind : null;
    if (st === 'tempo') {
      const r = applyListTake(before, st0, m, usedBpm, new Date().toISOString(), ds, { targetBpm: plan.goalBpm, slower: usedBpm < (st0.goalBpm ?? 0) * 0.99, vary: hasDrawTable(drill.spec), raiseAfter: LIST_RAISE_AFTER, ...(ownKind === 'slow' ? { own: 'slow' as const } : {}) }, arm!.chal, { npb: notesPerBeat(drill), minutes: SESSION_MIN, now: Date.now(), cap: plan.goalBpm, drill, ask: bpm, ...(opened ? { open: opened } : {}) });
      chal.current = r.chal;
      lad = r.lad;
      if (r.next.challenge) chalBpmNext = r.next.bpm;
      setChalNext(r.next.challenge);
      next = lad.state;
      const nb = newBestOf(st0.cleanBpm, next.cleanBpm, m.verdict === 'clean');
      if (nb) setBest(nb);
      // MEASUREMENT-AUDIT B13: the flagship phrase practice shapes the player profile too (tempo takes only)
      void recordTakeAnalysis(drill, m, usedBpm).catch(() => {});
    } else next = withStageTake(st0, st, m);
    local.current[drill.itemId] = next;
    const after = { ...before, [drill.itemId]: next };
    const out = phraseTake({ l, key: keyPc, hand, inst, stage: st, m, bpm: usedBpm, before, after, book: book.current, now: new Date().toISOString(), sessionId: session.current, index: n.current++ });
    book.current = out.book;
    onTake(next, out.events, out.xp, { verdict: m.verdict, hands: hand, cv: null });
    const kn = kName(keyPc, !!l.minor);
    onSum?.(sumTakeOf({ drill: st === 'quarters' ? takeDrill : drill, m, bpm: usedBpm, before: st0, after: next, target: plan.goalBpm, title: { en: `${T(l.name, 'en')} · ${kn}`, he: `${T(l.name, 'he')} · ${kn}` }, untimed: st !== 'tempo' }), out.xp);
    onBook(out.book);
    // the one phrase source (coachPhrases RUN_LINES)
    const ks = st === 'tempo' || m.verdict !== 'clean' ? undefined : keyStage(l, after, keyPc, inst, hand, phraseHasQuarters(drill));
    const line =
      st === 'tempo'
        ? lad!.message[lang]
        : (m.verdict !== 'clean' ? RUN_LINES.noRushAgain() : ks === 'quarters' ? RUN_LINES.quartersNext() : ks === null ? RUN_LINES.readyForTempo(next.goalBpm || drill.startBpm) : RUN_LINES.oneMoreFree())[lang];
    setRes({ m: withDiag(m, dg), lad, out, stage: st, line: out.bonus || out.completion ? `${line} +${out.bonus + out.completion} XP` : line, bpm: usedBpm });
    if (lad) setBpm(chalBpmNext ?? (opened?.kind === 'warm' ? lad.next.bpm : Math.max(drill.startBpm, Math.min(plan.goalBpm, lad.next.bpm))));
    if (hfOn && !out.yours) {
      // a slower redo at the graded drop (§9.2a, hfStep `bpm`)
      const redo = (slower = false, to?: number) => (setRes(null), setAgain(true), slower && to !== undefined && setBpm(to), setTake((t) => t + 1));
      if (st !== 'tempo') {
        // free time / quarters: the next take follows (the stage moves on by itself once it is clean)
        hfx.schedule(m.verdict === 'clean' ? RUN_LINES.clean() : RUN_LINES.noRush(), m.verdict === 'clean', () => redo());
      } else {
        // the tempo ladder: faster when it climbs, the next key once this key reached the goal, else again / slower
        const atGoal = m.verdict === 'clean' && usedBpm >= plan.goalBpm - 0.5 && (next.passLog?.length ?? 0) >= 3;
        // a challenge comes next, or one was just played: the next take at the tempo set above (a missed one costs nothing:
        // no slower redo); a clean one at the goal moves on like any clean take there (never held at the goal)
        // (§3.7: a missed take at the learner's own tempo costs nothing either — the same take again, the coach's ask kept)
        // (the warm-up and the measuring take: the next take is the one the rule sets — the measuring take, or the ladder)
        if (opened || chalBpmNext !== null || (wasChal && !atGoal) || (ownKind && m.verdict !== 'clean')) {
          hfx.schedule(lad!.message, m.verdict === 'clean', () => redo());
          return;
        }
        const p = hfStep(m, { raise: lad && lad.next.action === 'raise' ? Math.min(plan.goalBpm, lad.next.bpm) : null, mem: hfx.miss, itemId: drill.itemId, stay: !atGoal, next: atGoal ? { en: 'the next key', he: 'הסולם הבא' } : null, bpm: usedBpm, start: drill.startBpm });
        hfx.schedule(p.line, p.clean, () => (p.step === 'next' ? nextAfter() : redo(p.step === 'slower', p.bpm)), { ahead: p.step === 'next' });
      }
    }
    if (out.yours) {
      // friends' activity (flagged until the server migration is applied: postPhraseYours)
      const b = badge(l, inst);
      void postPhraseYours(l.id, { grade: b.grade, bpm: plan.goalBpm, inst }).catch(() => {});
      window.setTimeout(onYours, 900);
    }
  };

  /** The next key not passed (else the next in order; else this one). */
  const nextKeyOf = (): number => {
    const a = all();
    const keys = keyOrder(l, plan, inst);
    const idx = keys.indexOf(keyPc);
    const rest = [...keys.slice(idx + 1), ...keys.slice(0, idx)];
    return rest.find((k) => (a[phraseDrill(l, k, hand, { inst }).itemId]?.passLog?.length ?? 0) < 3) ?? rest[0] ?? keyPc;
  };
  // owner 2026-12-10 (the screen matches the words): once the line says "the next key" that key is on screen (handsFree
  // hfShown, the one next-item preview of every list run) — its staff, its key chip, its stage and tempo, no old marks
  const sv = hfShown(keyPc, res ? nextKeyOf() : null, { ahead: hfx.ahead });
  const ahead = sv.ahead
    ? (() => {
        const k = sv.item;
        const d = drillOf(k);
        const st = local.current[d.itemId] ?? items[d.itemId] ?? newItem(d);
        const stg = keyStage(l, all(), k, inst, hand, phraseHasQuarters(d));
        return { key: k, drill: stg === 'quarters' ? phraseQuartersDrill(d) : d, stage: stg, bpm: stg === 'quarters' ? QUARTERS_BPM : Math.max(d.startBpm, Math.min(plan.goalBpm, st.goalBpm || d.startBpm)) };
      })()
    : null;
  const hKey = ahead ? ahead.key : keyPc;
  const hStage = ahead ? ahead.stage : stage;
  const hBpm = ahead ? ahead.bpm : playBpm;
  const head = (
    <div className="enc-run-head" data-run-key={hKey} data-run-hand={hand} {...(ahead ? { 'data-hf-ahead': ahead.key } : {})}>
      <span className="ch on enc-key">
        <KeyB k={hKey} minor={!!l.minor} />
      </span>
      <span className="ch" data-stage={hStage ?? 'tempo'}>
        {hStage === 'free' ? (he ? 'בלי קצב' : 'Free time') : hStage === 'quarters' ? <Tempo bpm={QUARTERS_BPM} /> : (
          <bdi dir="ltr">
            {l.meter === 6 ? '♪' : '♩'}
            {hBpm} → {plan.goalBpm}
          </bdi>
        )}
      </span>
      {chalNext && !stage && !ahead && (
        <span className="ch on enc-chal" data-run-challenge={bpm}>
          {/* 2026-12-11: the chip is the tempo ("Challenge: ♩N"), a follow-up too — the hands-free line says it was close */}
          <bdi>{chalLabel(bpm, he ? 'he' : 'en')}</bdi>
        </span>
      )}
      {(inst === 'guitar' || inst === 'bass') && (
        <span className="ch gh" data-run-pos={phraseNeck(l, hKey, inst).pos}>
          {phraseNeck(l, hKey, inst).pos ? <>{he ? 'פוז׳' : 'pos.'} <bdi dir="ltr">{phraseNeck(l, hKey, inst).pos}</bdi></> : he ? 'פתוחה' : 'open'}
        </span>
      )}
      {inst === 'piano' && (hand !== 'R' || l.lh?.length) ? <span className="ch gh">{hand === 'R' ? (he ? 'יד ימין' : 'RH') : hand === 'L' ? (he ? 'יד שמאל' : 'LH') : he ? 'שתי ידיים' : 'Hands'}</span> : null}
      <span className="grow" />
      <small className="tiny">
        {he ? 'סולם' : 'Key'} <bdi dir="ltr">{(ahead ? order.indexOf(ahead.key) : ki) + 1}</bdi> {he ? 'מתוך' : 'of'} <bdi dir="ltr">{order.length}</bdi>
      </small>
    </div>
  );
  const strip = (
    <ol className="enc-ladder" dir="ltr" aria-label={he ? 'שלבי טמפו' : 'tempo steps'} data-ladder-rungs={rungs.length}>
      {rungs.map((r) => {
        const done = reachedAt(bestBpmOf(stateOf()), r);
        const cur = !stage && !done && r <= bpm + 1 && rungs.filter((x) => x <= bpm + 1).pop() === r;
        return (
          <li key={r} className={`${done ? 'done' : ''} ${cur ? 'cur' : ''}`}>
            <bdi dir="ltr">{r}</bdi>
          </li>
        );
      })}
    </ol>
  );

  if (loop) {
    const ld = sliceDrill(drill, loop.bar, loop.bar);
    const lb = loopBpm(bpm, notesPerBeat(drill), drill.startBpm);
    return (
      <div className="drill-run enc-run" data-drill={drill.itemId} data-loop={loop.bar + 1}>
        {head}
        <p className="loop-bar">
          <b>{he ? 'לולאה' : 'Loop'}</b> {he ? 'תיבה' : 'bar'} <bdi dir="ltr">{loop.bar + 1}</bdi> · <Tempo bpm={lb} eighth={l.meter === 6} />
          <button className="link" onClick={() => (setLoop(null), setTake((t) => t + 1))}>
            {he ? 'כל המשפט' : 'Whole phrase'}
          </button>
        </p>
        <DrillScore drill={ld} ds={ds} result={loop.res} beat={loop.res ? -1 : beat} lang={lang} bpm={lb} live={loop.res ? null : live} cue={!loop.res && counting} />
        {!loop.res ? (
          <DrillTake key={`loop:${take}`} autoStart drill={ld} bpm={lb} lang={lang} cal={cal} onDone={(m) => (setBeat(-1), setLoop({ ...loop, res: m }))} onBeat={setBeat} liveMarks onLive={setLive} onCount={setCounting} drumsOk={settings.headphones} />
        ) : (
          <TakeReview drill={drill} cal={cal} m={loop.res} lang={lang} onAgain={() => (setLoop({ ...loop, res: null }), setTake((t) => t + 1))} onNext={() => (setLoop(null), setTake((t) => t + 1))} nextLabel={he ? 'כל המשפט' : 'Whole phrase'} />
        )}
      </div>
    );
  }

  const bm = res && res.stage === 'tempo' ? barMarks(takeDrill, res.m) : [];
  const wb = worstBar(bm, res && res.stage === 'tempo' ? touchBars(takeDrill, res.m) : undefined);
  // the next key not passed; else stay
  const nextAfter = () => onNextKey(nextKeyOf(), hand);
  return (
    <div className="drill-run enc-run" data-drill={drill.itemId} data-run-stage={stage ?? 'tempo'}>
      {head}
      {ahead ? (
        <DrillScore drill={ahead.drill} ds={ds} beat={-1} lang={lang} bpm={ahead.bpm} live={null} cue={false} loop={null} />
      ) : (
        <DrillScore drill={takeDrill} ds={ds} result={res?.m} beat={res ? -1 : beat} lang={lang} bpm={stage === 'quarters' ? QUARTERS_BPM : playBpm} live={res ? null : live} cue={!res && counting} loop={res && wb !== null ? [wb, wb] : null} />
      )}
      {!res && !stage && strip}
      {/* SPEC-PRACTICE-LOOP §3.7: the own-tempo control on the tempo stage (between takes; disabled while one runs) */}
      {/* owner 2026-12-11: always there — the untimed stages and a coach's challenge say why the choice waits */}
      <OwnTempo lang={he ? 'he' : 'en'} plan={stage ? { ...ownCtl, kind: 'coach', hold: 'untimed' } : heldBy(ownCtl, open)} coach={bpm} steps={ownSteps} onSteps={setOwnSteps} running={ownRunning} className="enc-own" />
      {/* Studio look: the next key and its finger (small), when the phrase shows fingering on the piano. */}
      {!res && stage !== 'free' && ds.showFingering && (inst ?? 'piano') === 'piano' && hasFingering(takeDrill) && <FingerKeys drill={takeDrill} beat={beat} lang={lang} />}
      {!res && stage && (
        <p className="drill-stage enc-run-stage" data-rubato-stage={stage}>
          <b>{stage === 'free' ? (he ? 'בלי קצב — הצלילים בלבד' : 'Free time — the notes only') : he ? `ברבעים, ${tempoMark(60, 'he')}` : 'Quarters at ♩60'}</b>
          <button
            className="link"
            onClick={() => {
              const next = skipRubato(stateOf());
              local.current[drill.itemId] = next;
              onTake(next, [], 0, { verdict: 'skip', hands: hand, cv: null });
              setTake((t) => t + 1);
            }}
            data-rubato-skip="1"
          >
            {he ? 'לדלג לטמפו' : 'Skip to tempo'}
          </button>
        </p>
      )}
      {!res && stage === 'free' && <RubatoTake key={`free:${take}`} autoStart={again} drill={drill} lang={lang} cal={cal} onDone={(m, p) => (setBeat(-1), settle(m, 'free', 0, p))} onBeat={setBeat} />}
      {!res && stage === 'quarters' && <DrillTake key={`q:${take}`} autoStart={again} drill={takeDrill} bpm={QUARTERS_BPM} lang={lang} cal={cal} onDone={(m, p) => (setBeat(-1), settle(m, 'quarters', QUARTERS_BPM, p))} onBeat={setBeat} liveMarks onLive={setLive} onCount={setCounting} drumsOk={settings.headphones} />}
      {!res && !stage && <DrillTake key={`t:${take}`} autoStart={again} drill={drill} bpm={playBpm} lang={lang} cal={cal} onDone={(m, p) => (setBeat(-1), settle(m, 'tempo', playBpm, p))} onBeat={setBeat} liveMarks={ds.liveMarks !== 'never'} onLive={setLive} onCount={setCounting} drumsOk={settings.headphones} />}
      {res && hfx.bar}
      {/* (the next key on screen: the take just played keeps only the bar's line — Pause brings its review back) */}
      {res && !ahead && (
        <div onClickCapture={hfx.takeOver} className="enc-review">
        <TakeReview
          drill={drill}
          cal={cal}
          diagLine={res.m.diag && lineShown(res.m.diag) ? <DiagLine line={res.m.diag.line} lang={lang} /> : undefined}
          m={res.m}
          lang={lang}
          free={res.stage === 'free'}
          next={res.line}
          onAgain={() => (setRes(null), setAgain(true), setTake((t) => t + 1))}
          onSlower={res.stage === 'tempo' ? () => (setRes(null), setAgain(true), setBpm((b) => slowerBpm(b, notesPerBeat(drill), drill.startBpm)), setTake((t) => t + 1)) : undefined}
          onLoop={res.stage === 'tempo' && wb !== null && bm.length > 1 ? () => setLoop({ bar: wb, res: null }) : undefined}
          loopLabel={wb !== null ? `${wb + 1}` : undefined}
          onNext={nextAfter}
          share={res.stage === 'tempo' && res.m.verdict === 'clean' ? <LickShareButton compact lang={lang} info={{ title: l.name[lang], key: kName(keyPc, !!l.minor), bpm: Math.round(res.m.bpm || res.bpm), drill, by: settings.nickname }} /> : undefined}
          onKeep={
            played.current.length >= 3 && res.stage === 'tempo'
              ? () => keepPhrase({ kind: 'phrase', instrument: inst, title: l.name, source: midi.devices.length && inst === 'piano' ? 'midi' : 'mic', notes: played.current.map((p) => ({ pitch: p.pitch, on: p.on, off: p.off, vel: p.vel })), bpm: res.m.bpm || bpm, t0: 0, meter: drill.meter, graded: true, itemId: drill.itemId, ...(drill.chart ? { chart: drill.chart.join(' | ') } : {}) }, wb !== null ? barSpanBeats(l, wb) : null)
              : undefined
          }
        >
          {res.line && <p className="enc-after" data-after-line="1">{res.line}</p>}
        </TakeReview>
        </div>
      )}
      {best && <NewBestTempo lang={lang} bpm={best.bpm} prev={best.prev} title={l.name[lang]} onClose={() => setBest(null)} />}
    </div>
  );
}
