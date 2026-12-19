// Owner 2026-12-19, follow-ups of the one note-value rule (stages.ts playOf is the only rule):
//  1. a step / exercise title must not name a note value the take is not played in ("Hanon No. 6 · HT · 16ths" while the
//     take plays 8ths): the generated title carries no note value where playOf decides it;
//  2. the step card's "♩ start→target" starts where the first take starts (the coach's own first-take function,
//     firstTempo.ts startBpm, in the note value the take is shown in), not at 0.8 × the target.
//   TZ=UTC npx vitest run tests/cardStartTitleValue.test.ts
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, levelDrills, levelKeys, specDrills } from '../src/engine/drills/plan';
import { coachStart, coachTake } from '../src/engine/drills/coach';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { generate, type FamilyDef, type LevelDef } from '../src/engine/drills/generate';
import { levelTempoOf } from '../src/engine/drills/levelTempo';
import { fixedRhythm, keySessionLadder, playOf } from '../src/engine/drills/stages';
import { hasQuarters } from '../src/engine/drills/rubato';
import { itemTargetBpm } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';

const order = DEFAULT_DRILL_SETTINGS.keyOrder;
const T0 = Date.parse('2026-12-19T08:00:00');
const fams = families('piano');
const levelOf = (id: string): { fam: FamilyDef; l: LevelDef } => {
  for (const f of fams) {
    const l = f.levels.find((x) => x.id === id);
    if (l) return { fam: f, l };
  }
  throw new Error(id);
};

const SIXTEENTHS = /16ths|שש-עשרי|שש־עשרי/;

describe('a title never names a note value the take is not played in', () => {
  it('Hanon fingers-16: "Hanon No. 6 · HT" - no 16ths while the take is in 8ths', () => {
    const { l } = levelOf('fingers-16');
    const d = specDrills(l, 0, order)[0];
    const per = playOf(d, (itemTargetBpm(d) * notesPerBeat(d)) / 60, true).per;
    expect(per, 'the take is in 8ths').toBe(2);
    expect(d.title.en).not.toMatch(SIXTEENTHS);
    expect(d.title.he).not.toMatch(SIXTEENTHS);
    expect(d.title.en).toMatch(/^Hanon No\. 6/);
  });

  it('a scale in 16ths (scales-10): the title names no note value', () => {
    const { l } = levelOf('scales-10');
    const d = specDrills(l, 0, order)[0];
    expect(notesPerBeat(d)).toBe(4);
    expect(d.title.en).not.toMatch(SIXTEENTHS);
  });

  // Fixed rhythm content (k-rhythm cells, g-meter, g-riff, k-tpair groups) keeps its note value in the title AND in the take:
  // playOf never re-counts it (stages.ts FIXED_RHYTHM), so no title is exempt here.
  it('every piano / guitar / bass step: a title naming 16ths (the generated "· 16ths" part, or any text of an item) is played in 16ths from the start to the target', () => {
    const bad: string[] = [];
    for (const inst of ['piano', 'guitar', 'bass'] as const) {
      for (const f of families(inst)) {
        for (const l of f.levels) {
          const k = levelKeys(l, order)[0];
          for (const s of l.specs) {
            const d = generate({ ...s, key: k });
            if (!SIXTEENTHS.test(d.title.en + d.title.he)) continue;
            const npb = notesPerBeat(d);
            for (const bpm of [d.startBpm, itemTargetBpm(d)]) {
              const per = playOf(d, (bpm * npb) / 60, true).per;
              if (per !== npb) bad.push(`${inst} ${l.id} ${d.itemId} ♩${bpm} played in ${per}/beat (npb ${npb} pb ${d.spec.perBeat}): ${d.title.en}`);
            }
          }
        }
      }
    }
    expect(bad.slice(0, 12)).toEqual([]);
  }, 240_000);
});

describe('the step card starts where the first take starts', () => {
  const PATHS: Record<string, Parameters<typeof coachStart>[4]> = {
    'Drills list': { noProbe: true, gate: 'piano' },
    'by topic': { noProbe: true, gate: 'piano', spiral: true },
    'daily workout': { noProbe: true, walk: true, resumeAt: 0, minutes: 10 },
  };
  /** The tempo a first, fresh, timed take is shown at: its note value and ♩ (a take in the item's own value says none). */
  const firstShown = (fam: FamilyDef, bg: Parameters<typeof coachStart>[4]) => {
    const c = coachStart(fam, {}, order, T0, bg);
    const t = coachTake(fam, c, {}, order, () => false);
    expect(t.stage).toBeNull();
    return t.play ?? { per: notesPerBeat(t.drill), bpm: t.bpm };
  };

  for (const id of ['fingers-15', 'fingers-16', 'fingers-17', 'scales-3']) {
    it(`${id}: the card's start is the first take's ♩ on every plain path${id === 'fingers-15' ? ' and the key session' : ''}`, () => {
      const { fam, l } = levelOf(id);
      const card = levelTempoOf(l)!;
      const one = { ...fam, levels: [l] } as FamilyDef;
      for (const [name, bg] of Object.entries(PATHS)) expect(firstShown(one, bg).bpm, `${id} ${name}`).toBe(card[0]);
      if (id === 'fingers-15') {
        const lad = keySessionLadder(fams, 0, 'major', 2, {}, { instrument: 'piano', now: T0 }) as FamilyDef;
        const run = lad.levels.filter((x) => x.id.endsWith(id));
        expect(run.length).toBe(1);
        expect(firstShown({ ...lad, levels: run } as FamilyDef, { minutes: 30 }).bpm, 'key session').toBe(card[0]);
      }
    });
  }

  it('every piano step with a card: its start is the first take’s ♩ on the Drills list path', () => {
    const bad: string[] = [];
    let n = 0;
    for (const fam of fams) {
      for (const l of fam.levels) {
        const card = levelTempoOf(l);
        if (!card || l.tempo) continue;
        let shown: { per: number; bpm: number } | undefined;
        try {
          const one = { ...fam, levels: [l] } as FamilyDef;
          // (a step the plain coach opens on another exercise - a lead-in scale, a first spec of its own - is another start)
          const t = coachTake(one, coachStart(one, {}, order, T0, PATHS['Drills list']!), {}, order, () => false);
          if (t.drill.itemId !== levelDrills(l, 'fifths-up')[0].itemId) continue;
          shown = t.play ?? { per: notesPerBeat(t.drill), bpm: t.bpm };
        } catch {
          continue; // a step the plain coach does not open (chart, staged, untimed rows)
        }
        n++;
        if (shown.bpm !== card[0]) bad.push(`${l.id}: card ♩${card[0]}→${card[1]}, first take ♩${shown.bpm} (${shown.per}/beat)`);
      }
    }
    expect(n).toBeGreaterThan(40);
    expect(bad.slice(0, 15)).toEqual([]);
  }, 240_000);

  it('the card never starts at the old 0.8 × target when the first take starts elsewhere (Hanon No. 6: ♩80, not ♩79)', () => {
    const { l } = levelOf('fingers-16');
    expect(levelTempoOf(l)![0]).toBe(80);
  });
});

describe('one note value per step: from the first take to the target (owner 2026-12-19)', () => {
  it('every piano / guitar / bass item: the first take, every point of the climb and the target are counted in one note value', () => {
    const bad: string[] = [];
    let n = 0;
    for (const inst of ['piano', 'guitar', 'bass'] as const) {
      for (const f of families(inst)) {
        for (const l of f.levels) {
          const k = levelKeys(l, order)[0];
          for (const s of l.specs) {
            const d = generate({ ...s, key: k });
            if (d.untimed) continue;
            const npb = notesPerBeat(d);
            const target = itemTargetBpm(d);
            const pers = new Set<number>();
            for (let i = 0; i <= 8; i++) pers.add(playOf(d, (((d.startBpm * (8 - i) + target * i) / 8) * npb) / 60, true).per);
            n++;
            if (pers.size > 1) bad.push(`${inst} ${l.id} ${d.itemId}: ♩${d.startBpm}→${target} counted in ${[...pers].join(' and ')} per beat`);
          }
        }
      }
    }
    expect(n).toBeGreaterThan(500);
    expect(bad.slice(0, 12)).toEqual([]);
  }, 240_000);

  it('Hanon 11-20: the card and the first take read in the note value of the target (fingers-17: 16ths ♩48→60, not 8ths ♩96→120)', () => {
    for (const id of ['fingers-17', 'fingers-18']) {
      const { l } = levelOf(id);
      for (const d of specDrills(l, 0, order)) {
        const npb = notesPerBeat(d);
        expect(playOf(d, (d.startBpm * npb) / 60, true).per, `${id} first take`).toBe(npb);
        expect(playOf(d, (itemTargetBpm(d) * npb) / 60, true).per, `${id} target`).toBe(npb);
      }
    }
  });

  it('a fixed rhythm (k-rhythm, g-meter, g-riff, k-tpair) is never re-counted: "16th cells" at ♩100 stays ♩100 in 16ths', () => {
    const { l } = levelOf('k-rhythm-9');
    const d = specDrills(l, 0, order).find((x) => notesPerBeat(x) === 4)!;
    expect(d, 'a 16th-cell item').toBeTruthy();
    expect(playOf(d, (100 * 4) / 60, true)).toEqual({ per: 4, bpm: 100 });
    expect(playOf(d, (50 * 4) / 60, true)).toEqual({ per: 4, bpm: 50 });
  });

  it('an accompaniment figure (accomp:clh:*, "Alberti bass in 16ths") is fixed content: never re-counted in 8ths, at any ♩', () => {
    const { l } = levelOf('accomp-35');
    const ds = specDrills(l, 0, order);
    expect(ds.length).toBeGreaterThan(0);
    for (const d of ds) {
      expect(String(d.spec.kind)).toMatch(/^clh:/);
      for (const bpm of [30, 58, 72, 100]) expect(playOf(d, (bpm * notesPerBeat(d)) / 60, true), `♩${bpm}`).toEqual({ per: notesPerBeat(d), bpm });
    }
  });

  it('no piano level title names a note value an item is counted in by the one rule (a generated 16ths step is counted by its target; fixed rhythm is exempt)', () => {
    const bad: string[] = [];
    for (const f of families('piano')) {
      for (const l of f.levels) {
        if (!SIXTEENTHS.test(l.title.en + l.title.he)) continue;
        for (const s of l.specs) {
          const d = generate({ ...s, key: levelKeys(l, order)[0] });
          if (!fixedRhythm(d) && hasQuarters(d) && notesPerBeat(d) >= 3.5) bad.push(`${l.id}: ${l.title.en}`);
        }
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });
});
