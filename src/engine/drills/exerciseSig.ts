// The exercise signature (docs/SPEC-EXERCISE-GLYPHS.md; AUDIT-UNIFY-FINAL W12): the 2–4 glyphs that say what to play —
// TYPE · HANDS + MOTION · VARIATION · RANGE — as data on every drill (Drill.sig). ONE writer (withSig, called by generate()
// and the builders that make a drill without it); every surface reads the field (ui/kit ExerciseSignature). Never read
// from a title: the rows below key on the spec's own fields (family, kind, option), on the goal's rule cards and on the
// notes (which hands play, and whether they move together or apart). A new family adds a row here; a new course adds its
// glyphs to design/exercise-glyphs and its rows here.
import { handsServed } from './handsServed';
import type { Drill, DrillSpec } from './types';
import type { EXERCISE_GLYPHS } from '../registry/exerciseGlyphs.gen';
import { isKitFamily, specOnNeck } from '../registry/owner';

export type GlyphId = keyof typeof EXERCISE_GLYPHS;
type TypeId = Extract<GlyphId, `type-${string}`>;
type HandsId = Extract<GlyphId, `hand-${string}` | `motion-${string}`>;
type VarId = Extract<GlyphId, `var-${string}`>;
type RangeId = Extract<GlyphId, `range-${string}`>;

export interface ExerciseSig {
  type: TypeId;
  /** Absent only off the piano (a guitarist has no hand to choose: those courses' own glyphs come with their pass). */
  hands?: HandsId;
  /** Every variation that applies, in the shown order (the spec's §3: what changes the notes, then the touch, then the feel). */
  vars?: VarId[];
  range?: RangeId;
  /** The formula pattern alone: the hands go parallel, then contrary, in one take. */
  also?: HandsId;
}

/** §3 the order a drill's variations are shown in; the first one always has a place, the second when the range is free. */
export const VAR_ORDER: readonly VarId[] = ['var-enclosure', 'var-approach', 'var-inversion', 'var-rootless', 'var-shells', 'var-drop2', 'var-drop3', 'var-two-hand', 'var-guide', 'var-route', 'var-staccato', 'var-legato', 'var-untimed', 'var-swing', 'var-band'];

/** The glyphs shown, in reading order, four at most: type, hands, the first variation, then the range or a second variation. */
export function sigGlyphs(s: ExerciseSig): GlyphId[] {
  const vars = s.vars ?? [];
  return [s.type, s.hands, s.also, vars[0], s.range, vars[1]].filter((x): x is Exclude<typeof x, undefined> => !!x).slice(0, 4);
}

/**
 * What this take adds to its item (§3.5: a take-level variation takes the variation's place for the take): free time, a
 * voicing route, another register, the touch or the feel it varies. The item's own signature is unchanged.
 */
export function takeSig(s: ExerciseSig, t: { untimed?: boolean; route?: boolean; register?: 'up' | 'down'; staccato?: boolean; swing?: boolean }): ExerciseSig {
  const own = s.vars ?? [];
  const lead: VarId[] = [...(t.route ? ['var-route' as const] : []), ...(t.untimed ? ['var-untimed' as const] : []), ...(t.staccato ? ['var-staccato' as const] : []), ...(t.swing ? ['var-swing' as const] : [])];
  return { ...s, ...(lead.length ? { vars: [...lead, ...own.filter((v) => !lead.includes(v))] } : {}), ...(t.register ? { range: `range-reg-${t.register}` as RangeId } : {}) };
}

// ───────────────────────────── the rows ─────────────────────────────

interface Row {
  /** The spec's kind (absent: every kind of the family). */
  k?: RegExp;
  /** The spec's option (absent option = 0). */
  op?: (o: number) => boolean;
  type?: TypeId;
  vars?: VarId[];
  /** Only the item's hands-together form (its voicing spread over the two hands). */
  rl?: true;
  /** Both hands play it although its notes are written for one (the player's own hand is free, a voicing over both hands). */
  both?: true;
}
const r = (k: RegExp | undefined, type?: TypeId, vars?: VarId[], more: Partial<Row> = {}): Row => ({ ...(k ? { k } : {}), ...(type ? { type } : {}), ...(vars ? { vars } : {}), ...more });
const is = (...os: number[]) => (o: number) => os.includes(o);

/**
 * The first row with a type names it (a family's last row is its default); the variations of every matching row add up.
 * Families that share a kind (`clh:`, `chart~`, `hm-`) meet the shared rows first.
 */
const FAMILIES: Record<string, Row[]> = {
  // ── technique
  'k-first': [r(/^kf-(pos|piece)$/, 'type-melody'), r(/^kf-read$/, 'type-reading'), r(/^kf-block$/, 'type-chord'), r(/^kf-pop$/, 'type-comping'), r(undefined, 'type-finger')],
  scales: [r(undefined, 'type-scale')],
  arpeggios: [r(/^blocked/, 'type-chord', ['var-inversion']), r(/^broken-7$/, undefined, ['var-inversion']), r(/^broken-alt$/, undefined, ['var-inversion'], { op: is(0) }), r(/^arp-(triad|dom7|dim7|maj7|m7|hd7)$/, undefined, ['var-inversion'], { op: (o) => o > 0 }), r(undefined, 'type-arpeggio')],
  fingers: [r(/^scale$/, 'type-scale'), r(/^arp-/, 'type-arpeggio'), r(/^rep-chords$/, 'type-chord'), r(/^tremolo$/, 'type-chord', undefined, { op: is(1) }), r(/^tremolo$/, 'type-double'), r(undefined, 'type-finger')],
  control: [r(/^(scale|scale-extremes|balance|balance-shape)$/, 'type-scale'), r(/^(voicing|balance-(top|block|locked))$/, 'type-chord'), r(/^(melody-|balance-piece$)/, 'type-melody'), r(/^balance-(over|walk)$/, 'type-line'), r(/^pedal$/, 'type-pedal'), r(/^reading$/, 'type-reading'), r(/^art-group$/, 'type-finger', ['var-legato'], { op: is(0) }), r(/^art-group$/, 'type-scale'), r(/^(five|balance-(held|moving|lh))$/, 'type-finger')],
  advanced: [r(/^polyrhythm/, 'type-rhythm'), r(/^leaps$/, 'type-lh-pattern', undefined, { op: is(0, 3) }), r(/^leaps$/, 'type-finger'), r(undefined, 'type-double')],
  'k-keyx': [r(/^kx-(waltz|stride)$/, 'type-lh-pattern'), r(/^kx-(canon|ost3?)$/, 'type-scale'), r(/^kx-leaphold$/, 'type-finger'), r(undefined, 'type-double')],
  'k-indep': [r(/^ind-poly$/, 'type-rhythm'), r(/^ind-ostinato$/, 'type-lh-pattern'), r(/^ind-walk$/, 'type-line'), r(undefined, 'type-finger')],
  'k-pedal': [r(undefined, 'type-pedal')],
  'k-modes': [r(undefined, 'type-scale')],
  'k-mmhm': [r(undefined, 'type-scale')],
  'k-switch': [r(undefined, 'type-scale')],
  // ── the scale of chords, voicings, progressions
  'k-sharm': [
    r(/^hl-(line|3b|3t)$/, 'type-scale'), r(/^hl-(ta|7a|c4)$/, 'type-arpeggio'), r(/^hl-d2$/, 'type-chord', ['var-drop2']), r(/^hl-d3$/, 'type-chord', ['var-drop3']),
    r(/^bw-.*-d2$/, 'type-chord', ['var-drop2']), r(/^sf-voice$/, 'type-progression', ['var-drop2'], { op: is(2) }), r(/^sf-line$/, 'type-line'), r(/^sf-comp$/, 'type-comping'), r(/^sf-minor$/, 'type-line', undefined, { op: is(1) }),
    r(/^v7-d2$/, 'type-chord', ['var-drop2'], { op: is(0, 1) }), r(/^v7-d2$/, 'type-chord', ['var-drop3'], { op: is(2, 3) }), r(/^sixth5$/, 'type-chord', ['var-drop2'], { op: is(1) }), r(/^vl-ladder$/, 'type-chord', ['var-shells']),
    r(/^(sf-voice|sf-minor|bw-(iivi|std)|mv-|tm-res|shell4|sub-tune)/, 'type-progression'), r(undefined, 'type-chord'),
  ],
  'k-sixdim': [r(/^sd-(iivi|form|passing|m6|dom)/, 'type-progression'), r(/^sd-inversions$/, undefined, ['var-inversion']), r(/^sd-spread$/, undefined, ['var-two-hand']), r(undefined, 'type-chord')],
  harris: [
    r(/^h1-/, 'type-scale'), r(/^h2-/, 'type-scale'), r(/^h[34]-/, 'type-arpeggio'), r(/^h6-/, 'type-line', ['var-enclosure'], { op: is(1) }), r(/^h6-/, 'type-line', ['var-approach'], { op: is(0) }),
    r(/^h(9|10)-/, 'type-chord', ['var-drop2'], { op: is(1) }), r(/^h(9|10)-/, 'type-chord', ['var-drop3'], { op: is(2) }), r(/^h(9|10)-/, 'type-chord'), r(/^h13-/, 'type-progression'), r(/^h16-/, 'type-line', ['var-approach']), r(/^h23-/, 'type-line', ['var-enclosure']), r(undefined, 'type-line'),
  ],
  voicings: [
    r(/^(shells|blues-shells|coltrane-v)$/, undefined, ['var-shells']), r(/^(rootless|tritone-sub)$/, undefined, ['var-rootless']), r(/^one-minute$/, undefined, ['var-shells'], { op: is(1) }), r(/^one-minute$/, undefined, ['var-rootless'], { op: is(0, 2) }),
    r(/^two-hand$/, undefined, ['var-two-hand']), r(/^drop2$/, undefined, ['var-drop2']), r(/^so-what$/, 'type-chord', undefined, { both: true }), r(/^comp$/, 'type-comping'), r(undefined, 'type-chord'),
  ],
  cadences: [r(/^cadence-inv$/, undefined, ['var-inversion']), r(undefined, 'type-progression')],
  'k-cadlib': [r(undefined, 'type-progression')],
  'k-vl': [r(/^vl-(triads|bass)$/, undefined, ['var-inversion'], { op: is(1, 2) }), r(/^vl-triads$/, undefined, ['var-inversion'], { op: is(4, 5) }), r(/^vl-(close7|cycle)$/, undefined, ['var-inversion'], { op: is(1) }), r(/^vl-guide$/, undefined, ['var-guide']), r(/^vl-drop2$/, undefined, ['var-drop2']), r(undefined, 'type-progression')],
  'k-keys': [r(/^km-line$/, 'type-line'), r(undefined, 'type-progression')],
  'k-reharm': [r(/^rh-approach$/, undefined, ['var-approach']), r(/^rh-planemel$/, undefined, ['var-drop2'], { op: is(0, 1) }), r(undefined, 'type-progression')],
  'k-rbr': [r(/^rb-plane$/, undefined, ['var-drop2'], { op: is(0, 1) }), r(undefined, 'type-progression', undefined, { both: true })],
  'k-ctone': [r(/^ct-(phrase|counter|free)$/, 'type-progression'), r(/^ct-drop2$/, undefined, ['var-drop2']), r(undefined, 'type-chord')],
  'k-mediant': [r(/^md-sev$/, undefined, ['var-drop2']), r(undefined, 'type-progression')],
  'k-dimcol': [r(undefined, undefined, ['var-drop2'], { rl: true }), r(undefined, 'type-chord')],
  'k-gospel': [r(/^gs-scale$/, 'type-scale'), r(/^gs-(68|band)$/, 'type-comping'), r(/^gs-rock$/, undefined, ['var-inversion']), r(undefined, 'type-progression')],
  'k-tpair': [r(/^tpk-(close|block|vlprog)$/, 'type-chord'), r(/^tpk-spread$/, 'type-chord', ['var-two-hand']), r(/^tpk-vlinv$/, 'type-chord', ['var-inversion']), r(/^tpk-comp$/, 'type-comping'), r(undefined, 'type-line')],
  'k-theory': [r(/^tp-(ust|domcol|cliche)$/, 'type-progression'), r(/^tp-pairs$/, 'type-chord', ['var-inversion']), r(undefined, 'type-line')],
  // ── comping and the left hand
  accomp: [r(/^(bossa|montuno)$/, 'type-comping'), r(/^walking$/, undefined, ['var-approach']), r(undefined, 'type-lh-pattern')],
  'k-lh': [r(/^lh-(bp3|bpalt|shA|shB|roll|sstride|strong)$/, undefined, ['var-shells']), r(/^lh-scomp$/, 'type-comping'), r(/^lh-six$/, 'type-chord'), r(undefined, 'type-lh-pattern')],
  'k-nola': [r(undefined, 'type-lh-pattern')],
  'k-comp': [r(/^cp-shell$/, undefined, ['var-shells']), r(/^cp-2hand$/, undefined, ['var-two-hand']), r(undefined, 'type-comping')],
  'k-souljazz': [r(/^sj-band$/, undefined, ['var-guide']), r(undefined, 'type-comping')],
  'k-organ': [r(/^org-ballad$/, 'type-progression'), r(/^org-legato$/, undefined, ['var-legato']), r(undefined, 'type-comping')],
  'k-pop': [r(/^kp-lead$/, 'type-melody'), r(undefined, 'type-comping')],
  'k-brazil': [r(/^(bz-lh|sb-surdo)$/, 'type-lh-pattern'), r(/^bz-f1$/, undefined, ['var-shells']), r(/^bz-f2$/, undefined, ['var-rootless']), r(undefined, 'type-comping')],
  'k-montuno': [r(/^bo-lh$/, 'type-lh-pattern'), r(undefined, 'type-comping')],
  // ── lines
  jazz: [r(/^guide-tones$/, 'type-progression', ['var-guide']), r(/^(scale|jscale)$/, 'type-scale'), r(/^ust$/, 'type-progression'), r(/^form-(thirds|guide)$/, 'type-line', ['var-guide']), r(/^form-arp$/, 'type-arpeggio'), r(/^locked$/, 'type-chord'), r(undefined, 'type-line')],
  'k-bebop': [r(/^bb-(251|minor|alt|blues|rhythm|standard)$/, undefined, ['var-approach']), r(/^bb-hands$/, undefined, ['var-shells']), r(/^bb-compsolo$/, undefined, ['var-rootless']), r(/^bb-trade$/, 'type-improvise'), r(undefined, 'type-line')],
  'k-harrisline': [r(/^hl-abc$/, 'type-scale', ['var-approach'], { op: is(2, 3) }), r(/^hl-(abc|chrom2?)$/, 'type-scale'), r(/^hl-imp-arps$/, 'type-arpeggio'), r(/^hl-upbeat$/, 'type-comping', ['var-shells']), r(/^hl-ands$/, undefined, ['var-guide']), r(undefined, 'type-line')],
  'k-keylick': [r(/^kl-1-/, undefined, ['var-approach']), r(/^kl-(2|3)/, undefined, ['var-enclosure']), r(undefined, 'type-line')],
  'k-vocab': [
    r(/^v-time$/, 'type-scale', undefined, { op: is(0) }), r(/^v-time$/, 'type-arpeggio', undefined, { op: is(1) }), r(/^v-time$/, 'type-comping', ['var-shells'], { op: is(5, 6, 7) }),
    r(/^v-lead$/, undefined, ['var-approach'], { op: is(0, 1, 2, 3, 4, 5, 6, 7, 14, 15) }), r(/^v-lead$/, undefined, ['var-enclosure'], { op: (o) => (o >= 8 && o <= 13) || o >= 16 }), r(undefined, 'type-line'),
  ],
  'k-ctx': [
    r(/^cx-bro$/, 'type-arpeggio', ['var-approach']), r(/^cx-bro-comp$/, undefined, ['var-rootless']), r(/^cx-backdoor$/, undefined, ['var-rootless'], { op: is(0) }), r(/^cx-backdoor$/, undefined, ['var-guide'], { op: is(1) }), r(/^cx-ballad$/, 'type-comping', ['var-shells'], { op: is(1) }),
    r(/^cx-(bro-comp|ballad|ending)$/, 'type-comping'), r(/^cx-(bro-all|tune|trane)$/, 'type-comping', undefined, { op: is(1) }), r(/^cx-backdoor$/, 'type-comping', undefined, { op: is(0) }), r(/^cx-intro$/, 'type-comping', undefined, { op: is(0, 2) }), r(undefined, 'type-line'),
  ],
  'k-phrase': [r(/^ph-appr$/, undefined, ['var-approach']), r(/^ph-encl$/, undefined, ['var-enclosure']), r(/^ph-bebop$/, 'type-scale'), r(undefined, 'type-line')],
  licks: [r(undefined, 'type-line')],
  // ── tunes
  'k-harm': [r(undefined, 'type-melody')],
  'k-tune': [
    r(/^tn-guide/, undefined, ['var-guide']), r(/^tn-shell/, undefined, ['var-shells']), r(/^tn-rootless/, undefined, ['var-rootless']), r(/^tn-drop2/, undefined, ['var-drop2']), r(/^em-appr/, undefined, ['var-approach']), r(/^em-encl/, undefined, ['var-enclosure']),
    r(/^tn-rhsolo/, 'type-improvise'), r(/^tn-(root|guide|shell|rootless|drop2|rh[1-9])/, 'type-progression'), r(undefined, 'type-melody'),
  ],
  'k-tex': [r(/^tx-(bp|shell|sstride)$/, undefined, ['var-shells']), r(undefined, 'type-melody')],
  'k-classic': [r(undefined, 'type-melody')],
  'k-gig': [r(/^gg-intro$/, 'type-comping', undefined, { op: is(0, 2, 3) }), r(/^gg-end$/, 'type-comping', undefined, { op: is(1, 3, 5) }), r(/^gg-(b10|brh|b2h)$/, 'type-comping'), r(/^gg-tune$/, 'type-melody', undefined, { op: is(0, 2, 5, 8, 10, 13) }), r(/^gg-tune$/, 'type-improvise', undefined, { op: is(3, 11) }), r(/^gg-tune$/, 'type-comping'), r(undefined, 'type-line')],
  // ── improvising, the ear, reading, time
  'k-solo': [r(/^sl-duo$/, undefined, ['var-shells'], { op: is(0, 1) }), r(/^sl-duo$/, undefined, ['var-rootless'], { op: is(2, 3) }), r(undefined, 'type-improvise')],
  'k-impro': [r(undefined, 'type-improvise', undefined, { both: true })],
  'k-istage': [r(undefined, 'type-improvise')],
  'k-ear': [r(/^prog-iivi$/, undefined, ['var-shells']), r(/^prog-rootless$/, undefined, ['var-rootless']), r(undefined, 'type-ear')],
  'k-read': [r(undefined, 'type-reading')],
  'k-rhythm': [r(undefined, 'type-rhythm')],
  'k-odd': [r(undefined, 'type-rhythm')],
  // ── guitar, bass, drums (their courses are paused: the shared glyphs only, from the family)
  'g-scales': [r(undefined, 'type-scale')], 'g-arps': [r(undefined, 'type-arpeggio')], 'g-chords': [r(undefined, 'type-chord')], 'g-rhythm': [r(undefined, 'type-comping')], 'g-reading': [r(undefined, 'type-reading')], 'g-impro': [r(undefined, 'type-improvise')], 'g-ear': [r(undefined, 'type-ear')], 'g-phrase': [r(undefined, 'type-line')], 'g-bebop': [r(undefined, 'type-line')], 'g-harrisline': [r(undefined, 'type-line')], 'g-meter': [r(undefined, 'type-rhythm')],
  'b-scale': [r(undefined, 'type-scale')], 'b-chord': [r(undefined, 'type-arpeggio')], 'b-walk': [r(undefined, 'type-line')], 'b-read': [r(undefined, 'type-reading')], 'b-posread': [r(undefined, 'type-reading')], 'b-impro': [r(undefined, 'type-improvise')], 'b-ear': [r(undefined, 'type-ear')], 'b-phrase': [r(undefined, 'type-line')], 'b-bebop': [r(undefined, 'type-line')], 'b-harrisline': [r(undefined, 'type-line')], 'b-up-scales': [r(undefined, 'type-scale')], 'b-up-walk': [r(undefined, 'type-line')], 'b-up-read': [r(undefined, 'type-reading')],
  'd-read': [r(undefined, 'type-reading')], 'd-ear': [r(undefined, 'type-ear')], 'd-time': [r(undefined, 'type-rhythm')], 'd-count': [r(undefined, 'type-rhythm')], 'd-indep': [r(undefined, 'type-rhythm')],
};

/** A chart item's voicing (`chart~<chart>~<voicing>~<rhythm>~<mode>`, chartDrills.ts): the glyphs of its kind's own fields. */
const CHART_VAR: Record<string, VarId> = { shell: 'var-shells', guide: 'var-guide', rootless: 'var-rootless', 'rootless-a': 'var-rootless', 'rootless-b': 'var-rootless', drop2: 'var-drop2', drop3: 'var-drop3', 'two-hand': 'var-two-hand', inv: 'var-inversion' };
/** A melody item with its harmony (headDrills.ts, soloPianoDrills.ts): the voicing under the tune. */
const HM_VAR: Record<string, VarId> = { 'hm-shell': 'var-shells', 'hm-drop2': 'var-drop2', 'hm-sixdrop2': 'var-drop2', 'hm-drop3': 'var-drop3', 'hm-shared': 'var-two-hand' };
/** An improvisation rule card's glyph (ruleCards.ts ids; the k-solo and k-istage goals). */
const cardVar = (c: string): VarId | undefined => (c === 'approach' ? 'var-approach' : /^enc-/.test(c) ? 'var-enclosure' : /guide/.test(c) ? 'var-guide' : undefined);

function rowsOf(s: DrillSpec): { type?: TypeId; vars: VarId[]; both: boolean } {
  // a row at another tempo keeps the material's own family: `k-harrisline>hl-chrom` (harrisLineDrills.ts genHlFast)
  const [from, inner] = s.kind.includes('>') ? s.kind.split('>') : [s.family as string, s.kind];
  const rows = FAMILIES[from] ?? [];
  const o = s.option ?? 0;
  const hit = rows.filter((x) => (!x.k || x.k.test(inner)) && (!x.op || x.op(o)) && (!x.rl || s.hands === 'RL'));
  const vars = hit.flatMap((x) => x.vars ?? []);
  let type = hit.find((x) => x.type)?.type;
  if (inner.startsWith('chart~')) {
    const [, ref, voicing, rhythm, mode] = inner.split('~');
    const v = CHART_VAR[voicing];
    if (v) vars.push(v);
    if (ref.startsWith('rte:')) vars.push('var-route');
    type = mode === 'improv' ? 'type-improvise' : mode === 'head' ? 'type-melody' : /^(stride-|walk-)/.test(voicing) ? 'type-lh-pattern' : rhythm && rhythm !== 'whole' ? 'type-comping' : (type ?? 'type-progression');
  }
  if (HM_VAR[inner]) vars.push(HM_VAR[inner]);
  return { ...(type ? { type } : {}), vars, both: hit.some((x) => x.both) };
}

const APART: Record<string, HandsId> = { third: 'motion-apart-3', sixth: 'motion-apart-6', tenth: 'motion-apart-10' };

/** How two hands move, read from the notes: the same line an octave (or two) apart, a mirror, a fixed tenth, or two jobs. */
function motionOf(d: Pick<Drill, 'notes'>): HandsId {
  const top: Record<'R' | 'L', Map<number, number>> = { R: new Map(), L: new Map() };
  let single = true;
  for (const n of d.notes) {
    const m = top[n.hand];
    const at = Math.round(n.beat * 1000);
    if (m.has(at)) single = false;
    if (n.pitch > (m.get(at) ?? -1)) m.set(at, n.pitch);
  }
  const both = [...top.R.keys()].filter((b) => top.L.has(b)).sort((a, b) => a - b);
  if (both.length < 4 || both.length < 0.9 * Math.max(top.R.size, top.L.size)) return 'hand-roles';
  const gap = both.map((b) => top.R.get(b)! - top.L.get(b)!);
  if (gap.every((g) => g % 12 === 0 && g === gap[0]) || (gap[0] % 12 === 0 && gap.filter((g) => g === gap[0]).length >= 0.9 * gap.length)) return 'motion-parallel';
  // (a bass under chords has no motion of its own: only two single lines go apart or in contrary motion)
  if (!single) return 'hand-roles';
  if (gap.every((g) => g === 15 || g === 16)) return 'motion-apart-10';
  let same = 0;
  let mirror = 0;
  for (let i = 1; i < both.length; i++) {
    const r1 = Math.sign(top.R.get(both[i])! - top.R.get(both[i - 1])!);
    const l1 = Math.sign(top.L.get(both[i])! - top.L.get(both[i - 1])!);
    if (r1 && l1) r1 === l1 ? same++ : mirror++;
  }
  return mirror > 2 && same === 0 ? 'motion-contrary' : 'hand-roles';
}

/** Two parts of one piece of music have two jobs, whatever a bar of them does. */
const PARTS: ReadonlySet<TypeId> = new Set(['type-melody', 'type-reading', 'type-ear', 'type-improvise', 'type-progression', 'type-pedal']);

function handsOf(d: Drill, both: boolean, type: TypeId): Pick<ExerciseSig, 'hands' | 'also'> {
  const s = d.spec;
  // (an improvisation stage: the hands it serves, never its id's old `RL`)
  if (d.goal.stage) {
    const cards = (d.goal.stage.constraints ?? []).map((c) => c.card);
    // (one line in both hands: an octave, a 6th or a 10th apart; else two jobs)
    const both: HandsId = cards.includes('hands-10th') ? 'motion-apart-10' : cards.includes('hands-6th') ? 'motion-apart-6' : cards.includes('hands-8ve') ? 'motion-parallel' : 'hand-roles';
    const h = handsServed(d);
    return { hands: h === 'RL' ? both : h === 'L' ? 'hand-l' : 'hand-r' };
  }
  const plays = new Set(d.notes.map((n) => n.hand));
  // the player's free hand is a hand too (an improvised line over a written left hand)
  if (d.freeAbove !== undefined) plays.add('R');
  if (both || (plays.has('R') && plays.has('L'))) {
    if (s.motion === 'formula') return { hands: 'motion-parallel', also: 'motion-contrary' };
    if (s.motion === 'contrary') return { hands: 'motion-contrary' };
    if (s.motion && APART[s.motion]) return { hands: APART[s.motion] };
    return { hands: both || d.freeAbove !== undefined || PARTS.has(type) ? 'hand-roles' : motionOf(d) };
  }
  if (plays.size === 0) return { hands: s.hands === 'R' ? 'hand-r' : s.hands === 'L' ? 'hand-l' : 'hand-roles' };
  return { hands: plays.has('L') ? 'hand-l' : 'hand-r' };
}

/** A row names this spec's type (the coverage test: a new kind is classified on purpose, never by the fallback). */
export const hasTypeRow = (s: DrillSpec): boolean => !!rowsOf(s).type;

/** The signature of a drill (null: a drill of a paused course with no shared glyph for it). */
export function sigOf(d: Drill): ExerciseSig | null {
  const s = d.spec;
  // (the hands are the keyboard's: a neck or a kit has no hand to choose)
  const piano = !specOnNeck(s) && !isKitFamily(s.family);
  const row = rowsOf(s);
  let type = row.type ?? (piano ? (d.goal.improv ? 'type-improvise' : d.piece ? 'type-melody' : 'type-line') : undefined);
  if (!type) return null;
  // one hand's part of a tune: the left hand alone is its pattern, not the melody
  if (type === 'type-melody' && s.part === 'L') type = 'type-lh-pattern';
  const vars = new Set(row.vars);
  for (const c of d.goal.improv?.cards ?? []) {
    const v = cardVar(c);
    if (v) vars.add(v);
  }
  if (s.articulation === 'staccato') vars.add('var-staccato');
  if (s.articulation === 'legato') vars.add('var-legato');
  if (d.rubatoOnly || d.untimed) vars.add('var-untimed');
  if (s.swing) vars.add('var-swing');
  if (d.band || d.drums) vars.add('var-band');
  const shown = VAR_ORDER.filter((v) => vars.has(v));
  return {
    type,
    ...(piano && !d.sung ? handsOf(d, row.both, type) : {}),
    ...(shown.length ? { vars: shown } : {}),
    ...(s.octaves ? { range: `range-${s.octaves}` as RangeId } : {}),
  };
}

/** The one writer of Drill.sig. */
export function withSig(d: Drill): Drill {
  const { sig: _old, ...rest } = d;
  void _old;
  const sig = sigOf(d);
  return sig ? { ...rest, sig } : rest;
}

/**
 * A step's signature (a list row holds its items): what they share — the type, the hands (the two single hands when the
 * step is each hand alone), the first shared variation, the shared range. A part the items differ in is left to the text.
 */
export function sharedSig(sigs: readonly (ExerciseSig | undefined)[]): ExerciseSig | null {
  const all = sigs.filter((x): x is ExerciseSig => !!x);
  if (!all.length) return null;
  const same = <T>(f: (s: ExerciseSig) => T): T | undefined => (all.every((s) => f(s) === f(all[0])) ? f(all[0]) : undefined);
  const count = new Map<TypeId, number>();
  for (const s of all) count.set(s.type, (count.get(s.type) ?? 0) + 1);
  const type = [...count].sort((a, b) => b[1] - a[1])[0][0];
  const hands = new Set(all.map((s) => s.hands));
  const one = same((s) => s.hands);
  const each = hands.size === 2 && hands.has('hand-l') && hands.has('hand-r');
  const vars = VAR_ORDER.filter((v) => all.every((s) => s.vars?.includes(v)));
  const range = same((s) => s.range);
  const also = same((s) => s.also);
  return { type, ...(one ? { hands: one } : each ? { hands: 'hand-l' as const, also: 'hand-r' as const } : {}), ...(one && also ? { also } : {}), ...(vars.length ? { vars } : {}), ...(range ? { range } : {}) };
}
