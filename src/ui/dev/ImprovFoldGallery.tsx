// Dev-only (#/dev/improvfold?lang=he|en&v=brief|picker|result|say|lh-area|lh-sheet|lh-all; &stage=0a|v2|…, &cons=none|steps,…,
// &beat=N: the take running; the lh- ones are SPEC-LH-COMP-AXIS B4's Drills row and steps sheet for a learner at LH harmony
// 4): an improvisation stage's take screen (ui/ImproTake.tsx), its rules sheet, the rule picker, and a ladder chart take's
// verdict with the round tally, on the real components and styles. &lh=level|frontier|stage|mic: the comping hand of a
// learner at LH harmony / Bass 4 (a round: the level's rung; a take: the frontier), or with no level yet (the stage's).
import { useState } from 'react';
import '../../engine/topics';
import { generate } from '../../engine/drills/generate';
import { axisDrill } from '../../engine/drills/variationAxes';
import { STAGES } from '../../engine/improv/stageLadder';
import type { Drill, DrillSpec } from '../../engine/drills/types';
import { ImproTake } from '../ImproTake';
import { TakeTranscript, txSourceOf } from '../ImprovTranscript';
import { analyzeTake } from '../../engine/drills/analyze';
import { missWhy } from '../../engine/diagnose/missWhy';
import { withTodayLick } from '../../engine/improv/todayLick';
import { ChartRuleResult, RulePickButton, type LickLearn, type LickOpt, type RulePick } from '../StageRules';
import { lickById, lickDrill, LICKS } from '../../engine/licks';
import { lhCompTake } from '../../engine/improv/stageGen';
import type { ItemState, TakeMetrics } from '../../engine/drills/types';
import { LhCompSteps } from '../LhCompSteps';

const stage = (code: string): Drill => {
  const i = STAGES.findIndex((s) => s.code === code);
  const st = STAGES[i];
  return generate({ family: 'k-istage', kind: 'is-stage', hands: st.lh === 'none' ? 'R' : 'RL', option: i, key: 5, tempo: st.tempo[0], ...(st.mode === 'minor' ? { minor: true } : {}) } as DrillSpec);
};

export function ImprovFoldGallery() {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const lang = (q.get('lang') as 'he' | 'en') ?? 'en';
  const v = q.get('v') ?? 'brief';
  const base = stage(q.get('stage') ?? '4a');
  // &cons=lh-line,hands-10th: the take's extra rules (default steps + a lick duty); &ex=: the example open under How
  const cons = q.get('cons') === 'none' ? [] : (q.get('cons')?.split(',') ?? ['steps', 'duty-lick']);
  const d0 = cons.reduce<Drill>((x, id) => axisDrill(x, { kind: 'con', id: id as 'steps' }) ?? x, base);
  const lh = q.get('lh');
  const d = lh ? lhCompTake(d0, { level: () => (lh === 'stage' ? null : 4), known: () => true }, { solo: true, kind: lh === 'frontier' || lh === 'mic' ? 'take' : 'round', ...(lh === 'mic' ? { mic: true } : {}) }) : d0;
  const shown = withTodayLick(d);
  const [pick, setPick] = useState<RulePick | null>(v === 'picker' ? { ids: cons as 'steps'[], ...(cons.includes('duty-lick') ? { lick: q.get('licks') ? 'own-demo' : 'demo' } : {}) } : null);
  // SPEC-CONTENT-PREREQ A.3 (v=picker&licks=1): the lick list's states; &learn=<lick id>&take=clean|miss|later: the quick
  // learn sheet before a take / after a clean take / after a miss / after the second miss; &known=N: the known lines level
  const lib = LICKS.filter((l) => l.level <= 2);
  const licks: LickOpt[] = q.get('licks')
    ? [{ id: 'own-demo', name: { en: 'My turnaround', he: 'הטרנאראונד שלי' }, state: 'mine' }, { id: lib[0].id, name: lib[0].name, state: 'practised' }, { id: lib[1].id, name: lib[1].name, state: 'available' }, ...lib.slice(2, 14).map((l) => ({ id: l.id, name: l.name, state: 'learn' as const }))]
    : [{ id: 'demo', name: { en: 'Blues lick 2', he: 'ליק בלוז 2' } }];
  const learnId = q.get('learn') ?? undefined;
  const ld = learnId ? lickDrill(lickById(learnId)!, 0, 'piano') : null;
  const take = q.get('take');
  const fake = (bad: number[]): TakeMetrics => ({ verdict: bad.length ? 'almost' : 'clean', wrong: 0, perNote: (ld?.notes ?? []).map((_, i) => ({ ok: !bad.includes(i), dev: 0, exp: {} as never, played: null })) }) as unknown as TakeMetrics;
  const bad = ld ? ld.notes.map((n, i) => ({ i, bar: Math.floor(n.beat / (ld.meter || 4)) })).filter((x) => x.bar === 1).slice(0, 2).map((x) => x.i) : [];
  const takes = take === 'clean' ? [fake([])] : take === 'miss' ? [fake(bad)] : take === 'later' ? [fake(bad), fake(bad)] : undefined;
  const learn: LickLearn = { cal: { offsetMs: 0 } as never, drillOf: (id) => { const l = lickById(id); return l ? lickDrill(l, 0, 'piano') : null; }, onTake: () => {} };
  const known = q.get('known');
  if (v.startsWith('lh-')) {
    const e = (day: number, rung: string) => ({ at: `2026-12-${day}T10:00:00.000Z`, bpm: 112, chord: true as const, rung });
    const items = { demo: { itemId: 'demo', partLog: [e(18, 'V4'), e(19, 'V4'), e(20, 'V5')] } as unknown as ItemState };
    return (
      <div dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang} className="drills">
        <main className="drills-screen c2-drills" data-shot={v}>
          <div className="drill-families">
            <LhCompSteps items={items} learner={{ level: () => 4, known: () => true }} stageLevel={4} lang={lang} onPractise={() => {}} start={{ sheet: v !== 'lh-area', all: v === 'lh-all' }} />
          </div>
        </main>
      </div>
    );
  }
  if (v === 'say') {
    // a line through every bar (a chord tone a beat), the left hand as written: what the take says, its bars outlined
    // (&comp=1: the learner's own shells under it, a chord on each change)
    const ms = 60000 / shown.startBpm;
    const g = shown.goal.stage!;
    const line = Array.from({ length: shown.beats }, (_, b) => {
      const s = g.scales.find((x) => b >= x.at && b < x.at + x.beats)!;
      return { pitch: 60 + ((s.cts[b % 3] + 12) % 12), on: b * ms, off: (b + 0.9) * ms, vel: 70 };
    });
    const own = q.get('comp') ? g.scales.flatMap((s) => [s.cts[0], s.cts[1], s.cts[s.cts.length - 1]].map((pc) => ({ pitch: 48 + ((pc + 12) % 12), on: s.at * ms, off: (s.at + s.beats * 0.95) * ms, vel: 60 }))) : [];
    const m = analyzeTake(shown, shown.startBpm, [...own, ...shown.notes.map((n) => ({ pitch: n.pitch, on: n.beat * ms, off: (n.beat + n.dur) * ms, vel: 60 })), ...line].sort((a, b) => a.on - b.on));
    return (
      <div dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang} className="drills">
        <section data-shot="say" className="drill-run">
          <p className="drill-why">{missWhy(m)[lang]}</p>
          <TakeTranscript src={txSourceOf(shown)} notes={m.captured ?? []} bpm={shown.startBpm} lang={lang} say={m.say?.bars} compOut={!!m.compOut} />
        </section>
      </div>
    );
  }
  return (
    <div dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang} className="drills">
      {v !== 'result' && (
        <section data-shot={v} className="drill-run">
          <ImproTake drill={shown} heard={null} beat={Number(q.get('beat') ?? -1)} lang={lang} colours={false} onColours={() => {}} />
          <RulePickButton d={d} lang={lang} pick={pick} onPick={setPick} licks={licks} libUpTo={q.get('licks') ? 2 : null} opts={{ licks: true, acquired: true, ...(known ? { known: Number(known) } : {}) }} onTest={() => {}} learn={learn} start={{ picker: v === 'picker', ...(learnId ? { learn: learnId } : {}), ...(takes ? { takes } : {}) }} />
        </section>
      )}
      {v === 'result' && (
        <section data-shot="result" className="drill-run">
          <ChartRuleResult v={{ verdict: 'clean' }} lang={lang} />
          <ChartRuleResult v={{ verdict: 'almost', round: { played: 2, of: 3, clean: 1 } }} lang={lang} />
          <ChartRuleResult v={{ verdict: 'clean', round: { played: 3, of: 3, clean: 2, result: 'passed' } }} lang={lang} />
        </section>
      )}
    </div>
  );
}
