// SPEC-TAKE-VERDICT §6.2 (owner 2026-12-23): no pass share, error count or verdict of a take outside engine/verdict/, and no
// exception missing from the spec's §5. A new grader that opens its own path fails here the day it lands.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { VERDICT_PROFILES } from '../src/engine/verdict/bar';

const SRC = join(__dirname, '..', 'src');
const walk = (d: string): string[] => readdirSync(d).flatMap((x) => (statSync(join(d, x)).isDirectory() ? walk(join(d, x)) : [join(d, x)])).filter((f) => /\.tsx?$/.test(f));
const code = (t: string) => t.split(/\r?\n/).filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
const FILES = walk(SRC).map((p) => ({ file: relative(SRC, p).replace(/\\/g, '/'), text: code(readFileSync(p, 'utf8')) }));
const hits = (re: RegExp, but: (f: string) => boolean = () => false) => FILES.filter((x) => !but(x.file) && re.test(x.text)).map((x) => x.file);

/** Every profile beside THE bar, with the line of §5 that allows it. */
const ALLOWED: Record<string, string> = {
  take: 'the bar',
  sight: '§5 reading at sight: seen for the first time, going on matters more (owner)',
  rulesKept: '§5 improvisation and free comping: no written notes to divide by',
  song: '§5 not in this round: My song',
  rhythm: '§5 not in this round: a tapped tempo (a tool)',
  gameRound: '§5 not in this round: games',
  sungPhrase: '§5 not in this round: voice',
  run: '§5 not in this round: voice',
  sungTake: '§5 not in this round: voice',
  quiz: 'no notes at all: an old ear round of questions, read back as stored',
};

describe('one count, one bar (SPEC-TAKE-VERDICT §6.2)', () => {
  it('every profile is the bar or a named exception, and none carries a note allowance of its own', () => {
    expect(Object.keys(VERDICT_PROFILES).sort()).toEqual(Object.keys(ALLOWED).sort());
    for (const p of Object.values(VERDICT_PROFILES)) expect(Object.keys(p).sort()).toEqual(['almost', 'clean']);
  });
  it('the spec names the same exceptions', () => {
    const spec = readFileSync(join(__dirname, '..', 'docs', 'SPEC-TAKE-VERDICT.md'), 'utf8');
    for (const x of ['Reading at sight', 'Exercises whose unit is a decision', 'Improvisation and free comping', 'Not in this round, same engine later: voice, drums, guitar, bass, games, My song']) expect(spec, x).toContain(x);
  });
  it('the deleted layers stay deleted', () => {
    expect(hits(/\b(?:cleanWrong|almostWrong)\b/)).toEqual([]);
    expect(hits(/profile:\s*'(?:timed|untimed|harris|piece|phrase|looseNotes|voiceLead)'|VERDICT_PROFILES\.(?:timed|untimed|harris|piece|phrase|looseNotes|voiceLead)\b/)).toEqual([]);
    // the second lock: a severity made of the note errors
    const analyze = FILES.find((f) => f.file === 'engine/drills/analyze.ts')!.text;
    expect(analyze).not.toMatch(/F\.push\(noteF\)|\(wrong \+ missing\)/);
    expect(analyze).not.toMatch(/bad === 0 && \[\.\.\.required\]/);
  });
  it('the bar and the count are defined once', () => {
    expect(hits(/\bVERDICT_PROFILES\s*[:=]/)).toEqual(['engine/verdict/bar.ts']);
    expect(hits(/function countErrors\b/)).toEqual(['engine/verdict/count.ts']);
    expect(hits(/\bcountErrors\(/, (f) => f.startsWith('engine/verdict/'))).toEqual(['engine/transcribe.ts']);
  });
  it('a take with written notes gets its accuracy from the count, never from a share of its own', () => {
    // `accuracy = something right / something written` by hand, in every grader but the ones of §5
    const own = hits(/\baccuracy\s*[:=]\s*(?:\w+\s*\?\s*)?[\w.]*(?:ok|right|hit|okN|okCount|kept)\w*\s*\/\s*[\w.]+/i, (f) => f.startsWith('engine/verdict/'));
    const LATER: Record<string, string> = {
      'engine/drills/freeCompAnalyze.ts': '§5 free comping: the share of the rule that was kept, no written notes',
      'engine/drills/drumAnalyze.ts': 'drums: not in this round (§5)',
    };
    expect(own.filter((f) => f.startsWith('engine/drills/') || f.startsWith('engine/piece/')).filter((f) => !LATER[f])).toEqual([]);
  });
  it('no grader decides clean by hand: the verdict of every take grader is verdictOf', () => {
    for (const f of ['engine/drills/analyze.ts', 'engine/drills/rubato.ts', 'engine/drills/voiceLeadAnalyze.ts', 'engine/drills/ctFreeAnalyze.ts', 'engine/drills/rbrDrills.ts', 'engine/drills/guitarFree.ts', 'engine/piece/coach.ts', 'engine/transcribe.ts']) {
      const t = FILES.find((x) => x.file === f)!.text;
      expect(t, f).toMatch(/\bverdictOf\(\{/);
      expect(t.match(/verdict = 'clean'|\? 'clean' : [^;]*'almost'/g) ?? [], f).toEqual([]);
    }
  });
});
