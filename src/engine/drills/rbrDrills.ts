// Reharm by rule (k-rbr, docs/SPEC-REHARM.md v2): the family, its material and its take grader. The rules and their
// checks are in ../reharmRules.ts (re-exported by reharm.ts); nothing here decides a rule.
//
//   • Family `k-rbr`: one level per rule that has material (rb-chorale waits for the edition check G-R8). Step
//     `k-rbr-N` = RBR_RULES[N − 1]; content tier = the rule's level (9 = beyond Level 8). Item = rule × key.
//   • Material (SPEC §9): generated single notes and held-note cells (a pitch is not a composition) and the songbook's
//     public-domain tunes (`own` tunes never). A tune enters a rule's set only when the solver finds an answer and a
//     strong note the tonic does not hold (the solvability filter is a test, not a hand list).
//   • The scope per stage (§5): S1 a single note / a short cell, S2 a 4-bar phrase, S3 the whole tune, S4 a fresh phrase
//     in tempo. The stage and the pinned tune ride in the take's fresh salt (`rbr:<stage>:<tune>:…`, freshCall.ts), never
//     in the item id; no salt = S4 on the item's own seed.
//   • Slots (§7.1): one per bar to Level 3, one per half bar from Level 4 in 4/4, one per note for rb-per-note. The strong
//     note is the slot's first note; other strong notes (beats 1 and 3 in 4/4, notes of a beat or longer) are `also`.
//   • The take: clusters of onsets within RB_CLUSTER_MS (a guess, §9) fill the slots in order when untimed, else each
//     cluster goes to the slot whose start it is nearest to within one beat; graded by gradeRule.

import { spreadRoom, type LevelLimits } from '../verdict/levelLimits';
import { spreadSay } from '../verdict/say';
import type { Drill, DrillSpec, ExpNote, NoteResult, PlayedNote, TakeMetrics, Verdict } from './types';
import type { FamilyDef, LevelDef } from './generate';
import { itemIdOf } from './generate';
import { expTimeMs, npsOf, soloIndependence, tempoBand, thresholds } from './analyze';
import { decisionShare, verdictOf } from '../verdict/bar';
import { playedLhParts } from './lhParts';
import { RBR_BY_ID, RBR_RULES, gradeRule, rbChordName, rbrOfStep, rbrStepId, solveRule, rbCarries, type RbCtx, type RbRule, type RbSlot, type RbQ } from '../reharmRules';
import { SONGBOOK, songChords, songNotes, type SongDef } from '../../content/songbook';
import { rootName, sharpKey } from '../commonTone';

type T2 = { en: string; he: string };
const pc = (n: number): number => ((n % 12) + 12) % 12;
const SIG = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** All 12 keys round the cycle of 4ths, C first. */
const KEYS = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];
/** Onsets this close make one chord (a guess, SPEC §9; calibration on the two calibration accounts). */
export const RB_CLUSTER_MS = 80;
/** Tempo targets by level (♩; guesses, SPEC §9): the floor, then the target. */
export const rbTempo = (level: number): [number, number] => (level <= 3 ? [40, 60] : level <= 5 ? [50, 80] : [60, 100]);
/** SOLO v0.6 §10.1 (owner 2026-12-16; replaces REHARM §7.1 "from Level 4"): the learner plays the melody at every level;
 *  the app playing it is only the S0 scaffold stage (rbrCycle.ts), never a passing take. */
export const rbTop = (_level: number): boolean => true;

/** SOLO v0.6 §10.1: S0 = the scaffold before S1 in the rule's first key (the app plays the melody, the learner the chords). */
export type RbStage = 0 | 1 | 2 | 3 | 4;
export type RbScope = 'note' | 'cell' | 'phrase' | 'whole';
/** The scope each stage plays (§5): role rules at note scope skip S2–S3 (straight to S4 on notes). */
export function scopeOf(rule: RbRule, stage: RbStage): RbScope {
  if (rule.scope === 'note') return stage <= 1 || stage === 4 ? 'note' : stage === 2 ? 'phrase' : 'whole';
  if (rule.scope === 'cell') return stage === 3 ? 'phrase' : 'cell';
  return stage <= 1 ? 'cell' : stage === 3 ? 'whole' : 'phrase';
}
/** Note-scope rules below Level 2 have no phrase stages (S1 then S4, §5). */
export const skipsRubatoStages = (rule: RbRule): boolean => rule.scope === 'note' && rule.level <= 1;

// ───────────────────────────── material ─────────────────────────────

/** The songbook tunes a rule may use: public domain (never `own`), the rule's mode, 2–4 beats a bar. */
export const rbTunes = (rule: RbRule): SongDef[] =>
  SONGBOOK.filter((s) => !s.own && !s.pattern && s.meter >= 2 && s.meter <= 4 && (rule.mode === 'both' || (rule.mode === 'minor') === !!s.minor));

export interface RbMaterial {
  /** 'note:…' / 'cell:…' / a songbook id. */
  id: string;
  tune?: SongDef;
  slots: RbSlot[];
  /** Slot start beats. */
  at: number[];
  melody: { beat: number; dur: number; midi: number }[];
  meter: number;
  beats: number;
  minor: boolean;
}

function rand(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const MAJ = [0, 2, 4, 5, 7, 9, 11];
const NMIN = [0, 2, 3, 5, 7, 8, 10];
/** A melody pitch of pc in [lo, lo + 11]. */
const inOct = (p: number, lo: number): number => lo + pc(p - lo);
const QOF: Record<string, RbQ> = { maj: 'M', min: 'm', dim: 'dim', dom7: '7', min7: 'm7', maj7: 'maj7' };

/** The tune as slots in a key (bars `from`…`to`, exclusive): strong notes per slot, its own chords as the original. */
export function slotsOfTune(t: SongDef, key: number, level: number, perNote: boolean, from = 0, to = Infinity, weak = false): RbMaterial | null {
  const ns = songNotes(t).filter((n) => n.bar >= from && n.bar < to);
  const ss = ns.map((n) => n.semi).filter((x): x is number => x !== null);
  if (!ss.length) return null;
  const top = rbTop(level);
  const lo = top ? 62 : 64;
  // the octave that puts the lowest melody note at or above lo
  const base = key + 12 * Math.ceil((lo - key - Math.min(...ss)) / 12);
  const ch = songChords(t);
  const per = !perNote && level >= 4 && t.meter === 4 ? 2 : t.meter;
  const slots: RbSlot[] = [];
  const at: number[] = [];
  const t0 = from * t.meter;
  const bars = Math.min(to, Math.max(...ns.map((n) => n.bar)) + 1) - from;
  const phraseEnds = new Set([...(t.phrases ?? []).map((b) => b - 1), from + bars - 1]);
  const sounding = ns.filter((n) => n.semi !== null);
  const starts = perNote ? sounding.map((n) => n.at) : Array.from({ length: Math.round((bars * t.meter) / per) }, (_, k) => t0 + k * per);
  starts.forEach((b0, k) => {
    const b1 = perNote ? b0 + 1e-6 : b0 + per;
    const inSlot = sounding.filter((n) => (perNote ? Math.abs(n.at - b0) < 1e-6 : n.at >= b0 - 1e-6 && n.at < b1 - 1e-6));
    // a slot that starts in a held note takes the note sounding at its start
    const held = sounding.find((n) => n.at < b0 - 1e-6 && n.at + n.beats > b0 + 1e-6);
    const first = held ?? inSlot[0];
    if (!first) return;
    const strong = inSlot.filter((n) => n !== first && (n.beats >= 1 - 1e-6 || (t.meter === 4 && Math.abs(((n.at - t0) % 4) - 2) < 1e-6)));
    const c = [...ch].reverse().find((x) => x.at <= b0 + 1e-6);
    const bar = Math.floor((b0 - t0) / t.meter + 1e-6);
    // rb-nct (SPEC-HARMONIZE §3.5): the slot's weak notes, each with the melody notes before and after it
    const weakNs = weak ? inSlot.filter((n) => n !== first && !strong.includes(n)) : [];
    const nb = (n: (typeof sounding)[number], d: number): number | null => {
      const j = sounding.indexOf(n) + d;
      return j >= 0 && j < sounding.length ? base + sounding[j].semi! : null;
    };
    slots.push({
      m: base + first.semi!,
      bar,
      ...(phraseEnds.has(from + bar) && (k === starts.length - 1 || Math.floor((starts[k + 1] - t0) / t.meter + 1e-6) !== bar) ? { end: true } : {}),
      ...(c ? { orig: { root: pc(key + c.root), q: QOF[c.quality] } } : {}),
      ...(strong.length ? { also: strong.map((n) => base + n.semi!) } : {}),
      ...(weakNs.length ? { weak: weakNs.map((n) => ({ m: base + n.semi!, prev: nb(n, -1), next: nb(n, 1) })) } : {}),
    });
    at.push(b0 - t0);
  });
  if (!slots.length) return null;
  const melody = sounding.map((n) => ({ beat: n.at - t0, dur: n.beats, midi: base + n.semi! }));
  return { id: t.id, tune: t, slots, at, melody, meter: t.meter, beats: bars * t.meter, minor: !!t.minor };
}

const PRIOR = new Map<string, number>();
/**
 * SPEC-HARMONIZE §5.2 (axes A1, A2, A5 inside a stage): a tune's static difficulty prior, d(t) = 2 · (chromatic strong
 * notes ÷ strong notes) + (slots a bar − 1) + log2(bars ÷ 8). The weights are the spec's guesses [P].
 */
export function tunePrior(t: SongDef, level: number, perNote: boolean): number {
  const id = `${t.id}:${level}:${perNote}`;
  let d = PRIOR.get(id);
  if (d === undefined) {
    const m = slotsOfTune(t, 0, level, perNote);
    const scale = t.minor ? [0, 2, 3, 5, 7, 8, 10, 11] : MAJ;
    const strong = m ? m.slots.flatMap((s) => [s.m, ...(s.also ?? [])]) : [];
    const chrom = strong.filter((p) => !scale.includes(pc(p))).length;
    const bars = m ? Math.max(1, m.beats / m.meter) : 8;
    d = 2 * (strong.length ? chrom / strong.length : 0) + ((m?.slots.length ?? bars) / bars - 1) + Math.log2(bars / 8);
    PRIOR.set(id, d);
  }
  return d;
}

/** Generated material: single notes of the key, one a bar, or one held note (cells). */
function generated(rule: RbRule, key: number, level: number, scope: 'note' | 'cell', r: () => number, n: number): RbMaterial {
  const minor = rule.mode === 'minor';
  const scale = minor ? NMIN : MAJ;
  const lo = rbTop(level) ? 62 : 64;
  const held = inOct(key + scale[Math.floor(r() * 7)], lo);
  const ms = Array.from({ length: n }, () => (scope === 'cell' ? held : inOct(key + scale[Math.floor(r() * 7)], lo)));
  // a rule that reads the given chord (negative harmony) gets one per slot: a diatonic chord of the key, so a held note
  // sits over changing chords; a generated note or cell has no tune to take them from
  const givens: { root: number; q: RbQ }[] = (minor ? [[0, 'm'], [5, 'm'], [7, '7'], [3, 'M'], [8, 'M']] : [[0, 'M'], [5, 'M'], [7, '7'], [2, 'm7'], [9, 'm7']]).map(([d, q]) => ({ root: pc(key + (d as number)), q: q as RbQ }));
  const slots: RbSlot[] = ms.map((m, i) => ({ m, bar: i, ...(rule.needsOrig ? { orig: givens[Math.floor(r() * givens.length)] } : {}), ...(i === n - 1 ? { end: true } : {}) }));
  return { id: `${scope}:${ms.map(pc).join('.')}`, slots, at: ms.map((_, i) => i * 4), melody: ms.map((m, i) => ({ beat: i * 4, dur: 4, midi: m })), meter: 4, beats: n * 4, minor };
}

/** A context for the rule's checks from material. */
export const ctxOf = (rule: RbRule, key: number, mat: RbMaterial, param?: string | number): RbCtx => ({ key, minor: mat.minor, slots: mat.slots, top: rbTop(Math.min(8, rule.level)), ...(param !== undefined ? { param } : {}) });

/** The tonic holds every strong note: a tonic-only take would pass, so the material does not test the rule. */
const tonicHoldsAll = (mat: RbMaterial, key: number): boolean => mat.slots.every((s) => rbCarries(key, mat.minor ? 'm' : 'M', s.m) && (s.also ?? []).every((a) => rbCarries(key, mat.minor ? 'm' : 'M', a)));

/** Is the material usable for the rule (solvable; for phrases, a strong note the tonic does not hold)? */
export function usable(rule: RbRule, key: number, mat: RbMaterial, param?: string | number): boolean {
  if (mat.slots.length < rule.minSlots) return false;
  if ((mat.id.startsWith('note:') || mat.tune) && mat.slots.length > 1 && tonicHoldsAll(mat, key) && rule.kind === 'vocab') return false;
  // rb-nct tests weak notes: the material carries at least one
  if (rule.id === 'rb-nct' && !mat.slots.some((s) => s.weak?.length)) return false;
  return solveRule(rule, ctxOf(rule, key, mat, param)) !== null;
}

/**
 * The take's material: generated notes / cells, or a tune (a 4-bar phrase or the whole tune), drawn from `seed`; `tune`
 * pins the tune (a rubato stage keeps its tune until its clean run). Null when nothing fits (the rule has no material in
 * this key yet).
 */
export function rbrMaterial(rule: RbRule, key: number, scope: RbScope, seed: string, o: { tune?: string; param?: string | number } = {}): RbMaterial | null {
  const r = rand(`${rule.id}:${key}:${scope}:${seed}`);
  const level = Math.min(8, rule.level);
  const perNote = rule.id === 'rb-per-note';
  if (scope === 'note' || scope === 'cell') {
    const n = scope === 'note' ? Math.max(rule.minSlots, 4) : Math.max(rule.minSlots, rule.scope === 'phrase' ? 2 : 4);
    if (scope === 'cell' && rule.scope === 'phrase') {
      // a phrase rule's short cell: the end of a tune phrase (its cadence bars)
      const m = rbrMaterial(rule, key, 'phrase', seed, o);
      if (!m) return null;
      const lastBars = new Set(m.slots.map((s) => s.bar)).size;
      const keepFrom = Math.max(0, lastBars - Math.max(2, Math.ceil(rule.minSlots / (m.slots.length / lastBars))));
      const idx = m.slots.map((s, i) => (s.bar >= keepFrom ? i : -1)).filter((i) => i >= 0);
      const cut: RbMaterial = { ...m, slots: idx.map((i) => ({ ...m.slots[i], bar: m.slots[i].bar - keepFrom })), at: idx.map((i) => m.at[i] - keepFrom * m.meter), melody: m.melody.filter((x) => x.beat >= keepFrom * m.meter).map((x) => ({ ...x, beat: x.beat - keepFrom * m.meter })), beats: m.beats - keepFrom * m.meter };
      return usable(rule, key, cut, o.param) ? cut : m;
    }
    for (let tries = 0; tries < 24; tries++) {
      const m = generated(rule, key, level, scope, r, n);
      if (usable(rule, key, m, o.param)) return m;
    }
    return null;
  }
  const tunes = rbTunes(rule).filter((t) => !o.tune || t.id === o.tune);
  // SPEC-HARMONIZE §5.2: the static prior d(t) sorts the tunes, easy first; the seeded draw (one unit) keeps takes apart
  const order = tunes.map((t) => ({ t, k: tunePrior(t, level, perNote) + r() })).sort((a, b) => a.k - b.k).map((x) => x.t);
  const weak = rule.id === 'rb-nct';
  for (const t of order) {
    if (scope === 'whole') {
      const bars = songNotes(t).reduce((a, n) => Math.max(a, n.bar + 1), 0);
      if (bars > 32) continue;
      const m = slotsOfTune(t, key, level, perNote, 0, Infinity, weak);
      if (m && usable(rule, key, m, o.param)) return m;
      continue;
    }
    const starts = [0, ...(t.phrases ?? [])];
    for (const b of starts.map((x) => ({ x, k: r() })).sort((a, c) => a.k - c.k).map((y) => y.x)) {
      const m = slotsOfTune(t, key, level, perNote, b, b + 4, weak);
      if (m && m.beats === 4 * m.meter && usable(rule, key, m, o.param)) return { ...m, id: `${t.id}@${b}` };
    }
  }
  return null;
}

// ───────────────────────────── the family ─────────────────────────────

const t2 = (en: string, he: string): T2 => ({ en, he });
/** The rules served as steps: every rule with material (rb-chorale waits). */
export const RBR_SERVED: readonly RbRule[] = RBR_RULES.filter((r) => !r.waits);

export function rbrFamily(): FamilyDef {
  const levels: LevelDef[] = RBR_SERVED.map((r) => ({
    id: rbrStepId(r),
    level: r.step,
    title: r.name,
    // option k = params[k] keeps its id; a param naming a rule beyond Level 8 is not served (rb-sight: a rule of L6–L8,
    // SPEC-HARMONIZE §7 — rb-constant moved to 8+)
    specs: (r.params ?? [undefined]).flatMap((p, k) => (typeof p === 'string' && (RBR_BY_ID.get(p)?.level ?? 0) > 8 ? [] : [{ family: 'k-rbr', kind: r.id, hands: 'RL', ...(r.params ? { option: k } : {}), ...(r.mode === 'minor' ? { minor: true } : {}), tempo: rbTempo(r.level)[0] }])),
    keys: KEYS,
    tempo: rbTempo(r.level),
  }));
  return { id: 'k-rbr', title: t2('Reharm by rule', 'הרמון מחדש לפי כלל'), levels };
}

/** The stage and pinned tune a take's salt carries (`rbr:<stage>:<tune|->:<rest>`); no salt = S4 on the item seed. */
export function parseRbSalt(salt: string | undefined): { stage: RbStage; tune?: string; seed: string } {
  const m = /^rbr:([0-4]):([^:]*):(.*)$/.exec(salt ?? '');
  if (!m) return { stage: 4, seed: salt ?? '' };
  return { stage: Number(m[1]) as RbStage, ...(m[2] && m[2] !== '-' ? { tune: m[2] } : {}), seed: m[3] };
}
export const rbSalt = (stage: RbStage, tune: string | undefined, rest: string): string => `rbr:${stage}:${tune ?? '-'}:${rest}`;

/** The keys generator (generate.ts routes `k-rbr` here). */
export function genRbr(s: DrillSpec): Drill {
  const rule = RBR_BY_ID.get(s.kind) ?? rbrOfStep(s.kind)!;
  const key = pc(s.key);
  const param = rule.params ? rule.params[(s.option ?? 0) % rule.params.length] : undefined;
  const { stage, tune, seed } = parseRbSalt(s.salt);
  const scope = scopeOf(rule, skipsRubatoStages(rule) && (stage === 2 || stage === 3) ? 4 : stage);
  const mat = rbrMaterial(rule, key, scope, seed || itemIdOf(s), { tune, param }) ?? rbrMaterial(rule, key, scope === 'whole' ? 'phrase' : 'note', seed || itemIdOf(s), { param });
  const level = Math.min(8, rule.level);
  // S0 (SOLO v0.6 §10.1): the app plays the melody; from S1 on the learner plays it on top
  const top = stage === 0 ? false : rbTop(level);
  const fl = !sharpKey(mat?.minor ? key + 3 : key);
  const kn = rootName(key, fl) + (mat?.minor ? 'm' : '');
  const card = rule.card(param);
  const notes: ExpNote[] = (mat?.melody ?? []).map((n) => ({ pitch: n.midi, beat: n.beat, dur: n.dur, hand: 'R' as const, ...(top ? {} : { accent: false }) }));
  const ctx = mat ? { ...ctxOf(rule, key, mat, param), top } : { key, top, slots: [] };
  const meter = mat?.meter ?? 4;
  const bars = Math.max(1, Math.round((mat?.beats ?? 4) / meter));
  // a rule that reads the given chords shows them (rb-func-sub, rb-negative: SPEC-HARMONIZE §4.5 "the given chords shown")
  const chart = Array.from({ length: bars }, (_, b) => {
    if (!rule.needsOrig || !mat) return '?';
    const names = [...new Set(mat.slots.filter((sl) => sl.bar === b && sl.orig).map((sl) => rbChordName(sl.orig!, ctx)))];
    return names.length ? names.join(' ') : '?';
  });
  const sp: DrillSpec = { ...s, key, ...(mat?.minor ? { minor: true } : {}) };
  return {
    spec: sp,
    itemId: itemIdOf(s),
    title: t2(`${card.en} · ${kn}`, `${card.he} · ${'⁨'}${kn}${'⁩'}`),
    notes,
    beats: mat?.beats ?? 4,
    meter,
    keySig: SIG[mat?.minor ? pc(key + 3) : key],
    goal: { evenness: false, hands: true, rbr: { rule: rule.id, ...(param !== undefined ? { param } : {}), ctx, at: mat?.at ?? [], stage, ...(mat?.tune ? { tune: mat.tune.id } : {}), material: mat?.id ?? 'none' } },
    startBpm: s.tempo ?? rbTempo(level)[0],
    chart,
    tonic: { key, ...(mat?.minor ? { minor: true } : {}) },
  };
}

// ───────────────────────────── the take ─────────────────────────────

/** The goal a k-rbr drill carries (types.ts DrillGoal.rbr). */
export interface RbrGoal {
  rule: string;
  param?: string | number;
  ctx: RbCtx;
  /** Slot start beats. */
  at: number[];
  stage: RbStage;
  tune?: string;
  material: string;
}

/** The voicing of each slot: onsets within RB_CLUSTER_MS make one chord (keys still held from before join it). */
export function clustersToSlots(g: RbrGoal, drill: Drill, bpm: number, played: PlayedNote[], rubato: boolean): { voicings: number[][]; onsets: (number | null)[]; extra: number; tops: (PlayedNote | null)[] } {
  const ps = played.slice().sort((a, b) => a.on - b.on);
  const groups: { t: number; notes: PlayedNote[] }[] = [];
  for (const p of ps) {
    const last = groups[groups.length - 1];
    if (last && p.on - last.t <= RB_CLUSTER_MS) last.notes.push(p);
    else groups.push({ t: p.on, notes: [p] });
  }
  // from Level 4 the melody's passing notes between slots are the learner's too: a single note is never a chord
  const chords = g.ctx.top ? groups.filter((gr) => gr.notes.length >= 2) : groups;
  const n = g.ctx.slots.length;
  const slots: ({ t: number; notes: PlayedNote[] } | null)[] = Array.from({ length: n }, () => null);
  let extra = 0;
  if (rubato) chords.forEach((gr, i) => (i < n ? (slots[i] = gr) : (extra += 1)));
  else {
    const T = g.at.map((b) => expTimeMs(drill, b, bpm));
    const win = 60000 / bpm;
    for (const gr of chords) {
      let k = -1;
      let best = Infinity;
      T.forEach((x, i) => {
        const d = Math.abs(gr.t - x);
        if (d < best && d <= win && !slots[i]) (best = d), (k = i);
      });
      if (k >= 0) slots[k] = gr;
      else extra += 1;
    }
  }
  const voicings = slots.map((sl) => {
    if (!sl) return [];
    const held = ps.filter((p) => !sl.notes.includes(p) && p.on < sl.t - 30 && (p.off === null || p.off === undefined || p.off > sl.t + 100));
    return [...new Set([...sl.notes, ...held].map((p) => p.pitch))].sort((a, b) => a - b);
  });
  // the slot's top note: the staff marks the slot's melody note with it (kept / broke the rule)
  const tops = slots.map((sl) => (sl ? sl.notes.reduce((a, b) => (b.pitch > a.pitch ? b : a)) : null));
  return { voicings, onsets: slots.map((sl) => (sl ? sl.t : null)), extra, tops };
}

const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]): number => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
};

/** One take of a k-rbr item: the rule per slot (reharmRules.gradeRule) + the frozen timing window on chord onsets (S4). */
export function analyzeRbrTake(drill: Drill, bpm: number, played: PlayedNote[], opts: { rubato?: boolean; room?: LevelLimits } = {}): TakeMetrics {
  const g = drill.goal.rbr!;
  const rule = RBR_BY_ID.get(g.rule)!;
  const rubato = !!opts.rubato;
  const { voicings, onsets, extra, tops } = clustersToSlots(g, drill, bpm, played, rubato);
  const gr = gradeRule(rule, g.ctx, voicings);
  const n = g.ctx.slots.length;
  // SPEC-TAKE-VERDICT §5: the unit is a decision (nobody wrote these chords): THE bar, of the slots
  const accuracy = decisionShare(gr.kept, n);
  const T = g.at.map((b) => expTimeMs(drill, b, bpm));
  const devs = onsets.map((o, k) => (o !== null && !rubato ? o - T[k] : null));
  const dv = devs.filter((d): d is number => d !== null);
  const nps = npsOf(drill, bpm);
  const every = thresholds(tempoBand(nps));
  const th = opts.room ? { ...every, sd: Math.max(every.sd, spreadRoom(opts.room, 1000 / Math.max(0.1, nps), 60000 / bpm)), hands: Math.max(every.hands, opts.room.hands) } : every;
  const timingSD = !rubato && dv.length >= 3 ? sd(dv) : null;
  // (a rule about the whole row, a sequence that broke, is the exercise's own ask beside its slots)
  const verdict: Verdict = verdictOf({ right: accuracy, worst: timingSD === null ? 0 : timingSD / th.sd, faults: gr.seq ? 1 : 0 });
  const why = !gr.clean || verdict === 'clean' ? gr.line : spreadSay(timingSD ?? 0);
  const whyAim = verdict === 'clean' ? undefined : !gr.clean ? rule.card(g.param) : { en: `under ${Math.round(th.sd)} ms`, he: `מתחת ל־${Math.round(th.sd)} ms` };
  // per-bar marks: each slot's strong melody note carries its slot's verdict (the legend: kept / broke the rule)
  // (a melody note between slots: the played note of that pitch, when there is one)
  const used = new Set<PlayedNote>();
  const perNote: NoteResult[] = drill.notes.map((e) => {
    const k = g.at.findIndex((b) => Math.abs(b - e.beat) < 1e-6);
    // (the melody's register is not part of the rule, so a passing note is found in any octave, the exact one first)
    const pl = k >= 0 ? tops[k] : (played.find((p) => p.pitch === e.pitch && !used.has(p)) ?? played.find((p) => (((p.pitch - e.pitch) % 12) + 12) % 12 === 0 && !used.has(p)) ?? null);
    if (pl) used.add(pl);
    return { exp: e, played: pl, dev: k >= 0 ? devs[k] : null, ok: k >= 0 ? gr.slots[k].ok : !!pl };
  });
  const vels = played.map((p) => p.vel);
  // SPEC-SOLO-PIANO §5.4 (shadow): a harmonize take holds both roles — the player's chords at their slots under the melody.
  // The independence check reads their onsets only, never the chord choice (SP4: the rule's grade above never reads it)
  const indep = soloIndependence(drill, bpm, perNote, played, { rubato }, { handsAbs: null, cvL: null, sdLim: th.sd, handsLim: th.hands, lhSlots: g.at.map((b, k) => ({ beat: b, t: T[k], on: onsets[k] })) });
  // SOLO v0.6 §10.2 item 3: the LH components the player put under the melody (a stride LH: bass + chord), each on its
  // own verdict; the also-records of the Harmonize home read them (subAreas.ts HOME_ALSO). Only when the learner plays the
  // melody (the S0 scaffold, the app on the melody, writes none)
  const lowMel = drill.notes.length ? Math.min(...drill.notes.map((x) => x.pitch)) : 60;
  const rootAt = (ms: number): number | null => {
    let k = -1;
    for (let i = 0; i < T.length; i++) if (T[i] <= ms + RB_CLUSTER_MS) k = i;
    const rd = k >= 0 ? gr.slots[k]?.read : undefined;
    return rd ? rd.root : null;
  };
  const parts = g.ctx.top && !rubato ? playedLhParts(played, { below: lowMel, clusterMs: RB_CLUSTER_MS, ruleClean: gr.clean, rootAt }) : null;
  return {
    ...(indep ? { indep } : {}),
    ...(parts ? { parts } : {}),
    bpm,
    nps,
    accuracy,
    wrong: extra,
    missing: gr.slots.filter((s) => s.miss === 'empty').length,
    timingMean: dv.length ? mean(dv) : null,
    timingSD,
    cvR: null,
    cvL: null,
    handsMean: null,
    handsAbs: null,
    chordSpread: null,
    velSD: null,
    velMean: vels.length ? mean(vels) : null,
    bandHit: null,
    slope: null,
    r2: null,
    accentGap: null,
    kot: null,
    kdr: null,
    hesitations: 0,
    glitches: [],
    chordToneOnBeats: null,
    voiceLeading: null,
    perNote,
    verdict,
    why,
    ...(whyAim ? { whyAim } : {}),
    rbr: { kept: gr.kept, of: n, ok: gr.slots.map((s) => s.ok), chords: gr.slots.map((s) => (s.read ? `${s.read.root}:${s.read.q}` : null)), trouble: gr.slots.map((s, i) => (s.ok ? -1 : g.ctx.slots[i].bar)).filter((b) => b >= 0).concat(gr.seq ? [g.ctx.slots[gr.seq.at]?.bar ?? 0] : []) },
  };
}
