// SPEC-COURSE-ENTRY T9 (v0.2): the timing calibration inside the instrument check. With a fake latency environment
// (setLatencyEnv), the check's card opens for the route that heard the first note, saves and skips through the take
// gate's own paths, shows each state's line, and names where to run it again from the My-instruments rows.
//
// No DOM here (node env): the states are rendered with renderToStaticMarkup (SetupTiming with no chord delay, GateBody
// per state), and the run's own data path (latencyFrom → splitLatency → plausibleLatency → the save) is driven directly.
// Not driven: the click timeline itself (piano.playTimeline) and a real key press / clap starting the run.
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { latencyFrom, splitLatency, type LatencyResult } from '../src/engine/latency';
import { LONG_DELAY_MS, plausibleLatency, type LatencyRoutes } from '../src/engine/latencyRoute';
import { COURSE_DEFS, INSTRUMENT_DEFS, type CourseId, type InstrumentSetup } from '../src/engine/registry';
import { calibrationTitle, GateBody, type GateRunState } from '../src/ui/LatencyCalibrate';
import { liveRouteStatus, setLatencyEnv } from '../src/ui/latencyGate';
import { myInstrumentRows, calibrationCrumbs, MIC_ROW } from '../src/ui/myInstruments';
import { againShown, AgainLine, midiDeviceName, saveSetupTiming, setupHow, SetupTiming, skipSetupTiming, timingCardNeeded } from '../src/ui/SetupTiming';
import { courseOf } from '../src/engine/courses';

let routes: LatencyRoutes | undefined;
let patches: { latencyRoutes: LatencyRoutes }[] = [];
const fakeEnv = () =>
  setLatencyEnv({
    routes,
    flat: {},
    micId: 'fake-mic',
    outId: 'fake-out',
    patch: (p) => {
      patches.push(p);
      routes = p.latencyRoutes;
    },
  });
beforeEach(() => {
  routes = undefined;
  patches = [];
  fakeEnv();
});
afterEach(() => setLatencyEnv(null));

const noop = () => {};
const check = (via: 'midi' | 'mic', course: CourseId = 'keys', lang: 'en' | 'he' = 'en') => {
  const inst = COURSE_DEFS[course].modes[0].instrument!;
  const setup = INSTRUMENT_DEFS[inst].setup;
  const cal = setup && setup !== 'kit' ? setup.cal : undefined;
  return renderToStaticMarkup(h(SetupTiming, { lang, course, courses: [course], via, cal, onDone: noop, delayMs: 0 }));
};
const body = (state: GateRunState, src: 'midi' | 'mic' = 'midi', res: LatencyResult | null = null, lang: 'en' | 'he' = 'en') =>
  renderToStaticMarkup(h(GateBody, { lang, src, state, beat: 6, res, late: false, onRun: noop, onTap: noop, onSkip: noop }));

// 16 clicks at 90 bpm; the player 40 ms late on each (steady) or all over the place (unsteady)
const BEAT = 60000 / 90;
const clicks = Array.from({ length: 16 }, (_, i) => 1000 + i * BEAT);

describe('T9: the timing calibration in the instrument check', () => {
  it('the first note by MIDI opens the gate card for midi; by microphone for mic', () => {
    const m = check('midi');
    expect(m).toContain('data-latency-gate="midi"');
    expect(m).toContain('One-time timing check for this keyboard');
    expect(m).toContain('Press any key to start the clicks'); // hands-free on MIDI: the gate's own line
    const g = check('mic', 'guitar');
    expect(g).toContain('data-latency-gate="mic"');
    expect(g).toContain('One-time timing check for this microphone');
    // the microphone how-line is the instrument row's own action
    const guitar = INSTRUMENT_DEFS.guitar.setup as InstrumentSetup | 'kit' | null;
    expect(guitar && guitar !== 'kit' && g.includes(guitar.cal.go.en.replace(/"/g, '&quot;'))).toBe(true);
    expect(setupHow('midi', guitar && guitar !== 'kit' ? guitar.cal : undefined, 'en')).toBeUndefined();
  });

  it('an already calibrated route opens no card: one line and Continue', () => {
    saveSetupTiming('midi', 25);
    fakeEnv();
    expect(timingCardNeeded('midi')).toBe(false);
    const m = check('midi');
    expect(m).not.toContain('data-latency-gate');
    expect(m).toContain('Timing is already set for this keyboard.');
    expect(m).toContain('data-setup-next="1"');
    // the other route (the microphone) still asks
    expect(check('mic', 'guitar')).toContain('data-latency-gate="mic"');
  });

  it('a steady run saves through saveRouteCalibration; Done shows its line and the again-later line; the take gate then finds the route calibrated', () => {
    expect(liveRouteStatus('midi', midiDeviceName())).toBe('needed');
    const r = latencyFrom(clicks[0], clicks.map((t) => t + 40), 90, 4)!;
    expect(r.ok).toBe(true);
    const sp = splitLatency(r.ms, 'midi', false);
    expect(plausibleLatency(sp.deviceMs, 'midi')).toBe(true);
    saveSetupTiming('midi', sp.deviceMs);
    expect(patches).toHaveLength(1);
    fakeEnv();
    expect(liveRouteStatus('midi', midiDeviceName())).toBe('calibrated');
    const done = body('done', 'midi', r);
    expect(done).toContain('Timing set for this keyboard.');
    expect(done).toContain('The app removes this delay from every timed take.');
    expect(done).not.toContain('One-time timing check'); // Done drops the title
    expect(done).not.toContain('data-lat-start'); // no Start, no Skip
    expect(againShown('done')).toBe(true);
    expect(body('done', 'mic', r)).toContain('Timing set for this microphone.');
    // a long delay adds today's wireless line
    expect(body('done', 'mic', { ...r, ms: LONG_DELAY_MS + 30 })).toContain('data-lat-long="1"');
  });

  it('unsteady / none / implausible each show their reason and Try again (and Skip)', () => {
    const wobbly = clicks.map((t, i) => t + (i % 2 ? 160 : -60));
    const r = latencyFrom(clicks[0], wobbly, 90, 4);
    expect(r && !r.ok).toBe(true);
    const u = body('unsteady', 'midi', r);
    expect(u).toContain('data-lat-fail="unsteady"');
    expect(u).toContain('Not steady enough to trust');
    expect(latencyFrom(clicks[0], [], 90, 4)).toBeNull(); // nothing heard → 'none'
    expect(body('none')).toContain('Not enough hits were heard');
    expect(plausibleLatency(900, 'midi')).toBe(false); // an impossible delay → 'implausible'
    expect(body('implausible', 'mic')).toContain('data-lat-implausible="1"');
    for (const s of ['unsteady', 'none', 'implausible'] as const) {
      const m = body(s, 'midi', r);
      expect(m).toContain('Try again');
      expect(m).toContain('data-lat-skip="1"');
      expect(againShown(s)).toBe(true);
    }
    // the run: the pad and "n / 16"; no again-later line over the clicks
    const run = body('run');
    expect(run).toContain('data-lat-pad="1"');
    expect(run).toContain('7 / 16');
    expect(againShown('run')).toBe(false);
    // ready: why, Start, Skip
    const ready = body('idle');
    expect(ready).toContain('data-lat-start="1"');
    expect(ready).toContain('A count-in, then 16 clicks, about 15 seconds');
  });

  it('Skip records skipped for the route (the take gate does not ask again)', () => {
    skipSetupTiming('mic');
    fakeEnv();
    expect(liveRouteStatus('mic')).toBe('skipped');
    expect(liveRouteStatus('midi', midiDeviceName())).toBe('needed');
  });

  it('the again-later line names the My-instruments row for the route and the "Timing calibration" title, from their sources', () => {
    for (const lang of ['en', 'he'] as const) {
      // a MIDI route: the course's own row (piano)
      const keysRow = myInstrumentRows(['keys'], lang).find((x) => x.id === 'keys')!;
      expect(keysRow.name).toBe(courseOf('keys').short[lang]);
      const k = calibrationCrumbs(['keys'], 'midi', lang, calibrationTitle(lang), 'keys');
      expect(k.slice(2)).toEqual([keysRow.name, calibrationTitle(lang)]);
      // a microphone route on guitar: Microphone & timing
      expect(calibrationCrumbs(['guitar'], 'mic', lang, calibrationTitle(lang), 'guitar')[2]).toBe(MIC_ROW[lang]);
      // a singer: the Voice row
      expect(calibrationCrumbs(['voice'], 'mic', lang, calibrationTitle(lang), 'voice')[2]).toBe(courseOf('voice').short[lang]);
      // drums by MIDI: the Drums row, beside a piano
      expect(calibrationCrumbs(['keys', 'drums'], 'midi', lang, calibrationTitle(lang), 'drums')[2]).toBe(courseOf('drums').short[lang]);
      const line = renderToStaticMarkup(h(AgainLine, { lang, courses: ['keys'], course: 'keys', via: 'midi' }));
      for (const c of k) expect(line).toContain(c.replace(/&/g, '&amp;'));
      expect((line.match(/class="crumb"/g) ?? []).length).toBe(4);
    }
    expect(calibrationTitle('en')).toBe('Timing calibration');
    expect(calibrationTitle('he')).toBe('כיול תזמון');
    expect(check('midi')).toContain('To run it again later:');
    expect(check('midi', 'keys', 'he')).toContain('להריץ שוב בהמשך:');
  });

  it('My instruments keeps today\'s rows, now read from the registry (course row by instrument kind)', () => {
    const all = ['ear', 'keys', 'drums', 'guitar', 'bass', 'voice'] as CourseId[];
    const rows = myInstrumentRows(all, 'en');
    expect(rows.map((x) => [x.id, x.group])).toEqual([
      ['keys', 'midi'],
      ['drums', 'midi'],
      ['guitar', 'instrument'],
      ['bass', 'instrument'],
      ['voice', 'input'],
    ]);
    // a learner with Ear only: the two shared rows
    expect(myInstrumentRows(['ear'], 'en').map((x) => x.id)).toEqual(['answers', 'mic']);
  });

  it('no path literal and no course-id literal in the check (registry-driven)', () => {
    const st = readFileSync('src/ui/SetupTiming.tsx', 'utf8');
    expect(st).not.toMatch(/'(Instruments & devices|כלים וציוד|Microphone & timing|מיקרופון ותזמון|Timing calibration|כיול תזמון|Settings|הגדרות)'/);
    const cs = readFileSync('src/ui/CourseStart.tsx', 'utf8');
    const zone = cs.slice(cs.indexOf('const answerChord'), cs.indexOf('function ListenCheck('));
    expect(zone).toContain('<SetupTiming');
    expect(zone).not.toMatch(/course\s*===|course as|SETUP_TX|LISTENING|'(keys|guitar|bass|drums|ear)'/);
    expect(cs).not.toContain('SETUP_TX');
    const ss = readFileSync('src/ui/SettingsScreen.tsx', 'utf8');
    expect(ss).not.toContain('ROW_OF');
    expect(ss).toContain('myInstrumentRows(');
  });
});
