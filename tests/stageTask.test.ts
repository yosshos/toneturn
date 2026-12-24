// Owner 2026-12-22 ("it is not clear what it wants"; mockup A): every improvisation stage's take screen says the task in one
// sentence, what each bar is, and — before the take — every condition that can keep the take from clean, in both languages.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { stageRunsIn, STAGES } from '../src/engine/improv/stageLadder';
import { stageSpecOf } from '../src/engine/improv/stageGen';
import { probeLickIds, probeRuleOf, stageProbeDrill } from '../src/engine/improv/testProbe';
import { barRoles, CARD_ASK, extraRule, failedIds, givenNotes, keysNeeded, takeKeys, leftJob, passKept, passLines, taskSentence } from '../src/engine/improv/stageTask';
import { ImproTake } from '../src/ui/ImproTake';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { chordToneLine, perfectLine, played, type LineNote, soloSpec } from './helpers/stagePerfect';

const plain = (s: string) => s.replace(/[⁦-⁩]/g, '');
const probes: { code: string; d: Drill }[] = [];
STAGES.forEach((st, i) => {
  for (const minor of [false, true]) {
    if (!stageRunsIn(st, minor)) continue;
    const d0 = generate({ ...stageSpecOf(i, minor), key: 0 });
    const rule = probeRuleOf(d0, { inputs: { midi: true }, licks: true, asked: [], takesOf: () => 0, seed: st.code });
    probes.push({ code: `${st.code}${minor ? 'm' : ''}`, d: stageProbeDrill(d0, { rule, first: false, up: false, licks: probeLickIds(st.level) }) });
  }
});

describe('the task', () => {
  it('one sentence per stage, in both languages; every card has its own words', () => {
    for (const { code, d } of probes) {
      const t = taskSentence(d);
      expect(t.en, code).toMatch(/^[A-Z].*\.$/);
      expect(t.en.split('. ').length, `${code}: ${t.en}`).toBeLessThanOrEqual(2);
      expect(t.he, code).toMatch(/^[א-ת].*\.$/);
      expect(plain(t.he), code).not.toMatch(/[A-Za-z]{3,}/);
    }
    for (const c of new Set(STAGES.flatMap((s) => s.cards.flatMap((x) => x.split('|'))))) expect(CARD_ASK[c], c).toBeDefined();
  });
  it('the mockup: 0a says melody for 2 bars, rest 2; its bars; the left hand one C a bar; the pass line', () => {
    const { d: right } = probes.find((p) => p.code === '0a')!;
    // Improvisation: the right hand alone; Solo piano's row: the same task over a left hand
    expect(leftJob(right)).toBeNull();
    expect(takeKeys(right, 0)).toMatchObject({ split: null, left: [], right: [60, 62, 64, 65, 67, 69, 71] });
    expect(passLines(right)[0].en).toBe('at least one note in every IMPROVISE bar, no notes in REST');
    const d = generate(soloSpec(right.spec));
    expect(taskSentence(d).en).toBe('Make up a melody for 2 bars, then rest 2 bars.');
    expect(plain(taskSentence(d).he)).toBe('המציאו מנגינה לשתי תיבות, ואז נוחו שתי תיבות.');
    expect(barRoles(d)).toEqual(['improvise', 'improvise', 'rest', 'rest', 'improvise', 'improvise', 'rest', 'rest']);
    expect(leftJob(d)!.en).toBe('one C in every bar');
    expect(takeKeys(d, 0)).toMatchObject({ split: 60, right: [60, 62, 64, 65, 67, 69, 71] });
    expect(passLines(d)[0].en).toBe('at least one right-hand note in every IMPROVISE bar, no right-hand notes in REST');
  });
  it('given bars show their notes: a call, a motif, a written passage; every bar has one role', () => {
    for (const { code, d } of probes) {
      const roles = barRoles(d);
      expect(roles.length * (d.meter || 4), code).toBe(d.goal.stage!.chorusBeats * d.goal.stage!.choruses);
      const g = d.goal.stage!;
      if (g.calls || g.motif || roles.includes('written')) {
        const ns = givenNotes(d);
        expect(ns.length, code).toBeGreaterThan(2);
        for (const n of ns) expect(roles[Math.floor(n.beat / (d.meter || 4) + 1e-6)], `${code}@${n.beat}`).not.toBe('improvise');
      } else expect(givenNotes(d)).toEqual([]);
    }
  });
});

describe('improvisation is the right-hand line (owner 2026-12-22): the left hand is spoken of only where the stage has a part for it', () => {
  it('no task says "both hands"; without a left-hand part nothing on the screen names one', () => {
    let without = 0;
    for (const { code, d } of probes) {
      expect(taskSentence(d).en, code).not.toMatch(/both hands|left hand/i);
      const solo: Drill = { ...d, notes: d.notes.filter((n) => n.hand !== 'L'), goal: { ...d.goal, stage: { ...d.goal.stage!, lh: undefined, lhFree: undefined, split: undefined } } };
      without++;
      expect(leftJob(solo), code).toBeNull();
      for (const lang of ['en', 'he'] as const) {
        const s = renderToStaticMarkup(h(ImproTake, { drill: solo, heard: null, beat: -1, lang, colours: false, onColours: () => {} }));
        expect(s, code).not.toContain('data-impro-left');
        expect(plain(s), code).not.toMatch(/left hand|right-hand|יד שמאל|ביד ימין/i);
        // (the small keyboard, where the key signature does not show the notes allowed)
        expect(s.includes('data-impro-right="1"'), code).toBe(keysNeeded(solo));
      }
    }
    expect(without).toBeGreaterThan(60);
  });
});

describe('every condition that can fail the take is said before it', () => {
  const lines: ((d: Drill) => LineNote[])[] = [
    () => [],
    (d) => chordToneLine(d),
    (d) => perfectLine(d),
    (d) => chordToneLine(d).map((n) => ({ ...n, pitch: n.pitch + 1 })), // outside the scale
    (d) => chordToneLine(d).filter((n) => n.beat % (d.meter || 4) === 0), // thin
    (d) => chordToneLine(d).filter((_, k) => k % 7 < 2), // scattered
    (d) => chordToneLine(d).map((n) => ({ ...n, beat: n.beat * 1.07 })), // dragging
    (d) => chordToneLine(d).map((n) => ({ ...n, beat: n.beat * 0.94 })), // rushing
    (d) => chordToneLine(d).map((n, k) => ({ ...n, beat: n.beat + (k % 3) * 0.17 })), // uneven
    (d) => chordToneLine(d).flatMap((n) => [n, { ...n, beat: n.beat + 0.5, pitch: n.pitch + 2, dur: 0.4 }]), // eighths
    (d) => chordToneLine(d).flatMap((n) => [n, { ...n, beat: n.beat + 0.62, pitch: n.pitch + 2, dur: 0.3 }]), // swung hard
    (d) => chordToneLine(d).filter((n) => Math.floor(n.beat / (d.meter || 4)) % 2 === 0),
    (d) => chordToneLine(d).filter((n) => n.beat < d.beats / 2),
    (d) => (d.goal.stage!.calls ?? []).flatMap((c) => c.notes.map((n) => ({ beat: n.beat + (c.answer[0] - Math.floor(c.notes[0].beat / 4) * 4), dur: 0.5, pitch: n.midi }))), // the call back
  ];
  const written = (d: Drill): PlayedNote[] => d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, d.startBpm), off: expTimeMs(d, n.beat + n.dur * 0.9, d.startBpm), vel: 60 }));
  it('the failing measures of every probe are in its pass lines', () => {
    const seen = new Set<string>();
    for (const { code, d } of probes) {
      const covers = new Set(passLines(d).flatMap((x) => x.covers));
      for (const [k, mk] of lines.entries())
        for (const withGiven of [true, false]) {
          const given = written(d).filter((p) => withGiven || p.pitch < (d.freeAbove ?? d.goal.stage!.split ?? 0));
          const m = analyzeTake(d, d.startBpm, [...given, ...played(d, mk(d))].sort((a, b) => a.on - b.on));
          const fails = failedIds(d, m);
          // the result's two lists hold every condition, each once
          const pk = passKept(d, m);
          if (m.stage!.notes) expect(pk.kept.length + pk.missed.length).toBe(passLines(d).length);
          if (m.stage!.notes && m.verdict === 'clean') expect(pk.missed, `${code} line ${k}`).toEqual([]);
          for (const f of fails) {
            seen.add(f);
            expect(covers.has(f), `${code} line ${k}: "${f}" can fail and is not said (${m.why.en})`).toBe(true);
          }
        }
    }
    // the sweep really reached the measures
    for (const f of ['notes', 'scale', 'strong', 'thin', 'tempo', 'steady', 'feel', 'variety', 'cont', 'answers', 'motif', 'ends', 'phrase', 'playRest', 'written', 'todays-lick']) expect(seen.has(f), f).toBe(true);
  }, 120_000);
  it('the screen shows every pass line and the task, Hebrew and English; the extra rule says it is not graded', () => {
    for (const { code, d } of probes)
      for (const lang of ['en', 'he'] as const) {
        const s = renderToStaticMarkup(h(ImproTake, { drill: d, heard: null, beat: -1, lang, colours: false, onColours: () => {} }));
        for (const x of passLines(d)) expect(s, `${code} ${x.id}`).toContain(`data-pass="${x.id}"`);
        expect(s).toContain('data-impro-task="1"');
        expect(s).not.toMatch(/counts toward your level|נספר לרמה|None this take|אין בטייק הזה/);
        const e = extraRule(d);
        if (d.goal.stage!.constraints?.length) expect(e![lang]).toMatch(lang === 'en' ? /^Extra, not graded: / : /^תוספת, לא נבדקת: /);
        if (d.goal.improv!.today) expect(s).toContain('data-impro-lick=');
        for (const x of passLines(d)) if (lang === 'he') expect(plain(x.he), `${code} ${x.id}`).not.toMatch(/[A-Za-z]{3,}/);
      }
  });
});
