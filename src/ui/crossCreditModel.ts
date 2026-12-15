// SPEC-CROSS-MODULE-CREDIT §3, §4, §6: the workout's entry summary and the off-plan note as data (pure; tested). Every
// English name (a key, a piece, an area) is its own part, so the screen isolates each one and no isolate holds a list.
// No zero ever shows: a block with no credit is never a row (only the Left line names it); under a minute reads
// "under 1 min".

import { keyName } from '../engine/drills/generate';
import { domainTopic } from './labels';
import { itemKey, type DayPlan, type DayProgress, type OffLine, type PlanTarget, type TakeModule } from '../engine/dayCredit';

export type Lang = 'en' | 'he';
/** A line as parts: plain text, or a name to isolate (`n`). */
export type Part = string | { n: string };
export type Mark = 'done' | 'part' | 'todo' | 'off';

export const CC = {
  en: { head: 'Already done today:', of: '{c} of {t} min', min: '{m} min', done: 'done', from: 'from {module}', left: 'Left:', then: ', then ', more: '+{n} more', under1: 'under 1 min', all: "Today's plan is done: {t} min", allFrom: 'from {modules}', also: 'Also played: ', alsoTail: ' · not counted in today\'s plan (today is ', why: "Today's plan rotates keys so every key gets its turn. Your {what} time still counts toward your minutes, your streak and {what} itself.", whyBtn: 'Why?', go: 'Go to ', lgDone: 'done', lgPart: 'partly done', lgTodo: 'still to do', lgOff: 'off the plan', cont: 'Continue · {m} min', more5: 'Keep going? +5 min', extra: '{name}: {m} min, {x} beyond the plan. The extra counts toward your minutes.', and: ' and ', comma: ', ', major: 'major', minor: 'minor', saved: ' saved to your progress. ', savedShort: ' saved. ', planIn: "Today's plan is in ", pieceIs: "Today's piece is ", levelIs: "Today's plan has level ", areasAre: "Today's plan covers ", offMark: "off the plan: saved, not counted in today's plan", marks: 'Marks:' },
  he: { head: 'כבר נעשה היום:', of: '{c} מתוך {t} דק׳', min: '{m} דק׳', done: 'הושלם', from: 'מ{module}', left: 'נשאר:', then: ', ואחר כך ', more: 'עוד {n}', under1: 'פחות מדקה', all: 'התוכנית של היום הושלמה: {t} דק׳', allFrom: 'מ{modules}', also: 'נוגן גם: ', alsoTail: ' · לא נספר בתוכנית של היום (היום: ', why: 'התוכנית של היום מחליפה סולמות כדי שכל סולם יקבל תור. הזמן ב־{what} עדיין נספר בדקות, ברצף וב־{what} עצמו.', whyBtn: 'למה?', go: 'ל־', lgDone: 'הושלם', lgPart: 'הושלם בחלקו', lgTodo: 'עוד לא', lgOff: 'מחוץ לתוכנית', cont: 'להמשיך · {m} דק׳', more5: 'להמשיך? עוד 5 דק׳', extra: '{name}: {m} דק׳, {x} מעבר לתוכנית. התוספת נספרת בדקות.', and: ' ו', comma: ', ', major: 'מז׳ור', minor: 'מינור', saved: ' נשמרו בהתקדמות. ', savedShort: ' נשמר. ', planIn: 'התוכנית של היום ב־', pieceIs: 'היצירה של היום: ', levelIs: 'בתוכנית של היום רמה ', areasAre: 'התוכנית של היום: ', offMark: 'מחוץ לתוכנית: נשמר, לא נספר בתוכנית של היום', marks: 'סימנים:' },
} as const;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_m, k: string) => String(v[k] ?? ''));

const MODULE: Record<TakeModule, { en: string; he: string }> = {
  'drills-key': { en: 'Drills', he: 'תרגילים' },
  'drills-topic': { en: 'Drills', he: 'תרגילים' },
  workout: { en: 'the workout', he: 'האימון' },
  piece: { en: 'the piece coach', he: 'מאמן היצירות' },
  licks: { en: 'Licks', he: 'ליקים' },
  ear: { en: 'Ear', he: 'שמיעה' },
  reading: { en: 'Reading', he: 'קריאה' },
  voice: { en: 'the voice trainer', he: 'מאמן הקול' },
  game: { en: 'Games', he: 'משחקים' },
  improv: { en: 'the improvisation studio', he: 'סטודיו האלתור' },
  path: { en: 'the path', he: 'המסלול' },
  teacher: { en: 'your teacher\'s work', he: 'משימות המורה' },
};
export const moduleName = (m: TakeModule, lang: Lang): string => MODULE[m][lang];

/** Minutes for the screen: never 0 ("under 1 min"). */
export const minText = (ms: number, lang: Lang): string => (ms < 60000 ? CC[lang].under1 : fill(CC[lang].min, { m: Math.round(ms / 60000) }));

/** A key as parts: the letter isolated, the quality in the page's language. */
export const keyParts = (root: number, group: 'major' | 'minor', lang: Lang): Part[] => [{ n: keyName(root, group === 'minor').replace(/m$/, '') }, ` ${group === 'minor' ? CC[lang].minor : CC[lang].major}`];

const FAMILY: Record<string, { en: string; he: string }> = {
  scales: { en: 'scales', he: 'סולמות' },
  arpeggios: { en: 'arpeggios', he: 'ארפג׳יו' },
  chords: { en: 'chords', he: 'אקורדים' },
  triads: { en: 'triads', he: 'משולשים' },
  cadences: { en: 'cadences', he: 'קדנצות' },
};

/** What was played, as parts ("C major scales" / "סולמות C מז׳ור"). */
export function whatParts(o: OffLine, lang: Lang, pieceName: (id: string) => string): Part[] {
  const f = o.f;
  // an Ear lesson's item is a lesson id (the review session), never a drill with a key
  if (f.item && f.module !== 'ear' && f.module !== 'path' && f.module !== 'reading') {
    const k = itemKey(f.item);
    const fam = FAMILY[f.item.split(':')[0]]?.[lang] ?? f.item.split(':')[0];
    if (k) return lang === 'he' ? [`${fam} `, ...keyParts(k.root, k.group, lang)] : [...keyParts(k.root, k.group, lang), ` ${fam}`];
    return [fam];
  }
  if (f.piece) return [{ n: pieceName(f.piece) }];
  if (f.key) return keyParts(f.key.root, f.key.group, lang);
  // areas read as practice topics in the page's language (labels.ts DOMAIN_TOPIC: never a raw id)
  if (f.area) return [domainTopic(f.area, lang)];
  if (f.family) return [f.family, ...(f.level ? [` ${f.level}`] : [])];
  return [];
}
/** The plan's side, as parts. Areas: each name its own isolate, the separators outside. */
export function targetParts(t: PlanTarget, lang: Lang, pieceName: (id: string) => string): Part[] {
  if (t.kind === 'key') return keyParts(t.root, t.group, lang);
  if (t.kind === 'piece') return [{ n: pieceName(t.piece) }];
  if (t.kind === 'level') return [t.level];
  // a topic name may hold "and" itself ("Rhythm and tempo"), so the names are joined by commas only
  if (t.kind === 'areas') return t.areas.flatMap((a, i): Part[] => [...(i ? [CC[lang].comma] : []), domainTopic(a, lang)]);
  return [];
}

/** §4: the one-line note (EXIT debrief): "C major scales saved to your progress. Today's plan is in D♭ major." */
export function offNote(o: OffLine, lang: Lang, pieceName: (id: string) => string): { line: Part[]; why: Part[] | null; go: Part[] | null } {
  const tx = CC[lang];
  const what = whatParts(o, lang, pieceName);
  const tgt = targetParts(o.planTarget, lang, pieceName);
  const lead = o.reason === 'key' ? tx.planIn : o.reason === 'piece' ? tx.pieceIs : o.reason === 'exercise' ? tx.levelIs : tx.areasAre;
  const line: Part[] = [...what, o.reason === 'key' && o.f.item ? tx.saved : tx.savedShort, lead, ...tgt, '.'];
  // the reason line names the key alone ("Your C major time"), as the mockup does
  const k = o.f.item ? itemKey(o.f.item) : o.f.key ?? null;
  const whyWhat = k ? keyParts(k.root, k.group, lang) : what;
  const whatText = what.map((p) => (typeof p === 'string' ? p : p.n)).join('').trim();
  const why: Part[] | null = o.reason === 'key' ? tx.why.split('{what}').flatMap((seg, i): Part[] => (i ? [...whyWhat, seg] : [seg])) : null;
  return { line, why: whatText ? why : null, go: o.planTarget.kind === 'key' || o.planTarget.kind === 'piece' ? [tx.go, ...tgt] : null };
}

export interface SummaryRow {
  id: string;
  mark: Mark;
  /** The block's name (the caller's blockLabel). */
  name: string;
  from: string | null;
  /** "10 min" with "done" under it, or "10 of 15 min". */
  min: string;
  done: boolean;
}
export interface Summary {
  /** "Already done today: 20 of 30 min" (null under 1 min: no summary). */
  head: string | null;
  allDone: boolean;
  allFrom: string | null;
  rows: SummaryRow[];
  more: number;
  /** The bar: per block, done / part / todo with its planned share. */
  bar: { mark: Mark; share: number }[];
  /** "Left: 5 min scales, then 5 min improvisation in D♭": at most 2 names, then +n more. */
  left: { items: string[]; more: number } | null;
  /** The off-plan line (≥ 1 min in total, a daily goal set). */
  off: { what: Part[]; min: string; target: Part[] } | null;
  extra: string | null;
  continueMin: number;
}

/**
 * §3: the entry summary. `name` gives a block's label (Workout.tsx blockLabel); `goalSet`: a daily length is set (the
 * off-plan line's audience, Q3).
 */
export function summaryOf(plan: DayPlan, p: DayProgress, lang: Lang, o: { name: (id: string) => string; goalSet: boolean; pieceName: (id: string) => string; /** The workout screen: every done and partial row (the card folds past 4 into "+n more", which opens it). */ full?: boolean }): Summary {
  const tx = CC[lang];
  const byId = new Map(p.blocks.map((b) => [b.id, b]));
  const credited = p.blocks.filter((b) => b.credited > 0);
  const order = [...credited.filter((b) => b.state === 'done'), ...credited.filter((b) => b.state === 'part')];
  const rows: SummaryRow[] = order.map((b) => {
    const from = b.from.filter((m) => m !== 'workout');
    const fromText = from.length ? fill(tx.from, { module: from.map((m) => moduleName(m, lang)).join(lang === 'he' ? ' ומ' : ' and ') }) : null;
    const shown = b.state === 'done' ? Math.max(b.credited, b.credited + b.surplus) : b.credited;
    return { id: b.id, mark: b.state === 'done' ? 'done' : 'part', name: o.name(b.id), from: fromText, min: b.state === 'done' ? minText(shown, lang) : b.credited < 60000 ? tx.under1 : fill(tx.of, { c: Math.round(b.credited / 60000), t: Math.round(b.b / 60000) }), done: b.state === 'done' };
  });
  const leftBlocks = plan.blocks.map((b) => byId.get(b.id)!).filter((b) => b && b.state !== 'done');
  const leftOrder = [...leftBlocks.filter((b) => b.state === 'part'), ...leftBlocks.filter((b) => b.state === 'todo')];
  const leftItems = leftOrder.map((b) => `${fill(tx.min, { m: Math.max(1, Math.round((b.b - b.credited) / 60000)) })} ${o.name(b.id).replace(/^./, (c) => (lang === 'en' ? c.toLowerCase() : c))}`);
  const allDone = p.blocks.length > 0 && leftBlocks.length === 0;
  const offMs = p.off.reduce((a, x) => a + x.ms, 0);
  const off0 = p.off.slice().sort((a, b) => b.ms - a.ms)[0];
  const over = credited.filter((b) => b.surplus >= 60000).sort((a, b) => b.surplus - a.surplus)[0];
  const modules = [...new Set(credited.flatMap((b) => b.from.filter((m) => m !== 'workout')))].map((m) => moduleName(m, lang));
  const joinList = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(tx.comma)}${lang === 'he' ? ' ו' : tx.and}${xs[xs.length - 1]}`);
  return {
    head: p.credited >= 60000 ? (allDone ? fill(tx.all, { t: Math.round(p.total / 60000) }) : `${tx.head} ${fill(tx.of, { c: Math.round(p.credited / 60000), t: Math.round(p.total / 60000) })}`) : null,
    allDone,
    allFrom: allDone && modules.length ? fill(tx.allFrom, { modules: joinList(modules) }) : null,
    rows: o.full ? rows : rows.slice(0, 4),
    more: o.full ? 0 : Math.max(0, rows.length - 4),
    bar: plan.blocks.map((b) => ({ mark: byId.get(b.id)!.state, share: b.minutes })),
    left: leftItems.length ? { items: leftItems.slice(0, 2), more: Math.max(0, leftItems.length - 2) } : null,
    off: o.goalSet && offMs >= 60000 && off0 ? { what: whatParts(off0, lang, o.pieceName), min: minText(off0.ms, lang), target: targetParts(off0.planTarget, lang, o.pieceName) } : null,
    extra: over ? fill(tx.extra, { name: o.name(over.id), m: Math.round((over.credited + over.surplus) / 60000), x: Math.round(over.surplus / 60000) }) : null,
    continueMin: Math.max(1, Math.round(leftBlocks.reduce((a, b) => a + (b.b - b.credited), 0) / 60000)),
  };
}
