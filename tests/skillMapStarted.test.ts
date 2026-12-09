// Owner 2026-12-08: the skill map was empty after ~350 clean takes (every key's scale clean at the target, but each on
// one day only, so nothing passed yet). A started area must say what is there and the way to its first level.
import { describe, expect, it } from 'vitest';
import { courseView } from '../src/engine/progressView';
import { radarValue, startedWords, toLevelHint } from '../src/ui/SkillMap';
import { catalog } from '../src/engine/drills/generate';
import { levelDrills, itemTargetBpm } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type ItemState } from '../src/engine/drills/types';

function cleanOneDay(): Record<string, ItemState> {
  const fam = catalog().find((f) => f.id === 'scales')!;
  const lv = fam.levels.find((l) => levelDrills(l, DEFAULT_DRILL_SETTINGS.keyOrder).length >= 3)!;
  const out: Record<string, ItemState> = {};
  // (clean at the target, under the margin: 1.2 × the target on one day passes since 2026-12-08)
  levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder).slice(0, 3).forEach((d, i) => {
    const t = itemTargetBpm(d);
    const day = `2026-11-2${i + 1}`;
    out[d.itemId] = { itemId: d.itemId, family: 'scales', takes: 20, last: `${day}T10:10:00.000Z`, passLog: [1, 2, 3, 4].map((m) => ({ at: `${day}T10:0${m}:00.000Z`, bpm: t + 1 })) } as unknown as ItemState;
  });
  return out;
}

describe('skill map: a started area is never empty (owner 2026-12-08)', () => {
  const v = courseView('keys', { items: cleanOneDay(), vocalPassed: [], vocalTakes: [] });
  const tech = v.areas.find((a) => a.area === 'technique')!;
  it('counts the exercises clean at the target on one day only as waiting for a second session', () => {
    expect(tech.status).toBe('started');
    expect(tech.waiting).toBeGreaterThanOrEqual(2);
    expect(startedWords(tech, 'en')).toContain(`${tech.waiting} waiting for a second session`);
    expect(startedWords(tech, 'he')).toContain(`${tech.waiting} מחכים לסשן נוסף`);
    expect(toLevelHint(tech, 'en')).toContain('one clean take in another session passes each');
  });
  it('the radar draws a hollow point for a started area', () => {
    expect(radarValue(tech).hollowAt).toBeGreaterThan(0);
  });
});
