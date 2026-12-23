import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';

// The played runs (npm run play:short / play:full): the piano app played in real time on a virtual MIDI keyboard. Started by
// e2e/play/run.mjs only (it holds the lock, the server and the memory guard). The files end in .play.ts, so neither the
// normal e2e run (*.spec.ts) nor vitest (tests/) picks them up. One browser, one worker, never a retry: a second try would
// hide what the first one met. Logs and pictures go to PLAY_OUT, outside the folder Playwright empties.
if (!process.env.PLAY_URL) throw new Error('Start the played runs with: npm run play:short, npm run play:full, or node e2e/play/run.mjs <scenario>');
const N = (k: string, d: number) => Number(process.env[k] ?? d);
export default defineConfig({
  testDir: '.',
  testMatch: /.*\.play\.ts$/,
  outputDir: resolve(process.env.PLAY_OUT!, '..', '.playwright'),
  timeout: 50 * 60_000,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.PLAY_URL,
    trace: 'off',
    permissions: ['midi'],
    actionTimeout: 15_000,
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] },
  },
  projects: [{ name: 'play', use: { ...devices['Desktop Chrome'], viewport: { width: N('PLAY_W', 1371), height: N('PLAY_H', 738) }, deviceScaleFactor: N('PLAY_DSF', 1.4), channel: 'chrome' } }],
});
