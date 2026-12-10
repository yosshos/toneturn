// Account deletion and the server half of "Download my data" (closed-beta safety floor, owner 2026-12-01), through
// the toneturn-account edge function (supabase/functions/toneturn-account). The function works only on the signed-in
// player's own account (the id comes from the verified session, never from here). It also holds the S0 calls the
// safety floor needs: the share level, the server's age values and "Contact support" (SPEC-SOCIAL §2.1, §2.6).
// Every call degrades: an undeployed function or an unapplied migration answers 'unavailable', never a throw.
import { DELETE_WORD } from '../engine/safety';
import type { ShareStats } from '../engine/stats';
import { signOut, supabase } from './cloud';
import { disablePush } from './social';

export type AccountError = 'signin' | 'unavailable' | 'confirm' | 'failed';

async function invoke<T>(body: Record<string, unknown>): Promise<{ data: T } | { error: AccountError }> {
  const sb = supabase();
  if (!sb) return { error: 'unavailable' };
  const { data: sess } = await sb.auth.getSession();
  if (!sess.session) return { error: 'signin' };
  try {
    const { data, error } = await sb.functions.invoke('toneturn-account', { body });
    if (error) {
      let code = '';
      try {
        code = ((await (error as { context?: Response }).context?.json()) as { error?: string })?.error ?? '';
      } catch {
        /* no body: the function is not deployed */
      }
      return { error: code === 'signin' ? 'signin' : code === 'confirm' ? 'confirm' : code ? 'failed' : 'unavailable' };
    }
    return { data: data as T };
  } catch {
    return { error: 'unavailable' };
  }
}

export interface ServerExport {
  exportedAt: string;
  user: { id: string; email: string | null; createdAt?: string; provider?: string | null; name?: string | null };
  tables: Record<string, unknown[]>;
  storage: Record<string, string[]>;
}
/** Everything the server keeps about the signed-in player (null when signed out or not available yet). */
export async function exportServerData(): Promise<{ data: ServerExport } | { error: AccountError }> {
  return invoke<ServerExport>({ action: 'export' });
}

/** Deletes the signed-in account on the server (rows in every table, stored files, the sign-in itself). */
export async function deleteServerAccount(): Promise<{ ok: true } | { error: AccountError }> {
  const r = await invoke<{ ok?: boolean }>({ action: 'delete', confirm: DELETE_WORD });
  if ('error' in r) return r;
  return r.data?.ok ? { ok: true } : { error: 'failed' };
}

/** IndexedDB stores the app opens on this device (indexedDB.databases() finds the rest where the browser has it). Every
 *  literal name the app opens must be here (tests/safetyFloor.test.ts reads src/ for them): Safari before 14 and some
 *  WebViews have no databases(), and a name missing here survived the wipe there (SPEC-MYSONG-IMPORT P1: the pieces). */
export const LOCAL_DBS = ['toneturn', 'toneturn-takes', 'toneturn-recordings', 'toneturn-mysongs', 'toneturn-pieces', 'toneturn-myscores', 'toneturn-profile', 'toneturn-confusion', 'toneturn-analysis', 'toneturn-ai', 'toneturn-traces', 'toneturn-fingering', 'toneturn-snapshots', 'toneturn-voice', 'toneturn-capture', 'toneturn-keyidx'];

const deleteDb = (name: string) =>
  new Promise<void>((res) => {
    try {
      const r = indexedDB.deleteDatabase(name);
      r.onsuccess = r.onerror = r.onblocked = () => res();
    } catch {
      res();
    }
    setTimeout(res, 1500);
  });

/** Erases everything this app keeps on this device: settings, progress, recordings, takes, caches of the player model.
 *  Instrument sound files in the browser cache are not personal and stay. The caller reloads afterwards (an open
 *  database finishes deleting when the page closes; the reload opens fresh, empty stores behind it). */
export async function wipeThisDevice(): Promise<void> {
  const names = new Set(LOCAL_DBS);
  try {
    const list = await (indexedDB as IDBFactory & { databases?: () => Promise<{ name?: string }[]> }).databases?.();
    for (const d of list ?? []) if (d.name && /^toneturn/i.test(d.name)) names.add(d.name);
  } catch {
    /* not supported */
  }
  if (typeof indexedDB !== 'undefined') await Promise.all([...names].map(deleteDb));
  for (const st of [globalThis.localStorage, globalThis.sessionStorage]) {
    try {
      st?.clear();
    } catch {
      /* storage blocked */
    }
  }
}

/** The whole deletion: server first (nothing local is touched when it fails), then sign-out and the device wipe. */
export async function deleteAccountEverywhere(signedIn: boolean): Promise<{ ok: true } | { error: AccountError }> {
  if (signedIn) {
    const r = await deleteServerAccount();
    if ('error' in r) return r;
    await disablePush().catch(() => {});
    await signOut().catch(() => {});
  }
  await wipeThisDevice();
  return { ok: true };
}

// ---------------------------------------------------------------- S0 (20270101000000): share level and age

type RpcError = { code?: string; message?: string } | null;
async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<{ data: T | null; error: RpcError }> {
  const sb = supabase();
  if (!sb) return { data: null, error: { code: 'offline' } };
  try {
    const { data, error } = await sb.rpc(fn, args);
    return { data: (data as T) ?? null, error };
  } catch (e) {
    return { data: null, error: { message: String((e as Error)?.message ?? e) } };
  }
}

export interface MyShare {
  share: ShareStats;
  birth_year: number | null;
  young: boolean;
  capped: boolean;
}
/** The server's own values for me (null = signed out, or S0 not applied yet). */
export async function myShare(): Promise<MyShare | null> {
  const { data, error } = await rpc<MyShare[] | MyShare>('toneturn_my_share');
  if (error || !data) return null;
  const row = Array.isArray(data) ? data[0] : data;
  return row ?? null;
}
/** Sets "Share my stats" on the server; returns the effective value (capped for young or unknown-age players), or
 *  null when the server cannot take it yet. */
export async function setShareOnServer(share: ShareStats): Promise<ShareStats | null> {
  const { data, error } = await rpc<ShareStats>('toneturn_set_share', { p_share: share });
  return error ? null : (data ?? null);
}

export type SupportKind = 'birth-year' | 'account' | 'other';
export type SupportResult = 'ok' | 'too-many' | 'unavailable' | 'error';
/** "Contact support" (SPEC-SOCIAL §2.6): a fixed reason, a year for birth-year fixes, an optional short note. */
export async function sendSupport(kind: SupportKind, note: string | null, year: number | null): Promise<SupportResult> {
  const { error } = await rpc('toneturn_support_request', { p_kind: kind, p_note: note?.slice(0, 500) || null, p_year: kind === 'birth-year' ? year : null });
  if (!error) return 'ok';
  if (/too many/i.test(error.message ?? '')) return 'too-many';
  if (error.code === 'PGRST202' || error.code === '42883' || /could not find the function|schema cache/i.test(error.message ?? '')) return 'unavailable';
  return 'error';
}

export interface SupportRow {
  id: number;
  user_id: string;
  name: string;
  kind: SupportKind;
  year: number | null;
  note: string | null;
  created_at: string;
}
/** Admins: open support requests (null = not available on this server). */
export async function openSupport(): Promise<SupportRow[] | null> {
  const { data, error } = await rpc<SupportRow[]>('toneturn_support_open');
  return error ? null : (data ?? []);
}
export async function closeSupport(id: number): Promise<boolean> {
  return !(await rpc('toneturn_support_done', { p_id: id })).error;
}
/** Admins: apply the corrected birth year, then close the request. */
export async function applySupportYear(row: SupportRow, year: number): Promise<boolean> {
  const r = await rpc('toneturn_admin_set_birth_year', { p_user: row.user_id, p_year: year });
  if (r.error) return false;
  return closeSupport(row.id);
}
