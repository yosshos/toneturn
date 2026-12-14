// S-151: the drills' end-of-session summary inside the one coach-end screen (key session, By topic, the workout's drill
// blocks) — what rose, what passed, the minutes and takes, accuracy take by take (the piece coach's TakeLine), and what
// needs work next time. The words and numbers come from engine/drills/sessionEnd.ts; the look is the piece summary's
// (pc-sum-* classes), so both ends of practice read alike. Calm: no count-up, no confetti, no emoji.
import { drillSummary, drillSummaryWords, type DrillSumTake } from '../engine/drills/sessionEnd';
import { TakeLine } from './session/AccuracyTab';
import { BidiText } from './BidiText';
import { RoundEndRowSlot } from './RoundBrief';
import { useCourse } from './courseContext';

type Lang = 'en' | 'he';
const T = {
  work: { en: 'Next time', he: 'בפעם הבאה' },
};

export function DrillSummaryBlock({ takes, lang, xp }: { takes: readonly DrillSumTake[]; lang: Lang; /** The session's XP (shown on the small line; never "+0 XP"). */ xp: number }) {
  const course = useCourse().active;
  if (!takes.length) return null;
  const s = drillSummary(takes);
  const w = drillSummaryWords(s, lang);
  // the language's direction, not "auto": a Hebrew line that opens on an isolated Latin title ("ii–V ב־F …") read
  // left to right under dir=auto (the first strong letter is the isolate's), 2026-12-12 screenshot review
  const dir = lang === 'he' ? 'rtl' : 'ltr';
  return (
    <div className="pc-sum drill-sum" data-drill-summary={s.takes}>
      {w.lines.length > 0 && (
        <ul className="pc-sum-lines">
          {w.lines.map((l) => (
            <li key={l.k} dir={dir} data-sum-line={l.k}>
              <BidiText text={l.text} />
            </li>
          ))}
        </ul>
      )}
      {s.spark && <TakeLine spark={s.spark} lang={lang} />}
      <p className="pc-sum-small" dir={dir} data-sum-small="1" data-coach-xp={xp}>
        {w.small}
        {xp > 0 && (
          <span className="pc-sum-reward">
            {' · '}
            <bdi dir="ltr">+{xp} XP</bdi>
          </span>
        )}
      </p>
      {/* SKILLS-FIX §1.5 rule 3: a round put off this session, in an area not worked since */}
      <RoundEndRowSlot course={course} lang={lang} />
      {w.work.length > 0 && (
        <div className="pc-sum-weak" data-sum-weak={w.work.length}>
          <h3>{T.work[lang]}</h3>
          <ul>
            {w.work.map((x) => (
              <li key={x} dir={dir}>
                <BidiText text={x} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
