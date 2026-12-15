// Friends, game bests and push-reminder subscriptions (all optional; need sign-in).

import { supabase } from './cloud';
import { swRegistration } from '../pwa';
import { activeLocale } from '../i18n/translate';
import { noteFriendsSince } from '../storage/friendsSince';

/** Zoom-out D #4: the push text follows the screen's language — a translated locale when one is on, else he / en. */
const pushLocale = (lang: 'he' | 'en'): string => activeLocale() ?? lang;

/** PM `course_levels` v2 per course: `{ l?: course level 0–8, u?: last rise, a: { [axis]: AreaRec } }`. A pre-v2 app
 *  still sends a dynamics name (pp … ff) as a string; readers treat that as "no level yet". */
export interface CourseLevelRec {
  l?: number;
  u?: string;
  a?: Record<string, { l?: number; i?: number; p?: number; v?: 1; u?: string }>;
  /** SPEC-MULTI-TRACK §4.3 (v3, a course with tracks): the shared core's level. `l` / `a` stay the higher track's, for
   *  v2 readers only. */
  s?: number;
  /** v3: each chosen track's own `{ l, u, a }`, in the learner's order (main first). */
  t?: Record<string, { l?: number; u?: string; a?: Record<string, { l?: number; i?: number; p?: number; v?: 1; u?: string }> }>;
}
export type CourseLevelsJson = Record<string, CourseLevelRec | string>;
/** A pinned badge on the friend card (≤ 3; SPEC-SOCIAL §3.3): def id with instance, or a K id; tier 1–4 or null. */
export interface Pin {
  b: string;
  t?: number | null;
}

/** One row of `toneturn_friends()` (SPEC-SOCIAL v2 §3.1). Everything a friend does not share arrives as null and is
 *  hidden, never shown as 0 (memory no-discouraging-zeros). The server decides; the client renders what it gets. */
export interface FriendRow {
  user_id: string;
  name: string;
  relation: 'me' | 'friend' | 'incoming' | 'outgoing';
  /** This player's own share level as the server applies it (me and friend rows). */
  share?: 'levels' | 'activity' | 'nothing' | null;
  /** The friendship request date (friends only). */
  since?: string | null;
  /** Week XP: the player's OWN week in their own zone (§2.2), never the league number. Effort class. */
  week_xp: number | null;
  total_xp: number | null;
  /** The reported streak (effort class). */
  streak: number | null;
  best_melody: number | null;
  best_rhythm: number | null;
  /** Active duets (effort class). */
  duets?: number | null;
  country?: string | null;
  avatar_icon?: string | null;
  avatar_color?: string | null;
  has_photo?: boolean | null;
  /** Levels class: null under 'nothing'. */
  course_levels?: CourseLevelsJson | null;
  /** Levels class: non-effort pins; effort pins only under 'activity'. */
  pins?: Pin[] | null;
}

/** The course level (0–8) in a `course_levels` entry, or null (pre-v2 string, missing, not placed). */
export function courseLevelOf(cl: CourseLevelsJson | null | undefined, course: string): number | null {
  const v = cl?.[course];
  return v && typeof v === 'object' && typeof v.l === 'number' && Number.isInteger(v.l) && v.l >= 0 && v.l <= 8 ? v.l : null;
}

export interface MyProfile {
  friend_code: string;
  display_name: string | null;
  tz: string;
  reminder_hour: number;
}

const localTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

export async function myProfile(name?: string | null, hour?: number): Promise<MyProfile | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data, error } = await sb.rpc('toneturn_my_profile', { p_name: name ?? null, p_tz: localTz(), p_hour: hour ?? null });
  if (error) throw error;
  return (data as MyProfile[])[0] ?? null;
}

export async function listFriends(): Promise<FriendRow[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data, error } = await sb.rpc('toneturn_friends');
  if (error) throw error;
  noteFriendsSince(data as FriendRow[]);
  return data as FriendRow[];
}

export type AddFriendResult = 'requested' | 'accepted' | 'already' | 'not_found' | 'self';
export async function addFriend(code: string): Promise<AddFriendResult> {
  const sb = supabase();
  if (!sb) throw new Error('not configured');
  const { data, error } = await sb.rpc('toneturn_add_friend', { p_code: code });
  if (error) throw error;
  return data as AddFriendResult;
}

export async function respondFriend(other: string, accept: boolean) {
  const { error } = (await supabase()?.rpc('toneturn_respond_friend', { p_other: other, p_accept: accept })) ?? { error: null };
  if (error) throw error;
}

export async function removeFriend(other: string) {
  const { error } = (await supabase()?.rpc('toneturn_remove_friend', { p_other: other })) ?? { error: null };
  if (error) throw error;
}

export async function reportGameBest(kind: 'melody' | 'rhythm', best: number) {
  if (best <= 0) return;
  await supabase()?.rpc('toneturn_report_game_best', { p_kind: kind, p_best: best });
}

/** The friends board (SPEC-SOCIAL §4.1): `ranked` = me and every friend whose week XP is served, by week XP, then
 *  streak, then name; `levelsOnly` = friends sharing levels only (no number, no zero); `quiet` = friends sharing
 *  nothing (name and icon only). Pending rows excluded. */
export function friendsBoard(rows: FriendRow[]): { ranked: FriendRow[]; levelsOnly: FriendRow[]; quiet: FriendRow[] } {
  const mine = rows.filter((r) => r.relation === 'me' || r.relation === 'friend');
  const byName = (a: FriendRow, b: FriendRow) => a.name.localeCompare(b.name);
  const ranked = mine
    .filter((r) => r.relation === 'me' || r.week_xp != null)
    .sort((a, b) => (b.week_xp ?? 0) - (a.week_xp ?? 0) || (b.streak ?? 0) - (a.streak ?? 0) || byName(a, b));
  const rest = mine.filter((r) => !ranked.includes(r));
  return { ranked, levelsOnly: rest.filter((r) => r.share !== 'nothing').sort(byName), quiet: rest.filter((r) => r.share === 'nothing').sort(byName) };
}
/** Me and every friend on one list (board order first). */
export const weeklyBoard = (rows: FriendRow[]): FriendRow[] => {
  const b = friendsBoard(rows);
  return [...b.ranked, ...b.levelsOnly, ...b.quiet];
};

// ---------------------------------------------------------------- push

const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

export type PushStatus = 'unsupported' | 'needs-install' | 'no-sw' | 'denied' | 'off' | 'on';

export function pushSupported() {
  return typeof window !== 'undefined' && 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator;
}

export async function pushStatus(): Promise<PushStatus> {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches;
  if (!pushSupported()) return ios && !standalone ? 'needs-install' : 'unsupported';
  if (!VAPID) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const reg = swRegistration();
  if (!reg) return 'no-sw';
  const sub = await reg.pushManager.getSubscription();
  return sub ? 'on' : 'off';
}

function b64ToBytes(b64: string): Uint8Array {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Must be called from a tap. Asks permission, subscribes, stores the subscription. */
export async function enablePush(lang: 'he' | 'en', hour: number): Promise<PushStatus> {
  if (!pushSupported() || !VAPID) return 'unsupported';
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return perm === 'denied' ? 'denied' : 'off';
  const reg = swRegistration();
  if (!reg) return 'no-sw';
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID) as BufferSource }));
  await storeSub(sub, lang, hour);
  try {
    localStorage.removeItem(PUSH_OFF_KEY);
  } catch {
    /* blocked storage */
  }
  return 'on';
}

/** Store this device's subscription for the signed-in user: the server's claim (it also takes over an endpoint a
 *  previous user of the device left behind, and stamps last_seen); before that migration, the old upsert. */
async function storeSub(sub: PushSubscription, lang: 'he' | 'en', hour: number) {
  const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const sb = supabase();
  if (!sb) return;
  const { error } = await sb.rpc('toneturn_push_claim', { p_endpoint: json.endpoint, p_p256dh: json.keys.p256dh, p_auth: json.keys.auth, p_tz: localTz(), p_hour: hour, p_lang: pushLocale(lang) });
  if (!error) return;
  const up = await sb.from('toneturn_push_subscriptions').upsert({ endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth, tz: localTz(), hour, lang: pushLocale(lang) }, { onConflict: 'endpoint' });
  if (up.error) throw up.error;
}

/** On every app open while signed in (SPEC-CLASS-NOTIFICATIONS §4.9): a granted permission's subscription is stored
 *  again for this user — iPhone subscriptions die silently and a shared device changes hands. Quiet on any failure. */
export async function refreshPush(lang: 'he' | 'en', hour: number): Promise<void> {
  try {
    if (!pushSupported() || !VAPID || Notification.permission !== 'granted') return;
    // only an existing subscription (turned off in the app = unsubscribed, though the permission stays granted)
    const sub = await swRegistration()?.pushManager.getSubscription();
    if (sub) await storeSub(sub, lang, hour);
  } catch {
    /* offline or blocked: next open */
  }
}

/** Set when the player turns notifications off in the app: the class page's ask stays away (unless they join a class). */
export const PUSH_OFF_KEY = 'tt.pushOff';

export async function disablePush(): Promise<void> {
  try {
    localStorage.setItem(PUSH_OFF_KEY, '1');
  } catch {
    /* blocked storage */
  }
  const reg = swRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await supabase()?.from('toneturn_push_subscriptions').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}

/** Keep hour / language in sync after the player changes them. */
export async function updatePushPrefs(lang: 'he' | 'en', hour: number) {
  const sub = await swRegistration()?.pushManager.getSubscription();
  if (!sub) return;
  await supabase()?.from('toneturn_push_subscriptions').update({ hour, lang: pushLocale(lang), tz: localTz() }).eq('endpoint', sub.endpoint);
}

/** Report the overall rating so friends, rooms and classes can show it (spec L.2). Silent if unavailable. */
export async function reportRating(rating: number, provisional: boolean): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  await sb.rpc('toneturn_report_rating', { p_rating: rating, p_provisional: provisional });
}

/** Report freeze / repair days so the server streak (and reminders) count them (spec N.6). Silent if unavailable. */
export async function reportStreakDays(days: { day: string; kind: 'freeze' | 'repair' }[]): Promise<void> {
  const sb = supabase();
  if (!sb || !days.length) return;
  await sb.rpc('toneturn_report_streak_days', { p_days: days });
}

/** SPEC-SOCIAL §2.5: report `rest` days of met weeks (engine/streak.ts metRestDays) so a partner's duet day stays alive.
 *  Re-sent on every sync until acknowledged (a device-local ack set per user; the server call is idempotent). Fermata
 *  days already travel as `freeze` rows through reportStreakDays. */
export async function reportStreakCover(userId: string, restDays: string[]): Promise<void> {
  const sb = supabase();
  if (!sb || !restDays.length) return;
  const key = `tt.coverAck.${userId}`;
  let acked: string[] = [];
  try {
    acked = JSON.parse(localStorage.getItem(key) ?? '[]') as string[];
  } catch {
    acked = [];
  }
  const todo = restDays.filter((d) => !acked.includes(d));
  if (!todo.length) return;
  const { error } = await sb.rpc('toneturn_report_streak_cover', { p_days: todo.map((day) => ({ day, kind: 'rest' })) });
  if (error) return;
  try {
    localStorage.setItem(key, JSON.stringify([...acked, ...todo].sort().slice(-60)));
  } catch {
    /* storage unavailable: the next sync sends them again (idempotent) */
  }
}

// ---------------------------------------------------------------- social profile (SPEC-SOCIAL §1–§2)

export interface ProfilePatch {
  nickname?: string | null;
  /** ISO code, or '' to clear. */
  country?: string | null;
  icon?: string | null;
  color?: string | null;
  photo?: boolean | null;
  privacy?: unknown;
  birthYear?: number | null;
  /** My `course_levels` v2 (PM §2.10: `{ [course]: { l?, u?, a } }`); undefined = not sent. */
  courseLevels?: Record<string, CourseLevelRec>;
}

/** Save my profile on the server. Throws 'nickname: taken' / 'nickname: once per 30 days' for the nickname. */
export async function setProfile(p: ProfilePatch): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const args = {
    p_nickname: p.nickname ?? null,
    p_country: p.country === undefined ? null : (p.country ?? ''),
    p_icon: p.icon ?? null,
    p_color: p.color ?? null,
    p_photo: p.photo ?? null,
    p_privacy: p.privacy ?? null,
    p_birth_year: p.birthYear ?? null,
  };
  if (p.courseLevels) {
    const { error } = await sb.rpc('toneturn_set_profile', { ...args, p_course_levels: p.courseLevels });
    // A server before the course-levels migration has no such argument: save the rest as before.
    if (!error) return;
    if (!isMissingArg(error)) throw error;
  }
  const { error } = await sb.rpc('toneturn_set_profile', args);
  if (error) throw error;
}

/** PostgREST "no function with these arguments" (an older server). */
export const isMissingArg = (e: { code?: string; message?: string }) => e.code === 'PGRST202' || /could not find the function|p_course_levels/i.test(e.message ?? '');

/** Is a nickname free (case-insensitive)? null = can't tell (offline / signed out). */
export async function nicknameFree(n: string): Promise<boolean | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data, error } = await sb.rpc('toneturn_nickname_free', { p_nickname: n });
  return error ? null : !!data;
}

/** Upload my cropped photo (a WebP data URL from the crop) as avatars/<uid>.webp; null removes it. */
export async function uploadAvatar(uid: string, dataUrl: string | null): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const path = `${uid}.webp`;
  if (!dataUrl) {
    await sb.storage.from('avatars').remove([path]);
    return;
  }
  const blob = await (await fetch(dataUrl)).blob();
  const { error } = await sb.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/webp', cacheControl: '3600' });
  if (error) throw error;
}

const photoUrls = new Map<string, { url: string; until: number }>();
/** A short-lived link to a player's photo (the server checks friendship, blocks and their photo setting). */
export async function avatarUrl(uid: string): Promise<string | null> {
  const hit = photoUrls.get(uid);
  if (hit && hit.until > Date.now()) return hit.url;
  const sb = supabase();
  if (!sb) return null;
  const { data, error } = await sb.storage.from('avatars').createSignedUrl(`${uid}.webp`, 3600);
  if (error || !data?.signedUrl) return null;
  photoUrls.set(uid, { url: data.signedUrl, until: Date.now() + 50 * 60 * 1000 });
  return data.signedUrl;
}

// ---------------------------------------------------------------- duet streaks & nudges (SPEC-SOCIAL §3, §4)

export interface DuetRow {
  friend: string;
  name: string;
  status: 'pending' | 'active';
  invited_by_me: boolean;
  expired: boolean;
  streak: number;
  best: number;
  me_today: boolean;
  them_today: boolean;
  /** Both practised today (or a together session finished today): today already counts (§3.6). */
  kept_today?: boolean;
}

/** My duets (pending and active) with today's status for both and the shared streak. */
export async function listDuets(): Promise<DuetRow[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data, error } = await sb.rpc('toneturn_duets_view');
  if (error) throw error;
  return (data ?? []) as DuetRow[];
}

/** Invite a friend to a duet, accept an invite, or end a duet. */
export async function duetAction(friend: string, action: 'invite' | 'accept' | 'end'): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const { error } = await sb.rpc('toneturn_duet', { p_friend: friend, p_action: action });
  if (error) throw error;
}

/** A friendly nudge (one per friend per day; the server checks their setting and that they have not practiced). */
export async function nudge(friend: string, message: 'practise' | 'duet'): Promise<'ok' | 'done' | 'off' | 'error'> {
  const sb = supabase();
  if (!sb) return 'error';
  const { error } = await sb.rpc('toneturn_nudge', { p_friend: friend, p_message: message });
  if (!error) return 'ok';
  const m = String(error.message ?? '');
  return m.includes('already practiced') || m.includes('duplicate') ? 'done' : m.includes('nudges off') ? 'off' : 'error';
}
