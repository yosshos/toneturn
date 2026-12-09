import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string };
const commit = (() => {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return 'dev';
  }
})();
const buildTime = new Date().toISOString();

/** Built files of the on-device narrator (Kokoro worker + onnxruntime WASM). Keep in step with the service worker. */
const VOICE_FILE = /\/assets\/(kokoroWorker-[^/]*\.js|ort-wasm[^/]*\.wasm)$/;

/** Emit sw.js with the version and the exact list of built files to precache. */
function serviceWorker(): Plugin {
  let base = '/';
  return {
    name: 'toneturn-sw',
    apply: 'build',
    configResolved(c) {
      base = c.base;
    },
    generateBundle(_opts, bundle) {
      const files = Object.keys(bundle).map((f) => `${base}${f}`);
      // The Kokoro narrator (0.65): its worker (≈2 MB) and onnxruntime's WASM (≈21 MB) are never precached — they load
      // only when an English line is first spoken, then live in the service worker's voice cache across versions.
      const voice = files.filter((f) => VOICE_FILE.test(f));
      // Classical library scores (src/content/library/*.musicxml, ≈10 MB in all) are not precached either: each loads
      // when its piece is opened and then stays in the runtime cache.
      const libraryScores = new Set(
        Object.entries(bundle)
          .filter(([, c]) => c.type === 'chunk' && c.moduleIds.length > 0 && c.moduleIds.every((id) => /[\\/]content[\\/]library[\\/][^\\/]+\.musicxml/.test(id)))
          .map(([f]) => `${base}${f}`),
      );
      // The composer portraits (public/composers, ≈150 KB, scripts/portraits/build.py) go with the app shell: the library
      // shows them offline from the first visit.
      const portraitsDir = fileURLToPath(new URL('./public/composers', import.meta.url));
      const portraits = existsSync(portraitsDir) ? readdirSync(portraitsDir).filter((f) => f.endsWith('.webp')).map((f) => `${base}composers/${f}`) : [];
      const precache = [base, `${base}index.html`, `${base}icon.svg`, `${base}favicon.svg`, `${base}manifest.webmanifest`, ...files.filter((f) => /\.(js|css|woff2)$/.test(f) && !/AvatarStudio|three/i.test(f) && !VOICE_FILE.test(f) && !libraryScores.has(f)), ...portraits];
      const tpl = readFileSync(new URL('./src/sw-template.js', import.meta.url), 'utf-8');
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: tpl
          .replaceAll('__BASE__', base)
          .replaceAll('__VERSION__', pkg.version)
          .replaceAll('__BUILD__', `${commit}-${buildTime.replace(/[^0-9]/g, '').slice(0, 12)}`)
          .replace('__PRECACHE__', JSON.stringify(precache))
          .replace('__VOICE_FILES__', JSON.stringify(voice)),
      });
    },
  };
}

// `--mode https` adds a self-signed certificate so phones on the LAN get a
// secure context (required for microphone + speech recognition).
export default defineConfig(({ mode }) => ({
  // GitHub Pages serves the app under /toneturn/; local dev and preview use /.
  base: process.env.BASE_PATH ?? '/',
  // the JSX runtime with the translation step for the translated locales (src/i18n/jsx, docs/SPEC-I18N.md)
  plugins: [react({ jsxImportSource: '@tt/jsx' }), serviceWorker(), ...(mode === 'https' ? [basicSsl()] : [])],
  resolve: { alias: [{ find: /^@tt\/jsx\/(.*)$/, replacement: fileURLToPath(new URL('./src/i18n/jsx/$1', import.meta.url)) }] },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_COMMIT__: JSON.stringify(commit),
    __APP_BUILT__: JSON.stringify(buildTime),
  },
  // Agents' worktrees live under .claude/ — the dev server must not watch them (each edit there reloaded every open page).
  server: { port: 5173, watch: { ignored: ['**/.claude/**', '**/test-results/**', '**/playwright-report/**'] } },
  // one copy of the translator: the JSX runtime is never pre-bundled apart from src/i18n/translate.ts
  optimizeDeps: { entries: ['index.html'], exclude: ['@tt/jsx/jsx-runtime', '@tt/jsx/jsx-dev-runtime'] },
  // Code split (zoom-out D/E): the screens load on demand (src/ui/lazyScreens.ts). Everything the first screen needs
  // goes into ONE initial chunk ('app', the $initial modules) so its stylesheet keeps the old cascade order and the
  // first open makes few requests; React and Supabase get stable vendor chunks of their own (unchanged across app
  // releases, so the HTTP cache keeps them). Every chunk is precached by the service worker below.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
            { name: 'vendor-supabase', test: /node_modules[\\/](@supabase|tslib)[\\/]/, priority: 20 },
            { name: 'app', tags: ['$initial'], priority: 10 },
          ],
        },
      },
    },
  },
  // The Kokoro worker is an ES module worker (it imports onnxruntime-web).
  worker: { format: 'es' },
  test: {
    include: ['tests/**/*.test.ts'],
    // load speed 2: the lazily loaded mini-lessons are in before every test file (src/content/miniStore.ts)
    setupFiles: ['tests/setupMini.ts'],
    environment: 'node',
    // The generator sweeps (every topic × level, every drill × key) are heavy when 80+ files run in parallel.
    testTimeout: 30000,
  },
}));
