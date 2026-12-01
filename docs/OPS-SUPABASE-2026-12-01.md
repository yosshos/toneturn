# Supabase operations checklist (2026-12-01)

Doc status: canonical — platform floor for the closed beta: security advisor, auth settings, backups and plan (2026-12-01)

Project `jgmahngenrpqnvbvpztf` (eu-central-1, status ACTIVE_HEALTHY). Everything below was read on 2026-12-01 against this project ref only, read-only, through the same Supabase Management API and token that `.claude/tools/db-query.py` uses: SELECT queries, the advisors endpoint, and named auth-config fields (no secrets printed). Nothing was changed on the server. The Supabase MCP connector in the agent environment points at a different project and was not used for anything here.

**Owner action:** run the Security Advisor and Performance Advisor yourself in the ToneTurn dashboard (Advisors) to confirm the table below. Only the SQL checks are reproducible with the repo's read-only tool (`python -I .claude/tools/db-query.py -e "select ..."`); the advisor list and auth settings come from Management API reads, and the dashboard is the authoritative view.

## 1. Security advisor (agent's read, 2026-12-01; owner to confirm in the dashboard)

| Lint | Count | Level | Verdict | Action |
|---|---|---|---|---|
| `authenticated_security_definer_function_executable` | 128 | WARN | By design. The app talks to the database through security-definer RPCs; each checks `auth.uid()` or `toneturn_is_admin()` inside. | None. Re-check any NEW function: it must check the caller, set `search_path = ''`, and `revoke all ... from public, anon` before granting. |
| `anon_security_definer_function_executable` | 13 | WARN | 8 are **trigger functions** that anon could call by RPC (they error when called directly, but the surface should be closed). 5 are intended for signed-out visitors: `toneturn_pricing` (public prices), `toneturn_phrase_public` (shared phrase link), `toneturn_clip_readable` and `toneturn_phrase_audio_path` (storage policy helpers), `toneturn_digest` (parent digest by token). | Trigger functions: revoked in migration `20261231120000` section 3. `toneturn_digest`: belongs to the safety work ("parent link off until rebuilt"); turn it off there. |
| `rls_enabled_no_policy` | 49 | INFO | By design: those tables are reached only through security-definer functions. | None. |
| `extension_in_public` (`pg_net`) | 1 | WARN | Low risk; Supabase installs `pg_net` there for cron/webhooks. Moving it can break the cron jobs that call edge functions. | Leave for now; revisit with a Supabase branch. |
| `auth_leaked_password_protection` | 1 | WARN | Only matters for password sign-in, which the app does not offer (Google + email link/code). | Optional: Auth > Providers > Email > "Prevent use of leaked passwords" (Pro plan feature). |

Performance advisor: 37 `unindexed_foreign_keys` and 8 `unused_index` (INFO). Not a beta blocker; index the foreign keys that cascades and the class/social screens use most when real load arrives.

### Read-only checks (SQL)

Re-confirmed with `python -I .claude/tools/db-query.py`: 60 tables, 0 without RLS, 8 security-definer trigger functions executable by anon (the ones migration `20261231120000` section 3 revokes).

| Check | Result |
|---|---|
| Tables in `public` | 60, all with RLS on (0 without) |
| Security-definer functions without a fixed `search_path` | 0 |
| Policies that give `anon` an always-true rule | 0 |
| Storage buckets | 3, all private, with size limits (avatars 200 KB, assign-audio 300 KB, phrase-clips 400 KB) |
| New tables from this round (`toneturn_errlog`, `toneturn_ai_spend`) | not present yet (migration is a draft) |

### How to re-run

- Dashboard: Advisors > Security Advisor and Performance Advisor (owner).
- Or, read-only from the repo: `GET https://api.supabase.com/v1/projects/<ref>/advisors/security` (and `/performance`) with the management token from `.env.local`; `.claude/tools/db-query.py -e "select ..."` for SQL. Never print the token.
- Run it again after every migration that adds a table or a function.

## 2. Auth settings the owner must set (dashboard)

Current values (read 2026-12-01): Email provider **on**, Google **on**, signups open, email confirm required, OTP length **8**, OTP expiry 3600 s, **built-in email sender** (no custom SMTP), email rate limit **2 per hour**, the magic-link template is customised and has **no `{{ .Token }}`**.

1. **Custom SMTP (required before inviting testers).** The built-in sender allows about 2 auth emails per hour for the whole project and is meant for development only, so a beta wave would hit "rate limit" at once. Authentication > Emails > SMTP Settings: add a sender (any transactional provider you choose; that needs your own account), then raise Authentication > Rate Limits > "emails sent" (for example 30 per hour).
2. **Show the code in the email.** Authentication > Emails > Templates > Magic Link: add the code next to the link, e.g. `Your sign-in code: {{ .Token }}`. The installed app (home-screen PWA on iPhone) needs the code, because the link opens in Safari, not in the app. The sign-in form accepts 6 to 10 digits; the project's OTP length is 8 (Authentication > Providers > Email > "Email OTP length"; 6 is easier to type).
3. **Redirect URLs.** Authentication > URL Configuration: keep `https://7sense.netlify.app/**`, the Pages URL and localhost in the allow-list (already there). Email links return to the page they were requested from.
4. **When the own domain arrives:** change `site_url`, the redirect allow-list, the Google OAuth client's origins, the CORS list (`supabase/functions/_shared/cors.ts`, or the `ALLOWED_ORIGINS` secret) and the SMTP sender domain together.

## 3. Backups and the plan (owner decision)

- The organisation is on the **Free plan** (read 2026-12-01). Free has **no backups you can restore from** in the dashboard and **pauses a project after a week without activity**. Real users' progress, classes and recordings metadata live here.
- **Move to Pro before the closed beta** (about 25 USD per month per organisation, billing in the dashboard: Organization > Billing). Pro gives daily backups kept 7 days, no pausing, higher auth email and database limits, and the leaked-password check. Point-in-time recovery is a paid add-on on top of Pro; daily backups are enough for a closed beta.
- After upgrading: Database > Backups shows the daily backups; do one test restore into a Supabase branch (or a throwaway project) before inviting strangers, so the restore path is known to work.
- Until then, a manual safety net: `supabase db dump` (schema + data) to a private place before every migration you apply.

## 4. This round's server pieces (apply in this order)

1. Dry-run, then apply `supabase/migrations/20261231120000_toneturn_errlog_ai_spend.sql` (error log table + RPCs, AI spend table + RPCs, trigger-function revokes). Safe to re-run.
2. Set secrets (Edge Functions > Secrets): `AI_DAILY_USD_CAP` (USD per UTC day across all players; the code defaults to 5 if unset). Optional `ALLOWED_ORIGINS` (comma-separated, exact origins) for a partner build.
3. Deploy `toneturn-errlog` with JWT verification **off** (reports arrive before sign-in): `python .claude/tools/edge-fn.py deploy toneturn-errlog 0`.
4. Deploy `toneturn-ai` with its current JWT setting (check with `python .claude/tools/edge-fn.py get toneturn-ai`, then `deploy toneturn-ai <0|1>` with the same value). The deploy bundles `_shared/cors.ts` and `_shared/aiSpend.ts`.
5. Also set a monthly spend limit in the Anthropic console (Settings > Limits) as the outer guard; the in-app ceiling is an estimate from token counts.

## 5. Retention

- `toneturn_errlog`: rows older than 30 days are deleted by the insert function (about one insert call in 50), so no cron is needed. Limits: 300 rows per device per day and 20 000 per day overall on the server; on the device 10 per minute, 40 per page session and 100 per day, repeats merged into one row with a count.
- The rows hold no personal data: message, stack, app version, screen name, user agent, a random device id made only for error reports. Emails, tokens, keys, user ids, query strings and URL fragments are scrubbed on the device and again in the function (`supabase/functions/_shared/errScrub.ts`).
- `toneturn_ai_spend`: one small row per day; keep it (cost history). The admin view shows the last 14 days.
