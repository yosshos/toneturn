// The closed-beta safety and legal floor (owner decisions 2026-12-01; docs/ZOOMOUT-PRODUCT-2026-12-01.md group 1):
// account deletion covers every table and bucket the migrations create; an unknown age is treated as young on the
// client (as the server does since 20261230); the parent link is off; classes are 13+; the legal pages are visible
// drafts with no personal email; "Share my stats" is enforced on the server and the client reads the friend's value;
// one brand name.
import { readdirSync, readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { shareGate } from '../src/engine/encore/community';
import { effectivePrivacy, isCapped, isTeenOrOlder, isYoung } from '../src/engine/privacy';
import { birthYears, CLASS_MIN_AGE, classAgeBlock, DELETE_WORD, deleteConfirmed, LEGAL_DRAFT, PARENT_LINK_ON } from '../src/engine/safety';
import { LEGAL_LABELS, LEGAL_TEXT, type LegalDoc } from '../src/i18n/legalText';
import { myShareOf } from '../src/ui/Friends';
import { LegalPageView } from '../src/ui/Legal';
import { ParentLinkCard } from '../src/ui/TeacherLoop';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const MIG = 'supabase/migrations/';
const migFiles = readdirSync(MIG).filter((f) => f.endsWith('.sql')).sort();
const migs = migFiles.map((f) => ({ f, sql: read(MIG + f) }));
const now = new Date('2026-12-01T12:00:00Z');

/** The latest definition of a function across the migrations (file order = replay order). */
function latestBody(fn: string): { file: string; head: string; body: string } | null {
  let out: { file: string; head: string; body: string } | null = null;
  const re = new RegExp(`create (?:or replace )?function public\\.${fn}\\s*\\(([\\s\\S]*?)\\$\\$([\\s\\S]*?)\\$\\$`, 'g');
  for (const { f, sql } of migs) for (let m = re.exec(sql); m; m = re.exec(sql)) out = { file: f, head: m[1], body: m[2] };
  return out;
}

// ---------------------------------------------------------------- 1. account deletion coverage

/** Every toneturn_* table the migrations create, with its columns that reference auth.users and their delete rule. */
function tablesFromMigrations(): Map<string, Map<string, 'cascade' | 'set null'>> {
  const out = new Map<string, Map<string, 'cascade' | 'set null'>>();
  const userCol = /^\s*(\w+)\s+uuid\b[^\n]*references auth\.users \(id\) on delete (cascade|set null)/gim;
  for (const { sql } of migs) {
    for (const m of sql.matchAll(/create table (?:if not exists )?(?:public\.)?(toneturn_\w+)\s*\(([\s\S]*?)\n\);/gi)) {
      const cols = out.get(m[1]) ?? new Map();
      for (const c of m[2].matchAll(userCol)) cols.set(c[1], c[2].toLowerCase() as 'cascade' | 'set null');
      out.set(m[1], cols);
    }
    for (const m of sql.matchAll(/alter table (?:public\.)?(toneturn_\w+)([\s\S]*?);/gi)) {
      for (const c of m[2].matchAll(/add column (?:if not exists )?(\w+) uuid\b[^,;\n]*references auth\.users \(id\) on delete (cascade|set null)/gi)) {
        const cols = out.get(m[1]) ?? new Map();
        cols.set(c[1], c[2].toLowerCase() as 'cascade' | 'set null');
        out.set(m[1], cols);
      }
    }
  }
  return out;
}

const FN = read('supabase/functions/toneturn-account/index.ts');
const listed = (name: 'USER_TABLES' | 'NULLIFY') => {
  const block = new RegExp(`export const ${name}[^=]*=\\s*\\[([\\s\\S]*?)\\n\\];`).exec(FN)?.[1] ?? new RegExp(`export const ${name}[^=]*=\\s*\\[(.*?)\\];`).exec(FN)?.[1] ?? '';
  const out = new Map<string, string[]>();
  for (const m of block.matchAll(/table: '(toneturn_\w+)', cols: \[([^\]]*)\]/g)) out.set(m[1], [...m[2].matchAll(/'(\w+)'/g)].map((x) => x[1]));
  return out;
};
const USER = listed('USER_TABLES');
const NULLIFY = listed('NULLIFY');
const NO_ROWS = new Set([.../export const NO_USER_ROWS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(FN)![1].matchAll(/^\s*(toneturn_\w+):/gm)].map((m) => m[1]));

describe('account deletion (toneturn-account edge function)', () => {
  const tables = tablesFromMigrations();
  it('finds the tables of the migrations (sanity)', () => {
    expect(tables.size).toBeGreaterThan(55);
    expect(tables.has('toneturn_profiles')).toBe(true);
    expect(tables.has('toneturn_support_requests')).toBe(true); // S0
  });
  it('names every toneturn_* table exactly once (deleted, id cleared, or no rows of the player with a reason)', () => {
    const missing = [...tables.keys()].filter((t) => !USER.has(t) && !NULLIFY.has(t) && !NO_ROWS.has(t));
    expect(missing).toEqual([]);
    const twice = [...tables.keys()].filter((t) => [USER.has(t), NULLIFY.has(t), NO_ROWS.has(t)].filter(Boolean).length > 1);
    expect(twice).toEqual([]);
    const unknown = [...USER.keys(), ...NULLIFY.keys(), ...NO_ROWS].filter((t) => !tables.has(t));
    expect(unknown).toEqual([]);
  });
  it('covers every column that references auth.users on delete cascade', () => {
    const gaps: string[] = [];
    for (const [t, cols] of tables) {
      for (const [c, rule] of cols) {
        if (rule !== 'cascade') continue;
        if (!(USER.get(t) ?? NULLIFY.get(t) ?? []).includes(c)) gaps.push(`${t}.${c}`);
      }
      if (NO_ROWS.has(t) && [...cols.values()].includes('cascade')) gaps.push(`${t} has a user column but is listed as holding no rows`);
    }
    expect(gaps).toEqual([]);
  });
  it('removes the stored files of every bucket the migrations create', () => {
    const buckets = new Set(migs.flatMap(({ sql }) => [...sql.matchAll(/insert into storage\.buckets[^;]*?values\s*\(\s*'([\w-]+)'/gi)].map((m) => m[1])));
    expect(buckets.size).toBeGreaterThanOrEqual(3);
    const fnBuckets = /export const BUCKETS = \{([\s\S]*?)\} as const;/.exec(FN)![1];
    for (const b of buckets) expect(fnBuckets, b).toContain(`'${b}'`);
    expect(FN).toMatch(/storage\.from\(bucket\)\.remove\(/);
  });
  it('works only on the verified caller, needs the typed confirmation, and deletes the auth user last', () => {
    expect(FN).toMatch(/db\.auth\.getUser\(jwt\)/);
    expect(FN).not.toMatch(/body\.(user|uid|user_id)\b/);
    expect(FN).toContain(`body.confirm !== '${DELETE_WORD}'`);
    expect(FN.indexOf('auth.admin.deleteUser(uid)')).toBeGreaterThan(FN.indexOf('for (const t of USER_TABLES)'));
    expect(FN).toMatch(/SUPABASE_SERVICE_ROLE_KEY/);
  });
  it('the client never holds the service role and confirms with the typed word', () => {
    const client = read('src/cloud/account.ts');
    expect(client).not.toMatch(/service_role|SERVICE_ROLE/i);
    expect(client).toMatch(/functions\.invoke\('toneturn-account'/);
    expect(deleteConfirmed('delete')).toBe(true);
    expect(deleteConfirmed(' DELETE ')).toBe(true);
    expect(deleteConfirmed('DEL')).toBe(false);
    expect(read('src/ui/SettingsScreen.tsx')).toMatch(/<AccountSafety /);
  });
});

// ---------------------------------------------------------------- 2. age: unknown = young on the client

describe('age rule (SPEC-SOCIAL §2.1 capped, D9; server 20261230)', () => {
  it('an unknown birth year is capped (young-player mode) until it is answered', () => {
    expect(isCapped(null, null, false, now)).toBe(true);
    expect(isCapped(undefined, null, false, now)).toBe(true);
    expect(isCapped(2016, null, false, now)).toBe(true);
    expect(isCapped(1990, null, false, now)).toBe(false);
    expect(isCapped(1990, { capped: true })).toBe(true); // the server's value wins when known
    expect(isYoung(null, false, now)).toBe(false); // null-unaware, as toneturn_is_young; not a gate
  });
  it('effectivePrivacy applies the young caps to an unknown age', () => {
    const e = effectivePrivacy({ preset: 'open' }, null, false, now);
    expect(e.young).toBe(true);
    expect(e.canUploadPhoto).toBe(false);
    expect(e.canShareOutside).toBe(false);
    expect(e.canMessage).toBe(false);
    expect(e.feed).toBe(false);
    expect(e.friendRequests).toBe('code');
  });
  it('the share gate does not let an unknown age browse strangers', () => {
    expect(shareGate(null, now).community).toBe(false);
    expect(shareGate(null, now).public).toBe(false);
  });
  it('no screen gates on the null-unaware isYoung', () => {
    const ui = ['src/ui/App.tsx', 'src/ui/encore/Challenge.tsx', 'src/ui/encore/Gifts.tsx'].map(read).join('\n');
    expect(ui).not.toMatch(/\bisYoung\(/);
  });
  it('the social routes ask the year first when signed in (friends, classes, online rooms)', () => {
    const app = read('src/ui/App.tsx');
    for (const r of ['friends', 'classes', 'online']) expect(app, r).toMatch(new RegExp(`route === '${r}' && \\(?\\s*<AgeGate active=\\{!!user\\} `));
  });
  it('the birth-year picker offers plausible years only', () => {
    const ys = birthYears(now);
    expect(ys[0]).toBe(2022);
    expect(ys.length).toBe(96);
  });
});

// ---------------------------------------------------------------- 3. parent link off

describe('parent link off (TV P5) until rebuilt with sign-in and expiry', () => {
  it('the client flag is off and the card renders nothing', () => {
    expect(PARENT_LINK_ON).toBe(false);
    expect(renderToStaticMarkup(h(ParentLinkCard, { lang: 'en' }))).toBe('');
  });
  it('the latest server digest answers nothing and anon cannot call it', () => {
    const d = latestBody('toneturn_digest')!;
    expect(d.file).toBe('20261230000001_toneturn_safety_floor.sql');
    expect(d.body).toMatch(/return null;/);
    expect(d.body).not.toMatch(/toneturn_digest_links|toneturn_lesson_results/);
    const sql = read(MIG + d.file);
    expect(sql).toMatch(/revoke all on function public\.toneturn_digest\(text\) from public, anon;/);
    expect(sql).not.toMatch(/grant execute on function public\.toneturn_digest\(text\) to anon/);
    expect(latestBody('toneturn_digest_link_create')!.body).toMatch(/raise exception 'parent link is off'/);
  });
});

// ---------------------------------------------------------------- 4. classes 13+

describe('classes are 13+ only at launch', () => {
  it('client rule', () => {
    expect(CLASS_MIN_AGE).toBe(13);
    expect(classAgeBlock(null, now)).toBe('age-unknown');
    expect(classAgeBlock(2016, now)).toBe('under-13');
    expect(classAgeBlock(2013, now)).toBe('under-13'); // 12 at the end of 2026 (end-of-year rounding, as the server)
    expect(classAgeBlock(2012, now)).toBeNull();
    expect(isTeenOrOlder(2012, now)).toBe(true);
  });
  it('the server refuses create and join under 13, with the same rounding as toneturn_is_young', () => {
    for (const fn of ['toneturn_class_create', 'toneturn_class_join']) {
      const b = latestBody(fn)!;
      expect(b.file, fn).toBe('20261230000001_toneturn_safety_floor.sql');
      expect(b.body, fn).toMatch(/extract\(year from now\(\)\)::int - v_by - 1 < 13 then raise exception 'classes are 13\+'/);
      expect(b.body, fn).toMatch(/raise exception 'birth year needed'/);
    }
    expect(latestBody('toneturn_class_create')!.head).toMatch(/p_birth_year int default null/);
  });
  it('the classes screen explains the refusal', () => {
    const c = read('src/ui/Classes.tsx');
    expect(c).toMatch(/classes are 13\\\+/);
    expect(c).toMatch(/classAgeBlock\(settings\.birthYear\) === 'under-13'/);
  });
});

// ---------------------------------------------------------------- 5. legal pages

describe('legal pages (drafts for the owner’s legal review)', () => {
  const docs: LegalDoc[] = ['privacy', 'terms', 'children'];
  it('every page exists in English and Hebrew with the same sections', () => {
    for (const d of docs) {
      expect(LEGAL_TEXT.en[d].sections.length, d).toBe(LEGAL_TEXT.he[d].sections.length);
      expect(LEGAL_TEXT.en[d].review.length, d).toBe(LEGAL_TEXT.he[d].review.length);
    }
  });
  it('a visible DRAFT banner while under review', () => {
    expect(LEGAL_DRAFT).toBe(true);
    const html = renderToStaticMarkup(h(LegalPageView, { doc: 'privacy', lang: 'en', onClose: () => {} }));
    expect(html).toContain(LEGAL_LABELS.en.draft);
    expect(html).toContain('data-legal-draft');
  });
  it('no personal email: contact is the in-app support form', () => {
    const all = JSON.stringify(LEGAL_TEXT);
    expect(all).not.toMatch(/[\w.+-]+@[\w-]+\.\w+/);
    expect(LEGAL_TEXT.en.privacy.sections.find((s) => s.h === 'Contact')!.p.join(' ')).toMatch(/Contact support/);
  });
  it('says what the app really does: AI to Anthropic, no analytics, Google sign-in, local-first', () => {
    const p = JSON.stringify(LEGAL_TEXT.en.privacy);
    for (const x of ['Anthropic', 'no analytics', 'Google', 'stays on this device', 'Delete account', 'Download my data']) expect(p).toContain(x);
  });
  it('is linked from Settings, sign-in and onboarding', () => {
    expect(read('src/ui/AccountSafety.tsx')).toMatch(/<LegalLinks /);
    expect(read('src/ui/Account.tsx')).toMatch(/<LegalLinks /);
    expect(read('src/ui/Onboarding.tsx')).toMatch(/<LegalLinks /);
    expect(read('src/main.tsx')).toMatch(/<LegalLayer \/>/);
  });
});

// ---------------------------------------------------------------- 6. share my stats on the server

describe('"Share my stats" enforced on the server (S0 + interim friends reader)', () => {
  it('S0 defines the share level with the young / unknown-age cap', () => {
    const lvl = latestBody('toneturn_share_level')!;
    expect(lvl.file).toBe('20270101000000_toneturn_social_v2_helpers.sql');
    expect(lvl.body).toMatch(/p\.birth_year is null or public\.toneturn_is_young\(p\.id\)/);
    expect(latestBody('toneturn_set_share')).not.toBeNull();
    expect(latestBody('toneturn_my_share')).not.toBeNull();
  });
  it('the friends reader serves the friend’s own share and nulls what it does not allow', () => {
    const f = latestBody('toneturn_friends')!;
    expect(f.head).toMatch(/relation text, share text, since timestamptz/); // S1's final shape (SPEC-SOCIAL §3.1)
    expect(f.body).toMatch(/public\.toneturn_share_level\(r\.uid\)/);
    expect(f.body).toMatch(/v\.lvl = 'activity'/);
    expect(f.body).not.toMatch(/display_name/);
  });
  it('the client takes my own share from the server’s me row, never the viewer’s value for a friend', () => {
    expect(myShareOf([{ relation: 'me', share: 'nothing' } as never], 'activity')).toBe('nothing');
    expect(myShareOf([], 'activity')).toBe('activity');
    expect(read('src/ui/Friends.tsx')).not.toMatch(/share=\{settings\.shareStats/);
  });
});

// ---------------------------------------------------------------- 7. one brand name

describe('one brand name: The 7th Sense', () => {
  it('manifest, page title and package description', () => {
    const m = JSON.parse(read('public/manifest.webmanifest')) as { name: string; short_name: string };
    expect(m.name).toBe('The 7th Sense');
    expect(m.short_name).toBe('The 7th Sense');
    const html = read('index.html');
    expect(html).toMatch(/<title>The 7th Sense<\/title>/);
    expect(html).toMatch(/og:title" content="The 7th Sense"/);
    expect((JSON.parse(read('package.json')) as { description: string }).description).toMatch(/^The 7th Sense/);
  });
  it('no old name in user-visible strings or push copy', () => {
    const files = ['src/ui/Stats.tsx', 'supabase/functions/_shared/socialPush.ts', 'supabase/functions/_shared/classPush.ts', 'supabase/functions/toneturn-streak-reminder/index.ts'];
    for (const f of files) {
      const s = read(f).replace(/\/\/.*$/gm, '');
      expect(s, f).not.toMatch(/'ToneTurn'|"ToneTurn"|Ninth Sense|החוש השביעי/);
    }
  });
});

// ---------------------------------------------------------------- SPEC-MYSONG-IMPORT P1: own scores, owner-only

describe('own scores and practice data: owner-only, wiped with the device and the account (SPEC-MYSONG-IMPORT P1)', () => {
  /** Every literal IndexedDB name the app opens: indexedKV('x'), a store's default name, or a DB constant. */
  function dbNamesInSrc(): Set<string> {
    const out = new Set<string>();
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = `${dir}/${e.name}`;
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(e.name)) {
          const s = read(p);
          for (const m of s.matchAll(/indexedKV\(\s*'([^']+)'/g)) out.add(m[1]);
          for (const m of s.matchAll(/\b(?:dbName|name)\s*=\s*'(toneturn[^']*)'\s*\)\s*:/g)) out.add(m[1]);
          for (const m of s.matchAll(/\bconst (?:DB|[A-Z_]*_DB)\s*=\s*'(toneturn[^']*)'/g)) out.add(m[1]);
        }
      }
    };
    walk('src');
    return out;
  }
  const ACCOUNT = read('src/cloud/account.ts');
  const LOCAL = new Set([...(/export const LOCAL_DBS = \[([^\]]*)\]/.exec(ACCOUNT)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]));

  it('"Wipe this device" names every IndexedDB the app opens (browsers without indexedDB.databases() too)', () => {
    const names = dbNamesInSrc();
    expect(names.has('toneturn-pieces')).toBe(true); // the scan finds the piece store (sanity)
    expect(names.has('toneturn-mysongs')).toBe(true);
    expect([...names].filter((n) => !LOCAL.has(n))).toEqual([]);
    expect(LOCAL.has('toneturn-pieces')).toBe(true);
  });

  it('account deletion removes the server rows of pieces, scores, take details and traces', () => {
    for (const t of ['toneturn_piece_state', 'toneturn_take_details', 'toneturn_calib_traces', 'toneturn_profiles', 'toneturn_teacher_scores']) expect(USER.has(t), t).toBe(true);
  });

  it('pieces, take details and traces carry a restrictive owner-only guard: no later policy can widen who reads them', () => {
    const all = migs.map((m) => m.sql).join('\n');
    for (const t of ['toneturn_piece_state', 'toneturn_take_details', 'toneturn_calib_traces']) {
      const guard = new RegExp(`create policy "[^"]+" on public\\.${t} as restrictive for all to public\\s+using \\(\\(select auth\\.uid\\(\\)\\) = user_id\\) with check \\(\\(select auth\\.uid\\(\\)\\) = user_id\\);`);
      expect(all, t).toMatch(guard);
      // every permissive policy on the table is the owner's own too
      for (const m of all.matchAll(new RegExp(`create policy "[^"]+" on public\\.${t}(?! as restrictive)[^;]*;`, 'g'))) expect(m[0], t).toMatch(/\(select auth\.uid\(\)\) = user_id/);
    }
    // the piece rows are written only through the RPCs (auth.uid() inside), never directly
    expect(all).toMatch(/revoke insert, update, delete, truncate, references, trigger on public\.toneturn_piece_state from authenticated;/);
  });

  it('the piece RPCs act on the caller only (auth.uid()), and the delete leaves a tombstone without the score', () => {
    for (const fn of ['toneturn_piece_state_put', 'toneturn_piece_state_get', 'toneturn_piece_state_delete']) {
      const b = latestBody(fn);
      expect(b, fn).not.toBeNull();
      expect(b!.body, fn).toMatch(/auth\.uid\(\)/);
      expect(b!.body, fn).toMatch(/user_id = (uid|auth\.uid\(\))/);
    }
    expect(latestBody('toneturn_piece_state_delete')!.body).toMatch(/score = null, deleted_at = now\(\)/);
  });

  it('no teacher, class or friend path reads a player\'s piece state or take details (only their own RPCs name the tables)', () => {
    const names = new Set<string>();
    for (const { sql } of migs)
      for (const m of sql.matchAll(/create (?:or replace )?function public\.(\w+)\s*\([\s\S]*?\$\$([\s\S]*?)\$\$/g))
        if (/toneturn_piece_state\b|toneturn_take_details\b/.test(m[2])) names.add(m[1]);
    expect([...names].sort()).toEqual(['toneturn_piece_state_delete', 'toneturn_piece_state_get', 'toneturn_piece_state_put', 'toneturn_take_details_prune']);
  });

  it('the take-detail upload writes the signed-in player\'s own rows only, whatever TAKE_DETAIL_ALL_USERS says', () => {
    const up = read('src/cloud/calibUpload.ts');
    expect(up).toMatch(/from\('toneturn_take_details'\)\.upsert\(rows\.map\(\(r\) => \(\{ \.\.\.r, user_id: user\.id \}\)\)/);
    expect(up).not.toMatch(/from\('toneturn_take_details'\)\.select/);
  });
});
