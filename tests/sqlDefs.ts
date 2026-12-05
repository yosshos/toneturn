// SPEC-COURSE-REGISTRY §6.1.1 (step 0) / SPEC-SAX v9: the last definition of a server function or CHECK across the
// migrations, in file-name order (the order supabase replays them). One helper per question, shared by every test that
// reads the server's lists (courseServer, tvResultKind, safetyFloor, boardNames).
import { readdirSync, readFileSync } from 'node:fs';

const DIR = new URL('../supabase/migrations/', import.meta.url);
export interface Migration { file: string; sql: string }
let cache: Migration[] | null = null;
/** Every migration, sorted by file name, CRLF folded to LF. */
export function migrations(): Migration[] {
  cache ??= readdirSync(DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((file) => ({ file, sql: readFileSync(new URL(file, DIR), 'utf8').replace(/\r\n/g, '\n') }));
  return cache;
}

export interface SqlDef { file: string; head: string; body: string }
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Every function name declared at column 0 (`create [or replace] function public.<name>(`). */
export function sqlFunctionNames(): string[] {
  const out = new Set<string>();
  for (const { sql } of migrations()) for (const m of sql.matchAll(/^create (?:or replace )?function public\.(\w+)\s*\(/gm)) out.add(m[1]);
  return [...out].sort();
}

/**
 * The last `create [or replace] function public.<name>` by file-name order. Only a declaration at column 0 counts: a `--`
 * comment or an indented conditional definition (social_v2.sql:59, :77) does not. The body is between the first two
 * `$$` after the declaration; a body holding a column-0 `create ` means the parse ran past its end (asserted).
 */
export function lastSqlDefinition(name: string): SqlDef | null {
  let out: SqlDef | null = null;
  const re = new RegExp(`^create (?:or replace )?function public\\.${esc(name)}\\s*\\(([\\s\\S]*?)\\$\\$([\\s\\S]*?)\\$\\$`, 'gm');
  for (const { file, sql } of migrations()) for (let m = re.exec(sql); m; m = re.exec(sql)) out = { file, head: m[1], body: m[2] };
  if (out && /^create /m.test(out.body)) throw new Error(`${name} (${out.file}): the body runs into another create statement`);
  return out;
}

/**
 * The last CHECK on a column by file-name order: the column CHECK inside the FIRST `create table` of the table (a later
 * `create table if not exists` does nothing on a live table), or a later `add constraint <table>_<column>_check check (…)`,
 * the `check` possibly on the next line (20261106000000_toneturn_skills.sql:7). Statements are anchored at a line start.
 */
export function lastCheckDefinition(table: string, column: string): { file: string; check: string } | null {
  let out: { file: string; check: string } | null = null;
  let created = false;
  const tableRe = new RegExp(`^create table (?:if not exists )?(?:public\\.)?${esc(table)}\\s*\\(([\\s\\S]*?)\\n\\);`, 'gm');
  const colRe = new RegExp(`^\\s*${esc(column)}\\s[^\\n]*?check\\s*\\(([^\\n]*)\\)[^\\n]*$`, 'm');
  const addRe = new RegExp(`^\\s*(?:alter table [^\\n]*?)?add constraint ${esc(table)}_${esc(column)}_check\\s*\\n?\\s*check\\s*\\(([^;]*?)\\)\\s*(?:not valid\\s*)?;`, 'gm');
  for (const { file, sql } of migrations()) {
    const events: { at: number; check: string }[] = [];
    for (const m of sql.matchAll(tableRe)) {
      if (created) continue;
      created = true;
      const c = colRe.exec(m[1]);
      if (c) events.push({ at: m.index!, check: c[1] });
    }
    for (const m of sql.matchAll(addRe)) events.push({ at: m.index!, check: m[1] });
    for (const e of events.sort((a, b) => a.at - b.at)) out = { file, check: e.check };
  }
  return out;
}
