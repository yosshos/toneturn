// Owner 2026-12-25: what is truly shared reaches a classical-only player, a jazz exercise never does. A shared step holds several forms;
// the jazz ones (the Barry Harris scales, blues, bebop, stride, a walking bass) are never drawn for him,
// in the key session, the daily plan's matrix or By topic, and no take of his gets a swing feel or an approach lick. A step all of whose
// forms are jazz is a matter of its tag, not of this filter.
import { describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { families, familyById, itemTargetBpm } from '../src/engine/drills/plan';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState } from '../src/engine/drills/types';
import { buildKeyIndex, narrowKeyIndex } from '../src/engine/drills/keyIndex';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { keySessionLadder } from '../src/engine/drills/stages';
import { coachStart, coachTake, coachAfter } from '../src/engine/drills/coach';
import { formsInTracks, itemInTrack, levelsInTracks, offeredInTrack, stepInTracks } from '../src/engine/tracks';
import { firstLevelOf } from '../src/engine/subAreas';
import { stepsOfSub } from '../src/engine/subAreaLevels';
import { isJazzForm, TRIMMED_TITLES } from '../src/engine/styles';
import { parseExpr } from '../src/engine/drills/expr';
import type { TrackId } from '../src/engine/styles';
vi.setConfig({ testTimeout: 300_000 });

const P = families('piano');
type Sp = Parameters<typeof isJazzForm>[0];
/** The steps that hold a jazz form beside others, by id. */
const mixed = P.flatMap((f) => f.levels).filter((l) => l.specs.some((s) => isJazzForm(s as Sp)) && !l.specs.every((s) => isJazzForm(s as Sp)));
const onlyJazz = new Set(P.flatMap((f) => f.levels).filter((l) => l.specs.every((s) => isJazzForm(s as Sp))).map((l) => l.id));
const rec = (tracks: TrackId[]) => ({ tracks, electives: [] }) as never;

describe('the forms of a shared step', () => {
  it('a classical-only player has the step without its jazz forms; with jazz, or no record, it is whole', () => {
    for (const id of ['arpeggios-12', 'scales-33', 'k-sharm-2', 'k-sharm-4', 'k-sharm-6', 'k-sharm-8', 'k-modes-8', 'k-modes-11', 'k-keyx-4', 'k-ear-9', 'k-vl-5']) {
      const l = mixed.find((x) => x.id === id)!;
      expect(l, id).toBeTruthy();
      const cl = formsInTracks(l, ['classical']);
      expect(cl.specs.length, id).toBeGreaterThan(0);
      expect(cl.specs.some((s) => isJazzForm(s as Sp)), id).toBe(false);
      expect(formsInTracks(l, ['classical']), id).toBe(cl); // one object, so a screen keeps its place
      for (const t of [['jazz'], ['classical', 'jazz'], undefined] as (TrackId[] | undefined)[]) expect(formsInTracks(l, t), id).toBe(l);
    }
  });
  it('the modes, the sus step and the 7th chords are everyone\'s; the jazz steps are not listed (owner 2026-12-25)', () => {
    const shown = new Set(P.flatMap((f) => levelsInTracks(f.levels, ['classical'])).map((l) => l.id));
    for (const id of ['arpeggios-12', 'k-sharm-73', 'scales-19', 'scales-26', 'scales-27', 'voicings-2', 'k-first-10', 'k-rhythm-21', 'k-rhythm-26', 'k-rhythm-27']) expect(shown.has(id), id).toBe(true);
    const jazz = ['arpeggios-7', 'k-sharm-65', 'k-sharm-66', 'k-sharm-71', 'k-sharm-72', 'k-sharm-74', 'voicings-3', 'k-gospel-12', 'k-vocab-1', 'k-vocab-10', 'k-indep-13', ...[1, 2, 3, 4, 5, 6, 7].map((n) => `k-odd-${n}`)];
    for (const id of jazz) {
      expect(shown.has(id), id).toBe(false);
      expect(offeredInTrack(id, 'classical'), id).toBe(false); // nor asked of him by a level
      expect(itemInTrack(id, 'classical'), id).toBe(true); // a pass he has keeps counting
      expect(stepInTracks(id, ['jazz']), id).toBe(true);
    }
    expect(shown.has('voicings-18')).toBe(false); // (its passes from before the change: classicalNotStuck.test.ts)
  });
  it('the maj7, m7 and m7b5 arpeggios are jazz; the dominant and diminished 7th stay shared, and he has arpeggios at every level the area asks (owner 2026-12-25)', () => {
    const steps = P.flatMap((f) => f.levels);
    const a12 = formsInTracks(steps.find((x) => x.id === 'arpeggios-12')!, ['classical']);
    expect(a12.specs.map((s) => s.kind).filter((k) => /^arp-(maj7|m7|hd7)$/.test(k))).toEqual([]);
    expect(a12.specs.length).toBeGreaterThan(0);
    for (const k of ['arp-maj7', 'arp-m7', 'arp-hd7']) expect(isJazzForm({ kind: k } as Sp), k).toBe(true);
    for (const k of ['arp-dom7', 'arp-dim7']) expect(isJazzForm({ kind: k } as Sp), k).toBe(false);
    const sevenths = steps.filter((l) => l.specs.some((s) => s.kind === 'arp-dom7' || s.kind === 'arp-dim7'));
    expect(sevenths.length).toBeGreaterThan(0);
    for (const l of sevenths) {
      expect(stepInTracks(l.id, ['classical']), l.id).toBe(true);
      expect(formsInTracks(l, ['classical']).specs.some((s) => s.kind === 'arp-dom7' || s.kind === 'arp-dim7'), l.id).toBe(true);
    }
    const first = firstLevelOf('arpeggios', 'classical')!;
    for (let L = first; L <= 8; L++) {
      if (!stepsOfSub('arpeggios', L).length) continue;
      const his = stepsOfSub('arpeggios', L).filter((id) => stepInTracks(id, ['classical']) && offeredInTrack(id, 'classical') && formsInTracks(steps.find((x) => x.id === id)!, ['classical']).specs.length > 0);
      expect(his.length, `arpeggios at Level ${L}`).toBeGreaterThan(0);
    }
  });
  it('no title he sees names a form he is not given, in either language; the second titles are one layer (owner 2026-12-25)', () => {
    const JAZZ_WORD = /jazz|ג['׳]אז|ג['׳]ז\b/i;
    /** What names a jazz form in a title. */
    const named = (s: Sp): RegExp | null =>
      s.swing ? /swing|סווינג/i
      : s.kind === 'scale' ? (s.scale === 'blues' ? /blues|בלוז/i : /bebop/.test(s.scale ?? '') ? /bebop|ביבופ/i : /6th|dim|Harris|שישית|מוקטן|האריס/i)
      : /^arp-(maj7|m7|hd7)$/.test(s.kind) ? /maj7|m7|ø7|7th|ספטאקורד/i
      : s.kind.startsWith('hl-') ? /Harris|האריס|diminished|מוקטן/i
      : s.kind === 'kx-stride' ? /stride|סטרייד/i
      : s.kind === 'mode' ? /bebop|ביבופ/i
      : s.kind === 'two-part' ? /walking|מהלך/i
      : s.kind === 'vl-cycle' ? /whole step|טון שלם/i
      : null;
    const trimmed = new Set<string>();
    for (const f of P) {
      const shown = levelsInTracks(f.levels, ['classical']);
      if (shown.length) expect(f.title.en + ' ' + f.title.he, f.id).not.toMatch(JAZZ_WORD);
      for (const l of shown) {
        const title = `${l.title.en} ${l.title.he}`;
        expect(title, l.id).not.toMatch(JAZZ_WORD);
        const full = f.levels.find((x) => x.id === l.id)!;
        const gone = full.specs.filter((s) => !l.specs.includes(s));
        if (gone.length) trimmed.add(l.id);
        for (const s of gone) {
          const re = named(s as Sp);
          expect(re, `${l.id}: a form left out (${s.kind}) has a name to look for`).not.toBeNull();
          expect(title, `${l.id} names ${s.kind}`).not.toMatch(re!);
        }
      }
    }
    expect(trimmed.size).toBeGreaterThan(5);
    for (const id of Object.keys(TRIMMED_TITLES)) expect(trimmed.has(id), `${id} has a second title but loses no form`).toBe(true);
    // a jazz or two-track player has the whole step under its own title
    for (const id of Object.keys(TRIMMED_TITLES)) {
      const l = P.flatMap((f) => f.levels).find((x) => x.id === id)!;
      for (const t of [['jazz'], ['classical', 'jazz']] as TrackId[][]) expect(formsInTracks(l, t).title, id).toBe(l.title);
      expect(formsInTracks(l, ['classical']).title, id).toEqual(TRIMMED_TITLES[id]);
    }
  });
  it('another instrument\'s form is read by its own table: a classical guitarist keeps harmonic minor (g-scales-13, mode 7 there)', () => {
    const g = families('guitar').flatMap((f) => f.levels).find((l) => l.id === 'g-scales-13')!;
    expect(g.specs.some((s) => s.kind === 'mode' && s.option === 7)).toBe(true);
    expect(formsInTracks(g, ['classical'])).toBe(g);
    expect(isJazzForm({ family: 'k-modes', kind: 'mode', option: 7 })).toBe(true);
  });
  it('By topic lists the same', () => {
    for (const f of P) for (const l of levelsInTracks(f.levels, ['classical'])) if (!onlyJazz.has(l.id)) expect(l.specs.some((s) => isJazzForm(s as Sp)), l.id).toBe(false);
  });
  it('nor does a key page', () => {
    const page = narrowKeyIndex(buildKeyIndex(P.filter((f) => ['scales', 'arpeggios', 'k-sharm', 'k-modes'].includes(f.id)), 'fifths-up'), ['classical']);
    const es = Object.values(page.pages).flatMap((g) => Object.values(g)).flatMap((r) => Object.values(r)).flat();
    expect(es.length).toBeGreaterThan(50);
    for (const e of es) if (!onlyJazz.has(e!.level.id)) expect(e!.drills.some((d) => isJazzForm(d.spec as Sp)), e!.level.id).toBe(false);
  });
  it('no cell of the daily plan and no step of a key session holds one, at any level', () => {
    const bad = new Set<string>();
    let cells = 0;
    for (const tier of [1, 3, 5, 7]) {
      for (const c of keyMatrix(P, tier, {}, { jazz: false, day: '2026-12-25', instrument: 'piano', tracks: rec(['classical']) })) {
        cells++;
        const id = c.rung.replace(/^.*:/, '');
        if (!onlyJazz.has(id) && c.level.specs.some((s) => isJazzForm(s as Sp))) bad.add(`matrix ${c.rung}`);
      }
      for (const root of [0, 5, 9]) for (const g of ['major', 'minor'] as const) {
        const fam = keySessionLadder(P, root, g, tier, {}, { jazz: false, instrument: 'piano', tracks: rec(['classical']) });
        for (const l of fam?.levels ?? []) for (const s of l.specs) if (isJazzForm(s as Sp) && !onlyJazz.has(l.id.replace(/^key-\d+-/, ''))) bad.add(`key ${root} ${g} ${l.id} ${s.kind}/${(s as Sp).option ?? ''}`);
      }
    }
    expect(cells).toBeGreaterThan(500);
    expect([...bad]).toEqual([]);
  });
  it('no take of his is swung and none is an approach lick; a jazz player gets both', () => {
    const run = (noJazz: boolean) => {
      const seen = new Set<string>();
      for (const [fam, id] of [['scales', 'scales-2'], ['k-sharm', 'k-sharm-7']] as const) for (let seed = 0; seed < 12; seed++) {
        const f0 = familyById(fam)!;
        const f = { ...f0, levels: f0.levels.filter((l) => l.id === id) } as typeof f0;
        const items: Record<string, ItemState> = {};
        let now = Date.UTC(2026, 11, 25, 8) + seed * 86_400_000;
        const W = Object.fromEntries(['dynamics', 'articulation', 'balance', 'pedal', 'pulse', 'subdivision', 'scales', 'hands', 'lines'].map((s) => [s, 6]));
        let c = coachStart(f, items, 'fifths-up', now, { skilled: true, noProbe: true, minutes: 60, subW: W, ...(noJazz ? { noJazz: true } : {}) } as never);
        for (let n = 0; n < 40; n++) {
          const t = coachTake(f, c, items, 'fifths-up', () => true);
          if (t.variation) seen.add(t.variation.kind === 'lick' ? 'lick' : t.variation.mark);
          for (const x of parseExpr(t.drill.itemId)) seen.add(x.axis);
          const d = t.drill;
          const m = { verdict: 'clean', bpm: t.bpm, nps: t.nps ?? (t.bpm * notesPerBeat(d)) / 60, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 5, cvR: null, cvL: null, perNote: [], extras: [] } as never;
          const at = new Date(now).toISOString();
          items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(items[d.itemId] ?? newItem(d), t.stage, m) : applyDrillTake(items, items[d.itemId] ?? newItem(d), m, t.bpm, at, DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
          now += 40_000;
          const nx = coachAfter(f, c, t, m, items, 'fifths-up', now, () => true);
          if (nx.end) break;
          c = nx.state;
        }
      }
      return seen;
    };
    const jazz = run(false);
    const classical = run(true);
    expect([...jazz].some((x) => x.includes('swing')) || jazz.has('lick')).toBe(true);
    expect([...classical].filter((x) => x.includes('swing') || x === 'lick')).toEqual([]);
    expect(classical.size).toBeGreaterThan(0); // the other variations go on
  });
});
