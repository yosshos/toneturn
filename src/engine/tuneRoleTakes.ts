// A jazz tune's Role take on the piano (SPEC-STANDARDS-LIBRARY v1.8 §13.1, §13.2, §13.5, §14.4, §14.12): what each Role asks
// at the level being played, built from the shared engines only (one engine per concern, no new layer):
//
//   • Comp (two hands, no melody): a way from the Comping ladder (PIANO-DEPTH D §D1.3) at the level — each row is an
//     existing comp step (its level = contentTier of the step), played by the chart engine over the tune's whole form. The
//     tune's own comp way (its library item) wins when it is a row at or below the level.
//   • Improvise (RH improvises, LH roots): an improvisation stage of Improv · lines at or below the level and the learner's
//     Improv level (stageLadder.ts), its rule over the tune's whole form, one chorus (stageGen.ts `spec.tune`). The take is
//     the stage's item in its key: the Improv item of the take's rule (§13.5).
//   • Solo piano: an LH pattern of one Solo sub-area (Bass, LH harmony: existing steps' patterns written by the chart
//     engine; Chord melody, Harmonize: their own engines over the tune's PD head, k-harm / k-tune) + the RH: the tune's PD
//     melody when it has one (rights, §13.1), else an improvisation by the level's rule (the stage drill with the Solo LH).
//     The sub-area is the learner's pick, else the weakest open one (§14.12).
//
// Every take is one drill on the shared session frame (Drills); `level` = the level of what it asked (§13.2 item 1).
// Pure.

import type { StandardEntry } from '../content/standards/schema';
import { HEADS } from '../content/heads';
import { contentTier } from './contentTier';
import { generate } from './drills/generate';
import { headOfRef, type ChartVoicing, type CompRhythm } from './drills/chartDrills';
import type { Drill } from './drills/types';
import { phraseCount } from './heads';
import { STAGES, stageRunsIn, type ImprovStage } from './improv/stageLadder';
import { stageSpecOf } from './improv/stageGen';
import { isStraightStd } from './standardsLib';
import { hasPdMelody } from './tunes/rank';
import type { RealisationAsk } from './tunes/components';
import type { TakeVariant, TuneStore } from './tunes/takeStore';
import { tunePage } from './tunes/tunePage';
import type { TunesTrack } from './tunes/tunesTrack';

/** One way of a Role ladder: an existing step and how the chart engine plays it over a tune. */
export interface ChartWay {
  step: string;
  voicing: ChartVoicing;
  rhythm: CompRhythm;
  /** Only on a tune of this feel (quartal comping is modal material; two-hand ballad comping a ballad's). */
  only?: 'modal' | 'ballad';
}
/** A way played by its own engine over the tune's PD head (Chord melody: k-harm; Harmonize: k-tune). */
export interface HeadWay {
  step: string;
  family: 'k-harm' | 'k-tune';
  kind: string;
  /** The engine sets the head phrase by phrase (k-harm) or whole (k-tune). */
  phrased: boolean;
}

/** The Comping ladder (D §D1.3), rows that exist as steps and that the chart engine can play over a tune. */
export const COMP_WAYS: readonly ChartWay[] = [
  { step: 'k-first-11', voicing: 'root', rhythm: 'whole' }, // LH root, RH triad
  { step: 'k-comp-1', voicing: 'shell', rhythm: 'charleston' }, // Charleston
  { step: 'voicings-14', voicing: 'rootless', rhythm: 'charleston' }, // comping rhythms on standards
  { step: 'k-harrisline-8', voicing: 'rootless', rhythm: 'garland' }, // comping on 2+ and 4+
  { step: 'k-tune-2', voicing: 'guide', rhythm: 'charleston' }, // guide tones through the head
  { step: 'k-reharm-5', voicing: 'quartal', rhythm: 'charleston', only: 'modal' }, // modal comping
  { step: 'k-tune-4', voicing: 'rootless', rhythm: 'anticip' }, // rootless voicings through the head
  { step: 'k-gig-8', voicing: 'two-hand', rhythm: 'whole', only: 'ballad' }, // the whole ballad chart in two hands
  { step: 'k-ctx-13', voicing: 'two-hand', rhythm: 'charleston', only: 'ballad' }, // ballad comping in two hands
];

export type SoloSubId = 'bass' | 'lhharmony' | 'chordmelody' | 'reharm';
/** The Solo sub-areas' LH patterns over a tune (SOLO §4.2 the jazz column of the LH ladder; each an existing step, its
 *  level the step's content tier). */
export const SOLO_WAYS: Readonly<Record<'bass' | 'lhharmony', readonly ChartWay[]>> = {
  bass: [
    { step: 'k-lh-1', voicing: 'root', rhythm: 'whole' }, // the bass register: roots
    { step: 'accomp-2', voicing: 'walk-lh', rhythm: 'four' }, // walking bass: roots + approach
    { step: 'k-lh-10', voicing: 'stride-walk', rhythm: 'stride' }, // walking 10ths
  ],
  lhharmony: [
    { step: 'k-lh-4', voicing: 'shell', rhythm: 'whole' }, // two-note shells 3-7
    { step: 'k-lh-8', voicing: 'stride-single', rhythm: 'stride' }, // shell stride (mixed: also Bass)
    { step: 'k-comp-1', voicing: 'shell', rhythm: 'charleston' }, // LH Charleston
    { step: 'accomp-3', voicing: 'stride-octave', rhythm: 'stride' }, // stride: octaves (mixed: also Bass)
    { step: 'voicings-14', voicing: 'rootless', rhythm: 'charleston' }, // LH comp patterns on standards
    { step: 'k-comp-7', voicing: 'rootless', rhythm: 'reverse' }, // rootless LH, free comping
    { step: 'accomp-4', voicing: 'stride-tenth', rhythm: 'stride' }, // stride with 10ths (mixed: also Bass)
    { step: 'voicings-17', voicing: 'rootless', rhythm: 'anticip' }, // the LH comps under the RH
    { step: 'accomp-18', voicing: 'stride-broken', rhythm: 'stride' }, // stride on standards: broken tenths
  ],
};
export const SOLO_HEAD_WAYS: Readonly<Record<'chordmelody' | 'reharm', readonly HeadWay[]>> = {
  chordmelody: [{ step: 'k-harm-13', family: 'k-harm', kind: 'hm-triad', phrased: true }], // triads under the melody
  reharm: [
    { step: 'k-tune-7', family: 'k-tune', kind: 'tn-rh1', phrased: false }, // tritone subs and extra ii–Vs
    { step: 'k-tune-8', family: 'k-tune', kind: 'tn-rh2', phrased: false }, // backdoor, passing dim, line cliché
  ],
};
/** The order a Solo sub-area is listed (the registry's TunesTrack lists the same four). */
export const SOLO_SUBS: readonly SoloSubId[] = ['bass', 'lhharmony', 'chordmelody', 'reharm'];

/** A way's level: the content tier of its step (never a copied number). */
export const wayLevel = (w: { step: string }): number => contentTier(w.step) ?? 0;

const fits = (w: ChartWay, rec: StandardEntry): boolean => !w.only || ('feel' in rec && rec.feel === w.only);
/** The highest rows at or below L, the take count rotating among equals (never the same take twice). */
function pickAt<T extends { step: string }>(rows: readonly T[], L: number, turn: number): T | null {
  const ok = rows.filter((r) => wayLevel(r) <= L);
  if (!ok.length) return null;
  const top = Math.max(...ok.map(wayLevel));
  const xs = ok.filter((r) => wayLevel(r) === top);
  return xs[((turn % xs.length) + xs.length) % xs.length];
}

/** §13.2 the comp way at level W: the tune's own way when it is a ladder row at or below W, else the ladder's pick. */
export function compWayAt(rec: StandardEntry, W: number, turn = 0, own?: { voicing: ChartVoicing; rhythm: CompRhythm }): ChartWay | null {
  const rows = COMP_WAYS.filter((w) => fits(w, rec));
  const mine = own && rows.find((w) => w.voicing === own.voicing && w.rhythm === own.rhythm && wayLevel(w) <= W);
  return mine ?? pickAt(rows, W, turn);
}

/** Stages whose rule runs over any tune's changes: Improv · lines, a written chart form (no calls, motifs, quick
 *  studies, unseen charts or trading), one feel (a rotating feel would turn the form to 3/4). */
const overATune = (st: ImprovStage): boolean => st.sub === 'lines' && (st.form.kind === 'chart' || st.form.kind === 'std') && st.feel !== 'rotate' && st.level <= 8;

/** §13.5 the improvisation rule of a take: a stage at or below W and the learner's Improv level, the highest, rotating. */
export function improvStageAt(rec: StandardEntry, W: number, improvLevel: number | null, turn = 0): number | null {
  const cap = Math.min(W, improvLevel ?? W);
  const xs = STAGES.map((st, i) => ({ st, i })).filter(({ st }) => overATune(st) && stageRunsIn(st, rec.home.minor) && st.level <= cap);
  if (!xs.length) return null;
  const top = Math.max(...xs.map((x) => x.st.level));
  const at = xs.filter((x) => x.st.level === top);
  return at[((turn % at.length) + at.length) % at.length].i;
}

const headIdx = (rec: StandardEntry): number => {
  const h = headOfRef(`std:${rec.id}`);
  return h ? HEADS.indexOf(h) : -1;
};

/** The Solo way a sub-area plays at W (its LH pattern, or its head engine's way); null: none at or below W. */
export function soloWayAt(sub: SoloSubId, W: number, turn = 0): ChartWay | HeadWay | null {
  return sub === 'bass' || sub === 'lhharmony' ? pickAt(SOLO_WAYS[sub], W, turn) : pickAt(SOLO_HEAD_WAYS[sub], W, turn);
}
/** The variant id a way records (the per-key rows read it back). */
export const wayId = (w: ChartWay | HeadWay): string => ('kind' in w ? w.kind : `${w.voicing}~${w.rhythm}`);

/** §14.12 the Solo sub-areas this tune can be played in at W (a pattern at or below W; Chord melody and Harmonize need the
 *  tune's PD head, and their engine must set it). */
export function soloSubsFor(rec: StandardEntry, W: number, now: Date = new Date()): SoloSubId[] {
  const out: SoloSubId[] = [];
  const four = rec.meter === 4;
  for (const sub of ['bass', 'lhharmony'] as const) if (four && pickAt(SOLO_WAYS[sub], W, 0)) out.push(sub);
  const melody = hasPdMelody(rec, now) && headIdx(rec) >= 0;
  for (const sub of ['chordmelody', 'reharm'] as const) if (melody && pickAt(SOLO_HEAD_WAYS[sub], W, 0) && headDrill(rec, sub, rec.home.key, W, 0)) out.push(sub);
  return out;
}

function headDrill(rec: StandardEntry, sub: 'chordmelody' | 'reharm', keyPc: number, W: number, turn: number): { drill: Drill; way: HeadWay } | null {
  const way = pickAt(SOLO_HEAD_WAYS[sub], W, turn);
  const idx = headIdx(rec);
  if (!way || idx < 0) return null;
  const n = way.phrased ? phraseCount(HEADS[idx]) : 1;
  // a phrase the engine cannot set (no note its voicings fit) is skipped: the next one is tried
  for (let k = 0; k < n; k++) {
    try {
      const drill = generate({ family: way.family, kind: way.kind, key: keyPc, hands: 'RL', option: idx * 16 + ((turn + k) % n) });
      return { drill, way };
    } catch {
      /* the next phrase */
    }
  }
  return null;
}

export type TuneRole = 'comp' | 'improvise' | 'solo';
export interface RolePlan {
  role: TuneRole;
  drill: Drill;
  variant: TakeVariant;
  /** The level of what the take asked (§13.2 item 1). */
  level: number;
  /** The step the way comes from (a ladder row), or the stage's step. */
  step: string;
  /** A realisation take: what it asked (its LH content, the rule's stage). */
  ask?: RealisationAsk;
  /** The improvisation rule's stage level (Improvise; a Solo take with an improvised RH). */
  stageLevel?: number;
}

export interface PlanInput {
  rec: StandardEntry;
  role: TuneRole;
  /** The key's tonic (pitch class); the tune keeps its mode. */
  keyPc: number;
  /** The level being played. */
  W: number;
  /** The learner's Improv level (the rule's cap; null: none yet). */
  improvLevel: number | null;
  /** The Solo sub-area picked (absent: the first the tune can be played in). */
  sub?: SoloSubId | null;
  /** Takes of this Role on this tune so far (rotates ways and rules of one level). */
  turn?: number;
  /** The tune's own comp way (its library item's chart way). */
  ownWay?: { voicing: ChartVoicing; rhythm: CompRhythm };
  now?: Date;
}

const LH_OF: Partial<Record<ChartVoicing, RealisationAsk['content']['lh']>> = { root: 'bassline', 'walk-lh': 'bassline', 'stride-walk': 'tenths', 'stride-single': 'mixed', 'stride-tenth': 'mixed', 'stride-octave': 'mixed', 'stride-broken': 'mixed' };
const chartFamily = (v: ChartVoicing) => (v.startsWith('stride') || v === 'walk-lh' ? 'accomp' : 'voicings');

/** The take a Role asks at W in a key (null: the Role cannot be played on this tune at W). */
export function planRoleTake(i: PlanInput): RolePlan | null {
  const { rec, W } = i;
  const turn = i.turn ?? 0;
  const interval = (((i.keyPc - rec.home.key) % 12) + 12) % 12;
  const swing = !isStraightStd(rec.id);
  const stageTake = (lh?: ChartWay) => {
    const si = improvStageAt(rec, W, i.improvLevel, turn);
    if (si === null) return null;
    const drill = generate({ ...stageSpecOf(si, rec.home.minor), key: i.keyPc, ...(rec.home.minor ? { minor: true } : {}), tune: { std: rec.id, ...(lh ? { lh: `${lh.voicing}~${lh.rhythm}` } : {}) } });
    return { drill, si, stageLevel: STAGES[si].level };
  };
  if (i.role === 'comp') {
    const way = compWayAt(rec, W, turn, i.ownWay);
    if (!way) return null;
    const drill = generate({ family: chartFamily(way.voicing), kind: `chart~std:${rec.id}~${way.voicing}~${way.rhythm}~comp~form`, key: interval, hands: 'RL', swing });
    return { role: 'comp', drill, variant: { id: wayId(way) }, level: wayLevel(way), step: way.step };
  }
  if (i.role === 'improvise') {
    const t = stageTake();
    if (!t) return null;
    return { role: 'improvise', drill: t.drill, variant: { id: `rule:${STAGES[t.si].code}` }, level: t.stageLevel, step: `k-istage-${t.si + 1}`, stageLevel: t.stageLevel };
  }
  // Solo piano
  const subs = soloSubsFor(rec, W, i.now);
  const sub = i.sub && subs.includes(i.sub) ? i.sub : subs[0];
  if (!sub) return null;
  if (sub === 'chordmelody' || sub === 'reharm') {
    const h = headDrill(rec, sub, i.keyPc, W, turn);
    if (!h) return null;
    return { role: 'solo', drill: h.drill, variant: { id: wayId(h.way), sub, rh: 'melody' }, level: wayLevel(h.way), step: h.way.step, ask: { content: { lh: 'voicings', ...(sub === 'chordmelody' ? { voicedMelody: true } : { reharm: true }) }, whole: true } };
  }
  const way = pickAt(SOLO_WAYS[sub], W, turn);
  if (!way) return null;
  const lh: RealisationAsk['content']['lh'] = LH_OF[way.voicing] ?? (way.rhythm === 'whole' ? 'voicings' : 'comprhythm');
  const vid = wayId(way);
  // the RH by rights (§13.1): the PD melody when the tune has one, else an improvisation by the level's rule
  if (hasPdMelody(rec, i.now) && headOfRef(`std:${rec.id}`)) {
    const drill = generate({ family: chartFamily(way.voicing), kind: `chart~std:${rec.id}~${way.voicing}~${way.rhythm}~head~form`, key: interval, hands: 'RL', swing });
    return { role: 'solo', drill, variant: { id: vid, sub, rh: 'melody' }, level: wayLevel(way), step: way.step, ask: { content: { lh } } };
  }
  const t = stageTake(way);
  if (!t) return null;
  return { role: 'solo', drill: t.drill, variant: { id: vid, sub, rh: 'improv' }, level: wayLevel(way), step: way.step, stageLevel: t.stageLevel, ask: { content: { lh }, stageLevel: t.stageLevel } };
}

/** The Roles of a track (its ids, in order) a take can be planned for on this tune at W: the only ones a picker offers. Comping
 *  starts at Level 2 (COMP_WAYS); the daily workout offered it to every learner and its start led nowhere (2026-12-23). */
export const playableRoles = (roles: readonly string[], i: Pick<PlanInput, 'rec' | 'W' | 'improvLevel'>): string[] =>
  roles.filter((r) => {
    if (r !== 'comp' && r !== 'improvise' && r !== 'solo') return false;
    const k = `${i.rec.id}|${r}|${i.W}|${i.improvLevel}`;
    if (!PLANNED.has(k)) PLANNED.set(k, planRoleTake({ ...i, role: r, keyPc: i.rec.home.key }) !== null);
    return PLANNED.get(k)!;
  });
/** (the picker asks on every render) */
const PLANNED = new Map<string, boolean>();
/** The Role a start plays: the one asked for when it can be planned, else the first that can; null: none (offer a piece). */
export const roleToStart = (playable: readonly string[], asked: string | null | undefined): string | null => (asked && playable.includes(asked) ? asked : (playable[0] ?? null));

/** What "Choose and start" plays of a tune: its Role, key, level and Solo sub-area — the ones the tune page would open on. */
export interface TuneStart {
  role: TuneRole;
  keyPc: number;
  W: number;
  sub: string | null;
}
/** The one start of a tune from the workout's Repertoire block (App startRepTune: the picker's button, a tune in progress). Null:
 *  not a tune, or no Role of it can be planned at the learner's level. */
export function tuneStart(i: { tt: TunesTrack; rec: StandardEntry | undefined; store: TuneStore; you: number | null; improvLevel: number | null; soloLevel?: (sub: string) => number | null; asked?: string | null; byId: (id: string) => StandardEntry | undefined }): TuneStart | null {
  const { tt, rec, you, improvLevel } = i;
  if (!rec || rec.kind !== 'tune') return null;
  const W = Math.max(0, you ?? 0);
  const role = roleToStart(playableRoles(tt.roles.map((r) => r.id), { rec, W, improvLevel }), i.asked) as TuneRole | null;
  if (!role) return null;
  const v = tunePage({ tt, record: rec, store: i.store, you, role, ...(i.soloLevel ? { soloLevel: i.soloLevel } : {}), byId: i.byId });
  return { role, keyPc: v.sel.pc, W: v.W, sub: role === 'solo' ? v.suggestSub : null };
}
