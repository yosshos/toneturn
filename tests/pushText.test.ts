// Zoom-out D #4 (2026-12-01): the push text in the app's eight translated languages (supabase/functions/_shared/pushText.ts)
// — complete, fill-ins intact, plan-framed (no loss words, no emoji) — and the social / class builders using it.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PUSH_EN, PUSH_LANGS, PUSH_TEXT, pushLang, pushTextOf, type PushKey } from '../supabase/functions/_shared/pushText';
import { socialMessage, planSocialPush } from '../supabase/functions/_shared/socialPush';
import { planDueReminder, studentMessage, teacherMessage } from '../supabase/functions/_shared/classPush';

const fills = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');

describe('push text: ten languages', () => {
  it('the eight table languages are the app locales beside he / en', () => {
    expect([...PUSH_LANGS]).toEqual(['en', 'he', 'es', 'pt', 'fr', 'de', 'it', 'ja', 'ko', 'zh']);
    const app = readFileSync('src/i18n/locales.ts', 'utf8');
    for (const l of Object.keys(PUSH_TEXT)) expect(app).toContain(`'${l}'`);
    expect(pushLang('ja')).toBe('ja');
    expect(pushLang('ru')).toBe('en');
    expect(pushLang(null)).toBe('en');
    expect(pushTextOf('en')).toBeUndefined();
    expect(pushTextOf('he')).toBeUndefined();
  });
  it('every key in every language, with the same fill-ins, no Hebrew, no emoji', () => {
    for (const [lang, t] of Object.entries(PUSH_TEXT))
      for (const k of Object.keys(PUSH_EN) as PushKey[]) {
        const v = t[k];
        expect(v, `${lang}.${k}`).toBeTruthy();
        expect(fills(v), `${lang}.${k}`).toBe(fills(PUSH_EN[k]));
        expect(v).not.toMatch(/[֐-׿]/);
        expect(v).not.toMatch(/\p{Extended_Pictographic}/u);
      }
  });
  it('plan-framed: no loss framing in the English source', () => {
    for (const v of Object.values(PUSH_EN)) expect(v).not.toMatch(/\b(lose|lost|losing|break|broken|miss|don't let)\b/i);
  });
});

describe('the builders in a translated language', () => {
  const es = pushTextOf('es');
  const at = '2026-12-01T08:00:00Z';
  it('the merged social push', () => {
    const m = socialMessage([{ id: 1, kind: 'duel_new', data: { from: 'Ana' }, at }, { id: 2, kind: 'cheer', data: { from: 'Luis' }, at }], 'en', es);
    expect(m.title).toBe('Ana te retó a un duelo');
    expect(m.body).toBe('Luis te aplaudió');
    const p = planSocialPush({ items: [{ id: 1, kind: 'nudge', data: { from: 'Ana' }, at }], now: new Date('2026-12-01T12:00:00Z'), tz: 'UTC', lang: 'en', text: es });
    expect(p.send && p.title).toBe('Ana te anima a practicar');
    // he / en untouched without a text function
    expect(socialMessage([{ id: 1, kind: 'nudge', data: { from: 'Ana' }, at }], 'en').title).toBe('Ana nudged you');
  });
  it('class pushes: student, teacher digest, due reminder', () => {
    const it1 = { id: 1, role: 'student' as const, kind: 'assign' as const, class: 'c', akind: 'drill', ref: 'drill:x@7/10', due: '2026-12-02', at };
    expect(studentMessage([it1], '2026-12-01', 'en', true, es)).toEqual({ title: 'Una tarea nueva de tu profesor', body: 'Ejercicio de técnica · en G · 10 min · para mañana' });
    expect(studentMessage([it1], '2026-12-01', 'en', false, es).title).toBe('Novedades de tu profesor');
    expect(teacherMessage([{ id: 1, role: 'teacher', kind: 'submission', student: 's1', assignment: 'a', ungraded: true, at } as never], 'en', pushTextOf('de')).body).toBe('1 Abgabe von 1 Schüler · 1 anzusehen');
    const due = planDueReminder({ items: [{ assignment: 'a' }], now: new Date(at), lang: 'en', text: pushTextOf('ja'), today: '2026-12-01', streak: 3 });
    expect(due?.title).toBe('先生の課題が明日までです');
    expect(due?.body).toContain('3日連続');
  });
});
