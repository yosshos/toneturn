// Substitution material is classified from the content (src/engine/offer/subMaterial.ts, subScan.ts) and gated through
// the one offer graph (graph.ts subEdges, data in subSpecs.ts): owner 2026-12-02, "nothing is offered before its
// measured prerequisites" — no tritone-substitution / chromatic-substitute material before the plain ii–V–I is closed.
// The data file is generated from the scan: `SUB_SPECS_WRITE=1 npx vitest run tests/offerSubSpecs.test.ts` rewrites it.
import { beforeAll, describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import '../src/engine/topics';
import { CADENCES, cadenceText } from '../src/engine/cadences';
import { families } from '../src/engine/drills/plan';
import { chordsOfText, subFindings } from '../src/engine/offer/subMaterial';
import { BY_HAND, firstDrill, drillVerdict, scanNodes, scanSpecs, type SubSpecHit } from '../src/engine/offer/subScan';
import { FLOW_GATED_FAMS, SUB_NODE_ROWS, SUB_SPEC_ROWS } from '../src/engine/offer/subSpecs';

const flagged = (text: string) => subFindings(chordsOfText(text)).findings.map((f) => f.rule);

describe('the classifier reads the chords, not the names', () => {
  it("cadences.ts: every substitution in the 'sub' group is found; the plain cadences are not", () => {
    const SUB = ['tritone-sub', 'm-tritone-sub', 'tritone-ii-v', 'tritone-turnaround', 'lady-bird', 'chromatic-dominants', 'backdoor', 'borrowed-approach', 'ending-dominants', 'ending-maj7', 'deceptive-flat-six'];
    // plagal / sus / minor ♭VI–♭VII are no substitute dominant (borrowed iv, a sus V, the minor key's own ♭VII7)
    const PLAIN = ['ii-v-i', 'm-ii-v-i', 'half-dim-to-major', 'turnaround', 'long-turnaround', 'vi7-turnaround', 'secondary', 'extended-dominants', 'chain-whole', 'deceptive', 'm-deceptive', 'plagal-borrowed', 'm-plagal', 'sus', 'sus-9', 'm-sus', 'm-flat-six-seven', 'coltrane', 'passing-dim-up', 'dim-walkdown', 'blues-turnaround'];
    for (const id of SUB) expect(flagged(cadenceText(CADENCES.find((c) => c.id === id)!)), id).not.toEqual([]);
    for (const id of PLAIN) expect(flagged(cadenceText(CADENCES.find((c) => c.id === id)!)), id).toEqual([]);
  });
  it('rules on single progressions', () => {
    expect(flagged('Dm7 | Db7 | Cmaj7')).toContain('tritone-resolution');
    expect(flagged('Fm7 | Bb7 | Cmaj7')).toContain('backdoor');
    expect(flagged('C | A7sus4 Ab7 | D7 G7 | C')).toContain('tritone-pair');
    expect(flagged('Cmaj7 | Dbmaj7 | Cmaj7')).toContain('maj7-sub');
    expect(flagged('Cmaj7 | Abmaj7 | Cmaj7')).toContain('borrowed-flat-six');
    // ii–V–Is through the keys, Coltrane changes, the minor key's own ♭VII7, pop ♭VI–♭VII–I and the Andalusian: plain
    expect(flagged('Dm7 G7 | Cmaj7 | Cm7 F7 | Bbmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 | Gbmaj7')).toEqual([]);
    expect(flagged('Cmaj7 Eb7 | Abmaj7 B7 | Emaj7 G7 | Cmaj7')).toEqual([]);
    expect(flagged('Cm7 | Fm7 | Bb7 | Ebmaj7 | Cm7')).toEqual([]);
    expect(flagged('C | Ab | Bb | C')).toEqual([]);
    expect(flagged('Am | G | F | E')).toEqual([]);
    expect(flagged('D7sus4 | F7sus4 | D7sus4')).toEqual([]);
    // the 6th-diminished scale's own motion (C7–B°7) is no substitute
    expect(flagged('C7 | B°7 | C7')).toEqual([]);
  });
});

// ---------------------------------------------------------------- the scan and the generated data
const fmtSpec = (h: SubSpecHit): string => `  [${JSON.stringify(h.level)}, ${JSON.stringify(h.kind)}, ${h.option ?? null}, '${h.row === 'minor' ? 'm' : 'M'}', ${JSON.stringify(h.rules.join(' '))}, '${h.via}'],`;

describe('the catalogue scan (piano, guitar, bass) and its generated data', () => {
  let specs: SubSpecHit[] = [];
  let nodes: ReturnType<typeof scanNodes> = [];
  let uniq: SubSpecHit[] = [];
  beforeAll(() => {
    specs = scanSpecs();
    nodes = scanNodes();
    const own = specs.filter((h) => !FLOW_GATED_FAMS.includes(h.fam));
    uniq = [...new Map(own.map((h) => [`${h.level}|${h.kind}|${h.option ?? ''}|${h.row}`, h])).values()].sort((a, b) => a.level.localeCompare(b.level, 'en', { numeric: true }) || a.kind.localeCompare(b.kind) || (a.option ?? -1) - (b.option ?? -1) || a.row.localeCompare(b.row));
  }, 600000);

  it('subSpecs.ts is the scan (regenerate with SUB_SPECS_WRITE=1)', () => {
    const body = [
      '// GENERATED from the catalogue scan (src/engine/offer/subScan.ts) by tests/offerSubSpecs.test.ts — do not edit by hand:',
      '// `SUB_SPECS_WRITE=1 npx vitest run tests/offerSubSpecs.test.ts` rewrites the rows below. Each row: the level, the spec',
      "// kind, its option (null: none), the row it waits on (M: the plain major ii–V–I, m: the minor one), the rules found",
      "// (subMaterial.ts R1–R8) and how the content was read (chart, notes, table: the generator's own chord table, hand).",
      '',
      "export type SubSpecRow = readonly [level: string, kind: string, option: number | null, row: 'M' | 'm', rules: string, via: 'chart' | 'notes' | 'table' | 'hand'];",
      "export type SubNodeRow = readonly [node: string, row: 'M' | 'm', rules: string];",
      '',
      'export const SUB_SPEC_ROWS: readonly SubSpecRow[] = [',
      ...uniq.map(fmtSpec),
      '];',
      '',
      '/** Improvisation levels and library licks (their chord text / chord list). */',
      'export const SUB_NODE_ROWS: readonly SubNodeRow[] = [',
      ...nodes.map((n) => `  [${JSON.stringify(n.node)}, '${n.row === 'minor' ? 'm' : 'M'}', ${JSON.stringify(n.rules.join(' '))}],`),
      '];',
      '',
    ].join('\n');
    if (process.env.SUB_SPECS_WRITE) writeFileSync('src/engine/offer/subSpecData.ts', body);
    const rows = uniq.map((h) => [h.level, h.kind, h.option ?? null, h.row === 'minor' ? 'm' : 'M', h.rules.join(' '), h.via]);
    expect(SUB_SPEC_ROWS.map((r) => [...r])).toEqual(rows);
    expect(SUB_NODE_ROWS.map((r) => [...r])).toEqual(nodes.map((n) => [n.node, n.row === 'minor' ? 'm' : 'M', n.rules.join(' ')]));
  });

  it('counts (report): the scan finds the known material', () => {
    const byFam = new Map<string, number>();
    for (const h of specs) byFam.set(`${h.inst} ${h.fam}`, (byFam.get(`${h.inst} ${h.fam}`) ?? 0) + 1);
    // the owner's case and the known gaps of 2026-12-02 are all found
    for (const id of ['k-brazil-3', 'k-reharm-4', 'k-reharm-9', 'voicings-10', 'k-sharm-27', 'k-sharm-30', 'g-harris-12', 'b-cadlib-2', 'b-cadlib-5', 'k-ctx-6', 'k-ear-14', 'g-ear-13']) expect(specs.some((h) => h.level === id), id).toBe(true);
    expect(nodes.map((n) => n.node)).toEqual(expect.arrayContaining(['improv:tritone-subs', 'improv:backdoor']));
    expect(specs.length).toBeGreaterThan(500);
  });

  it('the by-hand list is short, every entry exists, and the content scan does not already read it', () => {
    expect(BY_HAND.length).toBeLessThanOrEqual(6);
    for (const x of BY_HAND) {
      const l = families(x.inst).flatMap((f) => f.levels).find((lv) => lv.id === x.level);
      expect(l, x.level).toBeTruthy();
      const k = l!.specs.findIndex((sp) => String((sp as { kind?: string }).kind) === x.kind && (sp as { option?: number }).option === x.option);
      expect(k, `${x.level} ${x.kind}`).toBeGreaterThanOrEqual(0);
      expect(drillVerdict(firstDrill(l!, k)!).findings, `${x.level}: the content scan reads it now — drop it from BY_HAND`).toEqual([]);
    }
  });
});
