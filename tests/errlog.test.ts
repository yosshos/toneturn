// Platform floor (2026-12-01): the self-hosted error log never carries personal data, and it is rate-limited.
import { describe, expect, it } from 'vitest';
import { cleanReport, fingerprint, routeName, scrub } from '../supabase/functions/_shared/errScrub';
import { ErrLimiter, ErrQueue } from '../src/cloud/errlog';
import type { ErrReport } from '../supabase/functions/_shared/errScrub';

const JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZW1haWwiOiJhQGIuY28ifQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

describe('scrub: no personal data or secrets', () => {
  it('removes emails', () => {
    expect(scrub('no user for jane.doe+music@example.co.uk here')).toBe('no user for <email> here');
  });
  it('removes JWTs and bearer tokens', () => {
    expect(scrub(`token ${JWT}`)).not.toContain('eyJ');
    expect(scrub('Authorization: Bearer abcdefghijklmnop1234')).not.toContain('abcdefghijklmnop1234');
  });
  it('removes API keys by prefix', () => {
    const s = scrub('key sk-ant-api03-AbCdEf123456 and sb_secret_AbCdEf1234567 and AIzaSyA1234567890abcdefghijklmno');
    expect(s).not.toMatch(/sk-ant-api03|sb_secret_AbC|AIzaSy/);
  });
  it('removes key=value secrets', () => {
    const s = scrub('failed: access_token=abc.def.ghi&refresh_token=xyz123 password: hunter22 otp=123456');
    expect(s).not.toMatch(/abc\.def|xyz123|hunter22|123456/);
  });
  it('drops query strings and fragments of URLs but keeps the path', () => {
    const s = scrub('at https://7sense.netlify.app/assets/index-a1b2.js?v=1#access_token=SECRET:10:20 and https://x.supabase.co/auth/v1/callback?code=abc');
    expect(s).toContain('https://7sense.netlify.app/assets/index-a1b2.js');
    expect(s).not.toContain('SECRET');
    expect(s).not.toContain('code=abc');
  });
  it('removes uuids, long hex and long digit runs', () => {
    const s = scrub('user 3f2b8c1e-9a7d-4e5f-8b6a-1c2d3e4f5a6b phone +972 54 123 4567 hash ' + 'a'.repeat(40));
    expect(s).not.toMatch(/3f2b8c1e|123 4567|aaaaaaaaaa/);
  });
  it('keeps the useful parts of a stack (file names and line:col)', () => {
    const s = scrub("TypeError: Cannot read properties of undefined (reading 'tier')\n    at Drills (https://7sense.netlify.app/assets/index-AbC123.js:4512:77)");
    expect(s).toContain("reading 'tier'");
    expect(s).toContain(':4512:77');
  });
});

describe('cleanReport', () => {
  const now = new Date('2026-12-01T10:00:00Z');
  it('keeps only the allowed fields, scrubbed and clipped', () => {
    const r = cleanReport(
      {
        kind: 'error',
        message: 'x'.repeat(2000) + ' me@x.com',
        stack: 'at f (https://a.b/c.js?token=1:1:1)',
        version: '0.151.3',
        route: '#/drills/3f2b8c1e-9a7d-4e5f-8b6a-1c2d3e4f5a6b?x=me@x.com',
        ua: 'Mozilla/5.0',
        device: 'abcd-1234-efgh',
        count: 5,
        at: now.toISOString(),
        // unknown fields must be dropped
        ...({ email: 'me@x.com', notes: 'my private note', userId: 'u1' } as object),
      } as Record<string, unknown>,
      now,
    )!;
    expect(Object.keys(r).sort()).toEqual(['at', 'count', 'device', 'fp', 'kind', 'message', 'route', 'stack', 'ua', 'version']);
    expect(r.message.length).toBeLessThanOrEqual(500);
    expect(r.route).toBe('drills');
    expect(JSON.stringify(r)).not.toMatch(/me@x\.com|private note|token=1/);
  });
  it('refuses empty messages, fixes bad kinds, devices, versions and far-off times', () => {
    expect(cleanReport({ message: '   ' }, now)).toBeNull();
    expect(cleanReport(null, now)).toBeNull();
    const r = cleanReport({ message: 'boom', kind: 'hack', device: 'me@x.com', version: '<script>', at: '1999-01-01' }, now)!;
    expect(r.kind).toBe('error');
    expect(r.device).toBe('unknown');
    expect(r.version).toBe('unknown');
    expect(r.at).toBe(now.toISOString());
  });
  it('routeName keeps the screen only', () => {
    expect(routeName('#/settings')).toBe('settings');
    expect(routeName('')).toBe('home');
    expect(routeName('https://7sense.netlify.app/#/mysong/abc')).toBe('mysong');
  });
  it('fingerprint is stable across builds (hashed file names and line numbers ignored)', () => {
    const a = fingerprint('TypeError: x', 'TypeError: x\n    at f (https://a/assets/index-AbCdEf12.js:10:20)');
    const b = fingerprint('TypeError: x', 'TypeError: x\n    at f (https://a/assets/index-ZyXwVu98.js:11:3)');
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe('rate limit', () => {
  it('allows perMinute reports a minute, then refuses until the minute passes', () => {
    const l = new ErrLimiter({ perMinute: 3, perSession: 100, perDay: 100 });
    const t0 = Date.parse('2026-12-01T10:00:00Z');
    expect([l.take(t0), l.take(t0 + 1), l.take(t0 + 2), l.take(t0 + 3)]).toEqual([true, true, true, false]);
    expect(l.take(t0 + 61_000)).toBe(true);
  });
  it('caps a session and a day', () => {
    const t0 = Date.parse('2026-12-01T10:00:00Z');
    const s = new ErrLimiter({ perMinute: 100, perSession: 2, perDay: 100 });
    expect([s.take(t0), s.take(t0), s.take(t0)]).toEqual([true, true, false]);
    const d = new ErrLimiter({ perMinute: 100, perSession: 100, perDay: 2 });
    expect([d.take(t0), d.take(t0), d.take(t0)]).toEqual([true, true, false]);
    // a new UTC day opens again
    expect(d.take(t0 + 86_400_000)).toBe(true);
  });
  it('the queue merges repeats of one error into one report with a count', () => {
    const sent: ErrReport[][] = [];
    const q = new ErrQueue((b) => void sent.push(b), new ErrLimiter({ perMinute: 2, perSession: 100, perDay: 100 }), 0, () => ({ route: '#/home', ua: 'UA', device: 'device-1234', version: '1.0.0' }));
    const err = new Error('same thing');
    for (let i = 0; i < 50; i++) q.push('error', err, 1000 + i);
    expect(q.pending()).toHaveLength(1);
    expect(q.pending()[0].count).toBe(50);
    // a flood of different errors stops at the limit
    for (let i = 0; i < 20; i++) q.push('error', new Error(`different ${String.fromCharCode(97 + i)}`), 2000 + i);
    expect(q.pending()).toHaveLength(2);
    q.flush();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toHaveLength(2);
    expect(q.pending()).toHaveLength(0);
  });
  it('a queued report carries no personal data from the error text', () => {
    const q = new ErrQueue(() => {}, new ErrLimiter(), 0, () => ({ route: '#/settings?email=me@x.com', ua: 'UA', device: 'device-1234', version: '1.0.0' }));
    const r = q.push('rejection', new Error(`fetch failed for me@x.com with ${JWT}`))!;
    expect(JSON.stringify(r)).not.toMatch(/me@x\.com|eyJ/);
    expect(r.route).toBe('settings');
  });
});
