// Dev-only (#/dev/expr?lang=he|en): SPEC-VARIATIONS v2's two-axis take (staccato · crescendo from p) on the real take
// staff (TakeStaff: the label line, the marks and their legend) and its review (TakeReview: the axis lines behind Why?), from a
// synthetic take with the staccato met and the crescendo flat, for screenshots (mockup docs/mock-variation-axes.html).
// Not in the app's flow.
import { useEffect } from 'react';
import { generate } from '../../engine/drills/generate';
import { analyzeTake, expTimeMs } from '../../engine/drills/analyze';
import { materialOf, withExpr } from '../../engine/drills/expr';
import type { PlayedNote } from '../../engine/drills/types';
import { TakeReview } from '../TakeReview';
import { TakeStaff } from '../TakeStaff';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const BPM = 96;
const plain = generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R', scale: 'major', octaves: 1 } as Parameters<typeof generate>[0]);
const drill = withExpr(plain, [{ axis: 'artic', value: 'staccato' }, { axis: 'loud-shape', value: 'cresc', from: 'p', lv: 4 }], materialOf(plain, 'scale'), BPM)!;
const ns = [...drill.notes].sort((a, b) => a.beat - b.beat);
const played: PlayedNote[] = ns.map((n, k) => {
  const on = expTimeMs(drill, n.beat, BPM);
  const next = k + 1 < ns.length ? expTimeMs(drill, ns[k + 1].beat, BPM) : on + 60000 / BPM;
  return { pitch: n.pitch, on, off: on + (next - on) * 0.48, vel: 50 + (k % 3) };
});
const m = analyzeTake(drill, BPM, played);

export function ExprGallery() {
  useEffect(() => {
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, []);
  return (
    <main className="panel-screen" data-dev-expr={lang} style={{ padding: 14 }}>
      <h2 style={{ margin: '0 0 4px' }}>{lang === 'he' ? <>סולם <bdi>C</bdi> מז׳ור</> : 'C major scale'}</h2>
      <TakeStaff drill={drill} lang={lang} result={m} />
      <TakeReview m={m} lang={lang} drill={drill} onAgain={() => {}} onSlower={() => {}} onNext={() => {}} />
    </main>
  );
}
