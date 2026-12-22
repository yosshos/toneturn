// Owner 2026-12-21: Play-along is free play only; a teacher's "improvise under rules" assignment runs on the piano's stage
// take (Drills › Improvisation, the one engine) when the stage serves every rule of the challenge, and is handed in as a
// drills run. Other challenges / courses fall back to the free Play-along hand-in (no rule checked).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { challengeStageTake } from '../src/engine/improv/challengeTake';
import { STAGE_FAMILY } from '../src/engine/improv/stageLadder';
import { CONSTRAINTS } from '../src/engine/drills/variationAxes';

const yes = { acquired: () => true };
const rulesOf = (d: NonNullable<ReturnType<typeof challengeStageTake>>) => new Set([...(d.goal.improv?.cards ?? []), ...(d.goal.stage?.constraints ?? []).map((c) => CONSTRAINTS.find((x) => x.id === c.id)?.card)]);

describe('a rules assignment on the stage take', () => {
  it('a challenge the stage serves over a standard: the stage over the tune, with the challenge rule as the take rule', () => {
    const d = challengeStageTake('rules:dialogue@std:blues-f', yes);
    expect(d).not.toBeNull();
    expect(d!.itemId.startsWith(`${STAGE_FAMILY}:`)).toBe(true);
    expect(d!.spec.tune?.std).toBe('blues-f');
    const r = rulesOf(d!);
    expect(r.has('call-response')).toBe(true);
    expect(r.has('motif-dev')).toBe(true);
  });
  it('a challenge the stage serves over an improvisation level: the level chart take with the rule', () => {
    const d = challengeStageTake('rules:lick-every-4@lv:5', yes);
    expect(d).not.toBeNull();
    expect(rulesOf(d!).has('lick-every-4')).toBe(true);
  });
  it('a challenge the piano cannot grade: null (falls back to the free Play-along hand-in)', () => {
    expect(challengeStageTake('rules:one-string-solo@std:blues-f', yes)).toBeNull();
    expect(challengeStageTake('rules:bebop-test@std:blues-f', yes)).not.toBeNull();
    expect(challengeStageTake('rules:nope@lv:5', yes)).toBeNull();
    expect(challengeStageTake('rules:dialogue@std:no-such-tune', yes)).toBeNull();
    expect(challengeStageTake('chart:x', yes)).toBeNull();
  });
  it('App routes a piano rules assignment to the stage take first, handed in as a drills run', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    const i = app.indexOf("a.kind === 'chart' && a.ref?.startsWith('rules:')");
    const body = app.slice(i, i + 1600);
    expect(body).toMatch(/improvInDrills\(s\.activeCourse\)/);
    expect(body).toMatch(/challengeStageTake\(a\.ref/);
    expect(body).toMatch(/drillFrom: 'assign', chartQueue: \[d\]/);
    expect(body.indexOf('challengeStageTake')).toBeLessThan(body.indexOf('chartOfRulesRef'));
  });
});
