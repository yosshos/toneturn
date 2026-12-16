// SPEC-REHARM v2 §13.1 item 5 (the parts built): the §10 matrix row loads through pairMatrix; the three new axes have full
// rows; solo-texture credits Melody with chords and never counts in k_req; key is never an axis.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { MATRIX_AXIS_ROWS, MATRIX_SUB_IDS, pairCell } from '../src/engine/drills/pairMatrix';

const spec = readFileSync('docs/SPEC-REHARM.md', 'utf8');
const sec = spec.slice(spec.indexOf('## 10. The matrix row'));
const block = sec.slice(sec.indexOf('```json') + 7, sec.indexOf('```', sec.indexOf('```json') + 7));
// SPEC-SOLO-PIANO v0.6 §10 (matrix v1.5): the retired Solo rows split by the LH's role — the spec's `lefthand` cells are read
// on `bass` (and `lhharmony`, the same values), its `melodychords` cells on `chordmelody`; the texture axis credits LH harmony
const V06: Record<string, string> = { 'sub:lefthand': 'sub:bass', 'sub:melodychords': 'sub:chordmelody', lefthand: 'bass', melodychords: 'chordmelody' };
const CELLS = (JSON.parse(block) as { a: string; b: string; v: string; from?: number; credit?: string }[]).map((c) => ({ ...c, a: V06[c.a] ?? c.a, b: V06[c.b] ?? c.b, ...(c.credit ? { credit: c.credit === 'melodychords' ? 'lhharmony' : c.credit } : {}) }));

describe('the Reharm matrix row (SPEC-REHARM v2 §10)', () => {
  it('every §10 cell loads through pairMatrix, unordered, with its value, level and credit', () => {
    expect(CELLS.length).toBeGreaterThan(30);
    for (const c of CELLS) {
      const x = pairCell(c.b, c.a);
      expect(x, `${c.a}|${c.b}`).toBeDefined();
      expect(x!.v, `${c.a}|${c.b}`).toBe(c.v);
      if (c.from !== undefined) expect(x!.from, `${c.a}|${c.b}`).toBe(c.from);
      if (c.credit) expect(x!.credit, `${c.a}|${c.b}`).toBe(c.credit);
    }
  });
  it('27 sub-areas (v1.5: the four Solo rows), 18 axes; each new axis has a full row', () => {
    expect(MATRIX_SUB_IDS).toHaveLength(27);
    expect(MATRIX_SUB_IDS).toContain('reharm');
    expect(MATRIX_AXIS_ROWS).toHaveLength(18);
    const sides = [...MATRIX_SUB_IDS.map((s) => `sub:${s}`), ...MATRIX_AXIS_ROWS.map((a) => `axis:${a.id}`)];
    for (const a of ['voicing', 'comp-rhythm', 'solo-texture'])
      for (const b of sides) if (b !== `axis:${a}`) expect(pairCell(`axis:${a}`, b), `${a}|${b}`).toBeDefined();
  });
  it('solo-texture credits LH harmony (matrix v1.5, SOLO v0.6), never in k_req; key is never an axis', () => {
    const st = MATRIX_AXIS_ROWS.find((a) => a.id === 'solo-texture')!;
    expect(st.credits).toBe('lhharmony');
    expect(st.countsInKreq).toBe(false);
    expect(MATRIX_AXIS_ROWS.map((a) => a.id)).not.toContain('key');
  });
});
