// SPEC-IMPROV-FOLD §2 (owner 2026-12-20, mockup docs/mockups/improv-fold.html frames 2–4): the improvisation take's rules
// in two titled groups — the rule that counts toward the level (the stage's cards, or a ladder chart's own rules) and this
// take's extra rules (the variation engine's constraints: trial, never changing the result) — on the brief, with the
// rule picker; and the same two headings on the result (one heading for the extra rules on both).
//
// The picker (owner 2026-12-20): only the rules open at the take's level (variationAxes constraintsFor, the one variety
// selector's own list); the default is the engine's choice. The rule that counts is set by the stage, never picked. "A lick
// every N bars" names one of the learner's practised licks; with none practised it is shown off, with the reason.
// Kit only (Sheet, Toggle, Field, Button); no emoji; names of licks and chords in <bdi>.

import { useState } from 'react';
import { Button, Sheet } from './kit';
import { Field, Toggle } from './kit/exercise';
import { RULE_NAME } from '../engine/improvRules';
import { RULE_CARDS } from '../engine/ruleCards';
import { CONSTRAINT_LEGEND, constraintName } from '../engine/improv/stageMeasure';
import { StageConstraintEntry } from './StageConstraintChips';
import { conFits, conById, pickableRules, stageConstraint, type ConId } from '../engine/drills/variationAxes';
import type { Drill } from '../engine/drills/types';
import type { ChartVerdict } from './TakeLine';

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
  rotate: { en: 'The extra rules rotate every take: the ones you used least and missed most come first, never the same set twice in a row.', he: 'הכללים הנוספים מתחלפים בכל טייק: קודם אלה שהכי פחות תרגלתם והחטאתם, ואף פעם לא אותה קבוצה פעמיים ברצף.' },
  none: { en: 'None this take.', he: 'אין בטייק הזה.' },
  choose: { en: 'Choose', he: 'לבחור' },
  pickTitle: { en: 'Extra rules for this take', he: 'כללים נוספים לטייק הזה' },
  auto: { en: 'Chosen for you', he: 'נבחרים בשבילכם' },
  autoHint: { en: 'The app picks them, rotating each take.', he: 'האפליקציה בוחרת, ומחליפה בכל טייק.' },
  open: { en: 'Open at your level', he: 'פתוחים ברמה שלכם' },
  noLick: { en: 'Practise a lick in Drills › Improvisation › Vocabulary first.', he: 'קודם תרגלו ליק בתרגילים › אלתור › אוצר מילים.' },
  lick: { en: 'Which lick', he: 'איזה ליק' },
  done: { en: 'Done', he: 'סיום' },
} satisfies Record<string, T2>;

/** The rule that counts: a ladder chart's own rules, else the stage's rule cards. */
export function countingRules(d: Drill): T2[] {
  const b = d.goal.stage?.block;
  if (b) return b.rules.map((r) => (RULE_NAME as Record<string, T2>)[r] ?? { en: r, he: r });
  return (d.goal.improv?.cards ?? []).map((c) => (RULE_NAME as Record<string, T2>)[c] ?? RULE_CARDS[c]?.name ?? { en: c, he: c });
}

function RulePicker({ d, lang, pick, licks, opts, onPick, onClose }: { d: Drill; lang: Lang; pick: RulePick | null; licks: readonly { id: string; name: T2 }[]; opts: { licks: boolean; acquired?: boolean }; onPick: (p: RulePick | null) => void; onClose: () => void }) {
  const level = d.goal.stage?.level ?? 0;
  // every rule open at the level is listed; the lick duty shows off (with its reason) until a lick was practised
  const ids = pickableRules(d, opts);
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
export function StageRulesBrief({ d, lang, pick, onPick, licks, fixed, opts }: { d: Drill; lang: Lang; pick: RulePick | null; onPick: (p: RulePick | null) => void; licks: readonly { id: string; name: T2 }[]; fixed?: boolean; opts: { licks: boolean; acquired?: boolean } }) {
  const [open, setOpen] = useState(false);
  const g = d.goal.stage;
  if (!g) return null;
  const rules = countingRules(d);
  const lickName = pick?.lick ? licks.find((l) => l.id === pick.lick)?.name[lang] : undefined;
  return (
    <div data-stage-rules={rules.length}>
      {rules.length > 0 && (
        <div className="round-rules">
          <small className="round-rules-label">{RULE_TX.rule[lang]}</small>
          <ul className="rule-chips round" aria-label={RULE_TX.rule[lang]} data-rule-chips={rules.length}>
            {rules.map((r) => (
              <li key={r.en}>{r[lang]}</li>
            ))}
          </ul>
        </div>
      )}
      <StageConstraintEntry g={g} lang={lang} none={RULE_TX.none[lang]} lick={lickName} />
      {!fixed && (
        <div className="round-rules">
          <Button size="sm" variant="tonal" onClick={() => setOpen(true)} data-rule-pick="1">
            {RULE_TX.choose[lang]}
          </Button>
          {!pick && <small className="round-rules-label">{RULE_TX.rotate[lang]}</small>}
        </div>
      )}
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
  return (
    <div className="round-rules" data-chart-verdict={v.verdict}>
      <small className="round-rules-label">{RULE_TX.ruleShort[lang]}</small>
      <p className={v.verdict === 'clean' ? 'ok' : 'no'}>{VERDICT_TX[v.verdict][lang]}</p>
      {r && (
        <p className={r.result === 'passed' ? 'ok' : 'field-hint'} data-round-result={r.result ?? 'open'}>
          {lang === 'he' ? 'סבב אלתור' : 'Improvisation round'}: <bdi dir="ltr">{r.played}/{r.of}</bdi>
          {r.result === 'passed' ? (lang === 'he' ? ' · הבדיקה עברה' : ' · check passed') : r.result === 'failed' ? (lang === 'he' ? ' · צריך 2 נקיים מתוך 3, הרמה מחכה לבדיקה הבאה' : ' · 2 of 3 clean are needed, the level waits for the next check') : ''}
        </p>
      )}
    </div>
  );
}
