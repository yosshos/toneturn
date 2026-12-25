// docs/SPEC-STOPPED-TAKES.md §2, §3 (owner 2026-12-23): no take component can stop a take without saying so, no screen counts stops
// for itself, and no reader of takes can meet a stopped one unmarked. A new take component fails here the day it lands.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC = join(__dirname, '..', 'src');
const walk = (d: string): string[] => readdirSync(d).flatMap((x) => (statSync(join(d, x)).isDirectory() ? walk(join(d, x)) : [join(d, x)])).filter((f) => /\.tsx?$/.test(f));
const code = (t: string) => t.split(/\r?\n/).filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
const FILES = walk(SRC).map((p) => ({ file: relative(SRC, p).replace(/\\/g, '/'), text: code(readFileSync(p, 'utf8')) }));
const hits = (re: RegExp, but: (f: string) => boolean = () => false) => FILES.filter((x) => !but(x.file) && re.test(x.text)).map((x) => x.file);
const text = (f: string) => FILES.find((x) => x.file === f)!.text;
const spec = readFileSync(join(__dirname, '..', 'docs', 'SPEC-STOPPED-TAKES.md'), 'utf8');

/** Every component with a take's Stop on it, and what a stop of it is (§3). */
const STOPPERS: Record<string, 'hook' | string> = {
  'ui/DrillTake.tsx': 'hook',
  'ui/RubatoTake.tsx': 'hook',
  'ui/ChartTake.tsx': 'hook',
  'ui/Vocal.tsx': 'Voice: Stop grades what was sung so far',
  'ui/VoiceTimed.tsx': 'Voice: Stop grades what was sung so far',
  'ui/Drone.tsx': 'a tool: no take',
  'ui/dev/KitGallery.tsx': 'the kit on show',
  'ui/dev/PauseMock.tsx': 'the mockup of the pause strip (SPEC-PIECE-PAUSE): no take',
  'ui/kit/exercise.tsx': 'the button itself',
};

describe('every take component reports its stops', () => {
  it('a Stop button is one of the table\'s', () => {
    expect(hits(/k: 'stop'|k-take-stop/).sort()).toEqual(Object.keys(STOPPERS).sort());
  });
  it('the take components end a take through the hook only: `run` it, end it with `stop`, `over` at its end', () => {
    for (const [f, how] of Object.entries(STOPPERS)) {
      const t = text(f);
      if (how !== 'hook') {
        expect(t, f).not.toMatch(/useStops\(/);
        continue;
      }
      expect(t, f).toMatch(/= useStops\(/);
      for (const x of [/\bstop\.run\(\(why\) =>/, /\bstop\.end\(why,/, /\bstop\.over\(\)/]) expect(t, `${f} ${x}`).toMatch(x);
    }
    // the capture's own controller is never what a button, Pause or the theory sheet pulls (that is what threw the notes away)
    expect(text('ui/DrillTake.tsx')).not.toMatch(/onClick=\{\(\) => ac\.current\?\.abort\(\)|setPaused\(true\);\s*ac\.current\?\.abort/);
    expect(text('ui/DrillTake.tsx').match(/ac\.current\?\.abort\(\)/g)).toHaveLength(2);
  });
  it('every screen says what a stop of its take is', () => {
    const bare: string[] = [];
    let n = 0;
    for (const { file, text: t } of FILES)
      for (const m of t.matchAll(/<(?:DrillTake|RubatoTake)\b/g)) {
        n++;
        if (!/\bstops=\{/.test(t.slice(m.index, m.index! + 200))) bare.push(`${file}: ${t.slice(m.index, m.index! + 60)}`);
      }
    expect(n).toBeGreaterThan(15);
    expect(bare).toEqual([]);
  });
  it('a screen that ends the take itself ends it through the hook', () => {
    for (const f of ['ui/Pieces.tsx', 'ui/App.tsx', 'ui/Drills.tsx']) expect(text(f), f).toMatch(/\bstopRunningTake\('/);
    // Pause of a piece: before anything of the take's screen goes; leaving a round: before the round is read
    expect(text('ui/Pieces.tsx')).toMatch(/const pause = \(\) => \{\s*if \([^\n]*\) return;\s*pausing\.current = true;\s*stopRunningTake\('pause'\);/);
    // its third stop waits for Resume: the result is read before the next take (between.resume alone starts it at once)
    expect(text('ui/Pieces.tsx')).toMatch(/if \(heldTake\.current\) return takeHeld\(\);\s*between\.current\?\.resume\(\);/);
    // …and no way out of the screen loses it
    expect(text('ui/Pieces.tsx')).toMatch(/const closeOut = \(\) => \{\s*takeHeld\(\);/);
    expect(text('ui/useStops.ts')).toMatch(/const leave = \(\) => void \(api\.resume\(\) \|\| api\.stop\('leave'\)\);/);
    expect(text('ui/App.tsx')).toMatch(/const roundLeave = \(\) => \{\s*stopRunningTake\('leave'\);\s*const h = roundHostRef\.current;/);
  });
});

describe('one rule, one count (§2)', () => {
  it('only the engine module decides, only the hook asks it, only the store keeps the count', () => {
    expect(hits(/\bstopOutcome\(/)).toEqual(['engine/stoppedTake.ts', 'ui/useStops.ts']);
    expect(hits(/\bstoppedPart\(/)).toEqual(['engine/stoppedTake.ts', 'ui/useStops.ts']);
    expect(hits(/\b(?:setStopTally|stopTally)\(/)).toEqual(['storage/stopCounts.ts', 'ui/useStops.ts']);
    expect(hits(/\bSTOPS_AS_ONE\b/)).toEqual(['engine/stoppedTake.ts']);
  });
  it('checks are the level test\'s probes and a round\'s counted take, nothing else', () => {
    expect(hits(/StopHost = \{ kind: 'test'|stops=\{\{ kind: 'test'/)).toEqual(['ui/Drills.tsx']);
    expect(text('ui/Drills.tsx')).toMatch(/round\.opts\.coldOk \? 'test' : 'free'/);
  });
});

describe('a stopped take is never read as a full one (rule 1)', () => {
  it('its own list is read by the export alone', () => {
    expect(hits(/\bloadStops\(/)).toEqual(['storage/takeTraces.ts']);
  });
  it('the stores that keep takes are written once, with the mark', () => {
    expect(hits(/\bkeepStop\(/).sort()).toEqual(['ui/TakeShell.tsx', 'ui/recKeep.ts', 'ui/useStops.ts']);
    expect(text('ui/recKeep.ts')).toMatch(/kind: 'stopped'/);
  });
  it('the take its stops make goes past the keepers and the diagnosis', () => {
    // (useKeptTakes wraps the take played to its end only)
    for (const f of ['ui/DrillTake.tsx', 'ui/RubatoTake.tsx']) expect(text(f)).toMatch(/const stop = useStops\([^\n]*onDone\);\s*onDone = stop\.whole\(useKeptTakes\(/);
    expect(text('ui/Drills.tsx')).toMatch(/const whole = !m\.stopped;/);
  });
});

describe('the spec', () => {
  it('names the guess, its value and every module of the table', () => {
    expect(spec).toMatch(/`STOPS_AS_ONE` \| 3 \| \*\*guess\*\*/);
    for (const x of ['Level test', 'Promotion round', 'Coached chart', 'My song, Transcribe', 'Take games', 'Voice', 'Improvisation', 'untimed wait pass']) expect(spec, x).toContain(x);
  });
});
