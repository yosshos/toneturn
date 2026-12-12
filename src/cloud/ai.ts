// The AI coach and "Explain more" on the client (docs/SPEC-AI.he.md §8–9): one call to the toneturn-ai edge function.
// The key lives only on the server. Signed-in players only; without a session, offline, or over the daily cap the
// caller gets a reason and the app simply works as before. In sim mode (?sim=1) answers are scripted.

import { supabase } from './cloud';
import { sanitizeAiContext } from '../engine/analysis/aiPayload';

export type AiKind = 'card' | 'weekly' | 'explain' | 'hint';
export type AiError = 'signin' | 'cap' | 'unavailable';
export type AiResult = { text: string; cached?: boolean } | { error: AiError };

export interface AiRequest {
  lang: 'he' | 'en';
  naming?: string;
  /** What the app knows about the moment (topic, question, answers, profile digest) — measured data only. */
  context: Record<string, unknown>;
  /** Follow-up turns after the first answer (explain). */
  followups?: { role: 'user' | 'assistant'; text: string }[];
  /** Advanced jazz: the stronger model. */
  jazz?: boolean;
}

/**
 * Phase 8, the coach's tilt (aiTilt.ts): the tilt and the style taster are computed on the device; the weekly summary
 * may word them once the server's weekly prompt knows the fields (supabase/functions/toneturn-ai, `tilt` / `taster`).
 * Deployed: toneturn-ai version 8 (2026-11-24) carries the weekly prompt with `tilt` / `taster` (its source has not
 * changed since the phase 8 commit), so the weekly request now sends them (SPEC-WEEK-PLAN-TILT §2).
 */
export const AI_TILT_SERVER = true;
let weeklyExtra: Record<string, unknown> | null = null;
/** The coach's tilt / taster for the next weekly request (sent only when AI_TILT_SERVER). */
export const setWeeklyExtra = (x: Record<string, unknown> | null) => {
  weeklyExtra = x;
};
export const weeklyExtraContext = (): Record<string, unknown> => (AI_TILT_SERVER && weeklyExtra ? weeklyExtra : {});

const sim = () => typeof location !== 'undefined' && new URLSearchParams(location.search).has('sim');
const memo = new Map<string, AiResult>();

function scripted(kind: AiKind, r: AiRequest): AiResult {
  const he = r.lang === 'he';
  // Key mastery: the scripted coach names the weak keys too (from the digest's line when there is one).
  const wk = typeof r.context.weakKeys === 'string' && r.context.weakKeys ? r.context.weakKeys : '';
  const keysEn = wk ? ` Weak keys: ${wk}.` : ' This week: ii–V lines in E♭, A♭ and D♭ at ♩80, slow and clean first.';
  const keysHe = wk ? ` סולמות חלשים: ${wk}.` : ' השבוע: שורות II–V ב־E♭, A♭ ו־D♭ ב־⁦♩80⁩, קודם לאט ונקי.';
  // SPEC-PATH-ROLE §8 / PM §6.28: the weekly summary names the unit closest to sealed (from the digest's line).
  const nm = typeof r.context.closeToSealed === 'string' && r.context.closeToSealed ? r.context.closeToSealed.split(' | ')[0] : '';
  const t: Record<AiKind, string> = {
    card: he ? 'הזיהוי של מז׳ור ומינור יציב. בפעם הבאה: שורות II–V ב־E♭ וב־A♭ ב־⁦♩80⁩.' : 'Major and minor are steady now. Next time: ii–V lines in E♭ and A♭ at ♩80.',
    weekly: he ? `השבוע הזמן שלכם התייצב. הבלבול בין סקסטה לספטימה עדיין חוזר — שווה לתרגל את שתיהן זו לצד זו.${keysHe}${nm ? ` קרוב לחתימה: ${nm}.` : ''}` : `Your time steadied this week. The sixth/seventh mix-up still recurs — practice the two side by side.${keysEn}${nm ? ` Close to sealed: ${nm}.` : ''}`,
    explain: he ? 'הסבר לדוגמה (מצב סימולציה).' : 'A sample explanation (simulation mode).',
    hint: he ? 'הקשיבו לכיוון: האם הצליל השני עולה או יורד?' : 'Listen to the direction: does the second note go up or down?',
  };
  return { text: r.followups?.length ? (he ? 'תשובת המשך לדוגמה.' : 'A sample follow-up answer.') : t[kind] };
}

export async function askAi(kind: AiKind, r0: AiRequest): Promise<AiResult> {
  // PM §6.28 (owner M10): the AI gets levels, statuses, error tags and minutes — never a rating, the Ear Index, a star
  // "mastered" count or a tier (one gate for every request; the edge function strips the same keys again)
  const r: AiRequest = { ...r0, context: sanitizeAiContext(r0.context) };
  const key = JSON.stringify([kind, r]);
  const hit = memo.get(key);
  if (hit) return hit;
  if (sim()) {
    await new Promise((res) => setTimeout(res, 250));
    return scripted(kind, r);
  }
  const sb = supabase();
  if (!sb) return { error: 'unavailable' };
  const { data: sess } = await sb.auth.getSession();
  if (!sess.session) return { error: 'signin' };
  try {
    const { data, error } = await sb.functions.invoke('toneturn-ai', { body: { kind, ...r } });
    if (error) {
      let code = '';
      try {
        code = ((await (error as { context?: Response }).context?.json()) as { error?: string })?.error ?? '';
      } catch {
        /* no body */
      }
      return { error: code === 'signin' ? 'signin' : code === 'cap' ? 'cap' : 'unavailable' };
    }
    const out = data as { text?: string; cached?: boolean };
    if (!out?.text) return { error: 'unavailable' };
    const res = { text: out.text, cached: out.cached };
    memo.set(key, res);
    return res;
  } catch {
    return { error: 'unavailable' };
  }
}

export const aiErrorText = (e: AiError, lang: 'he' | 'en'): string =>
  lang === 'he'
    ? { signin: 'התחברו לחשבון כדי לקבל הסבר מורחב.', cap: 'הגעתם למכסת ההסברים להיום. מחר יש עוד.', unavailable: 'ההסבר לא זמין כרגע. נסו שוב עוד מעט.' }[e]
    : { signin: 'Sign in to get a fuller explanation.', cap: 'That’s today’s explanations. More tomorrow.', unavailable: 'Not available right now. Try again in a moment.' }[e];
