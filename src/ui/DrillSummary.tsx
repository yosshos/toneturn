// S-151: the drills' end-of-session summary inside the one coach-end screen (key session, By topic, the workout's drill
// blocks) — what rose, what passed, the minutes and takes, accuracy take by take (the piece coach's TakeLine), and what
// needs work next time. The words and numbers come from engine/drills/sessionEnd.ts; the look is the piece summary's
// (pc-sum-* classes), so both ends of practice read alike. Calm: no count-up, no confetti, no emoji.
import { drillSummary, drillSummaryWords, type DrillSumTake } from '../engine/drills/sessionEnd';
import { TakeLine } from './PieceSummary';

type Lang = 'en' | 'he';
const T = {
  work: { en: 'Next time', he: 'בפעם הבאה' },
};

export function DrillSummaryBlock({ takes, lang, xp }: { takes: readonly DrillSumTake[]; lang: Lang; /** The session's XP (shown on the small line; never "+0 XP"). */ xp: number }) {
  if (!takes.length) return null;
  const s = drillSummary(takes);
  const w = drillSummaryWords(s, lang);
  return (
    <div className="pc-sum drill-sum" data-drill-summary={s.takes}>
      {w.lines.length > 0 && (
        <ul className="pc-sum-lines">
          {w.lines.map((l) => (
            <li key={l.k} dir="auto" data-sum-line={l.k}>
              {l.text}
            </li>
          ))}
        </ul>
      )}
      {s.spark && <TakeLine spark={s.spark} lang={lang} />}
      <p className="pc-sum-small" dir="auto" data-sum-small="1" data-coach-xp={xp}>
        {w.small}
        {xp > 0 && (
          <span className="pc-sum-reward">
            {' · '}
            <bdi dir="ltr">+{xp} XP</bdi>
          </span>
        )}
      </p>
      {w.work.length > 0 && (
        <div className="pc-sum-weak" data-sum-weak={w.work.length}>
          <h3>{T.work[lang]}</h3>
          <ul>
            {w.work.map((x) => (
              <li key={x} dir="auto">
                {x}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
