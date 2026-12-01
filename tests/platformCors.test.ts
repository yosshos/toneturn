// Platform floor (2026-12-01): the AI and errlog edge functions answer only the app's origins, and the overall AI spend
// ceiling is estimated from token usage.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { corsHeaders, extraOrigins, foreignOrigin, originAllowed } from '../supabase/functions/_shared/cors';
import { costMicroUsd, dailyCapMicro, overBudget } from '../supabase/functions/_shared/aiSpend';

describe('CORS allow-list', () => {
  it.each(['https://7sense.netlify.app', 'https://yosshos.github.io', 'https://deploy-preview-12--7sense.netlify.app', 'http://localhost:5173', 'https://localhost:4173', 'http://127.0.0.1:5174', 'https://192.168.1.20:5173', 'http://10.0.0.5:5173'])('allows %s', (o) => {
    expect(originAllowed(o)).toBe(true);
    expect(corsHeaders(o)['Access-Control-Allow-Origin']).toBe(o);
  });
  it.each(['https://evil.example', 'https://7sense.netlify.app.evil.com', 'https://evil--7sense.netlify.app.evil.com', 'https://evil.netlify.app', 'http://7sense.netlify.app', 'https://yosshos.github.io.evil.io', 'https://8.8.8.8', 'null', ''])('refuses %s', (o) => {
    expect(originAllowed(o)).toBe(false);
    expect(corsHeaders(o)['Access-Control-Allow-Origin']).toBeUndefined();
  });
  it('never answers with a wildcard, and varies by Origin', () => {
    const h = corsHeaders('https://7sense.netlify.app');
    expect(Object.values(h)).not.toContain('*');
    expect(h.Vary).toBe('Origin');
  });
  it('extra origins from the secret match exactly', () => {
    const extra = extraOrigins(' https://partner.example , https://other.example/ ');
    expect(originAllowed('https://partner.example', extra)).toBe(true);
    expect(originAllowed('https://other.example', extra)).toBe(true);
    expect(originAllowed('https://sub.partner.example', extra)).toBe(false);
  });
  it('a foreign browser origin is refused; server calls without an Origin pass', () => {
    expect(foreignOrigin('https://evil.example')).toBe(true);
    expect(foreignOrigin(null)).toBe(false);
    expect(foreignOrigin('https://7sense.netlify.app')).toBe(false);
  });
  it('no edge function answers Access-Control-Allow-Origin: *', () => {
    for (const f of ['toneturn-ai', 'toneturn-errlog']) {
      const src = readFileSync(new URL(`../supabase/functions/${f}/index.ts`, import.meta.url), 'utf-8');
      expect(src).not.toMatch(/Allow-Origin['"]?\s*:\s*['"]\*/);
      expect(src).toContain('corsHeaders(');
      expect(src).toContain('foreignOrigin(');
    }
  });
});

describe('AI spend ceiling', () => {
  it('estimates cost from token usage by model', () => {
    // 1000 in + 500 out on Opus 5.5 ($4 / $20 per MTok) = 0.004 + 0.01 = $0.014
    expect(costMicroUsd('claude-opus-5-5', { input_tokens: 1000, output_tokens: 500 })).toBe(14_000);
    expect(costMicroUsd('claude-haiku-5-5', { input_tokens: 1000, output_tokens: 400 })).toBe(300);
    // unknown models count at the most expensive known price
    expect(costMicroUsd('claude-new', { input_tokens: 1000, output_tokens: 500 })).toBe(14_000);
    expect(costMicroUsd('claude-sonnet-5-5', null)).toBe(0);
  });
  it('the cap comes from the secret, with a safe default', () => {
    expect(dailyCapMicro('12.5')).toBe(12_500_000);
    expect(dailyCapMicro(undefined)).toBe(5_000_000);
    expect(dailyCapMicro('abc')).toBe(5_000_000);
    expect(dailyCapMicro('0')).toBe(5_000_000);
    expect(overBudget(5_000_000, 5_000_000)).toBe(true);
    expect(overBudget(4_999_999, 5_000_000)).toBe(false);
  });
  it('the AI function checks the ceiling before calling and books every call', () => {
    const src = readFileSync(new URL('../supabase/functions/toneturn-ai/index.ts', import.meta.url), 'utf-8');
    expect(src.indexOf("json({ error: 'budget' }, 503)")).toBeGreaterThan(0);
    expect(src.indexOf("json({ error: 'budget' }, 503)")).toBeLessThan(src.indexOf('client.messages.create'));
    expect(src).toContain('costMicroUsd(model, r.usage)');
    expect(src).toContain("rpc('toneturn_ai_spend_add'");
  });
});
