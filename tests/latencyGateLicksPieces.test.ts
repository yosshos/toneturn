// ZOOMOUT-B (measurement trust): the route latency gate before a timed take, beyond DrillTake — the Licks "Use it" take
// over the band (its own timed take) asks for the route's calibration, uses the route's delay, and offers Calibrate
// after a skip; the lick trainer's drill takes and the piece coach's timed takes run through DrillTake (the gate there).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = (f: string) => readFileSync(`src/ui/${f}`, 'utf8');

describe('the latency gate in the Licks trainer and the piece coach', () => {
  it('Use it: the gate card replaces Start while the route needs calibrating; the delay is the route’s own', () => {
    const lt = src('lickShared.tsx');
    const useIt = lt.slice(lt.indexOf('export function UseIt('));
    expect(useIt).toContain("useRouteStatus(gateSrc ?? 'mic', gateDev)");
    expect(useIt).toMatch(/calNeeded && gateSrc \? \(\s*(\/\/[^\n]*\n\s*)?<LatencyGateCard/);
    expect(useIt).toContain('saveRouteCalibration(gateSrc, gateDev, ms)');
    expect(useIt).toContain('skipRouteCalibration(gateSrc, gateDev)');
    expect(useIt).toContain('reopenRouteCalibration(gateSrc, gateDev)');
    expect(useIt).toContain('const latency = (routeLat ?? inputLatency(');
    // the on-screen keys (piano without MIDI) have no route to calibrate
    // (a1efc5156: the reactive useHasMidi hook replaced the one-off device read, so a keyboard plugged in later is seen)
    expect(useIt).toContain('const midiOn = useHasMidi()');
    expect(useIt).toContain("midiOn ? 'midi' : !twoHandsOn(inst) ? 'mic' : null");
  });
  it('the lick drill takes (Drills’ run) and the piece coach’s timed takes are DrillTakes (gated there; untimed wait mode is not)', () => {
    expect(src('Drills.tsx')).toMatch(/<DrillTake stops=\{stops\} (?:look=\{\w+\} )?ctlSlot=\{ctlSlot\} key=\{`\$\{drill\.itemId\}/);
    const pc = src('Pieces.tsx');
    expect(pc).toMatch(/<DrillTake\s+stops=\{stops\}\s+key=\{`\$\{task\.chunk\}/);
    const dt = src('DrillTake.tsx');
    expect(dt).toContain("const calNeeded = routeSt === 'needed' && !drill.untimed");
    expect(dt).toMatch(/autoGo = autoStart[^\n]*!calNeeded/);
  });
  it('owner 2026-12-18: the piece coach shows the gate in a slot at the top of the exercise, not below the score', () => {
    const pc = src('Pieces.tsx');
    expect(pc).toContain('data-gate-slot="1"');
    expect(pc).toContain('gateHost={gateHost}');
    expect(pc.indexOf('data-gate-slot')).toBeLessThan(pc.indexOf('<TakeLine className={`pc-task'));
    expect(pc.indexOf('<TakeLine className={`pc-task')).toBeGreaterThan(-1);
    const dt = src('DrillTake.tsx');
    expect(dt).toMatch(/<LatencyGateCard[^>]*hold=\{hold\} host=\{gateHost\}/);
  });
});
