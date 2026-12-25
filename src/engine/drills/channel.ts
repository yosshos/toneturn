// The take's channel (docs/SPEC-EAR-AND-READING.md §1, BUILD-PLAN-2026-11 §0.2). Kept apart from itemStatus.ts so
// ladder.ts can tally channels without an import cycle. Pure.

import type { Drill, ItemState } from './types';
import type { Mode } from '../presentationMode';

// ───────────────────────────── channels ─────────────────────────────

/** SPEC-PRESENTATION-MODES §1.2: `symbol` (the chord name / the pattern's name) and `diagram` (the keyboard diagram) are
 *  the modes' own channels; neither moves the Reading or By-ear level. */
export type Channel = 'page-sight' | 'page-known' | 'ear-fresh' | 'ear-known' | 'unaided' | 'symbol' | 'diagram';
export const CHANNELS: Channel[] = ['page-sight', 'page-known', 'ear-fresh', 'ear-known', 'unaided', 'symbol', 'diagram'];

/** Families whose takes are heard, not read (hear it and play it). */
export const EAR_FAMILIES: ReadonlySet<string> = new Set(['k-ear', 'k-phrase', 'g-ear', 'g-phrase', 'b-ear', 'b-phrase']);
/** SPEC-DIAGNOSTIC-FEEDBACK D4: the ear families plus d-ear, named explicitly (its drills are ear takes through
 *  an ear step + `listen`, so defaultChannel needs no entry; a family-level check does). */
export const D4_EAR_FAMILIES: ReadonlySet<string> = new Set([...EAR_FAMILIES, 'd-ear']);
/** Families of fresh reading material (sight-reading). */
export const READ_FAMILIES: ReadonlySet<string> = new Set(['k-read', 'g-reading', 'b-read', 'b-posread', 'b-up-read', 'd-read']);

/** Where a take's answer is given (owner 2026-12-22, levelTest/earAnswer.ts): 'screen' = entered on the screen after the
 *  take (drums ear: a pick among buttons, `drumWrite.kind` 'pick', or a step grid; guitar ear: the pitches on the neck,
 *  `write`); 'instrument' = played on the instrument (every hear-then-play call). */
export const answerOf = (d: Pick<Drill, 'drumWrite' | 'write'>): 'instrument' | 'screen' => (d.drumWrite || d.write ? 'screen' : 'instrument');

/** What the step-mode readers look at. */
type StepData = Partial<Pick<Drill, 'modes' | 'reveal' | 'show' | 'listen' | 'phrase'>>;

/**
 * SPEC-PRESENTATION-MODES §2.2: the step's declared modes (data). `Drill.modes` is what piano and shared content
 * declares; the guitar / bass / drums content that still writes `show` (PM2 allow-list: waits for its course pass) is
 * read here as the same data — the ONE adapter, so no reader branches on `show`. `undefined` = the sub-area decides.
 */
export function declaredModes(d: StepData): readonly Mode[] | undefined {
  if (d.modes) return d.modes;
  if (d.show === 'none') return d.listen || d.phrase ? ['ear'] : ['symbol'];
  if (d.show === 'chart') return ['symbol'];
  if (d.show === 'staff' || d.show === 'tab') return ['staff'];
  return undefined;
}
const onlyMode = (d: StepData, m: Mode): boolean => {
  const x = declaredModes(d);
  return x?.length === 1 && x[0] === m;
};

/**
 * A written item taken by ear (owner 2026-11-14, by ear for every drill): the same item (same id, same progress), its
 * notation hidden until the take — the shared ear mode (takeMode.ts reads the declared list, so the mode needs no
 * run-wide force and no length limit: the learner asked for it). A lick, a line, a phrase: any drill.
 */
export const byEarDrill = (d: Drill): Drill => ({ ...d, modes: ['ear'] });

/** A drill heard first with its notation hidden (an ear step with `listen` / `phrase`): the ONE test of it (the channel, the diagnosis's D4 input). */
export const hiddenHeard = (d: StepData): boolean => onlyMode(d, 'ear') && !!(d.listen || d.phrase);

/** The bars only (a symbol step revealed after the result: an improvisation, a tune; no call to hear). Drawn as the
 *  chord chart whatever the take's mode, never a hearing. (A legacy `show: 'none'` without a call is the same kind.) */
export const chartOnlyHidden = (d: StepData): boolean =>
  !hiddenHeard(d) && (d.modes ? onlyMode(d, 'symbol') && d.reveal === 'after' : d.show === 'none');

/** A heard call to play back: its chord names say the answer, so they stay hidden with the notes until Show notes or the result
 *  (reviewer 3, 2026-12-25: Harmony by ear stood with "Dm9 G7alt Cmaj9" on screen). An own line over the chords (trading fours, an
 *  improvisation stage's call) needs them: they are its material, not its answer. */
export const chordsHidden = (d: Pick<Drill, 'notes' | 'goal' | 'listen' | 'phrase'>): boolean => (!!d.listen || !!d.phrase) && d.notes.length > 0 && !d.goal.free && !d.goal.improv && !d.goal.stage;
/** The notation is hidden until the result: an ear step (a heard call, the learner's own recording) or the bars only. */
export const notationHidden = (d: StepData): boolean => onlyMode(d, 'ear') || chartOnlyHidden(d);

/** A written line under a chord chart (a symbol step that is not the bars only): the chart, its notes behind a switch. */
export const chartStep = (d: StepData): boolean => onlyMode(d, 'symbol') && !chartOnlyHidden(d);

/**
 * The channel of a take when the caller does not say: an ear family is ear (fresh on the item's first take), a reading
 * family is read at sight on its first take; everything else is played with its notation on screen after a demo, so
 * it is "page, known" — never sight (BUILD-PLAN §0.2: a coached take after a demo is not sight reading).
 */
export function defaultChannel(drill: Pick<Drill, 'spec'> & StepData, st: ItemState | undefined, looked = false): Channel {
  // SPEC-DIAGNOSTIC-FEEDBACK §6.1: a void, Show me or Listen first (the looked mark) makes the next take never fresh
  // B3b: a salted take (storage/freshCall.ts) is new material every time — fresh unless looked at since the last take
  const salted = !!(drill.spec as { salt?: string }).salt;
  const first = salted ? !looked && !(st?.lookedAt && st.lookedAt > (st.last ?? '')) : (!st || !st.takes) && !looked && !st?.lookedAt;
  const fam = drill.spec.family as string;
  if (EAR_FAMILIES.has(fam)) return first ? 'ear-fresh' : 'ear-known';
  // a drill heard first with its notation hidden (a melody by ear, hear and continue — repMelody.ts) is an ear take
  if (hiddenHeard(drill)) return first ? 'ear-fresh' : 'ear-known';
  if (READ_FAMILIES.has(fam)) return first ? 'page-sight' : 'page-known';
  return 'page-known';
}

/** Per-channel tally kept on the item (bounded: counts and the best clean tempo). */
export type ChannelTally = Partial<Record<Channel, { n: number; clean: number; best: number }>>;

export function tallyChannel(t: ChannelTally | undefined, ch: Channel, clean: boolean, bpm: number): ChannelTally {
  const out: ChannelTally = { ...(t ?? {}) };
  const cur = out[ch] ?? { n: 0, clean: 0, best: 0 };
  out[ch] = { n: cur.n + 1, clean: cur.clean + (clean ? 1 : 0), best: clean ? Math.max(cur.best, Math.round(bpm)) : cur.best };
  return out;
}

/**
 * How many measured takes stand behind the two channel numbers: fresh ear takes and sight takes. `families` limits the
 * count to one course's families (AUDIT-SKILL-MAP F7: a pianist's sight-reading must not move guitar Reading); without
 * it, every item counts.
 */
export function channelCounts(items: Record<string, ItemState>, families?: ReadonlySet<string>): { ear: number; reading: number } {
  let ear = 0, reading = 0;
  for (const st of Object.values(items)) {
    if (families && !families.has(String(st.family))) continue;
    ear += st.channels?.['ear-fresh']?.n ?? 0;
    reading += st.channels?.['page-sight']?.n ?? 0;
  }
  return { ear, reading };
}

/**
 * The player's two channel numbers (SPEC-EAR-AND-READING §2.1), 0..1 or null without enough measured takes: by ear
 * from fresh ear takes, reading from sight takes — the clean share, shrunk toward the self-rating (1–5) while there
 * are few takes. Known-material takes never count. `families`: only that course's items (see channelCounts).
 */
export function channelProfile(items: Record<string, ItemState>, self: { ear?: number; reading?: number } = {}, families?: ReadonlySet<string>): { ear: number | null; reading: number | null } {
  let en = 0, ec = 0, rn = 0, rc = 0;
  for (const st of Object.values(items)) {
    if (families && !families.has(String(st.family))) continue;
    const t = st.channels;
    if (!t) continue;
    if (t['ear-fresh']) (en += t['ear-fresh'].n), (ec += t['ear-fresh'].clean);
    if (t['page-sight']) (rn += t['page-sight'].n), (rc += t['page-sight'].clean);
  }
  const PRIOR = 6;
  const blend = (n: number, c: number, s?: number): number | null => {
    const prior = s ? (Math.max(1, Math.min(5, s)) - 1) / 4 : null;
    if (prior === null && n < 3) return null;
    if (prior === null) return c / n;
    return (c + prior * PRIOR) / (n + PRIOR);
  };
  return { ear: blend(en, ec, self.ear), reading: blend(rn, rc, self.reading) };
}
