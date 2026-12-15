// SPEC-CROSS-MODULE-CREDIT §3, §4, §6: the summary model — never a 0-minute row, at most 4 rows + "+n more", done before
// partial, the Left order, the off-plan line only with a daily goal; strings in both languages keep every English name in
// its own isolate and no isolate holds a list.
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { addTake, creditDay, matchTake, type DayCreditDay, type DayPlan, type PlanBlock, type TakeFact } from '../src/engine/dayCredit';
import { CC, offNote, summaryOf, minText } from '../src/ui/crossCreditModel';
import { CrossCreditSummary, OffPlanNote } from '../src/ui/CrossCredit';
import { domainTopic } from '../src/ui/labels';

const T0 = Date.parse('2026-12-14T17:00:00Z');
const DB = 'scales:scale:1:RL:o2';
const blocks: PlanBlock[] = [
  { id: 'rep', target: { kind: 'improv', mode: 'repertoire', piece: 'lib:minuet' }, minutes: 10 },
  { id: 'keys', target: { kind: 'keys' }, minutes: 15, items: [DB] },
  { id: 'im', target: { kind: 'improv', mode: 'improv' }, minutes: 5 },
];
const plan: DayPlan = { course: 'keys', created: '2026-12-14T08:00:00Z', device: 'A', rev: 0, total: 30, blocks, cells: [], week: { root: 1, group: 'major' }, at: 0 };
const NAMES: Record<string, string> = { rep: 'Repertoire · Minuet in G', keys: 'Scales in D♭ major', im: 'Improvisation in D♭' };
function day(): DayCreditDay {
  let d: DayCreditDay = { log: {} };
  const add = (f: Partial<TakeFact>, n: number, t0: number) => {
    for (let i = 0; i < n; i++) {
      const x: TakeFact = { course: 'keys', module: 'drills-key', sitting: 's', activeMs: 60000, soundingMs: 50000, ...f };
      d = addTake(d, 'A', x, matchTake(plan, x), t0 + i * 60000);
    }
  };
  add({ module: 'piece', sitting: 'p', piece: 'lib:minuet' }, 10, T0);
  add({ sitting: 'k', item: DB }, 10, T0 + 3600000);
  add({ sitting: 'c', item: 'scales:scale:0:RL:o2' }, 6, T0 + 7200000);
  return d;
}
const opts = (goalSet = true) => ({ name: (id: string) => NAMES[id], goalSet, pieceName: () => 'Minuet in G' });

describe('the entry summary', () => {
  it('done first, then partial; never a 0-minute row; Left names the rest in order', () => {
    const s = summaryOf(plan, creditDay(plan, day().log), 'en', opts());
    expect(s.head).toBe('Already done today: 20 of 30 min');
    expect(s.rows.map((r) => [r.id, r.mark, r.min])).toEqual([
      ['rep', 'done', '10 min'],
      ['keys', 'part', '10 of 15 min'],
    ]);
    expect(s.rows.some((r) => /(^|[^\d])0 (min|of)/.test(r.min))).toBe(false);
    expect(s.rows[0].from).toBe('from the piece coach');
    expect(s.left).toEqual({ items: ['5 min scales in D♭ major', '5 min improvisation in D♭'], more: 0 });
    expect(s.continueMin).toBe(10);
  });
  it('the off-plan line only with a daily goal, and only for 1 min or more', () => {
    const p = creditDay(plan, day().log);
    expect(summaryOf(plan, p, 'en', opts(true)).off).toMatchObject({ min: '6 min', what: [{ n: 'C' }, ' major', ' scales'], target: [{ n: 'D♭' }, ' major'] });
    expect(summaryOf(plan, p, 'en', opts(false)).off).toBeNull();
    const short = { ...p, off: p.off.map((o) => ({ ...o, ms: 30000 })) };
    expect(summaryOf(plan, short, 'en', opts(true)).off).toBeNull();
  });
  it('at most 4 rows, then "+n more"; under a minute reads "under 1 min"', () => {
    const many: PlanBlock[] = Array.from({ length: 6 }, (_, k) => ({ id: `b${k}`, target: { kind: 'item', id: `fam${k}:x:0:RL` }, minutes: 5 }));
    const pl: DayPlan = { ...plan, blocks: many, total: 30 };
    let d: DayCreditDay = { log: {} };
    for (let k = 0; k < 6; k++) {
      const x: TakeFact = { course: 'keys', module: 'drills-key', sitting: `s${k}`, item: `fam${k}:x:0:RL`, activeMs: 120000, soundingMs: 100000 };
      d = addTake(d, 'A', x, matchTake(pl, x), T0 + k * 600000);
    }
    const s = summaryOf(pl, creditDay(pl, d.log), 'en', { ...opts(), name: (id) => id });
    expect(s.rows).toHaveLength(4);
    expect(s.more).toBe(2);
    // the workout screen (where "+2 more" leads) lists every row
    const full = summaryOf(pl, creditDay(pl, d.log), 'en', { ...opts(), name: (id) => id, full: true });
    expect(full.rows.map((r) => r.id)).toEqual(s.rows.map((r) => r.id).concat(full.rows.slice(4).map((r) => r.id)));
    expect(full.rows).toHaveLength(6);
    expect(full.more).toBe(0);
    expect(s.left!.items).toHaveLength(2);
    expect(s.left!.more).toBe(4);
    expect(minText(20000, 'en')).toBe(CC.en.under1);
    expect(minText(20000, 'he')).toBe('פחות מדקה');
  });
  it('the whole plan done from outside: "Today\'s plan is done", the modules, no Continue', () => {
    let d = day();
    for (let i = 0; i < 10; i++) {
      const x: TakeFact = { course: 'keys', module: 'improv', sitting: 'i', key: { root: 1, group: 'major' }, activeMs: 60000, soundingMs: 50000 };
      d = addTake(d, 'A', x, matchTake(plan, x), T0 + 9000000 + i * 60000);
      const y: TakeFact = { course: 'keys', module: 'drills-key', sitting: 'k2', item: DB, activeMs: 60000, soundingMs: 50000 };
      d = addTake(d, 'A', y, matchTake(plan, y), T0 + 9900000 + i * 60000);
    }
    const s = summaryOf(plan, creditDay(plan, d.log), 'en', opts());
    expect(s.allDone).toBe(true);
    expect(s.head).toBe("Today's plan is done: 30 min");
    expect(s.allFrom).toBe('from the piece coach, Drills and the improvisation studio');
    const html = renderToStaticMarkup(createElement(CrossCreditSummary, { sum: s, lang: 'en', title: "Today's workout", onContinue: () => {}, onPlus5: () => {} }));
    expect(html).not.toMatch(/data-cc-continue/);
    expect(html).toMatch(/data-cc-plus5/);
  });
});

describe('strings in both languages: bdi per name, no list inside an isolate, no zeros, a legend', () => {
  it('Hebrew summary and note', () => {
    const p = creditDay(plan, day().log);
    const s = summaryOf(plan, p, 'he', { ...opts(), name: (id) => ({ rep: 'רפרטואר · Minuet in G', keys: 'סולמות ב־D♭ מז׳ור', im: 'אלתור ב־D♭' })[id]! });
    const html = renderToStaticMarkup(createElement(CrossCreditSummary, { sum: s, lang: 'he', title: 'האימון של היום', onContinue: () => {} }));
    for (const iso of html.match(/<bdi[^>]*>[^<]*<\/bdi>/g) ?? []) expect(iso, iso).not.toMatch(/[,،]| ו| and /);
    expect(html).toMatch(/<bdi dir="ltr">D♭<\/bdi>/);
    expect(html).toMatch(/<bdi dir="ltr">C<\/bdi>/);
    expect(html).toMatch(/data-cc-legend/);
    expect(html).not.toMatch(/>0 דק׳|\b0 מתוך/);
    expect(html).toContain('נשאר:');
    const note = renderToStaticMarkup(createElement(OffPlanNote, { lines: p.off, lang: 'he', pieceName: () => 'x' }));
    expect(note).toContain('<span>סולמות </span><bdi dir="ltr">C</bdi><span> מז׳ור</span>');
    expect(note).toContain('התוכנית של היום ב־');
    expect(note).toMatch(/xc-legend/);
  });
  it('the area note names each area as a practice topic in the page\'s language, separators outside (no raw id, no list in an isolate)', () => {
    const n = offNote({ reason: 'area', planTarget: { kind: 'areas', areas: ['pitch', 'time'] }, ms: 120000, f: { course: 'ear', module: 'ear', area: 'memory' } }, 'he', (id) => id);
    expect(n.line).toEqual([domainTopic('memory', 'he'), ' נשמר. ', 'התוכנית של היום: ', domainTopic('pitch', 'he'), ', ', domainTopic('time', 'he'), '.']);
    expect(n.line.some((p) => typeof p !== 'string')).toBe(false);
    const e = offNote({ reason: 'area', planTarget: { kind: 'areas', areas: ['pitch', 'time'] }, ms: 120000, f: { course: 'ear', module: 'ear', area: 'memory', item: 'review' } }, 'en', (id) => id);
    expect(e.line.join('')).toBe('Melodic memory saved. Today\'s plan covers Intervals and chords, Rhythm and tempo.');
    const en = offNote({ reason: 'key', planTarget: { kind: 'key', root: 1, group: 'major' }, ms: 120000, f: { course: 'keys', module: 'drills-key', item: 'scales:scale:0:RL:o2' } }, 'en', (id) => id);
    const text = (ps: typeof en.line) => ps.map((p) => (typeof p === 'string' ? p : p.n)).join('');
    expect(text(en.line)).toBe("C major scales saved to your progress. Today's plan is in D♭ major.");
    expect(text(en.why!)).toBe("Today's plan rotates keys so every key gets its turn. Your C major time still counts toward your minutes, your streak and C major itself.");
    expect(text(en.go!)).toBe('Go to D♭ major');
  });
});
