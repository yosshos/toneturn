// Seen in a played run 2026-12-25: every live lead sheet on a wide screen went down with "destroy is not a function". An effect written
// `useEffect(() => onPlan?.(plan), …)` gives React whatever the host's function returns as the effect's clean-up, and one host returned
// `false`. No server render runs an effect, so the source is held: an effect never returns what a host's callback (`onX`) gives back.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it("an effect never hands a host callback's return value to React", () => {
  const files = (function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(`${dir}/${x.name}`) : /\.tsx?$/.test(x.name) ? [`${dir}/${x.name}`] : []));
  })('src/ui');
  const bad = files.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/use(?:Layout)?Effect\(\s*\(\)\s*=>\s*(?:[\w.]+\.)?(on[A-Z]\w*|\w*[cC]b(?:\.current)?)\?\.\(/g)].map((m) => `${f}: ${m[0]}`));
  expect(bad).toEqual([]);
});
