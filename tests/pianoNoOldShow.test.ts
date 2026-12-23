// Owner 2026-12-19 (close old layers, part 2): the old "Show" settings of the drills are gone for the piano. A stored
// `pianoView` (the keys / both guide, removed with owner Q8) is dropped when the settings are read (a learner's other
// preferences are kept), and the piano take never reads the guitar / drum view settings: the piano score is TakeStaff
// (the mode from takeModeOf), `guitarView` and `drumView` are read inside the guitar and drum branches only.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { drillSettingsOf } from '../src/ui/drillSettings';

const src = (f: string) => fs.readFileSync(f, 'utf8');

describe('piano: no old Show setting', () => {
  it('a stored pianoView / continuous switch is dropped on read, the rest of the stored drill settings stay', () => {
    const stored = { pianoView: 'both', continuous: 'on', continuousAccuracy: 90, keyOrder: 'chromatic-up', showFingering: false, liveMarks: 'never', inPath: false };
    const out = drillSettingsOf({ instrument: 'keys', drills: stored as never }) as unknown as Record<string, unknown>;
    expect('pianoView' in out).toBe(false);
    expect('continuous' in out).toBe(false);
    expect('continuousAccuracy' in out).toBe(false);
    expect(out.keyOrder).toBe('chromatic-up');
    expect(out.showFingering).toBe(false);
    expect(out.liveMarks).toBe('never');
    expect(out.inPath).toBe(false);
  });
  it('DrillScore: a piano drill returns TakeStaff before any guitar / drum view setting is read', () => {
    const s = src('src/ui/Drills.tsx');
    const staff = s.search(/if \(!isGuitarDrill\(drill\)\) \{[\s\S]{0,1200}?<TakeStaff drill=\{drill\}/);
    expect(staff).toBeGreaterThan(0);
    const body = s.slice(s.indexOf('function DrillScore'), staff);
    expect(body).not.toMatch(/guitarView|showPicking|pianoView/);
    // the drum branch sits before the piano staff too, and reads drumView only for a drum drill
    expect(body).toMatch(/isDrumDrill\(drill\)\) return <DrumScore/);
    // the settings screen shows the guitar view only for a non-piano instrument
    expect(s).toMatch(/\(ds\.instrument \?\? 'piano'\) !== 'piano' && \([\s\S]{0,200}guitarView/);
  });
  it("the heard-first test (`show: 'none'` with a call to hear) is one function, hiddenHeard", () => {
    for (const f of ['src/ui/Drills.tsx', 'src/ui/diagSite.ts', 'src/engine/drills/channel.ts'])
      expect(src(f).replace(/export const hiddenHeard[^\n]*/, ''), f).not.toMatch(/show === 'none' && !?!?\(?\(?\w+\.listen/);
    expect(src('src/engine/drills/channel.ts')).toMatch(/export const hiddenHeard/);
  });
});
