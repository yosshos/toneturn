import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { sameBuild } from '../src/pwa';

// Owner 2026-12-13: after a refresh the page already runs the new version, yet "Update" showed and tapping it gave the
// same version. A waiting worker of the page's own build is adopted quietly: no button, no reload.
describe('update button only for a different build', () => {
  it('the same commit is not an update; another commit is; unknown or dev never auto-adopts', () => {
    expect(sameBuild('abc1234', 'abc1234-202612131635')).toBe(true);
    expect(sameBuild('abc1234', 'def5678-202612131635')).toBe(false);
    expect(sameBuild('abc1234', null)).toBe(false);
    expect(sameBuild('dev', 'dev-202612131635')).toBe(false);
  });
  it('the worker answers a VERSION question on the message port', () => {
    const sw = readFileSync('src/sw-template.js', 'utf8');
    expect(sw).toMatch(/e\.ports && e\.ports\[0\]\) e\.ports\[0\]\.postMessage\(msg\)/);
    const pwa = readFileSync('src/pwa.ts', 'utf8');
    expect(pwa).not.toMatch(/controller\) set\(\{ updateReady: true \}\)/);
  });
});
