// Dev-only (#/dev/look?lang=he|en&bars=8|20&step=5): the sight-reading look page (ui/LookPage.tsx) over a real generated
// k-read passage hands together, for the fit proof and screenshots (SPEC-READ-PREVIEW §11; coordinator 2026-12-22).
// bars=8: the first stage-c passage of step ≥ `step` that has both hands and 8 bars. bars=20: such passages joined bar to
// bar (the generator caps a passage at 8 bars) and cut at 20 bars. Not in the app's flow.
import { useMemo } from 'react';
import { generate } from '../../engine/drills/generate';
import { familyById } from '../../engine/drills/plan';
import type { Drill } from '../../engine/drills/types';
import { ladderDrill } from '../../engine/reading/ladder';
import { K_READ_LEVEL } from '../../engine/reading/phraseMarks';
import { previewFacts, lookSeconds } from '../../engine/reading/preview';
import { LookPage } from '../LookPage';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const want = Number(q.get('bars') ?? 8);
const from = Number(q.get('step') ?? 5);
// stage=a: the free-time look (RubatoTake): double time, the line says "Free time" instead of a tempo
const stageA = q.get('stage') === 'a';

function passage(step: number, salt: string): Drill | null {
  const lv = familyById('k-read')?.levels[step - 1];
  if (!lv) return null;
  return ladderDrill({ level: K_READ_LEVEL[step], stage: 'c', key: 0, salt, own: new Set(), seen: new Set(), generate: (k, s) => generate({ ...lv.specs[0], key: k, tempo: lv.tempo?.[0] ?? 60, seed: [...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 100000 }) }).drill;
}

function find(): { drill: Drill; step: number } | null {
  for (let step = from; step <= 15; step++)
    for (let i = 0; i < 6; i++) {
      const d = passage(step, `look${i}`);
      if (!d) continue;
      const f = previewFacts(d);
      if (f.together && f.bars >= Math.min(8, want)) return { drill: d, step };
    }
  return null;
}

function joined(base: Drill, step: number): Drill {
  const meter = base.meter || 4;
  const notes = [...base.notes];
  let at = previewFacts(base).bars * meter;
  for (let i = 1; at < want * meter && i < 12; i++) {
    const d = passage(step, `look-more${i}`);
    if (!d || d.meter !== base.meter || d.keySig !== base.keySig) continue;
    const bars = previewFacts(d).bars;
    for (const n of d.notes) if (n.beat + at < want * meter) notes.push({ ...n, beat: n.beat + at, dur: Math.min(n.dur, want * meter - (n.beat + at)) });
    at += bars * meter;
  }
  return { ...base, notes, beats: Math.min(at, want * meter) };
}

export function LookGallery() {
  const got = useMemo(find, []);
  const drill = useMemo(() => (got ? (want > 8 ? joined(got.drill, got.step) : got.drill) : null), [got]);
  if (!drill || !got) return <p>no passage</p>;
  const f = previewFacts(drill);
  const secs = lookSeconds(f, { level: K_READ_LEVEL[got.step], stage: stageA ? 'a' : 'c' }) ?? 30;
  return (
    <main data-glance-gallery={f.bars} data-glance-step={got.step} data-glance-together={f.together ? 1 : 0}>
      <LookPage drill={drill} bpm={stageA ? null : drill.startBpm} lang={lang} left={secs} pedal onStart={() => undefined} />
    </main>
  );
}
