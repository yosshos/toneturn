// Corpus runner: find every case under tests/corpus/<instrument>/<case>/, validate its files, decode the audio, run the
// app's graders (graders.ts) and write a report (test-results/corpus-report.{json,md}, git-ignored).

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CorpusError, INSTRUMENTS, validateExpected, validateMeta, validateSynth, type CorpusExpected, type CorpusMeta } from './schema';
import { decodeWav, encodeWav, resample, toMono } from './wav';
import { CONTEXT_RATE, isContextRate } from './capture';
import { gradeCase, type GradeOutcome } from './graders';
import { synthesize } from './synth';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const CORPUS_DIR = resolve(HERE);
export const REPORT_DIR = resolve(HERE, '../../test-results');

export type CaseVerdict = 'PASS' | 'FAIL' | 'SKIP' | 'KNOWN-FAIL' | 'FIXED?' | 'INVALID';

export interface CaseReport {
  id: string;
  instrument: string;
  kind: string | null;
  verdict: CaseVerdict;
  status: 'active' | 'known-fail' | null;
  synthetic: boolean;
  reason?: string;
  room?: string;
  device?: string;
  audio?: { file: string; sampleRate: number; channels: number; bits: number; format: string; seconds: number; resampledTo?: number };
  numbers: GradeOutcome['numbers'];
  lines: string[];
  via: string[];
  ms: number;
}

export interface CorpusReport {
  generatedAt: string;
  cases: CaseReport[];
  summary: Record<CaseVerdict, number> & { total: number; real: number; synthetic: number };
}

const readJson = (p: string, where: string): unknown => {
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch (e) {
    throw new CorpusError(`${where}/${p.split(/[\\/]/).pop()}: not valid JSON (${(e as Error).message})`);
  }
};

/** Every case folder: tests/corpus/<instrument>/<case>/ holding an expected.json. */
export function findCases(root = CORPUS_DIR): string[] {
  const out: string[] = [];
  for (const inst of readdirSync(root)) {
    const d = join(root, inst);
    if (!statSync(d).isDirectory()) continue;
    for (const c of readdirSync(d)) {
      const cd = join(d, c);
      if (statSync(cd).isDirectory() && (existsSync(join(cd, 'expected.json')) || existsSync(join(cd, 'meta.json')))) out.push(cd);
    }
  }
  return out.sort();
}

/** Audacity label export: "start<TAB>end<TAB>text" per line, seconds → ms (label starts). */
export function parseLabels(text: string, where: string): number[] {
  const out: number[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim() || line.startsWith('\\')) return; // "\" lines = Audacity's spectral-selection rows
    const t = Number(line.split('\t')[0].replace(',', '.'));
    if (!Number.isFinite(t)) throw new CorpusError(`${where}: label line ${i + 1} does not start with a time in seconds: ${JSON.stringify(line)}`);
    out.push(Math.round(t * 1000 * 10) / 10);
  });
  return out;
}

interface Loaded {
  expected: CorpusExpected;
  meta: CorpusMeta;
  samples: Float32Array;
  sampleRate: number;
  audio: NonNullable<CaseReport['audio']>;
  labels: number[] | null;
}

export function loadCase(dir: string, root = CORPUS_DIR): Loaded {
  const id = relative(root, dir).replace(/\\/g, '/');
  const inst = id.split('/')[0];
  if (!INSTRUMENTS.includes(inst as never)) throw new CorpusError(`${id}: the first folder must be an instrument (${INSTRUMENTS.join(', ')}), got "${inst}"`);
  if (!existsSync(join(dir, 'expected.json'))) throw new CorpusError(`${id}: expected.json is missing`);
  if (!existsSync(join(dir, 'meta.json'))) throw new CorpusError(`${id}: meta.json is missing`);
  const expected = validateExpected(readJson(join(dir, 'expected.json'), id), id);
  const meta = validateMeta(readJson(join(dir, 'meta.json'), id), id);
  if (meta.instrument !== inst) throw new CorpusError(`${id}/meta.json: instrument "${meta.instrument}" does not match the folder "${inst}"`);
  const wavs = readdirSync(dir).filter((f) => /\.wav$/i.test(f));
  let bytes: Uint8Array;
  let file: string;
  if (expected.audio || wavs.length) {
    file = expected.audio ?? wavs[0];
    if (!expected.audio && wavs.length > 1) throw new CorpusError(`${id}: ${wavs.length} .wav files (${wavs.join(', ')}); name the take in expected.json "audio"`);
    if (!existsSync(join(dir, file))) throw new CorpusError(`${id}: audio file "${file}" not found`);
    bytes = new Uint8Array(readFileSync(join(dir, file)));
  } else if (existsSync(join(dir, 'synth.json'))) {
    // A synthetic placeholder: generated now, encoded to an in-memory WAV, then decoded like a real file.
    if (!meta.synthetic) throw new CorpusError(`${id}: synth.json without a .wav needs meta.json "synthetic": true`);
    const recipe = validateSynth(readJson(join(dir, 'synth.json'), id), id);
    const { samples, sampleRate } = synthesize(recipe);
    const chans = recipe.channels === 2 ? [samples, samples] : [samples];
    bytes = encodeWav(chans, sampleRate, recipe.format ?? 'pcm16');
    file = `synth.json → ${recipe.generator} (${sampleRate} Hz ${recipe.format ?? 'pcm16'} ${chans.length} ch)`;
  } else throw new CorpusError(`${id}: no .wav file (and no synth.json)`);
  let w;
  try {
    w = decodeWav(bytes);
  } catch (e) {
    throw new CorpusError(`${id}/${file}: ${(e as Error).message}`);
  }
  let samples = toMono(w);
  let sampleRate = w.sampleRate;
  const audio: Loaded['audio'] = { file, sampleRate: w.sampleRate, channels: w.channels, bits: w.bitsPerSample, format: w.format, seconds: Math.round(w.durationSec * 100) / 100 };
  if (!isContextRate(sampleRate)) {
    samples = resample(samples, sampleRate, CONTEXT_RATE);
    sampleRate = CONTEXT_RATE;
    audio.resampledTo = CONTEXT_RATE;
  }
  let labels: number[] | null = null;
  if (expected.kind === 'onsets' && expected.labels) {
    const lp = join(dir, expected.labels);
    if (!existsSync(lp)) throw new CorpusError(`${id}: labels file "${expected.labels}" not found`);
    labels = parseLabels(readFileSync(lp, 'utf8'), `${id}/${expected.labels}`);
  }
  return { expected, meta, samples, sampleRate, audio, labels };
}

export function runCase(dir: string, root = CORPUS_DIR): CaseReport {
  const id = relative(root, dir).replace(/\\/g, '/');
  const t0 = Date.now();
  const inst = id.split('/')[0];
  let L: Loaded;
  try {
    L = loadCase(dir, root);
  } catch (e) {
    return { id, instrument: inst, kind: null, verdict: 'INVALID', status: null, synthetic: false, numbers: {}, lines: [(e as Error).message], via: [], ms: Date.now() - t0 };
  }
  const status = L.expected.status ?? 'active';
  const head = { id, instrument: inst, kind: L.expected.kind, status, synthetic: !!L.meta.synthetic, room: L.meta.room, device: L.meta.device, audio: L.audio, ...(L.expected.reason ? { reason: L.expected.reason } : {}) };
  let g: GradeOutcome;
  try {
    g = gradeCase(L.samples, L.sampleRate, L.expected, L.labels);
  } catch (e) {
    g = { verdict: 'FAIL', numbers: {}, lines: [`✗ grader threw: ${(e as Error).stack ?? e}`], via: [] };
  }
  const verdict: CaseVerdict = g.verdict === 'SKIP' ? 'SKIP' : status === 'known-fail' ? (g.verdict === 'FAIL' ? 'KNOWN-FAIL' : 'FIXED?') : g.verdict;
  return { ...head, verdict, numbers: g.numbers, lines: g.lines, via: g.via, ms: Date.now() - t0 };
}

/** All cases, or those whose id contains `filter` (default: the CORPUS_FILTER environment variable, e.g. "guitar/"). */
export function runCorpus(root = CORPUS_DIR, filter = process.env.CORPUS_FILTER ?? ''): CorpusReport {
  const cases = findCases(root)
    .filter((d) => relative(root, d).replace(/\\/g, '/').includes(filter))
    .map((d) => runCase(d, root));
  const summary = { PASS: 0, FAIL: 0, SKIP: 0, 'KNOWN-FAIL': 0, 'FIXED?': 0, INVALID: 0, total: cases.length, real: 0, synthetic: 0 } as CorpusReport['summary'];
  for (const c of cases) {
    summary[c.verdict]++;
    if (c.synthetic) summary.synthetic++;
    else summary.real++;
  }
  return { generatedAt: new Date().toISOString(), cases, summary };
}

// ───────────────────────────── report ─────────────────────────────

const fmtNums = (n: GradeOutcome['numbers']) =>
  Object.entries(n)
    .map(([k, v]) => `${k} ${v === null ? '—' : v}`)
    .join(', ');

export function reportText(r: CorpusReport): string {
  const s = r.summary;
  const out = [`Recording corpus: ${s.total} case(s) (${s.real} real, ${s.synthetic} synthetic placeholder) — PASS ${s.PASS}, FAIL ${s.FAIL}, KNOWN-FAIL ${s['KNOWN-FAIL']}, FIXED? ${s['FIXED?']}, SKIP ${s.SKIP}, INVALID ${s.INVALID}`];
  for (const c of r.cases) {
    out.push(`  ${c.verdict.padEnd(10)} ${c.id}${c.synthetic ? ' [synthetic]' : ''}${c.kind ? ` (${c.kind})` : ''} ${fmtNums(c.numbers)}`);
    for (const l of c.lines) if (c.verdict !== 'PASS' || l.startsWith('✗')) out.push(`             ${l}`);
    if (c.reason) out.push(`             known gap: ${c.reason}`);
  }
  return out.join('\n');
}

export function reportMarkdown(r: CorpusReport): string {
  const s = r.summary;
  const md = [
    '# Recording corpus report',
    '',
    `Generated ${r.generatedAt}. ${s.total} case(s): ${s.real} real recording(s), ${s.synthetic} synthetic placeholder(s).`,
    '',
    `| PASS | FAIL | KNOWN-FAIL | FIXED? | SKIP | INVALID |`,
    `|---|---|---|---|---|---|`,
    `| ${s.PASS} | ${s.FAIL} | ${s['KNOWN-FAIL']} | ${s['FIXED?']} | ${s.SKIP} | ${s.INVALID} |`,
    '',
    'Synthetic placeholders only prove the pipeline; they say nothing about real phones, rooms or players.',
    '',
    '| Case | Kind | Verdict | Room | Device | Numbers |',
    '|---|---|---|---|---|---|',
    ...r.cases.map((c) => `| ${c.id}${c.synthetic ? ' (synthetic)' : ''} | ${c.kind ?? '—'} | ${c.verdict} | ${c.room ?? '—'} | ${c.device ?? '—'} | ${fmtNums(c.numbers).replace(/\|/g, '/')} |`),
    '',
    '## Details',
    '',
  ];
  for (const c of r.cases) {
    md.push(`### ${c.id} — ${c.verdict}`, '');
    if (c.audio) md.push(`Audio: ${c.audio.file}, ${c.audio.sampleRate} Hz, ${c.audio.channels} ch, ${c.audio.bits}-bit ${c.audio.format}, ${c.audio.seconds} s${c.audio.resampledTo ? ` (resampled to ${c.audio.resampledTo} Hz)` : ''}.`, '');
    if (c.reason) md.push(`Known gap: ${c.reason}`, '');
    for (const l of c.lines) md.push(`- ${l}`);
    if (c.via.length) md.push('', `Graders: ${c.via.join(', ')}.`);
    md.push('');
  }
  return md.join('\n');
}

export function writeReport(r: CorpusReport, dir = REPORT_DIR): { json: string; md: string } {
  mkdirSync(dir, { recursive: true });
  const json = join(dir, 'corpus-report.json');
  const md = join(dir, 'corpus-report.md');
  writeFileSync(json, JSON.stringify(r, null, 2));
  writeFileSync(md, reportMarkdown(r));
  return { json, md };
}
