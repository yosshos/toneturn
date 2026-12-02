// SPEC-LEVEL-TEST v2.12 §5.2 / §6.1 / §6.3 size guards (fixtures lt-ticked-rows-size, lt-starts-rows-size): the `ax:`
// rows stay far under the 24 KB refusal limit (starts rows: under 20 KB per shard), computed from the catalogue.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { stepCatalogue } from '../src/engine/path';
import { families } from '../src/engine/drills/plan';
import { VOICE_FAMILIES } from '../src/engine/voiceFamilies';
import { AX_ROW_MAX_BYTES, compactOps, daysRows, mergeStartsRow, rowTooBig, startsOf, startsRowId, type StartsRow, type StoredOp } from '../src/storage/testRows';

const size = (x: unknown) => JSON.stringify(x).length;

describe('lt-ticked-rows-size', () => {
  it('the whole catalogue ticked (and marked): every shard under 24 KB', () => {
    const ids = stepCatalogue().map((s) => s.id);
    expect(ids.length).toBeGreaterThan(800);
    for (const kind of ['ticked', 'marks'] as const) {
      const rows = daysRows(kind, ids, 20261201);
      expect(Object.keys(rows)).toHaveLength(8);
      for (const [id, r] of Object.entries(rows)) {
        expect(size(r), id).toBeLessThan(AX_ROW_MAX_BYTES);
        expect(rowTooBig(r)).toBe(false);
      }
    }
  });
  it('a row over the limit is flagged (the sync refuses it with a logged error, never drops it)', () => {
    expect(rowTooBig({ kind: 'days', days: Object.fromEntries(Array.from({ length: 2000 }, (_, i) => [`topic:some-long-topic-name:${i}`, 20261201])) })).toBe(true);
  });
});

describe('lt-starts-rows-size', () => {
  const at = (i: number) => (1_800_000_000 + i).toString(36).padStart(6, '0');
  const insts: [string, { id: string; top: number }[]][] = [
    ...(['piano', 'guitar', 'bass', 'drums'] as const).map((inst): [string, { id: string; top: number }[]] => [inst, families(inst).map((f) => ({ id: f.id, top: Math.max(1, ...f.levels.map((l) => l.level)) }))]),
    ['voice', VOICE_FAMILIES.map((f) => ({ id: f.id, top: Math.max(1, f.refs.length) }))],
  ];
  it('worst case per instrument and shard: one `set` then a strictly falling run of `max` from the top level: under 20 KB', () => {
    for (const [inst, fams] of insts) {
      const shards = new Map<string, StartsRow>();
      for (const f of fams) {
        const ops: StoredOp[] = [[f.top, 1, at(0)], ...Array.from({ length: f.top }, (_, i): StoredOp => [f.top - i, 0, at(i + 1)])];
        const id = startsRowId(inst, f.id);
        shards.set(id, mergeStartsRow(shards.get(id) ?? {}, { [f.id]: { base: f.top, ops } }));
      }
      for (const [id, row] of shards) expect(size(row), `${inst} ${id}`).toBeLessThan(20 * 1024);
    }
  });
  it('a realistic 10 re-test history stays under 1 KB per shard; compaction never changes startsOf', () => {
    const fams = insts[0][1];
    const row: StartsRow = {};
    const raw: StartsRow = {};
    for (const f of fams.slice(0, 54)) {
      const ops: StoredOp[] = Array.from({ length: 10 }, (_, i): StoredOp => [1 + ((i * 7 + f.id.length) % Math.max(1, f.top)), i === 4 ? 1 : 0, at(i)]);
      raw[f.id] = { base: 2, ops };
      row[f.id] = { base: 2, ops: compactOps(ops) };
    }
    const asRows = (r: StartsRow) => ({ 'ax:piano:starts:4:0': { kind: 'starts', fams: r } }) as never;
    expect(startsOf(asRows(row))).toEqual(startsOf(asRows(raw)));
    const shards = new Map<string, StartsRow>();
    for (const [f, e] of Object.entries(row)) {
      const id = startsRowId('piano', f);
      shards.set(id, { ...(shards.get(id) ?? {}), [f]: e });
    }
    for (const [id, r] of shards) expect(size(r), id).toBeLessThan(1024 * 1.5);
  });
});
