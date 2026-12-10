// Supabase Edge Function: self-serve account deletion and "Download my data" (closed-beta safety floor, owner
// 2026-12-01; docs/ZOOMOUT-PRODUCT-2026-12-01.md group 1; GDPR / UK GDPR Art. 15 and 17, COPPA deletion right).
//   POST { action: 'export' }                     -> { exportedAt, user, tables: { <table>: rows[] }, storage: { <bucket>: paths[] } }
//   POST { action: 'delete', confirm: 'DELETE' }  -> { ok: true, tables: { <table>: n }, storage: n }
// Signed-in players only, and only ever for THEIR OWN account: the user id comes from the verified JWT, never from the
// body. The service role key is used inside this function only (provided by the platform as
// SUPABASE_SERVICE_ROLE_KEY); it never reaches the client.
//
// DRAFT: not deployed. Deploy with .claude/tools/edge-fn.py (memory edge-fn-deploy-ok) after the owner's review.
//
// Coverage rule (guard test tests/accountDeletion.test.ts): every toneturn_* table created in supabase/migrations is
// named here: in USER_TABLES (rows deleted) or NULLIFY (rows kept for safety, the player's id cleared) with every
// column that references auth.users `on delete cascade`, or in NO_USER_ROWS with the reason it holds no row of the
// player's own; every storage bucket created in the migrations is named in BUCKETS. A teacher's classes go with them
// (their students' submissions in those classes too, by cascade).
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.45.4';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

/** Tables holding rows of a player, with every column that names them (a column that is `on delete set null` and only
 *  records an admin's action on someone else's row is left to its foreign key). Deleted children first (most rows
 *  cascade from auth.users anyway; the explicit delete makes the coverage visible and testable). The export reads the
 *  same columns (a row where the player is the other party, e.g. a friend's request, is theirs to see); `noExport`
 *  keeps reports out (reporters stay private); `redact` blanks secrets such as push keys. */
export const USER_TABLES: { table: string; cols: string[]; noExport?: boolean; redact?: string[] }[] = [
  // social round and friends
  { table: 'toneturn_cheers', cols: ['from_user'] },
  { table: 'toneturn_activity', cols: ['user_id'] },
  { table: 'toneturn_quick_msgs', cols: ['from_user'] },
  { table: 'toneturn_nudges', cols: ['from_user', 'to_user'] },
  { table: 'toneturn_gifts', cols: ['from_user', 'to_user'] },
  { table: 'toneturn_together', cols: ['from_user', 'to_user'] },
  { table: 'toneturn_duet_days', cols: ['a', 'b'] },
  { table: 'toneturn_duets', cols: ['a', 'b', 'invited_by'] },
  { table: 'toneturn_friend_quests', cols: ['a', 'b', 'invited_by'] },
  { table: 'toneturn_challenge_uses', cols: ['user_id'] },
  { table: 'toneturn_challenges', cols: ['owner'] },
  { table: 'toneturn_duels', cols: ['challenger', 'opponent'] },
  { table: 'toneturn_friendships', cols: ['requester', 'addressee'] },
  { table: 'toneturn_blocks', cols: ['blocker', 'blocked'] },
  // reports: the player's own reports and the reports about them both go (the auto-actions already ran)
  { table: 'toneturn_reports', cols: ['reporter', 'reported'], noExport: true },
  { table: 'toneturn_phrase_reports', cols: ['reporter', 'user_id'], noExport: true },   // resolved_by: set null by its FK
  { table: 'toneturn_leagues', cols: ['user_id'] },
  // TV phase 0 (20270102000000)
  { table: 'toneturn_teacher_starts', cols: ['teacher', 'student'] },
  { table: 'toneturn_board_days', cols: ['user_id'] },
  { table: 'toneturn_item_days', cols: ['user_id'] },
  { table: 'toneturn_snapshot_bulk_log', cols: ['user_id'], noExport: true },
  // rooms
  { table: 'toneturn_room_answers', cols: ['user_id'] },
  { table: 'toneturn_bingo_claims', cols: ['user_id'] },
  { table: 'toneturn_room_players', cols: ['user_id'] },
  { table: 'toneturn_rooms', cols: ['host'] },
  // shared phrases (Encore)
  { table: 'toneturn_phrase_reactions', cols: ['user_id'] },
  { table: 'toneturn_phrase_results', cols: ['user_id'] },
  { table: 'toneturn_phrase_devices', cols: ['user_id'] },
  { table: 'toneturn_phrase_beats', cols: ['owner'] },
  { table: 'toneturn_shared_phrases', cols: ['owner_id'] },
  // classes: as a student, and as a teacher (their classes go, with assignments and submissions, by cascade)
  { table: 'toneturn_class_due_sent', cols: ['user_id'] },
  { table: 'toneturn_class_push_log', cols: ['user_id'] },
  { table: 'toneturn_class_push_queue', cols: ['user_id'] },
  { table: 'toneturn_class_submissions', cols: ['user_id'] },
  { table: 'toneturn_class_assignments', cols: ['student_id'] },   // a teacher's own assignments for this student
  { table: 'toneturn_class_members', cols: ['user_id'] },
  { table: 'toneturn_teacher_students', cols: ['teacher', 'student'] },
  { table: 'toneturn_digest_links', cols: ['user_id'], redact: ['token_hash'] },
  { table: 'toneturn_rep_marks', cols: ['teacher', 'student'] },   // a teacher's marks on a student's piece (20270113000000), both sides
  { table: 'toneturn_teacher_scores', cols: ['teacher'] },   // a teacher's uploaded scores (20270112000000), before their classes
  { table: 'toneturn_classes', cols: ['teacher'] },
  // practice and progress
  { table: 'toneturn_lesson_results', cols: ['user_id'] },
  { table: 'toneturn_daily_results', cols: ['user_id'] },
  { table: 'toneturn_puzzle_results', cols: ['user_id'] },
  { table: 'toneturn_game_bests', cols: ['user_id'] },
  { table: 'toneturn_game_tier_bests', cols: ['user_id'] },
  { table: 'toneturn_streak_days', cols: ['user_id'] },
  { table: 'toneturn_streak_cover', cols: ['user_id'] },
  { table: 'toneturn_drill_items', cols: ['user_id'] },
  // one practice-activity record per session, and the piece coach's state per piece (20270111000000)
  { table: 'toneturn_practice_activity', cols: ['user_id'] },
  { table: 'toneturn_piece_state', cols: ['user_id'] },
  // SPEC-BADGES §2.3 (20270104000000): the measured badge facts
  { table: 'toneturn_badge_facts', cols: ['user_id'] },
  { table: 'toneturn_progress_snapshots', cols: ['user_id'] },
  { table: 'toneturn_take_notes', cols: ['user_id'] },
  { table: 'toneturn_calib_traces', cols: ['user_id'] },
  { table: 'toneturn_take_details', cols: ['user_id'] },   // per-take detail rows (20270107000000)
  { table: 'toneturn_calib_accounts', cols: ['user_id'] },
  // push, AI, plans, support
  { table: 'toneturn_push_queue', cols: ['user_id'] },
  { table: 'toneturn_push_log', cols: ['user_id'] },
  { table: 'toneturn_push_subscriptions', cols: ['user_id'], redact: ['endpoint', 'p256dh', 'auth', 'keys'] },
  { table: 'toneturn_ai_usage', cols: ['user_id'] },
  { table: 'toneturn_support_requests', cols: ['user_id'] },
  { table: 'toneturn_bug_reports', cols: ['user_id'] },   // Report a problem (20270109000000)
  { table: 'toneturn_entitlements', cols: ['user_id'] },   // granted_by (an admin who gave others a plan): set null by its FK
  { table: 'toneturn_admins', cols: ['user_id'] },
  // the profile last
  { table: 'toneturn_profiles', cols: ['id'] },
];

/** Rows kept for everyone's safety, with the player's id cleared: a nickname banned after reports stays banned. */
export const NULLIFY: { table: string; cols: string[] }[] = [{ table: 'toneturn_banned_nicknames', cols: ['user_id'] }];

/** Tables with no row of the player's own, and why. A column that only records who changed shared data is cleared by
 *  its foreign key (`on delete set null`) when the auth user goes. */
export const NO_USER_ROWS: Record<string, string> = {
  toneturn_daily_keys: 'the shared daily challenge seed; no user column',
  toneturn_errlog: 'error reports carry a random error-only device id, never a user id (scrubbed in app and function); 30-day retention',
  toneturn_ai_spend: 'one aggregate cost row per UTC day across all users; no user column',
  toneturn_room_keys: 'answer keys of a room; cascades from toneturn_rooms',
  toneturn_assignment_opts: 'options of an assignment; cascade from toneturn_class_assignments',
  toneturn_class_goals: 'a class goal; cascades from toneturn_classes',
  toneturn_phrase_featured: 'the featured phrase of the week; cascades from toneturn_shared_phrases',
  toneturn_ai_cache: 'first-turn AI explanations shared by everyone, keyed by a hash of the question; no user column',
  toneturn_config: 'app pricing config; updated_by is set null by its foreign key',
};

/** Storage buckets and how a player's objects are found. */
export const BUCKETS = {
  /** `<uid>.webp` */
  avatars: 'avatars',
  /** `<uid>/<phraseId>.<ext>` */
  phraseClips: 'toneturn-phrase-clips',
  /** `<classId>/<file>` for each class the player teaches (the teacher's demo recordings) */
  assignAudio: 'toneturn-assign-audio',
} as const;

const ID_RE = /^[0-9a-f-]{36}$/;

async function listAll(db: SupabaseClient, bucket: string, prefix: string): Promise<string[]> {
  const out: string[] = [];
  for (let offset = 0; offset < 10000; offset += 1000) {
    const { data, error } = await db.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error || !data?.length) break;
    for (const o of data) if (o.name) out.push(`${prefix}/${o.name}`);
    if (data.length < 1000) break;
  }
  return out;
}

async function storagePaths(db: SupabaseClient, uid: string, classIds: string[]): Promise<Record<string, string[]>> {
  const avatars: string[] = [];
  const { data: av } = await db.storage.from(BUCKETS.avatars).list('', { search: `${uid}.webp`, limit: 10 });
  if (av?.some((o) => o.name === `${uid}.webp`)) avatars.push(`${uid}.webp`);
  const clips = await listAll(db, BUCKETS.phraseClips, uid);
  const audio: string[] = [];
  for (const c of classIds) if (ID_RE.test(c)) audio.push(...(await listAll(db, BUCKETS.assignAudio, c)));
  return { [BUCKETS.avatars]: avatars, [BUCKETS.phraseClips]: clips, [BUCKETS.assignAudio]: audio };
}

const orFilter = (cols: string[], uid: string) => cols.map((c) => `${c}.eq.${uid}`).join(',');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad-json' }, 400);
  }
  const url = Deno.env.get('SUPABASE_URL')!;
  const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: who } = await db.auth.getUser(jwt);
  const user = who?.user;
  if (!user) return json({ error: 'signin' }, 401);
  const uid = user.id;
  if (!ID_RE.test(uid)) return json({ error: 'bad-user' }, 400);

  const { data: taught } = await db.from('toneturn_classes').select('id').eq('teacher', uid);
  const classIds = (taught ?? []).map((r: { id: string }) => r.id);

  if (body.action === 'export') {
    const tables: Record<string, unknown[]> = {};
    for (const t of USER_TABLES) {
      if (t.noExport) continue;
      const { data, error } = await db.from(t.table).select('*').or(orFilter(t.cols, uid)).limit(20000);
      if (error) {
        tables[t.table] = [{ error: 'unavailable' }];
        continue;
      }
      tables[t.table] = (data ?? []).map((row: Record<string, unknown>) => {
        if (!t.redact) return row;
        const r = { ...row };
        for (const k of t.redact) if (k in r) r[k] = '[redacted]';
        return r;
      });
    }
    // what the player's classes hold (as their teacher)
    if (classIds.length) {
      const { data: as } = await db.from('toneturn_class_assignments').select('*').in('class_id', classIds).limit(20000);
      tables.toneturn_class_assignments = [...(tables.toneturn_class_assignments ?? []), ...(as ?? [])];
    }
    const storage = await storagePaths(db, uid, classIds);
    return json({
      exportedAt: new Date().toISOString(),
      user: { id: uid, email: user.email ?? null, createdAt: user.created_at, provider: user.app_metadata?.provider ?? null, name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? null },
      tables,
      storage,
    });
  }

  if (body.action === 'delete') {
    if (body.confirm !== 'DELETE') return json({ error: 'confirm' }, 400);
    const counts: Record<string, number> = {};
    // 1. storage objects (they do not cascade from the database)
    const paths = await storagePaths(db, uid, classIds);
    let removed = 0;
    for (const [bucket, list] of Object.entries(paths)) {
      for (let i = 0; i < list.length; i += 100) {
        const chunk = list.slice(i, i + 100);
        const { error } = await db.storage.from(bucket).remove(chunk);
        if (!error) removed += chunk.length;
      }
    }
    // 2. every table row naming the player (rows kept for safety lose the player's id first)
    const failed: string[] = [];
    for (const t of NULLIFY) {
      for (const c of t.cols) {
        const { error } = await db.from(t.table).update({ [c]: null }).eq(c, uid);
        if (error && !/does not exist|schema cache|42P01|PGRST205/i.test(`${error.code ?? ''} ${error.message ?? ''}`)) failed.push(t.table);
      }
    }
    for (const t of USER_TABLES) {
      const { error, count } = await db.from(t.table).delete({ count: 'exact' }).or(orFilter(t.cols, uid));
      if (error) {
        // a table this server does not have yet (a migration not applied) is not a failure
        if (!/does not exist|schema cache|42P01|PGRST205/i.test(`${error.code ?? ''} ${error.message ?? ''}`)) failed.push(t.table);
      } else counts[t.table] = count ?? 0;
    }
    // 3. the auth user (everything left cascades from it)
    const { error: authErr } = await db.auth.admin.deleteUser(uid);
    if (authErr) return json({ error: 'auth-delete', failed }, 500);
    console.log(JSON.stringify({ event: 'account-deleted', tables: Object.keys(counts).length, storage: removed, failed: failed.length }));
    return json({ ok: true, tables: counts, storage: removed, failed });
  }

  return json({ error: 'action' }, 400);
});
