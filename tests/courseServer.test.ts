// SPEC-COURSE-REGISTRY §6.1.1, CR-SERVER-1 (step 0, after step −1): the server's course and instrument lists agree with the
// client. Reads every migration in file-name order (tests/sqlDefs.ts), takes the LAST definition of every function and the
// last CHECK of the course / instrument columns, finds every list by a defined scan, and compares each to its declared
// expectation. A list the scan finds without a row here fails ("declare it: an expectation or na with a reason").
//
// The scan (§6.1.1): when it holds a course or instrument id (ear voice keys piano guitar bass drums jazz exam lick)
//   - `in (…)` / `not in (…)`;
//   - the arms of `case <x> when '<id>' … [else …] end`;
//   - `= '<id>'` / `<> '<id>'` on the columns and parameters course, p_course, instrument, p.instrument, p ->> 'course'
//     (a closed list: a new course or instrument column is added here in the same commit);
//   - an alternation inside a regex: `(a|b|…)` with two ids or more.
// supabase/functions is scanned by the same rule (today it holds none).
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { COURSE_IDS } from '../src/engine/courses';
import { SESSION_COURSES, TEST_SESSION_RE } from '../src/engine/sessionIds';
import { AXES } from '../src/engine/axes';
import { courseTopTier } from '../src/engine/drills/tiers';
import { lastCheckDefinition, lastSqlDefinition, sqlFunctionNames } from './sqlDefs';

const IDS = ['ear', 'voice', 'keys', 'piano', 'guitar', 'bass', 'drums', 'jazz', 'exam', 'lick'];
const COLS = ['course', 'p_course', 'instrument', 'p.instrument', "p ->> 'course'"];
const quoted = (s: string) => [...s.matchAll(/'([^']*)'/g)].map((m) => m[1]);
const hasId = (vals: string[]) => vals.some((v) => IDS.includes(v));
const stripComments = (sql: string) => sql.replace(/--[^\n]*/g, '');

type Kind = 'in' | 'case' | 'eq' | 'regex';
interface Hit { where: string; kind: Kind; values: string[]; hasElse?: boolean; text: string }

/** Every list in one SQL text, by the four rules above. */
export function scanLists(where: string, sqlText: string): Hit[] {
  const sql = stripComments(sqlText);
  const out: Hit[] = [];
  for (const m of sql.matchAll(/\b(?:not\s+)?in\s*\(([^()]*)\)/gi)) {
    const v = quoted(m[1]);
    if (hasId(v)) out.push({ where, kind: 'in', values: v, text: m[0].replace(/\s+/g, ' ') });
  }
  for (const m of sql.matchAll(/\bcase\s+([\w.]+(?:\s*->>\s*'\w+')?)\s+(when[\s\S]*?)\bend\b/gi)) {
    const arms = [...m[2].matchAll(/when\s+'([^']*)'/gi)].map((a) => a[1]);
    if (hasId(arms)) out.push({ where, kind: 'case', values: arms, hasElse: /\belse\b/i.test(m[2]), text: `case ${m[1]}` });
  }
  for (const col of COLS) {
    const re = new RegExp(`(?<![\\w.>])${col.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s*')}\\s*(=|<>)\\s*'([^']*)'`, 'gi');
    for (const m of sql.matchAll(re)) if (IDS.includes(m[2])) out.push({ where, kind: 'eq', values: [m[2]], text: `${col} ${m[1]} '${m[2]}'` });
  }
  for (const m of sql.matchAll(/\(((?:[a-z]+\|)+[a-z]+)\)/g)) {
    const v = m[1].split('|');
    if (v.filter((x) => IDS.includes(x)).length >= 2) out.push({ where, kind: 'regex', values: v, text: m[0] });
  }
  return out;
}

/** The function and CHECK texts the server runs today: the last definition of each. */
function serverTexts(): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  for (const fn of sqlFunctionNames()) {
    const d = lastSqlDefinition(fn);
    if (d) out.push({ where: fn, text: d.body });
  }
  for (const [t, c] of CHECKS) {
    const d = lastCheckDefinition(t, c);
    if (d) out.push({ where: `${t}.${c}`, text: `${c} in (${d.check.replace(/^.*?\bin\s*\(/s, '').replace(/\)\s*$/, '')})` });
  }
  return out;
}
const CHECKS: [string, string][] = [
  ['toneturn_teacher_starts', 'course'],
  ['toneturn_item_days', 'course'],
  ['toneturn_shared_phrases', 'instrument'],
  ['toneturn_take_notes', 'instrument'],
];

// ───────────────────────────── the expectations ─────────────────────────────
type Na = { na: string };
type Expect = 'COURSE_IDS' | 'COURSE_IDS+lick' | 'COURSE_IDS+legacy' | 'SESSION_COURSES' | 'LickInstrument' | 'storedAs+voice' | 'AXES' | 'NPS_CEIL' | 'topTier' | Na;
const na = (why: string): Na => ({ na: why });
interface Row { where: string; kind: Kind; text: RegExp; expect: Expect }
const LICK_INSTRUMENTS = ['piano', 'guitar', 'bass', 'voice'];
const STORED_PLUS_VOICE = ['piano', 'guitar', 'bass', 'drums', 'voice'];
const NPS_CEIL: Record<string, number> = { piano: 16, guitar: 14, bass: 12, voice: 8 };

/** Filled from the scan of the last definitions (step 0). Each row matches hits by where + kind + text. `elseToday`: the
 *  case has a silent `else` TODAY (a known server gap, §6.1.1: a new course or instrument falls into it); removing it is
 *  a server change outside R1 (SAX's migration), and this row is updated in the same commit. */
const ROWS: (Row & { n?: number; elseToday?: boolean })[] = [
  // social_v2 (activity payload): the course of a feed row (twice: the payload check and the row check)
  { where: 'toneturn_activity_payload_ok', kind: 'in', text: /^in \('ear'/, expect: 'COURSE_IDS', n: 2 },
  { where: 'toneturn_activity_payload_ok', kind: 'eq', text: /^p ->> 'course' = 'voice'$/, expect: 'topTier' },
  // course_levels v2 (20270109010000) dropped 'jazz' / 'exam': the spec's 20270107120000 row (COURSE_IDS + legacy) is superseded
  { where: 'toneturn_clean_course_levels', kind: 'in', text: /^in \('ear'/, expect: 'COURSE_IDS' },
  { where: 'toneturn_course_axes', kind: 'case', text: /^case p_course$/, expect: 'AXES', elseToday: true },
  { where: 'toneturn_measured_minutes', kind: 'in', text: /'technique'/, expect: na("practice areas ('ear' is the ear area), not courses") },
  { where: 'toneturn_week_measure', kind: 'in', text: /'technique'/, expect: na("practice areas ('ear' is the ear area), not courses") },
  { where: 'toneturn_phrase_result', kind: 'case', text: /^case p\.instrument$/, expect: 'NPS_CEIL', elseToday: true },
  { where: 'toneturn_teacher_set_start', kind: 'in', text: /^not in \('keys'/, expect: 'COURSE_IDS' },
  { where: 'toneturn_teacher_set_start', kind: 'eq', text: /^p_course = 'voice'$/, expect: 'topTier' },
  { where: 'toneturn_test_of', kind: 'regex', text: /^\(keys\|/, expect: 'SESSION_COURSES' },
  { where: 'toneturn_teacher_starts.course', kind: 'in', text: /^in \(/, expect: 'COURSE_IDS' },
  { where: 'toneturn_item_days.course', kind: 'in', text: /^in \(/, expect: 'COURSE_IDS+lick' },
  { where: 'toneturn_shared_phrases.instrument', kind: 'in', text: /^in \(/, expect: 'LickInstrument' },
  // practice_activity (2026-12-07): a record's course must be a course id (the put skips anything else)
  { where: 'toneturn_activity_put', kind: 'in', text: /^in \('keys'/, expect: 'COURSE_IDS' },
  { where: 'toneturn_take_notes.instrument', kind: 'in', text: /^in \(/, expect: 'storedAs+voice' },
];

const setEq = (a: string[], b: readonly string[]) => [...new Set(a)].sort().join(',') === [...new Set(b)].sort().join(',');
function check(h: Hit, e: Expect): string | null {
  if (typeof e === 'object') return null;
  switch (e) {
    case 'COURSE_IDS': return setEq(h.values, COURSE_IDS) ? null : `${h.values} ≠ COURSE_IDS`;
    case 'COURSE_IDS+lick': return setEq(h.values, [...COURSE_IDS, 'lick']) ? null : `${h.values} ≠ COURSE_IDS+lick`;
    case 'COURSE_IDS+legacy': return setEq(h.values, [...COURSE_IDS, 'jazz', 'exam']) ? null : `${h.values} ≠ COURSE_IDS+jazz+exam`;
    case 'SESSION_COURSES': return h.values.join('|') === SESSION_COURSES.join('|') ? null : `${h.values} ≠ SESSION_COURSES (order too)`;
    case 'LickInstrument': return setEq(h.values, LICK_INSTRUMENTS) ? null : `${h.values} ≠ LickInstrument`;
    case 'storedAs+voice': return setEq(h.values, STORED_PLUS_VOICE) ? null : `${h.values} ≠ storedAs+voice`;
    case 'AXES': return setEq(h.values, COURSE_IDS) ? null : `${h.values}: one arm per course`;
    case 'NPS_CEIL': return h.values.every((v) => v in NPS_CEIL) ? null : `${h.values} ⊄ NPS_CEIL`;
    case 'topTier': return h.values.every((v) => courseTopTier(v as never) !== 8) ? null : `${h.values}: only courses whose top tier is not 8`;
  }
}

function srcFunctionsTexts(): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  const walk = (d: string) => {
    let names: string[] = [];
    try { names = readdirSync(d); } catch { return; }
    for (const n of names) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|js|sql)$/.test(n)) out.push({ where: p, text: readFileSync(p, 'utf8') });
    }
  };
  walk('supabase/functions');
  return out;
}

describe('CR-SERVER-1: the server lists agree with the client (SPEC-COURSE-REGISTRY §6.1.1)', () => {
  const hits = serverTexts().flatMap((t) => scanLists(t.where, t.text));
  it('the helpers find the definitions the spec names', () => {
    // step −1 put drums back (20270107120000); course_levels v2 (20270109010000) redefined it, drums kept;
    // course_levels v3 (20270116000000, SPEC-MULTI-TRACK §4.3) redefined it again: drums kept, plus s / t / o
    const cl = lastSqlDefinition('toneturn_clean_course_levels');
    expect(cl?.file).toBe('20270116000000_toneturn_course_levels_v3.sql');
    expect(cl?.body).toContain("'drums'");
    for (const key of ["c.value ? 's'", "c.value->'t'", "c.value->'o'"]) expect(cl?.body, key).toContain(key);
    expect(lastSqlDefinition('toneturn_test_of')?.body).toContain(TEST_SESSION_RE.source);
    for (const [t, c] of CHECKS) expect(lastCheckDefinition(t, c), `${t}.${c}`).not.toBeNull();
  });
  it('every list the scan finds has exactly one expectation row, and agrees with it', () => {
    if (process.env.SERVER_LISTS_PRINT) console.log(hits.map((h) => `${h.where} | ${h.kind} | ${h.text} | ${h.values.join(',')}${h.hasElse ? ' | else' : ''}`).join('\n'));
    const bad: string[] = [];
    for (const h of hits) {
      const rs = ROWS.filter((r) => r.where === h.where && r.kind === h.kind && r.text.test(h.text));
      if (rs.length !== 1) { bad.push(`${h.where} ${h.text}: ${rs.length} rows (declare it: an expectation or na with a reason)`); continue; }
      const why = check(h, rs[0].expect);
      if (why) bad.push(`${h.where} ${h.text}: ${why}`);
      if ((rs[0].expect === 'AXES' || rs[0].expect === 'NPS_CEIL') && !!h.hasElse !== !!rs[0].elseToday) bad.push(`${h.where} ${h.text}: else ${h.hasElse ? 'present' : 'gone'} (update elseToday)`);
    }
    for (const r of ROWS) {
      const n = hits.filter((h) => r.where === h.where && r.kind === h.kind && r.text.test(h.text)).length;
      if (n !== (r.n ?? 1)) bad.push(`${r.where} ${r.text}: ${n} lists, expected ${r.n ?? 1}`);
    }
    expect(bad).toEqual([]);
  });
  it('every expectation row still finds its list', () => {
    expect(ROWS.filter((r) => !hits.some((h) => r.where === h.where && r.kind === h.kind && r.text.test(h.text))).map((r) => `${r.where} ${r.text}`)).toEqual([]);
  });
  it('supabase/functions holds no course list', () => {
    expect(srcFunctionsTexts().flatMap((t) => scanLists(t.where, t.text)).map((h) => `${h.where} ${h.text}`)).toEqual([]);
  });
  it('AXES and topTier are the client values the server copies', () => {
    expect(Object.keys(AXES).sort()).toEqual([...COURSE_IDS].sort());
  });
});
