// Report a problem (closed beta, 2026-12-05): the scrubber leaves no keys, tokens or emails; the offline queue sends
// once online and keeps its caps; the payload has the table's shape (toneturn_bug_reports, 20270109000000).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { argText, BUG_AREAS, BUG_LIMITS, BugQueue, buildPayload, collectDetails, ConsoleRing, installConsoleCapture, scrubDeep, scrubText, sendResultOf, type BugPayload, type KV, type SendResult } from '../src/cloud/bugReport';
import { APP_VERSION } from '../src/version';

const JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
const memKV = (): KV & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};
const payload = (text = 'The count-in never started'): BugPayload => buildPayload({ text, area: 'exercise', includeDetails: false })!;
const DAY = Date.parse('2026-12-05T10:00:00Z');

describe('scrubber: no keys, tokens or emails leave the device', () => {
  it('removes emails, JWTs, bearer tokens and keys from text', () => {
    const s = scrubText(`user jane.doe@example.com token ${JWT} Authorization: Bearer abcdefghijklmnop1234 key sk-ant-api03-AbCdEf123456 sb_publishable_AbCdEf1234567 apikey=supersecretvalue`);
    expect(s).not.toMatch(/jane\.doe|example\.com|eyJ|abcdefghijklmnop1234|sk-ant-api03|sb_publishable_AbC|supersecretvalue/);
    expect(s).toContain('<email>');
  });
  it('drops URL queries and fragments (OAuth codes) and clips long text', () => {
    const u = scrubText('at https://x.supabase.co/auth/v1/callback?code=abc123#access_token=zzz999');
    expect(u).toContain('https://x.supabase.co/auth/v1/callback');
    expect(u).not.toMatch(/abc123|zzz999/);
    expect(scrubText('a bc '.repeat(300), 300)).toHaveLength(300);
  });
  it('scrubs every string inside nested details, numbers and booleans pass', () => {
    const d = scrubDeep({ a: 'mail me at a@b.co', n: 3, ok: true, list: [{ t: `Bearer ${'x'.repeat(20)}` }], none: null });
    expect(JSON.stringify(d)).not.toMatch(/a@b\.co|xxxxxxxxxxxx/);
    expect(d.n).toBe(3);
    expect(d.ok).toBe(true);
    expect(d.none).toBeNull();
  });
  it('the console ring keeps the last 20 lines, scrubbed when recorded', () => {
    const ring = new ConsoleRing();
    for (let i = 0; i < 25; i++) ring.push('warn', [`line ${i}`]);
    ring.push('error', ['failed for', 'someone@mail.com', new Error(`token=${'q'.repeat(12)}`)]);
    const l = ring.list();
    expect(l).toHaveLength(BUG_LIMITS.consoleLines);
    expect(l[0].msg).toBe('line 6');
    expect(l.at(-1)!.level).toBe('error');
    expect(l.at(-1)!.msg).not.toMatch(/someone@mail\.com|qqqqqqqqqqqq/);
  });
  it('the capture records console.error / warn and still logs them', () => {
    const seen: unknown[][] = [];
    const fake = { error: (...a: unknown[]) => void seen.push(a), warn: (...a: unknown[]) => void seen.push(a) };
    const ring = new ConsoleRing();
    installConsoleCapture(fake, ring);
    fake.error('boom', { password: 'hunter22' });
    fake.warn('careful');
    expect(seen).toHaveLength(2);
    expect(ring.list().map((x) => x.level)).toEqual(['error', 'warn']);
    expect(ring.list()[0].msg).not.toContain('hunter22');
  });
});

describe('console arguments: bounded work', () => {
  it('names React elements, DOM nodes and big objects instead of stringifying them', () => {
    expect(argText({ $$typeof: Symbol.for('react.element'), type: 'div', props: { children: 'x' } })).toBe('[React element]');
    expect(argText({ nodeType: 1, nodeName: 'BUTTON' })).toBe('[button]');
    const big = Object.fromEntries(Array.from({ length: 5000 }, (_, i) => [`k${i}`, 'v'.repeat(10)]));
    expect(argText(big)).toBe('[object, large]');
    expect(argText(Array.from({ length: 5000 }, (_, i) => i))).toBe('[array, large]');
    expect(argText({ a: 1, b: 'two' })).toBe('{"a":1,"b":"two"}');
    const cyc: Record<string, unknown> = {};
    cyc.self = cyc;
    expect(argText(cyc)).toBe('[object Object]');
  });
});

describe('payload shape', () => {
  it('matches the table columns; details only when ticked', () => {
    const off = buildPayload({ text: '  Sound stopped after the pause  ', area: 'sound', includeDetails: false })!;
    expect(Object.keys(off).sort()).toEqual(['app_version', 'area', 'details', 'text']);
    expect(off).toEqual({ text: 'Sound stopped after the pause', area: 'sound', details: {}, app_version: APP_VERSION });
    const ring = new ConsoleRing();
    ring.push('error', ['AudioContext was not allowed to start']);
    const d = collectDetails({ route: 'lesson', course: 'piano', lang: 'he', exercise: 'l-intervals-1', item: 'q3' }, { midi: true, audio: 'suspended' }, ring.list());
    const on = buildPayload({ text: 'No sound in the lesson', area: null, includeDetails: true }, d)!;
    expect(on.area).toBeNull();
    expect(Object.keys(on.details).sort()).toEqual(['audio', 'console', 'course', 'device', 'exercise', 'item', 'lang', 'midi', 'online', 'route', 'version']);
    expect(on.details).toMatchObject({ version: APP_VERSION, route: 'lesson', course: 'piano', exercise: 'l-intervals-1', item: 'q3', midi: true, audio: 'suspended', lang: 'he' });
    expect((on.details as { console: unknown[] }).console).toHaveLength(1);
    expect(JSON.stringify(on).length).toBeLessThan(16_000);
  });
  it('refuses text under 5 characters, caps it at 2000, scrubs it, ignores an unknown area', () => {
    expect(buildPayload({ text: ' abc ', area: null, includeDetails: false })).toBeNull();
    expect(buildPayload({ text: 'the sound cut out '.repeat(300), area: null, includeDetails: false })!.text).toHaveLength(BUG_LIMITS.maxText);
    expect(buildPayload({ text: 'reach me at me@here.org please', area: null, includeDetails: false })!.text).not.toContain('me@here.org');
    expect(buildPayload({ text: 'something broke', area: 'nope' as never, includeDetails: false })!.area).toBeNull();
  });
  it('the chip set and the migration agree', () => {
    const sql = readFileSync('supabase/migrations/20270109000000_toneturn_bug_reports.sql', 'utf8');
    for (const a of BUG_AREAS) expect(sql).toContain(`'${a}'`);
    expect(sql).toMatch(/between 5 and 2000/);
    expect(sql).not.toMatch(/for (select|update|delete) to authenticated/);
  });
});

describe('offline queue', () => {
  it('offline: nothing is sent; once online the queue flushes once and empties', async () => {
    const kv = memKV();
    const q = new BugQueue(kv);
    q.enqueue(payload('first report here'), DAY);
    q.enqueue(payload('second report here'), DAY + 1);
    const sent: string[] = [];
    const send = async (p: BugPayload): Promise<SendResult> => (sent.push(p.text), 'ok');
    expect(await q.flush(send, false)).toBe(0);
    expect(sent).toEqual([]);
    // reload: a new queue reads the same storage
    const q2 = new BugQueue(kv);
    expect(q2.pending()).toHaveLength(2);
    const [a, b] = await Promise.all([q2.flush(send, true), q2.flush(send, true)]);
    expect(a).toBe(2);
    expect(b).toBe(2); // the second call joined the first flush
    expect(sent).toEqual(['first report here', 'second report here']);
    expect(q2.pending()).toEqual([]);
  });
  it('stops at a report that must wait (signed out / network) and keeps the rest in order; drops refused ones', async () => {
    const q = new BugQueue(memKV());
    q.enqueue(payload('one one one'), DAY);
    q.enqueue(payload('two two two'), DAY);
    q.enqueue(payload('three three'), DAY);
    const results: SendResult[] = ['drop', 'retry'];
    expect(await q.flush(async () => results.shift() ?? 'ok', true)).toBe(0);
    expect(q.pending().map((x) => x.payload.text)).toEqual(['two two two', 'three three']);
    expect(await q.flush(async () => { throw new Error('offline'); }, true)).toBe(0);
    expect(q.pending()).toHaveLength(2);
    expect(await q.flush(async () => 'ok', true)).toBe(2);
  });
  it('caps: 10 reports a day (the 11th is refused, tomorrow is fine), 20 waiting at most', () => {
    const q = new BugQueue(memKV());
    for (let i = 0; i < BUG_LIMITS.perDay; i++) expect(typeof q.enqueue(payload(`report ${i} text`), DAY + i)).toBe('object');
    expect(q.canSubmit(DAY)).toBe(false);
    expect(q.enqueue(payload('one too many'), DAY + 100)).toBe('limit');
    const next = DAY + 86_400_000;
    expect(q.canSubmit(next)).toBe(true);
    for (let i = 0; i < BUG_LIMITS.queueMax - BUG_LIMITS.perDay; i++) q.enqueue(payload(`day two ${i} text`), next + i);
    expect(q.pending()).toHaveLength(BUG_LIMITS.queueMax);
    expect(q.enqueue(payload('the queue is full'), next + 86_400_000)).toBe('full');
  });
  it('42xxx (no table / grant) and P0001 (server cap) park a report: the ones behind it still go', async () => {
    expect(sendResultOf('42P01')).toBe('park');
    expect(sendResultOf('42501')).toBe('park');
    expect(sendResultOf('P0001')).toBe('park');
    expect(sendResultOf('23514')).toBe('drop');
    expect(sendResultOf('')).toBe('retry');
    expect(sendResultOf(undefined)).toBe('retry');
    const q = new BugQueue(memKV());
    q.enqueue(payload('parked one here'), DAY);
    q.enqueue(payload('goes through ok'), DAY);
    const sent: string[] = [];
    expect(await q.flush(async (p) => (p.text.startsWith('parked') ? 'park' : (sent.push(p.text), 'ok')), true)).toBe(1);
    expect(sent).toEqual(['goes through ok']);
    expect(q.pending()).toEqual([]);
    expect(q.parked().map((x) => x.payload.text)).toEqual(['parked one here']);
  });
  it('a broken stored queue reads as empty', () => {
    const kv = memKV();
    kv.set('tt.bugreports.queue', '{not json');
    expect(new BugQueue(kv).pending()).toEqual([]);
  });
});
