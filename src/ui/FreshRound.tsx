// The Sight-reading / By ear promotion round on the Skill map (docs/SPEC-SIGHT-READING-LADDER.md §3.4, §4; AUDIT-BY-EAR
// §4.8): the short brief before it, and the one result line after it. Owner rules: a short brief, count-in + click + a
// visual cue on every take, no discouraging zeros, one diagnostic line naming what was measured against the target and
// what to do next — never a bare "not yet". Latin key names and tempo marks are left-to-right isolates (<bdi>).
import { Fragment } from 'react';
import type { Lang } from '../engine/levelLabel';
import type { Drill } from '../engine/drills/types';
import { itemTargetBpm } from '../engine/drills/plan';
import { keyLabel, type KeyRef } from '../engine/practice/keySets';
import { roundCleanNeed, type FreshRoundArea, type FreshRoundTry } from '../engine/practice/freshRound';
import { Button, Card } from './kit';
import { levelWord } from './RepShelf';
import { countNoun } from '../engine/plural';

const Key = ({ k }: { k: KeyRef }) => <bdi dir="ltr">{keyLabel(k)}</bdi>;
const Tempo = ({ bpm }: { bpm: number }) => <bdi dir="ltr">♩{Math.round(bpm)}</bdi>;
const join = (xs: React.ReactNode[], sep: string) => xs.map((x, i) => (i ? <Fragment key={i}>{sep}{x}</Fragment> : <Fragment key={i}>{x}</Fragment>));

/** The brief before the round: what it asks (keys, tempo, clock), what passes, how long. */
export function RoundBrief({ area, tier, keys, drills, lang, onStart, onSkip }: { area: FreshRoundArea; tier: number; keys: readonly KeyRef[]; drills: readonly Drill[]; lang: Lang; onStart: () => void; onSkip: () => void }) {
  const he = lang === 'he';
  const n = keys.length;
  const need = roundCleanNeed(n);
  const tempos = [...new Set(drills.map((d) => Math.round(itemTargetBpm(d))))];
  const what = area === 'byear' ? (he ? 'קריאה חדשה לנגינה בחזרה' : 'new call to play back') : he ? 'קטע חדש' : 'new passage';
  const ks = join(keys.map((k, i) => <Key key={i} k={k} />), ' · ');
  return (
    <Card title={he ? 'סבב עלייה' : 'Promotion round'} caption={`${area === 'byear' ? (he ? 'בשמיעה' : 'By ear') : he ? 'קריאה מהדף' : 'Sight-reading'} · ${levelWord(tier, lang)}`} className="rs-gate" data-fresh-round-brief={area}>
      <ul>
        <li>{he ? <>{`${what} אחד בכל סולם: `}{ks}</> : <>{`One ${what} in each key: `}{ks}</>}</li>
        <li>
          {tempos.length === 1 ? (he ? <>{'ב־'}<Tempo bpm={tempos[0]} />{', עם ספירה, קליק וסמן נע.'}</> : <>{'At '}<Tempo bpm={tempos[0]} />{', with count-in, click and a moving cue.'}</>) : he ? 'בטמפו היעד, עם ספירה, קליק וסמן נע.' : 'At the target tempo, with count-in, click and a moving cue.'}
        </li>
        <li>{he ? (need === n ? (n === 2 ? 'עוברים כששניהם נקיים. כל אחד פעם אחת.' : 'עוברים כשהוא נקי. פעם אחת.') : `עוברים עם ${need} נקיים מתוך ${n}. כל אחד פעם אחת.`) : need === n ? (n === 2 ? 'Pass: both clean. Each once.' : 'Pass: clean. Once.') : `Pass: ${need} of ${n} clean. Each once.`}</li>
        <li>{he ? `${countNoun(Math.max(1, n), 'דקות', 'he', 'כ')}. בלי האזנה קודם.` : `About ${Math.max(1, n)} min. No listening first.`}</li>
      </ul>
      <div className="rs-gate-act">
        <Button size="lg" variant="primary" block onClick={onStart} data-read-gate-start="1">
          {he ? 'להתחיל' : 'Start'}
        </Button>
        <Button size="md" variant="ghost" block onClick={onSkip} data-read-gate-skip="1">
          {he ? 'לא עכשיו' : 'Not now'}
        </Button>
      </div>
    </Card>
  );
}

/** One take of the round in words: clean at the target, or its tempo against the target, or "not clean" at it. */
function TakeWords({ x, lang }: { x: FreshRoundTry['takes'][number]; lang: Lang }) {
  const he = lang === 'he';
  const k = <Key k={{ pc: x.key, minor: x.minor }} />;
  if (x.clean) return he ? <>{k}{' נקי ב־'}<Tempo bpm={x.target} /></> : <>{k}{' clean at '}<Tempo bpm={x.target} /></>;
  if (x.bpm > 0 && x.bpm < 0.95 * x.target) return he ? <>{k}{' '}<Tempo bpm={x.bpm} />{' מתוך '}<Tempo bpm={x.target} /></> : <>{k}{' '}<Tempo bpm={x.bpm} />{' of '}<Tempo bpm={x.target} /></>;
  return he ? <>{k}{' ב־'}<Tempo bpm={x.target} />{', עם טעויות'}</> : <>{k}{' at '}<Tempo bpm={x.target} />{', with slips'}</>;
}

/**
 * The result line after a round: promoted with what it measured, or what each key measured against the target and the
 * next step (the first key not clean: its stage c on the click until clean at the target; when the check comes back).
 */
export function RoundResultLine({ last, tier, promoted, retryIn, lang }: { last: FreshRoundTry | undefined; tier: number; promoted: boolean; retryIn: number | null; lang: Lang }) {
  const he = lang === 'he';
  if (promoted) {
    const clean = (last?.takes ?? []).filter((x) => x.clean);
    return (
      <p className="sm-def pc-rep" data-read-result="pass">
        {he ? `עליתם ל${levelWord(tier, lang)}` : `Promoted to ${levelWord(tier, lang)}`}
        {clean.length > 0 && (he ? <>{' · נקי בטמפו היעד ב־'}{join(clean.map((x, i) => <Key key={i} k={{ pc: x.key, minor: x.minor }} />), ', ')}</> : <>{' · clean at the target in '}{join(clean.map((x, i) => <Key key={i} k={{ pc: x.key, minor: x.minor }} />), ', ')}</>)}
      </p>
    );
  }
  if (!last) return null;
  const miss = last.takes.find((x) => !x.clean);
  const parts = join(last.takes.map((x, i) => <TakeWords key={i} x={x} lang={lang} />), he ? ' · ' : '; ');
  const when = retryIn && retryIn > 0 ? (he ? `הבדיקה חוזרת אחרי ${retryIn === 1 ? 'סשן תרגול אחד' : `${retryIn} סשני תרגול`}.` : `the check comes back after ${retryIn} practice ${retryIn === 1 ? 'session' : 'sessions'}.`) : he ? 'הבדיקה חוזרת אחרי עוד תרגול.' : 'the check comes back after more practice.';
  return (
    <p className="sm-def pc-rep" data-read-result="fail">
      {he ? `בדיקת ${levelWord(tier, lang)}: ` : `${levelWord(tier, lang)} check: `}
      {parts}
      {'. '}
      {miss &&
        (he ? (
          <>
            {'הבא: '}
            <Key k={{ pc: miss.key, minor: miss.minor }} />
            {' בשלב ג׳ על הקליק, עד שנקי ב־'}
            <Tempo bpm={miss.target} />
            {'; '}
          </>
        ) : (
          <>
            {'Next: '}
            <Key k={{ pc: miss.key, minor: miss.minor }} />
            {' at stage c on the click until clean at '}
            <Tempo bpm={miss.target} />
            {'; '}
          </>
        ))}
      {when}
    </p>
  );
}
