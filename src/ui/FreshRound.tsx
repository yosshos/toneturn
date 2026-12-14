// The Sight-reading / By ear promotion round's result line (docs/SPEC-SIGHT-READING-LADDER.md §3.4, §4; AUDIT-BY-EAR §4.8),
// shown on the round host's end card (RoundBrief.tsx; the brief is the host's too). Owner rules: count-in + click + a
// visual cue on every take, no discouraging zeros, one diagnostic line naming what was measured against the target and
// what to do next — never a bare "not yet". Latin key names and tempo marks are left-to-right isolates (<bdi>).
import { Fragment } from 'react';
import type { Lang } from '../engine/levelLabel';
import { keyLabel, type KeyRef } from '../engine/practice/keySets';
import type { FreshRoundTry } from '../engine/practice/freshRound';
import { levelWord } from './RepShelf';

const Key = ({ k }: { k: KeyRef }) => <bdi dir="ltr">{keyLabel(k)}</bdi>;
const Tempo = ({ bpm }: { bpm: number }) => <bdi dir="ltr">♩{Math.round(bpm)}</bdi>;
const join = (xs: React.ReactNode[], sep: string) => xs.map((x, i) => (i ? <Fragment key={i}>{sep}{x}</Fragment> : <Fragment key={i}>{x}</Fragment>));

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
