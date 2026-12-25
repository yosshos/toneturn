import sys
S=sys.argv[1]; p=S+'/snap/tests/noStall/zdrills.ts'
s=open(S+'/snap/tests/noStall/drills.ts',encoding='utf-8',newline='').read().replace('\r\n','\n')
s=s.replace("  const plan = daPlan(ctxOf(items, day))!;\n","""  const Z = (globalThis as any).Z as { s: Settings; starts: any; T: number };
  const plan = daPlan({ ...ctxOf(items, day, Z.T), s: Z.s, starts: Z.starts } as Ctx)!;
  const lvOf = new Map(P.flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
  const mk = (keys: string[]): MatrixCell[] => keys.flatMap((k) => { const [group, root, ...x] = k.split(':'); const id = x.join(':').replace(/^.*:/, ''); const l = lvOf.get(id); return l ? [{ group, root: Number(root), rung: x.join(':'), tier: 0, need: { s: 0 }, level: { ...l, keys: [Number(root)] } } as unknown as MatrixCell] : []; });
  const cellsOf = (_i: unknown, keys: string[], _d: string) => mk(keys);
""",1)
s=s.replace("  for (const b of plan?.blocks ?? []) {\n    if (b.target.kind !== 'rung'","  for (const b of plan?.blocks ?? []) {\n    if (b.target.kind === 'family' && b.target.levels?.length) { const f = P.find((x) => x.id === b.target.family)!; out.push({ fam: { ...f, levels: f.levels.filter((l) => (b.target as any).levels.includes(l.id)) }, bg: { skilled: true, noProbe: true, startStep: b.target.levels[b.target.levels.length - 1] } as any, minutes: b.minutes }); continue; }\n    if (b.target.kind !== 'rung'",1)
s=s.replace("      let c: CoachState = (back","      (globalThis as any).ZB = ((globalThis as any).ZB ?? 0) + 1;\n      let c: CoachState = (back",1)
s=s.replace("        rows.push({ ...(nx.state.over","        (globalThis as any).ZR.push([s, (globalThis as any).ZB, d.itemId, v, run.minutes, t.level.id, [d.itemId, t.stage ?? '', t.play?.per ?? '', t.variation ? JSON.stringify(t.variation).slice(0, 160) : ''].join('|'), nps, tnOf, (sv?.tempo?.targetNps ?? 0)]);\n        rows.push({ ...(nx.state.over",1)
open(p,'w',encoding='utf-8',newline='').write(s)
open(S+'/snap/tests/zsame.test.ts','w',encoding='utf-8').write("""
import { appendFileSync, writeFileSync } from 'node:fs';
import { it, vi } from 'vitest';
import '../src/engine/topics';
import { runCoach } from './noStall/zdrills';
import { unitStarts } from '../src/engine/testUnits';
import { SUB_AREAS } from '../src/engine/subAreas';
import { registerProgressStores } from '../src/ui/courseProgress';
import { axisReaders, axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';
vi.setConfig({ testTimeout: 3_000_000 });
const mem = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) });
it('repeats', () => {
  const G = globalThis as any; writeFileSync('zrep.jsonl', '');
  for (const seed of [7, 8]) for (const track of ['jazz', 'classical']) for (const level of [0, 2, 4, 6]) for (const T of [30, 60]) for (const p of [0.9, 0.5, 0.2]) {
    mem.clear();
    const areas = ['technique', 'touch', 'time', 'harmony', 'comping', 'solo', 'improv', 'byear', 'reading'].filter((a) => track === 'jazz' || (a !== 'comping' && a !== 'improv'));
    const rows = level ? (mergeAxisRows({}, axisStoreRow('keys', { placedTier: Object.fromEntries(areas.map((a) => [a, { t: level, src: 'test', at: '2026-12-01T10:00:00.000Z', subs: Object.fromEntries(SUB_AREAS.filter((s) => s.area === a).map((s) => [s.id, level])) }])) } as never)) as never) : {};
    const ax = axisReaders(rows as never); registerProgressStores({ axis: ax, earTrials: ax, earRounds: ax, levelUps: ax, improv: ax, track, tracks: [track] } as never);
    G.Z = { s: { courseStart: { keys: { report: level > 3 ? 'well' : level ? 'bit' : 'new' } }, drillStart: {}, courseTracks: { keys: { tracks: [track], electives: [] } } }, T, starts: level ? unitStarts('keys', { units: [{ level, families: ['k-rhythm', 'control'], how: 'own' }] } as any) : {} };
    G.ZR = []; G.ZB = 0; let err = '';
    try { runCoach('workout', 'struggling' as never, seed, { sessions: 4, p } as never); } catch (e) { err = String(e).slice(0, 160); }
    appendFileSync('zrep.jsonl', JSON.stringify({ seed, track, level, T, p, err, R: G.ZR }) + '\\n');
  }
});
""")
