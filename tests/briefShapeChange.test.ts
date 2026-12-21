// Owner 2026-12-06 (B major key session): the quick check was both hands, the next take the right hand alone — "Toni never
// said it was right hand only, one octave". Principle, swept over every piano exercise kind in the catalogue: any change
// of what the hands do (another hand, both hands, the motion, the octaves) opens the brief — also on a return to a
// variant briefed earlier in the run. Owner Q41 (2026-12-06): its count-in then starts by itself after the reading pause
// (no noAuto), with a Pause on the card; the countdown waits while Toni speaks (hold).
// A repeat of the same task stays silent, and the coach's demo is labelled with the item's own brief line.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { briefStateOf, shapeChanged, taskBriefOf, taskKindOf } from '../src/engine/drills/taskBrief';
import { gateProp, gateSeen, gateStart } from '../src/ui/TaskBrief';
import type { DrillSpec } from '../src/engine/drills/types';

const SHAPES: Partial<DrillSpec>[] = [
  { hands: 'R', octaves: 1 },
  { hands: 'L', octaves: 1 },
  { hands: 'RL', octaves: 1 },
  { hands: 'RL', octaves: 2 },
  { hands: 'RL', octaves: 1, motion: 'contrary' },
  { hands: 'R', octaves: 2 },
];

describe('a change of hands, motion or octaves is always briefed, and read before the count-in', () => {
  const kinds = new Set<string>();
  for (const f of catalog()) for (const l of f.levels) for (const s of l.specs) if ((s.instrument ?? 'piano') === 'piano' && (s.family === 'scales' || s.family === 'arpeggios')) kinds.add(`${s.family}|${String(s.kind)}`);
  for (const fk of kinds) {
    const [family, kind] = fk.split('|');
    it(fk, () => {
      const briefs = SHAPES.flatMap((sh) => {
        try {
          const d = generate({ family, kind, key: 11, ...sh } as DrillSpec);
          return d.notes.length ? [taskBriefOf(d, {})] : [];
        } catch {
          return [];
        }
      });
      expect(briefs.length).toBeGreaterThan(1);
      for (const a of briefs)
        for (const b of briefs) {
          if (a.kind === b.kind) continue;
          // b seen earlier in the run, a played last: a return
          const g = gateSeen(gateSeen(gateStart(null), b.kind), a.kind);
          const p = gateProp(g, b, () => {});
          if (shapeChanged(a.kind, b.kind)) {
            expect(p.open, `${a.kind} → ${b.kind}`).toBe(true);
            expect(p.noAuto, `${a.kind} → ${b.kind}`).toBeUndefined();
          }
          // the same task again: silent
          expect(briefStateOf(b.kind, b.kind, new Set([b.kind]))).toBe('none');
        }
    });
  }
  it('B major: the both-hands quick check, then the right hand alone (the owner\'s case)', () => {
    const both = taskKindOf(generate({ family: 'scales', kind: 'scale', key: 11, hands: 'RL', octaves: 1 } as DrillSpec));
    const rh = taskBriefOf(generate({ family: 'scales', kind: 'scale', key: 11, hands: 'R', octaves: 1 } as DrillSpec), {});
    const p = gateProp(gateSeen(gateSeen(gateStart(null), rh.kind), both), rh, () => {});
    expect(p.open).toBe(true);
    expect(p.noAuto).toBeUndefined();
    expect(rh.how.en).toMatch(/right hand/);
    expect(rh.what.en + rh.how.en).toMatch(/1 octave|one octave/i);
  });
  it('the coach\'s demo is keyed by its item and shows the item\'s brief line; the take counts in by itself after the spoken brief, with a Pause', () => {
    const s = readFileSync('src/ui/Drills.tsx', 'utf8');
    // SPEC-PRESENTATION-MODES §7.2 / §8 (2026-12-18): an ear take's coach demo plays the ear prompt (earPromptDrill of the take), every other mode the take itself
    expect(s).toMatch(/<CoachDemo key=\{`\$\{drill\.itemId\}:demo:\$\{take\}`\} drill=\{mode === 'ear' \? earPromptDrill\(takeDrill, [^)]*\) : takeDrill\} brief=\{briefFor\(\)\.brief\}/);
    expect(s).toMatch(/\{brief && <BriefLine brief=\{brief\} lang=\{lang\} \/>\}/);
    const t = readFileSync('src/ui/DrillTake.tsx', 'utf8');
    expect(t).toMatch(/const briefAuto = briefAutoArmed\(\{ autoMs: briefAutoMs, flowing: autoStart, open: briefOpen, noAuto: brief\?\.noAuto, hold: hold \|\| paused, paused: autoPaused/);
    expect(t).toMatch(/onPause=\{autoLeft > 0 \? pauseAuto : undefined\}/);
    expect(readFileSync('src/ui/TaskBrief.tsx', 'utf8')).toMatch(/data-brief-pause="1"/);
  });
});
