// The HarmonicVariant ladder (SPEC-CHART-PLAYER §2): richer versions of a tune's changes for improvisation and comping,
// V0 (the verified skeleton) … V8 (the Coltrane cycle). Pure.
//
// Ownership (§2.1): this module holds the step list, the gate (§2.4), the step of one take, the density cap, the V1
// extensions (comping only), the V7 Harris step and the wrap of the improvisation tiers (applyVariant). The device chord
// math of V3–V6 and V8 is reharm.ts's (SPEC-REHARM v2 owns it): it is called here as a library (deviceBars, applyPlan),
// never copied. The half-bar subs of the improvisation tiers are rotation.ts's (subsWith), wrapped by applyVariant so a
// Level 5 improviser meets exactly the chords of today's tiers (T4b).

import { barChartText, parseChart } from '../charts';
import { harmonyOf, qualityOf, subCap, subRootName, subsWith, tierSubDevices, type ChordSpan, type HarmonySpan, type SubDevice } from '../rotation';
import { barsOf, deviceBars, applyPlan, type Device, type Plan } from '../reharm';
import { noteIn, type Home } from '../stdKey';
import { rankAxes, type RankEvidence } from '../variation/rank';

type Bi = { en: string; he: string };

/** The ladder's steps, V0 (the verified skeleton) … V8 (the Coltrane cycle). */
export type VariantStep = 'V0' | 'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6' | 'V7' | 'V8';
export const VARIANT_STEPS: VariantStep[] = ['V0', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8'];
const ix = (s: VariantStep) => VARIANT_STEPS.indexOf(s);

/** What a chart view shows of the chosen variant (§2.6). `changed`: bar indexes altered from the base; `families`: the
 *  steps whose devices are in the take, highest first (the header label names at most two, then "+1"). */
export interface VariantTag {
  source: 'ladder' | 'reharm';
  step?: VariantStep;
  label: Bi;
  changed: number[];
  families?: VariantStep[];
}

/** The variant a chart piece is built with (§2.7): a ladder step, or one reharm take's chart text (SPEC-REHARM's). */
export type VariantInput = { kind: 'ladder'; step: VariantStep; seed?: number; harris?: boolean; group?: string; /** The take sounds the melody (a folk tune's head): the written chords stand (§2.3). */ melody?: boolean } | { kind: 'reharm'; text: string; changed: number[]; label: Bi; take: string };

/** The family names (§2.2): short for the header label, long for the side panel ("Step: ii–V insertion"). */
export const STEP_SHORT: Record<VariantStep, Bi> = {
  V0: { en: 'base', he: 'בסיס' },
  V1: { en: 'extensions', he: 'הרחבות' },
  V2: { en: 'diatonic subs', he: 'תחליפים דיאטוניים' },
  V3: { en: 'ii–V', he: 'ii–V' },
  V4: { en: 'tritone subs', he: 'תחליפי טריטון' },
  V5: { en: 'passing chords', he: 'אקורדי מעבר' },
  V6: { en: 'modal interchange', he: 'שאילה מודלית' },
  V7: { en: 'Harris 6th-diminished', he: 'שש־מוקטן של האריס' },
  V8: { en: 'Coltrane cycle', he: 'מחזור קולטריין' },
};
export const STEP_NAME: Record<VariantStep, Bi> = {
  V0: { en: 'Base', he: 'בסיס' },
  V1: { en: 'Extensions', he: 'הרחבות' },
  V2: { en: 'Diatonic subs and secondary dominants', he: 'תחליפים דיאטוניים ודומיננטות משניות' },
  V3: { en: 'ii–V insertion', he: 'שתילת ii–V' },
  V4: { en: 'Tritone subs', he: 'תחליפי טריטון' },
  V5: { en: 'Passing chords', he: 'אקורדי מעבר' },
  V6: { en: 'Modal interchange', he: 'שאילה מודלית' },
  V7: { en: 'Harris 6th-diminished', he: 'שש־מוקטן של האריס' },
  V8: { en: 'Coltrane cycle', he: 'מחזור קולטריין' },
};
/** The base label: "Changes: base" (§2.6). */
export const BASE_LABEL: Bi = STEP_SHORT.V0;
/** A reharm take's label (SPEC-REHARM §11.3). */
export const REHARM_LABEL: Bi = { en: 'my reharm', he: 'ההרמון שלי' };

/** The header label of a take's families: highest first, at most two, then "+1" (§2.6). */
export function variantLabel(families: VariantStep[]): Bi {
  if (!families.length) return BASE_LABEL;
  const f = [...families].sort((a, b) => ix(b) - ix(a));
  const two = f.slice(0, 2);
  const more = f.length > 2 ? ` +${f.length - 2}` : '';
  return { en: two.map((s) => STEP_SHORT[s].en).join(', ') + more, he: two.map((s) => STEP_SHORT[s].he).join(', ') + more };
}

// ───────────────────────────── the improvisation tiers, as device sets (§2.2) ─────────────────────────────

/** A tier's device set (T0 none … T5 + the Coltrane cycle): today's RBI tiers, frozen. */
export const tierDevices = (t: number): ReadonlySet<SubDevice> => tierSubDevices(t);
export type VariantDensity = 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'T0' | 'step';
/**
 * The one wrap of the half-bar subs (§2.2): a device set and a density class. With `tierDevices(t)` and `'T'+t` it is
 * exactly today's tier (T4b). `'step'` (a comping ladder step) takes the T1–3 density: one sub per 4 bars **[I]**.
 */
export function applyVariant(spans: HarmonySpan[], devices: ReadonlySet<SubDevice>, density: VariantDensity, tonic: number, meter = 4): HarmonySpan[] {
  const tier = density === 'step' ? 3 : Number(density.slice(1));
  return subsWith(spans, devices, tier, tonic, meter);
}

// ───────────────────────────── the gate (§2.4) ─────────────────────────────

/** Groups whose changes already are a substitution system: V0–V1 only (stageLadder NO_SUBS_GROUPS). */
const NO_SUBS = ['coltrane'];
/**
 * The steps open to a take (§2.4): the level is min(stage level, learner level) in the credited sub-area. Comping (new,
 * **[I] guess**, calibrated by sim S4): L0–2 V0, L3–4 V0–V1, L5 V0–V2, L6 V0–V3, L7 V0–V5, L8 V0–V6. A Harris stage takes
 * no chord-scale device (track rule): V0–V1, and V7 from L8. A Coltrane group stays V0–V1.
 */
export function openSteps(o: { area: 'comp' | 'improv'; level: number; stageLevel?: number; harris?: boolean; group?: string }): VariantStep[] {
  const L = Math.max(0, Math.min(8, Math.min(o.level, o.stageLevel ?? 8)));
  if (o.area === 'improv') return ['V0'];
  const top = L <= 2 ? 0 : L <= 4 ? 1 : L === 5 ? 2 : L === 6 ? 3 : L === 7 ? 5 : 6;
  if (o.harris) return L >= 8 ? ['V0', 'V1', 'V7'] : VARIANT_STEPS.slice(0, Math.min(top, 1) + 1);
  if (o.group && NO_SUBS.includes(o.group)) return VARIANT_STEPS.slice(0, Math.min(top, 1) + 1);
  return VARIANT_STEPS.slice(0, top + 1);
}

/** The newest open step leads 1 take in 3 (**guess**); the other takes rotate the lower open steps (lead-rotation-rule). */
export const VARIANT_NEW_SHARE = 1 / 3;
/** A seed from the tune, the session and the take number (two takes in a row never show the same chart). */
export function variantSeed(tune: string, session: string, take: number): number {
  let h = 0x811c9dc5;
  for (const ch of `${tune}|${session}|${take}`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return h;
}
/** What this learner's takes on a tune say of its steps (P1, VARIATION-AUDIT): takes per step, the clean share of each
 *  step measured, and the step of the last take. */
export interface StepEvidence extends RankEvidence {
  prev?: VariantStep;
}
/** The step evidence of a tune's take log (the piece coach's RepLog: `step`, `clean`; a take with no step: none). */
export function stepEvidence(log: readonly { step?: string; clean: boolean }[]): StepEvidence {
  const use: Partial<Record<string, number>> = {};
  const ok: Partial<Record<string, number>> = {};
  let prev: VariantStep | undefined;
  for (const r of log) {
    if (!r.step || !VARIANT_STEPS.includes(r.step as VariantStep)) continue;
    use[r.step] = (use[r.step] ?? 0) + 1;
    if (r.clean) ok[r.step] = (ok[r.step] ?? 0) + 1;
    prev = r.step as VariantStep;
  }
  const weak: Partial<Record<string, number>> = {};
  for (const s of Object.keys(use)) weak[s] = (ok[s] ?? 0) / use[s]!;
  return { use, weak, ...(prev ? { prev } : {}) };
}
/**
 * The step of one take, by the one ranker (variation/rank.ts). The newest open step leads 1 take in 3 (the lead share,
 * unchanged) unless it is the step of the last take; the other takes rank the lower open steps by use and measured clean
 * share (the least used and weakest first), never the last take's step while another is open, ties by the seed's draw.
 * Without evidence every step ties and the draw is the plain rotation of before.
 */
export function pickStep(open: VariantStep[], seed: number, ev: StepEvidence = {}): VariantStep {
  if (open.length <= 1) return open[0] ?? 'V0';
  const r = seed >>> 0;
  const newest = open[open.length - 1];
  if (r % 3 === 0 && newest !== ev.prev) return newest;
  const lower = open.slice(0, -1);
  const ranked = rankAxes(lower, ev, { axisOf: (s) => s, markOf: (s) => s, ...(ev.prev ? { avoid: [ev.prev], avoidMode: 'last' as const } : {}) });
  const best = ranked.filter((x) => Math.abs(x.score - ranked[0].score) < 1e-9 && (x.c === ev.prev) === (ranked[0].c === ev.prev));
  return best[Math.floor(r / 3) % best.length].c;
}

// ───────────────────────────── the load model (§2.5) ─────────────────────────────

/** The material weight of a step (**guess**; replaced by SPEC-VARIATION-LOAD's tempo-ratio signal at 20 takes a step). */
export const STEP_WEIGHT: Record<VariantStep, number> = { V0: 1.0, V1: 1.0, V2: 1.1, V3: 1.2, V4: 1.3, V5: 1.4, V6: 1.4, V7: 1.5, V8: 1.8 };
/** The material's own cost (owner Q1: the tune's difficulty, not an axis): Σ bars changes a bar × w(step). */
export function materialCost(chordsPerBar: number[], step: VariantStep): number {
  return chordsPerBar.reduce((a, n) => a + n, 0) * STEP_WEIGHT[step];
}

// ───────────────────────────── the comping ladder on a chart text ─────────────────────────────

/** The reharm.ts devices (library) of each step; V2's diatonic subs and V3's sus / temporary ii–V are rotation.ts's. */
const STEP_REHARM: Partial<Record<VariantStep, Device[]>> = {
  V3: ['iiV'],
  V4: ['tritone'],
  V5: ['pdim', 'cliche'],
  V6: ['minorIV', 'bVI', 'bVII', 'backdoor', 'iiHalfDim'],
  V8: ['coltrane'],
};
const STEP_SUBS: Partial<Record<VariantStep, SubDevice[]>> = { V2: ['vi7', 'iii'], V3: ['sus', 'tmp'] };

const mod = (n: number) => ((n % 12) + 12) % 12;
const IV_SUFFIX: [number[], string][] = [
  [[0, 4, 7, 10], '7'],
  [[0, 3, 7, 10], 'm7'],
  [[0, 3, 6, 10], 'm7b5'],
  [[0, 3, 7, 9], 'm6'],
  [[0, 5, 7, 10], '7sus4'],
  [[0, 3, 6, 9], 'dim7'],
  [[0, 4, 7, 11], 'maj7'],
];
const suffixOf = (iv: number[]) => IV_SUFFIX.find(([v]) => v.length === iv.length && v.every((x, k) => x === iv[k]))?.[1] ?? '7';
const ascii = (s: string) => s.replace(/♭/g, 'b').replace(/♯/g, '#');

/** Spans (with subs) back to bar texts: '/' repeats a chord inside its bar on the bar's beat grid. */
function spansToBars(h: HarmonySpan[], syms: string[], bars: number, meter: number, home: Home): string[] {
  const out: string[] = [];
  for (let b = 0; b < bars; b++) {
    const inBar = h.map((s, i) => ({ s, sym: syms[i] })).filter(({ s }) => s.at >= b * meter - 1e-6 && s.at < (b + 1) * meter - 1e-6);
    if (!inBar.length) {
      out.push('%');
      continue;
    }
    const unit = inBar.reduce((g, { s }) => Math.min(g, s.beats, meter), meter);
    const u = unit >= 1 ? (meter % unit === 0 ? unit : 1) : unit;
    const toks: string[] = [];
    for (const { s, sym } of inBar) {
      const name = s.sub ? ascii(subRootName(s.sub, (p) => noteIn(p, home))) + suffixOf(s.sub.iv) : sym;
      const n = Math.max(1, Math.round(Math.min(s.beats, (b + 1) * meter - s.at) / u));
      toks.push(name, ...Array(n - 1).fill('/'));
    }
    // a bar that starts mid-chord (the chord sounding into it) keeps the parser's own reading
    const lead = Math.round((inBar[0].s.at - b * meter) / u);
    out.push([...(lead > 0 ? [inBar[0].sym] : []), ...toks].join(' '));
  }
  return out;
}

/** V1 (comping only): a chord's written extension by function — no new root, no change of quality class (§2.2). */
function extend(sym: string, fn: string, q: string): string {
  const m = /^([A-G][#b♯♭]?)(maj7|m7|7|m6|m|6|)$/.exec(sym);
  if (!m) return sym;
  const [, r, s] = m;
  if (q === 'maj' && (s === 'maj7' || s === '' || s === '6')) return fn === 'I' || fn === 'IV' ? `${r}maj9` : sym;
  if (q === 'mtonic' && s === 'm') return `${r}m6`;
  if (q === 'm7' && s === 'm7') return fn === 'ii' || fn === 'vi' || fn === 'i7' || fn === 'iv7' ? `${r}m9` : sym;
  if (q === 'dom' && s === '7') return fn === 'V-min' ? `${r}7b9b13` : fn === 'V-maj' ? `${r}13` : `${r}9`;
  return sym;
}

/** V7 (Barry Harris, BARRY-HARRIS-THEORY §3): a whole-bar dominant resolving down a fifth as the m6 on its 5th (G7 → Dm6, the important minor). */
function harrisBar(bars: ReturnType<typeof barsOf>, i: number, home: Home): string | null {
  const b = bars[i];
  const nx = bars[i + 1]?.[0];
  if (b?.length !== 1 || b[0].beats < 4 - 1e-6 || !nx) return null;
  const c = b[0];
  if (qualityOf(c.iv) !== 'dom' || mod(nx.root - c.root) !== 5) return null;
  return `${noteIn(c.root + 7, home)}m6`;
}

/** A seeded order of the indexes 0..n−1. */
function seededOrder(n: number, seed: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = seed >>> 0 || 1;
  for (let i = n - 1; i > 0; i--) {
    s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The chart text of a take's variant, in the record's own key, with the bars it altered and the device per bar. */
export interface VariantText {
  text: string;
  devs: Record<number, string>;
  tag: VariantTag;
}

/**
 * The variant's chart text (§2.7): a reharm take's text as given (never checked here: SPEC-REHARM owns its rules; the
 * ladder never stacks on it), or the ladder step on the base. A step places its own devices first (so the take holds
 * the step it is labelled with when the tune has a place for it), then the steps below it, at seeded places, at most
 * subCap a chorus and never in neighbouring bars. V1 is the extensions take alone (§2.2: comping only).
 */
export function variantText(base: string, v: VariantInput, ctx: { home: Home; meter: number }): VariantText {
  if (v.kind === 'reharm') {
    const devs: Record<number, string> = {};
    for (const b of v.changed) devs[b] = 'reharm';
    return { text: v.text, devs, tag: { source: 'reharm', label: v.label, changed: [...v.changed] } };
  }
  const plain: VariantText = { text: base, devs: {}, tag: { source: 'ladder', step: 'V0', label: BASE_LABEL, changed: [], families: [] } };
  if (v.step === 'V0' || v.melody) return plain;
  const { home, meter } = ctx;
  const p = parseChart(base, meter);
  if (!p.chords.length) return plain;
  const spans: ChordSpan[] = p.chords.map((c, i) => {
    const at = c.bar * meter + c.at;
    const nx = p.chords[i + 1];
    return { at, beats: nx ? nx.bar * meter + nx.at - at : p.bars * meter - at, root: c.root, iv: c.iv };
  });
  const h = harmonyOf(spans, home.key, meter);
  const barText = barChartText;
  const inBar = (b: number) => p.chords.map((c, i) => ({ c, i })).filter(({ c }) => c.bar === b);
  const baseBars = Array.from({ length: p.bars }, (_, b) => barText(inBar(b).map(({ c }) => ({ sym: c.sym, beats: c.beats }))));
  if (v.step === 'V1') {
    const out = [...baseBars];
    const devs: Record<number, string> = {};
    for (let b = 0; b < p.bars; b++) {
      const cs = inBar(b);
      if (!cs.length) continue;
      const next = cs.map(({ c, i }) => ({ sym: extend(c.sym, h[i].fn, h[i].q), beats: c.beats }));
      if (next.some((s, k) => s.sym !== cs[k].c.sym)) {
        out[b] = barText(next);
        devs[b] = 'ext';
      }
    }
    const changed = Object.keys(devs).map(Number);
    return { text: out.join(' | '), devs, tag: { source: 'ladder', step: 'V1', label: variantLabel(changed.length ? ['V1'] : []), changed, families: changed.length ? ['V1'] : [] } };
  }
  const seed = v.seed ?? 1;
  const cap = subCap(h, 3, meter);
  const used = new Set<number>();
  const devs: Record<number, string> = {};
  const fam = new Map<number, VariantStep>();
  const free = (b: number, n = 1) => Array.from({ length: n }, (_, k) => b + k).every((x) => !used.has(x) && !used.has(x - 1) && !used.has(x + 1));
  let bars = [...baseBars];
  // the steps of this take, own first, then down to V2 (V1 extensions are their own take; V7 only on the Harris track)
  const harris = !!v.harris;
  const group = v.group;
  const order = VARIANT_STEPS.slice(2, ix(v.step) + 1)
    .reverse()
    .filter((s) => (harris ? s === 'V7' : s !== 'V7'))
    .filter(() => !(group && NO_SUBS.includes(group)));
  for (const step of order) {
    if (Object.keys(devs).length >= cap) break;
    // rotation.ts half-bar subs (V2, V3's sus and temporary ii–V), one at a time at a seeded place
    const subs = STEP_SUBS[step];
    if (subs) {
      const out = applyVariant(h, new Set(subs), 'step', home.key, meter);
      const subBars = [...new Set(out.filter((s) => s.sub).map((s) => Math.floor(s.at / meter + 1e-6)))];
      const pick = seededOrder(subBars.length, seed + ix(step)).map((k) => subBars[k]).filter((b) => free(b));
      if (pick.length && Object.keys(devs).length < cap) {
        const b = pick[0];
        const one = out.filter((s) => !s.sub || Math.floor(s.at / meter + 1e-6) === b);
        const syms = one.map((s) => {
          const src = p.chords.find((c) => Math.abs(c.bar * meter + c.at - s.at) < 1e-6) ?? [...p.chords].reverse().find((c) => c.bar * meter + c.at <= s.at + 1e-6);
          return src?.sym ?? '';
        });
        const nb = spansToBars(one, syms, p.bars, meter, home);
        if (nb[b] !== bars[b]) {
          bars[b] = nb[b];
          used.add(b);
          devs[b] = (one.find((s) => s.sub && Math.floor(s.at / meter + 1e-6) === b)?.sub?.label.en ?? step).toLowerCase();
          fam.set(b, step);
        }
      }
    }
    // the reharm.ts devices (library)
    const rd = STEP_REHARM[step];
    if (rd) {
      const cur = barsOf(bars.join(' | '));
      for (const b of seededOrder(p.bars, seed + 17 * ix(step))) {
        if (Object.keys(devs).length >= cap) break;
        const d = rd.find((x) => deviceBars(cur, b, x, home) !== null);
        if (!d) continue;
        const nb = deviceBars(cur, b, d, home)!;
        if (!free(b, nb.length)) continue;
        const plan: Plan = { [b]: d };
        const r = applyPlan(bars.join(' | '), plan, home);
        if (!r.changed.length) continue;
        bars = r.bars;
        for (const x of r.changed) {
          used.add(x);
          devs[x] = d;
          fam.set(x, step);
        }
        break;
      }
    }
    if (step === 'V7') {
      const cur = barsOf(bars.join(' | '));
      for (const b of seededOrder(p.bars, seed + 7)) {
        const nb = harrisBar(cur, b, home);
        if (!nb || !free(b)) continue;
        bars[b] = nb;
        used.add(b);
        devs[b] = 'harris-m6';
        fam.set(b, 'V7');
        break;
      }
    }
  }
  const changed = [...used].sort((a, b) => a - b);
  const families = [...new Set(changed.map((b) => fam.get(b)!))].sort((a, b) => ix(b) - ix(a));
  return { text: bars.join(' | '), devs, tag: { source: 'ladder', step: v.step, label: variantLabel(families), changed, families } };
}
