// SPEC-IMPROV-FOLD §2 (owner 2026-12-20, mockup docs/mockups/improv-fold.html frames 2–4): the improvisation take's rules
// in two titled groups — the rule that counts toward the level (the stage's cards, or a ladder chart's own rules) and this
// take's extra rules (the variation engine's constraints: trial, never changing the result) — on the brief, with the
// rule picker; and the same two headings on the result (one heading for the extra rules on both).
//
// The picker (owner 2026-12-20): only the rules open at the take's level (variationAxes constraintsFor, the one variety
// selector's own list); the default is the engine's choice. The rule that counts is set by the stage, never picked. "A lick
// every N bars" names one of the learner's practised licks; with none practised it is shown off, with the reason.
// Kit only (Sheet, Toggle, Field, Button); no emoji; names of licks and chords in <bdi>.

import { useRef, useState } from 'react';
import { Button, Row, Rows, Sheet, TF_KEEP } from './kit';
import { Field, Toggle } from './kit/exercise';
import { RULE_NAME } from '../engine/improvRules';
import { RULE_CARDS } from '../engine/ruleCards';
import { CONSTRAINT_LEGEND, constraintName } from '../engine/improv/stageMeasure';
import { StageConstraintEntry } from './StageConstraintChips';
import { conFits, conById, pickableRules, stageConstraint, type ConId } from '../engine/drills/variationAxes';
import type { Drill } from '../engine/drills/types';
import type { ChartVerdict } from './TakeLine';
import { LineScore, ScoreView } from './ScoreView';
import type { Piece } from '../engine/piece/score';
import { piano } from './services';
import { ruleExample } from '../engine/improv/ruleExample';
import { graceTargets } from '../engine/improv/graces';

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
  auto: { en: 'Chosen for you', he: 'נבחרים בשבילכם' },
  autoHint: { en: 'The app picks them, rotating each take.', he: 'האפליקציה בוחרת, ומחליפה בכל טייק.' },
  open: { en: 'Open at your level', he: 'פתוחים ברמה שלכם' },
  noLick: { en: 'Practise a lick first: Drills, Improvisation, Vocabulary.', he: 'קודם תרגלו ליק: תרגילים, אלתור, אוצר מילים.' },
  lick: { en: 'Which lick', he: 'איזה ליק' },
  done: { en: 'Done', he: 'סיום' },
  example: { en: 'Example', he: 'דוגמה' },
  exampleOf: { en: 'Example, in another key', he: 'דוגמה, בסולם אחר' },
  listen: { en: 'Listen', he: 'להאזין' },
  stop: { en: 'Stop', he: 'עצירה' },
} satisfies Record<string, T2>;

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

function RulePicker({ d, lang, pick, licks, opts, onPick, onClose }: { d: Drill; lang: Lang; pick: RulePick | null; licks: readonly { id: string; name: T2 }[]; opts: { licks: boolean; acquired?: boolean }; onPick: (p: RulePick | null) => void; onClose: () => void }) {
  const level = d.goal.stage?.level ?? 0;
  // every rule open at the level is listed; the lick duty shows off (with its reason) until a lick was practised
  const ids = pickableRules(d, opts);
  const [ex, setEx] = useState<ConId | null>(null);
  const takeKey = d.tonic?.key ?? Number(d.spec.key ?? 0);
  const cur = pick?.ids ?? [];
  const fits = (id: ConId) => cur.every((x) => x === id || conFits(conById(x), conById(id)));
  const set = (ids2: ConId[], lick = pick?.lick) => onPick({ ids: ids2, ...(ids2.includes('duty-lick') && lick ? { lick } : {}) });
  return (
    <Sheet title={RULE_TX.pickTitle[lang]} onClose={onClose} lang={lang} data-rule-picker={ids.length} actions={<Button variant="primary" block onClick={onClose}>{RULE_TX.done[lang]}</Button>}>
      <Toggle checked={!pick} onChange={(on) => onPick(on ? null : { ids: [] })} label={RULE_TX.auto[lang]} hint={RULE_TX.autoHint[lang]} data-rule-auto="1" />
      {pick && (
        <>
          <p className="field-hint">{RULE_TX.open[lang]}</p>
          {ids.map((id) => {
            const noLick = id === 'duty-lick' && !licks.length;
            const on = cur.includes(id);
            const c = conById(id);
            const name = constraintName(stageConstraint(id, level))[lang];
            return (
              <div key={id} data-rule-opt={id}>
                <Toggle checked={on} disabled={noLick || (!on && !fits(id))} onChange={(v) => set(v ? [...cur, id] : cur.filter((x) => x !== id), v && id === 'duty-lick' ? (pick.lick ?? licks[0]?.id) : pick.lick)} label={name} hint={noLick ? RULE_TX.noLick[lang] : RULE_CARDS[c.card]?.how[lang]} />
                {!noLick && ruleExample(c.card, takeKey) && (
                  <Button size="sm" variant="ghost" onClick={() => setEx((x) => (x === id ? null : id))} aria-pressed={ex === id} data-rule-example-open={c.card}>
                    {RULE_TX.example[lang]}
                  </Button>
                )}
                {ex === id && <RuleExamplePanel card={c.card} takeKey={takeKey} lang={lang} />}
                {on && id === 'duty-lick' && licks.length > 0 && <Field label={RULE_TX.lick[lang]} options={licks.map((l) => ({ id: l.id, label: l.name[lang] }))} value={pick.lick ?? licks[0].id} onChange={(e) => set(cur, (e.target as HTMLSelectElement).value)} data-rule-lick="1" />}
              </div>
            );
          })}
        </>
      )}
    </Sheet>
  );
}

/** The brief's two groups: the rule that counts, this take's extra rules with the picker (fixed while a take runs). */
export function StageRulesBrief({ d, lang, pick, onPick, licks, fixed, opts, start }: { d: Drill; lang: Lang; pick: RulePick | null; onPick: (p: RulePick | null) => void; licks: readonly { id: string; name: T2 }[]; fixed?: boolean; opts: { licks: boolean; acquired?: boolean }; /** Dev galleries only: the first state (the how lines, an example, the picker open). */ start?: { how?: boolean; ex?: string; picker?: boolean } }) {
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
      {open && <RulePicker d={d} lang={lang} pick={pick} licks={licks} opts={opts} onPick={onPick} onClose={() => setOpen(false)} />}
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
