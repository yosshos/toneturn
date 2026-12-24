import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { CLEAN, playKey } from './sim';
import type { ItemState } from '../../src/engine/drills/types';
it('dbg', () => {
  const o: string[] = [];
  for (const [tier, root] of [[1, 6], [4, 6], [5, 6], [1, 0]]) {
    let items: Record<string, ItemState> = {};
    const t = { R: 0, L: 0, RL: 0 }; const n = { R: 0, L: 0, RL: 0 };
    const by: Record<string, string> = {};
    for (let k = 0; k < (root ? 3 : 10); k++) {
      const r = playKey(tier, { ...CLEAN, slip: 0.05 }, 30, { seed: k + 1, items, now: Date.UTC(2026, 11, 13, 7) + k * 86_400_000, root });
      items = r.items;
      if (tier === 5) { o.push(`-- session ${k}`); for (const x of r.takes) if (x.hands !== 'RL') o.push(`   ${x.at.toFixed(1)} ${x.hands} ${x.stage} ${x.item} ${x.bpm} ${x.min.toFixed(2)} ${x.clean ? 'ok' : 'MISS'}${x.warm ? 'W' : ''}${x.free ? 'free' : ''} ${JSON.stringify(items[x.item]?.takeLog?.length)} | ${x.line.slice(0, 90)}`); }
      for (const x of r.takes) if (x.pair || x.stage?.match(/B-[1234]$/)) { t[x.hands] += x.min; n[x.hands]++; if (!x.warm) by[x.item] = (by[x.item] ?? '') + (x.clean ? '+' : '-'); }
      for (const id of new Set(r.takes.map((x) => x.item))) by[id] = (by[id] ?? '') + '|';
    }
    o.push(`tier ${tier} root ${root}: min R ${t.R.toFixed(1)} L ${t.L.toFixed(1)}  takes R ${n.R} L ${n.L}`);
    for (const [k, v] of Object.entries(by).sort()) if (/:[RL]:|:[RL]$/.test(k) && /[+-]/.test(v)) o.push(`   ${k} ${v}`);
  }
  writeFileSync(process.env.HT_OUT!, o.join('\n'));
}, 300000);
