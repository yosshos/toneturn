import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { CLEAN, SLOPPY, WEAK_L, cellOf, matrix, planBlocks, play, playCells, playKey, playTopic, sum, topicFam, type HandRun, type Learner } from './sim';
import { P } from './sim';

it('dump', () => {
  const out: Record<string, unknown> = {};
  const all = matrix({}, 8);
  const hasRL = (c: (typeof all)[number]) => { const h = (c.level.specs as { hands?: string }[]).map((s) => s.hands); return h.includes('R') && h.includes('L'); };
  const oneR = (c: (typeof all)[number]) => (c.level.specs as { hands?: string }[]).every((s) => s.hands === 'R');
  const kinds = new Map<string, string>();
  for (const c of all) if (c.root === 0) kinds.set(c.level.id, `${c.rung}|${(c.level.specs as { hands?: string; kind?: string }[]).map((s) => `${s.kind}:${s.hands}`).join(',')}`);
  out.kinds = Object.fromEntries(kinds);
  const third = cellOf((c) => (c.level.specs as { kind?: string }[]).some((s) => s.kind === 'hl-3b'));
  const others = matrix({}, 4).filter((c) => c.root === 0 && c.group === 'major' && c.level.id !== third.level.id);
  const seen = new Set<string>();
  const uniq = others.filter((c) => !seen.has(c.rung) && !!seen.add(c.rung));
  const lick = uniq.filter((c) => oneR(c) && /bebop|harrisline|tpair/.test(c.level.id));
  const sc = cellOf((c) => (c.level.specs as { kind?: string; hands?: string; octaves?: number }[]).some((s) => s.kind === 'scale' && s.hands === 'R' && s.octaves === 1));
  const blocks: Record<string, (L: Learner, seed: number) => HandRun> = {
    'one exercise, both hands, reserve (technique 9)': (L, s) => playCells([third], uniq.filter((c) => /k-sharm-(5|7|9)$/.test(c.level.id)), L, 9, { seed: s }),
    'one exercise, both hands, no reserve (climb 7)': (L, s) => playCells([sc], [], L, 7, { seed: s }),
    'one lick, licks in reserve (improv 9)': (L, s) => playCells(lick.slice(0, 1), lick.slice(1, 5), L, 9, { seed: s }),
    'three exercises rotating (12)': (L, s) => playCells(uniq.filter(hasRL).slice(0, 3), uniq.filter(hasRL).slice(3, 6), L, 12, { seed: s }),
    'By topic k-sharm (15)': (L, s) => playTopic(topicFam('k-sharm'), L, 15, { seed: s }),
    'By topic scales (15)': (L, s) => playTopic(topicFam('scales'), L, 15, { seed: s }),
    'key session L3 (30)': (L, s) => playKey(3, L, 30, { seed: s }),
    'key session L1 (15)': (L, s) => playKey(1, L, 15, { seed: s }),
    'key session L5 (45)': (L, s) => playKey(5, L, 45, { seed: s }),
  };
  for (const [i, b] of planBlocks({}, 30).entries()) blocks[`plan block ${i} ${b.axis} (${b.minutes}) cells ${b.cells.length}+${b.reserve.length}`] = (L, s) => playCells(b.cells, b.reserve, L, b.minutes, { seed: s });
  const rows: string[] = [];
  for (const [name, f] of Object.entries(blocks)) {
    rows.push(`## ${name}`);
    for (const L of [CLEAN, WEAK_L, SLOPPY]) {
      const rs = [1, 2, 3, 4].map((s) => f(L, s));
      const ss = rs.map(sum);
      const av = (k: 'R' | 'L' | 'RL' | 'gain' | 'done' | 'levels') => (ss.reduce((a, x) => a + x[k], 0) / ss.length).toFixed(1);
      const mx = (k: 'run' | 'pairRun' | 'runTakes') => Math.max(...ss.map((x) => x[k])).toFixed(1);
      rows.push(`${L.name.padEnd(15)} R ${av('R')} L ${av('L')} RL ${av('RL')} min | longest one-hand run ${mx('run')} min ${mx('runTakes')} takes, in one two-hand exercise ${mx('pairRun')} min | gain ${av('gain')} at target ${av('done')} exercises ${av('levels')} | takes ${rs[0].takes.length} left ${rs[0].left.toFixed(1)} | ${ss[0].seq}`);
    }
  }
  void P; void play;
  writeFileSync(process.env.HT_OUT ?? 'ht.txt', rows.join('\n'));
  writeFileSync((process.env.HT_OUT ?? 'ht.txt') + '.kinds.json', JSON.stringify(out.kinds, null, 1));
}, 600_000);
