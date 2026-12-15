// A path / Ear lesson's end on the ONE session frame (engine unification wave 1, memory unified-debrief): the frame's lead
// says "Lesson complete" and the score, with the pace line; the facts card holds the score, the stars, right the first
// time, the XP and the answer time (engine/sessionFrame/summary.ts lessonFrame). The lesson's own blocks follow: the
// coach's insight (and its AI line, the pair that keeps coming back), the one review target, the answers with Replay /
// Yours vs right (their marks have a legend), the weekly puzzle's stats, the next step and the off-plan note. Next lesson
// (or Again) and Home are the frame's action bar; Drill these, Keep practising and Again sit in a row above it.

import { useEffect, useState } from 'react';
import { BidiText } from '../BidiText';
import { el } from '../../i18n/elementsText';
import { Icon } from '../icons';
import { sessionInsight } from '../../engine/coach';
import { pairWeeks, profileDigest } from '../../engine/analysis/profile';
import { AiCoachLine } from '../AiExplain';
import { loadProfileHistory, refreshProfile } from '../../storage/profile';
import { LevelStatsLine } from '../LevelStats';
import type { RatingChange } from '../../engine/rating';
import { displayNote } from '../../engine/pitch';
import { compareStimulus } from '../../engine/lesson';
import { songById } from '../../engine/songs';
import { summary } from '../../engine/session';
import type { LessonView } from '../../game/controller';
import { answerShort, capItems, capWords, choiceLabel, giveText, LESSON_META, questionBadge } from '../../game/content';
import type { Strings } from '../../i18n/strings';
import { namingFor, type Settings } from '../../storage/progress';
import { Note, withNote } from '../bits';
import { median } from '../../engine/scoring';
import { AnyNoteHint, useAnyNote } from '../anyNote';
import { itemPoints, paceTarget, sectionScore } from '../../engine/fluency';
import { countNoun } from '../../engine/plural';
import { lessonFrame } from '../../engine/sessionFrame/summary';
import { SessionOffNote } from '../CrossCredit';
import { endSitting, noteAudience } from '../dayCreditStore';
import { SessionFrame } from './SessionFrame';

const fill = (s: string, v: Record<string, string | number>) => Object.entries(v).reduce((a, [k, x]) => a.replaceAll(`{${k}}`, String(x)), s);
const same = (s: string) => ({ en: s, he: s });

interface Props {
  t: Strings;
  view: LessonView;
  settings: Settings;
  onReplay: (i: number) => void;
  onAgain: () => void;
  onHome: () => void;
  onNext: (() => void) | null;
  nextLabel?: string;
  /** A second action under the main one (the recap of a path step inside a workout: Continue workout). */
  secondary?: { label: string; open: () => void };
  /** Rating change of this session (spec L.3); null until saved. */
  rating?: { change: RatingChange; peakBefore: number | null } | null;
  /** Play your (wrong) answer, then the right one. */
  onCompare?: (i: number) => void;
  playerName?: string | null;
  /** Total XP before and after this session (level bar); null until saved. */
  xpTotals?: { before: number; after: number } | null;
  /** Something covers the debrief (the streak screen): a note on the keys waits until it is uncovered. */
  covered?: boolean;
  /** Slice 7: "Drill these N" — a short session of the misses. */
  drill?: { n: number; open: () => void };
  /** SPEC-PATH-TODAY-PRACTICE §3.1: a path step opened by this session — the closing note and "Keep practising now". */
  stepOpen?: { open: () => void };
}

export function LessonDebrief({ t, view, settings, onReplay, onCompare, onAgain, onHome, onNext, nextLabel, secondary, playerName, covered = false, drill, stepOpen }: Props) {
  const s = view.session;
  const sm = summary(s);
  // SPEC-CROSS-MODULE-CREDIT §4: an Ear or path session's off-plan note shows here once; leaving the debrief (Again, Next,
  // Home) starts a new sitting
  useEffect(() => () => endSitting('ear'), []);
  // The coach's note (SPEC-AI §2): phrased from this session's numbers and the player profile — never a new grade.
  const [digest, setDigest] = useState<ReturnType<typeof profileDigest> | null>(null);
  useEffect(() => {
    let live = true;
    void refreshProfile().then(
      (p) => live && setDigest(profileDigest(p)),
      () => live && setDigest({ strengths: [], patterns: [], resolved: [] }),
    );
    return () => {
      live = false;
    };
  }, []);
  const lang = settings.uiLang;
  const L: 'en' | 'he' = lang === 'he' ? 'he' : 'en';
  const nm = namingFor(settings.naming, lang);
  const meta = LESSON_META[s.lesson.id];
  const bb = displayNote({ letter: 'B', acc: -1 }, nm, lang);
  const eb = displayNote({ letter: 'E', acc: -1 }, nm, lang);
  // One concrete review target: the first question not answered right on the first try.
  const missed = s.records.findIndex((r) => r.outcome !== 'correct');
  let rec: React.ReactNode;
  if (missed < 0) rec = withNote(meta.tip[lang], bb, eb);
  else {
    const q = s.lesson.questions[missed];
    const b = questionBadge(q, lang, nm);
    rec = (
      <>
        {t.review}: {b.key && <Note>{displayNote(b.key, nm, lang)}</Note>} <BidiText text={b.text} /> → <b>{q.kind === 'sing' ? `${t.round} ${missed + 1}` : answerShort(q, q.answer, lang, nm)}</b>
        {s.lesson.id === 'bflat-two-homes' && (
          <>
            <br />
            {withNote(q.kind === 'degree' && q.answer === 5 ? t.recReview : t.recReviewBb, bb, eb)}
          </>
        )}
      </>
    );
  }
  const times = s.records.flatMap((r) => r.attempts.filter((a) => a.correct && a.timeMs != null).map((a) => a.timeMs as number));
  const medianMs = median(times);
  // Fluency score (engine/fluency.ts): right, without replays, within your pace goal.
  const paced = s.pace?.on ?? true;
  const fl = sectionScore(s.lesson.questions, s.records, s.pace?.profile, paced);
  const goals = s.lesson.questions
    .map((q, i) => ({ q, a: s.records[i].attempts[0] }))
    .filter(({ a }) => a)
    .map(({ q, a }) => paceTarget(q, a.modality ?? (a.via === 'voice' ? 'voice' : 'buttons'), s.pace?.profile));
  const goalMs = median(goals);
  const lacks: string[] = [];
  if (fl.score < 100) {
    const wrong = s.records.filter((r) => r.outcome !== 'correct' && r.outcome !== 'skipped').length;
    if (wrong) lacks.push(fill(t.lackWrong, { n: wrong }));
    if (fl.replays) lacks.push(fill(t.lackReplays, { n: fl.replays }));
    const slow = s.records.filter((r) => r.outcome === 'correct').length - fl.onPace;
    if (paced && slow > 0) lacks.push(fill(t.lackSlow, { n: slow }));
  }
  // the pace line: the frame's small line (the goal and how many were on pace; what lacked)
  const paceSmall = [
    goalMs !== null && paced && fl.onPace > 0 ? `${t.paceGoal} ${(goalMs / 1000).toFixed(1)}s · ${fl.onPace}/${fl.total} ${L === 'he' ? 'בקצב' : 'on pace'}` : '',
    lacks.length ? `${t.lackPrefix} ${lacks.join(' · ')}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const frame = lessonFrame({
    title: same(meta.title[lang].replace(/\{n\}/g, bb).replace(/\{k\}/g, '')),
    done: same(t.recapTitle),
    score: fl.score,
    stars: fl.stars,
    firstTry: sm.firstTry,
    total: sm.total,
    xp: sm.xp,
    medianMs,
    labels: {
      score: same(t.sectionScore.charAt(0).toUpperCase() + t.sectionScore.slice(1)),
      stars: same(t.stars.charAt(0).toUpperCase() + t.stars.slice(1)),
      accuracy: same(el('accuracy', lang)),
      xp: same(t.xp),
      time: same(el('time', lang)),
    },
    small: paceSmall ? same(paceSmall) : null,
  });
  // Hands on the instrument (owner 2026-11-21): a note / any key = the next lesson.
  useAnyNote(!covered && !!onNext, () => onNext?.());
  // Personal insight (spec X.4): the pair you mixed up most, or praise.
  const misses = s.records.flatMap((r, qi) => r.attempts.filter((a) => !a.correct).map((a) => ({ q: qi, given: a.answer })));
  const answered = s.records.filter((r) => r.attempts.length > 0);
  const ins = sessionInsight(s.lesson.questions, misses, answered.filter((r) => r.attempts[0]?.correct).length, answered.length, lang, playerName ?? null);
  const legend =
    L === 'he'
      ? [
          ['✓', 'נכון'],
          ['✗', 'שגוי'],
          ['–', 'דילוג'],
          ['12', 'נקודות'],
        ]
      : [
          ['✓', 'right'],
          ['✗', 'wrong'],
          ['–', 'skipped'],
          ['12', 'points'],
        ];
  return (
    <SessionFrame
      mode="exit"
      frame={frame}
      lang={L}
      onBack={onHome}
      onDone={onNext ?? onAgain}
      doneLabel={onNext ? same(nextLabel ?? t.nextLesson) : same(t.again)}
      doneData={onNext ? { 'data-recap-continue': '1' } : { 'data-recap-again': '1' }}
      second={{
        label: same(t.home),
        go: onHome,
        data: { 'data-recap-home': '1' },
      }}
      data={{
        'data-recap': '1',
        'data-debrief': 'lesson',
        'data-score': String(fl.score),
      }}
      offPlan={
        <>
          <p className={`sf-card sf-block coach-insight ${ins.kind}`} data-insight={ins.kind}>
            {ins.kind === 'flawless' && fl.score < 100 ? t.flawlessNotFast : ins.text}
          </p>
          {ins.pair && <PairStreak pair={ins.pair} lang={L} />}
          {answered.length >= 3 && (
            <AiCoachLine
              kind="card"
              className="sf-card sf-block"
              lang={L}
              naming={settings.naming === 'solfege' ? 'solfege' : 'letter'}
              label={L === 'he' ? 'המאמן' : 'Coach'}
              context={
                digest && {
                  session: meta.title.en,
                  questions: answered.length,
                  rightFirstTry: answered.filter((r) => r.attempts[0]?.correct && !r.hinted).length,
                  score: fl.score,
                  trickyPair: ins.pair ? `${ins.pair.a} vs ${ins.pair.b}` : undefined,
                  profile: {
                    strengths: digest.strengths.slice(0, 2),
                    patterns: digest.patterns.slice(0, 3),
                  },
                }
              }
            />
          )}
          <section className="sf-card sf-block rec-card">
            <h3>{t.recommendation}</h3>
            <p>{rec}</p>
          </section>
        </>
      }
      extra={
        <>
          <section className="sf-card sf-block" aria-label={L === 'he' ? 'התשובות שלך' : 'Your answers'} data-recap-answers="1">
            <ol className="recap-list">
              {s.lesson.questions.map((q, i) => {
                const r = s.records[i];
                const ok = r.outcome === 'correct' || r.outcome === 'correct-retry';
                const b = questionBadge(q, lang, nm);
                // A few words however long the item (sequences, dictations, entered notes: answerShort / capWords).
                const ans0 =
                  q.kind === 'sing'
                    ? `${t.singNow} ${q.promptBy === 'name' ? displayNote(q.target, nm, lang) : q.degree}`
                    : q.kind === 'sing-seq'
                      ? `${t.singNow} ${answerShort(q, q.answer, lang, nm)}`
                      : q.kind === 'sing-run'
                        ? `${t.singNow} · ${q.run.offsets.length} × ${q.run.nps}/s`
                        : q.kind === 'note-name'
                          ? displayNote(q.target, nm, lang)
                          : q.kind === 'name-seq' || q.kind === 'rhythm-read' || q.kind === 'rhythm-dict' || q.kind === 'degree-seq' || q.kind === 'place' || q.kind === 'grid'
                            ? answerShort(q, q.answer, lang, nm)
                            : typeof q.answer === 'number'
                              ? String(q.answer)
                              : capWords(choiceLabel(q, q.answer, lang, nm).small || choiceLabel(q, q.answer, lang, nm).big);
                const song = (q.kind === 'degree-seq' || q.kind === 'sing-seq') && q.song ? songById(q.song) : undefined;
                const ans = song ? `${ans0} · ♪ ${song.title[lang]}` : ans0;
                return (
                  <li key={q.id} className={`recap-row ${r.outcome}`}>
                    <span className="recap-mark" aria-hidden="true">
                      {ok ? '✓' : r.outcome === 'skipped' ? '–' : '✗'}
                    </span>
                    {r.outcome !== 'skipped' && r.attempts.length > 0 && (
                      <span className="recap-pts" dir="ltr" data-pts={itemPoints(q, r, s.pace?.profile, paced)}>
                        {itemPoints(q, r, s.pace?.profile, paced)}
                      </span>
                    )}
                    <span className="recap-q">
                      {b.key && <Note>{displayNote(b.key, nm, lang)}</Note>} <BidiText text={b.text} /> · <b>{ans}</b>
                    </span>
                    <span className="recap-given">
                      {r.attempts.length > 0 && (
                        <>
                          {t.yourAnswer}: {capItems([...new Set(r.attempts.map((a) => giveText(q, a.answer, lang, nm)))], ', ', 3)}
                        </>
                      )}
                    </span>
                    <span className="recap-acts">
                      <button type="button" className="sf-btn ghost sm" onClick={() => onReplay(i)} aria-label={`${t.replay} ${i + 1}`}>
                        <Icon k="play" size={14} /> {t.replay}
                      </button>
                      {onCompare && r.attempts.some((a) => !a.correct) && compareStimulus(q, r.attempts.find((a) => !a.correct)!.answer) && (
                        <button type="button" className="sf-btn ghost sm" onClick={() => onCompare(i)} aria-label={`${t.yoursVsRight} ${i + 1}`}>
                          <Icon k="play" size={14} /> {t.yoursVsRight}
                        </button>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="sf-legend recap-legend" data-recap-legend="1">
              {legend.map(([m, w]) => (
                <span key={m}>
                  <b className="recap-mark" aria-hidden="true" dir="ltr">
                    {m}
                  </b>{' '}
                  {w}
                </span>
              ))}
            </p>
          </section>
          {s.lesson.id === 'weekly-puzzle' &&
            (() => {
              const qid = s.lesson.questions[0]?.id ?? '';
              const cut = qid.lastIndexOf('-');
              return <LevelStatsLine t={t} kind="puzzle" week={qid.slice(0, cut)} band={qid.slice(cut + 1)} />;
            })()}
          {stepOpen && (
            <p className="sf-note recap-step-open" dir="auto" data-step-open-note="recap">
              {L === 'he' ? 'הצעד פתוח. מכאן הוא נכנס לאימון היומי, דרך כל 12 הסולמות, עד שהוא סגור.' : 'The step is open. From here it goes into the daily workout, through all 12 keys up to closed.'}
            </p>
          )}
          <SessionOffNote module="ear" lang={L} show={noteAudience()} />
          {(secondary || stepOpen || drill || onNext) && (
            <div className="sf-row-acts">
              {secondary && (
                <button type="button" className="sf-btn ghost" onClick={secondary.open} data-recap-secondary="1">
                  {secondary.label} <Icon k="fwd" />
                </button>
              )}
              {stepOpen && (
                <button type="button" className="sf-btn ghost" onClick={stepOpen.open} data-step-full="recap">
                  {L === 'he' ? 'להמשיך לתרגל עכשיו' : 'Keep practising now'}
                </button>
              )}
              {drill && (
                <button type="button" className="sf-btn ghost drill-these" onClick={drill.open} data-drill-these={drill.n}>
                  {drill.n === 1 ? (L === 'he' ? 'לתרגל את זה שוב' : 'Drill this one') : L === 'he' ? `לתרגל את ה־${drill.n} האלה` : `Drill these ${drill.n}`}
                </button>
              )}
              {onNext && (
                <button type="button" className="sf-btn ghost" onClick={onAgain} data-recap-again="1">
                  {t.again}
                </button>
              )}
            </div>
          )}
          {onNext && <AnyNoteHint lang={L} />}
        </>
      }
    />
  );
}

/** After the session (SPEC-AI §8): when today's tricky pair has shown on the profile for weeks, say so — a pattern, not a slip. */
function PairStreak({ pair, lang }: { pair: { topic: string; a: string; b: string }; lang: 'en' | 'he' }) {
  const [weeks, setWeeks] = useState(0);
  useEffect(() => {
    let live = true;
    void refreshProfile()
      .then(() => loadProfileHistory())
      .then(
        (h) => live && setWeeks(pairWeeks(h, pair.topic, pair.a, pair.b)),
        () => {},
      );
    return () => {
      live = false;
    };
  }, [pair.topic, pair.a, pair.b]);
  if (weeks < 2) return null;
  return (
    <p className="sf-note coach-streak" data-pair-weeks={weeks}>
      {lang === 'en'
        ? `This pair has come back ${countNoun(weeks, 'weeks', 'en')} running — it's on your profile in Insights.`
        : `הזוג הזה חוזר כבר ${countNoun(weeks, 'שבועות', 'he')} ברצף — הוא מופיע בפרופיל שלכם בתובנות.`}
    </p>
  );
}
