import { defineConfig, devices } from '@playwright/test';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The practice-loop acceptance matrix (e2e/acceptance/*.spec.ts): the learner's real flow on piano with a stub MIDI
// keyboard, judged by what the browser shows and the sounds the app schedules. Its own dev server (port 5187, this
// checkout), so a second Playwright run elsewhere never serves it another tree's code. At most 2 workers.
//   npx playwright test -c e2e/acceptance/acceptance.config.ts
// Each check records its verdict (PASS / PARTIAL / FAIL / MANUAL) as a test annotation; the JSON report
// (test-results/acceptance/report.json) is what scripts turn into the acceptance table.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = Number(process.env.ACC_PORT ?? 5187);
export default defineConfig({
  testDir: '.',
  testMatch: /.*\.spec\.ts$/,
  outputDir: resolve(ROOT, 'test-results', 'acceptance', 'run'),
  timeout: 240_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: 2,
  reporter: [['list'], ['json', { outputFile: resolve(ROOT, 'test-results', 'acceptance', process.env.ACC_REPORT ?? 'report.json') }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
    permissions: ['midi'],
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] },
  },
  projects: [{ name: 'acceptance', use: { ...devices['Desktop Chrome'], viewport: process.env.ACC_W ? { width: Number(process.env.ACC_W), height: Number(process.env.ACC_H ?? 800) } : { width: 390, height: 844 }, channel: 'chrome' } }],
  webServer: {
    command: `npx vite --config e2e/acceptance/vite.acc.config.ts --configLoader runner --port ${PORT} --strictPort`,
    cwd: ROOT,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
