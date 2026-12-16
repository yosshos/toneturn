// Sim S7 (SPEC-STANDARDS-LIBRARY v1.8 §14.14.4): a learner who passes every take, at n = 2 and 3, mixed major and minor
// tunes from the canon, on the real functions (fresh.ts, takeStore.ts, targetTempo.ts; no copies). Reports the counts per
// key by L8, the keys never counted, and that `freshKeys` is never empty for a tune with a non-empty open set.
// Run: npx tsx scripts/sim/standards-fresh.ts
import type { StandardEntry } from '../../src/content/standards/schema';
import { STANDARD_RECORDS } from '../../src/engine/standardsLib';
import { targetTempo } from '../../src/engine/standardsLib/targetTempo';
import { addTake, emptyTuneStore, makeTake, openKeys, requiredRolesAt, suggestKey, tuneFreshKeys, tunesTracks, type TuneStore, type TunesTrack } from '../../src/engine/tunes';

export interface SimFreshResult {
  n: number;
  counts: number;
  /** Counts per key (keyId → count). */
  perKey: Record<string, number>;
  keysUsed: number;
  /** Times a tune with a non-empty open set had no fresh key. */
  emptyFresh: number;
}

export function simFresh(n: number): SimFreshResult {
  const base = tunesTracks().find((t) => t.track === 'jazz' && t.roles.length === 3)!;
  const tt: TunesTrack = { ...base, tunesPerLevel: n };
  // the canon, verified and not views, major and minor interleaved (a learner who picks both)
  const recs = STANDARD_RECORDS.filter((e) => e.status === 'verified' && !e.viewOf && !e.retired && !e.home.homeUnsettled);
  const maj = recs.filter((e) => !e.home.minor);
  const min = recs.filter((e) => e.home.minor);
  const order: StandardEntry[] = [];
  for (let i = 0; i < Math.max(maj.length, min.length); i++) order.push(...(maj[i] ? [maj[i]] : []), ...(min[i] ? [min[i]] : []));
  const byId = (id: string) => recs.find((e) => e.id === id);
  let store: TuneStore = emptyTuneStore();
  let emptyFresh = 0;
  let at = 1;
  let next = 0;
  for (let L = 0; L <= 8; L++) {
    let made = 0;
    for (let tries = 0; made < n && tries < order.length; tries++) {
      const rec = order[next++ % order.length];
      const roles = requiredRolesAt(tt, rec, L);
      if (!roles.length || store.counts.some((c) => c.tuneId === rec.id && c.level >= L)) continue;
      const open = openKeys(tt, rec, L, roles);
      const fresh = tuneFreshKeys(tt, rec, L, store.counts);
      if (open.length && !fresh.length) emptyFresh++;
      const k = suggestKey(fresh, () => 0);
      if (!k) continue;
      const before = store.counts.length;
      for (const role of roles) {
        const interval = (((k.pc - rec.home.key) % 12) + 12) % 12;
        store = addTake(tt, store, makeTake(rec, { tuneId: rec.id, role, interval, variant: { id: 'sim' }, level: L, areaLevel: L, bpm: targetTempo(rec, L), clean: true, at: at++ }), byId);
      }
      if (store.counts.length > before) made++;
    }
  }
  const perKey: Record<string, number> = {};
  for (const c of store.counts) perKey[c.key] = (perKey[c.key] ?? 0) + 1;
  return { n, counts: store.counts.length, perKey, keysUsed: Object.keys(perKey).length, emptyFresh };
}

if (typeof process !== 'undefined' && process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/sim/standards-fresh.ts')) {
  for (const n of [2, 3]) {
    const r = simFresh(n);
    const never = 24 - r.keysUsed;
    console.log(`n = ${n}: ${r.counts} counts on ${r.keysUsed} keys (${never} of 24 never counted); empty fresh sets: ${r.emptyFresh}`);
    console.log('  per key:', JSON.stringify(r.perKey));
  }
}
