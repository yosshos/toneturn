// ONE-ENGINE items 3 and 9 (owner 2026-12-18): the four take games on the shared take path, every game's end screen on the
// one frame. Sweep: no lives counter or 70 rule in the four games; every game screen that has an end screen ends on
// GameDebrief. Behaviour: each game's miss line is the shared one (missWhy), measured against its aim.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { pcsAbove } from '../src/engine/chordPcs';
import { QUALITY_INTS } from '../src/engine/chordRecognize';
import { changeChords, gradeChanges, gradeWalk, walkChart, walkTargets, type Played } from '../src/engine/instGames';
import { callItem, callPcs, gradeCall } from '../src/engine/call5432';
import { encItem, gradeEnc } from '../src/engine/enclosure';

const UI = join(__dirname, '..', 'src', 'ui');
const src = (f: string) => readFileSync(join(UI, f), 'utf8');
/** The code of a screen: its comment lines left out (a header may say "no lives"). */
const code = (f: string) => src(f).split(/\r?\n/).filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

describe('the four take games: no lives, no 70 rule', () => {
  for (const f of ['WalkChanges', 'ChangeRace', 'Call5432', 'EnclosureTarget']) {
    it(`${f}: the shared verdict is the pass, the one line is missWhy`, () => {
      const s = code(`${f}.tsx`);
      expect(s).not.toMatch(/(?:<|>=)\s*70\b|\blives\b|\bLives\b|שלושה חיים|three lives|\.lives\b/);
      expect(s).toContain('verdictWord(');
      expect(s).toContain('missWhy(');
      expect(s).toMatch(/clean: g\.clean/);
    });
  }
  it('TakeShell has no lives counter and passes a take on its clean verdict only', () => {
    const s = code('TakeShell.tsx');
    expect(s).not.toMatch(/\blives\b|\bLives\b|TAKE_LIVES|TAKE_PASS|<\s*70\b/);
    expect(s).toContain('const passed = !!outcome?.clean');
  });
});

describe('every take game names its marks: one legend, in both languages, from its own cfg', () => {
  for (const f of ['HearPlay', 'WalkChanges', 'ChangeRace', 'Call5432', 'EnclosureTarget']) {
    it(`${f} states a legend (the colours of its own board)`, () => {
      const s = src(`${f}.tsx`);
      expect(s).toMatch(/legend: [A-Z_]*LEGEND/);
      expect(s).toMatch(/he: '/);
    });
  }
  it('TakeShell draws the legend from the cfg, not a fixed set of words', () => {
    const s = code('TakeShell.tsx');
    expect(s).toContain('cfg.legend.items.map');
    expect(s).not.toContain('Late or another note');
  });
});

describe('every game with an end screen ends on GameDebrief', () => {
  const games = readdirSync(UI).filter((f) => f.endsWith('.tsx') && src(f).includes('GameScreenProps') && /phase === 'over'|'over'/.test(src(f)));
  it('there are game screens to check', () => expect(games.length).toBeGreaterThan(20));
  for (const f of games) {
    it(`${f} renders its end through GameDebrief`, () => {
      const s = src(f);
      expect(s, f).toContain('GameDebrief');
      // (no own results card: the heading + "Play again" + "Back" section the frame replaced)
      expect(s, f).not.toMatch(/<h2>\{tx(?:\(TX\.over, lang\)|\.over)\}<\/h2>/);
    });
  }
  it('the seven games moved this round are among them', () => {
    for (const f of ['RiffEcho', 'ReharmSpot', 'PolyLock', 'BhInTime', 'TranscribeRace', 'HarmonyHold', 'NameGroove']) expect(games, f).toContain(`${f}.tsx`);
  });
});

describe('the miss line of each take game is the shared one: what was measured against its aim', () => {
  it('Walk the Changes', () => {
    const c = walkChart(4, 2);
    const beat = 60000 / 90;
    const line: Played[] = walkTargets(c).map((t) => ({ ms: t.beat * beat + 10, midi: 36 + pcsAbove(c.chords[t.chord].root, QUALITY_INTS[c.chords[t.chord].quality])[t.rule === 'tone' ? 1 : 0] }));
    const wrong = line.map((p, i) => (i === 0 ? { ...p, midi: p.midi + 1 } : p));
    const g = gradeWalk(c, wrong, 90);
    expect(g.clean).toBe(false);
    const w = missWhy(g.metrics);
    expect(w.en.length).toBeGreaterThan(0);
    expect(w.aim).not.toBeNull();
  });
  it('Chord Change Race', () => {
    const cs = changeChords(1, 1);
    const beat = 60000 / 70;
    const on = cs.map((_, i) => ({ ms: i * 4 * beat + 20, verdict: 'right' as const, chord: i }));
    const g = gradeChanges(cs, on.map((s, i) => (i === 3 ? { ...s, verdict: 'wrong' as const } : s)), 70, { mic: true });
    expect(g.clean).toBe(false);
    expect(missWhy(g.metrics).aim).not.toBeNull();
  });
  it('5-4-3-2 Call', () => {
    const it4 = { ...callItem(1, 2, 0), q: 'dom' as const, n: 4 as const, root: 0, key: 0 };
    const { pcs } = callPcs(it4);
    const played = pcs.map((p, k) => ({ ms: k * 300, midi: 60 + p + (k === 2 ? 1 : 0) }));
    const g = gradeCall(it4, played, 0);
    expect(g.clean).toBe(false);
    expect(missWhy(g.metrics).aim).not.toBeNull();
  });
  it('Enclosure Target', () => {
    const it = { ...encItem(1, 2, 0) };
    it.targets = [{ ...it.targets[0], pc: 4, semis: [1, -1], lead: 'enc-ab' }];
    const beat = 60000 / 80;
    const g = gradeEnc(it, [{ ms: 4 * beat - beat, midi: 62 }, { ms: 4 * beat - 0.5 * beat, midi: 66 }, { ms: 4 * beat, midi: 64 }], 80);
    expect(g.clean).toBe(false);
    expect(missWhy(g.metrics).aim).not.toBeNull();
  });
});
