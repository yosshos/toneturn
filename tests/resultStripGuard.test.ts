// Owner-approved 2026-12-23 (docs/mockups/result-strip-2026-12-23, variant A): after a take there is ONE result element, in every
// module: ui/kit/result.tsx. The toast pill, the hands-free bar, the big result card, the level test's own strip and a second Next /
// Play pair are gone; a new one fails here.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; });
const SRC = files('src').filter((f) => /\.(tsx?|css)$/.test(f)).map((f) => ({ f: f.replace(/\\/g, '/'), s: readFileSync(f, 'utf8') }));
const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
// (dev/PauseMock.tsx: the owner-approved mockup of the pause strip, #/dev/pausemock: it draws the kit's classes on purpose, to be seen; no screen does)
const MOCKUP = 'src/ui/dev/PauseMock.tsx';
const has = (re: RegExp) => SRC.filter((x) => x.f !== MOCKUP && re.test(code(x.s))).map((x) => x.f);

describe('one result element', () => {
  it('the old ones are gone: the toast, the hands-free bar, the level test bar and review, the verdict medal', () => {
    for (const re of [/\bk-toast\b/, /<Toast\b/, /\bpc-toast\b/, /data-hf-bar/, /data-hf-toast/, /data-hf-next/, /data-piece-toast/, /\bGoOnBar\b/, /\bgo-on\b(?!')/, /\blt2-rev\b/, /\blt2-areacard\b/, /\btr-verdict\b/, /\btr-medal\b/]) expect(has(re), String(re)).toEqual([]);
  });
  it('the strip is drawn by the kit alone, and used by the drills\' result and the piece coach', () => {
    expect(has(/className=\{?[`"']k-res\b/)).toEqual(['src/ui/dev/PauseMock.tsx', 'src/ui/kit/result.tsx']);
    // (PauseMock: the mockup of the pause strip, a dev page; StepDownGallery: a dev page; SessionGraph's own ResultStrip is a chart of a session's takes at its end)
    expect(has(/<ResultStrip\b/).sort()).toEqual(['src/ui/Pieces.tsx', 'src/ui/TakeReview.tsx', 'src/ui/dev/PauseMock.tsx', 'src/ui/dev/StepDownGallery.tsx', 'src/ui/session/SessionGraph.tsx'].sort());
    // (the drills' runs, the coach session, the loop, the level test: all through TakeReview; the galleries: dev pages)
    expect(has(/<TakeReview\b/).sort()).toEqual(['src/ui/Drills.tsx', 'src/ui/dev/ExprGallery.tsx', 'src/ui/dev/MarksGallery.tsx']);
  });
  it('one listener for "any key: now": the strip\'s own (the sung test has its own screens)', () => {
    expect(has(/\buseGoOn\(/).filter((f) => !/anyNote|Vocal|VoiceTimed/.test(f))).toEqual(['src/ui/kit/result.tsx']);
  });
  it('how many errors are allowed is worked out in one function: the bar', () => {
    expect(has(/(function|const) errorsAllowed\b/)).toEqual(['src/engine/verdict/bar.ts']);
  });
});
