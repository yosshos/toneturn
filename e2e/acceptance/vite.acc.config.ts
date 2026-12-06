import { defineConfig, mergeConfig, type ConfigEnv, type UserConfig } from 'vite';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import base from '../../vite.config';

// The acceptance matrix's dev server: the app's own config, plus — for a checkout in an agent worktree whose
// node_modules live in the main checkout — the parent folders on the serving allow-list (fonts), and no error overlay
// over the screenshots.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export default defineConfig((env: ConfigEnv) =>
  mergeConfig((base as (e: ConfigEnv) => UserConfig)(env), {
    server: { fs: { allow: [ROOT, resolve(ROOT, '..', '..', '..')] }, hmr: { overlay: false } },
  }),
);
