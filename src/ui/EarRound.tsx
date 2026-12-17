// The Ear promotion round's items (docs/SPEC-PROGRESS-MODEL.md v12.18 §3.3; owner 2026-12-18: on the shared round
// runner). The brief (Start / Later = next session), the one-round-a-session rule and the end card are the shared host's
// (App + RoundBrief.tsx, roundRun.ts: this screen is its `external` step); this screen loads on demand (lazyScreens.ts).
//   • `EarRoundScreen`: the round itself, as a lesson with no aids and no hints, one attempt per item, fresh items in
//     equal shares from E(t); the SPRT decides after each answer (min 10, max 30 items; frozen) and the lesson ends at
//     once. The record is written as the round goes (a crash leaves it to the housekeeping), Back abandons it (a fail when
//     losing, or when a resumed round is left again), and the outcome is marked `shown` and handed to the host: a pass
//     writes the level (the session-end write: shownHW, the level-up record and +100 XP); a fail says what it measured.

import { useEffect, useMemo, useRef, useState } from 'react';
import { abandonRound, earSessionsOf, localDay, MAX_ITEMS, newRound, resumeRound, roundView, type EarArea, type EarRound, type RoundOffer } from '../engine/earLevel';
import { earRoundMiss, type RoundMiss } from '../engine/roundMiss';
import { earRoundLesson, roundAfter, ROUND_SESSION_PREFIX } from '../engine/earWriters';
import { EAR_TABLE } from '../engine/progressView';
import { axisReaders, earRoundRow } from '../storage/axisRows';
import type { LevelUp } from '../engine/progressModel';
import type { InputMode, SessionState } from '../engine/session';
import type { Strings } from '../i18n/strings';
import type { Progress, Settings } from '../storage/progress';
import { axisDeviceId, writeAxisSession } from './axisWriters';
import { LessonScreen } from './Lesson';
import { store } from './services';

/** How the round ended, for the shared round host's end card (RoundBrief.tsx RoundEndCard): a pass with its level-up
 *  records, a fail with what it measured against the target and the wait in practice sessions, or left (abandoned). */
export type EarRoundOutcome = { status: 'passed'; t: number; ups: LevelUp[] } | { status: 'failed'; t: number; miss: RoundMiss } | { status: 'abandoned'; t: number };

/** §3.3 the round itself. */
export function EarRoundScreen({ t, settings, area, offer, playerName, onMode, onEnd, onProgress }: { t: Strings; settings: Settings; area: EarArea; offer: RoundOffer; playerName?: string | null; onMode: (m: InputMode) => void; /** Null: nothing to show (a resume that found no round). */ onEnd: (o: EarRoundOutcome | null) => void; onProgress: (p: Progress) => void }) {
  const me = axisDeviceId();
  // the round as it stood when this screen opened: a resume continues the same SPRT; otherwise a new record
  const [base] = useState<EarRound | null>(() => {
    const now = Date.now();
    if (offer.kind === 'resume' || offer.t === null) return null;
    return newRound({ area, t: offer.t, deviceId: me, startedAt: now, localDay: localDay(now), retry: offer.retry });
  });
  const [round0, setRound0] = useState<EarRound | null>(base);
  const latest = useRef<Pick<SessionState, 'lesson' | 'records'> | null>(null);
  const done = useRef(false);
  const sessionId = useMemo(() => `${ROUND_SESSION_PREFIX}${area}-${offer.t ?? 0}-${Date.now().toString(36)}`, [area, offer.t]);

  // a resume reads this device's abandoned round from the store; it is written back at once as "resumed" so a crash
  // during the resumed run counts as leaving it again (a fail at the next housekeeping)
  useEffect(() => {
    if (offer.kind !== 'resume' || round0) return;
    void (async () => {
      const p = await store.loadProgress();
      const own = axisReaders(p.axisRows).rounds(area).find((r) => r.deviceId === me && r.status === 'abandoned' && r.t === offer.t);
      const r = own ? resumeRound(own, me) : null;
      if (!r) return onEnd(null);
      onProgress(await store.recordAxisRows(earRoundRow(area, [{ ...r, status: 'abandoned' }])));
      setRound0(r);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // a new round is on record from its first moment (a crash before any answer is still an abandonment)
  useEffect(() => {
    if (offer.kind === 'resume' || !base) return;
    void store.recordAxisRows(earRoundRow(area, [base])).then(onProgress);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lesson = useMemo(() => (round0 ? earRoundLesson({ table: EAR_TABLE, area, t: round0.t, seed: round0.startedAt + round0.answered, n: MAX_ITEMS - round0.answered }) : null), [round0, area]);

  /** The record as stored mid-run: a resumed run stays `abandoned` (status ranks keep the merge honest). */
  const stored = (r: EarRound): EarRound => (r.status === 'open' && r.resumed ? { ...r, status: 'abandoned' } : r);
  const persist = (r: EarRound) => store.recordAxisRows(earRoundRow(area, [r])).then((p) => (onProgress(p), p));

  const finish = async () => {
    if (done.current || !round0) return;
    done.current = true;
    const now = Date.now();
    let r = latest.current ? roundAfter(round0, latest.current, now) : round0;
    if (r.status === 'open') r = abandonRound(r, now);
    if (r.status !== 'passed' && r.status !== 'failed') {
      await persist(r);
      return onEnd({ status: 'abandoned', t: r.t });
    }
    const saved = await persist({ ...r, shown: true });
    if (r.status === 'passed') {
      const { progress, result } = await writeAxisSession('ear');
      onProgress(progress);
      onEnd({ status: 'passed', ups: result.ups, t: r.t });
    } else {
      // never a bare not-yet: the answers right of those given against the round's target, and the shared retry wait in
      // practice sessions (earLevel.ts roundView, sessions-not-days)
      const rd = axisReaders(saved.axisRows);
      const v = roundView(rd.rounds(area), area, r.t, me, undefined, earSessionsOf(rd.trials(area)), Date.now());
      onEnd({ status: 'failed', t: r.t, miss: earRoundMiss(r, v.retryIn) });
    }
  };
  const leave = async () => {
    if (done.current || !round0) return onEnd(null);
    done.current = true;
    const now = Date.now();
    const r = latest.current ? roundAfter(round0, latest.current, now) : { ...round0, status: 'open' as const };
    await persist(abandonRound(r, now));
    onEnd({ status: 'abandoned', t: r.t });
  };

  if (!round0 || !lesson) return null;
  return (
    <LessonScreen
      t={t}
      lessonId="topic"
      lessonDef={lesson}
      sessionId={sessionId}
      settings={settings}
      autoStart
      playerName={playerName}
      onMode={onMode}
      onExit={() => void leave()}
      onAgain={() => void leave()}
      onNext={null}
      onProgress={onProgress}
      adapt={(s) => {
        latest.current = s;
        const r = roundAfter(round0, s, Date.now());
        // decided: the lesson ends after this answer
        return r.status !== 'open' ? s.lesson.questions.slice(0, s.index + 1) : null;
      }}
      onStep={(s) => {
        latest.current = s;
        void persist(stored(roundAfter(round0, s, Date.now())));
      }}
      onDone={() => void finish()}
    />
  );
}
