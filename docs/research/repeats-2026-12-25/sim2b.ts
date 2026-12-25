import '../src/engine/topics';
import { appendFileSync } from 'node:fs';
import { families, familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { coachSkip, walkNext, zToStep, zLevelOf, zToItem, coachable, coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, type CoachState } from '../src/engine/drills/coach';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { itemPass, newItem } from '../src/engine/drills/ladder';
import { itemStatus, withCeiling } from '../src/engine/drills/itemStatus';
import { QUARTERS_BPM, withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import { planFamily } from '../src/engine/drills/todayPlan';
import { cellKey } from '../src/engine/drills/keyMatrix';
import { chalMemSet } from '../src/engine/challenge';
import { noteCover } from '../src/engine/dailyAllocation';
import { subGapShares } from '../src/engine/practice/subGate';
import { mulberry32 } from '../src/engine/measure/sim/prng';
import { localDayOf } from '../src/engine/localDay';
import { inJazz, planRecordOf } from '../src/engine/trackRecord';
import { lickPool } from '../src/engine/vocab';
import { daPlan } from '../src/ui/dailyPlan';
import { formCell, matrixTierOf, pianoGatesOf, projectionInput, ensureDayKey } from '../src/ui/todayTech';
import { axisReaders, axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';
import { registerProgressStores, progressStores, sourcesOf } from '../src/ui/courseProgress';
import { courseView } from '../src/engine/progressView';
import { SUB_AREAS } from '../src/engine/subAreas';
import { testUnits, unitStarts } from '../src/engine/testUnits';

const RD = Date; let CLOCK = 0;
class SD extends RD { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(CLOCK); } static now() { return CLOCK; } }
(globalThis as any).Date = SD;
const AS = JSON.parse(process.argv[2]); for (const A of (Array.isArray(AS) ? AS : [AS]) as { track: string; level: number; p: number; T: number; seeds: number[]; sessions: number; mod?: string; out: string; probe?: boolean; trace?: boolean }[]) {
const [course, tr] = A.track === 'guitar' ? ['guitar', 'jazz'] : A.track === 'drums' ? ['drums', null] : ['keys', A.track];
const inst = course === 'keys' ? 'piano' : course;
const VIEW: any = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null };
function metrics(d: any, bpm: number, nps: number, clean: boolean, free: boolean): any {
  const th = thresholds(bandOfBpm(d, bpm));
  return { verdict: clean ? 'clean' : 'not', bpm, nps, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 3, missing: 0, timingMean: 0, timingSD: free ? null : (clean ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, velSD: 5, balance: null, overlap: null };
}
const passedOf = (items: any): string[] => Object.values(items).filter((st: any) => (st.targetBpm ?? 0) > 0 && itemPass(st, 0, st.targetBpm).target).map((st: any) => st.itemId);
const T0 = RD.UTC(2026, 11, 1, 8);
const strip = (id: string) => id.replace(/:(x|reg|rhy|split|col|con|rte)-[^:]*/g, '');
for (const seed of A.seeds) {
  const wall = RD.now();
  const store = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k) };
  chalMemSet(null);
  const rng = mulberry32(seed * 7919 + A.level * 101 + Math.round(A.p * 100));
  let rows: any = {};
  CLOCK = T0;
  let starts: any = {};
  const L = A.level;
  let areas0: Record<string, number> = {};
  if (L > 0) {
    const us: any[] = testUnits(course as never, tr ? { tracks: [tr] } as never : undefined) as any[];
    const areaIds = [...new Set(us.map((u) => u.area as string))];
    const placedTier = Object.fromEntries(areaIds.map((a) => [a, { t: L, src: 'test', at: '2026-11-30T10:00:00.000Z', ...(course === 'keys' ? { subs: Object.fromEntries(SUB_AREAS.filter((s: any) => s.area === a).map((s: any) => [s.id, L])) } : {}) }]));
    rows = mergeAxisRows({}, axisStoreRow(course as never, { placedTier } as never)) as any;
    starts = unitStarts(course as never, { units: us.map((u) => ({ key: u.key, sub: u.sub, area: u.area, level: L, how: "own", probed: [], families: [...new Set(u.steps.filter((x: any) => x.level <= L).map((x: any) => x.family))] })) } as never) ?? {};
  }
  const s: any = { activeCourse: course, courseStart: { [course]: { report: L >= 4 ? 'well' : L > 0 ? 'bit' : 'new' } }, drillStart: {}, ...(tr ? { styleFocus: { [course]: { main: tr, also: [] } }, courseTracks: { [course]: { tracks: [tr], electives: [] } } } : {}) };
  const ds: any = { ...DEFAULT_DRILL_SETTINGS, instrument: inst, keyOrder: 'fifths-up' };
  const order = 'fifths-up';
  let items: any = {}; let cover: any = {};
  const passedAt = new Map<string, number>(); const itemMin = new Map<string, number>(); const passMin: number[] = [];
  let practised = 0; let served = 0; let firstRise = -1; let riseN = 0; let firstSub = -1; let subRise = 0;
  const lv0 = new Map<string, number>(); const sub0 = new Map<string, number>();
  const levels = () => {
    const src: any = { ...sourcesOf({ drillItems: items, vocal: undefined } as never), ...progressStores(), now: CLOCK, ...(tr ? { track: tr } : {}) };
    return courseView(course as never, src).areas as any[];
  };
  const reg = () => { const r = axisReaders(rows); registerProgressStores({ axis: r, earTrials: r, earRounds: r, levelUps: r, improv: r, ...(tr ? { track: tr, tracks: [tr] } : {}), pieces: [], tunes: null } as never); };
  reg();
  const eff = (a: any) => Math.max(a.level ?? -1, a.placed ?? -1);
  const subsOf = (a: any): any[] => (Array.isArray(a.subs) ? a.subs : a.subs?.rows ?? Object.entries(a.subs ?? {}).map(([id, v]: any) => (v && typeof v === 'object' ? { id, ...v } : { id, level: v })));
  for (const a of levels()) { lv0.set(a.area, eff(a)); for (const u of subsOf(a)) sub0.set(u.id ?? u.sub, Math.max(eff(u), L > 0 ? L : -1)); }
  if (A.probe && seed === A.seeds[0]) console.log(JSON.stringify(levels().map((a) => [a.area, a.level, a.placed, Object.keys(a).join(','), a.subs])).slice(0, 1500));
  const B: any[] = [];
  for (let k = 0; k < A.sessions; k++) {
    reg();
    let now = T0 + k * 86_400_000; CLOCK = now;
    const day = new RD(now).toISOString().slice(0, 10);
    const tier = matrixTierOf(s, ds, items, starts);
    const gates: any = pianoGatesOf(s, ds, items, starts, now);
    const jazz = tr ? inJazz(s, course as never) : false;
    const gap = gates ? subGapShares(gates) : {};
    const base: any = { skilled: L > 0 || tier >= 2, noProbe: true, ...(gates ? { subW: gates } : {}), ...(Object.keys(gap).length ? { subGap: gap } : {}), ...(jazz ? { jazz: true } : {}) };
    const runs: any[] = [];
    if (A.mod === 'key') {
      const fam = keySessionLadder(families(inst as never), [0, 7, 5, 2, 10, 9, 3, 4, 8, 11, 1, 6][k % 12], 'major', tier, items, { jazz, instrument: inst, now, ...(gates ? { licks: lickPool(items, undefined), gates } : {}), tracks: planRecordOf(s, course as never) } as never);
      if (fam) runs.push({ fam, bg: { ...base, minutes: A.T }, minutes: A.T, tag: 'key' });
    } else if (A.mod === 'topic') {
      const id = (L < 1 ? ['scales', 'cadences'] : L < 4 ? ['scales', 'arpeggios', 'cadences'] : ['arpeggios', 'k-sharm', 'cadences'])[k % (L < 1 ? 2 : 3)];
      runs.push({ fam: familyById(id as never), bg: { ...base, gate: 'piano', spiral: true, minutes: A.T }, minutes: A.T, tag: `topic:${id}` });
    } else {
      if (course !== 'drums') ensureDayKey(s, ds, items, day, starts);
      const plan: any = daPlan({ s, ds, items, course, day, T: A.T, reviewsDue: 0, view: VIEW, midi: true, input: true, cover, now: `${day}T08:00`, starts } as never);
      const by = new Map((course === 'drums' ? [] : projectionInput(s, ds, items, starts)?.cells ?? []).map((c: any) => [cellKey(c), c]));
      const axes: string[] = [];
      for (const b of plan?.blocks ?? []) {
        const t = b.target; if (t.axis) axes.push(t.axis); if (b.id === 'da-time') axes.push('dose-time'); if (b.id === 'da-touch') axes.push('dose-touch');
        if (t.kind === 'rung' && t.cells?.length) {
          const cs = t.cells.map((x: string) => by.get(x)).filter(Boolean).map((c: any) => formCell(c, t.form?.[cellKey(c)]));
          const rs = (t.reserve ?? []).map((x: string) => by.get(x)).filter(Boolean);
          if (cs.length) runs.push({ fam: planFamily(cs.map((cell: any) => ({ cell, why: t.confirm?.includes(cellKey(cell)) ? 'confirm' : 'strengthen' })) as never, undefined, rs.map((cell: any) => ({ cell, why: 'strengthen' })) as never), bg: { ...base, block: true, walk: true, resumeAt: 0, spiral: true, minutes: b.minutes }, minutes: b.minutes, tag: t.axis ?? 'rung' });
          else runs.push({ minutes: b.minutes, tag: 'lost' });
        } else if (t.kind === 'family' && t.levels?.length && !t.sight) {
          const f: any = familyById(t.family); const lv = f.levels.filter((x: any) => t.levels.includes(x.id)); const g = { ...f, levels: lv };
          if (coachable(g, order)) runs.push({ fam: g, bg: { ...base, block: true, minutes: b.minutes, startStep: t.levels[t.levels.length - 1] }, minutes: b.minutes, tag: `dose:${t.family}` });
          else runs.push({ queue: lv.flatMap((l: any) => { try { return levelDrills(l, order); } catch { return []; } }).filter((d: any) => itemStatus(items[d.itemId], d.startBpm, itemTargetBpm(d)) !== 'closed').slice(0, 12), minutes: b.minutes, tag: `list:${t.family}` });
        } else if (t.kind === 'family' && !t.sight) {
          const f: any = familyById(t.family);
          if (f && coachable(f, order)) runs.push({ fam: f, bg: { ...base, block: true, minutes: b.minutes }, minutes: b.minutes, tag: `fam:${t.family}` });
          else runs.push({ minutes: b.minutes, tag: `x:${t.family}` });
        } else runs.push({ minutes: b.minutes, tag: `x:${t.sight ? 'sight' : t.kind}` });
      }
      cover = noteCover(cover, course as never, `${day}T08:00`, axes as never);
    }
    if (A.probe && seed === A.seeds[0]) console.log(k, runs.map((r) => `${r.tag} ${r.minutes}m${r.fam ? ` (${r.fam.levels.length})` : r.queue ? ` q${r.queue.length}` : ''}`).join(' | '));
    for (const run of runs) {
      const end = now + run.minutes * 60_000; const t00 = now; served += run.minutes;
      if (run.fam) {
        const seq: any[] = []; const O = { run: 0, id: '', ex: new Map<string, number>(), fr: 0, un: 0, left: new Set<string>() };
        let c: CoachState = coachStart(run.fam, items, order, now, run.bg);
        let ended = false;
        for (let n = 0; n < 400 && now < end; n++) {
          const t: any = coachTake(run.fam, c, items, order, () => true);
          const d = t.drill; const free = t.stage === 'free'; const qrt = t.stage === 'quarters';
          const shown = free ? null : qrt ? QUARTERS_BPM : (t.play?.bpm ?? t.bpm);
          const nps = free ? 0 : qrt ? QUARTERS_BPM / 60 : (t.nps ?? (t.bpm * notesPerBeat(d)) / 60);
          const target = itemTargetBpm(d);
          const clean = rng() < A.p || (free && rng() < 0.7);
          const m = metrics(d, t.bpm, t.nps ?? nps, clean, free);
          const st0 = items[d.itemId] ?? newItem(d); const at = new RD(now).toISOString();
          const played = t.play ? subDrill(d, t.play.per) : d;
          const sec = free ? played.beats * 1.1 + 6 : ((played.beats + 4) * 60) / (shown ?? t.bpm) + 6;
          if (t.stage === 'free' || t.stage === 'quarters') items[d.itemId] = withStageTake(st0, t.stage, m);
          else items[d.itemId] = applyDrillTake(items, st0, m, t.bpm, at, DEFAULT_DRILL_SETTINGS, { targetBpm: target, activeMs: Math.round(sec * 1000), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) } as never).state;
          const ex = (t.stageInfo?.rung ?? (t.kind === 'lead' || t.kind === 'review' ? t.level.id : c.steps[c.step])) + '|' + d.spec.key;
          seq.push([ex, d.itemId, clean ? 1 : 0, t.stage ? 1 : 0, t.warm || t.declared ? 'w' : t.confirm ? 'c' : t.challenge ? 'h' : t.variation ? 'v' : t.coldCheck ? 'm' : t.kind[0], Math.round(sec), t.bpm, t.play?.per ?? 0]);
          itemMin.set(d.itemId, (itemMin.get(d.itemId) ?? 0) + sec / 60); practised += sec / 60;
          now += sec * 1000; CLOCK = now;
          const nx: any = coachAfter(run.fam, c, t, m, items, order, now, () => true);
          if (nx.ceiling && items[nx.ceiling.itemId]) items[nx.ceiling.itemId] = withCeiling(items[nx.ceiling.itemId], nx.ceiling.bpm, localDayOf(new RD(now).toISOString()));
          for (const x of nx.items ?? []) { const { ceil: _c, ...cur } = items[x.itemId] ?? x; items[x.itemId] = { ...cur, stages: x.stages, ...(x.ceil ? { ceil: x.ceil } : {}) }; }
          c = nx.state;
          if (!nx.end) {
            O.run = O.id === d.itemId ? O.run + 1 : 1; O.id = d.itemId; O.ex.set(ex, (O.ex.get(ex) ?? 0) + 1); O.fr = clean ? 0 : O.fr + 1;
            const busy = !!(c as any).chal?.pending || !!(c as any).ks?.chal?.pending || !!(c as any).vary?.pending?.step;
            const exOver = O.ex.get(ex)! >= 8 || O.fr >= 4; const formOver = O.fr >= 2 || O.run >= 5 || (O.run >= 3 && !clean);
            if (exOver) O.left.add(ex);
            if (!busy && (exOver || formOver)) {
              const exOf = (x: any) => { const t2: any = coachTake(run.fam, x, items, order, () => true); return [(t2.stageInfo?.rung ?? (t2.kind === 'lead' || t2.kind === 'review' ? t2.level.id : x.steps[x.step])) + '|' + t2.drill.spec.key, t2.drill.itemId]; };
              let done = false; let [e2, id2] = exOf(c);
              if (id2 !== d.itemId && !O.left.has(e2)) done = true;
              if (!done && !exOver && !(c as any).ks) {
                const lv: any = zLevelOf(run.fam, (c as any).steps[(c as any).step]);
                for (let q = 1; q < lv.specs.length && !done; q++) { const c2: any = { ...c }; try { zToItem(c2, lv, ((c as any).spec + q) % lv.specs.length, items, order as never); const [e3, id3] = exOf(c2); if (e3 === ex && id3 !== d.itemId) { c = c2; done = true; } } catch {} }
              }
              let x: any = c;
              for (let q = 0; q < 6 && !done; q++) { const nxs: any = coachSkip(run.fam, x, items, order, now); if (!nxs) break; x = nxs; const [e3, id3] = exOf(x); if (!O.left.has(e3) && (e3 !== ex)) { c = x; done = true; } }
              if (!done && (c as any).walk) { const w = walkNext(c); if (w !== null) { const c2: any = { ...c, entered: [...((c as any).entered ?? []), w] }; zToStep(run.fam, c2, w, items, order as never); c = c2; done = true; } }
              if (!done && !(c as any).ks) { const N = (c as any).steps.length, at = (c as any).step; for (const w of [...Array(N).keys()].filter((i) => i !== at).sort((p, q) => Math.abs(p - at) - Math.abs(q - at) || q - p)) { const c2: any = { ...c }; try { zToStep(run.fam, c2, w, items, order as never); const [e3] = exOf(c2); if (e3 !== ex && !O.left.has(e3)) { c = c2; done = true; break; } } catch {} } }
              if (done) { O.run = 0; O.id = ''; O.fr = 0; } else { O.un++; if (exOver && ((c as any).walk || run.bg.block)) { ended = now < end - 30_000; break; } }
            }
          }
          if (nx.end) { ended = now < end - 30_000; break; }
        }
        B.push({ k, tag: run.tag, min: run.minutes, un: O.un, n: run.fam.levels.length, early: ended ? Math.round((end - now) / 6000) / 10 : 0, seq });
      } else B.push({ k, tag: run.tag, min: run.minutes, n: 0, early: 0, seq: [] });
      now = Math.max(now, end); void t00; CLOCK = now;
    }
    items = JSON.parse(JSON.stringify(items));
    for (const id of passedOf(items)) if (!passedAt.has(id)) { passedAt.set(id, k); passMin.push(itemMin.get(id) ?? 0); }
    if (k % (A.T > 30 ? 2 : 4) === (A.T > 30 ? 1 : 3) || k === A.sessions - 1) {
      reg(); let r = 0, sr = 0;
      for (const a of levels()) { if (eff(a) > (lv0.get(a.area) ?? -1)) r++; for (const u of subsOf(a)) if (eff(u) > (sub0.get(u.id ?? u.sub) ?? -1)) sr++; }
      if (r && firstRise < 0) firstRise = served; if (sr && firstSub < 0) firstSub = served; riseN = r; subRise = sr;
    }
  }
  const o = { ...A, seeds: undefined, out: undefined, seed, practised: Math.round(practised), served, passed: passedAt.size, passMin: passMin.map((x) => Math.round(x * 10) / 10), touched: Object.values(items).filter((x: any) => x.takes > 0).length, firstRise, riseN, firstSub, subRise, wall: RD.now() - wall, B };
  appendFileSync(A.out, JSON.stringify(o) + '\n');
  if (A.probe) console.log(`seed ${seed} wall ${o.wall} ms, passed ${o.passed}, rise ${firstRise}/${riseN} sub ${firstSub}/${subRise}, takes ${B.reduce((a, b) => a + b.seq.length, 0)}`);
}
}
