// Owner 2026-12-09: "Games" sessions of a few seconds appeared with no game played — browsing screens (the classical
// library, Me, All tools) fell into the old "anything else is a game" default. Every route in App's Route union must be
// named in exactly one table: not practice, a practice kind, or a game.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_ROUTES, kindOfRoute, NOT_PRACTICE_ROUTES, ROUTE_KINDS } from '../src/engine/practiceTime';

const routes = readFileSync('src/ui/App.tsx', 'utf8').match(/type Route = ([^;]+);/)![1].match(/'([a-z0-9-]+)'/g)!.map((s) => s.slice(1, -1));

describe('every screen has an explicit clock kind', () => {
  it('each route is in exactly one table', () => {
    expect(routes.length).toBeGreaterThan(100);
    const bad = routes.filter((r) => [NOT_PRACTICE_ROUTES.has(r), r in ROUTE_KINDS, GAME_ROUTES.has(r)].filter(Boolean).length !== 1);
    expect(bad).toEqual([]);
  });
  it('browsing screens never run the clock; an unknown screen is not practice', () => {
    for (const r of ['me', 'alltools', 'challenges', 'classical', 'insights', 'friends', 'repertoire', 'some-new-screen']) expect(kindOfRoute(r), r).toBeNull();
    expect(kindOfRoute('rush-scale')).toBe('game');
    expect(kindOfRoute('encore')).toBe('technique');
  });
});
