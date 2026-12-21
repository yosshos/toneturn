// Dev-only (#/dev/improvfold?lang=he|en&v=brief|how|picker|result): SPEC-IMPROV-FOLD for screenshots — a stage take's
// rules (the rule that counts, the extra rules, Choose), the how lines with a rule's example, the rule picker, and a
// ladder chart take's verdict with the round tally, on the real components and styles.
import { useState } from 'react';
import '../../engine/topics';
import { generate } from '../../engine/drills/generate';
import { axisDrill } from '../../engine/drills/variationAxes';
import { STAGES } from '../../engine/improv/stageLadder';
import type { Drill, DrillSpec } from '../../engine/drills/types';
import { ChartRuleResult, StageRulesBrief, type RulePick } from '../StageRules';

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
  const cons = q.get('cons')?.split(',') ?? ['steps', 'duty-lick'];
  const d = cons.reduce<Drill>((x, id) => axisDrill(x, { kind: 'con', id: id as 'steps' }) ?? x, base);
  const [pick, setPick] = useState<RulePick | null>(v === 'picker' ? { ids: cons as 'steps'[], ...(cons.includes('duty-lick') ? { lick: 'demo' } : {}) } : null);
  const licks = [{ id: 'demo', name: { en: 'Blues lick 2', he: 'ליק בלוז 2' } }];
  return (
    <div dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang} className="drills">
      {v !== 'result' && (
        <section data-shot={v} className="drill-run">
          <StageRulesBrief d={d} lang={lang} pick={pick} onPick={setPick} licks={licks} opts={{ licks: true, acquired: true }} start={{ how: v === 'how', ex: v === 'how' ? (q.get('ex') ?? 'steps') : undefined, picker: v === 'picker' }} />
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
