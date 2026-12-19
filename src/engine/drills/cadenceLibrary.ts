// The jazz cadence chart library as drills (docs/research/JAZZ-CADENCE-INVENTORY.md gap list items 1–7): every cadence
// of cadences.ts, in all 12 keys, on three instruments.
//  - piano (k-cadlib): through the "any chart" engine (chartDrills.ts, ref "cad:<id>") in shells, guide tones, rootless
//    A / B, drop 2, drop 3, four-way close, two hands (LH 3-7, RH 9-5-3), stride tenths and a walking left hand; then
//    the quartal So What ii–V–I (variations 1 and 2) and the Kenny Barron voicing (every m7, then the ii–V–I);
//  - guitar (g-cadlib): shells (root on 6 or 5), drop 2 (strings 4–1 / 5–2), drop 3 (6-4-3-2 / 5-3-2-1) and rootless
//    voicings, each chord voice-led from the one before; first (g-cadlib 11–13, AUDIT-KEY-SESSION-FLOW #5) the plain
//    ii–V–I: root-position triads, root-position 7th grips, then triads and drop 2 in inversions;
//  - bass (b-cadlib): a written approach-note walk (root, 3rd, 5th, a half step into the next root), the band's free
//    walking line under the walking rules, and the pedal for the dominant-pedal chart.
// Quartal voicings only as the So What ii–V–I (the sources' stated V7 rule: the ii's shape as V9sus, or the open V9),
// on the major ii–V–I and the I–vi–ii–V turnaround only (no minor ii–V, m7♭5 or altered So What is stated).
// Imports guitar.ts / bass.ts only inside functions (they import this module).

import type { Drill, DrillSpec, FamilyId } from './types';
import type { FamilyDef, LevelDef, SpecTemplate } from './generate';
import { CHART_SETS, chartKind, WAVE4_DEGREES, WAVE4_KINDS, WAVE4_MINOR_V, type ChartVoicing, type CompRhythm, type Wave4Kind } from './chartDrills';
import { fourTones, roles } from '../voicing/build';
import { finish, mod, SIG, type Ev, type GN, type GuitarFamilyDef, type GuitarLevelDef } from './guitar';
import { alt, drillOf, refWalk, rootOf, lowest, rulesFromText, type BN } from './bass';
import { ruleSafe } from './bassRuleSafe';
import { noteAt, type Tuning } from '../fretboard';
import { parseChart, type ChartChordEv } from '../charts';
import { keyLabel, moved, nameInKey, transposeTextIn, type Home } from '../stdKey';
import { CADENCES, cadenceById, cadencePlayText, cadenceTitle, type Cadence } from '../cadences';
import { writtenStartBpm } from '../tempo/start';

type T2 = { en: string; he: string };
const t = (en: string, he: string): T2 => ({ en, he });
/** Every level runs through all 12 keys, up the cycle of 4ths from C (a minor chart: from C minor). */
export const CADLIB_KEYS = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];

/** The cadences of a group, slash-chord charts only where asked (only the bass plays the pedal). */
const of = (groups: Cadence['group'][], slash = false): Cadence[] => CADENCES.filter((c) => groups.includes(c.group) && (slash || !c.slash));
const G_NAME: Record<'core' | 'sub' | 'form', T2> = {
  core: t('the ii–V family', 'משפחת ה־ii–V'),
  sub: t('substitutes and borrowed approaches', 'תחליפים וגישות שאולות'),
  form: t('longer progressions', 'מהלכים ארוכים'),
};

/** The drill's tonic: the chart's (C or C minor) moved to the key. */
const tonicOf = (c: Cadence, key: number): Home => moved({ key: 0, ...(c.minor ? { minor: true } : {}) }, key);
/** The chart moved to the key and spelled for it, and its chords. */
function chartIn(c: Cadence, key: number): { text: string; bars: string[]; chords: ChartChordEv[]; tonic: Home } {
  const tonic = tonicOf(c, key);
  const text = transposeTextIn(cadencePlayText(c), key, tonic);
  const p = parseChart(text);
  return { text, bars: text.split('|').map((b) => b.trim()), chords: p.chords, tonic };
}
/** "cad~<id>~<voicing>" (guitar, bass) → the cadence and the voicing. */
function parseKind(kind: string): { c: Cadence; v: string } {
  const [, id, v] = kind.split('~');
  const c = cadenceById(id);
  if (!c) throw new Error(`Unknown cadence: ${kind}`);
  return { c, v };
}

// ───────────────────────────── piano ─────────────────────────────

/** k-cadlib: the library through the piano chart engine (generate.ts genChart plays every "chart~" kind). */
export function pianoCadenceFamily(): FamilyDef {
  const fam: FamilyId = 'k-cadlib';
  const levels: LevelDef[] = [];
  const P = (c: Cadence, v: ChartVoicing, r: CompRhythm = 'whole'): SpecTemplate => ({ family: fam, kind: chartKind(`cad:${c.id}`, v, r), hands: 'L', swing: true, tempo: 60 });
  const add = (en: string, he: string, specs: SpecTemplate[], tempo: [number, number] = [60, 120]) =>
    levels.push({ id: `${fam}-${levels.length + 1}`, level: levels.length + 1, title: t(en, he), specs: specs.map((x) => ({ ...x, tempo: tempo[0] })), keys: CADLIB_KEYS, tempo });
  const V: Record<string, [ChartVoicing, CompRhythm, T2]> = {
    shell: ['shell', 'whole', t('Shells', 'שלדים')],
    guide: ['guide', 'whole', t('Guide tones', 'צלילים מנחים')],
    rootless: ['rootless', 'whole', t('Rootless A / B', 'בלי שורש A / B')],
    drop2: ['drop2', 'whole', t('Drop 2', 'דרופ 2')],
    drop3: ['drop3', 'whole', t('Drop 3', 'דרופ 3')],
    close4: ['close4', 'whole', t('Four-way close', 'ארבעה קולות צמודים')],
    two: ['two-hand', 'charleston', t('Two hands A / B', 'שתי ידיים A / B')],
    stride: ['stride-tenth', 'whole', t('Stride with tenths', 'סטרייד בדצימות')],
    walk: ['walk-lh', 'four', t('Walking bass in the left hand', 'בס מהלך ביד שמאל')],
  };
  const lv = (vs: string[], gs: ('core' | 'sub' | 'form')[], tempo?: [number, number]) => {
    const names = vs.map((v) => V[v][2]);
    const gName = gs.length === 1 ? G_NAME[gs[0]] : t(gs.map((g) => G_NAME[g].en).join(' and '), gs.map((g) => G_NAME[g].he).join(' ו'));
    add(`${names.map((n) => n.en).join(' and ')} · ${gName.en}`, `${names.map((n) => n.he).join(' ו')} · ${gName.he}`, vs.flatMap((v) => of(gs).map((c) => P(c, V[v][0], V[v][1]))), tempo);
  };
  // In path order (cadencePlacement.ts): each voicing over the ii–V family first, then the substitutes, then the longer
  // progressions; the walking left hand and stride slot in between.
  lv(['shell'], ['core']);
  lv(['guide'], ['core']);
  lv(['shell'], ['sub']);
  lv(['guide'], ['sub']);
  lv(['shell', 'guide'], ['form']);
  lv(['rootless'], ['core']);
  lv(['walk'], ['core'], [80, 160]);
  lv(['rootless'], ['sub']);
  lv(['rootless'], ['form']);
  lv(['drop2'], ['core']);
  lv(['stride'], ['core'], [70, 140]);
  lv(['drop2'], ['sub']);
  lv(['walk'], ['sub'], [80, 160]);
  lv(['drop3'], ['core']);
  lv(['drop3'], ['sub']);
  lv(['drop2', 'drop3'], ['form']);
  lv(['close4'], ['core']);
  lv(['close4'], ['sub']);
  lv(['walk', 'stride'], ['form'], [80, 160]);
  lv(['two'], ['core']);
  lv(['two'], ['sub']);
  lv(['close4', 'two'], ['form']);
  // The So What chord (soWhatOffsets): only charts whose every chord is a m7, 7 or maj7 of a major ii–V–I.
  const SO_WHAT = ['ii-v-i', 'turnaround'].map((id) => cadenceById(id)!);
  add('Quartal (So What) ii–V–I · variation 1: V9sus, the I up a step', 'קוורטלי (So What) ii–V–I · גרסה 1: אותו מבנה על ה־V, ה־I צעד למעלה', SO_WHAT.map((c) => P(c, 'sowhat1')));
  add('Quartal (So What) ii–V–I · variation 2: open V9, the I as maj13♯11', 'קוורטלי (So What) ii–V–I · גרסה 2: V9 פתוח, ה־I כ־maj13♯11', SO_WHAT.map((c) => P(c, 'sowhat2')));
  // The Kenny Barron voicing (barronOffsets): every m7 round the circle of fifths, then on the ii (and vi) of the
  // ii–V–I and the turnaround, the V in two hands, the I as the major variant (maj7♯11).
  add('Kenny Barron voicing on every minor 7th', 'הווייסינג של קני בארון על כל אקורד m7', [{ family: fam, kind: chartKind('set:m7-cycle', 'barron', 'whole'), hands: 'L', swing: true, tempo: 60 }]);
  add('Kenny Barron voicing · ii–V–I with the Barron on the ii', 'הווייסינג של קני בארון · ii–V–I עם בארון על ה־ii', SO_WHAT.map((c) => P(c, 'barron')));
  // AUDIT-KEY-SESSION-FLOW #5 (owner 2026-11-29: "first any ii–V–I, then inversions, then slash chords"): the plain
  // entry of the key session's harmony flow (keyIndex CAD_FLOW) - root-position triads, then root-position 7th chords,
  // then both in inversions led smoothly - before the voicings above (shells, guide tones, rootless A / B …). Appended,
  // so the level ids above stay as they are; the major and the minor form side by side (the row filter keeps one).
  const S = (set: string, v: ChartVoicing, minor = false): SpecTemplate => ({ family: fam, kind: chartKind(`set:${set}`, v, 'whole'), hands: 'L', tempo: 60, ...(minor ? { minor: true } : {}) });
  add('ii–V–I with triads, root position', 'ii–V–I במשולשים, מצב יסודי', [S('iivi-triads', 'root'), S('iivi-m-triads', 'root', true)], [60, 100]);
  add('ii7–V7–Imaj7, root position', 'ii7–V7–IΔ7, מצב יסודי', [S('iivi-sevenths', 'root'), S('iivi-m-sevenths', 'root', true)], [60, 100]);
  add('ii–V–I in inversions, smooth voice leading: triads, then 7th chords', 'ii–V–I בהיפוכים, הובלת קולות חלקה: משולשים, ואז ספטאקורדים', [S('iivi-triads', 'inv'), S('iivi-sevenths', 'inv'), S('iivi-m-triads', 'inv', true), S('iivi-m-sevenths', 'inv', true)], [60, 100]);
  // Canon wave 4 (owner 2026-12-07; chartDrills.ts wave4Sets): harmony in the key, each approach to every diatonic degree
  // (I, ii, iii, IV, V, vi) on the major rows and to i on the minor rows, in shells, rootless A / B and the owner's two
  // hands — planned over the whole chart (voiceAll; A / B alternate on 4th motion). Appended (k-cadlib-30 … 41). The V7
  // levels' minor rows also take V7/iv, V7/III and V7/VI (owner 2026-12-08; new item ids, appended after V7 → i).
  const W4: Record<Wave4Kind, T2> = {
    v: t('Secondary dominants V7–x to every degree', 'דומיננטות משניות V7 אל כל דרגה'),
    iiv: t('ii–V to every degree (iiø7 into minor, iim7 into major)', 'ii–V אל כל דרגה (ii חצי־מוקטן אל מינור, ii מינורי אל מז׳ור)'),
    tt: t('The tritone ii–V (♭vi–♭II7) to every degree', 'ה־ii–V של תחליף הטריטון (♭vi–♭II7) אל כל דרגה'),
    bd: t('The backdoor iv7–♭VII7 to every degree', 'הדלת האחורית iv7–♭VII7 אל כל דרגה'),
  };
  for (const w of WAVE4_KINDS)
    for (const v of ['shell', 'rootless', 'two'] as const) {
      const [cv, r, nm] = V[v];
      const specs = [...WAVE4_DEGREES.map((d) => S(`w4-${w}-${d}`, cv)), S(`w4m-${w}-i`, cv, true), ...(w === 'v' ? WAVE4_MINOR_V.map((d) => S(`w4m-v-${d}`, cv, true)) : [])].map((x) => ({ ...x, kind: chartKind(x.kind.split('~')[1], cv, r), swing: true }));
      add(`${W4[w].en} · ${nm.en}`, `${W4[w].he} · ${nm.he}`, specs, [60, 110]);
    }
  // SPEC-LH-FOUNDATIONS §4.1 H5 (append only, k-cadlib-42): drop 2 written first — ii–V–I in major and minor, whole notes
  // (the first two items of k-cadlib-10), then in the Charleston — before k-souljazz-4 (drop 2 with altered tensions, LH)
  const ii = cadenceById('ii-v-i')!;
  const mii = cadenceById('m-ii-v-i')!;
  add('Drop 2 · ii–V–I, then in the Charleston', 'דרופ 2 · ii–V–I, ואז בצ׳רלסטון', [P(ii, 'drop2'), P(mii, 'drop2'), P(ii, 'drop2', 'charleston')]);
  return { id: fam, title: t('Cadence charts', 'דפי קדנצות'), levels };
}

// ───────────────────────────── guitar ─────────────────────────────

type P = { s: number; f: number };
const G_VOICING: Record<string, T2> = {
  shell: t('shells, root on 6 or 5', 'שלדים, שורש על מיתר 6 או 5'),
  drop2: t('drop 2 on strings 4–1 / 5–2', 'דרופ 2 על מיתרים 4–1 / 5–2'),
  drop3: t('drop 3 on strings 6-4-3-2 / 5-3-2-1', 'דרופ 3 על מיתרים 6-4-3-2 / 5-3-2-1'),
  rootless: t('rootless: 3rd, 7th and the colour tones', 'בלי שורש: טרצה, ספטימה וצלילי הצבע'),
  // AUDIT-KEY-SESSION-FLOW #5 on the guitar: the plain forms before the shells
  triad: t('triads in root position on strings 4-3-2 / 3-2-1', 'משולשים במצב יסודי על מיתרים 4-3-2 / 3-2-1'),
  grip: t('root-position grips: root on 6 (6-4-3-2) or on 5 (5-4-3-2)', 'אחיזות במצב יסודי: שורש על מיתר 6 (6-4-3-2) או 5 (5-4-3-2)'),
  'triad-inv': t('triads in inversions on strings 4-3-2 / 3-2-1, voice-led', 'משולשים בהיפוכים על מיתרים 4-3-2 / 3-2-1, בהובלת קולות'),
  'drop2-inv': t('drop 2 inversions on strings 4–1, voice-led', 'היפוכי דרופ 2 על מיתרים 4–1, בהובלת קולות'),
};
/** The string sets of the plain forms: close triads on adjacent strings; the root-position 7th grips; drop 2 on the top four. */
export const G_TRIAD_SETS = [[4, 3, 2], [3, 2, 1]];
export const G_GRIP_SETS = [[6, 4, 3, 2], [5, 4, 3, 2]];
export const G_DROP2_INV_SETS = [[4, 3, 2, 1]];
/** Every placement of the pitch classes on the string sets (low → high, rising, each class once, a span of 4 frets). */
export function placements(tu: Tuning, pcs: number[], sets: number[][], shape: (ms: number[]) => boolean): P[][] {
  const want = new Set(pcs.map((p) => mod(p, 12)));
  const out: P[][] = [];
  for (const strings of sets) {
    const per = strings.map((s) => {
      const fs: number[] = [];
      for (let f = 1; f <= 14; f++) if (want.has(mod(noteAt(tu, s, f), 12))) fs.push(f);
      return fs;
    });
    // (a placement is pruned as it grows: a string's note must lie above the one before and the frets stay within a span of 4;
    // the order of the placements that remain is the search's order, as before)
    const acc: P[] = [];
    const ms: number[] = [];
    const rec = (i: number, lo: number, hi: number) => {
      if (i === strings.length) {
        if (new Set(ms.map((m) => mod(m, 12))).size !== want.size) return;
        if (!shape(ms.slice())) return;
        out.push(acc.slice());
        return;
      }
      for (const f of per[i]) {
        const m = noteAt(tu, strings[i], f);
        if (i > 0 && !(m > ms[i - 1])) continue;
        const l = Math.min(lo, f);
        const h = Math.max(hi, f);
        if (h - l > 4) continue;
        acc[i] = { s: strings[i], f };
        ms[i] = m;
        rec(i + 1, l, h);
      }
    };
    rec(0, Infinity, -Infinity);
  }
  return out;
}
/** The candidate voicings of one chord in a guitar voicing type. */
export function guitarCands(tu: Tuning, c: ChartChordEv, v: string): P[][] {
  const R = roles(c);
  // A 9sus4 is voiced R-4-♭7-9 (the 9th in place of the 5th), so it differs from the plain 7sus4; every other chord
  // takes the piano's 4-note form (fourTones: a 7♭9 is 3-5-♭7-♭9, never without its ♭9).
  const four = (R.third === 5 && c.iv.includes(14) ? [0, 5, R.seventh, 14] : fourTones(c)).map((x) => c.root + x);
  // drop 2 / drop 3 as close position with one voice dropped an octave (the second / the third from the top)
  const isDrop2 = (ms: number[]) => ms[0] + 12 > ms[2] && ms[0] + 12 < ms[3] && ms[3] - ms[1] < 12;
  const isDrop3 = (ms: number[]) => ms[0] + 12 > ms[1] && ms[0] + 12 < ms[2] && ms[3] - ms[1] < 12;
  const rootLow = (ms: number[]) => mod(ms[0] - c.root, 12) === 0;
  // a triad chord's own three tones (a triad stays a triad), closed within an octave
  const triad = [...new Set(c.iv.filter((x) => x < 12))].map((x) => c.root + x);
  const close3 = (ms: number[]) => ms[2] - ms[0] < 12;
  switch (v) {
    // AUDIT-KEY-SESSION-FLOW #5: the plain ii–V–I on the neck - close triads in root position, the standard root-position
    // 7th grips (root on 6 = drop 3 R-7-3-5, root on 5 = drop 2 R-5-7-3), then the triads in every inversion and drop 2
    // in every inversion on one string set, voice-led
    case 'triad':
      return placements(tu, triad, G_TRIAD_SETS, (ms) => rootLow(ms) && close3(ms));
    case 'triad-inv':
      return placements(tu, triad, G_TRIAD_SETS, close3);
    case 'grip':
      return [...placements(tu, four, [G_GRIP_SETS[0]], (ms) => rootLow(ms) && isDrop3(ms)), ...placements(tu, four, [G_GRIP_SETS[1]], (ms) => rootLow(ms) && isDrop2(ms))];
    case 'drop2-inv':
      return placements(tu, four, G_DROP2_INV_SETS, isDrop2);
    case 'shell':
      return placements(tu, [c.root, c.root + R.third, c.root + R.seventh], [[6, 4, 3], [5, 4, 3]], (ms) => mod(ms[0] - c.root, 12) === 0);
    case 'drop2':
      // Raising the lowest note an octave gives close position with it second from the top.
      return placements(tu, four, [[4, 3, 2, 1], [5, 4, 3, 2]], isDrop2);
    case 'drop3':
      // Raising the lowest note an octave gives close position with it third from the top.
      return placements(tu, four, [[6, 4, 3, 2], [5, 3, 2, 1]], isDrop3);
    default:
      // Rootless: 3rd, 5th (13th on a dominant, ♭13 on an altered one), 7th and 9th, close or drop-2 spread (a 10th
      // and a half at most, as a diminished 7th's drop-2 grip needs).
      return placements(tu, [R.third, R.color, R.seventh, R.ninth].map((x) => c.root + x), [[5, 4, 3, 2], [4, 3, 2, 1]], (ms) => ms[3] - ms[0] <= 17);
  }
}
/** Voice-led: the first chord near fret 5, each next one with the least movement (and near the last position). */
export function lead(tu: Tuning, cands: P[][], prev: P[] | null): P[] | null {
  if (!cands.length) return null;
  const low = (v: P[]) => Math.min(...v.map((p) => p.f));
  if (!prev) return cands.reduce((a, b) => (Math.abs(low(b) - 5) < Math.abs(low(a) - 5) ? b : a));
  const pm = prev.map((p) => noteAt(tu, p.s, p.f));
  const cost = (v: P[]) => v.reduce((a, p) => a + Math.min(...pm.map((m) => Math.abs(noteAt(tu, p.s, p.f) - m))), 0) + 0.5 * Math.abs(low(v) - low(prev));
  return cands.reduce((a, b) => (cost(b) < cost(a) ? b : a));
}

/**
 * A whole cadence voice-led at once (owner 2026-12-07, minimal motion): the smoothest path through every chord's grips
 * — the voices matched in pitch order, a voice leaping a 4th or more costs extra, the bass (lowest string) moves freely,
 * the hand stays near its position. The first chord near fret 5, as lead().
 */
export function leadAll(tu: Tuning, cands: P[][][]): P[][] {
  // each grip's pitches (rising) and lowest fret, worked out once
  const info = cands.map((cs) => cs.map((v) => ({ ps: v.map((p) => noteAt(tu, p.s, p.f)).sort((a, b) => a - b), low: Math.min(...v.map((p) => p.f)) })));
  const step = (x: { ps: number[]; low: number }, y: { ps: number[]; low: number }) => {
    let t = 0.5 * Math.abs(x.low - y.low);
    if (x.ps.length !== y.ps.length) {
      for (const m of y.ps) t += Math.min(...x.ps.map((q) => Math.abs(q - m)));
      return t;
    }
    for (let i = 0; i < y.ps.length; i++) {
      const d = Math.abs(y.ps[i] - x.ps[i]);
      t += i === 0 ? 0.3 * d : d + (d >= 5 ? 40 : 0);
    }
    return t;
  };
  let cost = info[0].map((v) => Math.abs(v.low - 5));
  const back: number[][] = [];
  for (let i = 1; i < cands.length; i++) {
    const prev = info[i - 1];
    const row = info[i].map((v) => {
      let j = 0;
      let c = Infinity;
      for (let q = 0; q < prev.length; q++) {
        const x = cost[q] + step(prev[q], v);
        if (x < c) {
          c = x;
          j = q;
        }
      }
      return { c, j };
    });
    back.push(row.map((r) => r.j));
    cost = row.map((r) => r.c);
  }
  let k = cost.indexOf(Math.min(...cost));
  const out: P[][] = [];
  for (let i = cands.length - 1; i >= 0; i--) {
    out.unshift(cands[i][k]);
    if (i > 0) k = back[i - 1][k];
  }
  return out;
}

/** "cad~set:<id>~<voicing>" (the guitar's plain ii–V–I, AUDIT-KEY-SESSION-FLOW #5): a practice chart of CHART_SETS, moved to the key. */
function guitarSetChart(kind: string, key: number): { ch: ReturnType<typeof chartIn>; title: T2; bpm: number; v: string } | null {
  const [, id, v] = kind.split('~');
  if (!id?.startsWith('set:')) return null;
  const ref = CHART_SETS[id.slice(4)];
  if (!ref) throw new Error(`Unknown chart set: ${kind}`);
  const tonic = moved(ref.home ?? { key: 0 }, key);
  const text = transposeTextIn(ref.text, key, tonic);
  return { ch: { text, bars: text.split('|').map((b) => b.trim()), chords: parseChart(text).chords, tonic }, title: ref.title, bpm: ref.bpm, v };
}

export function generateGuitarCadence(s: DrillSpec, tu: Tuning): Drill {
  const key = mod(s.key, 12);
  const set = guitarSetChart(s.kind, key);
  if (set) return generateGuitarPlain(s, tu, set);
  const { c, v } = parseKind(s.kind);
  const ch = chartIn(c, key);
  const evs: Ev[] = [];
  const cands = ch.chords.map((x) => {
    const cs = guitarCands(tu, x, v);
    const out = cs.length ? cs : guitarCands(tu, x, 'shell');
    if (!out.length) throw new Error(`No ${v} voicing for ${x.sym}`);
    return out;
  });
  const path = leadAll(tu, cands);
  for (const [i, x] of ch.chords.entries()) {
    const voiced = path[i];
    evs.push({ beat: x.bar * 4 + x.at, dur: x.beats, notes: voiced.map((p): GN => ({ ...p, tech: 'strum-down', stroke: 'D' })) });
  }
  const nm = nameInKey(cadenceTitle(c), ch.tonic);
  const vn = G_VOICING[v] ?? G_VOICING.shell;
  const d = finish(s, tu, evs, { title: t(`${nm.en} · ${vn.en}`, `${nm.he} · ${vn.he}`), bpm: Math.max(50, writtenStartBpm(c.bpm, 0.45)), evenness: false, keySig: SIG[ch.tonic.minor ? mod(ch.tonic.key + 3, 12) : ch.tonic.key] });
  return { ...d, tonic: ch.tonic, chart: ch.bars, drums: { groove: 'swing' }, band: { style: 'swing', bass: true } };
}

/**
 * The plain forms' voicings, chord by chord (no fallback to another form: a chord the form can't voice is a catalogue
 * error). Root position (triads, 7th grips) stays in one position, the string sets alternating as the roots move (the
 * classic Dm7 x5756x · G7 3x343x · Cmaj7 x3545x); the first chord near the 5th fret. The inversions stay on one string
 * set for the whole chart (the one that moves least), each chord the inversion nearest the one before (lead).
 */
export function plainVoicings(tu: Tuning, chords: ChartChordEv[], v: string): P[][] {
  const cands = chords.map((x) => {
    const cs = guitarCands(tu, x, v);
    if (!cs.length) throw new Error(`No ${v} voicing for ${x.sym}`);
    return cs;
  });
  const low = (x: P[]) => Math.min(...x.map((p) => p.f));
  const mean = (x: P[]) => x.reduce((a, p) => a + p.f, 0) / x.length;
  const motion = (a: P[], b: P[]) => {
    const am = a.map((p) => noteAt(tu, p.s, p.f));
    return b.reduce((acc, p) => acc + Math.min(...am.map((m) => Math.abs(noteAt(tu, p.s, p.f) - m))), 0);
  };
  const first = (cs: P[][]) => cs.reduce((a, b) => {
    const cost = (x: P[]) => Math.abs(low(x) - 5) + 0.01 * low(x);
    return cost(b) < cost(a) ? b : a;
  });
  // (each later chord also pulled toward the first chord's position, so a repeated bar takes the same voicing and the
  // chart doesn't climb the neck)
  if (v === 'triad' || v === 'grip') {
    const out: P[][] = [];
    for (const cs of cands) {
      const prev = out.at(-1);
      if (!prev) { out.push(first(cs)); continue; }
      const cost = (x: P[]) => Math.abs(mean(x) - mean(prev)) + 0.5 * Math.abs(mean(x) - mean(out[0])) + 0.1 * motion(prev, x);
      out.push(cs.reduce((a, b) => (cost(b) < cost(a) ? b : a)));
    }
    return out;
  }
  // voice leading proper: the voices low to high, each to its own next note (the sum of the semitones moved)
  const pitches = (x: P[]) => x.map((p) => noteAt(tu, p.s, p.f)).sort((a, b) => a - b);
  const vl = (a: P[], b: P[]) => {
    const pa = pitches(a);
    return pitches(b).reduce((acc, m, i) => acc + Math.abs(m - pa[i]), 0);
  };
  const sets = [...new Set(cands.flat().map((x) => x.map((p) => p.s).join('-')))];
  let best: { out: P[][]; score: number } | null = null;
  for (const key of sets) {
    const out: P[][] = [];
    let score = 0;
    for (const cs of cands) {
      const on = cs.filter((x) => x.map((p) => p.s).join('-') === key);
      if (!on.length) { score = Infinity; break; }
      const prev = out.at(-1);
      if (!prev) { const f = first(on); score += Math.abs(low(f) - 5); out.push(f); continue; }
      const cost = (x: P[]) => vl(prev, x) + Math.abs(mean(x) - mean(out[0]));
      const pick = on.reduce((a, b) => (cost(b) < cost(a) ? b : a));
      score += cost(pick);
      out.push(pick);
    }
    if (score < (best?.score ?? Infinity)) best = { out, score };
  }
  if (!best) throw new Error(`No ${v} voicing on one string set`);
  return best.out;
}

/** The plain ii–V–I on the neck: one voicing a chord, voice-led, played straight (no swing): the player comps, the band's bass and drums play. */
function generateGuitarPlain(s: DrillSpec, tu: Tuning, set: NonNullable<ReturnType<typeof guitarSetChart>>): Drill {
  const { ch, v } = set;
  const voicings = plainVoicings(tu, ch.chords, v);
  const evs: Ev[] = ch.chords.map((x, i) => ({ beat: x.bar * 4 + x.at, dur: x.beats, notes: voicings[i].map((p): GN => ({ ...p, tech: 'strum-down', stroke: 'D' })) }));
  const nm = nameInKey(set.title, ch.tonic);
  const vn = G_VOICING[v] ?? G_VOICING.triad;
  const d = finish(s, tu, evs, { title: t(`${nm.en} · ${vn.en}`, `${nm.he} · ${vn.he}`), bpm: Math.max(50, writtenStartBpm(set.bpm, 0.6)), evenness: false, keySig: SIG[ch.tonic.minor ? mod(ch.tonic.key + 3, 12) : ch.tonic.key] });
  return { ...d, tonic: ch.tonic, chart: ch.bars, band: { style: 'pop', bass: true, comp: false } };
}

/** g-cadlib: the library comped on the neck (the jazz add-on). */
export function guitarCadenceFamily(): GuitarFamilyDef {
  const fam: FamilyId = 'g-cadlib';
  const levels: GuitarLevelDef[] = [];
  const tempo: [number, number] = [60, 120];
  const add = (v: string, gs: ('core' | 'sub' | 'form')[], grade: number) => {
    const gName = gs.length === 1 ? G_NAME[gs[0]] : t(gs.map((g) => G_NAME[g].en).join(' and '), gs.map((g) => G_NAME[g].he).join(' ו'));
    const vn = G_VOICING[v];
    const n = levels.length + 1;
    levels.push({
      id: `${fam}-${n}`,
      level: n,
      title: t(`${vn.en[0].toUpperCase()}${vn.en.slice(1)} · ${gName.en}`, `${vn.he} · ${gName.he}`),
      // Every chart, in shells too (owner 2026-11-21: a shell that can't tell a m7♭5 from a m7, or a 9sus4 from a
      // 7sus4, is fine).
      specs: of(gs).map((c): SpecTemplate => ({ family: fam, kind: `cad~${c.id}~${v}`, hands: 'R', instrument: 'guitar', swing: true, tempo: tempo[0] })),
      keys: CADLIB_KEYS,
      tempo,
      sub: 'one voicing a chord',
      grade,
    });
  };
  add('shell', ['core'], 6);
  add('shell', ['sub'], 7);
  add('shell', ['form'], 7);
  add('drop2', ['core'], 7);
  add('drop2', ['sub'], 7);
  add('drop2', ['form'], 8);
  add('drop3', ['core'], 8);
  add('drop3', ['sub', 'form'], 8);
  add('rootless', ['core'], 8);
  add('rootless', ['sub', 'form'], 9);
  // AUDIT-KEY-SESSION-FLOW #5 on the guitar (owner 2026-11-29, as k-cadlib 27–29 on the piano): the plain ii–V–I before
  // the shells - close triads in root position, then the root-position 7th grips, then both in inversions, voice-led on
  // one string set. Appended (the level ids above stay); the major and the minor form side by side (the row filter keeps
  // one); placed before the shells by grade (cadencePlacement.ts) and gated one after another in the key session
  // (keyIndex cadPrereqOf).
  const plain = (en: string, he: string, specs: [string, string, boolean?][], grade: number) => {
    const n = levels.length + 1;
    const tp: [number, number] = [50, 100];
    levels.push({
      id: `${fam}-${n}`,
      level: n,
      title: t(en, he),
      specs: specs.map(([set, v, minor]): SpecTemplate => ({ family: fam, kind: `cad~set:${set}~${v}`, hands: 'R', instrument: 'guitar', tempo: tp[0], ...(minor ? { minor: true } : {}) })),
      keys: CADLIB_KEYS,
      tempo: tp,
      sub: 'one voicing a chord',
      grade,
    });
  };
  plain('ii–V–I with triads, root position', 'ii–V–I במשולשים, מצב יסודי', [['iivi-triads', 'triad'], ['iivi-m-triads', 'triad', true]], 4);
  plain('ii7–V7–Imaj7, root-position grips', 'ii7–V7–IΔ7, אחיזות במצב יסודי', [['iivi-sevenths', 'grip'], ['iivi-m-sevenths', 'grip', true]], 4);
  plain('ii–V–I in inversions, smooth voice leading: triads, then drop 2', 'ii–V–I בהיפוכים, הובלת קולות חלקה: משולשים, ואז דרופ 2', [['iivi-triads', 'triad-inv'], ['iivi-sevenths', 'drop2-inv'], ['iivi-m-triads', 'triad-inv', true], ['iivi-m-sevenths', 'drop2-inv', true]], 5);
  return { id: fam, title: t('Cadence charts on the neck', 'דפי קדנצות על הצוואר'), genres: ['jazz'], instruments: ['guitar'], levels };
}

// ───────────────────────────── bass ─────────────────────────────

const B_MODE: Record<string, T2> = {
  approach: t('walking with approach notes', 'בס מהלך עם צלילי גישה'),
  walk: t('free walking', 'בס מהלך חופשי'),
  pedal: t('the pedal in half notes', 'הפדל בחצאים'),
};

/** Root, 3rd, 5th on the beats of a chord; on the beat before the next chord a half step into its root. */
function approachLine(tu: Tuning, chords: ChartChordEv[]): BN[] {
  const out: BN[] = [];
  let last = 0;
  chords.forEach((c, i) => {
    const R = roles(c);
    const root = rootOf(tu, c.bass);
    const nx = chords[i + 1];
    const b0 = c.bar * 4 + c.at;
    for (let k = 0; k < c.beats; k++) {
      let p: number;
      if (k === 0) p = root;
      else if (nx && k === c.beats - 1) {
        const tgt = rootOf(tu, nx.bass);
        const mv = mod(nx.bass - c.bass, 12);
        const up = mv === 5 || mv === 1 || mv === 11;
        // A two-beat chord moving up a 4th (ii → V, V → I) or by a half step (tritone subs, chromatic dominants) walks
        // through its own 3rd (3 → 7 of a ii–V, the leading tone of a V; on a m7♭5 its ♭5, the half step into the next
        // root; a chromatic approach there would only repeat the roots); otherwise a half step into the next root — from below, unless the line is above it, the
        // half step below is off the neck, or it would repeat the note before.
        if (c.beats === 2 && up) p = root + ((R.third === 3 && R.fifth === 6) || R.seventh === 11 ? R.fifth : R.third); // maj7: its 5th, a step above the next root
        else {
          p = last > tgt || tgt - 1 < lowest(tu) ? tgt + 1 : tgt - 1;
          if (p === last) p = p === tgt + 1 ? (tgt - 1 < lowest(tu) ? tgt + 1 : tgt - 1) : tgt + 1;
        }
      } else p = root + [R.third === 5 && c.iv.includes(14) ? 14 : R.third, R.fifth, R.seventh][Math.min(2, k - 1)]; // a 9sus4 walks through its 9th
      last = p;
      out.push({ b: b0 + k, d: 1, p, ct: k === 0 });
    }
  });
  return out;
}

/** The note that names a chord's quality: a minor chord's 3rd (its ♭5 when half-diminished or diminished), a major or sus chord's 7th. */
const tagOf = (c: ChartChordEv): number => {
  const R = roles(c);
  return mod(c.root + (R.third === 3 ? (R.fifth === 6 ? R.fifth : R.third) : R.seventh), 12);
};
/**
 * Every chord of a free walking line sounds its quality note at least once (else a m7 and a maj7 chart can walk the same
 * line): when it doesn't, the chord's second beat takes it, in the octave nearest the note before — unless that would
 * repeat a neighbour.
 */
function withTags(tu: Tuning, line: BN[], chords: ChartChordEv[]): BN[] {
  const out = line.map((n) => ({ ...n }));
  for (const c of chords) {
    const b0 = c.bar * 4 + c.at;
    const tag = tagOf(c);
    const inside = out.filter((n) => n.b >= b0 - 1e-6 && n.b < b0 + c.beats - 1e-6);
    if (c.beats < 2 || inside.some((n) => mod(n.p, 12) === tag)) continue;
    const i = out.findIndex((n) => Math.abs(n.b - (b0 + 1)) < 1e-6);
    if (i <= 0) continue;
    const prev = out[i - 1].p;
    const next = out[i + 1]?.p;
    const base = rootOf(tu, tag);
    const p = [base, base + 12, base + 24].filter((x) => x <= 55).reduce((a, x) => (Math.abs(x - prev) < Math.abs(a - prev) ? x : a), base);
    if (mod(p, 12) === mod(prev, 12) || (next !== undefined && mod(p, 12) === mod(next, 12))) continue;
    out[i] = { ...out[i], p };
  }
  return out;
}

export function generateBassCadence(s: DrillSpec, tu: Tuning): Drill {
  const { c, v } = parseKind(s.kind);
  const key = mod(s.key, 12);
  const ch = chartIn(c, key);
  const pedal = v === 'pedal';
  const rules = rulesFromText(ch.text, pedal ? 'chordTones' : 'walk');
  let line: BN[];
  if (pedal) line = ch.chords.flatMap((x) => Array.from({ length: Math.max(1, Math.round(x.beats / 2)) }, (_, k): BN => ({ b: x.bar * 4 + x.at + k * 2, d: Math.min(2, x.beats), p: rootOf(tu, x.bass), ct: true })));
  else if (v === 'walk') {
    // The band's walker, kept to the walking rules; of a few seeds the one with the fewest repeated notes and the most
    // 3rds (the note that tells a m7 from a maj7 or a 7).
    const chordAt = (beat: number) => ch.chords.reduce((cur, x) => (x.bar * 4 + x.at <= beat + 1e-6 ? x : cur), ch.chords[0]);
    const score = (l: BN[]) =>
      2 * l.filter((n, i) => i > 0 && mod(n.p, 12) === mod(l[i - 1].p, 12)).length -
      l.filter((n) => { const x = chordAt(n.b); return mod(n.p - x.root, 12) === roles(x).third; }).length;
    const lines = [0, 10, 20, 30].map((o) => ruleSafe((k) => refWalk(tu, ch.text, `b-cadlib:${c.id}:${key}:${o + k}`, false), rules, 4));
    line = withTags(tu, lines.reduce((a, b) => (score(b) < score(a) ? b : a)), ch.chords);
  }
  else line = approachLine(tu, ch.chords);
  const nm = cadenceTitle(c);
  const mode = B_MODE[v] ?? B_MODE.approach;
  const d = drillOf({ ...s, tempo: s.tempo ?? 80 }, tu, alt(line), {
    en: `${nm.en} · ${mode.en}`,
    he: `${nm.he} · ${mode.he}`,
    keyName: keyLabel(ch.tonic),
    keySig: SIG[ch.tonic.minor ? mod(ch.tonic.key + 3, 12) : ch.tonic.key],
    chart: ch.bars,
    modes: ['symbol'],
    evenness: !pedal,
    bass: { rules },
    drums: { groove: 'swing' },
  });
  return { ...d, tonic: ch.tonic };
}

/** b-cadlib: walking lines over the library (the jazz track). */
export function bassCadenceFamily(): GuitarFamilyDef {
  const fam: FamilyId = 'b-cadlib';
  const levels: GuitarLevelDef[] = [];
  const tempo: [number, number] = [80, 160];
  const add = (v: string, gs: ('core' | 'sub' | 'form')[], extra: SpecTemplate[] = []) => {
    const gName = G_NAME[gs[0]];
    const mode = B_MODE[v];
    const n = levels.length + 1;
    levels.push({
      id: `${fam}-${n}`,
      level: n,
      title: t(`${mode.en[0].toUpperCase()}${mode.en.slice(1)} · ${gName.en}`, `${mode.he} · ${gName.he}`),
      specs: [...of(gs).map((c): SpecTemplate => ({ family: fam, kind: `cad~${c.id}~${v}`, hands: 'R', instrument: 'bass', perBeat: 1, swing: true, tempo: tempo[0] })), ...extra],
      keys: CADLIB_KEYS,
      tempo,
      sub: 'quarters',
    });
  };
  add('approach', ['core']);
  add('approach', ['sub']);
  add('walk', ['core']);
  add('approach', ['form']);
  add('walk', ['sub']);
  add('walk', ['form'], [{ family: fam, kind: 'cad~dom-pedal~pedal', hands: 'R', instrument: 'bass', perBeat: 0.5, swing: true, tempo: tempo[0] }]);
  return { id: fam, title: t('Cadence charts on the bass', 'דפי קדנצות בבס'), genres: ['all'], instruments: ['bass'], levels };
}
