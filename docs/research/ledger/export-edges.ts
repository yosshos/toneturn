// READ-ONLY: the prerequisite edges of the one offer gate (src/engine/offer/graph.ts PREREQ_EDGES, the app's own list), asked about
// the pairs the piano research's A1 map names. For each pair "to waits for from": is there a direct edge, or a chain of edges?
// Run: node --experimental-transform-types --import <resolve-hook.mjs> docs/research/ledger/export-edges.ts <out.json>
import { writeFileSync } from 'node:fs';
import { edgesInto, PREREQ_EDGES, familyOrderMode } from '../../../src/engine/offer/graph';

/** the pairs of A1 (research row, waiting step, the step(s) it should wait for) */
const PAIRS: [row: string, to: string, from: string[]][] = [
  ['1', 'k-first-5', ['k-first-1']],
  ['1', 'fingers-1', ['k-first-1', 'k-first-5']],
  ['3', 'scales-1', ['k-first-3']],
  ['5', 'k-sharm-43', ['scales-1', 'scales-3']],
  ['7', 'control-20', ['scales-17']],
  ['8', 'control-28', ['k-indep-14']],
  ['9', 'control-10', ['cadences-1']],
  ['10', 'k-rhythm-8', ['k-rhythm-19']],
  ['11', 'k-rhythm-4', ['k-rhythm-10', 'k-rhythm-11']],
  ['13', 'accomp-3', ['k-keyx-4']],
  ['14', 'k-lh-8', ['k-lh-19', 'k-lh-5']],
  ['15', 'k-rbr-2', ['k-first-10']],
  ['16', 'k-harm-13', ['k-cadlib-42', 'control-6']],
  ['17', 'k-ear-19', ['k-ear-4']],
  ['18', 'k-ear-27', ['k-sharm-43']],
];
const nodes = (id: string) => [id, `tech:${id}`];
const direct = (to: string): string[] => nodes(to).flatMap((n) => edgesInto(n).flatMap((e) => e.from.map((f) => f.node.replace(/^tech:/, '') + '[' + e.source + ']')));
/** every node the target waits for, through edges only, any depth */
function reach(to: string): Set<string> {
  const seen = new Set<string>();
  const todo = [to];
  while (todo.length) {
    const n = todo.pop()!;
    for (const m of nodes(n)) for (const e of edgesInto(m)) for (const f of e.from) {
      const id = f.node.replace(/^tech:/, '');
      if (!seen.has(id)) (seen.add(id), todo.push(id));
    }
  }
  return seen;
}
const out = PAIRS.map(([row, to, from]) => {
  const r = reach(to);
  return { row, to, from, direct: direct(to), mode: familyOrderMode(to.replace(/-\d+$/, '')), reachAny: from.map((f) => ({ from: f, reached: r.has(f) })) };
});
console.log('edges in the gate', PREREQ_EDGES.length);
writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
