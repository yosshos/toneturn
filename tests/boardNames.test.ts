// AUDIT-ZOOMOUT-B G2 / SPEC-SOCIAL §8: every league and board names players by nickname (toneturn_public_name), honours
// "anonymous on boards", and the league (strangers) never names young players. The Google display_name must never
// reach a board. This reads the latest definition of each league/board function across the migrations.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const dir = new URL('../supabase/migrations/', import.meta.url);
const latest = new Map<string, { file: string; body: string }>();
for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
  const sql = readFileSync(new URL(file, dir), 'utf8');
  const re = /create or replace function public\.(\w*(?:league|board)\w*)\s*\([\s\S]*?\$\$([\s\S]*?)\$\$/g;
  for (let m = re.exec(sql); m; m = re.exec(sql)) latest.set(m[1], { file, body: m[2] });
}

describe('board and league names', () => {
  it('finds the league and the boards', () => {
    for (const f of ['toneturn_league', 'toneturn_game_board', 'toneturn_daily_board_band', 'toneturn_class_board', 'toneturn_phrase_board']) {
      expect(latest.has(f), f).toBe(true);
    }
  });
  it('no league or board function reads display_name', () => {
    const bad = [...latest].filter(([, v]) => /display_name/.test(v.body)).map(([k, v]) => `${k} (${v.file})`);
    expect(bad).toEqual([]);
  });
  it('every board that returns names uses the nickname and the anonymous setting', () => {
    for (const [name, { body }] of latest) {
      if (!/'name'|as name\b/.test(body)) continue;
      expect(body, name).toMatch(/toneturn_public_name/);
      expect(body, name).toMatch(/'onBoards'\) = 'anonymous'/);
    }
  });
  it('the league hides young players from the cohort', () => {
    expect(latest.get('toneturn_league')!.body).toMatch(/toneturn_is_young\(x\.user_id\)/);
    // SPEC-SOCIAL v2: an unknown birth year counts as young. S1 (social_v2) lays the conditions out one per line beside
    // the blocked check; every one of them still falls back to the plain 'Player'.
    expect(latest.get('toneturn_league')!.body).toMatch(/p\.birth_year is null\s+or public\.toneturn_is_young\(x\.user_id\)[\s\S]{0,120}?then 'Player'/);
  });
});
