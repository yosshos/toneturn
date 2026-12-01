// Supabase Edge Function: client error reports (platform floor, 2026-12-01; self-hosted, no third-party tool).
//   POST { reports: ErrReport[] }  (at most 10 per request, 64 KB)  ->  204
// Anonymous by design (errors before sign-in count too): deploy with verify_jwt OFF
//   python .claude/tools/edge-fn.py deploy toneturn-errlog 0
// Every report is scrubbed again here (never trust the client) and stored through toneturn_errlog_insert, which
// keeps per-device and overall daily limits and deletes rows older than 30 days. Needs migration
// 20261231120000_toneturn_errlog_ai_spend.sql. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY come from the platform;
// ALLOWED_ORIGINS (optional) adds origins to the CORS allow-list.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { corsHeaders, extraOrigins, foreignOrigin } from '../_shared/cors.ts';
import { cleanReport, MAX_BATCH, MAX_BODY_BYTES } from '../_shared/errScrub.ts';

// A soft per-instance limit by client address (the database limits per device and per day as well).
const WINDOW_MS = 60_000;
const PER_WINDOW = 30;
const hits = new Map<string, number[]>();
function limited(ip: string, now: number): boolean {
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= PER_WINDOW) {
    hits.set(ip, list);
    return true;
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin');
  const extra = extraOrigins(Deno.env.get('ALLOWED_ORIGINS'));
  const cors = corsHeaders(origin, 'POST, OPTIONS', extra);
  const reply = (status: number, body?: unknown) =>
    new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { ...cors, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) } });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (foreignOrigin(origin, extra)) return reply(403, { error: 'origin' });
  if (req.method !== 'POST') return reply(405, { error: 'method' });

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  if (limited(ip, Date.now())) return reply(429, { error: 'rate' });

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return reply(413, { error: 'size' });
  let body: { reports?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(400, { error: 'bad-json' });
  }
  const list = Array.isArray(body?.reports) ? body.reports.slice(0, MAX_BATCH) : [];
  const now = new Date();
  const rows = list.map((r) => cleanReport(r as Record<string, unknown>, now)).filter((r) => r !== null);
  if (!rows.length) return reply(204);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { error } = await db.rpc('toneturn_errlog_insert', { p_rows: rows });
  if (error) {
    console.error('errlog insert failed', error.code ?? '', error.message ?? '');
    return reply(500, { error: 'store' });
  }
  return reply(204);
});
