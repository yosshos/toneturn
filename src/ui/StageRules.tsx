// SPEC-IMPROV-FOLD §2 (owner 2026-12-20, mockup docs/mockups/improv-fold.html frames 2–4): the improvisation take's rules
// in two titled groups — the rule that counts toward the level (the stage's cards, or a ladder chart's own rules) and this
// take's extra rules (the variation engine's constraints: trial, never changing the result) — on the brief, with the
// rule picker; and the same two headings on the result (one heading for the extra rules on both).
//
// The picker (owner 2026-12-20): only the rules open at the take's level (variationAxes constraintsFor, the one variety
// selector's own list); the default is the engine's choice. The rule that counts is set by the stage, never picked.
// SPEC-CONTENT-PREREQ A (owner 2026-12-21, mockup docs/mockups/content-prereq-phone.html frames 1–6): a rule opens up to
// max(stage level, the learner's known lines level); under the open rules, ONE closed group says the next level that
// opens more ("Opens at level N", two names and "and N more"; "More at higher levels") and offers the improvisation level
// test (jazz track only). "A lick every N bars" lists the learner's licks (own first, then the library up to the known
// vocabulary level): a lick not yet played clean offers "Learn this lick (~1 min)" — hear it, see it, one untimed take
// (up to QUICK_CHECK_TAKES); one clean take makes it known and picks it.
// Kit only (Sheet, Toggle, RadioRow, Button, FeedbackLine); no emoji; names of licks and chords in <bdi>.

import { countNoun } from '../engine/plural';
import { useRef, useState } from 'react';
import { Button, Pill, Row, Rows, Sheet, TF_KEEP } from './kit';
import { FeedbackLine, RadioRow, Toggle } from './kit/exercise';
import { LineIcon } from './LineIcon';
import { RubatoTake } from './RubatoTake';
import { MarkLegend } from './DrillTake';
import { drillPiece } from '../engine/notation/drillPiece';
import { QUICK_CHECK_TAKES, type LickState } from '../engine/known';
import type { DrillCalibration, PlayedNote, TakeMetrics } from '../engine/drills/types';
import type { NoteMark } from '../engine/noteMarks';
import { RULE_NAME } from '../engine/improvRules';
import { RULE_CARDS } from '../engine/ruleCards';
import { CONSTRAINT_LEGEND, constraintName } from '../engine/improv/stageMeasure';
import { StageConstraintEntry } from './StageConstraintChips';
import { closedRules, conFits, conById, pickableRules, stageConstraint, type ConId, type PickOpts } from '../engine/drills/variationAxes';
import type { Drill } from '../engine/drills/types';
import type { ChartVerdict } from './TakeLine';
import { LineScore, ScoreView } from './ScoreView';
import type { Piece } from '../engine/piece/score';
import { piano } from './services';
import { ruleExample } from '../engine/improv/ruleExample';
import { graceTargets } from '../engine/improv/graces';
import { lhBrief, PIANO_LH } from '../engine/improv/lhRung';
import { isoLatin } from '../engine/drills/isoLatin';

type Lang = 'en' | 'he';
type T2 = { en: string; he: string };

/** What the learner picked for the extra rules: null = the engine's choice (the default). */
export interface RulePick {
  ids: ConId[];
  /** The one lick of "a lick every N bars" (an id of the learner's pool). */
  lick?: string;
}

export const RULE_TX = {
  rule: { en: 'The rule (counts toward your level)', he: 'הכלל (נספר לרמה)' },
  ruleShort: { en: 'The rule', he: 'הכלל' },
  extra: CONSTRAINT_LEGEND,
  how: { en: 'What the rules mean', he: 'מה הכללים אומרים' },
  howHide: { en: 'Hide', he: 'להסתיר' },
  rotate: { en: 'The extra rules rotate every take: the ones you used least and missed most come first, never the same set twice in a row.', he: 'הכללים הנוספים מתחלפים בכל טייק: קודם אלה שהכי פחות תרגלתם והחטאתם, ואף פעם לא אותה קבוצה פעמיים ברצף.' },
  none: { en: 'None this take.', he: 'אין בטייק הזה.' },
  choose: { en: 'Choose', he: 'לבחור' },
  pickTitle: { en: 'Extra rules for this take', he: 'כללים נוספים לטייק הזה' },
  lh: { en: 'Left hand', he: 'יד שמאל' },
  auto: { en: 'Chosen for you', he: 'נבחרים בשבילכם' },
  autoHint: { en: 'The app picks them, rotating each take.', he: 'האפליקציה בוחרת, ומחליפה בכל טייק.' },
  open: { en: 'Open at your level', he: 'פתוחים ברמה שלכם' },
  noLick: { en: 'Practice a lick first: Drills, Improvisation, Vocabulary.', he: 'קודם תרגלו ליק: תרגילים, אלתור, אוצר מילים.' },
  lick: { en: 'Which lick', he: 'איזה ליק' },
  // SPEC-CONTENT-PREREQ A.4 / A.3 (spec copy table; the rest from the approved mockup)
  closedMore: { en: 'More at higher levels', he: 'עוד ברמות גבוהות יותר' },
  closedTest: { en: 'Improvisation level test', he: 'מבחן רמה באלתור' },
  mine: { en: 'Mine', he: 'שלי' },
  lib: { en: 'From the library', he: 'מהספרייה' },
  practised: { en: 'Practiced', he: 'תרגלתם' },
  available: { en: 'From your level test', he: 'ממבחן הרמה' },
  learn: { en: 'Learn this lick (~1 min)', he: 'ללמוד את הליק (כדקה)' },
  learnTitle: { en: 'Learn this lick', he: 'ללמוד את הליק' },
  s1: { en: 'Listen to the lick', he: 'להאזין לליק' },
  s2: { en: 'Play it once, no tempo', he: 'לנגן אותו פעם אחת, בלי טמפו' },
  s3: { en: 'One clean take adds it to your licks', he: 'טייק נקי אחד מוסיף אותו לליקים שלכם' },
  added: { en: 'Clean. Added to your licks', he: 'נקי. נוסף לליקים שלכם' },
  back: { en: 'Back to the rules', he: 'חזרה לכללים' },
  done: { en: 'Done', he: 'סיום' },
  example: { en: 'Example', he: 'דוגמה' },
  exampleOf: { en: 'Example, in another key', he: 'דוגמה, בסולם אחר' },
  listen: { en: 'Listen', he: 'להאזין' },
  stop: { en: 'Stop', he: 'עצירה' },
} satisfies Record<string, T2>;

const LTX = {
  closedLevel: (n: number): T2 => ({ en: `Opens at level ${n}`, he: `נפתח ברמה ${n}` }),
  andMore: (n: number): T2 => ({ en: `and ${n} more`, he: n === 1 ? 'ועוד אחד' : `ועוד ${n}` }),
  libTo: (n: number): T2 => ({ en: `From the library, up to level ${n}`, he: `מהספרייה, עד רמה ${n}` }),
  moreLicks: (n: number): T2 => ({ en: n === 1 ? '1 more library lick' : `${n} more library licks`, he: `עוד ${countNoun(n, 'ליקים', 'he')} מהספרייה` }),
  takeOf: (a: number, b: number): T2 => ({ en: `Take ${a} of ${b}`, he: `טייק ${a} מתוך ${b}` }),
  addedSub: (rule: T2): T2 => ({ en: `It is already picked for "${rule.en}".`, he: `הוא כבר נבחר ל"${rule.he}".` }),
  inKey: (k: string): T2 => ({ en: `in ${k}`, he: `בסולם ${k}` }),
};

/** The rule that counts: a ladder chart's own rules, else the stage's rule cards — each with its one-line how. */
export function countingRules(d: Drill): (T2 & { how?: T2; card?: string })[] {
  const b = d.goal.stage?.block;
  const ids = b ? b.rules : (d.goal.improv?.cards ?? []);
  return ids.map((c) => ({ ...((RULE_NAME as Record<string, T2>)[c] ?? RULE_CARDS[c]?.name ?? { en: c, he: c }), ...(RULE_CARDS[c] ? { how: RULE_CARDS[c].how, card: c } : {}) }));
}

/** The two bars as one staff line: the notes in order, a rest wherever the line is silent. */
function staffOf(notes: readonly { beat: number; dur: number; midi: number }[]): { notes: number[]; durs: number[]; rests: boolean[]; meter: number; keyPc: null } {
  const out = { notes: [] as number[], durs: [] as number[], rests: [] as boolean[], meter: 4, keyPc: null };
  let at = 0;
  const item = (midi: number, dur: number, rest: boolean) => (out.notes.push(midi), out.durs.push(dur), out.rests.push(rest));
  for (const n of [...notes].sort((a, b) => a.beat - b.beat)) {
    if (n.beat > at + 1e-6) item(71, n.beat - at, true);
    item(n.midi, n.dur, false);
    at = n.beat + n.dur;
  }
  if (at < 8 - 1e-6) item(71, 8 - at, true);
  return out;
}
/** SPEC-IMPROV-FOLD §14: a both-hands example on a grand staff — each onset's lower note the left hand's. */
function handsPiece(notes: readonly { beat: number; dur: number; midi: number }[]): Piece {
  const lowAt = new Map<number, number>();
  for (const n of notes) lowAt.set(n.beat, Math.min(lowAt.get(n.beat) ?? 999, n.midi));
  return {
    title: '',
    source: 'midi',
    fifths: 0,
    bars: [0, 1].map((b) => ({ number: String(b + 1), start: b * 4, beats: 4, sig: [4, 4] as [number, number] })),
    notes: [...notes].sort((a, b) => a.beat - b.beat || a.midi - b.midi).map((n) => ({ midi: n.midi, start: n.beat, dur: n.dur, bar: Math.floor(n.beat / 4 + 1e-6), hand: n.midi === lowAt.get(n.beat) ? ('L' as const) : ('R' as const) })),
  };
}
/** SPEC-IMPROV-FOLD §15.3: an example with grace notes — each drawn small on its main note (the shared staff's graces). */
function gracePiece(notes: readonly { beat: number; dur: number; midi: number }[], gr: readonly number[]): Piece {
  const on = new Map<number, number[]>();
  gr.forEach((j, i) => j >= 0 && on.set(j, [...(on.get(j) ?? []), i]));
  return {
    title: '',
    source: 'midi',
    fifths: 0,
    bars: [0, 1].map((b) => ({ number: String(b + 1), start: b * 4, beats: 4, sig: [4, 4] as [number, number] })),
    notes: notes
      .map((n, i) => ({ n, i }))
      .filter(({ i }) => gr[i] < 0)
      .sort((a, b) => a.n.beat - b.n.beat)
      .map(({ n, i }) => {
        const gs = (on.get(i) ?? []).sort((a, b) => notes[a].beat - notes[b].beat);
        return { midi: n.midi, start: n.beat, dur: n.dur, bar: Math.floor(n.beat / 4 + 1e-6), hand: 'R' as const, ...(gs.length ? { graces: gs.map((g) => ({ pitch: notes[g].midi, ...(gs.length === 1 ? { slash: true } : {}) })) } : {}) };
      }),
  };
}
/** A rule's two-bar example (owner 2026-12-20): made by the app's generator in another key, kept only when the rule's
 *  own checker passes it; the chords above (each its own isolate), the line on a staff, and Listen (line and chords). */
export function RuleExamplePanel({ card, takeKey, lang, every }: { card: string; takeKey: number; lang: Lang; every?: number | 'chord' }) {
  const ex = ruleExample(card, takeKey, every !== undefined ? { every } : {});
  const ab = useRef<AbortController | null>(null);
  const [playing, setPlaying] = useState(false);
  if (!ex) return null;
  const gr = graceTargets(ex.notes, ex.bpm);
  const graced = gr.some((x) => x >= 0);
  const single = !graced && new Set(ex.notes.map((n) => n.beat)).size === ex.notes.length;
  // §14: the left hand's line on the bass clef; the line in both hands on a grand staff
  const low = ex.notes.every((n) => n.midi < 60);
  const pairs = !single && ex.notes.length === 2 * new Set(ex.notes.map((n) => n.beat)).size && /^hands-/.test(card);
  const listen = () => {
    if (playing) return ab.current?.abort();
    const a = new AbortController();
    ab.current = a;
    const sec = 60 / ex.bpm;
    const comp = ex.spans.flatMap((sp) => sp.iv.slice(1).map((iv) => ({ midi: (low ? 60 : 48) + ((sp.root + iv) % 12), start: sp.at * sec, duration: sp.beats * sec * 0.9, velocity: 0.35 })));
    const line = ex.notes.map((n) => ({ midi: n.midi, start: n.beat * sec, duration: n.dur * sec * 0.95, velocity: 0.7 }));
    setPlaying(true);
    void piano
      .unlock()
      .then(() => piano.play([...comp, ...line], 8 * sec, a.signal))
      .catch(() => {})
      .finally(() => setPlaying(false));
  };
  return (
    <div className="round-rules rule-example" data-rule-example={card}>
      <small className="round-rules-label">
        {RULE_TX.exampleOf[lang]}: <bdi dir="ltr">{ex.chart[0]}</bdi> · <bdi dir="ltr">{ex.chart[1]}</bdi>
      </small>
      {single && <LineScore line={{ ...staffOf(ex.notes), ...(low ? { clef: 'bass' as const } : {}) }} lang={lang} spacing={28} />}
      {graced && <ScoreView piece={gracePiece(ex.notes, gr)} look="card" timeSig={false} barsPerLine={2} units={Math.max(220, 90 + ex.notes.length * 28) / 2} lang={lang} />}
      {pairs && <ScoreView piece={handsPiece(ex.notes)} grand look="card" timeSig={false} barsPerLine={2} units={Math.max(220, 90 + new Set(ex.notes.map((n) => n.beat)).size * 28) / 2} lang={lang} />}
      <Button size="sm" variant="tonal" onClick={listen} data-rule-example-play="1">
        {playing ? RULE_TX.stop[lang] : RULE_TX.listen[lang]}
      </Button>
    </div>
  );
}

/** A lick "A lick every N bars" can name: its state in the learner's book (known.ts lickChoices; absent = practised). */
export interface LickOpt {
  id: string;
  name: T2;
  state?: LickState;
}
/** The quick learn of a lick (A.3): its drill in one key, and the one take path that records an untimed take. */
export interface LickLearn {
  cal: DrillCalibration;
  drillOf: (id: string) => Drill | null;
  onTake: (d: Drill, m: TakeMetrics, played: PlayedNote[]) => void;
}
/** The library rows shown before "N more library licks" (one screen, no scroll beyond the sheet's own list). */
const LEARN_SHOWN = 3;

/** A.4: the closed group under the open rules — the next closed level, its rule names (two, then "and N more"), one line
 *  for anything above it, and the improvisation level test where it can run (`onTest`: the jazz track only). */
function ClosedGroup({ d, opts, lang, onTest }: { d: Drill; opts: PickOpts; lang: Lang; onTest?: () => void }) {
  const closed = closedRules(d, opts);
  if (!closed.length) return null;
  const level = d.goal.stage?.level ?? 0;
  const n = closed[0].from;
  const at = closed.filter((c) => c.from === n);
  const names = at.map((c) => constraintName(stageConstraint(c.id, Math.max(level, n)))[lang]);
  const shown = names.slice(0, 2);
  const more = names.length - shown.length;
  const higher = closed.some((c) => c.from > n);
  return (
    <div className="k-closed" data-rule-closed={n}>
      <div className="k-closed-lv">
        <LineIcon k="lock" size={16} />
        <b>{LTX.closedLevel(n)[lang]}</b>
      </div>
      <div className="k-closed-names">
        {shown.map((x, i) => (
          <span key={i}>
            {i > 0 ? ', ' : ''}
            {x}
          </span>
        ))}
        {more > 0 ? ` ${LTX.andMore(more)[lang]}` : ''}
        {higher && <span data-rule-closed-more="1">{`. ${RULE_TX.closedMore[lang]}`}</span>}
      </div>
      {onTest && (
        <Button size="sm" variant="tonal" onClick={onTest} data-rule-closed-test="1">
          {RULE_TX.closedTest[lang]}
        </Button>
      )}
    </div>
  );
}

/** A.3: the lick list of "A lick every N bars" — the learner's own ("Mine"), then the library up to the known vocabulary
 *  level: practised and level-test licks pickable, the rest with "Learn this lick (~1 min)" (never greyed). */
function LickList({ licks, upTo, value, lang, onPick, onLearn }: { licks: readonly LickOpt[]; upTo: number | null; value: string | undefined; lang: Lang; onPick: (id: string) => void; onLearn?: (id: string) => void }) {
  const [all, setAll] = useState(false);
  const mine = licks.filter((l) => l.state === 'mine');
  const lib = licks.filter((l) => l.state !== 'mine' && (l.state !== 'learn' || onLearn));
  const pickable = lib.filter((l) => l.state !== 'learn');
  const learn = lib.filter((l) => l.state === 'learn');
  const learnShown = all ? learn : learn.slice(0, LEARN_SHOWN);
  const hidden = learn.length - learnShown.length;
  const radio = (l: LickOpt, end?: React.ReactNode, hint?: string) => <RadioRow key={l.id} name="rule-lick" checked={value === l.id} onChange={() => onPick(l.id)} label={<bdi>{l.name[lang]}</bdi>} hint={hint} end={end} data-rule-lick-opt={l.id} />;
  return (
    <div data-rule-lick="1">
      <div className="k-lick-h">{RULE_TX.lick[lang]}</div>
      {mine.map((l) => radio(l, <Pill>{RULE_TX.mine[lang]}</Pill>))}
      {lib.length > 0 && <div className="k-lick-h">{upTo !== null && learn.length > 0 ? LTX.libTo(upTo)[lang] : RULE_TX.lib[lang]}</div>}
      {pickable.map((l) => radio(l, undefined, l.state === 'available' ? RULE_TX.available[lang] : RULE_TX.practised[lang]))}
      {learnShown.map((l) => (
        <RadioRow
          key={l.id}
          name="rule-lick"
          checked={null}
          label={<bdi>{l.name[lang]}</bdi>}
          end={
            <Button size="sm" variant="tonal" onClick={() => onLearn?.(l.id)} data-lick-learn={l.id}>
              {RULE_TX.learn[lang]}
            </Button>
          }
          data-rule-lick-opt={l.id}
        />
      ))}
      {hidden > 0 && (
        <Button size="sm" variant="ghost" onClick={() => setAll(true)} data-lick-more={hidden}>
          {LTX.moreLicks(hidden)[lang]}
          <LineIcon k="down" size={16} />
        </Button>
      )}
    </div>
  );
}

/** "Not yet: 2 notes off in bar 2" (never a bare not-yet: the notes measured against all of them). */
function missLines(d: Drill, m: TakeMetrics, last: boolean): { head: T2; sub: T2 } {
  const per = m.perNote ?? [];
  const total = d.notes.length;
  const ok = per.filter((x) => x.ok).length;
  const off = per.map((x, i) => (x.ok ? -1 : Math.floor((d.notes[i]?.beat ?? 0) / (d.meter || 4)) + 1)).filter((b) => b > 0);
  const bars = [...new Set(off)].slice(0, 2);
  const barsEn = bars.length > 1 ? `bars ${bars.join(', ')}` : `bar ${bars[0]}`;
  const barsHe = bars.length > 1 ? `בתיבות ${bars.join(', ')}` : `בתיבה ${bars[0]}`;
  const n = total - ok;
  const head: T2 = n > 0 ? { en: `Not yet: ${n === 1 ? '1 note' : `${n} notes`} off in ${barsEn}`, he: `עוד לא: ${n === 1 ? 'צליל אחד לא נכון' : `${n} צלילים לא נכונים`} ${barsHe}` } : { en: `Not yet: ${m.wrong === 1 ? '1 extra note' : `${m.wrong} extra notes`}`, he: `עוד לא: ${m.wrong === 1 ? 'צליל אחד מיותר' : `${m.wrong} צלילים מיותרים`}` };
  const then: T2 = last ? { en: 'Again later.', he: 'נחזור אליו אחר כך.' } : { en: 'One more try.', he: 'עוד ניסיון אחד.' };
  const sub: T2 = n > 0 ? { en: `${ok} of ${total} notes right, all are needed. ${then.en}`, he: `${ok} מתוך ${total} צלילים נכונים, צריך את כולם. ${then.he}` } : { en: `All ${total} notes right, nothing extra is needed. ${then.en}`, he: `כל ${total} הצלילים נכונים, בלי צלילים נוספים. ${then.he}` };
  return { head, sub };
}

/**
 * A.3 the quick learn (mockup frames 4–6): the lick on the shared staff with its chords, the three steps, then one untimed
 * take (RubatoTake: no count-in, the take's own Listen and Play), up to QUICK_CHECK_TAKES. One clean take = known (it
 * enters the learner's licks and is picked); a miss names the notes measured against all of them.
 */
function LickLearnSheet({ d, name, lang, cal, ruleName, onTake, onKnown, onClose, demo }: { d: Drill; name: T2; lang: Lang; cal: DrillCalibration; ruleName: T2; onTake: LickLearn['onTake']; onKnown: () => void; onClose: () => void; /** Dev galleries only: the takes already played. */ demo?: TakeMetrics[] }) {
  const [takes, setTakes] = useState<{ m: TakeMetrics }[]>(() => (demo ?? []).map((m) => ({ m })));
  const last = takes[takes.length - 1]?.m ?? null;
  const clean = last?.verdict === 'clean';
  const over = !clean && takes.length >= QUICK_CHECK_TAKES;
  const dp = drillPiece(d);
  const wide = typeof window !== 'undefined' && window.innerWidth >= 560;
  const marks = last ? new Map<number, NoteMark>((last.perNote ?? []).map((x, i) => [dp.noteOf[i], x.ok ? 'ok' : 'wrong'])) : undefined;
  const chords = (d.chart ?? []).map((c) => c.split(/\s+/)[0]).filter(Boolean);
  const keyName = (d.title.en.split(' · ').pop() ?? '').trim();
  const step = (k: 1 | 2 | 3, t: T2) => (
    <li key={k}>
      <span className={`k-step-n${clean ? ' k-done' : ''}`}>{clean ? <LineIcon k="check" size={14} /> : k}</span>
      {t[lang]}
    </li>
  );
  const miss = last && !clean ? missLines(d, last, over) : null;
  return (
    <Sheet
      title={RULE_TX.learnTitle[lang]}
      onClose={onClose}
      lang={lang}
      data-lick-learn-sheet={clean ? 'clean' : over ? 'later' : last ? 'miss' : 'ready'}
      actions={
        clean || over ? (
          <Button variant="primary" block onClick={onClose} data-lick-learn-back="1">
            {RULE_TX.back[lang]}
          </Button>
        ) : undefined
      }
    >
      <div className="k-lick-learn-hd">
        <b>
          <bdi>{name[lang]}</bdi>
        </b>
        <small className="round-rules-label">
          {chords.map((c, i) => (
            <span key={i}>
              {i > 0 ? ' · ' : ''}
              <bdi dir="ltr">{c}</bdi>
            </span>
          ))}
          {' · '}
          {lang === 'he' ? (
            <>
              בסולם <bdi dir="ltr">{keyName}</bdi>
            </>
          ) : (
            <>in {keyName}</>
          )}
        </small>
      </div>
      {clean && (
        <>
          <FeedbackLine tone="right" lang={lang} data-lick-learn-fb="clean">
            {RULE_TX.added[lang]}
          </FeedbackLine>
          <p className="field-hint">{LTX.addedSub(ruleName)[lang]}</p>
        </>
      )}
      {miss && (
        <>
          <FeedbackLine tone="almost" lang={lang} data-lick-learn-fb={over ? 'later' : 'miss'}>
            {miss.head[lang]}
          </FeedbackLine>
          <p className="field-hint">{miss.sub[lang]}</p>
        </>
      )}
      {/* a phone takes the shared layout (systemsFor); the sheet is a phone's width on a wide screen too: two bars a line */}
      <ScoreView piece={dp.piece} look="card" timeSig={false} chordRow lang={lang} {...(wide ? { barsPerLine: 2 } : {})} {...(marks ? { marks } : {})} />
      {marks && <MarkLegend lang={lang} kinds={miss ? ['ok', 'wrong'] : ['ok']} />}
      {(!last || clean) && <ol className="k-steps">{[step(1, RULE_TX.s1), step(2, RULE_TX.s2), step(3, RULE_TX.s3)]}</ol>}
      {!clean && !over && (
        <>
          <RubatoTake
            key={takes.length}
            drill={d}
            lang={lang}
            cal={cal}
            help={null}
            onDone={(m, p) => {
              onTake(d, m, p);
              setTakes((t) => [...t, { m }]);
              if (m.verdict === 'clean') onKnown();
            }}
          />
          <p className="field-hint" data-lick-learn-take={takes.length + 1}>
            {LTX.takeOf(takes.length + 1, QUICK_CHECK_TAKES)[lang]}
          </p>
        </>
      )}
    </Sheet>
  );
}

function RulePicker({ d, lang, pick, licks, libUpTo, opts, onPick, onClose, onTest, learn, start }: { d: Drill; lang: Lang; pick: RulePick | null; licks: readonly LickOpt[]; libUpTo: number | null; opts: PickOpts; onPick: (p: RulePick | null) => void; onClose: () => void; onTest?: () => void; learn?: LickLearn; start?: { learn?: string; takes?: TakeMetrics[] } }) {
  const level = d.goal.stage?.level ?? 0;
  // every rule open at max(stage level, the known lines level) is listed; the lick duty opens once a lick is known or can
  // be learned here; the rules above it are one closed group (A.4)
  const ids = pickableRules(d, opts);
  const [ex, setEx] = useState<ConId | null>(null);
  const [learning, setLearning] = useState<string | null>(start?.learn ?? null);
  const takeKey = d.tonic?.key ?? Number(d.spec.key ?? 0);
  const cur = pick?.ids ?? [];
  const fits = (id: ConId) => cur.every((x) => x === id || conFits(conById(x), conById(id)));
  const set = (ids2: ConId[], lick = pick?.lick) => onPick({ ids: ids2, ...(ids2.includes('duty-lick') && lick ? { lick } : {}) });
  const usable = licks.filter((l) => l.state !== 'learn');
  const learnable = learn ? licks.filter((l) => l.state === 'learn') : [];
  const learnD = learning && learn ? learn.drillOf(learning) : null;
  const learnL = learning ? licks.find((l) => l.id === learning) : undefined;
  const dutyName = constraintName(stageConstraint('duty-lick', level));
  return (
    <>
      <Sheet title={RULE_TX.pickTitle[lang]} onClose={onClose} lang={lang} data-rule-picker={ids.length} actions={<Button variant="primary" block onClick={onClose}>{RULE_TX.done[lang]}</Button>}>
        <Toggle checked={!pick} onChange={(on) => onPick(on ? null : { ids: [] })} label={RULE_TX.auto[lang]} hint={RULE_TX.autoHint[lang]} data-rule-auto="1" />
        {pick && (
          <>
            <p className="field-hint">{RULE_TX.open[lang]}</p>
            {ids.map((id) => {
              const noLick = id === 'duty-lick' && !usable.length && !learnable.length;
              const on = cur.includes(id);
              const c = conById(id);
              const name = constraintName(stageConstraint(id, level))[lang];
              return (
                <div key={id} data-rule-opt={id}>
                  <Toggle checked={on} disabled={noLick || (!on && !fits(id))} onChange={(v) => set(v ? [...cur, id] : cur.filter((x) => x !== id), v && id === 'duty-lick' ? (pick.lick ?? usable[0]?.id) : pick.lick)} label={name} hint={noLick ? RULE_TX.noLick[lang] : RULE_CARDS[c.card]?.how[lang]} />
                  {!noLick && ruleExample(c.card, takeKey) && (
                    <Button size="sm" variant="ghost" onClick={() => setEx((x) => (x === id ? null : id))} aria-pressed={ex === id} data-rule-example-open={c.card}>
                      {RULE_TX.example[lang]}
                    </Button>
                  )}
                  {ex === id && <RuleExamplePanel card={c.card} takeKey={takeKey} lang={lang} />}
                  {on && id === 'duty-lick' && (usable.length > 0 || learnable.length > 0) && <LickList licks={licks} upTo={libUpTo} value={pick.lick} lang={lang} onPick={(lk) => set(cur, lk)} onLearn={learn ? setLearning : undefined} />}
                </div>
              );
            })}
            <ClosedGroup d={d} opts={opts} lang={lang} onTest={onTest} />
          </>
        )}
      </Sheet>
      {learnD && learnL && learn && (
        <LickLearnSheet
          d={learnD}
          name={learnL.name}
          lang={lang}
          cal={learn.cal}
          ruleName={dutyName}
          onTake={learn.onTake}
          onKnown={() => set(cur.includes('duty-lick') ? cur : [...cur, 'duty-lick'], learnL.id)}
          onClose={() => setLearning(null)}
          {...(start?.takes ? { demo: start.takes } : {})}
        />
      )}
    </>
  );
}

/** The brief's two groups: the rule that counts, this take's extra rules with the picker (fixed while a take runs). */
export function StageRulesBrief({ d, lang, pick, onPick, licks, libUpTo = null, fixed, opts, start, onTest, learn }: { d: Drill; lang: Lang; pick: RulePick | null; onPick: (p: RulePick | null) => void; licks: readonly LickOpt[]; /** A.3: the known vocabulary level the library part of the lick list shows up to (null: none known). */ libUpTo?: number | null; fixed?: boolean; opts: PickOpts; /** Dev galleries only: the first state (the how lines, an example, the picker open). */ start?: { how?: boolean; ex?: string; picker?: boolean; learn?: string; takes?: TakeMetrics[] }; /** A.4: the improvisation level test (the jazz track only; absent: the closed group names the level only). */ onTest?: () => void; /** A.3: the quick learn of a lick. */ learn?: LickLearn }) {
  const [open, setOpen] = useState(!!start?.picker);
  // each rule's how line: open on a wide screen; folded on a phone, so the take still fits one screen
  const [how, setHow] = useState(() => start?.how ?? (typeof matchMedia !== 'undefined' && matchMedia('(min-width: 1024px)').matches));
  const [exCard, setExCard] = useState<string | null>(start?.ex ?? null);
  const takeKey = d.tonic?.key ?? Number(d.spec.key ?? 0);
  const exBtn = (card: string | undefined) =>
    how && card && ruleExample(card, takeKey) ? (
      <Button size="sm" variant="ghost" onClick={() => setExCard((x) => (x === card ? null : card))} aria-pressed={exCard === card} data-rule-example-open={card}>
        {RULE_TX.example[lang]}
      </Button>
    ) : undefined;
  const g = d.goal.stage;
  if (!g) return null;
  const rules = countingRules(d);
  const lickName = pick?.lick ? licks.find((l) => l.id === pick.lick)?.name[lang] : undefined;
  return (
    <div className={TF_KEEP} data-stage-rules={rules.length}>
      {rules.length > 0 && (
        <div className="round-rules">
          <small className="round-rules-label">{RULE_TX.rule[lang]}</small>
          <Rows label={RULE_TX.rule[lang]}>
            {rules.map((r) => (
              <Row key={r.en} name={r[lang]} hint={how ? r.how?.[lang] : undefined} end={exBtn(r.card)} data-rule-row="1" />
            ))}
          </Rows>
        </div>
      )}
      {g.lh && <LhBriefLine lh={g.lh} lang={lang} />}
      <StageConstraintEntry g={g} lang={lang} none={RULE_TX.none[lang]} lick={lickName} how={how} end={(card) => exBtn(card)} />
      {how && exCard && <RuleExamplePanel card={exCard} takeKey={takeKey} lang={lang} />}
      {!fixed && (
        <div className="round-rules rule-pick-line">
          <Button size="sm" variant="tonal" onClick={() => setOpen(true)} data-rule-pick="1">
            {RULE_TX.choose[lang]}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setHow((x) => !x)} aria-expanded={how} data-rule-how="1">
            {how ? RULE_TX.howHide[lang] : RULE_TX.how[lang]}
          </Button>
        </div>
      )}
      {how && !pick && <small className="round-rules-label" data-rule-rotate="1">{RULE_TX.rotate[lang]}</small>}
      {open && <RulePicker d={d} lang={lang} pick={pick} licks={licks} libUpTo={libUpTo} opts={opts} onPick={onPick} onClose={() => setOpen(false)} onTest={onTest} learn={learn} start={start} />}
    </div>
  );
}

/** SPEC-LH-COMP-AXIS §6 items 1–3: the comping hand of the take — its rung and rhythm, why it was chosen, and the frontier
 *  mark, or "not measured" on the microphone (red team H13) (kit Row and Pill). A Hebrew line isolates each Latin name ("A/B") on its own. */
function LhBriefLine({ lh, lang }: { lh: NonNullable<NonNullable<Drill['goal']['stage']>['lh']>; lang: Lang }) {
  const b = lhBrief(lh, PIANO_LH);
  const tx = (t: T2) => (lang === 'he' ? isoLatin(t.he) : t.en);
  return (
    <div className="round-rules" data-lh-brief={lh.v} data-lh-why={lh.why}>
      <small className="round-rules-label">{RULE_TX.lh[lang]}</small>
      <Rows label={RULE_TX.lh[lang]}>
        <Row name={tx(b.line)} hint={tx(b.why)} end={b.unmeasured ? <Pill data-lh-unmeasured="1">{b.unmeasured[lang]}</Pill> : b.frontier ? <Pill data-lh-frontier="1">{b.frontier[lang]}</Pill> : undefined} data-lh-row="1" />
      </Rows>
    </div>
  );
}

const VERDICT_TX: Record<ChartVerdict['verdict'], T2> = {
  clean: { en: 'Clean: the rules kept, the line on the changes', he: 'נקי: הכללים נשמרו, הקו על ההרמוניה' },
  almost: { en: 'Almost: kept the rules, the line can sit closer to the changes', he: 'כמעט: הכללים נשמרו, הקו יכול לשבת קרוב יותר להרמוניה' },
  not: { en: 'A rule broke: play the chart again keeping its rules', he: 'כלל נשבר: נגנו שוב את המהלך ושמרו על הכללים שלו' },
  none: { en: 'Not counted: play it on your MIDI keyboard, one whole chorus', he: 'לא נספר: נגנו במקלדת MIDI, כורוס שלם' },
};
/** A ladder chart take's result under "The rule": the block verdict and, in the announced round, the round so far. */
export function ChartRuleResult({ v, lang }: { v: ChartVerdict; lang: Lang }) {
  const r = v.round;
  const he = lang === 'he';
  const roundLine = r ? (
    <span data-round-result={r.result ?? 'open'}>
      {he ? 'סבב אלתור' : 'Improvisation round'}: <bdi dir="ltr">{r.played}/{r.of}</bdi>
      {r.result === 'passed' ? (he ? ' · הבדיקה עברה' : ' · check passed') : r.result === 'failed' ? (he ? ' · צריך 2 נקיים מתוך 3, הרמה מחכה לבדיקה הבאה' : ' · 2 of 3 clean are needed, the level waits for the next check') : ''}
    </span>
  ) : undefined;
  return (
    <div className="round-rules" data-chart-verdict={v.verdict}>
      <small className="round-rules-label">{RULE_TX.ruleShort[lang]}</small>
      <Rows label={RULE_TX.ruleShort[lang]}>
        <Row name={VERDICT_TX[v.verdict][lang]} hint={roundLine} />
      </Rows>
    </div>
  );
}
