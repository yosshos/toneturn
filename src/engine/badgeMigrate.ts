// SPEC-BADGES §2.7: the one-time local migration (no users, no notices). (1) Old keys map to new ones only where the
// old rule implies the new rule, keeping the old date; every other retired key is dropped (and re-derived from data
// where the new rule allows). (2) The migrated counters become `badgeFacts` (with `tier:` keys for tiers they already
// meet, dated by their own date, else a row / take date, else the migration time — the one stated B3(3) exception).
// (3) The item dates are backfilled (§1.1). Pure: the App's badge effect runs it inside its `updateProgress` section.

import type { Progress } from '../storage/progress';
import type { BadgeLog } from './badgeEngine';
import { defOfKey, BADGE_BY_ID } from './badgeCatalog';
import { withFacts } from './badgeFacts';
import { backfillItems } from './drills/ladder';
import { pitchMemoryBest } from './badgeLocal';
import { tierIndex, type GameTiers } from './gameTiers';

/** A key in `progress.badges` marking the migration done (outside the catalogue, so `readLog` ignores it). */
export const BADGE_MIGRATION_MARK = 'migrated:badges-v1';

const COURSES = ['ear', 'keys', 'guitar', 'bass', 'drums', 'voice'];

/** §2.7 point 1: the implied maps (old key → new keys). */
export function mapLegacyKey(key: string): string[] {
  if (defOfKey(key) && !key.startsWith('special:') && !key.startsWith('season:')) return [key]; // K ids, already new
  let m: RegExpExecArray | null;
  if ((m = /^special:first:([a-z]+)$/.exec(key)) && COURSES.includes(m[1])) return [`F01:${m[1]}`];
  if ((m = /^special:rep:([a-z]+):(first-standard|five-standards|advanced)$/.exec(key)) && COURSES.includes(m[1])) {
    const c = m[1];
    if (m[2] === 'first-standard') return [`F13:${c}`];
    if (m[2] === 'advanced') return [`R02:${c}`];
    const tiers = (BADGE_BY_ID.get('R01')!.tiers as Record<string, number[]>)[c] ?? [];
    return tiers.map((t, i) => (t <= 5 ? `R01:${c}#${i + 1}` : '')).filter(Boolean);
  }
  const fixed: Record<string, string[]> = {
    'tech:clean-10': ['F02'],
    'special:hat-trick': ['F20'],
    'tech:lick-first': ['F12'],
    'tech:tx-first': ['F11'],
    'tech:g-bend-tune': ['F15'],
    'tech:g-barre': ['D07'],
    'tech:g-five-boxes': ['D06#1'],
    'tech:g-changes-30': ['T04#1'],
    'tech:g-changes-60': ['T04#1', 'T04#2', 'T04#3'],
    'season:first': ['P05#1'],
    'season:year': ['P05#1', 'P05#2', 'P05#3', 'P05#4'],
    'special:fortnight': ['P01#1'],
    'special:half-century': ['P01#1', 'P01#2'],
    'special:two-hundred': ['P01#1', 'P01#2', 'P01#3'],
  };
  return fixed[key] ?? [];
}

/** The badge log after the implied maps (earliest date per new key); retired keys dropped. */
export function migrateBadgeLog(log: BadgeLog | undefined): BadgeLog {
  const out: BadgeLog = {};
  for (const [k, at] of Object.entries(log ?? {})) {
    if (k === BADGE_MIGRATION_MARK) continue;
    for (const n of mapLegacyKey(k)) if (!out[n] || at < out[n]) out[n] = at;
  }
  return out;
}

export const needsBadgeMigration = (p: Pick<Progress, 'badges'>): boolean => !p.badges?.[BADGE_MIGRATION_MARK];

/** §2.7 in one pass: the log, the first fill of `badgeFacts` from this device's counters, the item-date backfill. */
export function migrateBadges(p: Progress, now: Date): { progress: Progress; facts: string[] } {
  if (!needsBadgeMigration(p)) return { progress: p, facts: [] };
  const nowIso = now.toISOString();
  const writes: { key: string; v: number; at: string }[] = [];
  const vocal = p.vocal;
  if (vocal) {
    for (const lv of vocal.passed ?? []) {
      const t = (vocal.takes ?? []).filter((x) => x.level === lv).map((x) => x.at).sort()[0];
      writes.push({ key: `vocal:${lv}`, v: 1, at: t ?? nowIso });
    }
    const lastTake = (vocal.takes ?? []).map((x) => x.at).sort().pop() ?? nowIso;
    if (vocal.best?.['v8-3'] !== undefined) writes.push({ key: 'vocalOctave', v: vocal.best['v8-3'], at: lastTake });
    const range = Object.keys(vocal.rangeMap ?? {}).length;
    if (range) writes.push({ key: 'rangeNotes', v: range, at: lastTake });
  }
  const rush = (p.counts as { rushBpm?: number } | undefined)?.rushBpm;
  if (rush && rush > 0) writes.push({ key: 'rushBpm', v: rush, at: nowIso });
  const tiers: GameTiers | undefined = p.gameTiers;
  for (const [k, t] of Object.entries(tiers ?? {})) {
    if (!t?.cleared) continue;
    const game = k.replace(/^tier:/, '');
    const at = p.lastTierClear?.game === game ? p.lastTierClear.at : nowIso;
    writes.push({ key: `game:${game}`, v: tierIndex(t.cleared), at });
  }
  const pm = pitchMemoryBest(p.pitchMemory);
  if (pm) writes.push({ key: 'pitchMemoryBest', v: pm.v, at: `${pm.day}T12:00:00.000Z` });
  const f = withFacts(p.badgeFacts, writes);
  const log = { ...migrateBadgeLog(p.badges), [BADGE_MIGRATION_MARK]: nowIso };
  const items = backfillItems(p.drillItems);
  const rest: Progress = { ...p, badges: log, badgeFacts: f.facts, drillItems: items };
  delete (rest as { awards?: unknown }).awards;
  return { progress: rest, facts: f.changed };
}
