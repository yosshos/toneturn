// Optional cloud save on Supabase: Google sign-in + idempotent result sync.
// Without VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY the app stays fully local.

import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { withoutDeviceSettings, type LessonResult, type Progress, type Settings } from '../storage/progress';
import { mergeResults, pendingUploads, rebuildProgress, serverItems, serverSessionId, uploadableBy, withLocalIds } from '../storage/sync';
import { deviceOwner } from '../storage/resultsDirty';
import { currentResults, PROGRESS_CUTOFF } from '../storage/freshStart';
import { clearBadgeQueues } from '../storage/badgeEvidence';
import { rowXpPerItem } from '../engine/xpCarry';
import { xpScaleTag } from '../engine/xp';

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const cloudConfigured = Boolean(URL_ && KEY);

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient | null {
  if (!cloudConfigured) return null;
  client ??= createClient(URL_!, KEY!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } });
  return client;
}

export interface CloudUser {
  id: string;
  email: string | null;
  name: string | null;
  avatar: string | null;
}

const toUser = (s: Session | null): CloudUser | null =>
  s?.user
    ? {
        id: s.user.id,
        email: s.user.email ?? null,
        name: (s.user.user_metadata?.full_name as string | undefined) ?? (s.user.user_metadata?.name as string | undefined) ?? null,
        avatar: (s.user.user_metadata?.avatar_url as string | undefined) ?? null,
      }
    : null;

export async function currentUser(): Promise<CloudUser | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return toUser(data.session);
}

export function onAuthChange(cb: (u: CloudUser | null) => void): () => void {
  const sb = supabase();
  if (!sb) return () => {};
  const { data } = sb.auth.onAuthStateChange((_e, s) => cb(toUser(s)));
  return () => data.subscription.unsubscribe();
}

export async function signInWithGoogle() {
  const sb = supabase();
  if (!sb) throw new Error('Cloud save is not configured');
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    // always show Google's account chooser (a browser signed in to several Google accounts must not pick one silently)
    options: { redirectTo: `${location.origin}${location.pathname}`, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw error;
}

/** A plausible email address (the server checks for real). */
export const emailLooksValid = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

/**
 * Email sign-in (platform floor, 2026-12-01): Supabase sends a one-time sign-in email. The link signs in on the device
 * that opens it; the code (when the email template shows {{ .Token }}) signs in here, which an installed app
 * needs because the link opens in the browser. Needs the Email provider enabled in the Supabase dashboard.
 */
export async function sendEmailSignIn(email: string) {
  const sb = supabase();
  if (!sb) throw new Error('Cloud save is not configured');
  const { error } = await sb.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: `${location.origin}${location.pathname}`, shouldCreateUser: true },
  });
  if (error) throw error;
}

/** Signs in with the code from the sign-in email. */
export async function verifyEmailCode(email: string, code: string) {
  const sb = supabase();
  if (!sb) throw new Error('Cloud save is not configured');
  const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: code.replace(/\s+/g, ''), type: 'email' });
  if (error) throw error;
}

/** Signs out THIS device only. supabase-js defaults to scope 'global', which revokes the account's sessions on every
 *  device: a "Switch account" or "Sign out" on one device then left the practice device silently signed out, and its
 *  results and drill items stopped reaching the server (owner's account, 2026-11-29). */
export const SIGN_OUT_SCOPE = 'local' as const;
export async function signOut() {
  await supabase()?.auth.signOut({ scope: SIGN_OUT_SCOPE });
  // SPEC-BADGES §12.6: the device's card queue is the signed-in learner's; it goes with the session
  clearBadgeQueues();
}

/** AUDIT-5: the result's measured time and note have columns once migration 20261202000000_toneturn_practice_time
 * is applied (the owner dry-runs it first). Until then they stay on this device (sync.ts keeps them on merge). */
export const RESULT_EXTRAS_SYNCED = true; // migration 20261202000000 applied by the owner 2026-11-16

interface ResultRow {
  session_id: string;
  lesson_id: string;
  lesson_version: number;
  first_try: number;
  total: number;
  xp: number;
  missed: LessonResult['missed'];
  completed_at: string;
  items?: LessonResult['items'];
  duration_ms?: number | null;
  note?: string | null;
  /** SPEC-XP §6: the scale tag (2 = the new XP), only on rows completed after the switch. */
  xp_v?: 2;
}

/**
 * The server's row checks (total 1..50, first_try <= total, xp <= total * 20): a long technique session (more than 50
 * takes) is sent within them, so one big session can never block the device's whole upload. The local result keeps its
 * real numbers.
 */
export function rowCounts(r: Pick<LessonResult, 'total' | 'firstTry' | 'xp'>): { total: number; first_try: number; xp: number } {
  const total = Math.min(50, Math.max(1, Math.round(r.total || 0)));
  const ratio = r.total > 0 ? Math.min(1, Math.max(0, r.firstTry / r.total)) : 0;
  const first_try = Math.min(total, Math.round(ratio * total));
  const xp = Math.min(total * rowXpPerItem(), Math.max(0, Math.round(r.xp || 0)));
  return { total, first_try, xp };
}
/** The server copy of a result: a shortened id when the full one is too long, at most 50 items (sync.ts). */
export const toRow = (r: LessonResult): ResultRow => ({
  session_id: serverSessionId(r.sessionId),
  lesson_id: r.lessonId,
  lesson_version: r.lessonVersion,
  ...rowCounts(r),
  missed: r.missed,
  completed_at: r.completedAt,
  items: serverItems(r.items),
  ...(RESULT_EXTRAS_SYNCED ? { duration_ms: r.durationMs ? Math.round(r.durationMs) : null, note: r.note ? r.note.slice(0, 500) : null } : {}),
  ...(xpScaleTag(new Date(r.completedAt)) ? { xp_v: 2 as const } : {}),
});
const fromRow = (x: ResultRow, uid?: string): LessonResult => ({
  sessionId: x.session_id,
  ...(uid ? { uid } : {}),
  lessonId: x.lesson_id,
  lessonVersion: x.lesson_version,
  firstTry: x.first_try,
  total: x.total,
  xp: x.xp,
  missed: x.missed ?? [],
  items: x.items ?? [],
  completedAt: new Date(x.completed_at).toISOString(),
  ...(x.duration_ms ? { durationMs: x.duration_ms } : {}),
  ...(x.note ? { note: x.note } : {}),
});

/** Rows per page when downloading results (stays under PostgREST's default 1,000-row response cap). */
export const RESULT_PAGE = 500;

/** What a sync hands to the store's locked merge (SPEC-TEACHER-VIEW §4.2 `mergeSynced`): the full server ∪ local row
 *  set, the rebuild over it, the ids the server holds or accepted (confirmed), and the ids it refused (a constraint). */
export interface SyncOutcome {
  rows: LessonResult[];
  merged: Progress;
  serverIds: string[];
  refused: string[];
}

/**
 * Two-way sync. Uploads local results the server lacks (upsert on (user, session) → idempotent), downloads the rest,
 * and rebuilds progress from the union. It never saves: `store.mergeSynced` folds the outcome into a fresh read inside
 * the progress section, so a result recorded while the sync was in flight is never lost.
 */
export async function syncProgress(local: Progress, uid?: string | null): Promise<SyncOutcome> {
  const sb = supabase();
  if (!sb) return { rows: local.history, merged: local, serverIds: [], refused: [] };
  const me = uid ?? (await currentUser())?.id ?? null;
  // Paged: PostgREST caps one response (1,000 rows by default), and an unpaged ascending query would silently drop the
  // NEWEST rows once a player passes the cap (REVIEW-BADGES round 4, R1).
  const cols = `session_id,lesson_id,lesson_version,first_try,total,xp,missed,items,completed_at${RESULT_EXTRAS_SYNCED ? ',duration_ms,note' : ''}`;
  const rows: ResultRow[] = [];
  for (let from = 0; ; from += RESULT_PAGE) {
    const { data, error } = await sb.from('toneturn_lesson_results').select(cols).order('completed_at').order('session_id').range(from, from + RESULT_PAGE - 1);
    if (error) throw error;
    const page = (data ?? []) as unknown as ResultRow[];
    rows.push(...page);
    if (page.length < RESULT_PAGE) break;
  }
  // Results from before the fresh start (storage/freshStart.ts) are neither uploaded nor brought back.
  const mine = currentResults(local.history);
  // rows under a shortened server id get this device's full id back; rows from the server belong to this account
  const remote = withLocalIds(currentResults(rows.map((x) => fromRow(x, me ?? undefined))), mine);
  // only this account's own results go up; the rebuild still keeps every local result on this device
  // TV §4.2: refused rows never block the sync — the download and the rebuild still run
  const sent = me ? await sendResults(sb, pendingUploads(mine.filter((r) => uploadableBy(r, me, deviceOwner())), remote), false) : { sent: [], refused: [], failed: [] };
  const all = mergeResults(mine, remote);
  return { rows: all, merged: rebuildProgress(all, local), serverIds: [...remote.map((r) => r.sessionId), ...sent.sent], refused: sent.refused };
}

/** TV §4.2: "refused" means a constraint violation only (SQLSTATE class 23 or 22). A network drop, a timeout or an
 *  expired session never marks a row refused: such rows stay unconfirmed and protected. */
export function isConstraintError(e: { code?: string | null } | null | undefined): boolean {
  const c = e?.code ?? '';
  return /^(22|23)[0-9A-Z]{3}$/.test(c);
}

/** The slice of the Supabase client the upload uses (tests pass a fake). */
type ResultsClient = Pick<SupabaseClient, 'from'>;

/**
 * Inserts the given results (idempotent on (user, session)). One bad row must not block every later result: on a
 * refused batch the rows go one by one and only the rows the server refuses are skipped (logged). Returns the local
 * ids sent, refused (a constraint violation) and failed (anything else). With `throwIfNone`, throws when nothing went
 * out and some row failed for a reason other than a constraint (the upload-only path shows its error); a sync never
 * throws on refused-only rows.
 */
async function sendResults(sb: ResultsClient, up: LessonResult[], throwIfNone = true): Promise<{ sent: string[]; refused: string[]; failed: string[] }> {
  return sendResultsNow(sb, up, throwIfNone);
}
/** Tests: the upload with its refusal classification. */
export const _sendResults = (sb: ResultsClient, up: LessonResult[], throwIfNone = true) => sendResultsNow(sb, up, throwIfNone);
async function sendResultsNow(sb: ResultsClient, up: LessonResult[], throwIfNone: boolean): Promise<{ sent: string[]; refused: string[]; failed: string[] }> {
  const out = { sent: [] as string[], refused: [] as string[], failed: [] as string[] };
  if (!up.length) return out;
  const { error: e2 } = await sb.from('toneturn_lesson_results').upsert(up.map(toRow), { onConflict: 'user_id,session_id', ignoreDuplicates: true });
  if (!e2) {
    out.sent = up.map((r) => r.sessionId);
    return out;
  }
  for (const r of up) {
    const { error: e3 } = await sb.from('toneturn_lesson_results').upsert([toRow(r)], { onConflict: 'user_id,session_id', ignoreDuplicates: true });
    if (!e3) out.sent.push(r.sessionId);
    else {
      console.warn('result not synced', r.sessionId, e3.message);
      (isConstraintError(e3 as { code?: string }) ? out.refused : out.failed).push(r.sessionId);
    }
  }
  if (!out.sent.length && out.failed.length && (throwIfNone || !out.refused.length)) throw e2;
  return out;
}

/**
 * Upload only: sends this device's results the server lacks, without downloading rows or touching local progress
 * (so it can run right after a session ends, or when the page hides, with no risk of a rebuild racing a local write).
 * Reads only the server's session ids since the fresh-start cutoff, paged. Returns how many rows went out. `settle`
 * receives the confirmed ids (already on the server, or accepted now) and the refused ones (TV §4.2 trim); rows in
 * `skip` (refused before) are retried only by the full sync, not every 15 s.
 */
export async function uploadResults(
  local: Pick<Progress, 'history'>,
  uid: string,
  sb: ResultsClient | null = supabase(),
  owner: string | null = deviceOwner(),
  settle?: (confirmed: string[], refused: string[]) => void,
  skip?: ReadonlySet<string>,
): Promise<number> {
  if (!sb || !uid) return 0;
  // only the results this account wrote (or untagged ones on its own device): an account switch never sends another
  // person's history
  const mine = currentResults(local.history).filter((r) => uploadableBy(r, uid, owner));
  if (!mine.length) return 0;
  const have: LessonResult[] = [];
  for (let from = 0; ; from += RESULT_PAGE) {
    const { data, error } = await sb.from('toneturn_lesson_results').select('session_id').gte('completed_at', PROGRESS_CUTOFF).order('session_id').range(from, from + RESULT_PAGE - 1);
    if (error) throw error;
    const page = (data ?? []) as unknown as { session_id: string }[];
    for (const x of page) have.push({ sessionId: x.session_id } as LessonResult);
    if (page.length < RESULT_PAGE) break;
  }
  const server = withLocalIds(have, mine);
  const out = await sendResults(sb, pendingUploads(mine, server).filter((r) => !skip?.has(r.sessionId)));
  if (settle) {
    const mineIds = new Set(mine.map((r) => r.sessionId));
    settle([...server.map((r) => r.sessionId).filter((id) => mineIds.has(id)), ...out.sent], out.refused);
  }
  return out.sent.length;
}

export async function pushSettings(userId: string, s: Settings) {
  const sb = supabase();
  if (!sb) return;
  await sb.from('toneturn_profiles').upsert({ id: userId, settings: portableSettings(s) });
}

/** What goes to the cloud: everything but this device's own keys (consent, calibration, MIDI / mic / output). */
export const portableSettings = (s: Partial<Settings>): Partial<Settings> => withoutDeviceSettings(s);

export async function pullSettings(userId: string): Promise<Partial<Settings> | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data } = await sb.from('toneturn_profiles').select('settings').eq('id', userId).maybeSingle();
  // older cloud copies still hold device keys (another device's calibration and sound choice): never bring them in
  const raw = data?.settings as Partial<Settings> | undefined;
  return raw ? portableSettings(raw) : null;
}
