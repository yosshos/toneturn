// The key ladder's areas by family + generator kind + option (docs/RESEARCH-TOP-TIERS.md §1.5): one closed table, the
// first row that matches wins. A rung's area follows what is drilled — never the old code block, never a kind prefix
// (`hl-` is shared by the harmLadder steps and every Harris line kind). Every kind is listed by name; a kind not listed
// under its family is `null` (the guard fails on it). The one pattern is the cadence id inside chart kinds (data from
// the cadence library), while their voicing / mode part is a closed list. Pure.
import { profileOf } from '../registry/owner';
import type { TierInst } from './tierBounds';

/** The areas of the table. `arp-nomax` = bass degree sequences and chords (bass arpeggios / chord tones, never nps
 *  rungs, row 8); `coverage` and `rhythm` are not key-ladder areas. */
export type LadderArea = 'scales' | 'arpeggios' | 'arp-nomax' | 'harmony' | 'independence' | 'line-jazz' | 'walking' | 'coverage' | 'rhythm';

const W = (s: string) => s.split(/\s+/).filter(Boolean);
// (SPEC-LH-FOUNDATIONS §4.1 H1–H7, k-sharm-65…69: hl-10 tenths, hl-69 the 6/9 and 4ths grips, hl-fill filled octaves, locked hands)
// (SPEC-HARMONY-ORDER §3.1, k-sharm-72…77: hl-six 6th chords, hl-sus 7sus4, hl-ext 9 / 13 on the shells, hl-g69 the 6/9 grips, hl-alt the altered dominant, hl-lyd ♯11)
const HSTEP = W('hl-3b hl-3t hl-ta hl-tb hl-7a hl-7b hl-d2 hl-d3 hl-d24 hl-ti hl-c4 hl-9a hl-7i hl-7ia hl-ot hl-sh hl-q3 hl-q4 hl-w2 hl-rl hl-9b hl-10 hl-69 hl-fill hl-b2 hl-six hl-sus hl-ext hl-g69 hl-alt hl-lyd locked');
const BW = W('bw-chord bw-chord-d2 bw-chord-d3 bw-iivi bw-iivi-d2 bw-iivi-d3 bw-one bw-one-d2 bw-one-d3 bw-out bw-root bw-scale bw-scale-d2 bw-scale-d3 bw-std bw-std-d3 bw-three bw-two bw-two-d2 bw-two-d3 bw-walk bw-walk-d2 bw-walk-d3');
const SH_HARM = [...HSTEP, ...BW, ...W('cm-expand v7-d2 vl-ladder sf-voice sf-comp sf-borrow sixth5 mv-first mv-next mv-mmm shell4 tm-res sub-tune')];
const HL = W('hl-3b9 hl-abc hl-chrom hl-chrom2 hl-eight hl-imp-arps hl-imp-scale hl-misc hl-outline hl-rules hl-sevendown hl-triplet');
/** The at-tempo Harris kinds (row 5: g-hlfast, and the new k-hlfast / b-hlfast take the same list). */
const HLFAST = W('hl-3b9 hl-chrom hl-outline hl-rules hl-sevendown hl-triplet');
type Row = Record<string, LadderArea | 'OPT' | 'SCALE' | 'MODE' | 'GSCALE' | 'BSCALE'>;
const m = (area: LadderArea, kinds: string[]): Row => Object.fromEntries(kinds.map((k) => [k, area]));

const TABLE: Record<string, Row> = {
  // 1 walking / groove (bass)
  // the standards ladder (b-std): walking a standard from its chart, by tune tier
  'b-std': m('walking', ['tier']),
  'b-walk': m('walking', W('arpwalk blues-chrom blues-waltz chrom cycle dom free lowb r5walk rhythm scaleapp sight-impro skips solo standard two-feel two-four waltz duo')),
  'b-chord': { ...m('walking', W('roots ctline nearest slash')), ...m('arpeggios', W('r5 r58 triad inv sev arp2 arp7x2 arp9 arpalt')), ...m('arp-nomax', W('dia7 dia9 dia1235 hichords')) },
  // 2 harmony / 3 line-jazz / 4 scales (the shared ladder)
  'k-sharm': { ...m('harmony', SH_HARM), 'hl-line': 'scales', 'sf-line': 'line-jazz', 'sf-minor': 'OPT' },
  'g-harm': { ...m('harmony', SH_HARM), 'hl-line': 'scales' },
  'g-harris': { ...m('harmony', [...SH_HARM, 'sixdim-chords', 'sixdim-sets']), 'sf-line': 'line-jazz', 'sf-minor': 'OPT', ...m('line-jazz', W('sixdim-scale dom-scale triads-3to9 enclosure brothers pivot-arp scale-pivot pivot-encl')) },
  // 5 line-jazz (bass: scales)
  'k-harrisline': { ...m('line-jazz', HL), ...m('harmony', W('hl-upbeat hl-ands')) },
  'g-harrisline': { ...m('line-jazz', HL.filter((k) => k !== 'hl-chrom2')), 'hl-upbeat': 'harmony' },
  'b-harrisline': { ...m('line-jazz', HL.filter((k) => k !== 'hl-chrom2')), 'hl-walkties': 'walking' },
  'g-hlfast': m('line-jazz', HLFAST.map((k) => `g-harrisline>${k}`)),
  'k-hlfast': m('line-jazz', HLFAST.map((k) => `k-harrisline>${k}`)),
  'b-hlfast': m('line-jazz', HLFAST.map((k) => `b-harrisline>${k}`)),
  harris: { 'h7-line': 'coverage', ...m('line-jazz', W('h1-linear h2-dominant h6-approach h8-brothers h11-arp-scale h14-rules h15-iivi h16-chains h17-chromatic h18-sixfive h19-pivot h20-pivotrot h21-pivotiivi h22-scalepivot h23-pivotencl h24-m6chain')), ...m('harmony', W('h3-triads h4-chords h5-pivots h9-sixdim h10-minor6dim h13-dimmoves')) },
  'b-barry': { ...m('line-jazz', W('sixdim halfstep pivot bebop pivot-arp scale-pivot')), walk13: 'walking', dimpass: 'walking' },
  'k-tpair': { ...m('line-jazz', W('tpk-pat tpk-vamp tpk-iivi tpk-blues tpk-slip tpk-form tpk-sym')), ...m('harmony', W('tpk-close tpk-spread tpk-block tpk-comp tpk-vlinv tpk-vlprog')) },
  'g-tpair': { ...m('line-jazz', W('gtp-line gtp-hex gtp-iivi gtp-slip')), ...m('harmony', W('gtp-shapes gtp-comp')) },
  'b-tpair': m('line-jazz', W('btp-arp btp-blues btp-iivi btp-inv btp-slip')),
  'g-bebop': { ...m('line-jazz', W('v-3b9 v-digit v-lead v-line v-minor v-trip')), 'v-time': 'rhythm' },
  'k-bebop': { ...m('line-jazz', W('bb-251 bb-alt bb-blues bb-form bb-hands bb-matrix bb-minor bb-rhythm bb-standard bb-compsolo')), 'bb-trade': 'coverage' },
  'g-fusion': { ...m('line-jazz', W('fu-slip fu-pair fu-vamp g-prog>fusion')), 'fu-4nps': 'independence' },
  'g-jazz': { ...m('harmony', W('chord-melody comp comp-chart comp-std drop2 drop3 harmonized iivi-drop2 octaves rhythm-changes shells solo-texture vl-ear')), 'guide-tones': 'line-jazz', walking: 'coverage' },
  // canon wave 2: Barry Harris harmony (k-sixdim-3, oblique motion over a held bass, in the key session) — all harmony
  'k-sixdim': m('harmony', W('sd-inversions sd-borrow sd-oblique sd-spread sd-passing sd-dom sd-iivi sd-form sd-forms sd-aux sd-move sd-m6keys sd-m6fifth')),
  'k-dimcol': { ...m('harmony', W('dc-lower dc-raise dc-whole dc-two')), 'dc-run': 'line-jazz' },
  // 6 harmony / voicing (other families)
  'k-reharm': m('harmony', W('rh-altered rh-approach rh-ballad rh-borrowed rh-chains rh-dev rh-maj7s5 rh-mi rh-minor rh-modal rh-modern rh-pedal rh-pedalpt rh-planemel rh-planing rh-reharm rh-slip rh-solo rh-sus')),
  cadences: m('harmony', W('cadence-1 cadence-64 cadence-aug6 cadence-circle cadence-deceptive cadence-ii6 cadence-n6 cadence-picardy cadence-plagal cadence-vofv cadence-half cadence-phc cadence-inv cadence-rcm8 cadence-rcm9 cadence-octave cadence-vii7 cadence-v7v cadence-secdom cadence-vii7v cadence-secdom2 cadence-chorale cadence-it6 cadence-fr6 cadence-ct7 cadence-modd cadence-chrom cadence-dim7piv')),
  'g-vl': m('harmony', W('gvl-drop2 gvl-drop3 gvl-triads')),
  // canon wave 1: the diatonic cycle (k-vl-5), quartal up the dorian (voicings-8), the key change through the diminished (k-keys-7 / -8)
  'k-vl': m('harmony', W('vl-triads vl-bass vl-guide vl-close7 vl-cycle vl-drop2 vl-spread vl-melody')),
  // (voicings: its chart kinds in CHART below)
  voicings: m('harmony', W('v-triads v-sevenths shells rootless one-minute blues-shells so-what quartal two-hand drop2 tritone-sub comp coltrane-v')),
  'k-keys': { ...m('harmony', W('km-turn km-bridge km-direct km-iiv km-pivot km-dim km-dim251 km-dimall km-dimb9 km-tritone')), 'km-line': 'line-jazz' },
  'g-solojazz': { ...m('harmony', W('g-jazz>solo-texture sj-blues sj-rhythm')), 'sj-head': 'coverage' },
  'g-jblues': { ...m('harmony', W('blues-comp blues-guide blues-shells')), 'blues-head': 'coverage' },
  // 7 arpeggios
  arpeggios: { ...m('arpeggios', W('arp-dim7 arp-dom7 arp-hd7 arp-m7 arp-maj7 arp-triad arp-hoh broken broken-alt broken-7')), blocked: 'harmony', 'blocked-7': 'harmony' },
  'g-arps': m('arpeggios', W('triad caged-arp caged7 inversions seventh ext-arp ust iivi-arp')),
  'g-speed': { ...m('arpeggios', W('g-picking>sweep3 g-picking>sweep5 g-legato>tap')), ...m('scales', W('g-picking>3nps g-picking>3nps-economy')), ...m('independence', W('g-legato>3nps-legato g-picking>skip g-picking>tremolo')) },
  // 9 scales
  scales: m('scales', []),
  'k-modes': { mode: 'MODE', 'mode-der': 'scales', 'mode-par': 'scales' },
  // SPEC-SCALE-SWITCHING §6.6: switching scales counts in the scales area
  'k-switch': m('scales', W('sw-degree sw-pair sw-updown sw-cycle sw-par')),
  'g-scales': { ...m('scales', W('3nps 3nps-neck blues caged caged-connect caged-minor interval-seq interval-shapes one-string penta segovia seq-g3 seq3 seq4')), mode: 'GSCALE' },
  'b-scale': { ...m('scales', W('nps3 penta-pos penta5 scale2')), scale: 'BSCALE', seq: 'BSCALE' },
  control: m('scales', W('art-group balance balance-block balance-held balance-lh balance-locked balance-moving balance-over balance-piece balance-shape balance-top balance-walk five melody-alberti pedal reading scale scale-extremes voicing')), // art-group: the slur / staccato groups of Touch · articulation (control-22, -23, -33, -34) are scale and five-finger notes
  'g-picking': { ...m('scales', W('3nps 3nps-economy')), ...m('arpeggios', W('sweep3 sweep5 sweep7')), ...m('independence', W('banjo chicken cross fusion-pick hybrid hybrid-riff pedal single-string skip tremolo seq-pick')) },
  'b-fret': m('scales', W('2oct oct10 one-string simandl spider stretch upper')),
  'b-pluck': m('scales', W('accent16 cross gallop ima open rake skip skip2 stamina thumb zone')),
  'b-legato': m('scales', W('harm hp legline octslide pedal slide vib')),
  // 10 independence
  fingers: m('independence', W('arp-dim7 arp-dom7 arp-triad five hanon hanon-1 hanon-style held ornament rep-chords repeated rotation scale thumb-under tremolo trill velocity')),
  advanced: m('independence', W('double-notes leaps octaves polyrhythm')),
  'k-indep': m('independence', W('ind-all ind-alt ind-contrary ind-dyn ind-hold ind-holdmove ind-ostinato ind-poly ind-touch ind-voices ind-walk')),
  'k-keyx': m('independence', W('kx-boct kx-canon kx-leap kx-leaphold kx-ost kx-ost3 kx-stride kx-waltz')),
  'g-fretting': m('independence', W('cross spider stretch walk')),
  'g-legato': { ...m('independence', W('3nps-legato hammer legato-shift penta-legato pull tap tap8 trill seq-legato')), 'tap-arp': 'arpeggios' },
};
// the piano `scales` family: `scale` (6th-dim and bebop scales are line-jazz) and `jscale`
TABLE.scales = { scale: 'SCALE', jscale: 'scales' };

const CHART: Record<string, [RegExp, LadderArea][]> = {
  'k-cadlib': [[/^chart~[^~]+~(barron|close4|drop2|drop3|guide|inv|root|rootless|shell|sowhat1|sowhat2|stride-tenth|two-hand|walk-lh)~(whole|charleston|four)~comp$/, 'harmony']],
  // k-sharm-66 (H2): the three-note shells written in the Charleston, the same chart kind as k-cadlib's
  'k-sharm': [[/^chart~[^~]+~(shell|rootless|drop2|drop3|guide|inv|root|two-hand)~(whole|charleston|four)~comp$/, 'harmony']],
  'g-cadlib': [[/^cad~[^~]+~(drop2|drop2-inv|drop3|grip|rootless|shell|triad|triad-inv)$/, 'harmony']],
  'b-cadlib': [[/^cad~[^~]+~(approach|walk|pedal)$/, 'walking']],
  // the voicings family's chart kinds (its other kinds in TABLE): comping a chart is harmony, comping while soloing a line
  voicings: [[/^chart~[^~]+~[^~]+~[^~]+~comp$/, 'harmony'], [/^chart~[^~]+~[^~]+~[^~]+~improv$/, 'line-jazz']],
};

/** The families the table knows (a rung of any other family is outside the area ladders: licks, by-ear rows). */
export const AREA_FAMILIES = new Set([...Object.keys(TABLE), ...Object.keys(CHART)]);

/** The area of one spec (family + kind + option + scale id); null = not in the closed table. */
export function areaOf(fam: string, kind: string, opt = 0, scale?: string): LadderArea | null {
  const c = CHART[fam]?.find(([re]) => re.test(kind));
  if (c) return c[1];
  if (CHART[fam] && !TABLE[fam]) return null;
  const a = TABLE[fam]?.[kind];
  if (!a) return null;
  if (a === 'OPT') return opt === 1 ? 'line-jazz' : 'harmony';
  if (a === 'SCALE') return ['six-dim', 'six-dim-m', 'dom-dim', 'dom5-dim', 'bebop-dom'].includes(scale ?? '') ? 'line-jazz' : 'scales';
  if (a === 'MODE') return opt === 7 ? 'line-jazz' : 'scales';
  if (a === 'GSCALE') return opt === 24 ? 'line-jazz' : 'scales';
  if (a === 'BSCALE') return kind === 'scale' && opt === 27 ? 'line-jazz' : kind === 'seq' && opt === 0 ? 'arp-nomax' : 'scales';
  return a;
}

/** A spec's area on an instrument's ladder: bass has no line or harmony area (v15 §1.10) — line-jazz → scales,
 *  degree sequences → arpeggios; elsewhere `arp-nomax` is arpeggios too. */
export function instAreaOf(inst: TierInst, a: LadderArea): string {
  if (a === 'arp-nomax') return 'arpeggios';
  if (a === 'line-jazz' && profileOf(inst).bassLine) return 'scales';
  return a;
}

/** May a spec of this area carry nps rungs (`max`)? Rows 4, 7 and 9 only (line rows never; degree sequences never). */
export const tempoRowsAllow = (a: LadderArea): boolean => a === 'scales' || a === 'arpeggios';
/** §1.5 row 10's single exception: N15 (the chromatic scale in octaves) carries nps rungs (÷ 0.63), as RCM grades octaves by tempo. */
export const TEMPO_EXCEPTION_LEVELS = new Set(['advanced-10']);
