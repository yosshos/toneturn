import { defineConfig, mergeConfig, type ConfigEnv, type UserConfig } from 'vite';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import acc from '../acceptance/vite.acc.config';

// The played runs' own dev server (e2e/play/run.mjs starts and stops it): the acceptance server's config (fonts served to a
// worktree, no error overlay), with a cache of its own and no file watching — an edit elsewhere never reloads the page in the
// middle of a take. A code change is seen by the next run.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export default defineConfig((env: ConfigEnv) =>
  mergeConfig((acc as (e: ConfigEnv) => UserConfig)(env), { root: ROOT, cacheDir: resolve(ROOT, 'test-results', 'vite-play'), server: { watch: null, hmr: false } }),
);
