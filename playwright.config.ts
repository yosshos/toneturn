import { defineConfig, devices } from '@playwright/test';
import { readdirSync, rmSync, statSync } from 'node:fs';

// Each run keeps its artifacts (traces, error context) in a folder of its own. A second run started in the same checkout
// emptied the shared test-results/ under the first one, whose trace recordings then failed with ENOENT
// (.playwright-artifacts-N/traces/…, seen in feedbackUi). The runner names the folder once; its workers inherit it.
// `--output` still overrides it. Run folders older than two days are removed when a run starts.
if (!process.env.PW_RUN_DIR) {
  process.env.PW_RUN_DIR = `test-results/run-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`;
  try {
    for (const d of readdirSync('test-results')) {
      const p = `test-results/${d}`;
      if (d.startsWith('run-') && Date.now() - statSync(p).mtimeMs > 2 * 86_400_000) rmSync(p, { recursive: true, force: true });
    }
  } catch {
    /* no test-results yet */
  }
}

/** Every Drills hub group id (skill-map areas, course sections, repertoire, more): all opened with "Show all". */
const DRILL_GROUPS_ALL = ['byear', 'chordmelody', 'comping', 'coord', 'expression', 'form', 'groove', 'grooves', 'harmony', 'improv', 'lines', 'melody', 'other', 'pitch', 'range', 'reading', 'repertoire', 'rhythm', 'solo', 'styles', 'technique', 'theory', 'time', 'tone', 'touch'];

// Browser E2E with real Chromium. Microphone capture uses Chromium's fake device;
// speech recognition is NOT exercised for real — voice flows run in the labelled simulator (?sim=1).
export default defineConfig({
  testDir: 'e2e',
  outputDir: process.env.PW_RUN_DIR,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: 2, // lessons run in real time (audio + narration); heavy parallelism causes timeouts
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5174',
    trace: 'retain-on-failure',
    // SPEC-INPUT-SOURCE R1: the app enables MIDI by itself only where the browser already granted it (a returning player).
    permissions: ['midi'],
    // Polish 2026-12-08: the Drills hub folds each group to its first families behind "Show all"; the specs open any family
    // from the hub, so they start as a player who opened every group (the hub remembers that per device, DRILL_GROUPS_KEY).
    storageState: { cookies: [], origins: ['http://localhost:5174', 'http://localhost:4174'].map((origin) => ({ origin, localStorage: [{ name: 'toneturn.drillgroups', value: JSON.stringify(DRILL_GROUPS_ALL) }] })) },
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] },
  },
  projects: [
    // 690 px wide (0.51): the suite walks the phone layout (tab bar, menu sheet); e2e/desktop.spec.ts sets its own
    // 1440 / 900 px viewports for the side menu and the tablet rail (SPEC-DESKTOP).
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 690, height: 720 }, channel: 'chrome' } }, // installed Google Chrome (headless): real media stack; the downloaded Chromium is blocked by OS policy here
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'], channel: 'chrome' }, grep: /@mobile/ },
  ],
  webServer: [
    {
      command: 'npx vite --port 5174 --strictPort',
      url: 'http://localhost:5174',
      reuseExistingServer: !process.env.CI,
    },
    {
      // Production build for service-worker / offline tests.
      command: 'npx vite build && npx vite preview --port 4174 --strictPort',
      url: 'http://localhost:4174',
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
