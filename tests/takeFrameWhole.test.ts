// Owner 2026-12-20 (piece coach, Czerny Op. 599 No. 89, a run at ♩ = 30): the screen was cluttered again — the title, the progress
// strip, a big Pause bar, the stage line, the run instruction twice, the tempo stepper, three result lines and a grey box, about
// half the screen above the score — and the big banner came back on Resume. Cause: the take frame (html[data-taking]) was held
// only while a take PLAYED (DrillTake / WaitMode), so every gap between two takes (the result, Toni's line, the brief) and an
// unframed Pause showed the whole header, and each count-in shrank it again. Fix: the piece coach's take screen holds the frame
// from its first render to its end (takeFrame.ts useTakeFrame); Pause, Resume and the gap keep it; the result is a floating toast.
// The DOM itself (only the compact row + the score + the toast, before and after a pause) is asserted in the browser:
// e2e/pieceFullScreenTake.spec.ts and e2e/piecePauseStable.spec.ts. Here: the wiring and the stylesheet's allow-list.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { takeTransition } from '../src/engine/piece/transition';

const src = (p: string) => readFileSync(p, 'utf8');
const css = src('src/path.css');
const pieces = src('src/ui/Pieces.tsx');

describe('the take screen is the frame from its first render to its end', () => {
  it('the piece coach holds it for the whole screen (useTakeFrame), not only while a take plays', () => {
    expect(pieces).toMatch(/useTakeFrame\(frameOn\)/);
    expect(pieces).toMatch(/const frameOn = !!task && !!drill && !summary && !doneNow && !entry && !variant && rest !== 'ended'/);
  });
  it('no second layer: the pause\'s own hold and its hand-over are gone', () => {
    for (const f of ['src/ui/Pieces.tsx', 'src/ui/takeFrame.ts']) {
      expect(src(f), f).not.toMatch(/releaseOnNextHold|frameHold/);
    }
    expect(pieces).not.toMatch(/holdTaking/);
  });
  it('Pause and Resume do not touch the flag (it is the screen\'s, not the take\'s)', () => {
    const pause = pieces.slice(pieces.indexOf('const pause = () =>'), pieces.indexOf('const resume = () =>'));
    const resume = pieces.slice(pieces.indexOf('const resume = () =>'), pieces.indexOf('// Space / Esc pause'));
    expect(pause + resume).not.toMatch(/data-taking|holdTaking|document\.documentElement/);
  });
});

/** Design harvest 2026-12-21: ONE take frame for every module — the kit's rule (kit.css .k-tf) hides a frame's children while a
 *  take plays, except the music (the shared renderers), the take line, the one-line legend, the toast and what a screen keeps
 *  (k-tf-keep). The piece coach's own allow-list (path.css) is gone. */
const kit = src('src/kit.css');
const allowList = (): string[] => {
  const rule = kit.split(/\r?\n/).find((l) => l.startsWith('html[data-taking] .k-tf > :not('))!;
  return [...rule.matchAll(/:not\(\.([a-z0-9-]+)\)/g)].map((m) => m[1]).sort();
};
describe('the frame\'s allow-list: the take line, the music, the result strip', () => {
  it('the kit rule lists the take line, the shared renderers, the one-line legend, the result strip and the kept parts', () => {
    expect(allowList()).toEqual(['chord-chart', 'drill-staff', 'drum-score', 'ear-card', 'fs-rhythm', 'impro', 'k-legend-1', 'k-take-line', 'k-tf-keep', 'k-res', 'kd-legend', 'keys-diagram', 'mode-ear', 'name-mode', 'score-clear-row', 'score-view', 'sung-staff', 'sv-direction', 'symbols-view', 'take-staff', 'tx-live', 'vl-score', 'wait-mode'].sort());
  });
  it('no second layer: the piece coach\'s own allow-list rule is gone', () => {
    expect(css).not.toMatch(/html\[data-taking\] \.pc-practice\.pc-fit > :not\(/);
  });
  it('the piece screen is a frame and keeps exactly its compact row, its take block, the paused slot and the result strip', () => {
    expect(pieces).toMatch(/pc-practice\$\{task && drill && !summary && !doneNow \? ` pc-fit \$\{TF\}` : ''\}/);
    for (const c of ['pc-pausebar', 'pc-gate-slot', 'pc-take', 'pc-rest-back', 'pc-paused pc-paused-slot', 'pc-paused field-hint', 'pc-task', 'pc-res']) expect(pieces, c).toMatch(new RegExp(`className=\\{\`${c} \\$\\{TF_KEEP\\}`));
    expect(pieces).toMatch(/pl-over \$\{TF_KEEP\}/);
    expect(src('src/ui/PieceTab.tsx')).toMatch(/pc-tab \$\{TF_KEEP\}/);
  });
  it('the stage strip, progress strip, stage line, reason, hint, issue, touch lines and tempo row are not kept', () => {
    for (const c of ['pc-striprow', 'pc-prog', 'pc-stage-last', 'pc-why', 'pc-gate', 'pc-issue', 'cl-focus', 'touch-lines', 'pc-coach-row', 'pc-own', 'field-hint']) {
      expect(allowList(), c).not.toContain(c);
      expect(pieces, c).not.toMatch(new RegExp(`className=\\{?["\`]${c} \\$\\{TF_KEEP`));
    }
  });
  it('the tempo stepper shows on the paused float only, and the result is the kit strip in the take block\'s own place, at least its height (it grows with a long verdict, item 5 of 12-25)', () => {
    expect(css).toMatch(/\.pc-practice\.pc-fit > \.pl-over:not\(\.pl-paused\) > \.pc-own \{ display: none; \}/);
    expect(css).toMatch(/\.pc-fit > \.pc-res \{ position: absolute; inset-inline: 0; inset-block-end: 0; z-index: 5; min-height: var\(--take-h\); display: flex; flex-direction: column; \}/);
    expect(pieces).toMatch(/pc-res \$\{TF_KEEP\}[\s\S]{0,120}<ResultStrip/);
    expect(pieces).not.toMatch(/pc-coach-row/);
  });
});

describe('drills: the same frame', () => {
  const drills = src('src/ui/Drills.tsx');
  const take = src('src/ui/DrillTake.tsx');
  it('the run screen and each run are frames; the take block keeps itself and draws the line with Pause', () => {
    expect(drills).toMatch(/<main className=\{`drills-screen \$\{TF\}`\} data-drills="run"/);
    expect(drills).toMatch(/drill-run \$\{TF\} \$\{TF_KEEP\}/);
    expect(take).toMatch(/className=\{`drill-take \$\{TF_KEEP\}\$\{line \? ` \$\{TF\}` : ''\}`\}/);
    // (a take with its line keeps its meter and velocity bars; a host's take without one — the piece coach — is kept whole)
    expect(src('src/ui/PocketMeter.tsx')).toMatch(/drill-beat pocket \$\{phase\} k-tf-keep/);
    expect(take).toMatch(/line && \(phase !== 'ready' \|\| paused\) && <TakeLine/);
    expect(kit).toMatch(/html\[data-taking\] \.k-tf > \.k-tf:has\(> \.k-take-line\) \{ display: contents; \}/);
  });
  // (what the stopped take counts as is decided apart: SPEC-STOPPED-TAKES, tests/stoppedTakesHosts.test.ts; a third stop's take waits for Resume)
  it('Pause stops the take and holds the frame; nothing starts by itself while paused', () => {
    expect(take).toMatch(/const pauseTake = \(\) => \{\s*setPaused\(true\);\s*pausing\.current = true;\s*endTake\('pause'\);/);
    expect(take).toMatch(/if \(!stop\.resume\(\)\) void start\(\);/);
    expect(take).toMatch(/useEffect\(\(\) => \(paused \? holdTaking\(\) : undefined\), \[paused\]\)/);
    expect(take).toMatch(/const autoGo = autoStart && !paused/);
    expect(take).toMatch(/held: hold \|\| paused/);
  });
});

describe('the line read on screen: what the take earned, never the next instruction', () => {
  const base = { lang: 'en' as const, take: true, rest: false, wrong: 3, clean: false, issue: null, recovery: null, coachLine: null, same: false, flowOn: true, brief: null, ahead: false, short: 'Now a run: bars 1–8, then back to 1–8, ♩ = 30.', twice: false, stepLine: false };
  it('the line says both (Toni speaks it); the toast is the first part only', () => {
    const t = takeTransition(base);
    expect(t.line).toMatch(/3 wrong notes/);
    expect(t.line).toMatch(/bars 1–8/);
    expect(t.toast).toMatch(/3 wrong notes/);
    expect(t.toast).not.toMatch(/bars|♩/);
  });
  it('with the coach\'s step beside the count, the toast keeps the count only', () => {
    const t = takeTransition({ ...base, coachLine: 'A touch slower: ♩ = 58.', short: null });
    expect(t.line).toMatch(/♩ = 58/);
    expect(t.toast).toMatch(/3 wrong notes/);
    expect(t.toast).not.toMatch(/♩|slower/);
  });
  it('Hebrew too, and a plan change with no take shows its own line', () => {
    const he = takeTransition({ ...base, lang: 'he' });
    expect(he.toast).toBeTruthy();
    expect(he.toast).not.toMatch(/♩/);
    const plan = takeTransition({ ...base, take: false, coachLine: 'Bars 5–8 next.', short: null });
    expect(plan.toast).toBe(plan.line);
  });
  it('a clean take is a short "Passed"-style line, never empty', () => {
    expect(takeTransition({ ...base, wrong: 0, clean: true }).toast).toBeTruthy();
  });
});
