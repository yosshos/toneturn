// The take screen of an improvisation stage (owner 2026-12-22, mockup A: docs/mockups/improv-take-a.html): the task in one
// large sentence, the bars (improvise tinted with slashes, rest grey with rests, given bars with their notes) with the notes to land
// on marked at their beats (owner 2026-12-24, engine/landing.ts), and "To pass" — what the take is really judged on. The staff is the
// picture; the small keyboard under it opens at a tap, and stays open only where the key signature does not show the notes allowed or
// the left hand has keys of its own (stageTask keysNeeded). All of it from the stage's own data
// (engine/improv/stageTask.ts), the same in practice, a coach's run and the level test (Drills.tsx DrillScore).
// The rules' explanations and examples stand behind one small button; nothing here grades.

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Drill } from '../engine/drills/types';
import { barRoles, extraRule, givenNotes, keysNeeded, leftJob, passLines, takeKeys, taskSentence } from '../engine/improv/stageTask';
import { landResults, type LandResult } from '../engine/landing';
import { todayLickView } from '../engine/improv/namedLick';
import { splitName } from '../engine/improv/stageSay';
import { noteName, fifthsOfSig } from '../engine/improv/transcript';
import { drillPiece } from '../engine/notation/drillPiece';
import { playDrill } from './HearDrill';
import { piano } from './services';
import { KeysPad, type KeyDot } from './Instrument';
import { LiveLeadSheet, LiveLegend, txSourceOf, type HeardNote } from './ImprovTranscript';
import { useImprovKeys } from './ChartPrefs';
import { ScoreView } from './ScoreView';
import { StageRulesHelp } from './StageRules';
import { Button, Pill, Toggle } from './kit';

type Lang = 'en' | 'he';

const TX = {
  pass: { en: 'To pass:', he: 'כדי לעבור:' },
  left: { en: 'Left hand:', he: 'יד שמאל:' },
  /** The small keyboard's one line: the notes to land on over the chord on now, or the scale allowed over it. */
  notes: { en: 'Notes of', he: 'הצלילים של' },
  scale: { en: 'The scale over', he: 'הסולם מעל' },
  // (the grader reads each note against the scale of the chord it is played over, so the keys follow the chord)
  turns: { en: '; it changes with the chord', he: '; הוא מתחלף עם האקורד' },
  show: { en: 'Show the keyboard', he: 'להציג מקלדת' },
  hide: { en: 'Hide the keyboard', he: 'להסתיר מקלדת' },
  fresh: { en: 'new', he: 'חדש' },
  colours: { en: 'Colors while playing', he: 'צבעים בזמן נגינה' },
  /** (a phone: one short row) */
  coloursShort: { en: 'Colors', he: 'צבעים' },
  all: { en: 'All', he: 'כל ה־' },
  less: { en: 'Less', he: 'פחות' },
  lick: { en: 'Today’s lick', he: 'הליק של היום' },
  listen: { en: 'Listen', he: 'להאזין' },
  stop: { en: 'Stop', he: 'עצירה' },
};

/** Where the lick fits: "Start it on bar 3 or 11" (the first few places). */
const startAt = (bars: readonly number[], lang: Lang): string => {
  const xs = bars.slice(0, 4).map((b) => (lang === 'he' ? `\u2066${b}\u2069` : `${b}`));
  const list = xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${lang === 'he' ? 'או' : 'or'} ${xs[xs.length - 1]}`;
  return lang === 'he' ? `אפשר להתחיל אותו בתיבה ${list}` : `Start it on bar ${list}`;
};

/** Today's lick on the staff in the take's key, with Listen (`once`: the level test plays it one time). */
function LickCard({ drill, lang, once, taking }: { drill: Drill; lang: Lang; once?: boolean; taking: boolean }) {
  // (the comping hand is changed after the lick is named: the drawing follows the take)
  const v = useMemo(() => todayLickView(drill), [drill]);
  const piece = useMemo(() => (v ? drillPiece(v.drill).piece : null), [v]);
  const ac = useRef<AbortController | null>(null);
  const [playing, setPlaying] = useState(false);
  const [heard, setHeard] = useState(false);
  useEffect(() => () => ac.current?.abort(), []);
  useEffect(() => {
    if (taking) ac.current?.abort();
  }, [taking]);
  if (!v || !piece) return null;
  const listen = () => {
    if (playing) return ac.current?.abort();
    const a = new AbortController();
    ac.current = a;
    setPlaying(true);
    setHeard(true);
    void piano
      .unlock()
      .then(() => playDrill(v.drill, drill.startBpm, a.signal))
      .catch(() => {})
      .finally(() => setPlaying(false));
  };
  return (
    <div className="impro-lick" data-impro-lick={v.lick.id}>
      <div className="impro-lick-h">
        <span>
          {TX.lick[lang]}: <bdi>{v.lick.name[lang]}</bdi>
          <small data-impro-lick-at={v.bars.join(',')}>{startAt(v.bars, lang)}</small>
        </span>
        {!taking && (
          <Button size="sm" variant="tonal" onClick={listen} disabled={once && heard && !playing} data-impro-lick-listen="1">
            {playing ? TX.stop[lang] : TX.listen[lang]}
          </Button>
        )}
      </div>
      <ScoreView piece={piece} look="card" timeSig={false} chordRow lang={lang} />
    </div>
  );
}

/** The small keyboard over the chord on now: the notes to land on, or the scale allowed (takeKeys), with the left hand's keys where it
 *  has a part. */
function SmallKeys({ drill, beat, lang }: { drill: Drill; beat: number; lang: Lang }) {
  const now = takeKeys(drill, beat);
  const job = useMemo(() => leftJob(drill), [drill]);
  const lows = useMemo(() => drill.notes.filter((n) => n.hand === 'L').map((n) => n.pitch), [drill]);
  if (!now) return null;
  const from = now.split ?? 60;
  // from the left hand's lowest key (two octaves under the right hand at most) to the top of the right hand's octave
  const lo = lows.length ? Math.max(from - 24, Math.floor(Math.min(...lows) / 12) * 12) : Math.floor(from / 12) * 12;
  // (a line alone has the whole keyboard: two octaves of it)
  const hi = from + (job ? 12 : 24) - (from % 12 === 0 ? 1 : 0);
  const right = job ? now.right : [...now.right, ...now.right.map((m) => m + 12)];
  const fifths = fifthsOfSig(drill.keySig);
  const dot = (hand: 'L' | 'R') => (m: number): KeyDot => ({ m, kind: 'now', hand, text: noteName(m, fifths) });
  const start = splitName(from);
  // (a step one up from the learner's level is marked: SPEC-LH-COMP-AXIS B4)
  const lh = drill.goal.stage!.lh;
  const he = lang === 'he';
  const chords = new Set(drill.goal.stage!.scales.map((s) => s.sym)).size > 1;
  return (
    <div className="impro-hands" data-impro-keys={now.sym} data-impro-keys-what={now.what}>
      <p className="impro-keys-line">
        {job && (
          <span data-impro-left="1">
            <i className="kd-dot lg lh" aria-hidden="true" />
            {TX.left[lang]} {job[lang]}
            {lh?.frontier && !lh.mic && <Pill data-lh-frontier="1">{TX.fresh[lang]}</Pill>}
          </span>
        )}
        <span data-impro-right="1">
          {job && <i className="kd-dot lg rh" aria-hidden="true" />}
          {TX[now.what][lang]} <bdi dir="ltr">{now.sym}</bdi>
          {now.scale && `: ${now.scale[lang]}`}
          {beat < 0 && chords && now.what === 'scale' && TX.turns[lang]}
          {job && (he ? `, יד ימין מ${/^[א-ת]/.test(start.he) ? 'ה' : '־'}${start.he} ומעלה` : `, right hand from ${start.en} up`)}
        </span>
      </p>
      <KeysPad className="kd" lo={lo} hi={hi} dots={[...now.left.filter((m) => m >= lo).map(dot('L')), ...right.map(dot('R'))]} label={he ? 'המקלדת של הטייק' : 'The keys of this take'} />
    </div>
  );
}

/** The take of an improvisation stage, before and while it is played. */
export function ImproTake({ drill, heard, landed: after, beat, lang, colours, onColours, lickOnce, held = false }: { /** What became of the notes to land on, once the take is over (landingTake.ts). */ landed?: readonly LandResult[] | null; /** The take is over and the next one comes by itself (owner 2026-12-23: an empty page between two takes): the same screen, size and place, with what was played in its two colours; the result line stands over the task sentence. */ held?: boolean; drill: Drill; heard: readonly HeardNote[] | null; beat: number; lang: Lang; colours: boolean; onColours: (on: boolean) => void; /** The level test: the lick is heard once before the take. */ lickOnce?: boolean }) {
  const taking = beat >= 0;
  const roles = useMemo(() => barRoles(drill), [drill]);
  const given = useMemo(() => givenNotes(drill), [drill]);
  const src = useMemo(() => txSourceOf(drill), [drill]);
  const pass = useMemo(() => passLines(drill), [drill]);
  const extra = extraRule(drill);
  // (owner 2026-12-24: nothing green or red while playing; the switch "Colours while playing" shows it for the landings gone by)
  const landed = useMemo(() => {
    if (held || !colours || !taking || !src.land?.length) return held ? (after ?? null) : null;
    const line = (heard ?? []).map((n) => ({ beat: n.beat, dur: n.dur ?? 0.5, midi: n.midi }));
    return landResults(drill, src.land.filter((m) => m.beat + m.win < beat), line);
  }, [held, after, colours, taking, heard, beat, drill, src]);
  const needed = useMemo(() => keysNeeded(drill), [drill]);
  const [own, setOwn] = useImprovKeys();
  // a phone shows the first two lines of the conditions, and the rest at a tap: the ready screen stays one screen
  const [whole, setWhole] = useState(false);
  return (
    <section className="impro" data-impro={drill.goal.stage!.code} data-impro-taking={taking || held ? '1' : undefined} data-impro-held={held ? '1' : undefined}>
      <div className="impro-top">
        <div>
          <h2 className="impro-task" data-impro-task="1">
            {taskSentence(drill)[lang]}
          </h2>
          {extra && (
            <p className="impro-extra" data-impro-extra="1">
              {extra[lang]}
            </p>
          )}
        </div>
      {drill.goal.improv?.today && <LickCard drill={drill} lang={lang} once={lickOnce} taking={taking || held} />}
      </div>
      <LiveLeadSheet src={src} heard={heard} beat={beat} lang={lang} colours={colours || held} landed={landed} held={held} onColours={onColours} roles={roles} given={given} bass={!!leftJob(drill)} />
      <div className="impro-foot">
        <div className="impro-line">
          <LiveLegend src={src} heard={heard} landed={landed} colours={held || (colours && taking)} lang={lang} />
          {!needed && !taking && !held && (
            <Button size="sm" variant="tonal" className="impro-keys-btn" onClick={() => setOwn(!own)} aria-pressed={own} data-impro-keys-btn={own ? 'hide' : 'show'}>
              {TX[own ? 'hide' : 'show'][lang]}
            </Button>
          )}
        </div>
        {(needed || own) && <SmallKeys drill={drill} beat={held ? 0 : beat} lang={lang} />}
        <div className="impro-pass" data-impro-pass={pass.length}>
          <p className={whole ? undefined : 'impro-pass-cut'}>
            <b>{TX.pass[lang]}</b>{' '}
            {pass.map((x, i) => (
              <span key={x.id} data-pass={x.id}>
                {i > 0 ? ' · ' : ''}
                {x[lang]}
              </span>
            ))}
          </p>
          <div className="impro-pass-foot">
            <StageRulesHelp d={drill} lang={lang} />
            {pass.length > 2 && (
              <Button size="sm" variant="ghost" className="impro-pass-all" onClick={() => setWhole((x) => !x)} aria-expanded={whole} data-impro-pass-all={whole ? '1' : '0'}>
                {whole ? TX.less[lang] : lang === 'he' ? `${TX.all.he}${pass.length}` : `${TX.all.en} ${pass.length}`}
              </Button>
            )}
            <Toggle checked={colours} onChange={onColours} label={<><span className="impro-w">{TX.colours[lang]}</span><span className="impro-n">{TX.coloursShort[lang]}</span></>} data-tx-colours={colours ? 'on' : 'off'} />
          </div>
        </div>
      </div>
    </section>
  );
}
