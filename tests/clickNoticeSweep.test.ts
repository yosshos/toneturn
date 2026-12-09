// Owner 2026-12-09 (one time engine): every timed activity takes its count-in and click from one place, the click plan
// (drills/timeline.ts), and the rules are enforced there, not per screen:
//   1. the count-in length is the engine's (a counted beat slower than 1 s → 2 bars), for every drill of every family;
//   2. a take whose click doesn't cover every counted beat carries a one-line notice (clickNotice), shown before the take;
//   3. a clean take through the silence of such a click credits the Time area's inner clock (timing/gap).
// A principle sweep over every activity kind that builds a click plan, plus a source guard.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { clickIsFull, clickNotice, clickPlan, countInBarsFor, hasTimeline, inSilence, innerClockHeld, type ClickMode } from '../src/engine/drills/timeline';
import { thinLadder, thinnable, withThin } from '../src/engine/drills/coach';
import { drillEvents } from '../src/engine/drills/events';
import { LICKS, LICK_KEYS, lickDrill } from '../src/engine/licks';
import { phraseDrill } from '../src/engine/encore/phrase';
import { timeLockRound, DYN_NAMES } from '../src/engine/drumGames';
import { parseMusicXml } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { TOPIC_GEN } from '../src/engine/topicKit';
import type { Drill, NoteResult, TakeMetrics } from '../src/engine/drills/types';
import type { DrillSettings } from '../src/engine/drills/types';

type Inst = NonNullable<DrillSettings['instrument']>;
const INSTS: Inst[] = ['piano', 'guitar', 'bass', 'drums', 'voice'] as Inst[];

/** Every family's drills: each level, each spec, the first key (the click does not depend on the key). */
function catalogDrills(): { site: string; d: Drill }[] {
  const out: { site: string; d: Drill }[] = [];
  const seen = new Set<string>();
  for (const inst of INSTS)
    for (const f of families(inst))
      for (const lv of f.levels)
        lv.specs.forEach((_, k) => {
          let d: Drill | undefined;
          try {
            d = specDrills(lv, k, 'fifths-up')[0];
          } catch {
            d = undefined;
          }
          if (!d || seen.has(d.itemId)) return;
          seen.add(d.itemId);
          out.push({ site: `${inst}:${f.id}:${lv.id ?? lv.level}:${k}`, d });
        });
  return out;
}

const CATALOG = catalogDrills();

/** Every activity kind that builds a click plan: catalog drills (drills hub, key session, by topic, workout, path, level
 *  test steps — all serve these items), the key coach's thinned clicks, licks, Encore phrases, piece chunks, drum games. */
function allTakes(): { site: string; d: Drill }[] {
  const out = [...CATALOG];
  // the key coach thins the click at the target (coach.ts withThin), both ladders
  for (const { site, d } of CATALOG.filter((x) => thinnable(x.d)).slice(0, 60))
    for (const jazz of [false, true]) for (const k of thinLadder(jazz ? { lv: 0, run: 0, jazz: true } : undefined)) out.push({ site: `${site}+thin:${k}`, d: withThin(d, k) });
  for (const l of LICKS.slice(0, 40)) {
    out.push({ site: `lick:${l.id}`, d: lickDrill(l, LICK_KEYS[0]) });
    out.push({ site: `encore:${l.id}`, d: phraseDrill(l, 0) });
  }
  for (const f of ['behr-in-may', 'minuet-g-anh114']) {
    const p = parseMusicXml(fs.readFileSync(`src/content/library/${f}.musicxml`, 'utf8'));
    out.push({ site: `piece:${f}`, d: chunkDrill(p, `lib:${f}`, 0, Math.min(3, p.bars.length - 1), 50) });
  }
  for (const tier of DYN_NAMES) for (let r = 0; r < 5; r++) out.push({ site: `game:time-lock:${tier}:${r}`, d: timeLockRound(tier, r, 7).drill });
  return out;
}

describe('one time engine: the click plan', () => {
  const takes = allTakes();
  it('sweeps a real breadth of activities', () => {
    expect(CATALOG.length).toBeGreaterThan(500);
    expect(takes.filter((t) => !clickIsFull(t.d)).length).toBeGreaterThan(50);
  });

  it('every take: the click covers every counted beat, or the take carries a one-line notice', () => {
    const bad: string[] = [];
    for (const { site, d } of takes) {
      if (d.untimed) continue;
      for (const bpm of [d.startBpm || 80, 50]) {
        let act, full;
        try {
          act = clickPlan(d, bpm);
          full = clickPlan({ ...d, click: undefined, gap: undefined }, bpm);
        } catch {
          continue; // a drill the grid can't hold is another test's business
        }
        const missing = full.clicks.some((c, i) => i >= full.countIn && !c.silent && act.clicks[i]?.silent);
        const notice = clickNotice(d);
        if (missing && !notice) bad.push(`${site} ♩${bpm} click=${d.click} gap=${d.gap}`);
        if (notice) {
          for (const l of ['en', 'he'] as const) {
            const s = notice[l];
            if (!s || s.length > 60 || /\n|undefined|NaN/.test(s)) bad.push(`${site} notice ${l}: "${s}"`);
          }
          if (!/click/i.test(notice.en) || !/קליק/.test(notice.he)) bad.push(`${site} notice does not name the click: ${notice.en} / ${notice.he}`);
        }
        // the engine says "full" only when nothing is left out
        if (clickIsFull(d) && missing) bad.push(`${site} ♩${bpm}: clickIsFull but beats are silent`);
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
  }, 240_000);

  it('every non-full click mode has its notice (the record is exhaustive), gap ratios included', () => {
    const modes: ClickMode[] = ['13', '24', 'and', 'one', 'fade', 'gap'];
    const base = CATALOG.find((x) => thinnable(x.d))!.d;
    for (const m of modes)
      for (const gap of [undefined, [1, 1], [2, 2], [1, 3], [2, 4]] as ([number, number] | undefined)[]) {
        const d = { ...base, click: m, ...(gap ? { gap } : {}) } as Drill;
        if (clickIsFull(d)) {
          expect(m === 'gap' && !gap, `${m} ${gap}`).toBe(true);
          continue;
        }
        const n = clickNotice(d)!;
        expect(n.en.length, `${m} ${gap}`).toBeGreaterThan(5);
        expect(n.he.length, `${m} ${gap}`).toBeGreaterThan(5);
      }
    // a family's own line wins
    expect(clickNotice({ ...base, click: '24', clickNotice: { en: 'X click', he: 'X קליק' } })?.en).toBe('X click');
  });

  it('every take: the count-in length is the engine rule (a counted beat slower than 1 s → 2 bars)', () => {
    const bad: string[] = [];
    for (const { site, d } of takes) {
      if (d.untimed || hasTimeline(d)) continue; // timeline drills: pickups keep their own count (progEngine / piece tests)
      for (const bpm of [40, 59, 60, 61, 100]) {
        const beatS = (60 / bpm) * (d.groups?.[0] ?? 1);
        const want = d.meter * countInBarsFor(beatS);
        const got = clickPlan(d, bpm).countIn;
        if (got !== want) bad.push(`${site} ♩${bpm}: ${got} ≠ ${want}`);
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
    expect(countInBarsFor(1)).toBe(1);
    expect(countInBarsFor(60 / 59)).toBe(2);
  });

  it('lessons: a tap item whose click thins or stops says so in its prompt (shown before the take)', () => {
    const bad: string[] = [];
    let thinned = 0;
    for (const [id, t] of Object.entries(TOPIC_GEN))
      for (let lv = 1; lv <= t.levels.length; lv++)
        for (const seed of [1, 2]) {
          let q: unknown;
          try {
            q = t.gen(seed, lv, `${id}:${lv}:${seed}`);
          } catch {
            continue;
          }
          const r = q as { kind?: string; clicks?: { kind: string }; silentAfterBars?: number; prompt?: { en: string; he: string } };
          if (r.kind !== 'rhythm-read') continue;
          const thin = (r.clicks && r.clicks.kind !== 'beats' && r.clicks.kind !== 'modulate') || r.silentAfterBars !== undefined;
          if (!thin) continue;
          thinned++;
          const p = r.prompt;
          if (!p || !/click|silen/i.test(p.en) || !/קליק|שקט|בלי/.test(p.he)) bad.push(`${id} L${lv}: ${p?.en}`);
        }
    expect(thinned).toBeGreaterThan(5);
    expect(bad).toEqual([]);
  });
});

describe('one time engine: inner-clock credit', () => {
  const take = (d: Drill, ok: (r: NoteResult) => boolean, verdict: TakeMetrics['verdict'] = 'clean'): TakeMetrics =>
    ({ verdict, bpm: d.startBpm, nps: 2, accuracy: 1, perNote: d.notes.map((n) => { const r = { exp: n, played: { pitch: n.pitch, on: 0, vel: 64 }, dev: 0, ok: true } as unknown as NoteResult; return { ...r, ok: ok(r) }; }) }) as unknown as TakeMetrics;
  const base = CATALOG.find((x) => thinnable(x.d) && x.d.notes.length >= 16 && x.d.beats >= 8)!.d;

  it('a clean take through the silence of a thinned click credits timing/gap; a full click or a miss in the silence does not', () => {
    for (const k of ['13', '24', 'one', 'gap'] as const) {
      const d = withThin(base, k);
      const silent = inSilence(d, d.startBpm);
      expect(d.notes.some((n) => silent(n.beat)), k).toBe(true);
      expect(innerClockHeld(d, take(d, () => true)), k).toBe(true);
      const ev = drillEvents(d, take(d, () => true), '2026-12-09T10:00:00Z', 's', 0)[0];
      expect(ev.tags?.some((t) => t.sub === 'timing/gap'), k).toBe(true);
      expect(Math.round(ev.tags!.reduce((a, t) => a + t.w, 0) * 10) / 10, k).toBe(1);
      // a note missed in the silence: no inner-clock credit
      expect(innerClockHeld(d, take(d, (r) => !silent(r.exp.beat))), k).toBe(false);
      expect(innerClockHeld(d, take(d, () => true, 'almost')), k).toBe(false);
    }
    expect(innerClockHeld(base, take(base, () => true))).toBe(false);
    expect(drillEvents(base, take(base, () => true), '2026-12-09T10:00:00Z', 's', 0)[0].tags?.some((t) => t.sub === 'timing/gap') ?? false).toBe(false);
  });

  it('the drums gap drills keep their own timing/gap tag (no double credit)', () => {
    const gapDrill = CATALOG.find((x) => x.d.spec.family === 'd-time' && x.d.click === 'gap' && x.d.gap)?.d;
    expect(gapDrill).toBeTruthy();
    const ev = drillEvents(gapDrill!, take(gapDrill!, () => true), '2026-12-09T10:00:00Z', 's', 0)[0];
    expect(ev.tags!.filter((t) => t.sub === 'timing/gap').length).toBe(1);
  });
});

describe('one time engine: source guard', () => {
  const files = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [path.join(dir, e.name)] : []));
  const SRC = files('src').map((f) => f.replace(/\\/g, '/'));
  const ENGINE = 'src/engine/drills/timeline.ts';

  it('no count-in length outside the click engine: no countInBars, withCountIn or per-screen slow-count constant', () => {
    const bad: string[] = [];
    for (const f of SRC) {
      if (f === ENGINE) continue;
      const s = fs.readFileSync(f, 'utf8');
      s.split('\n').forEach((line, i) => {
        if (/\bcountInBars\b|\bwithCountIn\b|\bSLOW_COUNT_BPM\b/.test(line)) bad.push(`${f}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it('the drill-take modules read the count-in from the click plan (never a bar of `meter` of their own)', () => {
    const TAKE = SRC.filter((f) => /^src\/engine\/(drills|piece|encore)\/|^src\/engine\/licks\.ts$|^src\/ui\/(DrillTake|Pieces|Drills|LickTrainer|takeClock)\.tsx?$|^src\/ui\/encore\//.test(f) && f !== ENGINE);
    const bad: string[] = [];
    for (const f of TAKE) {
      const s = fs.readFileSync(f, 'utf8');
      s.split('\n').forEach((line, i) => {
        if (/\bcountIn\w*\s*[:=](?!=)[^,;]*\bmeter\b/.test(line) && !/clickPlan\(/.test(line)) bad.push(`${f}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(bad).toEqual([]);
  });
});
