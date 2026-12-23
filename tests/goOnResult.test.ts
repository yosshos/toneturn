// Owner report 2026-12-22: in the level test the result of every check was gone in about two seconds. A result now stays
// until the learner goes on: any key or the pedal (never the tail of the take), Next, Space / Enter; by microphone never a note.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GO_ON_QUIET_MS, GoOnGate } from '../src/ui/anyNote';

const src = (f: string) => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const Q = GO_ON_QUIET_MS;

describe('the go-on gate: the tail of the take never turns the page', () => {
  it('a press after the quiet time goes on; one inside it does not, and starts the quiet time again from its release', () => {
    expect(new GoOnGate(0, false).press(Q)).toBe(true);
    const g = new GoOnGate(0, false);
    expect(g.press(Q - 1)).toBe(false);
    g.release(Q + 200, false);
    expect(g.press(Q + 200 + Q - 1)).toBe(false);
    g.release(3 * Q, false);
    expect(g.press(4 * Q)).toBe(true);
  });
  it('a chord or a pedal still held from the take: nothing counts until all of it is up and quiet', () => {
    const g = new GoOnGate(0, true);
    expect(g.press(10 * Q)).toBe(false);
    g.release(10 * Q + 50, true); // one key up, the chord still down
    expect(g.press(20 * Q)).toBe(false);
    g.release(20 * Q, false);
    expect(g.press(20 * Q + Q)).toBe(true);
  });
  it('a line that runs on past the take (a note every half second) never goes on by itself', () => {
    const g = new GoOnGate(0, false);
    for (let t = 300; t < 20_000; t += 500) {
      expect(g.press(t)).toBe(false);
      g.release(t + 250, false);
    }
  });
});

describe('every level-test result waits', () => {
  it('the playing test: no timer, no countdown, no Pause; the one result strip with Next', () => {
    const d = src('Drills.tsx');
    const t = d.slice(d.indexOf('function SectionLevelTest('), d.indexOf('function LevelTestResultView('));
    expect(t.length).toBeGreaterThan(1000);
    // the one timeout left hands the finished test over to its result screen
    expect(t.match(/setTimeout\([^\n]*/g)).toEqual([expect.stringContaining('finish(nx.state')]);
    expect(t).not.toMatch(/setInterval|lt2-auto|autoAt|data-lt-pause/);
    const r = t.slice(t.indexOf('{last && review && ('));
    expect(r).toMatch(/^\{last && review && \(\s*<TakeReview[\s\S]*?input=\{byMic \? 'mic'[\s\S]*?onNext=\{\(\) => advanceTo\(review\)\}/);
    expect(r.slice(0, r.indexOf('</TakeReview>'))).not.toMatch(/flow=|clock/);
  });
  it('the sung test: both take screens wait too, and a sung note never goes on', () => {
    for (const f of ['Vocal.tsx', 'VoiceTimed.tsx']) {
      expect(src(f), f).toMatch(/useGoOn\(!!test && phase === 'result'[^\n]*, false\);/);
      expect(src(f), f).not.toMatch(/setTimeout\(\(\) => test\.onTake/);
    }
  });
  it('the old layers are gone from the styles', () => {
    for (const f of ['../studio-rest.css', '../drills.css']) expect(src(f), f).not.toMatch(/lt2-auto|lt2-ring|\.go-on|lt2-rev|lt2-next|lt2-areacard/);
  });
});
