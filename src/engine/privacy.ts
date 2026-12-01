// Privacy & friends (SPEC-SOCIAL §2 and §8): one preset — Open / Friends only (default) / Private — plus advanced
// overrides, and young-player mode from the year of birth (under 13; 16 in the EU, or not answered yet) which caps
// everything. Pure.
// The server enforces the same rules (blocks, who may challenge / nudge / see the photo) — this is the client side.

export type Preset = 'open' | 'friends' | 'private';
export type Who = 'everyone' | 'friends' | 'none';

export interface Privacy {
  preset: Preset;
  /** Advanced overrides (absent = what the preset says). */
  photo?: Who;
  onBoards?: 'nickname' | 'anonymous';
  friendRequests?: 'everyone' | 'code' | 'none';
  challenges?: Who;
  nudges?: 'friends' | 'none';
  quickMessages?: Who;
  dontDisturb?: boolean;
  notify?: { challenges?: boolean; requests?: boolean; nudges?: boolean; duets?: boolean; cheers?: boolean; /** Class notifications (SPEC-CLASS-NOTIFICATIONS): new assignments, teacher replies, due tomorrow, the teacher's daily digest. */ classNew?: boolean; classFeedback?: boolean; classDue?: boolean; classDigest?: boolean };
  /** The teacher's local hour for the daily digest of submissions (default 18). */
  classDigestHour?: number;
  /** Post my measured milestones to friends' activity (default on; always off for young players). */
  feed?: boolean;
  /** Quiet hours for every push but the practice reminder (social and class), local hours 0–23 (default 22 → 8; equal = none). */
  quietFrom?: number;
  quietTo?: number;
}

export interface Effective {
  photo: Who;
  onBoards: 'nickname' | 'anonymous';
  friendRequests: 'everyone' | 'code' | 'none';
  challenges: Who;
  nudges: 'friends' | 'none';
  quickMessages: Who;
  dontDisturb: boolean;
  /** Young-player mode: no photo upload, no external share sheet. */
  young: boolean;
  canUploadPhoto: boolean;
  canShareOutside: boolean;
  /** Quick messages in games and the friends' feed (posting, reading, cheering): never for young players. */
  canMessage: boolean;
  /** My milestones go to friends' activity. */
  feed: boolean;
  quietFrom: number;
  quietTo: number;
}

const PRESETS: Record<Preset, Omit<Effective, 'young' | 'canUploadPhoto' | 'canShareOutside' | 'dontDisturb' | 'canMessage' | 'feed' | 'quietFrom' | 'quietTo'>> = {
  open: { photo: 'everyone', onBoards: 'nickname', friendRequests: 'everyone', challenges: 'everyone', nudges: 'friends', quickMessages: 'everyone' },
  friends: { photo: 'friends', onBoards: 'nickname', friendRequests: 'everyone', challenges: 'friends', nudges: 'friends', quickMessages: 'friends' },
  private: { photo: 'none', onBoards: 'anonymous', friendRequests: 'code', challenges: 'none', nudges: 'none', quickMessages: 'none' },
};

export const DEFAULT_PRIVACY: Privacy = { preset: 'friends' };

/** Age from a year of birth (end-of-year rounding: the youngest the player can be). */
export const ageOf = (birthYear: number | null | undefined, now = new Date()) => (birthYear ? now.getFullYear() - birthYear - 1 : null);
/** Under 13 (or 16 in the EU), from a KNOWN year. Null-unaware on purpose: it mirrors the server's own
 *  `toneturn_is_young` (a null year → false) and is NOT a client gate — gates use `isCapped` (SPEC-SOCIAL §2.1). */
export const isYoung = (birthYear: number | null | undefined, eu = false, now = new Date()) => {
  const a = ageOf(birthYear, now);
  return a !== null && a < (eu ? 16 : 13);
};
/** The one client gate (SPEC-SOCIAL §2.1 `capped`, D9; server rule 20261230): a young player OR an unknown birth year
 *  gets young-player mode until the year is answered. `server.capped` (from `toneturn_my_share`) wins when known. */
export const isCapped = (birthYear: number | null | undefined, server?: { capped?: boolean | null } | null, eu = false, now = new Date()) =>
  typeof server?.capped === 'boolean' ? server.capped : !birthYear || isYoung(birthYear, eu, now);
/** Age 13 or older, from a known year (classes are 13+ at launch, owner 2026-12-01). Unknown → false. */
export const isTeenOrOlder = (birthYear: number | null | undefined, now = new Date()) => {
  const a = ageOf(birthYear, now);
  return a !== null && a >= 13;
};

const hourOr = (h: number | undefined, d: number) => (typeof h === 'number' && Number.isInteger(h) && h >= 0 && h <= 23 ? h : d);
const rank: Record<Who, number> = { none: 0, friends: 1, everyone: 2 };
const atMost = (w: Who, cap: Who): Who => (rank[w] <= rank[cap] ? w : cap);

/** The settings in force: preset + overrides, then the young-player caps. `young` here is the client gate `capped`:
 *  a young player or an unknown birth year (SPEC-SOCIAL §2.1, D9). */
export function effectivePrivacy(p: Privacy | undefined, birthYear?: number | null, eu = false, now = new Date(), server?: { capped?: boolean | null } | null): Effective {
  const base = PRESETS[p?.preset ?? 'friends'];
  const young = isCapped(birthYear, server, eu, now);
  const e: Effective = {
    photo: p?.photo ?? base.photo,
    onBoards: p?.onBoards ?? base.onBoards,
    friendRequests: p?.friendRequests ?? base.friendRequests,
    challenges: p?.challenges ?? base.challenges,
    nudges: p?.nudges ?? base.nudges,
    quickMessages: p?.quickMessages ?? base.quickMessages,
    dontDisturb: p?.dontDisturb ?? true,
    young,
    canUploadPhoto: !young,
    canShareOutside: !young,
    canMessage: !young,
    feed: !young && p?.feed !== false,
    quietFrom: hourOr(p?.quietFrom, 22),
    quietTo: hourOr(p?.quietTo, 8),
  };
  if (young) {
    // SPEC-SOCIAL §8: no photo, friends-only contact, requests by code only.
    e.photo = 'none';
    e.friendRequests = e.friendRequests === 'none' ? 'none' : 'code';
    e.challenges = atMost(e.challenges, 'friends');
    e.quickMessages = atMost(e.quickMessages, 'friends');
  }
  return e;
}
