// SPEC-TEACHER-VIEW v32.4 §4.2: the kind table, the ledger kinds, XP-only completeness and the xp-carry rows.
import { describe, expect, it } from 'vitest';
import { ledgerKindOf, NON_CATALOGUE_IDS, PATH_LESSON_IDS, resultKind, RESULT_KIND_VERSION } from '../src/engine/resultKind';
import { XP_ONLY_IDS } from '../src/engine/xpOnly';
import { minuteArea } from '../src/engine/snapshot';
import { rowXpCap, splitXpCarry, XP_CARRY_LIVE, xpCarryRows } from '../src/engine/xpCarry';
import { rowCounts } from '../src/cloud/cloud';
import { readFileSync } from 'node:fs';
import { TEST_SESSION_RE } from '../src/engine/sessionIds';
import { lastSqlDefinition } from './sqlDefs';

describe('tv-kind-parity-sql (client half)', () => {
  it('no enumerated id lands in `other` (the SQL fallback is `ear`)', () => {
    for (const id of PATH_LESSON_IDS) expect(resultKind('a1b2c3-x9y8z7', id), id).not.toBe('other');
    for (const r of NON_CATALOGUE_IDS) expect(resultKind(r.sessionId, r.lessonId), `${r.sessionId} ${r.lessonId}`).not.toBe('other');
    expect(RESULT_KIND_VERSION).toBeGreaterThan(0);
  });
  it('first match: reward before test before everything; the piece coach before self', () => {
    expect(resultKind('tech-keys-1', 'improv-vocab')).toBe('reward');
    expect(resultKind('test-keys-c-1', 'technique-test')).toBe('test');
    expect(resultKind('a1-b2', 'placement')).toBe('test');
    expect(resultKind('piece-1', 'log:piece')).toBe('repertoire');
    expect(resultKind('log-1', 'log:piece')).toBe('self');
    expect(resultKind('wk-1', 'log:other')).toBe('self');
    expect(resultKind('tech-keys-1', 'repertoire-melody')).toBe('technique');
    expect(resultKind('vocal-2-x', 'vocal-2')).toBe('technique');
    expect(resultKind('improv:keys:scale:x', 'improv-scale')).toBe('improv');
    expect(resultKind('comp-keys-1-120', 'chart-comp')).toBe('repertoire');
    expect(resultKind('mysong-keys-x', 'my-song-keys')).toBe('repertoire');
    expect(resultKind('game:prog-puzzle:20261201', 'game-prog-puzzle')).toBe('games');
    expect(resultKind('bingo-AB-1', 'ear-bingo')).toBe('ear');
    expect(resultKind('step-step-topic.x.1-mi9xk2a1', 'topic')).toBe('ear');
    expect(resultKind('x', 'something-new')).toBe('other');
  });
  it('minuteArea(ledger bucket) === the row kind for every measured kind (N2)', () => {
    const area = (k: string) => minuteArea(`c|${k}|s||q`);
    const pairs: [string, string, string][] = [
      ['tech-keys-1', 'technique', 'technique'], ['vocal-2-x', 'vocal-2', 'technique'], ['improv:keys:scale:x', 'improv-scale', 'improv'],
      ['rep-1', 'rep-keys-x', 'repertoire'], ['comp-keys-1-120', 'chart-comp', 'repertoire'], ['piece-1', 'log:piece', 'repertoire'],
      ['a-b', 'intervals', 'ear'], ['game:x', 'game-rush-scale', 'games'],
    ];
    for (const [s, l, want] of pairs) {
      const lk = ledgerKindOf(resultKind(s, l), l)!;
      expect(area(lk), `${l} → ${lk}`).toBe(want);
    }
    expect(ledgerKindOf(resultKind('xpc-1-0', 'xp-carry'))).toBeNull();
    expect(ledgerKindOf(resultKind('test-ear-c-1', 'placement'))).toBe('test');
    expect(ledgerKindOf(resultKind('log-1', 'log:other'))).toBe('offapp');
  });
});

describe('the SQL twins (phase-0 migration, not applied): the same lists as the client', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20270102000000_toneturn_teacher_view_0.sql', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  it('the reward set, the test set, the test-id regex and the table version match', () => {
    expect(sql).toContain(`when p_lesson in (${[...XP_ONLY_IDS].map((x) => `'${x}'`).join(', ')}) then 'reward'`);
    expect(sql).toContain("when p_lesson in ('technique-test', 'placement') then 'test'");
    // SPEC-COURSE-REGISTRY §6.1.1: the LAST definition of toneturn_test_of (a later migration may redefine it)
    expect(lastSqlDefinition('toneturn_test_of')!.body).toContain(`'${TEST_SESSION_RE.source}'`);
    expect(sql).toContain(`version ${RESULT_KIND_VERSION}`);
    expect(sql).toContain('NOT APPLIED — dry-run first');
    // the server streak's results branch is the client's row rule (owner 2026-12-01: every row but reward)
    expect((sql.match(/toneturn_result_kind\(r\.session_id, r\.lesson_id\) <> 'reward'/g) ?? []).length).toBe(2);
  });
});

describe('tv-xp-only-complete', () => {
  it('the reward set holds every XP-only lesson id the spec lists', () => {
    for (const id of ['momentum-bonus', 'challenge-learned', 'unit-mastered', 'improv-vocab', 'xp-carry', 'test-xp']) {
      expect(XP_ONLY_IDS.has(id), id).toBe(true);
      expect(resultKind('s-1', id)).toBe('reward');
    }
  });
});

describe('xp-carry companion rows (§4.2.1)', () => {
  const main = { lessonId: 'encore', sessionId: 'tech-keys-1764000000000', total: 6, xp: 400, completedAt: '2026-12-01T10:00:00.000Z', course: 'keys' as const };
  it('the caps: 20 × total (≤ 50), a repertoire row 200', () => {
    expect(rowXpCap(main)).toBe(120);
    expect(rowXpCap({ lessonId: 'rep-keys-x', total: 50 })).toBe(200);
    expect(rowXpCap({ lessonId: 'technique', total: 80 })).toBe(1000);
  });
  it('tv-row-xp-cap-consistent (pure half): main + companions carry exactly the session XP, every row inside the CHECKs', () => {
    const { main: m, carry } = splitXpCarry(main, 2500);
    expect(m.xp).toBe(120);
    expect(carry.map((c) => c.xp)).toEqual([1000, 1000, 380]);
    expect(m.xp + carry.reduce((a, c) => a + c.xp, 0)).toBe(2500);
    for (const c of carry) {
      expect(c.lessonId).toBe('xp-carry');
      expect(resultKind(c.sessionId, c.lessonId)).toBe('reward');
      expect(c.xpCounted).toBe(true);
      expect(c.course).toBe('keys');
      expect(c.completedAt).toBe(main.completedAt);
      expect('items' in c).toBe(false);
      expect('durationMs' in c).toBe(false);
      // the server row equals the local one: rowCounts clamps nothing
      expect(rowCounts(c)).toEqual({ total: c.total, first_try: 0, xp: c.xp });
    }
    expect(carry.map((c) => c.sessionId)).toEqual(['xpc-tech-keys-1764000000000-0', 'xpc-tech-keys-1764000000000-1', 'xpc-tech-keys-1764000000000-2']);
  });
  it('tv-row-xp-cap-rep-drill (pure half): a repertoire drill row over 200 XP', () => {
    const rep = { lessonId: 'rep-keys-autumn', sessionId: 'rep-1764000000000', total: 30, xp: 260, completedAt: main.completedAt };
    const { main: m, carry } = splitXpCarry(rep);
    expect(m.xp).toBe(200);
    expect(carry).toHaveLength(1);
    expect(carry[0].xp).toBe(60);
    expect(carry[0].total).toBe(3);
  });
  it('fits the cap: no companion; and writing them waits for the migration', () => {
    expect(xpCarryRows({ ...main, xp: 100 })).toEqual([]);
    expect(XP_CARRY_LIVE).toBe(false);
  });
});
