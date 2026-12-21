// SPEC-HAND-BALANCE B0 + B1 (owner 2026-12-21: "every exercise in Drills has a right-hand, a left-hand and a both-hands
// form, unless there is a real exception"). B0, the guard: over every piano Drills kind of catalog(), a symmetric
// technique kind offers R, L and RL; the exceptions are E1–E6 as data (src/engine/drills/pianoHandForms.ts), one list
// with a reason per entry. B1, the fill: each form added by B1 generates in all 12 keys with that hand's notes only, keeps
// the existing ids, and meets the learner as a first meeting (on the notation, the first take untimed).
import { describe, expect, it } from 'vitest';
import { catalog, generate, itemIdOf, type LevelDef, type SpecTemplate } from '../src/engine/drills/generate';
import { instrumentOf } from '../src/engine/analysis/keyMastery';
import { PIANO_HAND_EXCEPTIONS, PIANO_TECH_SCOPE, type HandForm, type HandFormException } from '../src/engine/drills/pianoHandForms';
import { coachStage } from '../src/engine/drills/coach';
import { hasRubato } from '../src/engine/drills/rubato';
import { playedFromNotation } from '../src/engine/drills/takeMode';
import { DEFAULT_DRILL_SETTINGS, type Drill, type DrillSpec, type ItemState } from '../src/engine/drills/types';

const FORMS: readonly HandForm[] = ['R', 'L', 'RL'];
interface KindForms {
  key: string;
  family: string;
  kind: string;
  /** Every form: a part item counts as its hand ('L+top' as both hands) and as its two-hand source (part.ts generates the
   *  part from that RL item, which is an item of its own). */
  forms: Set<HandForm>;
  /** Plain items only (no part). */
  plain: Set<HandForm>;
  part: boolean;
  levels: Set<string>;
}

/** The piano's Drills kinds by spec family (as itemIdOf writes the id), with their forms over every level. */
function pianoKinds(): Map<string, KindForms> {
  const out = new Map<string, KindForms>();
  for (const f of catalog()) {
    if (instrumentOf(f.id) !== 'piano') continue;
    for (const l of f.levels)
      for (const s of l.specs) {
        const key = `${s.family}:${s.kind}`;
        const e = out.get(key) ?? { key, family: s.family, kind: s.kind, forms: new Set<HandForm>(), plain: new Set<HandForm>(), part: false, levels: new Set<string>() };
        e.levels.add(l.id);
        if (s.part) {
          e.part = true;
          e.forms.add(s.part === 'L+top' ? 'RL' : s.part);
          e.forms.add('RL');
        } else {
          e.forms.add(s.hands);
          e.plain.add(s.hands);
        }
        out.set(key, e);
      }
  }
  return out;
}

const inScope = (k: KindForms): boolean =>
  PIANO_TECH_SCOPE.some((s) => s.family === k.family && (!s.kinds || s.kinds.includes(k.kind)) && !s.except?.includes(k.kind)) || (k.plain.has('R') && k.plain.has('L'));
const named = (k: KindForms): HandFormException[] => PIANO_HAND_EXCEPTIONS.filter((e) => e.kinds?.includes(k.key) || e.families?.includes(k.family));
/** A kind outside the technique scope placed by its forms (SPEC-HAND-BALANCE §1.1 rules 3–5). */
function byShape(k: KindForms): HandFormException | undefined {
  const shape = k.part || (k.plain.size === 1 && k.plain.has('RL')) ? 'two-hand' : k.plain.has('L') && !k.plain.has('R') ? 'lh-role' : k.plain.has('R') && !k.plain.has('L') ? 'rh-role' : null;
  return shape ? PIANO_HAND_EXCEPTIONS.find((e) => e.shape === shape) : undefined;
}
/** The forms a kind must have, and the rule that says so. */
function required(k: KindForms): { need: HandForm[]; by: string } | null {
  const ex = named(k);
  if (ex.length) {
    const waived = new Set(ex.flatMap((e) => e.waives));
    return { need: FORMS.filter((h) => !waived.has(h)), by: ex.map((e) => e.id).join('+') };
  }
  if (inScope(k)) return { need: [...FORMS], by: 'TECH' };
  const e = byShape(k);
  return e ? { need: FORMS.filter((h) => !e.waives.includes(h)), by: e.id } : null;
}

const KINDS = pianoKinds();

describe('B0: every symmetric piano technique kind has R, L and RL forms, or names its exception (E1–E6)', () => {
  it('the catalogue still has its piano kinds (the dump is not empty)', () => {
    expect(KINDS.size).toBeGreaterThan(1000);
  });

  it('every kind is placed: the technique scope, a named exception or an exception by its forms', () => {
    const loose = [...KINDS.values()].filter((k) => !required(k)).map((k) => `${k.key} [${[...k.forms].join(',')}]`);
    expect(loose, 'kinds no rule places').toEqual([]);
  });

  it('no technique kind lacks a form its rule requires', () => {
    const missing: string[] = [];
    for (const k of KINDS.values()) {
      const r = required(k)!;
      const lack = r.need.filter((h) => !k.forms.has(h));
      if (lack.length) missing.push(`${k.key} (${r.by}): has ${[...k.forms].sort().join(',')}, lacks ${lack.join(',')} — levels ${[...k.levels].join(' ')}`);
    }
    expect(missing).toEqual([]);
  });

  it('a technique kind with only one hand needs RL too: the rule is not met by any two forms', () => {
    const tech = [...KINDS.values()].filter((k) => inScope(k) && !named(k).length);
    expect(tech.length).toBeGreaterThan(60);
    for (const k of tech) expect([...k.forms].sort(), k.key).toEqual(['L', 'R', 'RL']);
  });

  it('the exceptions are one data list: every entry has its id, a title and a reason, and waives at least one form', () => {
    for (const e of PIANO_HAND_EXCEPTIONS) {
      expect(e.id).toMatch(/^E[1-6]$/);
      expect(e.title.length, e.title).toBeGreaterThan(2);
      expect(e.reason.length, e.title).toBeGreaterThan(40);
      expect(e.waives.length, e.title).toBeGreaterThan(0);
      expect(!!(e.kinds?.length || e.families?.length || e.shape), e.title).toBe(true);
    }
    // E1–E6, each at least once
    expect([...new Set(PIANO_HAND_EXCEPTIONS.map((e) => e.id))].sort()).toEqual(['E1', 'E2', 'E3', 'E4', 'E5', 'E6']);
    // a kind is named by one entry only
    const names = PIANO_HAND_EXCEPTIONS.flatMap((e) => e.kinds ?? []);
    expect(names.length).toBe(new Set(names).size);
  });

  it('every named kind exists in the catalogue (no stale entry), and every family named exists', () => {
    const stale = PIANO_HAND_EXCEPTIONS.flatMap((e) => (e.kinds ?? []).filter((k) => !KINDS.has(k)));
    expect(stale).toEqual([]);
    const fams = new Set([...KINDS.values()].map((k) => k.family));
    expect(PIANO_HAND_EXCEPTIONS.flatMap((e) => (e.families ?? []).filter((f) => !fams.has(f)))).toEqual([]);
  });

  it('an RL waiver (rlOptional) names only kinds taught in each hand, so a new symmetric kind must choose', () => {
    const rlOnly = PIANO_HAND_EXCEPTIONS.filter((e) => e.waives.length === 1 && e.waives[0] === 'RL');
    for (const e of rlOnly)
      for (const key of e.kinds ?? []) {
        const k = KINDS.get(key)!;
        expect(k.forms.has('R') && k.forms.has('L'), `${key} (${e.id}) is taught in each hand`).toBe(true);
        expect(k.forms.has('RL'), `${key} (${e.id}): an RL form exists, so its waiver is stale`).toBe(false);
      }
  });

  it('the owner defaults: jazz lines waive the LH form, one-hand figures the RL form (Q2, Q3)', () => {
    const e2 = PIANO_HAND_EXCEPTIONS.filter((e) => e.id === 'E2');
    expect(e2.some((e) => e.shape === 'rh-role' && e.waives.includes('L'))).toBe(true);
    const e4 = PIANO_HAND_EXCEPTIONS.find((e) => e.id === 'E4')!;
    for (const k of ['fingers:trill', 'fingers:ornament', 'fingers:tremolo', 'fingers:rotation', 'fingers:rep-chords', 'fingers:held']) expect(e4.kinds, k).toContain(k);
    expect(e4.waives).toEqual(['RL']);
  });
});

// ------------------------------------------------------------------------------------------------------ B1: the fill
/** The forms B1 added (SPEC-HAND-BALANCE §1.3): level, the spec, and why. */
const B1: { level: string; spec: Omit<Partial<SpecTemplate>, 'family'> & { family: string; kind: string; hands: HandForm } }[] = [
  // arpeggios: the left hand of the jazz 7ths
  { level: 'arpeggios-7', spec: { family: 'arpeggios', kind: 'arp-maj7', hands: 'L' } },
  { level: 'arpeggios-7', spec: { family: 'arpeggios', kind: 'arp-m7', hands: 'L' } },
  { level: 'arpeggios-7', spec: { family: 'arpeggios', kind: 'arp-hd7', hands: 'L' } },
  // the jazz family's scales: the left hand and hands together
  { level: 'jazz-3', spec: { family: 'jazz', kind: 'scale', hands: 'L', scale: 'blues' } },
  { level: 'jazz-3', spec: { family: 'jazz', kind: 'scale', hands: 'RL', scale: 'blues' } },
  { level: 'jazz-5', spec: { family: 'jazz', kind: 'jscale', hands: 'L', option: 0 } },
  { level: 'jazz-5', spec: { family: 'jazz', kind: 'jscale', hands: 'RL', option: 0 } },
  { level: 'scales-12', spec: { family: 'scales', kind: 'jscale', hands: 'R', option: 6 } },
  { level: 'k-first-10', spec: { family: 'k-first', kind: 'kf-block', hands: 'L', perBeat: 0.25 } },
  // hands together of kinds taught in each hand
  { level: 'control-17', spec: { family: 'control', kind: 'five', hands: 'RL', articulation: 'staccato', octaves: undefined } },
  { level: 'advanced-12', spec: { family: 'advanced', kind: 'double-notes', hands: 'RL', option: 0, octaves: 2, articulation: 'legato' } },
  { level: 'jazz-2', spec: { family: 'jazz', kind: 'digital', hands: 'RL', swing: true } },
  { level: 'k-first-3', spec: { family: 'k-first', kind: 'thumb-under', hands: 'RL', perBeat: 1 } },
  ...(['1', '2ba', '2ab', '3'] as const).flatMap((lick) =>
    (['up', 'down'] as const).map((dir) => ({ level: lick === '1' ? 'k-keylick-13' : lick === '3' ? 'k-keylick-15' : 'k-keylick-14', spec: { family: 'k-keylick', kind: `kl-${lick}-3-${dir}`, hands: 'RL' as const, option: 0 } })),
  ),
  { level: 'k-switch-1', spec: { family: 'k-switch', kind: 'sw-degree', hands: 'RL' } },
  { level: 'k-switch-3', spec: { family: 'k-switch', kind: 'sw-updown', hands: 'RL', option: 0 } },
  // each hand alone of hands-together-only kinds: part.ts parts of an existing two-hand item
  ...(['R', 'L'] as const).flatMap((h) => [
    { level: 'fingers-2', spec: { family: 'fingers', kind: 'hanon-1', hands: h, part: h } },
    { level: 'fingers-2', spec: { family: 'fingers', kind: 'hanon-style', hands: h, part: h, option: 1 } },
    { level: 'fingers-13', spec: { family: 'fingers', kind: 'velocity', hands: h, part: h } },
    { level: 'fingers-15', spec: { family: 'fingers', kind: 'hanon', hands: h, part: h, option: 2, perBeat: 4 } },
    { level: 'k-switch-6', spec: { family: 'k-switch', kind: 'sw-par', hands: h, part: h, option: 0 } },
  ]),
];

const levelOf = (id: string): LevelDef => catalog().flatMap((f) => f.levels).find((l) => l.id === id)!;
/** The catalogue spec of a B1 entry at its level (every field of the entry matches; the rest is the level's). */
function specAt(e: (typeof B1)[number]): { l: LevelDef; i: number } {
  const l = levelOf(e.level);
  const i = l.specs.findIndex((s) => Object.entries(e.spec).every(([k, v]) => (s as unknown as Record<string, unknown>)[k] === v));
  return { l, i };
}
const keysOf = (l: LevelDef): number[] => (Array.isArray(l.keys) ? l.keys : Array.from({ length: 12 }, (_, k) => k));

describe('B1: the missing forms, filled with the existing generators', () => {
  it('every B1 form is in its level, after the level\'s earlier items (appended: saved spec indices stay)', () => {
    for (const e of B1) {
      const { l, i } = specAt(e);
      expect(i, `${e.level} ${JSON.stringify(e.spec)}`).toBeGreaterThanOrEqual(0);
      // the B1 forms are the level's last items
      const after = l.specs.slice(i).every((s) => B1.some((b) => b.level === l.id && Object.entries(b.spec).every(([k, v]) => (s as unknown as Record<string, unknown>)[k] === v)));
      expect(after, `${e.level}: a B1 form sits before an older item`).toBe(true);
    }
  });

  it('each B1 form generates in all 12 keys with that hand\'s notes only (both hands for RL), on the piano', { timeout: 120_000 }, () => {
    for (const e of B1) {
      const { l, i } = specAt(e);
      const s = l.specs[i];
      for (let key = 0; key < 12; key++) {
        const d = generate({ ...s, key } as DrillSpec);
        const tag = `${d.itemId}`;
        expect(d.notes.length, tag).toBeGreaterThan(4);
        const hs = new Set(d.notes.map((n) => n.hand));
        if (e.spec.hands === 'RL') expect([...hs].sort(), tag).toEqual(['L', 'R']);
        else expect([...hs], tag).toEqual([e.spec.hands]);
        expect(d.spec.hands, tag).toBe(e.spec.hands);
        expect(d.itemId, tag).toBe(itemIdOf({ ...s, key } as DrillSpec));
        expect(d.itemId.split(':')[3], tag).toBe(e.spec.hands);
        for (const n of d.notes) expect(n.pitch >= 21 && n.pitch <= 108, `${tag} ${n.pitch}`).toBe(true);
        // a part item keeps the other hand as play-along notes (part.ts), and its title is not "hands together"
        if (e.spec.part) {
          expect(d.along?.length ?? 0, tag).toBeGreaterThan(0);
          expect(d.title.en, tag).not.toMatch(/ · HT( · |$)/);
          expect(d.title.he, tag).not.toContain('ידיים יחד');
        }
        // hands together: at every onset both hands play, the left hand is below the right (the hands never share a key)
        if (e.spec.hands === 'RL') {
          const at = new Map<number, { L: number[]; R: number[] }>();
          for (const n of d.notes) {
            const g = at.get(n.beat) ?? { L: [], R: [] };
            g[n.hand === 'L' ? 'L' : 'R'].push(n.pitch);
            at.set(n.beat, g);
          }
          for (const [b, g] of at) if (g.L.length && g.R.length) expect(Math.max(...g.L), `${tag} beat ${b}`).toBeLessThan(Math.min(...g.R));
        }
      }
    }
  });

  it('the existing items of every B1 level keep their ids (only appended items are new)', () => {
    // a B1 level's ids before the appended forms are all still produced, at the same positions
    for (const id of [...new Set(B1.map((e) => e.level))]) {
      const l = levelOf(id);
      const firstNew = Math.min(...B1.filter((e) => e.level === id).map((e) => specAt(e).i));
      for (const s of l.specs.slice(0, firstNew)) expect(s.hands, `${id}: ${s.kind}`).toBeTruthy();
      const ids = l.specs.map((s) => itemIdOf({ ...s, key: 0 } as DrillSpec));
      expect(new Set(ids).size, `${id}: no new form repeats an id`).toBe(ids.length);
    }
  });

  it('a left-hand form is fingered wherever its right-hand form is (the one fingering engine; none invented)', () => {
    for (const e of B1.filter((x) => x.spec.hands === 'L' && !x.spec.part)) {
      const { l, i } = specAt(e);
      const s = l.specs[i];
      const r = l.specs.find((x) => x.kind === s.kind && x.hands === 'R') ?? catalog().flatMap((f) => f.levels).flatMap((x) => x.specs).find((x) => x.family === s.family && x.kind === s.kind && x.hands === 'R')!;
      for (const key of keysOf(l)) {
        const fl = generate({ ...s, key } as DrillSpec).notes.filter((n) => n.finger).length > 0;
        const fr = generate({ ...r, key } as DrillSpec).notes.filter((n) => n.finger).length > 0;
        expect(fl, `${s.family}:${s.kind} L in key ${key}: fingered like the RH (${fr})`).toBe(fr);
      }
    }
  });

  it('each B1 form is a first meeting: not played from the notation yet, and its first take is free time, even when the other hand is clean', () => {
    const order = DEFAULT_DRILL_SETTINGS.keyOrder;
    for (const e of B1) {
      const { l, i } = specAt(e);
      const key = keysOf(l)[0];
      const d: Drill = generate({ ...l.specs[i], key } as DrillSpec);
      expect(hasRubato(d), d.itemId).toBe(true);
      // the level's other items of the kind (the other hand) clean at tempo and from the notation
      const items: Record<string, ItemState> = {};
      for (const [k, s] of l.specs.entries()) {
        if (k === i || s.kind !== e.spec.kind) continue;
        const o = generate({ ...s, key } as DrillSpec);
        items[o.itemId] = { itemId: o.itemId, family: o.spec.family, key, hands: o.spec.hands, takes: 6, cleanBpm: o.startBpm, rubato: { free: 2, quarters: 1 } } as unknown as ItemState;
      }
      expect(playedFromNotation(d, items), `${d.itemId}: shown on the notation first`).toBe(false);
      expect(coachStage(l, i, d, items, order), `${d.itemId}: the first take is untimed`).toBe('free');
    }
  });
});
