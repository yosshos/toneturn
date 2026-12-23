// Owner 2026-12-22 (the piano audits): a take's score on a wide screen — its size (lookLayout takeLayout), its room
// (ui/pageRoom.ts), and the writing of its high and low stretches (engine/notation/ledgerRelief.ts). The screens
// themselves: e2e/wideScore.spec.ts.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { emptyShare, PAGE_ROW, TAKE_CAP_GAP, TAKE_COMFY_GAP, TAKE_EMPTY_MAX, TAKE_FLOOR_GAP, TAKE_MAX_K, TAKE_PART_GAP, takeBarUnits, takeHeadUnits, takeLayout } from '../src/ui/lookLayout';
import { heldRoom, NO_ROOM, settleRoom, settleScale, type HeldRoom, type PageRoom, type PartScale } from '../src/ui/pageRoom';
import { LEDGER_MAX, ledgersOf, relieveLedgers } from '../src/engine/notation/ledgerRelief';
import { families, specDrills } from '../src/engine/drills/plan';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { drawnAs, hidesMusic, searchPlan, systemsFor, tightOf, type Measures } from '../src/ui/ScoreView';
import { layoutPiece } from '../src/engine/piece/layout';

const src = (p: string) => readFileSync(p, 'utf8');
const one = (o: Partial<Parameters<typeof takeLayout>[0]> = {}) => takeLayout({ bars: 8, barU: takeBarUnits(4), headU: takeHeadUnits(0), sysU: () => 95, boxW: 930, boxH: 600, next: true, ...o });
const gap = (p: { scale: number }) => p.scale * 10;

describe('takeLayout: a take on a wide screen', () => {
  it('a first melody (8 bars, quarters) at 1280 × 800: all of it, readable from the keyboard', () => {
    for (const boxH of [360, 600]) {
      const p = one({ boxH });
      expect(p.paged).toBe(false);
      expect(gap(p)).toBeGreaterThanOrEqual(TAKE_COMFY_GAP);
    }
  });
  it('fits its box, never past the cap, whole systems', () => {
    for (const bars of [1, 2, 4, 5, 8, 16, 48])
      for (const onsets of [1, 4, 8, 16])
        for (const sysU of [95, 190, 260])
          for (const boxH of [300, 420, 620])
            for (const next of [true, false]) {
              const barU = takeBarUnits(onsets);
              const p = takeLayout({ bars, barU, headU: 96, sysU: () => sysU, boxW: 930, boxH, next });
              expect(gap(p)).toBeLessThanOrEqual(TAKE_CAP_GAP + 1e-6);
              expect(p.w).toBeLessThanOrEqual(930);
              expect(p.shown * sysU * p.scale).toBeLessThanOrEqual(boxH + 1);
              expect(p.lines).toBe(Math.ceil(bars / p.k));
              expect(p.paged).toBe(p.shown < p.lines);
            }
  });
  it('while a take runs the next system is in view wherever two fit at a legible size', () => {
    for (const bars of [4, 8, 16, 48])
      for (const onsets of [4, 8, 16]) {
        const p = takeLayout({ bars, barU: takeBarUnits(onsets), headU: 96, sysU: () => 210, boxW: 930, boxH: 620, next: true });
        expect(p.shown, `${bars} bars, ${onsets} onsets`).toBeGreaterThanOrEqual(Math.min(2, p.lines));
      }
  });
  // Czerny op. 599 no. 89 on a 1280 × 720 screen (owner 2026-12-22): 2/4, eight notes a bar, one sharp, tall systems
  const czerny = (o: Partial<Parameters<typeof takeLayout>[0]> = {}) => takeLayout({ bars: 24, barU: takeBarUnits(8), headU: takeHeadUnits(1), sysU: () => 306, boxW: 1220, boxH: 570, next: true, pageRow: 0, part: { from: 0, to: 3 }, ...o });
  const inView = (p: ReturnType<typeof takeLayout>, part: { from: number; to: number }) => Math.floor((part.to + (p.pad ?? 0)) / p.k) - Math.floor((part.from + (p.pad ?? 0)) / p.k) + 1 <= p.shown;
  it('the whole part in view beats a bigger staff, down to the part floor: bars 1–4 on one line, the full width', () => {
    for (const part of [{ from: 0, to: 3 }, { from: 8, to: 11 }]) {
      const p = czerny({ part });
      expect(p.k).toBe(4);
      expect(inView(p, part)).toBe(true);
      expect(gap(p)).toBeGreaterThanOrEqual(TAKE_PART_GAP);
      expect(p.w / 1220).toBeGreaterThan(0.97);
    }
    // (without the part, the old rule: three bigger bars)
    expect(czerny({ part: undefined }).k).toBeLessThan(5);
  });
  it('a line begins where the part does: any four bars stand on one line, wherever they are in the piece', () => {
    for (let from = 0; from < 21; from++)
      for (const boxH of [430, 540, 620]) {
        const part = { from, to: from + 3 };
        const p = czerny({ part, boxH });
        expect((from + (p.pad ?? 0)) % p.k, `${from}`).toBe(0);
        expect(inView(p, part), `${from}`).toBe(true);
        expect(gap(p), `${from}`).toBeGreaterThanOrEqual(TAKE_PART_GAP);
        expect(p.lines).toBe(Math.ceil((24 + (p.pad ?? 0)) / p.k));
      }
  });
  it('a part too long for that: whole lines, the next one in view', () => {
    const p = czerny({ part: { from: 0, to: 15 }, sysU: () => 210, boxH: 600 });
    expect(p.shown).toBeGreaterThanOrEqual(2);
    expect(gap(p)).toBeGreaterThanOrEqual(TAKE_FLOOR_GAP);
    // (a low laptop window, a tall grand staff: still two lines)
    const q = czerny({ part: { from: 0, to: 23 }, sysU: () => 285, boxH: 480 });
    expect(q.shown).toBe(2);
    expect(q.k).toBe(4);
  });
  it('where the height limits the size the lines fill the width: more bars a line, or wider ones', () => {
    for (const bars of [2, 4, 8, 16, 32])
      for (const onsets of [2, 4, 8, 12])
        for (const sysU of [190, 250, 310])
          for (const boxH of [320, 440, 600])
            for (const boxW of [920, 1220, 1480]) {
              const p = takeLayout({ bars, barU: takeBarUnits(onsets), headU: 107, sysU: () => sysU, boxW, boxH, next: true, part: { from: 0, to: Math.min(bars, 4) - 1 } });
              const say = `${bars} bars, ${onsets} onsets, system ${sysU}, box ${boxW}×${boxH}: k ${p.k}, gap ${gap(p).toFixed(1)}`;
              expect(p.w, say).toBeLessThanOrEqual(boxW);
              expect(p.shown * sysU * p.scale, say).toBeLessThanOrEqual(boxH + 1);
              expect(p.bar!, say).toBeGreaterThanOrEqual(takeBarUnits(onsets));
              if (gap(p) < TAKE_CAP_GAP - 0.01) expect(p.w / boxW, say).toBeGreaterThan(0.95);
              // (a line of four is a phrase; five and six only for a part of that length)
              expect(p.k, say).toBeLessThanOrEqual(TAKE_MAX_K);
            }
  });
  // Owner 2026-12-23: "find a solution in principle, by the size of the screen; no user may ever meet this" (the whole etude on
  // one line of three bars, half the screen empty). Every room from a small laptop to a big monitor, every density and height.
  it('no screen hides music while it has room for it: two lines or more wherever two can be read, and no big empty space', () => {
    const bad: string[] = [];
    let n = 0;
    for (const bars of [5, 6, 8, 12, 16, 24, 32, 64])
      for (const onsets of [1, 2, 4, 6, 8, 12, 16])
        for (const sysU of [95, 130, 190, 230, 258, 285, 310, 340])
          for (let boxW = 700; boxW <= 2500; boxW += 90)
            for (let boxH = 240; boxH <= 1300; boxH += 35)
              for (const next of [false, true]) {
                n++;
                const o = { bars, barU: takeBarUnits(onsets), headU: 107, sysU: () => sysU, boxW, boxH, next, part: { from: 0, to: bars - 1 } };
                const p = takeLayout(o);
                if (!p.paged) continue;
                const h = boxH - PAGE_ROW;
                const fits = (k: number, rows: number) => Math.min(boxW / (107 + k * o.barU), h / (rows * sysU)) * 10 >= TAKE_FLOOR_GAP + 1e-6;
                const more = [1, 2, 3, 4].some((k) => fits(k, Math.min(Math.ceil(bars / k), p.shown + 1)));
                const say = `${bars} bars, ${onsets} onsets, system ${sysU}, box ${boxW}x${boxH}, next ${next}: ${p.shown} x ${p.k}, gap ${gap(p).toFixed(1)}, empty ${emptyShare(o, p).toFixed(2)}`;
                if (p.shown < 2 && more) bad.push(`one line: ${say}`);
                else if (emptyShare(o, p) > TAKE_EMPTY_MAX && more) bad.push(`empty: ${say}`);
              }
    expect(n).toBeGreaterThan(200_000);
    expect(bad.slice(0, 10), `${bad.length} of ${n}`).toEqual([]);
  }, 180_000);
  it('a running take keeps its lines: a height measured later only settles the size', () => {
    const p = czerny();
    const q = czerny({ keep: { k: p.k, bar: p.bar! }, sysU: () => 330 });
    expect([q.k, q.bar]).toEqual([p.k, p.bar]);
    expect(q.scale).toBeLessThanOrEqual(p.scale + 1e-6);
    expect(q.w).toBeLessThanOrEqual(1220);
  });
  it('a lead sheet that turns its own pages keeps every line in view', () => {
    const p = one({ whole: true, boxH: 260 });
    expect(p.shown).toBe(p.lines);
  });
});

describe('settleRoom: a room is settled once (0.261.0 flashed)', () => {
  const read = (o: Partial<Parameters<typeof settleRoom>[1]> = {}) => ({ w: 905, h: 333, taking: true, slack: 24, win: '1280x720|0px', ...o });
  /** What a screen reads for the room it was given; how often the room changed. */
  const run = (screen: (r: PageRoom, i: number) => ReturnType<typeof read>, first = read(), n = 400) => {
    let r = settleRoom(null, first);
    let changes = 0;
    let last = 0;
    for (let i = 0; i < n; i++) {
      const next = settleRoom(r, screen(r, i));
      if (next !== r) (changes++, (last = i));
      r = next;
    }
    return { r, changes, last };
  };
  it('the live loop (a size that scrolls the page → a scrollbar → narrower → smaller → no scrollbar → …) comes to rest', () => {
    for (const taking of [true, false])
      for (const bar of [8, 15, 17])
        for (const over of [250, 290, 320]) {
          const { r, changes, last } = run((x) => read({ taking, w: x.h > over ? 905 - bar : 905, h: x.h > over ? over - 20 : over + 60 }), read({ taking }));
          expect(changes, `${taking} ${bar} ${over}`).toBeLessThanOrEqual(taking ? 4 : 12);
          expect(last).toBeLessThan(20);
          expect(r.w).toBeLessThanOrEqual(905);
        }
  });
  it('whatever the page does it never alternates: at most one growth during a take, a few between takes', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const taking of [true, false])
      for (let t = 0; t < 200; t++) {
        let ups = 0;
        let r = settleRoom(null, read({ taking }));
        for (let i = 0; i < 200; i++) {
          const n = settleRoom(r, read({ taking, w: 700 + Math.round(rnd() * 300), h: 200 + Math.round(rnd() * 300) }));
          if (n.w > r.w || n.h > r.h) ups++;
          r = n;
        }
        expect(ups).toBeLessThanOrEqual(taking ? 1 : 4);
      }
  });
  it('a room that follows its own drawing (ten px narrower with every one) comes to rest too', () => {
    for (const taking of [true, false]) expect(run((x) => read({ taking, w: x.w - 10 }), read({ taking })).changes).toBeLessThanOrEqual(taking ? 3 : 8);
  });
  it('gives way to a row that must fit; a row that steps aside draws nothing again; the slack is there to be used', () => {
    const r = settleRoom(null, read());
    expect(r.h).toBe(309);
    expect(settleRoom(r, read({ h: 400 }))).toBe(r);
    expect(settleRoom(r, read({ h: 312 }))).toBe(r);
    expect(settleRoom(r, read({ h: 280 })).h).toBe(256);
  });
  it('another window, the side menu away or back, a take begun or over: read afresh', () => {
    const r = settleRoom(null, read({ h: 280 }));
    for (const o of [{ win: '1536x730|0px' }, { win: '1280x720|232px' }, { taking: false }]) expect(settleRoom(r, read({ h: 500, ...o })).h).toBeGreaterThan(400);
  });
});

describe('heldRoom: what is held never outlives its cause (0.262.0: the whole etude on one line, half the screen empty)', () => {
  const read = (h: number, o: Partial<Parameters<typeof settleRoom>[1]> = {}) => ({ w: 1295, h, taking: true, slack: 0, win: '1371x738|0px', ...o });
  const stale = (r: PageRoom, now: PageRoom) => now.h > r.h * 1.08;
  /** The readings one after the other (ms, height, a take being played), each asked again when it says so. */
  const walk = (steps: [number, number, boolean?][], o: { stale?: typeof stale; screen?: (r: PageRoom, h: number) => number } = {}) => {
    let s: HeldRoom = NO_ROOM;
    const out: number[] = [];
    let anew = true;
    const at = (t: number, h: number, live: boolean) => {
      s = heldRoom(s, read(o.screen && s.r ? o.screen(s.r, h) : h), { t, live, anew, stale: o.stale ?? stale });
      anew = false;
      if (s.r!.h !== out.at(-1)) out.push(s.r!.h);
    };
    steps.forEach(([t, h, live = false], i) => {
      at(t, h, live);
      for (let u = t, n = 0; s.again && n < 50 && u + s.again < (steps[i + 1]?.[0] ?? 1e9); n++) at((u += s.again), h, live);
    });
    return { s, out };
  };
  it('the timing check stood over the score, then went: the score has its room back', () => {
    // (the readings of the owner's screen: 549 px, the card takes 184)
    expect(walk([[0, 365], [3000, 549]]).out).toEqual([365, 549]);
    // (the rule before: a room in the take frame only ever gave way)
    expect(settleRoom(settleRoom(null, read(365)), read(549)).h).toBe(365);
  });
  it('a row that comes takes its share at once; a row away for a moment gives nothing back', () => {
    expect(walk([[0, 549], [1000, 365]]).out).toEqual([549, 365]);
    expect(walk([[0, 365], [1000, 549], [1050, 365]]).out).toEqual([365]);
  });
  it('never while a take is played: at its end, or as the count-in begins', () => {
    expect(walk([[0, 365], [1000, 365, true], [3000, 549, true], [9000, 549, true]]).out).toEqual([365]);
    expect(walk([[0, 365], [1000, 365, true], [3000, 549, true], [9000, 549, false]]).out).toEqual([365, 549]);
    // (the result's row steps aside with the count-in)
    expect(walk([[0, 549], [500, 365], [1000, 549, true]]).out).toEqual([549, 365, 549]);
  });
  it('a small difference draws nothing again', () => {
    expect(walk([[0, 540], [1000, 549], [2000, 556]]).out).toEqual([540]);
  });
  it('a room that goes again when something is drawn in it is not asked for twice: it comes to rest', () => {
    const steps = Array.from({ length: 200 }, (_, i): [number, number] => [i * 300, 549]);
    // (drawn large the page takes 200 px away, drawn small it gives them back)
    const { out } = walk(steps, { screen: (r, h) => (r.h > 500 ? h - 200 : h) });
    expect(out.length).toBeLessThanOrEqual(5);
  });
  it('whatever the page does, it moves a few times at the most while a take is played', () => {
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 50; n++) {
      const { out } = walk([[0, 549], ...Array.from({ length: 200 }, (_, i): [number, number, boolean] => [1000 + i * 40, 250 + rnd() * 400, true])]);
      expect(out.length).toBeLessThanOrEqual(12);
    }
  });
  it('many sessions long: after every row that came and went the room is the one that is there', () => {
    const steps: [number, number, boolean?][] = [[0, 549]];
    for (let i = 1; i < 60; i++) steps.push([i * 10_000, 250 + ((i * 37) % 200), i % 3 === 0], [i * 10_000 + 5000, 549]);
    expect(walk(steps).s.r!.h).toBe(549);
  });
});

describe('searchPlan: what is shown follows from the music, the part and the room, not from what was drawn before', () => {
  /** An engraver: a line is taller the more bars it holds, and its notes need a bar's width. */
  const draw = (k: number) => ({ h: 250 + 9 * k, min: 190 });
  const settle = (m: Measures, boxH: number, part: { from: number; to: number }) => {
    const lay = (sysU: (k: number) => number, barU: number, keep: { k: number; bar: number } | null) => takeLayout({ bars: 32, barU, headU: takeHeadUnits(1), sysU, boxW: 1295, boxH, next: true, pageRow: 0, part, ...(keep ? { keep } : {}) });
    let p = searchPlan({ m, barU: takeBarUnits(8), fifths: 1 }, null, lay);
    let draws = 0;
    for (; draws < 12; draws++) {
      const at = drawnAs(p, 1, takeBarUnits(8));
      if (m.at.has(at)) break;
      m.at.set(at, draw(p.k));
      p = searchPlan({ m, barU: takeBarUnits(8), fifths: 1 }, null, lay);
    }
    return { p, draws };
  };
  it('the same end after any path of parts and rooms, and nothing is drawn twice', () => {
    const rooms = [250, 365, 420, 549, 583, 700, 900];
    const parts = [{ from: 0, to: 31 }, { from: 20, to: 21 }, { from: 0, to: 3 }, { from: 16, to: 31 }, { from: 7, to: 8 }];
    const alone = new Map<string, unknown>();
    for (const h of rooms) for (const part of parts) alone.set(`${h}|${part.from}-${part.to}`, settle({ at: new Map() }, h, part).p);
    let seed = 3;
    const rnd = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (let walk = 0; walk < 40; walk++) {
      const m: Measures = { at: new Map() };
      for (let i = 0; i < 12; i++) {
        const h = rooms[rnd(rooms.length)];
        const part = parts[rnd(parts.length)];
        const r = settle(m, h, part);
        expect(r.p, `room ${h}, bars ${part.from}-${part.to}`).toEqual(alone.get(`${h}|${part.from}-${part.to}`));
        expect(r.draws).toBeLessThanOrEqual(6);
      }
    }
  });
});

describe('searchPlan `near`: what a room would give, before anything is drawn for it', () => {
  it('ten px more (the minuet at 1180 × 820): the same lines, never four where two fit', () => {
    const m: Measures = { at: new Map([['3|0|232|1', { h: 214, min: 165.7 }], ['3|0|255|1', { h: 214, min: 165.7 }]]) };
    const lay = (h: number) => (sysU: (k: number) => number, barU: number, keep: { k: number; bar: number } | null) => takeLayout({ bars: 64, barU, headU: takeHeadUnits(1), sysU, boxW: 1105, boxH: h, next: true, pageRow: 0, part: { from: 0, to: 3 }, ...(keep ? { keep } : {}) });
    for (const h of [660, 666, 676, 690]) {
      const p = searchPlan({ m, near: true, barU: takeBarUnits(6), fifths: 1 }, null, lay(h));
      expect(p.shown * 214 * p.scale, `${h}`).toBeLessThanOrEqual(h + 1);
    }
  });
});

describe('hidesMusic: the last look at what is on the screen', () => {
  it('lines hidden and a whole one more would fit: the owner’s screen', () => {
    expect(hidesMusic({ total: 11, line: 268, box: 268, room: 583 })).toBe(true);
    expect(hidesMusic({ total: 8, line: 286, box: 572, room: 583 })).toBe(false);
    expect(hidesMusic({ total: 2, line: 200, box: 401, room: 900 })).toBe(false);
    expect(hidesMusic({ total: 11, line: 423, box: 415, room: 583 })).toBe(false);
  });
});

describe('settleScale: a scaled part is settled once (the level test crashed: "Maximum update depth exceeded")', () => {
  const base = { key: 'a', own: 200, w: 1200, h: 400, partW: 704, max: 1.9 };
  it('whatever its height and its room do as it is scaled, it is set again four times at most', () => {
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const answers: ((k: number, i: number) => { own: number; h: number })[] = [
      // (taller than its share when large, much smaller when small: the case that went round)
      (k) => ({ own: k > 1.4 ? 330 : 180, h: 400 }),
      // (the room follows the part)
      (k) => ({ own: 200, h: k > 1.3 ? 260 : 460 }),
      () => ({ own: 100 + rnd() * 400, h: 200 + rnd() * 500 }),
    ];
    for (const f of answers)
      for (let t = 0; t < 50; t++) {
        let s: PartScale | null = null;
        let changes = 0;
        for (let i = 0; i < 300; i++) {
          const n: PartScale = settleScale(s, { ...base, ...f(s?.k ?? 1, i) });
          if (n.k !== s?.k) changes++;
          s = n;
        }
        expect(changes).toBeLessThanOrEqual(5);
      }
  });
  it('no key holds a size of the part or of its room (the count would start again)', () => {
    const pr = src('src/ui/pageRoom.ts');
    expect(pr).toMatch(/key: `\$\{room\.win\}\|\$\{room\.taking\}\|\$\{o\.id\}`/);
    expect(pr).toMatch(/win: `\$\{innerWidth\}x\$\{innerHeight\}\|\$\{cs\.getPropertyValue\('--side-w'\)\}`/);
    for (const f of ['src/ui/ChordChart.tsx', 'src/ui/KeysDiagram.tsx']) expect(src(f).match(/useRoomScale\(.*id: `([^`]*)`/)![1], f).not.toMatch(/height|width|rect|grow|offset/i);
  });
  it('fills its room, another diagram is read afresh', () => {
    const s = settleScale(null, base);
    expect(s.k).toBe(1.7);
    expect(settleScale(s, base)).toBe(s);
    expect(settleScale(s, { ...base, own: 300 }).k).toBe(1.3);
    expect(settleScale(s, { ...base, key: 'b', h: 280 }).k).toBe(1.36);
  });
});

describe('ledgerRelief: long ledger-line stretches', () => {
  const piece = (id: string, lv: string) => {
    const l = families('piano' as never).find((f) => f.id === id)!.levels.find((x) => x.id === lv)!;
    return drillPiece(specDrills(l, 0, 'fifths-up')[0]).piece;
  };
  it('counts ledger lines (middle C one line under the treble staff and over the bass staff)', () => {
    expect(ledgersOf(60, 'treble')).toBe(1);
    expect(ledgersOf(60, 'bass')).toBe(1);
    expect(ledgersOf(84, 'treble')).toBe(2);
    expect(ledgersOf(84, 'bass')).toBe(8);
    expect(ledgersOf(96, 'treble', 12)).toBe(2);
    expect(ledgersOf(64, 'treble')).toBe(0);
  });
  it('a four-octave scale hands together stands on at most four ledger lines, with the same notes', () => {
    const p = piece('scales', 'scales-10');
    const q = relieveLedgers(p);
    expect(q.notes.map((n) => [n.midi, n.start, n.hand])).toEqual(p.notes.map((n) => [n.midi, n.start, n.hand]));
    const worst = (x: typeof p) => Math.max(...x.notes.map((n) => ledgersOf(n.midi, n.clef ?? (n.hand === 'L' ? 'bass' : 'treble'), n.ott)));
    expect(worst(p)).toBeGreaterThan(6);
    expect(worst(q)).toBeLessThanOrEqual(LEDGER_MAX);
  });
  it('an everyday passage is left as it is (one and two octaves, a five-finger tune, a reading passage)', () => {
    for (const [f, l] of [['scales', 'scales-1'], ['scales', 'scales-3'], ['k-first', 'k-first-7'], ['k-read', 'k-read-15']]) {
      const p = piece(f, l);
      expect(relieveLedgers(p), l).toBe(p);
    }
  });
  it("an edition's own clef changes and octave lines are never touched", () => {
    const p = piece('scales', 'scales-10');
    const own = { ...p, notes: p.notes.map((n, i) => (i ? n : { ...n, clef: 'bass' as const })) };
    expect(relieveLedgers(own)).toBe(own);
  });
});

describe('one rule, in the shared path', () => {
  it('a phone draws what it drew: its systems come from phoneSystem, not from the wide plan', () => {
    const w = globalThis as unknown as { window?: { innerWidth: number } };
    const was = w.window;
    w.window = { innerWidth: 390 };
    try {
      const l = families('piano' as never).find((f) => f.id === 'k-first')!.levels[6];
      expect(systemsFor(layoutPiece(drillPiece(specDrills(l, 0, 'fifths-up')[0]).piece)).perLine).toBe(2);
    } finally {
      if (was) w.window = was;
      else delete w.window;
    }
  });
  it('the wide rule is ScoreView\'s, on a measured room; no host sets a size', () => {
    const sv = src('src/ui/ScoreView.tsx');
    expect(sv).toMatch(/const wideOn = useWide\(\) && !!fitNext && !sung && look !== 'card'/);
    expect(sv).toMatch(/usePageRoom\(o\.box, o\.on,/);
    expect(src('src/ui/TakeStaff.tsx')).toMatch(/onPlan=\{setPlan\}/);
    expect(src('src/ui/pageRoom.ts')).toMatch(/WIDE_MIN = 1024/);
  });
  it('nothing measured (no layout): the usual spacing stands', () => {
    expect(tightOf([], () => 0, false, false)).toBeNull();
  });
});
