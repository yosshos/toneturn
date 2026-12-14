// The Ear promotion round (docs/SPEC-PROGRESS-MODEL.md v12.18 §3.3; owner Ear decisions 2026-11-27: the level comes from
// accumulated practice plus a short check, "Level N ready" then about two minutes of items). Its entry card on Today is
// EarRoundEntry.tsx (static); this screen loads on demand (lazyScreens.ts).
//   • `EarRoundScreen`: the round itself, as a lesson with no aids and no hints, one attempt per item, fresh items in
//     equal shares from E(t); the SPRT decides after each answer (min 10, max 30 items) and the lesson ends at once. The
//     record is written as the round goes (a crash leaves it to the housekeeping), Back abandons it (a fail when losing,
//     or when a resumed round is left again), and the outcome is shown and marked `shown`: a pass writes the level
//     (the session-end write: shownHW, the level-up record and +100 XP) and shows the moment; a fail shows one line.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { abandonRound, cooldownDays, localDay, MAX_ITEMS, newRound, resumeRound, roundView, type EarArea, type EarRound, type RoundOffer } from '../engine/earLevel';
import { earRoundMiss, roundMissText, type RoundMiss } from '../engine/roundMiss';
import { earRoundLesson, roundAfter, ROUND_SESSION_PREFIX } from '../engine/earWriters';
import { EAR_TABLE } from '../engine/progressView';
import { axisReaders, earRoundRow } from '../storage/axisRows';
import type { LevelUp } from '../engine/progressModel';
import type { InputMode, SessionState } from '../engine/session';
import type { Strings } from '../i18n/strings';
import type { Progress, Settings } from '../storage/progress';
import type { Lang } from '../engine/levelLabel';
import { axisDeviceId, writeAxisSession } from './axisWriters';
import { LevelUpMoment, markLevelUpsSeen } from './LevelUp';
import { LessonScreen } from './Lesson';
import { AxisName, axisNameText } from './AxisName';
import { MissText } from './MissText';
import { LevelText } from './LevelText';
import { store } from './services';

export type Outcome = { kind: 'passed'; ups: LevelUp[]; t: number } | { kind: 'failed'; t: number; miss: RoundMiss };

/** The round's end card: a pass names the level reached; a fail says what the round measured against its target, when
 *  the check comes back and what to practise meanwhile (never a bare not-yet; engine/roundMiss.ts). */
export function EarRoundEnd({ area, outcome, lang, onExit, children }: { area: EarArea; outcome: Outcome; lang: Lang; onExit: () => void; children?: ReactNode }) {
  const he = lang === 'he';
  return (
    <main className="panel-screen ear-round-end" data-ear-round-end={outcome.kind}>
      <section className="ov-card">
        <p>
          <AxisName course="ear" axis={area} />
        </p>
        {outcome.kind === 'passed' ? (
          <h2>{outcome.t >= 1 ? <LevelText k="reached" lang={lang} vars={{ n: outcome.t }} /> : <LevelText k="first" lang={lang} />}</h2>
        ) : (
          <>
            <h2>
              <LevelText k="roundBrief" lang={lang} vars={{ n: outcome.t }} />
            </h2>
            <p className="round-miss" data-round-miss={area}>
              <MissText text={roundMissText(outcome.miss, lang, axisNameText('ear', area))} lang={lang} />
            </p>
          </>
        )}
        <div className="sheet-actions">
          <button type="button" className="btn primary" onClick={onExit}>
            {he ? 'המשך' : 'Continue'}
          </button>
        </div>
      </section>
      {children}
    </main>
  );
}

/** §3.3 the round itself. */
export function EarRoundScreen({ t, settings, area, offer, playerName, onMode, onExit, onProgress }: { t: Strings; settings: Settings; area: EarArea; offer: RoundOffer; playerName?: string | null; onMode: (m: InputMode) => void; onExit: () => void; onProgress: (p: Progress) => void }) {
  const lang: Lang = settings.uiLang === 'he' ? 'he' : 'en';
  const me = axisDeviceId();
  // the round as it stood when this screen opened: a resume continues the same SPRT; otherwise a new record
  const [base] = useState<EarRound | null>(() => {
    const now = Date.now();
    if (offer.kind === 'resume' || offer.t === null) return null;
    return newRound({ area, t: offer.t, deviceId: me, startedAt: now, localDay: localDay(now), retry: offer.retry });
  });
  const [round0, setRound0] = useState<EarRound | null>(base);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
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
      if (!r) return onExit();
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
      return onExit();
    }
    const saved = await persist({ ...r, shown: true });
    if (r.status === 'passed') {
      const { progress, result } = await writeAxisSession('ear');
      onProgress(progress);
      setOutcome({ kind: 'passed', ups: result.ups, t: r.t });
    } else {
      // never a bare not-yet: the answers right of those given against the round's target, and the cooldown (earLevel.ts)
      const k = roundView(axisReaders(saved.axisRows).rounds(area), area, r.t, me).k;
      setOutcome({ kind: 'failed', t: r.t, miss: earRoundMiss(r, cooldownDays(k)) });
    }
  };
  const leave = async () => {
    if (done.current || !round0) return onExit();
    done.current = true;
    const now = Date.now();
    const r = latest.current ? roundAfter(round0, latest.current, now) : { ...round0, status: 'open' as const };
    await persist(abandonRound(r, now));
    onExit();
  };

  if (outcome) {
    const moments = outcome.kind === 'passed' ? outcome.ups.filter((u) => u.area !== '*' && u.to >= 1) : [];
    return (
      <EarRoundEnd area={area} outcome={outcome} lang={lang} onExit={onExit}>
        {outcome.kind === 'passed' && moments.length > 0 && <LevelUpMoment records={outcome.ups} lang={lang} onContinue={() => (markLevelUpsSeen(outcome.ups.map((u) => u.id)), setOutcome({ ...outcome, ups: [] }))} />}
      </EarRoundEnd>
    );
  }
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
