// SPEC-VOICE-2 §4.7.2 (§7 stage 10a): Time at T0–T2 — 2411–2416 (2412 and 2416 as the owner decided them 2026-12-04). Their rules, their place in v-time, the ST in-time window max(120 ms, ⅓ beat), and V2-WIN-2: the
// app's own click blanked inside a held note is neither an onset nor a gap.
import { describe, expect, it } from 'vitest';
import { familyOfRef, NEW_LEVEL_NAMES, STAGE10_RELEASE_AT, VOICE2_BUILT_SINCE, VOICE2_UNBUILT_AT_V2, vocalLevelByRef, voiceOrderV2 } from '../src/engine/voiceFamilies';
import { readFileSync } from 'node:fs';
import { gradeTime, timeClicks, timeTakeOnsets } from '../src/engine/voiceGrade';
import { echoBar, ONE_BAR_RHYTHMS, sessionEchoItem } from '../src/engine/vocal';
import { sessionEarItem } from '../src/engine/voiceEar';
import { synthDahs, voiceOnsets, voiceOnsetsMarked } from '../src/engine/voiceTime';
import { voiceAxisOf, voiceTierOf } from '../src/engine/voiceTier';
import { VOICE2_TIER_PLAN } from '../src/engine/voice2Placement';
import type { SungFrame } from '../src/engine/sing';

const BUILT = [2411, 2412, 2413, 2414, 2415, 2416];
const lvl = (n: number) => vocalLevelByRef(n)!;
const beatsOf = (n: number) => lvl(n).items.map((it) => it.time!);

describe('§4.7.2 the new Time levels', () => {
  it('built, shown first in v-time in the planned order, Time axis, the planned tier, 3+ items, named in en + he', () => {
    const fam = familyOfRef(2411)!;
    expect(fam.id).toBe('v-time');
    expect(fam.refs.slice(0, 7)).toEqual([...BUILT, 1101]);
    expect(voiceOrderV2('v-time').filter((r) => fam.refs.includes(r)).slice(0, 6)).toEqual(BUILT);
    for (const n of BUILT) {
      expect(voiceAxisOf(n)).toBe('time');
      expect(voiceTierOf(`vocal:${n}`), String(n)).toBe(VOICE2_TIER_PLAN[`vocal:${n}`]);
      expect(lvl(n).items.length).toBeGreaterThanOrEqual(3);
      for (const it of lvl(n).items) expect(it.kind).toBe('time');
      expect(lvl(n).items.every((it) => it.time!.say), String(n)).toBe(true);
      expect(NEW_LEVEL_NAMES[n].en.length).toBeGreaterThan(3);
      expect(NEW_LEVEL_NAMES[n].he.length).toBeGreaterThan(3);
      for (const it of lvl(n).items) expect(it.time!.say!.he.length, it.id).toBeGreaterThan(10);
      // released with its time (§6.2: an op written before it never places it)
      expect(VOICE2_UNBUILT_AT_V2.has(n)).toBe(true);
      expect(VOICE2_BUILT_SINCE[n]).toBe(Math.floor(Date.parse(STAGE10_RELEASE_AT) / 1000).toString(36));
    }
  });

  it('2411: one note, whole and half notes on every click, ♩60', () => {
    for (const ts of beatsOf(2411)) {
      expect(ts.bpm).toBe(60);
      expect(ts.clickOn).toBeUndefined();
      const ends = [...ts.hits.slice(1), ts.bars * ts.meter];
      ts.hits.forEach((h, i) => {
        expect(Number.isInteger(h) && h % 2 === 0).toBe(true);
        expect([2, 4]).toContain(ends[i] - h);
        expect(Math.floor(h / 4)).toBe(Math.floor((ends[i] - 0.001) / 4)); // never across the bar line
      });
    }
  });

  it('2412 (owner): a one-bar spoken echo of quarters and halves, answered in bar 2', () => {
    // every rhythm of one 4/4 bar from quarters and halves, and nothing else
    expect(ONE_BAR_RHYTHMS.map((r) => r.join(' ')).sort()).toEqual(['1 1 1 1', '1 1 2', '1 2 1', '2 1 1', '2 2']);
    for (const ts of beatsOf(2412)) {
      expect(ts.spoken).toBe(true);
      expect(ts.feel).toBe('call');
      expect(ts.echoGen).toBe(1);
      expect(ts.bars).toBe(2);
      expect(ts.answerAt).toBe(4);
      expect(ts.callDurs!.every((d) => d === 1 || d === 2)).toBe(true);
      expect(ts.callDurs!.reduce((a, b) => a + b, 0)).toBe(4);
      expect(ts.hits).toEqual(ts.call!.map((x) => x + 4));
    }
  });

  it('2412: each session draws its own calls by rule, 3+ different rhythms, from every rhythm in turn', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const items = lvl(2412).items.map((it) => sessionEarItem(it, seed));
      const rh = items.map((it) => it.time!.callDurs!.join(' '));
      expect(new Set(rh).size, `seed ${seed}`).toBe(items.length);
      expect(items.length).toBeGreaterThanOrEqual(3);
      for (const it of items) {
        expect(it.id).toMatch(/^vf2412-/);
        expect(it.time!.hits).toEqual(it.time!.call!.map((x) => x + 4));
        expect(sessionEchoItem(it, seed).time!.callDurs).toEqual(it.time!.callDurs);
      }
      rh.forEach((r) => seen.add(r));
    }
    expect(seen.size).toBe(ONE_BAR_RHYTHMS.length);
  });

  it('2416 (owner): one note on every beat; a full count-in, then the click on 2 and 4 only; graded on all four beats', () => {
    for (const it of lvl(2416).items) {
      const ts = it.time!;
      expect(ts.hits).toEqual(Array.from({ length: ts.bars * 4 }, (_, k) => k));
      expect(ts.clickOn).toEqual([1, 3]);
      const beat = 60 / ts.bpm;
      const ev = timeClicks(it);
      const count = ev.filter((e) => e.start < 4 * beat - 1e-9);
      expect(count.map((e) => Math.round(e.start / beat))).toEqual([0, 1, 2, 3]);
      const bar = ev.filter((e) => e.start >= 4 * beat - 1e-9).map((e) => Math.round(e.start / beat - 4) % 4);
      expect(bar.length).toBe(ts.bars * 2);
      for (const b of bar) expect([1, 3]).toContain(b);
    }
  });

  it('2414: one note on the beats with quarter rests, ♩70–80', () => {
    for (const ts of beatsOf(2414)) {
      expect(ts.bpm).toBeGreaterThanOrEqual(70);
      expect(ts.bpm).toBeLessThanOrEqual(80);
      for (const h of ts.hits) expect(Number.isInteger(h)).toBe(true);
      const sung = new Set(ts.hits);
      // every bar has a beat with nothing on it: a quarter rest
      for (let b = 0; b < ts.bars; b++) expect([0, 1, 2, 3].some((k) => !sung.has(b * 4 + k)), `bar ${b}`).toBe(true);
    }
  });

  const callRules = (ts: NonNullable<ReturnType<typeof beatsOf>[number]>) => {
    const call = ts.call!;
    const durs = ts.callDurs!;
    expect(durs).toHaveLength(call.length);
    expect(ts.answerAt).toBe(8);
    expect(ts.hits).toEqual(call.map((x) => x + 8));
    call.forEach((c, i) => {
      expect(c + durs[i]).toBeLessThanOrEqual(i + 1 < call.length ? call[i + 1] + 1e-9 : 8);
      expect([0.5, 1, 1.5, 2]).toContain(durs[i]);
    });
    const rests = call.filter((c, i) => c + durs[i] < (call[i + 1] ?? 8) - 1e-9).length;
    // a tie: a note held across the bar line, or one that starts off the beat and is held over the next beat
    const ties = call.filter((c, i) => {
      const e = c + durs[i];
      return Math.floor(c / 4) !== Math.floor((e - 0.001) / 4) || (c % 1 !== 0 && e > Math.ceil(c) + 1e-9);
    }).length;
    return { eighths: durs.filter((d) => d === 0.5).length, rests, ties };
  };

  it('2413 (GAP V9): spoken, a two-bar call with eighths, answered in bars 3–4', () => {
    for (const ts of beatsOf(2413)) {
      expect(ts.spoken).toBe(true);
      expect(ts.feel).toBe('call');
      expect(callRules(ts).eighths).toBeGreaterThan(0);
    }
  });

  it('2415: a two-bar echo with eighths, rests and a tie', () => {
    for (const ts of beatsOf(2415)) {
      const r = callRules(ts);
      expect(r.eighths, JSON.stringify(ts.call)).toBeGreaterThan(0);
      expect(r.rests, JSON.stringify(ts.call)).toBeGreaterThan(0);
      expect(r.ties, JSON.stringify(ts.call)).toBeGreaterThan(0);
    }
  });

  it('graded on the ST window: onsets on the hits pass; a third of a beat late is still matched at ♩60 (the old window was 250 ms)', () => {
    for (const n of BUILT)
      for (const it of lvl(n).items) {
        const beat = 60 / it.time!.bpm;
        const on = it.time!.hits.map((h) => h * beat);
        expect(gradeTime(it, on).grade.score, it.id).toBeGreaterThanOrEqual(lvl(n).pass);
      }
    const it = lvl(2411).items[0];
    const late = it.time!.hits.map((h) => h + 0.3);
    expect(gradeTime(it, late).feel!.n).toBe(it.time!.hits.length);
    const old = { ...it, level: 1101 };
    expect(gradeTime(old, late).feel!.n).toBe(0);
  });
});

describe('V2-WIN-2: a blanked click inside a held note is neither an onset nor a gap', () => {
  // a whole note held 4 s (♩60, the 2411 case); the click on beats 2, 3, 4 lands inside it
  const held = (blank: boolean): SungFrame[] => {
    const f = synthDahs([0.5], 60, { len: 4, end: 5 });
    return f.map((x) => {
      const click = [1.5, 2.5, 3.5].some((c) => x.t >= c && x.t < c + 0.04);
      if (!click) return x;
      // the click's energy reaches the mic: louder, no pitch (blanked by the capture when it knows the click)
      return { ...x, hz: null, confidence: 0, rms: 0.6, ...(blank ? { blanked: true } : {}) };
    });
  };
  it('one onset for the whole held note when the click frames are blanked', () => {
    expect(voiceOnsets(held(true))).toEqual([0.5]);
  });
  it('the same frames unblanked would show the click as new starts (why the blank matters)', () => {
    expect(voiceOnsets(held(false)).length).toBeGreaterThan(1);
  });
  it('the held note keeps its coverage: a 2411 take with blanked clicks inside its whole notes passes', () => {
    const it = lvl(2411).items[0];
    const beat = 60 / it.time!.bpm;
    const hits = it.time!.hits.map((h) => h * beat);
    const f = synthDahs(hits, 60, { len: 3.6, end: hits[hits.length - 1] + 4 }).map((x) => (hits.some((h) => [1, 2, 3].some((k) => x.t >= h + k && x.t < h + k + 0.04)) ? { ...x, hz: null, confidence: 0, rms: 0.6, blanked: true } : x));
    const on = voiceOnsets(f);
    expect(on.length).toBe(hits.length);
    expect(gradeTime(it, on).grade.score).toBeGreaterThanOrEqual(lvl(2411).pass);
  });
});

describe('V2-WIN-2 (review): an attack sung exactly on a blanked click is counted on its click', () => {
  /** The heard clicks on the take's clock (beat 1 = 0), as the capture blanks them: about −10 to +73 ms of each. */
  const clicksOf = (it: ReturnType<typeof lvl>['items'][number]) => {
    const ts = it.time!;
    const lead = ts.meter * (60 / ts.bpm);
    return timeClicks(it).filter((e) => e.start >= lead - 1e-9).map((e) => e.start - lead);
  };
  const blankAt = (clicks: number[]) => (f: SungFrame): SungFrame => (clicks.some((c) => f.t >= c - 0.01 && f.t <= c + 0.073) ? { ...f, hz: null, confidence: 0, blanked: true } : f);
  for (const n of [2411, 2414])
    it(`${n}: every onset on a click, the clicks blanked: matched, on time, passing`, () => {
      for (const it of lvl(n).items) {
        const ts = it.time!;
        const beat = 60 / ts.bpm;
        const hits = ts.hits.map((h) => h * beat);
        const clicks = clicksOf(it);
        for (const h of hits) expect(clicks.some((c) => Math.abs(c - h) < 1e-9), `${it.id} ${h}`).toBe(true);
        const f = synthDahs(hits, 60, { len: Math.min(beat * 0.9, 0.9), end: hits[hits.length - 1] + 2 }).map(blankAt(clicks));
        const m = voiceOnsetsMarked(f);
        const g = gradeTime(it, m.t, m.hidden);
        expect(g.feel!.n, it.id).toBe(hits.length);
        // dated to their clicks for counting; their timing is under the blank (review round 2)
        expect(m.t.every((t) => hits.some((h) => Math.abs(t - h) <= 0.02)), it.id).toBe(true);
        expect(g.timingHidden, it.id).toBe(true);
        expect(g.grade.score, it.id).toBeGreaterThanOrEqual(lvl(n).pass);
      }
    });
  it('2416: attacks on every beat, blanked only around the clicks on 2 and 4: all matched, on time, passing', () => {
    for (const it of lvl(2416).items) {
      const ts = it.time!;
      const beat = 60 / ts.bpm;
      const hits = ts.hits.map((h) => h * beat);
      const clicks = clicksOf(it);
      // the blank sits only on the clicks: 2 and 4 of every bar, never 1 and 3
      expect(clicks.map((c) => Math.round(c / beat) % 4).every((b) => b === 1 || b === 3)).toBe(true);
      const f = synthDahs(hits, 60, { len: beat * 0.85, end: hits[hits.length - 1] + 2 }).map(blankAt(clicks));
      expect(f.some((x) => x.blanked)).toBe(true);
      for (const x of f.filter((y) => y.blanked)) expect(clicks.some((c) => x.t >= c - 0.01 && x.t <= c + 0.073)).toBe(true);
      const m = voiceOnsetsMarked(f);
      const g = gradeTime(it, m.t, m.hidden);
      expect(g.feel!.n, it.id).toBe(hits.length);
      expect(g.feel!.timed, it.id).toBe(hits.length / 2);
      expect(Math.abs(g.feel!.meanMs), it.id).toBeLessThanOrEqual(20);
      expect(g.grade.score, it.id).toBeGreaterThanOrEqual(lvl(2416).pass);
    }
  });

  it('the older time items keep their own clicks (wood count-in, accent / click) and are not blanked', () => {
    for (const ref of [1101, 1102, 1103, 1104, 1105, 1106, 1107, 1108, 1109, 1110, 1111, 1112, 1113])
      for (const it of lvl(ref).items) {
        const percs = timeClicks(it).map((e) => e.perc);
        expect(percs[0], it.id).toBe('wood');
        for (const p of percs) expect(['wood', 'accent', 'click'], it.id).toContain(p);
      }
    for (const n of BUILT) expect(new Set(timeClicks(lvl(n).items[0]).map((e) => e.perc))).toEqual(new Set(['tick']));
  });
});

describe('review round 2: a blank neither times a hidden attack nor hides a dip between notes', () => {
  /** Separate notes: voiced from each onset to `gap` s before the next (at most 0.9 s), quiet between. */
  const notes = (on: number[], gap: number, end: number): SungFrame[] => {
    const out: SungFrame[] = [];
    for (let k = 0; k <= end * 100; k++) {
      const t = k / 100;
      const i = on.findIndex((s, j) => t >= s && t < Math.min(s + 0.9, (on[j + 1] ?? Infinity) - gap));
      out.push(i >= 0 ? { t, hz: 220, confidence: 0.95, rms: 0.12 } : { t, hz: null, confidence: 0, rms: 0.002 });
    }
    return out;
  };
  /** The capture's blank: -10 to +73 ms of every heard click; the frame keeps its level, loses its pitch. */
  const take = (it: ReturnType<typeof lvl>['items'][number], late: number, gap: number) => {
    const ts = it.time!;
    const beat = 60 / ts.bpm;
    const lead = ts.meter * beat;
    const clicks = timeClicks(it).filter((e) => e.perc).map((e) => e.start - lead);
    const hits = ts.hits.map((h) => h * beat);
    const f = notes(hits.map((h) => h + late), gap, hits[hits.length - 1] + 2).map((x) => (clicks.some((c) => x.t >= c - 0.01 && x.t <= c + 0.073) ? { ...x, hz: null, confidence: 0, blanked: true } : x));
    const m = voiceOnsetsMarked(f, ts.spoken ? { anyAttack: true } : {});
    return { g: gradeTime(it, m.t, m.hidden), hits };
  };
  const ITEMS = BUILT.flatMap((n) => lvl(n).items);

  it('separated notes keep their count: a 60 or 100 ms gap inside the next click blank is still a gap', () => {
    for (const it of ITEMS)
      for (const gap of [0.06, 0.1])
        for (const late of [0, 0.03, 0.045, 0.06]) {
          const { g, hits } = take(it, late, gap);
          expect(g.feel!.n, `${it.id} gap ${gap} late ${late}`).toBe(hits.length);
        }
  });

  it('attacks 30, 45 and 60 ms late are never scored on time: their timing is measured late, or reported as not measured', () => {
    for (const it of ITEMS)
      for (const late of [0.03, 0.045, 0.06]) {
        const { g } = take(it, late, 0.06);
        const why = `${it.id} late ${late}`;
        if (g.timingHidden) {
          // nothing claims a time: no timed attack, no onset or spread metric
          expect(g.feel!.timed, why).toBeLessThan(2);
          expect(g.grade.metrics.map((x) => x.key), why).toEqual(['coverage']);
        } else expect(g.feel!.meanMs, why).toBeGreaterThanOrEqual(late * 1000 - 10);
      }
    // on time is still on time, and passes
    for (const it of ITEMS) expect(take(it, 0, 0.06).g.grade.score, it.id).toBeGreaterThanOrEqual(0.95);
  });

  it('2416: the hidden attacks on 2 and 4 do not skew the timing measured on 1 and 3', () => {
    for (const it of lvl(2416).items)
      for (const late of [0.03, 0.045, 0.06]) {
        const { g, hits } = take(it, late, 0.06);
        expect(g.feel!.n).toBe(hits.length);
        expect(g.feel!.timed).toBe(hits.length / 2);
        expect(Math.abs(g.feel!.meanMs - late * 1000), `${it.id} ${late}`).toBeLessThanOrEqual(8);
        expect(g.grade.score).toBeLessThan(take(it, 0, 0.06).g.grade.score);
      }
  });
});

describe('review round 2 nit: the 2412 session seed is hashed', () => {
  it('neighbouring seeds draw unrelated calls: every rhythm comes first about as often, and the next seed rarely repeats it', () => {
    const it0 = lvl(2412).items[0];
    const first = (seed: number) => JSON.stringify(sessionEchoItem(it0, seed).time!.callDurs);
    const t0 = 1764800000000 >>> 0;
    const count = new Map<string, number>();
    let same = 0;
    for (let s = 0; s < 1000; s++) {
      const f = first(t0 + s);
      count.set(f, (count.get(f) ?? 0) + 1);
      if (s && f === first(t0 + s - 1)) same++;
    }
    expect(count.size).toBe(ONE_BAR_RHYTHMS.length);
    for (const n of count.values()) expect(n).toBeGreaterThan(120);
    expect(same).toBeLessThan(320);
  });
});

describe('review round 3: no on-grid attack never passes; the call is not the answer; early and late alike under the blank', () => {
  type It = ReturnType<typeof lvl>['items'][number];
  /** Separate notes: voiced from each onset to 60 ms before the next (at most 0.9 s), quiet between. */
  const notes = (on: number[], end: number, rms = 0.12, hz: number | null = 220): SungFrame[] => {
    const out: SungFrame[] = [];
    for (let k = 0; k <= end * 100; k++) {
      const t = k / 100;
      const i = on.findIndex((s, j) => t >= s && t < Math.min(s + 0.9, (on[j + 1] ?? Infinity) - 0.06));
      out.push(i >= 0 ? { t, hz, confidence: hz ? 0.95 : 0, rms } : { t, hz: null, confidence: 0, rms: 0.002 });
    }
    return out;
  };
  const clicksOf = (it: It) => {
    const ts = it.time!;
    const lead = ts.meter * (60 / ts.bpm);
    return timeClicks(it).filter((e) => e.perc).map((e) => e.start - lead);
  };
  /** A take of these attack times: `blanked` = no headphones (the capture blanks -10..+73 ms of every click). */
  const grade = (it: It, on: number[], blanked: boolean, f?: SungFrame[]) => {
    const ts = it.time!;
    const beat = 60 / ts.bpm;
    const end = ts.hits[ts.hits.length - 1] * beat + 2;
    const clicks = clicksOf(it);
    const fr = (f ?? notes(on, end)).map((x) => (blanked && clicks.some((c) => x.t >= c - 0.01 && x.t <= c + 0.073) ? { ...x, hz: null, confidence: 0, blanked: true } : x));
    const m = voiceOnsetsMarked(fr, ts.spoken ? { anyAttack: true } : {});
    return gradeTime(it, m.t, m.hidden, { blanked });
  };
  const hitsOf = (it: It) => it.time!.hits.map((h) => h * (60 / it.time!.bpm));
  const ITEMS = BUILT.flatMap((n) => lvl(n).items);
  const pass = (it: It) => lvl(it.level).pass;

  it('every note half a beat off (on the "and"s) fails every 2411–2416 item, with or without headphones', () => {
    for (const it of ITEMS)
      for (const blanked of [false, true]) {
        const half = 30 / it.time!.bpm;
        const g = grade(it, hitsOf(it).map((h) => h + half), blanked);
        expect(g.grade.score, `${it.id} blanked ${blanked}`).toBeLessThan(pass(it));
        // never a false "onset 0 ms": no timing metric from an empty mean
        if (g.feel && g.feel.timed === 0) expect(g.grade.metrics.map((x) => x.key), it.id).toEqual(['coverage']);
      }
  });

  it('a silent singer without headphones, the mic hearing only the call (pitchless, at leak level), fails or is unclear on 2412 and 2413', () => {
    for (const it of [...lvl(2412).items, ...lvl(2412).items.map((x, k) => sessionEchoItem(x, 7 + k)), ...lvl(2413).items]) {
      const ts = it.time!;
      const beat = 60 / ts.bpm;
      const call = ts.call!.map((b) => b * beat);
      const f = notes(call, ts.hits[ts.hits.length - 1] * beat + 2, 0.02, null);
      const g = grade(it, [], true, f);
      expect(g.grade.unclear || g.grade.score < pass(it), it.id).toBe(true);
    }
  });

  it('half the answer or less, sung on time, is not a pass (2413, 2415)', () => {
    for (const it of [...lvl(2413).items, ...lvl(2415).items]) {
      const hits = hitsOf(it);
      const g = grade(it, hits.slice(0, Math.floor(hits.length / 2)), false);
      expect(g.grade.score, it.id).toBeLessThan(pass(it));
    }
  });

  it('with headphones nothing is blanked: notes 60 ms late are timed late on 2411, 2412 and 2414 and score below on time', () => {
    for (const it of [...lvl(2411).items, ...lvl(2412).items, ...lvl(2414).items]) {
      const late = grade(it, hitsOf(it).map((h) => h + 0.06), false);
      expect(late.timingHidden, it.id).toBeFalsy();
      expect(late.feel!.timed, it.id).toBe(hitsOf(it).length);
      expect(Math.abs(late.feel!.meanMs - 60), it.id).toBeLessThanOrEqual(10);
      expect(late.grade.score, it.id).toBeLessThan(grade(it, hitsOf(it), false).grade.score);
    }
  });

  it('without headphones two notes 40 ms early are hidden like two 40 ms late: neither is timed', () => {
    for (const n of [2411, 2414, 2416])
      for (const it of lvl(n).items) {
        const hits = hitsOf(it);
        const clicks = clicksOf(it);
        // the two notes: the first two hits that fall on a click
        const two = hits.map((h, i) => ({ h, i })).filter(({ h }) => clicks.some((c) => Math.abs(c - h) < 1e-6)).slice(0, 2).map(({ i }) => i);
        const shifted = (d: number) => hits.map((h, i) => (two.includes(i) ? h + d : h));
        const early = grade(it, shifted(-0.04), true);
        const late = grade(it, shifted(0.04), true);
        expect(early.feel!.timed, it.id).toBe(late.feel!.timed);
        expect(early.feel!.meanMs, it.id).toBe(late.feel!.meanMs);
      }
  });
});

describe('review round 3 (S2): the screen blanks the clicks only without headphones, and grades and writes rows the same way', () => {
  it('VoiceTimed: blank = new time level and no headphones; gradeTime and the rows both take it', () => {
    const src = readFileSync(new URL('../src/ui/VoiceTimed.tsx', import.meta.url), 'utf8');
    // review round 4 (S6): the spoken items blank whatever the switch says
    expect(src).toContain('const blanked = st && (!headphones || !!item.time?.spoken);');
    expect(src).toContain('...(blanked ? { blank, blankLatMs:');
    expect(src).not.toContain('...(st ? { blank,');
    expect(src).toContain('gradeTime(item, on.t, on.hidden, { blanked })');
    expect(src).toContain('timeTakeOnsets(item, on.t, on.hidden, blanked)');
  });
  it('timeTakeOnsets: an early attack before a blanked click is hidden, the call is dropped; older items pass through', () => {
    const it0 = lvl(2411).items[0];
    expect(timeTakeOnsets(it0, [-0.04, 4, 7.96], [false, false, false], true).hidden).toEqual([true, true, true]);
    expect(timeTakeOnsets(it0, [-0.04, 4, 7.96], [false, false, false], false).hidden).toEqual([false, false, false]);
    const echo = lvl(2413).items[0];
    const beat = 60 / echo.time!.bpm;
    expect(timeTakeOnsets(echo, [0, beat, echo.time!.answerAt! * beat]).t).toEqual([echo.time!.answerAt! * beat]);
    const old = lvl(1101).items[0];
    expect(timeTakeOnsets(old, [-0.04, 0.5], [false, false], true)).toEqual({ t: [-0.04, 0.5], hidden: [false, false] });
  });
});

describe('review round 4: the rhythm itself (B2\'), timing per grid point under the blank (S4)', () => {
  type It = ReturnType<typeof lvl>['items'][number];
  const notes = (on: number[], end: number): SungFrame[] => {
    const s = [...on].sort((a, b) => a - b);
    const out: SungFrame[] = [];
    for (let k = -400; k <= end * 100; k++) {
      const t = k / 100;
      const i = s.findIndex((x, j) => t >= x && t < Math.min(x + 0.9, (s[j + 1] ?? Infinity) - 0.06));
      out.push(i >= 0 ? { t, hz: 220, confidence: 0.95, rms: 0.12 } : { t, hz: null, confidence: 0, rms: 0.002 });
    }
    return out;
  };
  const clicksOf = (it: It) => {
    const ts = it.time!;
    const lead = ts.meter * (60 / ts.bpm);
    return timeClicks(it, true).filter((e) => e.perc).map((e) => e.start - lead);
  };
  /** `blanked`: the capture blanked -10..+73 ms of every click (no headphones, or a spoken item). */
  const grade = (it: It, on: number[], blanked: boolean) => {
    const ts = it.time!;
    const end = ts.bars * ts.meter * (60 / ts.bpm);
    const clicks = clicksOf(it);
    const fr = notes(on, end + 1).map((x) => (blanked && clicks.some((c) => x.t >= c - 0.01 && x.t <= c + 0.073) ? { ...x, hz: null, confidence: 0, blanked: true } : x));
    const m = voiceOnsetsMarked(fr, ts.spoken ? { anyAttack: true } : {});
    return gradeTime(it, m.t, m.hidden, { blanked });
  };
  const hitsOf = (it: It) => it.time!.hits.map((h) => h * (60 / it.time!.bpm));
  // every 2412 rhythm (the catalogue's and the session draws), 2413–2415
  const echo1 = [...lvl(2412).items, ...ONE_BAR_RHYTHMS.map((r) => ({ ...lvl(2412).items[0], time: echoBar(lvl(2412).items[0].time!, r) }))];
  const ALL = [...lvl(2411).items, ...echo1, ...lvl(2413).items, ...lvl(2414).items, ...lvl(2415).items, ...lvl(2416).items];
  const pass = (it: It) => lvl(it.level).pass;
  // the screen's rule: spoken items are always blanked; the others as the headphones switch says
  const modes = (it: It) => (it.time!.spoken ? [true] : [false, true]);

  it('"dah" on every click of the answer fails every 2412 rhythm but all quarters, 2413, 2414 and 2415', () => {
    for (const it of ALL) {
      if (it.level === 2411 || it.level === 2416) continue;
      const ts = it.time!;
      const beat = 60 / ts.bpm;
      const from = ts.call?.length ? ts.answerAt! * beat : 0;
      const end = ts.bars * ts.meter * beat;
      const every = clicksOf(it).filter((c) => c >= from - 1e-6 && c < end - 1e-6);
      const allQuarters = ts.hits.length === every.length && ts.hits.every((h, i) => Math.abs(h * beat - every[i]) < 1e-6);
      for (const b of modes(it)) {
        const g = grade(it, every, b);
        if (allQuarters) expect(g.grade.score, `${it.id} ${ts.hits}`).toBeGreaterThanOrEqual(pass(it));
        else expect(g.grade.score, `${it.id} ${ts.hits} blanked ${b}`).toBeLessThan(pass(it));
      }
    }
  });

  it('every third note left out fails wherever that is more than one note', () => {
    for (const it of ALL) {
      const h = hitsOf(it);
      const kept = h.filter((_, i) => i % 3 !== 2);
      if (h.length - kept.length <= 1) continue;
      for (const b of modes(it)) expect(grade(it, kept, b).grade.score, `${it.id} blanked ${b}`).toBeLessThan(pass(it));
    }
  });

  it('a fair take still passes: one note missed (4+ notes), a breath 220 ms before a note, ±30 ms jitter, one stray attack on a non-call item', () => {
    for (const it of ALL)
      for (const b of modes(it)) {
        const h = hitsOf(it);
        const why = `${it.id} blanked ${b}`;
        if (h.length >= 4) for (let k = 0; k < h.length; k++) expect(grade(it, h.filter((_, i) => i !== k), b).grade.score, `${why} miss ${k}`).toBeGreaterThanOrEqual(pass(it));
        for (const x of h.slice(1)) expect(grade(it, [...h, x - 0.22], b).grade.score, `${why} breath`).toBeGreaterThanOrEqual(pass(it));
        expect(grade(it, h.map((x, i) => x + (i % 2 ? 0.03 : -0.03)), b).grade.score, `${why} jitter`).toBeGreaterThanOrEqual(pass(it));
        if (!it.time!.call?.length) {
          const beat = 60 / it.time!.bpm;
          const end = it.time!.bars * it.time!.meter * beat;
          // an attack on an unwritten beat (the last free one)
          const free = Array.from({ length: Math.round(end / beat) }, (_, k) => k * beat).filter((x) => !h.some((y) => Math.abs(x - y) < 1e-6));
          if (free.length) expect(grade(it, [...h, free[free.length - 1]], b).grade.score, `${why} stray`).toBeGreaterThanOrEqual(pass(it));
        }
      }
  });

  it('without headphones timing is decided per written note: 70 ms late everywhere is never 1.0 where a note is off the clicks; two notes 80 ms early do not fail', () => {
    for (const it of lvl(2416).items) {
      const late = grade(it, hitsOf(it).map((x) => x + 0.07), true);
      expect(late.feel!.timed, it.id).toBe(hitsOf(it).length / 2); // beats 1 and 3, every one
      expect(late.grade.score, it.id).toBeLessThan(0.95);
    }
    for (const n of [2411, 2414])
      for (const it of lvl(n).items) {
        // every written note is on a click: graded on the notes, reported as not timed, whatever the attacks did
        for (const d of [0.07, -0.07, 0]) {
          const g = grade(it, hitsOf(it).map((x) => x + d), true);
          expect(g.timingHidden, `${it.id} ${d}`).toBe(true);
          expect(g.feel!.timed, `${it.id} ${d}`).toBe(0);
        }
        const h = hitsOf(it);
        const two = h.map((x, i) => (i === 1 || i === 2 ? x - 0.08 : x));
        expect(grade(it, two, true).grade.score, it.id).toBeGreaterThanOrEqual(pass(it));
      }
  });

  it('2413 and 2415 time their off-beats under the blank, every one of them', () => {
    for (const it of [...lvl(2413).items, ...lvl(2415).items]) {
      const ts = it.time!;
      const offs = ts.hits.filter((x) => Math.abs(x - Math.round(x)) > 1e-6).length;
      const g = grade(it, hitsOf(it).map((x) => x + 0.07), true);
      expect(g.feel!.timed, it.id).toBe(offs);
    }
  });
});

describe('review round 5: a note just before its click is still counted (B3); eighths between written beats are wrong (B4)', () => {
  type It = ReturnType<typeof lvl>['items'][number];
  const notes = (on: number[], end: number): SungFrame[] => {
    const s = [...on].sort((a, b) => a - b);
    const out: SungFrame[] = [];
    for (let k = -400; k <= end * 100; k++) {
      const t = k / 100;
      const i = s.findIndex((x, j) => t >= x && t < Math.min(x + 0.9, (s[j + 1] ?? Infinity) - 0.06));
      out.push(i >= 0 ? { t, hz: 220, confidence: 0.95, rms: 0.12 } : { t, hz: null, confidence: 0, rms: 0.002 });
    }
    return out;
  };
  const clicksOf = (it: It) => {
    const ts = it.time!;
    const lead = ts.meter * (60 / ts.bpm);
    return timeClicks(it, true).filter((e) => e.perc).map((e) => e.start - lead);
  };
  const grade = (it: It, on: number[], blanked: boolean) => {
    const ts = it.time!;
    const end = ts.bars * ts.meter * (60 / ts.bpm);
    const clicks = clicksOf(it);
    const fr = notes(on, end + 1).map((x) => (blanked && clicks.some((c) => x.t >= c - 0.01 && x.t <= c + 0.073) ? { ...x, hz: null, confidence: 0, blanked: true } : x));
    const m = voiceOnsetsMarked(fr, ts.spoken ? { anyAttack: true } : {});
    return gradeTime(it, m.t, m.hidden, { blanked });
  };
  const hitsOf = (it: It) => it.time!.hits.map((h) => h * (60 / it.time!.bpm));
  const pass = (it: It) => lvl(it.level).pass;

  it('without headphones every note sung 15, 20 or 25 ms before its click is counted and the take passes (2411-1, 2414-1, 2415-1, 2416-1)', () => {
    for (const it of [lvl(2411).items[0], lvl(2414).items[0], lvl(2415).items[0], lvl(2416).items[0]])
      for (const d of [-0.025, -0.02, -0.015]) {
        const g = grade(it, hitsOf(it).map((x) => x + d), true);
        expect(g.feel?.n, `${it.id} ${d}`).toBe(hitsOf(it).length);
        expect(g.grade.score, `${it.id} ${d}`).toBeGreaterThanOrEqual(pass(it));
      }
  });

  it('honest takes with ±40 ms jitter pass without headphones on 2411, 2414, 2415 and 2416', () => {
    let seed = 41;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (const n of [2411, 2414, 2415, 2416])
      for (const it of lvl(n).items)
        for (let r = 0; r < 8; r++) {
          const g = grade(it, hitsOf(it).map((x) => x + (rnd() - 0.5) * 0.08), true);
          expect(g.grade.score, `${it.id} take ${r}`).toBeGreaterThanOrEqual(pass(it));
        }
  });

  it('2416: every eighth fails, and so does a seeded random spray, with or without headphones', () => {
    let seed = 2416;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (const it of lvl(2416).items) {
      const beat = 60 / it.time!.bpm;
      const end = it.time!.bars * it.time!.meter * beat;
      const eighths = Array.from({ length: Math.round(end / (beat / 2)) }, (_, k) => (k * beat) / 2);
      for (const b of [false, true]) {
        expect(grade(it, eighths, b).grade.score, `${it.id} eighths ${b}`).toBeLessThan(pass(it));
        for (let r = 0; r < 10; r++) {
          const spray = Array.from({ length: 24 }, () => rnd() * end).sort((x, y) => x - y);
          expect(grade(it, spray, b).grade.score, `${it.id} spray ${r} ${b}`).toBeLessThan(pass(it));
        }
      }
    }
  });

  it('2412 (review round 6 B5): one breath 150–450 ms before any answer note passes, after a held half note too', () => {
    const echo1 = [...lvl(2412).items, ...ONE_BAR_RHYTHMS.map((r) => ({ ...lvl(2412).items[0], time: echoBar(lvl(2412).items[0].time!, r) }))];
    for (const it of echo1) {
      const ts = it.time!;
      const beat = 60 / ts.bpm;
      const h = hitsOf(it).filter((x) => x >= (ts.answerAt ?? 0) * beat - 1e-6);
      for (const x of h)
        for (let lead = 0.15; lead <= 0.4501; lead += 0.05)
          for (const b of [false, true])
            expect(grade(it, [...hitsOf(it), x - lead], b).grade.score, `${it.id} ${ts.hits} breath ${Math.round(lead * 1000)} ms before ${x.toFixed(2)} ${b}`).toBeGreaterThanOrEqual(pass(it));
    }
  });

  it('the onset model is unchanged without a blank: a note 20 ms before a beat is timed, not hidden', () => {
    const it = lvl(2411).items[0];
    const g = grade(it, hitsOf(it).map((x) => x - 0.02), false);
    expect(g.feel!.timed).toBe(hitsOf(it).length);
    expect(Math.abs(g.feel!.meanMs + 20)).toBeLessThanOrEqual(10);
  });
});
