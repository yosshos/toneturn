// SPEC-BADGES §2.2 / §2.3 / §2.6 (B0): what a LOCAL write adds for the badges, derived by comparing the progress before
// and after the writer's own section — the `badgeFacts` writes (vocal passes and mirrors, steady note, Rudiment Rush,
// game stages, Pitch Memory's 7-day best, the device's challenge answers) and the evidence ids that let a badge
// earned by this write be carded. Never called on a merge path. Pure.

import { GAME_STAGE_TIERS, withFacts, type BadgeFacts } from './badgeFacts';
import { challengeFor } from './ranks';
import { domainOf, type RatingEvent } from './rating';
import { countedItem } from './stats';
import { tierIndex, type DynName } from './gameTiers';
import type { Progress } from '../storage/progress';

export interface LocalBadgeOpts {
  /** The writer is one of the five `statsAfterEvents` writers: its fresh practice events count toward `chal:`. */
  chal?: boolean;
  /** This device's install id (`chal:<month>:<device>`). */
  device: string;
  now: Date;
  /** Extra fact writes the writer computed itself (D05 `evenCvTarget`, F10 `chorus:`). */
  writes?: { key: string; v: number; at: string }[];
  /** Extra evidence ids (the take's `item:<id>@<at>`). */
  evidence?: string[];
  /** `streakDays` (injected to keep this module free of a storage import). */
  streakDays?: (p: Progress) => Set<string>;
  localDay: (d: Date) => string;
}

const pad = (n: number) => String(n).padStart(2, '0');
const monthOfIso = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** E04: the lowest median |cents| over any 7 consecutive entries of the Pitch Memory log, with the window's last day. */
export function pitchMemoryBest(log: readonly { day: string; cents: number }[] | undefined): { v: number; day: string } | null {
  const xs = [...(log ?? [])].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  let best: { v: number; day: string } | null = null;
  for (let i = 0; i + 7 <= xs.length; i++) {
    const w = xs.slice(i, i + 7);
    const v = median(w.map((x) => Math.abs(x.cents)));
    if (!best || v < best.v) best = { v: Math.round(v * 10) / 10, day: w[6].day };
  }
  return best;
}

/** A practice event (never placement `set`, never a level-test `test`). */
const practiceEvent = (e: RatingEvent): boolean => e.set === undefined && !e.test;

/** The fact writes and evidence ids of one local write (p0 → p1). */
export function localBadgeWrites(p0: Progress, p1: Progress, o: LocalBadgeOpts): { writes: { key: string; v: number; at: string }[]; evidence: string[] } {
  const writes: { key: string; v: number; at: string }[] = [...(o.writes ?? [])];
  const evidence: string[] = [...(o.evidence ?? [])];
  const nowIso = o.now.toISOString();
  if (p0 === p1) return { writes, evidence };

  // ---- vocal (recordVocal): passes, the octave and range mirrors, the steady note
  const v0 = p0.vocal;
  const v1 = p1.vocal;
  if (v1 && v1 !== v0) {
    const lastTake = v1.takes[v1.takes.length - 1]?.at ?? nowIso;
    for (const lvl of v1.passed) if (!v0?.passed.includes(lvl)) writes.push({ key: `vocal:${lvl}`, v: 1, at: lastTake });
    const oct = v1.best['v8-3'];
    if (typeof oct === 'number' && oct > (v0?.best['v8-3'] ?? -Infinity)) writes.push({ key: 'vocalOctave', v: oct, at: lastTake });
    const rn = Object.keys(v1.rangeMap ?? {}).length;
    if (rn > Object.keys(v0?.rangeMap ?? {}).length) writes.push({ key: 'rangeNotes', v: rn, at: lastTake });
    const seen = new Set((v0?.takes ?? []).map((t) => `${t.at}|${t.item}`));
    let steady: { v: number; at: string } | null = null;
    for (const t of v1.takes) {
      if (seen.has(`${t.at}|${t.item}`)) continue;
      const dur = t.m.duration;
      const stab = t.m.stability;
      if (typeof dur === 'number' && typeof stab === 'number' && stab <= 12 && (!steady || dur > steady.v)) steady = { v: Math.round(dur * 10) / 10, at: t.at };
    }
    if (steady) writes.push({ key: 'steadySec', v: steady.v, at: steady.at });
  }

  // ---- Rudiment Rush (recordGame2's counter)
  const rush1 = p1.counts?.rushBpm;
  if (typeof rush1 === 'number' && rush1 > (p0.counts?.rushBpm ?? 0)) writes.push({ key: 'rushBpm', v: rush1, at: nowIso });

  // ---- game stages (applyGameRun when `cleared` rises)
  if (p1.gameTiers !== p0.gameTiers) {
    for (const [g, st] of Object.entries(p1.gameTiers ?? {})) {
      const c1 = st?.cleared as DynName | undefined;
      if (!c1) continue;
      const i1 = tierIndex(c1);
      const c0 = p0.gameTiers?.[g]?.cleared as DynName | undefined;
      if (i1 > (c0 ? tierIndex(c0) : -1) && i1 >= 0) writes.push({ key: `game:${g}`, v: i1, at: p1.lastTierClear?.game === g ? p1.lastTierClear.at : nowIso });
    }
  }

  // ---- Pitch Memory (recordGame2's log)
  if (p1.pitchMemory !== p0.pitchMemory) {
    const b = pitchMemoryBest(p1.pitchMemory);
    const prev = p0.badgeFacts?.pitchMemoryBest;
    if (b && (!prev || b.v < prev.v)) writes.push({ key: 'pitchMemoryBest', v: b.v, at: nowIso });
  }

  // ---- the device's challenge answers (the five statsAfterEvents writers)
  const months = new Set<string>();
  if (o.chal) {
    const had = new Set((p0.ratingEvents ?? []).map((e) => e.id));
    const add = new Map<string, number>();
    for (const e of p1.ratingEvents ?? []) {
      if (had.has(e.id) || !practiceEvent(e) || !e.correct || !countedItem(e)) continue;
      const m = monthOfIso(e.at);
      if (domainOf(e.skill) !== challengeFor(m).area) continue;
      add.set(m, (add.get(m) ?? 0) + 1);
    }
    for (const [m, n] of add) {
      const key = `chal:${m}:${o.device}`;
      writes.push({ key, v: (p1.badgeFacts?.[key]?.v ?? p0.badgeFacts?.[key]?.v ?? 0) + n, at: nowIso });
      months.add(m);
    }
  }

  // ---- evidence: new rows, row-answer months, today's streak day
  if (p1.history !== p0.history) {
    const ids = new Set(p0.history.map((r) => r.sessionId));
    for (const r of p1.history) if (!ids.has(r.sessionId)) evidence.push(`row:${r.sessionId}`);
  }
  if (p1.resultAreas !== p0.resultAreas) for (const [m, row] of Object.entries(p1.resultAreas ?? {})) if (row !== p0.resultAreas?.[m]) months.add(m);
  for (const m of months) evidence.push(`month:${m}`);
  if (o.streakDays) {
    const today = o.localDay(o.now);
    if (!o.streakDays(p0).has(today) && o.streakDays(p1).has(today)) evidence.push(`day:${today}`);
  }
  return { writes, evidence };
}

/** The writes applied to the cache (§2.3 local-first), with the changed keys to put and the `fact:` evidence ids. */
export function applyLocalBadgeWrites(p: Progress, writes: { key: string; v: number; at: string }[]): { progress: Progress; changed: string[]; evidence: string[] } {
  if (!writes.length) return { progress: p, changed: [], evidence: [] };
  const r = withFacts(p.badgeFacts, writes);
  if (r.facts === p.badgeFacts) return { progress: p, changed: [], evidence: [] };
  return { progress: { ...p, badgeFacts: r.facts as BadgeFacts }, changed: r.changed, evidence: r.evidence };
}

export { GAME_STAGE_TIERS };
