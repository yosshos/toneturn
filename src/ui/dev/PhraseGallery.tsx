// Dev-only (#/dev/phrase): the by-ear phrase strip (L-086) on real drills, the playhead animated, for screenshots.
import { useEffect, useState } from 'react';
import { families as familiesOf, specDrills } from '../../engine/drills/plan';
import type { Drill } from '../../engine/drills/types';
import { FadedScore } from '../FadedScore';

function pick(): Drill[] {
  const out: Drill[] = [];
  const want = [/3rds?.*broken|broken.*3rds?/i, /triplet|swing/i, /arpegg/i, /lick|line/i];
  const all: Drill[] = [];
  for (const f of familiesOf('piano'))
    for (const l of f.levels.slice(0, 6))
      for (let k = 0; k < Math.min(2, l.specs.length); k++) {
        const d = (() => { try { return specDrills(l, k, 'fifths-up')[0]; } catch { return undefined; } })();
        if (d && d.notes?.length && d.title) all.push(d);
      }
  for (const re of want) {
    const d = all.find((x) => re.test(x.title.en) && !out.includes(x));
    if (d) out.push(d);
  }
  return out.length ? out : all.slice(0, 3);
}

export function PhraseGallery() {
  const lang = (new URLSearchParams(location.hash.split('?')[1] ?? '').get('lang') as 'he' | 'en') ?? 'en';
  const [drills] = useState(pick);
  const [beat, setBeat] = useState(-1);
  const freeze = new URLSearchParams(location.hash.split('?')[1] ?? '').get('beat');
  useEffect(() => {
    if (freeze) return setBeat(Number(freeze));
    let raf = 0;
    const t0 = performance.now();
    const tick = () => {
      setBeat(((performance.now() - t0) / 500) % 30);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [freeze]);
  return (
    <div dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang} style={{ padding: 16, display: 'grid', gap: 16, maxWidth: 1100, margin: '0 auto' }}>
      {drills.map((d) => (
        <div key={d.itemId} style={{ display: 'grid', gap: 4 }}>
          <small data-title>{d.title[lang]} · {d.beats} beats / {d.meter || 4}</small>
          <FadedScore drill={d} fade="none" byEar shown={false} onShow={() => {}} beat={beat} lang={lang} bpm={88} full={null} autoListen={false} />
        </div>
      ))}
    </div>
  );
}
