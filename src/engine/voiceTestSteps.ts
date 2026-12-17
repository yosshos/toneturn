// The voice course's level-test steps (SPEC-LEVEL-TEST-ADAPTIVE v0.4 §2.1, §12): which vocal levels one take can
// probe (a usable item in the singer's range), the probe's item, and the voice starts a placed result writes (the first
// steps and the related families the probed areas prove). The search itself is the one engine (engine/levelTest/);
// voiceLevelTest.ts (its sections and bracket) is gone. Pure.

import { verdictAgainstPass } from './drills/analyze';
import { itemFits, type VocalItem, type VocalKind, type VoiceRange } from './vocal';
import { VOICE_FAMILIES, vocalLevelByRef } from './voiceFamilies';

export type Verdict = 'clean' | 'almost' | 'not';

/** Kinds a single take can't measure here (several takes, free shapes, not measured, or set up by hand). */
const SKIP: VocalKind[] = ['range', 'vibrato-register', 'scat'];
/**
 * Scat items one take does judge (voiceGrade.gradeScat): v-impro's call and response (each answer graded against the
 * call's chords and pulse), its chord tones on beat 1, and the pentatonic inside its scale (share in the scale, chord
 * tones on the strong beats, the ending, the pulse) — eight bars, graded once, like a song take. Jazz scat elsewhere
 * (guide tones over a whole form, trading fours) stays out of the test.
 */
const ONE_TAKE_SCAT: Record<string, NonNullable<VocalItem['scat']>['mode'][]> = { 'v-impro': ['trade', 'landing', 'scale', 'motif'] };

/** A probe's take: its level ref, its place in the family (1-based), the item sung and the level's pass mark. */
export interface VoiceRung {
  level: number;
  pos: number;
  item: VocalItem;
  pass: number;
}

export const usableVoiceItem = (it: VocalItem, family = '') =>
  (!SKIP.includes(it.kind) || (it.kind === 'scat' && !!it.scat && (ONE_TAKE_SCAT[family] ?? []).includes(it.scat.mode))) &&
  !(it.song && (it.song.mine || it.song.recital || it.song.rubato || it.song.freeUntil !== undefined || it.song.read));

/** The item a probe of `vocal:<ref>` sings in this range (null: none one take can judge). */
export function voiceRungOf(ref: number, range: VoiceRange): VoiceRung | null {
  const lv = vocalLevelByRef(ref);
  const f = VOICE_FAMILIES.find((x) => x.refs.includes(ref));
  const item = lv?.items.find((it) => usableVoiceItem(it, f?.id ?? '') && itemFits(it, range));
  return lv && item && f ? { level: ref, pos: f.refs.indexOf(ref) + 1, item, pass: lv.pass } : null;
}

/** A take against its level's pass mark: clean, "almost" (within 15 points), or not yet. */
export const verdictOf: (score: number, pass: number) => Verdict = verdictAgainstPass;

/** A vocal level's rating: the mean of its items' ratings (undefined when they carry none). */
const levelRating = (ref: number): number | undefined => {
  const ds = (vocalLevelByRef(ref)?.items ?? []).map((x) => x.difficulty).filter((x): x is number => typeof x === 'number');
  return ds.length ? ds.reduce((a, b) => a + b, 0) / ds.length : undefined;
};
/** Which sections prove which first steps: held / slid / echoed notes, the rhythm sung back, the first song. */
const FIRST_PROOF: Record<'pitch' | 'time' | 'song', string[]> = {
  pitch: ['v-pitch', 'v-breath', 'v-dyn', 'v-ear', 'v-scale', 'v-sight', 'v-agility', 'v-arp2', 'v-runs'],
  time: ['v-time', 'v-jazz1'],
  song: ['v-songs', 'v-jazz1', 'v-pop', 'v-standards'],
};
const proofOf = (ref: number): keyof typeof FIRST_PROOF => {
  const ks = (vocalLevelByRef(ref)?.items ?? []).map((x) => x.kind);
  return ks.includes('song') ? 'song' : ks.includes('time') ? 'time' : 'pitch';
};

/**
 * The first steps (v-first, not a section of its own) after the test: a level is ✓ when a passed step of a section that
 * proves it is at least as hard — any passed pitch step proves holding, sliding and echoing a note (v-first 1–4, 6), a
 * passed time step the rhythm sung back (5), a passed song step the four-bar song (7). Starts are 1-based places in
 * the families (the test's own, before savedVoiceStart); the result may pass the family's end (every first step ✓).
 * Null when nothing is proved.
 */
export function firstStepsStart(starts: Record<string, number>): number | null {
  const top: Record<keyof typeof FIRST_PROOF, number> = { pitch: -Infinity, time: -Infinity, song: -Infinity };
  for (const [k, fams] of Object.entries(FIRST_PROOF) as [keyof typeof FIRST_PROOF, string[]][])
    for (const fid of fams) {
      const f = VOICE_FAMILIES.find((x) => x.id === fid);
      const start = starts[fid] ?? 1;
      if (!f) continue;
      f.refs.slice(0, Math.max(0, start - 1)).forEach((ref) => (top[k] = Math.max(top[k], levelRating(ref) ?? -Infinity)));
    }
  const first = VOICE_FAMILIES.find((x) => x.id === 'v-first');
  if (!first) return null;
  let n = 0;
  for (const ref of first.refs) {
    const r = levelRating(ref);
    if (r === undefined || top[proofOf(ref)] < r) break;
    n++;
  }
  return n > 0 ? n + 1 : null;
}

/** The test's starts with the first steps it proved (a higher start already saved for v-first stays). */
export function withFirstSteps(starts: Record<string, number>): Record<string, number> {
  const s = firstStepsStart(starts);
  return s && s > (starts['v-first'] ?? 1) ? { ...starts, 'v-first': s } : starts;
}

/** The start as saved. SPEC-VOICE-2 §6.2: `before` = 0 in every family, so this is the identity. */
export function savedVoiceStart(_family: string, start: number): number {
  return Math.max(1, start);
}

/**
 * Families a section proves without a section of their own (owner 2026-11-19: every family is measured or placed by a
 * step that asks the same): harmony singing's held parts against a chord (v-harmony 1–3) are the ear section's own
 * harmony-hold steps. A level is ✓ when every item is of that kind and a passed step of it is at least as hard.
 */
const RELATED: { family: string; from: string; kind: VocalKind }[] = [{ family: 'v-harmony', from: 'v-ear', kind: 'harmony-hold' }];

/**
 * The levels of the related families the test's starts prove. SPEC-VOICE-2 §6.2: refs, not a start (in the new order
 * they are not the family's first levels); the test writes them as `placedlv` `vocal:<ref>`.
 */
export function withRelatedStarts(starts: Record<string, number>): number[] {
  const out: number[] = [];
  for (const rel of RELATED) {
    const src = VOICE_FAMILIES.find((x) => x.id === rel.from);
    const dst = VOICE_FAMILIES.find((x) => x.id === rel.family);
    if (!src || !dst) continue;
    let top = -Infinity;
    for (const ref of src.refs.slice(0, Math.max(0, (starts[rel.from] ?? 1) - 1)))
      if ((vocalLevelByRef(ref)?.items ?? []).some((x) => x.kind === rel.kind)) top = Math.max(top, levelRating(ref) ?? -Infinity);
    for (const ref of dst.refs) {
      const items = vocalLevelByRef(ref)?.items ?? [];
      const r = levelRating(ref);
      if (items.length && items.every((x) => x.kind === rel.kind) && r !== undefined && r <= top) out.push(ref);
    }
  }
  return out;
}
