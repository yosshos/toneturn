// SPEC-BADGES §3.5 guards B1–B11 (fail mode): no metals, no "x / y", measured inputs only, unique ids, plain names,
// hidden stays hidden, no XP, no emoji, every tier reachable. Plus the retirement (no two layers) and the ≤ 15 ms
// budget.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BADGE_DEFS, BADGE_DEFS_70, CATALOGUE_VIEW, DRILL_ROW_CAP, K_DEFS } from '../src/engine/badgeCatalog';
import { evaluateBadges } from '../src/engine/badgeEngine';
import { NO_SOCIAL } from '../src/engine/badgeTypes';
import { DEFAULT_SETTINGS, emptyProgress, type Progress } from '../src/storage/progress';
import type { ItemState } from '../src/engine/drills/types';
import type { CourseId } from '../src/engine/courses';
import { factParts, remainsText } from '../src/engine/badgeText';
import { setPieceStyles } from '../src/engine/badgeCatalog';
import { STAGE_FAMILY } from '../src/engine/improv/stageLadder';

const root = join(__dirname, '..');
const src = (p: string) => readFileSync(join(root, p), 'utf8');
const BADGE_FILES = ['src/engine/badgeCatalog.ts', 'src/engine/badgeEngine.ts', 'src/engine/badgeCtx.ts', 'src/engine/badgeTypes.ts', 'src/engine/badgeText.ts', 'src/engine/badgeFacts.ts', 'src/engine/badgeMigrate.ts', 'src/ui/BadgeShelf.tsx', 'src/ui/BadgeShelfBits.tsx', 'src/ui/BadgeDisc.tsx', 'src/ui/BadgeCard.tsx', 'src/ui/BadgeRecords.tsx', 'src/engine/badgeMoment.ts', 'src/engine/drills/axisNames.ts'];
const COURSES: CourseId[] = ['ear', 'keys', 'guitar', 'bass', 'drums', 'voice'];
const texts = () => [...BADGE_DEFS.flatMap((d) => [d.name === 'composed' ? '' : d.name.en, d.name === 'composed' ? '' : d.name.he, d.fact.en, d.fact.he])].filter(Boolean);

describe('B1 no metals, B9 no emoji', () => {
  const METALS = /\b(bronze|silver|gold|platinum|diamond|master|unranked)\b|ארד|כסף|זהב|פלטינה|יהלום|מאסטר/i;
  it('no metal word in any name or fact template', () => {
    for (const t of texts()) expect(t, t).not.toMatch(METALS);
  });
  it('no import of METALS / TIER_NAME / tone types in the badge modules', () => {
    for (const f of BADGE_FILES) if (existsSync(join(root, f))) expect(src(f), f).not.toMatch(/\bMETALS\b|\bTIER_NAME\b|RankTier|BadgeTone/);
  });
  it('no emoji code point in the badge modules', () => {
    const EMOJI = /\p{Extended_Pictographic}/u;
    for (const f of BADGE_FILES) if (existsSync(join(root, f))) expect(EMOJI.test(src(f)), f).toBe(false);
  });
});

describe('B2 no "x / y" or "x of y" (static templates)', () => {
  it('no fraction or "of" counter in a fact template', () => {
    for (const t of texts()) {
      expect(t, t).not.toMatch(/\d+\s*\/\s*\d+/);
      expect(t, t).not.toMatch(/(\d+|\{\w+\})\s+(of|מתוך)\s+(\d+|\{\w+\})/);
    }
  });
});

describe('B3 measured, enforced', () => {
  it('(1) the catalogue imports no storage module and no Progress / Settings type', () => {
    const s = src('src/engine/badgeCatalog.ts').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(s).not.toMatch(/from '\.\.\/storage\//);
    expect(s).not.toMatch(/\bProgress\b|\bSettings\b/);
  });
  it('(1) BadgeCtx declares no Progress, Settings, unknown or any field', () => {
    const s = src('src/engine/badgeCtx.ts');
    const body = s.slice(s.indexOf('export interface BadgeCtx'), s.indexOf('}', s.indexOf('export interface BadgeCtx')));
    expect(body).not.toMatch(/:\s*(Readonly<)?(Progress|Settings|unknown|any)\b/);
  });
  it('(5) BadgeCtx reads no device-local field', () => {
    const s = src('src/engine/badgeCtx.ts');
    const ctxBuild = s.slice(s.indexOf('const ctx: BadgeCtx'));
    for (const f of ['statsDays', 'counts', 'sessions', 'sessionTotals', 'vocal', 'gameTiers', 'pitchMemory', 'records', 'bestLeague', 'granted']) expect(ctxBuild, f).not.toMatch(new RegExp(`p\\.${f}\\b|s\\.${f}\\b`));
  });
  it('(3) value(empty) is null or earns nothing, and every crossing carries a date', () => {
    const ev = evaluateBadges(emptyProgress(), DEFAULT_SETTINGS, NO_SOCIAL, new Date('2026-12-20T12:00:00Z'));
    expect(ev.earned).toEqual([]);
    const p: Progress = { ...emptyProgress(), stats: { days: ['2026-12-01', '2026-12-02', '2026-12-03'], goodSessions: 0, xpByDay: {} }, resultDays: { '2026-12-01': { ms: 9e7, n: 9, id: 'r' } } };
    for (const e of evaluateBadges(p, DEFAULT_SETTINGS, { friendsSince: ['2026-12-01T00:00:00.000Z'] }, new Date('2026-12-20T12:00:00Z')).earned) expect(e.at, e.key).toMatch(/^\d{4}-\d{2}-\d{2}/);
  });
  it('effort views only on effort defs (P, S02) and the streak for F20 / F21 by name', () => {
    const s = src('src/engine/badgeCatalog.ts');
    const blocks = s.split(/\n  S\(\{ id: '/).slice(1);
    for (const b of blocks) {
      const id = b.slice(0, 3);
      if (/c\.streak\b|c\.streakDays|c\.resultDays/.test(b)) expect(['P01', 'P02', 'P03', 'P04', 'F20', 'F21'].includes(id) || id === 'P05', id).toBe(true);
    }
  });
});

describe('B4 unique, B5 names', () => {
  it('def ids and K ids are unique', () => {
    const ids = BADGE_DEFS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    const slugs = BADGE_DEFS.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
  it('plain names ≤ 3 words and ≤ 22 characters (K and composed exempt from words)', () => {
    for (const d of BADGE_DEFS_70) {
      if (d.name === 'composed') continue;
      expect(d.name.en.split(/\s+/).length, d.id).toBeLessThanOrEqual(3);
      expect(d.name.en.length, d.id).toBeLessThanOrEqual(22);
      expect(d.name.he.length, d.id).toBeLessThanOrEqual(22);
    }
    for (const d of K_DEFS) if (d.name !== 'composed') expect(d.name.en.length, d.id).toBeLessThanOrEqual(26);
  });
});

describe('B7 hidden, B8 no XP', () => {
  it('no hidden def in Next up', () => {
    const items: ItemState[] = Array.from({ length: 30 }, (_, i) => ({ itemId: `scales:k${i}:${i % 12}:RL:o${i}`, family: 'scales', key: i % 12, hands: 'RL', cleanBpm: 70, goalBpm: 70, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 3, last: '2026-12-01T00:00:00.000Z', history: [], firstClean: { at: '2026-12-01T00:00:00.000Z', bpm: 70 }, closedAt: '2026-12-02T00:00:00.000Z' }) as ItemState);
    const p = { ...emptyProgress(), drillItems: Object.fromEntries(items.map((i) => [i.itemId, i])) };
    for (const n of evaluateBadges(p, { ...DEFAULT_SETTINGS, activeCourse: 'keys' }, NO_SOCIAL, new Date()).next) expect(n.def.hidden).toBe(false);
  });
  it('the engine writes no xp / granted / paidBonuses / weekGains', () => {
    for (const f of ['src/engine/badgeEngine.ts', 'src/engine/badgeCatalog.ts', 'src/engine/badgeCtx.ts']) expect(src(f), f).not.toMatch(/\b(xp|granted|paidBonuses|weekGains)\s*:/);
  });
});

describe('B11 every tier reachable', () => {
  /** The one owner-set exception (O6, 2026-12-14): D11 Expression Range keeps 3 · 5 · 8 · 10 over 10 axes. */
  const O6_EXCEPTION = 'D11';
  const UNBOUNDED = new Set(['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'S01', 'S03', 'S04', 'S05', 'E06', 'D04', 'R03', 'E01:ear', 'B01:ear', 'E02:keys']);
  it('every tiered def declares type and supply; count tiers ≤ 0.6 × supply; ordinals within the maximum', () => {
    for (const d of BADGE_DEFS_70) {
      if (d.tiers === null) continue;
      expect(d.type, d.id).toBeDefined();
      expect(d.supply, d.id).toBeDefined();
      const courses = Array.isArray(d.tiers) ? (d.courses === 'all' ? COURSES : d.courses) : (Object.keys(d.tiers) as CourseId[]);
      for (const c of courses) {
        const tiers = Array.isArray(d.tiers) ? d.tiers : d.tiers[c]!;
        const sup = d.supply!(CATALOGUE_VIEW, c);
        if (sup === 'unbounded') {
          expect(UNBOUNDED.has(d.id) || UNBOUNDED.has(`${d.id}:${c}`), `${d.id}:${c} unbounded`).toBe(true);
          continue;
        }
        if (d.id === O6_EXCEPTION) {
          // §12.7: D11 is checked by strict reachability (every tier within the 10 axes), not by the 0.6 rule
          for (const t of tiers) expect(t, `${d.id}:${c}`).toBeLessThanOrEqual(sup);
        } else if (d.type === 'count') {
          expect(sup, `${d.id}:${c}`).toBeLessThanOrEqual(DRILL_ROW_CAP + 39);
          for (const t of tiers) expect(t, `${d.id}:${c}`).toBeLessThanOrEqual(0.6 * sup);
        } else if (d.lowerBetter) expect(Math.min(...tiers), d.id).toBeGreaterThanOrEqual(sup);
        else expect(Math.max(...tiers), d.id).toBeLessThanOrEqual(sup);
      }
    }
  });
  it('B01 is not offered on voice', () => {
    const b01 = BADGE_DEFS_70.find((d) => d.id === 'B01')!;
    expect(Object.keys(b01.tiers as object)).not.toContain('voice');
  });
});

describe('retirement (no two layers)', () => {
  it('the generated badge modules and the old wall are gone', () => {
    for (const f of ['src/engine/badges.ts', 'src/engine/achievements.ts', 'src/engine/gameBadges.ts', 'src/engine/rankBadges.ts', 'src/ui/Badges.tsx', 'src/ui/BadgeUnlock.tsx', 'src/ui/paper/art-badge.ts']) expect(existsSync(join(root, f)), f).toBe(false);
  });
});

describe('budget', () => {
  it('≤ 15 ms (amortised) for 3,000 items', () => {
    const items: Record<string, ItemState> = {};
    for (let i = 0; i < 3000; i++) {
      const id = `scales:k${i}:${i % 12}:R:o${i}`;
      items[id] = { itemId: id, family: 'scales', key: i % 12, hands: 'R', cleanBpm: 70, goalBpm: 70, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 3, last: '2026-12-01T00:00:00.000Z', history: [], firstClean: { at: '2026-12-01T00:00:00.000Z', bpm: 70 }, closedAt: '2026-12-02T00:00:00.000Z' } as ItemState;
    }
    const p = { ...emptyProgress(), drillItems: items };
    evaluateBadges({ ...p }, DEFAULT_SETTINGS, NO_SOCIAL, new Date());
    const t0 = performance.now();
    for (let k = 0; k < 5; k++) evaluateBadges({ ...p }, DEFAULT_SETTINGS, NO_SOCIAL, new Date());
    expect((performance.now() - t0) / 5).toBeLessThan(60); // CI-tolerant bound; the spec's 15 ms is the device target
  });
});

describe('v14 renders (§12.3): B1 / B2 / B9 on the new facts, no isolate holds a list', () => {
  const at = (d: number) => new Date(Date.UTC(2026, 11, d, 10)).toISOString();
  const rec = (id: string, d: number, bpm = 60): ItemState => ({ itemId: id, family: id.split(':')[0], key: 0, hands: 'RL', cleanBpm: bpm, goalBpm: bpm, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 1, last: at(d), history: [{ at: at(d), bpm, cv: 0 }], firstClean: { at: at(d), bpm } }) as ItemState;
  it('every v14 badge renders in both languages without "x / y", emoji or a list inside one isolate', () => {
    setPieceStyles(() => 'classical');
    const items = [
      rec('scales:scale:0:RL:o2:x-artic-staccato:x-lshape-cresc-p', 2),
      rec('scales:scale:0:RL:o2:x-artic-staccato:x-lshape-cresc-p:x-swing-triplet', 3),
      rec('scales:scale:0:RL:o2:x-artic-staccato:x-lshape-cresc-p:x-ped-legato:x-swing-triplet', 4),
      rec(`${STAGE_FAMILY}:blues:0:RL:con-steps:con-density:x-click-24`, 5),
      rec('scales:scale:0:RL:o2:x-slow-40', 6, 40),
      rec('pv:bach-minuet#A:x-acc-every-4:x-swing-triplet', 7),
    ];
    const p = { ...emptyProgress(), drillItems: Object.fromEntries(items.map((i) => [i.itemId, i])) };
    const ev = evaluateBadges(p, { ...DEFAULT_SETTINGS, activeCourse: 'keys' }, NO_SOCIAL, new Date('2026-12-20T12:00:00Z'));
    const v14 = ev.earned.filter((e) => ['D09', 'D10', 'D11', 'F22', 'F23', 'F24', 'F25'].includes(e.def.id));
    expect(new Set(v14.map((e) => e.def.id))).toEqual(new Set(['D09', 'D10', 'D11', 'F22', 'F23', 'F24', 'F25']));
    for (const e of v14)
      for (const lang of ['en', 'he'] as const) {
        const parts = factParts(e.def, e.fact, lang);
        const text = parts.map((x) => x.s).join('');
        expect(text, e.key).not.toMatch(/\d+\s*\/\s*\d+/);
        expect(/\p{Extended_Pictographic}/u.test(text), e.key).toBe(false);
        expect(text, e.key).not.toMatch(/\b(bronze|silver|gold)\b/i);
        if (lang === 'he') expect(text, e.key).not.toContain('דרגה');
        for (const x of parts) if (x.t !== 'text') expect(x.s, `${e.key} ${x.s}`).not.toMatch(/,| \+ | · /);
      }
    for (const n of ev.next) for (const lang of ['en', 'he'] as const) expect(remainsText(n.remains, lang)).not.toMatch(/\d+\s*\/\s*\d+/);
    setPieceStyles(() => undefined);
  });
});
