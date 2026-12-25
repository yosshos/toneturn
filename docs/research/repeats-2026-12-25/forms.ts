import '../src/engine/topics';
import { writeFileSync } from 'node:fs';
import { families, specDrills } from '../src/engine/drills/plan';
import { eachHand } from '../src/engine/drills/eachHand';
import { contentTier } from '../src/engine/contentTier';
import { STEP_SUB, subOf } from '../src/engine/subAreas';
import { areaOf } from '../src/engine/areaMap';
import { axesFor } from '../src/engine/drills/variationAxes';
import { exprCandidates, materialOf } from '../src/engine/drills/expr';
import { nextLickStep } from '../src/engine/drills/variation';
import { keyFacet } from '../src/engine/drills/keyFacet';
import { stepTrackTag } from '../src/engine/tracks';
(globalThis as any).localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const rows: any[] = [];
for (const [course, inst] of [['keys', 'piano'], ['guitar', 'guitar'], ['drums', 'drums']] as const) for (const f of families(inst as never) as any[]) for (const l0 of f.levels) {
  const tier = contentTier(l0.id); if (tier === null) continue;
  const sub = course === 'keys' ? (STEP_SUB as any)[l0.id] : areaOf(course as never, f.id, l0.id); if (!sub) continue;
  let l: any; try { l = eachHand(l0); } catch { continue; }
  const own = new Set<string>(); const bodies = new Set<string>(); const note = new Set<string>(); const expr = new Set<string>(); let d0: any = null; let bad = 0; let stage = false; let fresh = false;
  l.specs.forEach((_: any, k: number) => { try { const ds = specDrills(l, k, 'fifths-up'); const d: any = ds.find((x) => x.spec.key === (ds[0].spec.key)) ?? ds[0]; if (!d) { bad++; return; }
    own.add(d.itemId); d0 ??= d; if (d.goal?.stage) stage = true; if (d.sung || d.write || d.listen) fresh = true;
    bodies.add(`${d.spec.hands ?? ''}|${d.notes.map((n: any) => `${n.pitch ?? n.voice ?? ''}@${n.beat}${n.hand ?? ''}`).join(' ')}`);
    const sub1 = course === 'keys' ? (subOf(l0.id) as any) : undefined;
    try { for (const a of axesFor(d, tier, { acquired: true, ...(sub1 ? { sub: sub1 } : {}), subLevel: () => tier, midi: true } as never) as any[]) note.add(a.kind === 'con' ? `con:${a.id}` : a.kind === 'reg' ? 'reg' : a.kind === 'rte' ? `rte:${a.route}` : a.kind === 'split' ? `split:${a.lh}` : a.kind); } catch {}
    try { if (inst === 'piano' && nextLickStep(d, {}, 0)) note.add('lick'); } catch {}
    try { const role = (keyFacet(d) as any)?.role; for (const v of exprCandidates(d, { W: () => tier, role, bpm: Math.max(72, d.startBpm), m: materialOf(d, role), ...(sub1 ? { sub: sub1 } : {}) } as never) as any[]) { if (v.axis === 'swing') note.add('swing'); else if (v.axis === 'accent') note.add('accent'); else if (v.axis !== 'click' && v.axis !== 'place') expr.add(v.axis); } } catch {}
  } catch { bad++; } });
  if (!d0) { rows.push({ course, sub, tier, id: l0.id, fam: f.id, err: 1 }); continue; }
  rows.push({ course, sub, tier, id: l0.id, title: l0.title?.en, fam: f.id, tag: stepTrackTag(l0.id) ?? '', own: bodies.size - 1, note: [...note], expr: [...expr], stage, fresh, untimed: !!d0.untimed || !!d0.rubatoOnly });
}
writeFileSync('tmpk/forms.json', JSON.stringify(rows));
console.log(rows.length, rows.filter((r) => r.err).length);
