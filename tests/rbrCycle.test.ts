// SPEC-REHARM v2 §13.1 item 4: the three-engine cycle on the real functions — S1 → S2 after one clean take, a broken
// bar goes to troubleOf and serves a spot (the bar ± one neighbour inside its segment), the spot clean → the phrase again,
// S3 the same, S4 never before a clean whole untimed run, the material and stage ride the salt (never the item id), a
// second key of the rule enters at S4, two takes with different valid chords both pass, no new store.
import { describe, expect, it } from 'vitest';
import { RBR_BY_ID, gradeRule, solveRule } from '../src/engine/reharm';
import { ctxOf, genRbr, parseRbSalt, rbSalt, rbrMaterial, rbTunes, scopeOf, usable, type RbMaterial } from '../src/engine/drills/rbrDrills';
import { cycleStep, entryStage, openTrouble, rbPiece, spotOf, type RbCycleFields } from '../src/engine/drills/rbrCycle';
import { itemIdOf } from '../src/engine/drills/generate';
import { analyzeTake } from '../src/engine/drills/analyze';
import { analyzeFree } from '../src/engine/drills/rubato';
import { SONGBOOK } from '../src/content/songbook';
import type { PlayedNote } from '../src/engine/drills/types';

const rule = RBR_BY_ID.get('rb-I-IV-V')!;
const now = new Date('2026-12-15T09:00:00Z');
const phrase = rbrMaterial(rule, 0, 'phrase', 'seed-a')!;
const whole = rbrMaterial(rule, 0, 'whole', 'seed-b')!;
const answer = (m: RbMaterial) => solveRule(rule, ctxOf(rule, 0, m))!;
const takeOf = (m: RbMaterial, broken: number[] = []) => {
  const v = answer(m).map((x, i) => (broken.includes(m.slots[i].bar) ? [x[0], x[0] + 7] : x)); // an open 5th breaks the bar
  const g = gradeRule(rule, ctxOf(rule, 0, m), v);
  return { take: { kept: g.kept, of: g.slots.length, trouble: g.slots.flatMap((s, i) => (s.ok ? [] : [m.slots[i].bar])) }, clean: g.clean };
};

describe('rbr material (SPEC §9)', () => {
  it('public-domain tunes only: no own tune, no pattern', () => {
    for (const r of ['rb-I-V', 'rb-minor', 'rb-iiV'].map((id) => RBR_BY_ID.get(id)!))
      for (const t of rbTunes(r)) expect(t.own || t.pattern, t.id).toBeFalsy();
    expect(SONGBOOK.filter((s) => s.own).length).toBeGreaterThan(0);
  });
  it('the solvability filter decides; a tonic-only take fails every served phrase', () => {
    expect(phrase.slots.length).toBeGreaterThanOrEqual(4);
    expect(usable(rule, 0, phrase)).toBe(true);
    const tonic = phrase.slots.map(() => [48, 52, 55]);
    expect(gradeRule(rule, ctxOf(rule, 0, phrase), tonic).clean).toBe(false);
  });
  it('the stage and the tune ride the salt, never the item id', () => {
    const s = { family: 'k-rbr' as const, kind: 'rb-I-IV-V', key: 0, hands: 'RL' as const };
    const a = genRbr({ ...s, salt: rbSalt(2, whole.tune!.id, 'x1') });
    const b = genRbr({ ...s, salt: rbSalt(3, whole.tune!.id, 'x2') });
    expect(a.itemId).toBe(itemIdOf(s));
    expect(b.itemId).toBe(a.itemId);
    expect(a.goal.rbr!.stage).toBe(2);
    expect(b.goal.rbr!.tune).toBe(whole.tune!.id);
    expect(parseRbSalt(undefined).stage).toBe(4);
    expect(scopeOf(rule, 1)).toBe('cell');
    expect(scopeOf(RBR_BY_ID.get('rb-third')!, 1)).toBe('note');
  });
});

describe('the cycle (SPEC §6.1)', () => {
  it('S1 → S2 after one clean take; a miss stays at S1', () => {
    const cell = rbrMaterial(rule, 0, 'cell', 's1')!;
    const miss = cycleStep({ rule: rule.id, step: 'k-rbr-6', key: 0, fields: {}, mat: cell, ...takeOf(cell, [cell.slots[0].bar]), scope: null, now });
    expect(miss.next.stage).toBe(1);
    const ok = cycleStep({ rule: rule.id, step: 'k-rbr-6', key: 0, fields: {}, mat: cell, ...takeOf(cell), scope: null, now });
    expect(ok.next.stage).toBe(2);
    // note-scope rules of L0–L1 skip the phrase stages
    const n = rbrMaterial(RBR_BY_ID.get('rb-third')!, 0, 'note', 's')!;
    const g = gradeRule(RBR_BY_ID.get('rb-third')!, ctxOf(RBR_BY_ID.get('rb-third')!, 0, n), solveRule(RBR_BY_ID.get('rb-third')!, ctxOf(RBR_BY_ID.get('rb-third')!, 0, n))!);
    expect(cycleStep({ rule: 'rb-third', step: 'k-rbr-2', key: 0, fields: {}, mat: n, take: { kept: g.kept, of: g.slots.length, trouble: [] }, clean: true, scope: null, now }).next.stage).toBe(4);
  });
  it('S2: a broken bar goes to troubleOf and serves a spot; the spot clean → the phrase again; a clean run → S3', () => {
    let f: RbCycleFields = { rbrStage: 2 };
    const r1 = cycleStep({ rule: rule.id, step: 'k-rbr-6', key: 0, fields: f, mat: phrase, ...takeOf(phrase, [2]), scope: null, now });
    expect(r1.next.stage).toBe(2);
    expect(openTrouble(r1.fields.rbrPlan!.plan)).toContain(2);
    expect(r1.next.spot).toEqual(spotOf(rbPiece(phrase), 2));
    expect(r1.next.spot![0]).toBeLessThanOrEqual(2);
    expect(r1.next.spot![1]).toBeGreaterThanOrEqual(2);
    expect(r1.line.en).toMatch(/3 of 4 bars keep the rule; bar 3 next, no click/);
    f = r1.fields;
    // the spot, clean (only its bars)
    const r2 = cycleStep({ rule: rule.id, step: 'k-rbr-6', key: 0, fields: f, mat: phrase, ...takeOf(phrase), scope: r1.next.spot, now: new Date(now.getTime() + 60000) });
    expect(r2.next.stage).toBe(2);
    expect(r2.next.spot).toBeNull();
    // S4 never before a clean whole run: still S2 here
    expect(r2.fields.rbrStage).toBe(2);
    const r3 = cycleStep({ rule: rule.id, step: 'k-rbr-6', key: 0, fields: r2.fields, mat: phrase, ...takeOf(phrase), scope: null, now: new Date(now.getTime() + 120000) });
    expect(r3.next.stage).toBe(3);
    expect(r3.fields.rbrPlan).toBeUndefined(); // the plan is dropped at the clean run
  });
  it('S3 the same; the clean whole run opens S4 and names the tempo', () => {
    const r1 = cycleStep({ rule: rule.id, step: 'k-rbr-6', key: 0, fields: { rbrStage: 3 }, mat: whole, ...takeOf(whole, [1]), scope: null, now });
    expect(r1.next.stage).toBe(3);
    const r2 = cycleStep({ rule: rule.id, step: 'k-rbr-6', key: 0, fields: r1.fields, mat: whole, ...takeOf(whole), scope: null, now, tempo: 40 });
    expect(r2.next.stage).toBe(4);
    expect(r2.line.en).toContain('♩40');
  });
  it('the rubato skipper: a run with broken bars never opens S4', () => {
    let f: RbCycleFields = { rbrStage: 3 };
    for (let k = 0; k < 6; k++) {
      const r = cycleStep({ rule: rule.id, step: 'k-rbr-6', key: 0, fields: f, mat: whole, ...takeOf(whole, [0]), scope: null, now: new Date(now.getTime() + k * 60000) });
      expect(r.next.stage).toBe(3);
      f = r.fields;
    }
  });
  it('the first key enters at the S0 scaffold (SOLO v0.6 §10.1); a second key of the rule enters at S4', () => {
    expect(entryStage(false)).toBe(0);
    expect(entryStage(true)).toBe(4);
  });
  it('the take grader: two takes with different valid chords both pass; untimed takes go through rubato.ts', () => {
    const d = genRbr({ family: 'k-rbr', kind: 'rb-I-IV-V', key: 0, hands: 'RL', salt: rbSalt(4, undefined, 'k') });
    const x = d.goal.rbr!.ctx;
    const a = solveRule(rule, x)!;
    const b = solveRule(rule, x, { alt: true })!;
    const play = (vs: number[][]): PlayedNote[] => vs.flatMap((v, i) => v.map((p) => ({ pitch: p, on: 1000 + i * 1000, off: 1000 + i * 1000 + 900, vel: 80 }) as PlayedNote));
    expect(analyzeFree(d, play(a)).verdict).toBe('clean');
    expect(analyzeFree(d, play(b)).verdict).toBe('clean');
    expect(analyzeFree(d, play(a)).rbr!.kept).toBe(x.slots.length);
    // timed: the chords on the slots' beats at the take's tempo
    const bpm = 60;
    const timed = (vs: number[][]): PlayedNote[] => vs.flatMap((v, i) => v.map((p) => ({ pitch: p, on: d.goal.rbr!.at[i] * 1000, off: d.goal.rbr!.at[i] * 1000 + 900, vel: 80 }) as PlayedNote));
    expect(analyzeTake(d, bpm, timed(a)).rbr!.kept).toBe(x.slots.length);
  });
});
