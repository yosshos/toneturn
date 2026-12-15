// SPEC-BADGES §1.1 / §2.5 / §5 / §6.2: the badge words (engine/badgeText.ts) and the shelf helpers. The engine and
// the catalogue have their own tests (badgeEngine.test.ts, badgesGuard.test.ts).
import { describe, expect, it } from 'vitest';
import type { BadgeDef, EarnedBadge } from '../src/engine/badgeTypes';
import { activityLine, alsoLine, badgeCount, badgeName, cardPick, dateText, FAMILY_HEADER, FAMILY_ORDER, factParts, factText, remainsText, shelfLine, tierAria, tierRoman } from '../src/engine/badgeText';
import { parseBadgeKey, shelfEntries, tilesOf, tiersOf } from '../src/ui/BadgeShelf';

const def = (id: string, family: BadgeDef['family'], extra: Partial<BadgeDef> = {}): BadgeDef => ({
  id,
  slug: id.toLowerCase(),
  family,
  courses: 'all',
  hidden: family === 'F',
  tiers: null,
  value: () => null,
  name: { en: `Name ${id}`, he: `שם ${id}` },
  fact: { en: '{item} · ♩{bpm} · {date}', he: '{item} · ♩{bpm} · {date}' },
  feed: 'never',
  source: 'none',
  ...extra,
});
const earned = (d: BadgeDef, at: string, tier = 1, of = 1, inst?: string): EarnedBadge => ({ key: `${d.id}${inst ? `:${inst}` : ''}${of > 1 ? `#${tier}` : ''}`, def: d, inst, tier, of, at, fact: { date: at } });

describe('badge words', () => {
  it('tiers are numerals in aria-labels only, never metals', () => {
    expect([1, 2, 3, 4].map(tierRoman)).toEqual(['I', 'II', 'III', 'IV']);
    expect(tierAria(2, 4, 'en')).toBe('II of IV');
    expect(tierAria(2, 4, 'he')).toBe('II מתוך IV');
    expect(tierAria(1, 1, 'en')).toBe('');
  });
  it('composed level names use the axis name and the level words', () => {
    expect(badgeName({ def: def('L01', 'L', { name: 'composed' }), inst: 'keys:nope' }, 'en')).toBe('nope · First steps');
    expect(badgeName({ def: def('L02', 'L', { name: 'composed' }), inst: 'keys:nope:3' }, 'he')).toBe('nope · רמה 3');
    expect(badgeName({ def: def('L04', 'L', { name: 'composed' }), inst: 'keys' }, 'en')).toBe('Every area at Level 1');
    expect(badgeName({ def: def('F04', 'F') }, 'he')).toBe('שם F04');
  });
  it('the fact line: names and numbers as their own segments; a missing value drops its piece', () => {
    const d = def('F04', 'F');
    const parts = factParts(d, { item: 'C major', bpm: 72, date: '2026-12-03' }, 'en', new Date('2026-12-05'));
    expect(parts.find((p) => p.t === 'name')?.s).toBe('C major');
    expect(parts.find((p) => p.t === 'num')?.s).toBe('♩72'); // a tempo is ONE segment that starts with the note (a Hebrew line showed "72♩" when the note stood outside the number's isolate)
    expect(factText(d, { item: 'C major', bpm: 72, date: '2026-12-03' }, 'en', new Date('2026-12-05'))).toBe('C major · ♩72 · 3 Dec');
    expect(factText(d, { item: 'C major', date: '2026-12-03' }, 'en', new Date('2026-12-05'))).toBe('C major · 3 Dec');
    expect(dateText('2025-01-02', 'en', new Date('2026-12-05'))).toBe('2 Jan 2025');
  });
  it('"Next up" wording, header counts, the session line and the Also line', () => {
    expect(remainsText({ n: 2, unit: 'keys' }, 'en')).toBe('2 more keys');
    expect(remainsText({ n: 2, unit: 'keys' }, 'he')).toBe('עוד 2 סולמות');
    expect(remainsText({ n: 1, unit: 'weeks' }, 'en')).toBe('1 more steady week');
    expect(remainsText({ n: 3, unit: 'weeks' }, 'he')).toBe('עוד 3 שבועות יציבים');
    expect(badgeCount(1, 'he')).toBe('תג אחד');
    expect(badgeCount(8, 'en')).toBe('8 badges');
    expect(shelfLine(2, 'en')).toBe('+2 badges on the shelf');
    expect(alsoLine(['A', 'B', 'C'], 'en')).toBe('Also: A · B');
    expect(alsoLine([], 'en')).toBeNull();
    expect(activityLine('Streak', 'en')).toBe('earned a badge: Streak');
  });
  it('family headers in the shelf order, no metal words', () => {
    expect(FAMILY_ORDER.slice(0, 12)).toEqual(['L', 'F', 'D', 'T', 'C', 'R', 'E', 'B', 'V', 'P', 'S', 'G']);
    const all = JSON.stringify(FAMILY_HEADER);
    expect(all).not.toMatch(/Bronze|Silver|Gold|Diamond|Platinum|Master|ארד|כסף|זהב|יהלום/);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});

describe('the card choice (§6.2)', () => {
  it('F04 / F05 lead, then L01, the rest of F, D / T, C…, P in the O4 order, S last; ties by earlier evidence', () => {
    const list = [earned(def('S01', 'S'), '2026-12-01'), earned(def('P01', 'P'), '2026-12-01'), earned(def('P02', 'P'), '2026-12-02'), earned(def('T01', 'T'), '2026-12-01'), earned(def('F02', 'F'), '2026-12-01'), earned(def('L01', 'L'), '2026-12-01'), earned(def('F05', 'F'), '2026-12-02')];
    const pick = cardPick(list)!;
    expect(pick.badge.def.id).toBe('F05');
    expect(pick.also.map((e) => e.def.id)).toEqual(['L01', 'F02']);
    expect(cardPick([earned(def('P01', 'P'), '2026-12-01'), earned(def('P02', 'P'), '2026-12-03')])!.badge.def.id).toBe('P02');
    expect(cardPick([earned(def('G02', 'G'), '2026-12-01')])).toBeNull();
  });
});

describe('shelf helpers', () => {
  it('parses keys and groups tiles by def and instance (the highest tier leads)', () => {
    expect(parseBadgeKey('tech:g-bass:exam-abrsm', (id) => id === 'tech:g-bass:exam-abrsm')).toEqual({ id: 'tech:g-bass:exam-abrsm', inst: undefined, tier: 1 });
    expect(parseBadgeKey('L02:keys:tech:3', (id) => id === 'L02')).toEqual({ id: 'L02', inst: 'keys:tech:3', tier: 1 });
    expect(parseBadgeKey('P02#3')).toEqual({ id: 'P02', inst: undefined, tier: 3 });
    expect(parseBadgeKey('F01:keys')).toEqual({ id: 'F01', inst: 'keys', tier: 1 });
    expect(tiersOf(def('X', 'P', { tiers: [1, 2, 3] }), null)).toBe(3);
    expect(tiersOf(def('X', 'C', { tiers: { keys: [1, 2], ear: [1, 2, 3, 4] } }), 'keys')).toBe(2);
    const p = def('P02', 'P', { tiers: [3, 12, 26, 52] });
    const tiles = tilesOf([earned(p, '2026-11-01', 1, 4), earned(p, '2026-11-20', 2, 4)]);
    expect(tiles).toHaveLength(1);
    expect(tiles[0].top.tier).toBe(2);
    const l2 = def('L02', 'L', { name: 'composed' });
    const lv = tilesOf([earned(l2, '2026-11-01', 1, 1, 'keys:tech:1'), earned(l2, '2026-11-09', 1, 1, 'keys:tech:3'), earned(l2, '2026-11-05', 1, 1, 'keys:time:2')]);
    expect(lv.map((t) => t.top.inst).sort()).toEqual(['keys:tech:3', 'keys:time:2']);
  });
  it('keys outside the catalogue are not shown', () => {
    expect(shelfEntries({ 'tech:retired-thing': '2026-11-01', 'ZZZ#1': '2026-11-01' }, null)).toEqual([]);
  });
});
