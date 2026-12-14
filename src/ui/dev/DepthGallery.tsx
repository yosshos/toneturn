// Dev-only (#/dev/depth?lang=he|en&ids=k-indep-14:0,control-28:0&key=0): the new SPEC-PIANO-DEPTH steps on the real drill
// staff (DrillStaff, with fingering), one per `step:option`, for screenshots. Not in the app's flow.
import { useEffect } from 'react';
import { generate } from '../../engine/drills/generate';
import { families } from '../../engine/drills/plan';
import type { DrillSpec } from '../../engine/drills/types';
import { DrillStaff } from '../DrillTake';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const key = Number(q.get('key') ?? 0);
const DEFAULT = 'k-indep-14:0,k-indep-14:1,k-indep-14:2,control-28:0,control-29:0,control-30:0,k-pedal-4:0,k-pedal-6:0,k-rhythm-8:0,k-rhythm-9:0,k-rhythm-9:1,k-rhythm-10:0,k-rhythm-15:0';

export function DepthGallery() {
  useEffect(() => {
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, []);
  const lvls = families('piano').flatMap((f) => f.levels);
  const items = (q.get('ids') ?? DEFAULT).split(',').map((x) => {
    const [id, o] = x.split(':');
    const l = lvls.find((v) => v.id === id)!;
    const sp = l.specs[Number(o ?? 0)];
    return { id, drill: generate({ ...sp, key } as DrillSpec) };
  });
  return (
    <main className="panel-screen" data-dev-depth={lang} style={{ padding: 14 }}>
      {items.map(({ id, drill }, i) => (
        <section key={i} style={{ marginBottom: 18 }}>
          <h3 style={{ margin: '0 0 4px', fontSize: 15 }}>
            <bdi>{id}</bdi> · {drill.title[lang]}
          </h3>
          <DrillStaff drill={drill} lang={lang} fingering />
        </section>
      ))}
    </main>
  );
}
