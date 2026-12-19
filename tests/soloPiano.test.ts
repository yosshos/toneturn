// Solo jazz piano after Jeremy Siskind (docs/research/SISKIND-SOLO-PIANO.md): the music (soloPiano.ts) in C, the four
// families (soloPianoDrills.ts) in all 12 keys, the shared-hands style, free comping, the ear topics and the wiring.
import { describe, expect, it } from 'vitest';
import { compHits, freeCompCheck, registerCheck, stridePattern, strideComp } from '../src/engine/soloPiano';
import { bpAlternate, bpShell, guideShell, rootless, sharedCandidates, sharedRules, sharedVoicing, shellA, shellB, sixPlaces, thumbNinthOk, walkingTenths, withFifthBass, withTritoneBass, type TChord } from '../src/engine/voicing/build';
import { catalog, generate } from '../src/engine/drills/generate';
import { COMP_ROWS, IMPRO_ROWS, LH_ROWS, SP_FAMILIES, SP_LEVEL_DIFF, TEX_ROWS } from '../src/engine/drills/soloPianoDrills';
import { HARM_STYLES, builtStyles } from '../src/engine/heads';
import { pianoHarmFamily } from '../src/engine/drills/headDrills';
import { classify, candidates } from '../src/engine/drills/voiceLead';
import { analyzeTake } from '../src/engine/drills/analyze';
import { hasRubato } from '../src/engine/drills/rubato';
import { KEYS_LEVEL_DIFF, PATH_CAP, stepCatalogue } from '../src/engine/path';
import { FAMILY_GLYPH } from '../src/ui/stepGlyphs';
import { genTopic, TOPIC_GEN } from '../src/engine/topicKit';
import { HEADS } from '../src/content/heads';
import { MINI_LESSONS } from '../src/content/minilessons';
import { lessonOf } from './lessonOf';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { STEP_SUB } from '../src/engine/subAreas';
import { KNOWN_EMPTY, stepsOfSub } from '../src/engine/subAreaLevels';
import { lhGroupParts } from '../src/engine/drills/lhParts';
import '../src/engine/topics';

const C = (q: 'maj7' | '7' | 'm7') => ({ root: 0, q });
const ALL12 = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];

describe('the left hand in C (PSJP Ch. B)', () => {
  it('Type A bass shells are 1-3-7: C-E-B♭ on C7, C-E-B on Cmaj7 (C3 bass)', () => {
    expect(shellA(C('7'))).toEqual([48, 52, 58]);
    expect(shellA(C('maj7'))).toEqual([48, 52, 59]);
    expect(shellA({ root: 2, q: 'm7' })).toEqual([50, 53, 60]); // D3-F3-C4
    expect(shellA({ root: 7, q: '7' })).toEqual([43, 47, 53]); // G2-B2-F3
  });
  it('Type B bass shells are 1-7-10: C-B♭-E on C7, C-B-E on Cmaj7 (C2 bass)', () => {
    expect(shellB(C('7'))).toEqual([36, 46, 52]);
    expect(shellB(C('maj7'))).toEqual([36, 47, 52]);
    expect(shellB({ root: 2, q: 'm7' })).toEqual([38, 48, 53]); // D2-C3-F3
    expect(shellB({ root: 7, q: '7' })).toEqual([43, 53, 59]); // G2-F3-B3
  });
  it('two-note "Bud Powell" shells: root + 3rd, + 10th, + 7th, and the ii–V–I alternations', () => {
    expect(bpShell(C('maj7'), '3')).toEqual([48, 52]);
    expect(bpShell(C('maj7'), '10')).toEqual([36, 52]);
    expect(bpShell(C('maj7'), '7')).toEqual([48, 59]);
    const iivi = [{ root: 2, q: 'm7' as const }, { root: 7, q: '7' as const }, { root: 0, q: 'maj7' as const }];
    expect(bpAlternate(iivi, '3')).toEqual([[50, 53], [43, 53], [48, 52]]); // D3+F3 → G2+F3 → C3+E3
    expect(bpAlternate(iivi, '7')).toEqual([[50, 60], [43, 47], [48, 59]]); // D3+C4 → G2+B2 → C3+B3
  });
  it('the 9th under the thumb only where 9 and 10 share a key colour; the 5th and the tritone for the root', () => {
    expect(thumbNinthOk(C('maj7'))).toBe(true); // D, E white
    expect(bpShell(C('maj7'), '10', true)).toEqual([36, 50, 52]); // C2 + D3+E3
    expect(thumbNinthOk({ root: 9, q: 'maj7' })).toBe(false); // B white, C♯ black
    expect(bpShell({ root: 9, q: 'maj7' }, '10', true)).toHaveLength(2);
    expect(withFifthBass(shellA(C('maj7')), C('maj7'))).toEqual([43, 52, 59]); // G2-E3-B3
    expect(withFifthBass(shellB(C('maj7')), C('maj7'))).toEqual([43, 47, 52]); // G2-B2-E3
    expect(withTritoneBass({ root: 7, q: '7' })).toEqual([37, 53, 59]); // D♭2-F3-B3
  });
  it('rootless voicings avoid the stack: the 13th for the 5th on maj and dominant (G7 A = B3-E4-F4-A4)', () => {
    expect(rootless({ root: 7, q: '7' }, 'A')).toEqual([59, 64, 65, 69]);
    expect(rootless({ root: 2, q: 'm7' }, 'A')).toEqual([53, 57, 60, 64]); // the m7 stack is accepted
    expect(sixPlaces(C('maj7'))).toHaveLength(6);
  });
  it('the registers: essentials between C3 and G4, below muddy, above thin; shells keep them there', () => {
    expect(registerCheck([52, 59])).toBe('ok');
    expect(registerCheck([40, 47])).toBe('muddy');
    expect(registerCheck([76, 83])).toBe('thin');
    expect(guideShell(C('maj7'), null)).toEqual([52, 59]); // E3+B3
    for (const k of ALL12) for (const q of ['maj7', '7', 'm7'] as const) {
      const g = guideShell({ root: k, q }, null);
      expect(registerCheck(g), `${k}${q}`).toBe('ok');
      const a = shellA({ root: k, q });
      expect(registerCheck(a.slice(1).filter((p) => p >= 48)), `${k}${q} A`).toBe('ok');
    }
  });
  it('walking 10ths: C2+E3 → D2+F3 → E2+G3 → F2+A3', () => {
    expect(walkingTenths(0, [0, 1, 2, 3])).toEqual([[36, 52], [38, 53], [40, 55], [41, 57]]);
  });
  const LOOP: TChord[] = [{ root: 2, q: 'm7', beat: 0, beats: 4 }, { root: 7, q: '7', beat: 4, beats: 4 }, { root: 0, q: 'maj7', beat: 8, beats: 4 }, { root: 9, q: '7', beat: 12, beats: 4 }];
  it('stride roles: bass on 1 and 3, chord on 2 and 4; shell stride uses the shell; reversed swaps them', () => {
    const st = stridePattern(LOOP, 4, 'shell-stride');
    expect(st.filter((e) => e.role === 'bass').map((e) => e.beat % 4)).toEqual(Array(8).fill(0).map((_, i) => (i % 2) * 2));
    expect(st.filter((e) => e.role === 'chord').every((e) => e.notes.length === 2 && e.beat % 2 === 1)).toBe(true);
    const rev = stridePattern(LOOP, 4, 'reverse');
    expect(rev.filter((e) => e.role === 'chord').every((e) => e.beat % 2 === 0)).toBe(true);
    const ant = stridePattern(LOOP, 4, 'antic-bass');
    expect(ant.some((e) => e.role === 'bass' && Math.abs((e.beat % 4) - 3.5) < 1e-6)).toBe(true);
    expect(strideComp(LOOP, 4, 'charleston').map((e) => e.beat % 4)).toEqual([0, 1.5, 0, 1.5, 0, 1.5, 0, 1.5]);
  });
});

describe('shared hands: his four rules', () => {
  it('3 and 7, no doubling, even spacing, no minor 9ths', () => {
    // Cmaj7 under E4: C2 | B2 D3 | G3 + E4 (the melody holds the 3rd)
    expect(sharedRules([36, 47, 50, 55, 64], C('maj7')).ok).toBe(true);
    expect(sharedRules([36, 50, 55, 62, 64], C('maj7')).has37).toBe(false); // no 7th
    expect(sharedRules([36, 47, 52, 55, 64], C('maj7')).noDouble).toBe(false); // E twice
    expect(sharedRules([36, 47, 50, 70, 76], C('maj7')).even).toBe(false); // a 20-semitone gap
    expect(sharedRules([36, 47, 52, 53, 64], { root: 0, q: '7' }).noMinor9).toBe(true);
    expect(sharedRules([36, 46, 52, 61, 64], { root: 0, q: '7' }).noMinor9).toBe(false); // C♯4 a ♭9 over C2
  });
  it('every generated candidate keeps all four rules, in all 12 keys', () => {
    for (const k of ALL12)
      for (const q of ['maj7', '7', 'm7', '6'] as const) {
        const mel = 64 + ((k + 4) % 12);
        const cs = sharedCandidates({ root: k, q }, mel);
        for (const v of cs) expect(sharedRules([...v, mel], { root: k, q }).ok, `${k}${q} ${v}`).toBe(true);
      }
    expect(sharedVoicing(C('maj7'), 64, null)).not.toBeNull();
  });
  it('hm-shared is registered after drop 3: k-harm level 8, graded by the rules through voiceLead', () => {
    expect(HARM_STYLES.shared?.type).toBe('shared');
    // + the 6-dim styles and triads after it (AUDIT-DEPTH-3 C1: k-harm 9–13)
    expect(builtStyles().map((s) => s.id).slice(0, 5)).toEqual(['shell', 'close', 'drop2', 'drop3', 'shared']);
    const f = pianoHarmFamily();
    expect(f.levels).toHaveLength(13);
    expect(f.levels[7].specs[0].kind).toBe('hm-shared');
    const c = { root: 0, q: 'maj7' as const, melody: 64 };
    const g = { type: 'shared' as const, bass: false, over: true };
    expect(classify([36, 47, 50, 55, 64], c, g).ok).toBe(true);
    expect(classify([36, 47, 52, 55, 64], c, g).kind).toBe('double');
    expect(classify([36, 52, 55, 62, 64], { ...c }, g).kind).toBe('missing');
    expect(candidates(c, { type: 'shared', lo: 36, hi: 84, over: true }).length).toBeGreaterThan(0);
  });
});

describe('free comping by rule', () => {
  const LOOP: TChord[] = [{ root: 2, q: 'm7', beat: 0, beats: 4 }, { root: 7, q: '7', beat: 4, beats: 4 }, { root: 0, q: 'maj7', beat: 8, beats: 4 }, { root: 9, q: '7', beat: 12, beats: 4 }];
  const v = (c: TChord) => rootless(c, 'A');
  it('passes varied bars, fails the same bar three times and empty bars', () => {
    const varied = [{ beat: 0, pcs: v(LOOP[0]) }, { beat: 1.5, pcs: v(LOOP[0]) }, { beat: 4.5, pcs: v(LOOP[1]) }, { beat: 6, pcs: v(LOOP[1]) }, { beat: 9, pcs: v(LOOP[2]) }, { beat: 11, pcs: v(LOOP[2]) }, { beat: 14, pcs: v(LOOP[3]) }];
    expect(freeCompCheck(varied, LOOP, 4).ok).toBe(true);
    const same = [0, 4, 8, 12].flatMap((b, i) => [{ beat: b, pcs: v(LOOP[i]) }, { beat: b + 1.5, pcs: v(LOOP[i]) }]);
    expect(freeCompCheck(same, LOOP, 4).repeats).toBe(true);
    expect(freeCompCheck(same.slice(0, 2), LOOP, 4).density).toBe(false);
    // an anticipation on the "and" of 4 must sound the next chord
    const ant = [{ beat: 0, pcs: v(LOOP[0]) }, { beat: 3.5, pcs: v(LOOP[0]) }, { beat: 5, pcs: v(LOOP[1]) }, { beat: 9, pcs: v(LOOP[2]) }, { beat: 10.5, pcs: v(LOOP[2]) }, { beat: 13, pcs: v(LOOP[3]) }];
    expect(freeCompCheck(ant, LOOP, 4).anticipations.ok).toBe(0);
    expect(compHits(LOOP, 4, 'beat3').map((h) => h.beat % 4)).toEqual([2, 3.5, 2, 3.5, 2, 3.5, 2, 3.5]);
  });
  it('the free-comping item grades its own model clean (played as written)', () => {
    const lv = catalog().find((f) => f.id === 'k-comp')!.levels.find((l) => l.specs[0].kind === 'cp-free')!;
    const d = generate({ ...lv.specs[0], key: 0 });
    const bpm = 100;
    const ms = 60000 / bpm;
    const played: PlayedNote[] = d.notes.map((n) => ({ pitch: n.pitch, on: (Math.floor(n.beat) + (n.beat % 1 ? 2 / 3 : 0)) * ms, off: null, vel: 80 }));
    expect(analyzeTake(d, bpm, played).verdict).toBe('clean');
    expect(analyzeTake(d, bpm, played.filter((p) => p.on < ms * 8)).verdict).not.toBe('clean');
  });
});

describe('the four families', () => {
  const fams = catalog().filter((f) => (SP_FAMILIES as string[]).includes(f.id));
  it('counts: k-lh 19, k-tex 20, k-comp 8 (+ the jazz waltz), k-impro 7 levels built; on show without the hidden-until-verified ones', () => {
    // src/engine/verifiedContent.ts: a head in 10ths, stride variations, the shuttle (k-lh); drop-2 sidesteps, the inner
    // voice (k-tex); Basie, push-off, accents (k-comp). Switched on 2026-11-15: walking 10ths, the call on the Charleston
    // on 3, the Charleston on 3.
    // + SPEC-LH-FOUNDATIONS: k-tex-21…25 (S1–S5, LH alone), k-comp-9 (S8) and k-comp-10 (C1)
    // + v0.2: the RH rungs k-tex-28…46, k-comp-11, 12; Q2 k-tex-26, 27, 55, 56; F-B2 k-comp-17, 18
    expect(fams.map((f) => [f.id, f.levels.length])).toEqual([['k-lh', 12], ['k-tex', 46], ['k-comp', 11], ['k-impro', 7]]);
    expect(LH_ROWS.length + TEX_ROWS.length + COMP_ROWS.length + IMPRO_ROWS.length).toBe(88);
  });
  it('every item generates in all 12 keys, the key in its id, notes on the keyboard', () => {
    for (const f of fams)
      for (const lv of f.levels) {
        expect([...(lv.keys as number[])].sort((a, b) => a - b), lv.id).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
        for (const sp of lv.specs) {
          const ids = new Set<string>();
          for (const k of ALL12) {
            const d = generate({ ...sp, key: k });
            expect(d.notes.length, `${lv.id} ${sp.kind} ${k}`).toBeGreaterThan(0);
            for (const n of d.notes) expect(n.pitch >= 24 && n.pitch <= 96, `${lv.id} ${sp.kind} ${k} ${n.pitch}`).toBe(true);
            expect(d.itemId).toContain(`:${k}:`);
            ids.add(d.itemId);
          }
          expect(ids.size, `${lv.id} ${sp.kind}`).toBe(12);
        }
      }
  }, 60000);
  it('rubato first for the note items; rhythm items on a click; stop-start always free', () => {
    const one = (id: string, i = 0) => generate({ ...catalog().flatMap((f) => f.levels).find((l) => l.id === id)!.specs[i], key: 0 });
    expect(hasRubato(one('k-lh-3'))).toBe(true);
    expect(hasRubato(one('k-tex-6'))).toBe(true);
    expect(hasRubato(one('k-comp-2'))).toBe(false);
    expect(one('k-comp-2').click).toBe('24');
    const stop: Drill = one('k-tex-15');
    expect(stop.rubatoOnly).toBe(true);
    expect(stop.spec.target).toBe(stop.spec.tempo);
  });
  it('melodies come only from public-domain heads', () => {
    for (const lv of fams.find((f) => f.id === 'k-tex')!.levels)
      for (const sp of lv.specs) {
        // k-tex-21's items are k-harm's head phrases (headDrills' own public-domain list, checked there)
        if (sp.kind.startsWith('hm-')) continue;
        const head = HEADS[Math.floor((sp.option ?? 0) / 16)];
        expect(['pd-worldwide', 'pd-folk'], `${lv.id}`).toContain(head.licence.kind);
        expect(head.melody, `${lv.id}`).toBeTruthy();
      }
  });
  it('the improvisation habits carry the phrase goals (drone: organized / varied; play one / rest one)', () => {
    const one = (id: string) => generate({ ...catalog().flatMap((f) => f.levels).find((l) => l.id === id)!.specs[0], key: 0 });
    expect(one('k-impro-1').goal.phrase?.pass).toEqual(['organized', 'varied']);
    expect(one('k-impro-4').goal.playRest).toEqual({ play: 1, rest: 1 });
    expect(one('k-impro-5').goal.playRest).toEqual({ play: 2, rest: 2 });
    expect(one('k-impro-7').goal.playRest).toEqual({ play: 2, rest: 1 });
    expect(one('k-impro-3').goal.improv?.spans[0].iv).toEqual([0, 3, 7, 10]);
    expect(one('k-impro-1').freeAbove).toBe(60);
  });
});

describe('wiring', () => {
  it('path: every level at its own rating, rising, under PATH_CAP; ratings in the asked ranges', () => {
    const cat = stepCatalogue();
    for (const f of SP_FAMILIES) {
      // k-comp-8 (the jazz waltz, a new id appended after free comping) sits by its rating before k-comp-7; k-lh-19 (the
      // Bass L1 line) by its rating after the bass register.
      // SPEC-LH-FOUNDATIONS §4 (append-only ids, each rated just below the step it prepares): k-tex-21…25, k-comp-9, 10
      // v0.2 (append-only, each rated before the step it prepares, after its R0): the rungs, Q2's pair, F-B2's two
      const LF = new Set(['k-tex-21', 'k-tex-22', 'k-tex-23', 'k-tex-24', 'k-tex-25', 'k-comp-9', 'k-comp-10', ...Array.from({ length: 21 }, (_, i) => `k-tex-${26 + i}`), 'k-tex-55', 'k-tex-56', 'k-comp-11', 'k-comp-12', 'k-comp-17', 'k-comp-18']);
      const ds = cat.filter((s) => s.ladder?.family === f && s.ladder.ref !== 'k-comp-8' && s.ladder.ref !== 'k-lh-19' && !LF.has(s.ladder.ref)).sort((a, b) => a.ladder!.level - b.ladder!.level).map((s) => s.difficulty);
      expect(ds.length, f).toBeGreaterThan(0);
      expect(ds.every((d, i) => i === 0 || d >= ds[i - 1]), f).toBe(true);
      expect(Math.max(...ds)).toBeLessThanOrEqual(PATH_CAP);
    }
    expect(KEYS_LEVEL_DIFF['k-lh-1']).toBe(760);
    expect(SP_LEVEL_DIFF['k-lh-9']).toBe(1200);
    expect(SP_LEVEL_DIFF['k-tex-20']).toBe(1900);
  });
  it('glyphs, badges, lessons and topics', () => {
    const glyphs = SP_FAMILIES.map((f) => FAMILY_GLYPH[f]);
    expect(new Set(glyphs).size).toBe(4);
    for (const g of glyphs) expect(Object.entries(FAMILY_GLYPH).filter(([, v]) => v === g)).toHaveLength(1);
    // sp-stride is hidden until verified (its tenths, variations and shuttle): src/engine/verifiedContent.ts
    for (const id of ['sp-registers', 'sp-mango', 'sp-shells', 'sp-shared', 'sp-comping', 'sp-phrasing']) expect(MINI_LESSONS[id], id).toBeDefined();
    expect(MINI_LESSONS['sp-stride']).toBeUndefined();
    for (let i = 1; i <= 19; i++) expect(MINI_LESSONS[lessonOf(`tech:k-lh-${i}`) ?? ''], `k-lh-${i}`).toBeDefined();
    for (const t of ['lh-tex-ear', 'solo-tex-ear', 'comp-rhythm-ear']) {
      expect(TOPIC_GEN[t], t).toBeDefined();
      for (let lv = 1; lv <= TOPIC_GEN[t].levels.length; lv++)
        for (const seed of [1, 2, 3, 42]) {
          const q = genTopic(t, seed, lv, 'x') as { choices: string[]; answer: string; stimulus: unknown[] };
          expect(q.choices).toContain(q.answer);
          expect(q.stimulus.length).toBeGreaterThan(0);
        }
    }
  });
});

describe('jazz waltz comping (k-comp, zoom-out A J6)', () => {
  it('a new id: free comping stays k-comp-7, the waltz is k-comp-8, placed after the two-bar patterns and free comping', () => {
    const d = (id: string) => stepCatalogue().find((s) => s.id === `tech:${id}`)!.difficulty;
    expect(COMP_ROWS[6].kind).toBe('cp-free');
    expect(COMP_ROWS[7].kind).toBe('cp-waltz');
    // since 2026-12-19 the path follows the order of record, (level, rating) (path.ts pianoRating): the two-bar patterns
    // (Level 4) and free comping (Level 5) come before the waltz (rated 1520, Level 8); levelTestOwnLevels has free comping
    // a lower Level than the waltz too
    expect(d('k-comp-8')).toBeGreaterThan(d('k-comp-7'));
    expect(d('k-comp-7')).toBeGreaterThan(d('k-comp-6'));
  });
  it('3/4, 16 bars, rootless voicings on 2 and 3 or two dotted quarters, all 12 keys, untimed first', () => {
    for (let key = 0; key < 12; key++)
      for (const option of [0, 1]) {
        const d = generate({ family: 'k-comp', kind: 'cp-waltz', key, hands: 'L', option });
        expect(d.meter).toBe(3);
        expect(d.beats).toBe(48);
        expect(d.chart).toHaveLength(16);
        expect(hasRubato(d)).toBe(true);
        const onsets = [...new Set(d.notes.map((n) => n.beat))];
        expect(onsets).toHaveLength(32);
        const inBar = new Set(onsets.map((b) => Math.round((b % 3) * 2) / 2));
        expect([...inBar].sort()).toEqual(option ? [0, 1.5] : [1, 2]);
        expect(d.notes.every((n) => n.hand === 'L' && n.pitch >= 43 && n.pitch <= 72)).toBe(true);
      }
  });
});

describe('a bass line, roots and 5ths (k-lh-19: Solo · Bass Level 1, the cell k-lh-2 left)', () => {
  const d19 = (key: number, option: number) => generate({ family: 'k-lh', kind: 'lh-bassline', key, hands: 'L', option });
  it('a new id after the shuttle, rated between the bass register and one chord in six places; Bass, content tier 1, not a known-empty cell', () => {
    expect(LH_ROWS[18].kind).toBe('lh-bassline');
    const d = (id: string) => stepCatalogue().find((s) => s.id === `tech:${id}`)!.difficulty;
    expect(d('k-lh-19')).toBeGreaterThan(d('k-lh-1'));
    expect(d('k-lh-19')).toBeLessThan(d('k-lh-2'));
    expect(STEP_SUB['k-lh-19']).toBe('bass');
    expect(KNOWN_EMPTY['bass@1']).toBeUndefined();
    expect(stepsOfSub('bass')).toContain('k-lh-19');
    expect(MINI_LESSONS[lessonOf('tech:k-lh-19') ?? '']).toBeDefined();
  });
  it('left hand alone, single notes: the chord root on 1 and its 5th on 3 (half notes) or root-5th-root-5th (quarters), I-IV-V-I, all 12 keys, every onset the bass part', () => {
    for (let key = 0; key < 12; key++)
      for (const option of [0, 1]) {
        const d = d19(key, option);
        expect(d.spec.hands).toBe('L');
        expect(d.chart).toHaveLength(4);
        expect(d.notes.every((n) => n.hand === 'L' && n.pitch >= 33 && n.pitch <= 52 && n.chordId === undefined)).toBe(true);
        expect(d.notes).toHaveLength(option ? 16 : 8);
        const roots = [0, 5, 7, 0].map((x) => (key + x) % 12);
        d.notes.forEach((n, i) => {
          const per = option ? 4 : 2;
          const bar = Math.floor(i / per);
          const isFifth = i % 2 === 1;
          expect(n.pitch % 12, `${key} ${option} #${i}`).toBe((roots[bar] + (isFifth ? 7 : 0)) % 12);
        });
        expect(lhGroupParts(d.notes).every((g) => g.part === 'bass')).toBe(true);
        expect(hasRubato(d)).toBe(true);
      }
  });
});
