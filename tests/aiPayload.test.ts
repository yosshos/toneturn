// PM §6.28 (owner M10, zoom-out decision 6): the AI gets levels, statuses, error tags and minutes — no ratings.
// Guard `ai-payload-fields`.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { aiContextViolations, sanitizeAiContext } from '../src/engine/analysis/aiPayload';
import { profileDigest } from '../src/engine/analysis/profile';

describe('AI payload: no ratings (PM §6.28)', () => {
  it('forbidden keys and retired-measure wording are stripped at any depth; the rest is kept', () => {
    const ctx = {
      session: 'technique coach',
      tier: 'T3',
      minutes: 12,
      rating: 1420,
      profile: { strengths: [{ id: 'e:up', finding: 'Ear Index up 40 in four weeks' }, { id: 'k:1', finding: 'steadier left hand' }], Elo: 1500 },
      closeToSealed: 'unit 3: close to sealed; left: D major at 96',
      note: 'unit 2: 3/5 mastered',
      weakSpots: ['Elongated phrases', 'E♭ at ♩80'],
    };
    const out = sanitizeAiContext(ctx);
    expect(aiContextViolations(out)).toEqual([]);
    expect(out).toMatchObject({ session: 'technique coach', minutes: 12, closeToSealed: ctx.closeToSealed, weakSpots: ['Elongated phrases', 'E♭ at ♩80'] });
    expect(out).not.toHaveProperty('tier');
    expect(out).not.toHaveProperty('note');
    expect(out.profile.strengths).toEqual([{ id: 'k:1', finding: 'steadier left hand' }]);
    expect(ctx.tier).toBe('T3'); // the input is not changed
  });

  it('the profile digest has no rating, Ear Index, mastered or tier field, and drops the Ear Index row', () => {
    const row = (id: string, en: string) => ({ id, source: 'ear', tone: 'strength', text: { en, he: en }, confidence: 1 });
    const d = profileDigest({ strengths: [row('e:up', 'Ear Index up 40 in four weeks'), row('c:1', 'thirds steady')], patterns: [], gone: [] } as never, { nearMastery: 'unit 1: close to sealed' });
    expect(d.strengths.map((s) => s.id)).toEqual(['c:1']);
    expect(d.closeToSealed).toBe('unit 1: close to sealed');
    expect(aiContextViolations(d)).toEqual([]);
    for (const k of ['rating', 'earIndex', 'mastered', 'tier', 'nearMastery']) expect(d).not.toHaveProperty(k);
  });

  it('every request passes the gate, and the edge function strips the same keys and versions its cache', () => {
    const client = readFileSync('src/cloud/ai.ts', 'utf8');
    expect(client).toMatch(/context: sanitizeAiContext\(r0\.context\)/);
    const fn = readFileSync('supabase/functions/toneturn-ai/index.ts', 'utf8');
    expect(fn).toMatch(/stripRatings\(body\.context/);
    expect(fn).toMatch(/\$\{context\}\|\$\{PROMPT_VERSION\}/);
    expect(fn).not.toMatch(/nearMastery/);
    expect(fn).toMatch(/what moved up or closed/);
    // the coach debrief sends no tier string
    expect(readFileSync('src/ui/Drills.tsx', 'utf8')).not.toMatch(/tier: tier >= 0 \? `T\$\{tier\}`/);
  });
});
