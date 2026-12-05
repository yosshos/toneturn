// SPEC-EAR-SUNG-CHORD §3.2.4 (S1 of round 12, S4 of round 13, S1 / N4 of round 14): the wiring guard of the staff
// signal. The controller test (staffReady.test.ts) sends the signal itself, so it cannot see a missing link; without
// the signal every sung question waits 1.5 s in silence and every other test stays green. So this reads the code and
// checks the whole chain — ScoreView onStatus('drawn' | 'failed') → SungStaff (vf) → onReady → Lesson →
// ctrl.staffReady(q.id), and Vocal's latch with its wait BEFORE the take goes live — and then proves itself: the
// same guard runs on copies of the code each missing one link, and every copy must fail.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

type Src = { lesson: string; sung: string; score: string; vocal: string; ctrl: string };

const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const REAL: Src = {
  lesson: read('src/ui/Lesson.tsx'),
  sung: read('src/ui/SungStaff.tsx'),
  score: read('src/ui/ScoreView.tsx'),
  vocal: read('src/ui/Vocal.tsx'),
  ctrl: read('src/game/controller.ts'),
};

/** Each JSX element `<Tag …>` / `<Tag … />` (its opening tag, braces balanced). */
function elements(src: string, tag: string): string[] {
  const out: string[] = [];
  let i = 0;
  while ((i = src.indexOf(`<${tag}`, i)) >= 0) {
    if (/[A-Za-z0-9]/.test(src[i + tag.length + 1] ?? '')) {
      i++;
      continue;
    }
    let depth = 0;
    let j = i + 1;
    for (; j < src.length; j++) {
      const ch = src[j];
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      else if (depth === 0 && ch === '>') break;
    }
    out.push(src.slice(i, j + 1));
    i = j;
  }
  return out;
}

/** The body `{…}` of the function whose header starts with `sig`: after its parameter list (parens balanced). */
function body(src: string, sig: string): string {
  const i = src.indexOf(sig);
  if (i < 0) return '';
  let j = src.indexOf('(', i);
  for (let d = 0; j < src.length; j++) {
    if (src[j] === '(') d++;
    else if (src[j] === ')' && --d === 0) break;
  }
  j = src.indexOf('{', j);
  const s = j;
  for (let d = 0; j < src.length; j++) {
    if (src[j] === '{') d++;
    else if (src[j] === '}' && --d === 0) break;
  }
  return src.slice(s, j + 1);
}

export function wiringErrors(x: Src): string[] {
  const errs: string[] = [];
  // Lesson: both sites mount a staff per question and pass its signal on; the staff knows when a take is live
  const sites = elements(x.lesson, 'LessonSungStaff');
  if (sites.length !== 2) errs.push(`Lesson: ${sites.length} <LessonSungStaff (want 2)`);
  for (const e of sites) {
    if (!e.includes('key={q.id}')) errs.push('Lesson: a <LessonSungStaff without key={q.id}');
    if (!e.includes('onReady={() => ctrl?.staffReady(q.id)}')) errs.push('Lesson: a <LessonSungStaff without onReady → ctrl.staffReady(q.id)');
  }
  const lss = elements(body(x.lesson, 'function LessonSungStaff('), 'SungStaff');
  if (lss.length !== 1 || !lss[0].includes('onReady={onReady}')) errs.push('LessonSungStaff: <SungStaff without onReady={onReady}');
  if (lss.length !== 1 || !lss[0].includes("live={v.mic !== 'off'}")) errs.push("LessonSungStaff: <SungStaff without live={v.mic !== 'off'}");
  if (!/\bwaitForStaff: true\b/.test(x.lesson)) errs.push('Lesson: the controller is made without waitForStaff: true');

  // SungStaff: ScoreView's status sets vf (no no-op handler), vf feeds the view, and onReady fires from emitReady only
  if (!/const \[vf, setVf\] = useState<StaffVf>\('loading'\)/.test(x.sung)) errs.push("SungStaff: no vf state starting at 'loading'");
  const views = elements(x.sung, 'ScoreView');
  if (!views.length || !views.every((e) => e.includes('onStatus={setVf}'))) errs.push('SungStaff: <ScoreView without onStatus={setVf}');
  if (!/sungStaffView\(\s*prevShow\.current,\s*\{\s*vf,\s*live,/.test(x.sung)) errs.push('SungStaff: vf / live do not feed sungStaffView');
  const calls = [...x.sung.matchAll(/\bonReady\?*\.?\(\)/g)].length;
  const gated = [...x.sung.matchAll(/if \(emitReady && !readySent\.current\) \{\s*readySent\.current = true;\s*onReady\?\.\(\);\s*\}/g)].length;
  if (gated < 1) errs.push('SungStaff: onReady is never called from the emitReady branch');
  if (calls !== gated) errs.push('SungStaff: onReady called outside the emitReady branch');
  if (!/\{show === 'standin' && <StandinStaff /.test(x.sung)) errs.push('SungStaff: the stand-in is not tied to the view');

  // ScoreView: the drawn status after the drawing, the failed one never from an unmounted view
  const ti = x.score.indexOf('void loadVF()');
  const then = ti < 0 ? '' : x.score.slice(x.score.indexOf('.then(', ti), x.score.indexOf('.catch(', ti));
  const cat = ti < 0 ? '' : x.score.slice(x.score.indexOf('.catch(', ti), x.score.indexOf('return () =>', ti));
  if (!then.includes('setFailed(false)')) errs.push('ScoreView: no setFailed(false) on success');
  const sd = then.indexOf('setDrawn(');
  const od = then.indexOf("onStatus?.('drawn')");
  if (sd < 0 || od < sd) errs.push("ScoreView: no onStatus?.('drawn') after setDrawn");
  if (!/if \(!cancelled\) \{[^}]*onStatus\?\.\('failed'\)/.test(cat)) errs.push("ScoreView: the catch does not report 'failed' under if (!cancelled)");

  // Vocal: a staff per item with its own signal; the take waits for it after unlock and BEFORE going live
  const vs = elements(x.vocal, 'SungStaff');
  if (!vs.some((e) => e.includes('key={item.id}') && e.includes("live={phase === 'calibrating' || phase === 'listening' || phase === 'singing'}") && e.includes('onReady={() => staffLatch.current.signal(item.id)}')))
    errs.push('Vocal: <SungStaff without key / live / onReady → staffLatch');
  // (line comments out: only code counts for the order)
  const take = body(x.vocal, 'const take = async () => {').replace(/^\s*\/\/[^\n]*\n/gm, '');
  const iu = take.indexOf('await piano.unlock()');
  const iw = take.indexOf('await staffLatch.current.wait(item.id, c.signal, abortableSleep)');
  const il = take.indexOf("setPhase('listening')");
  if (iw < 0) errs.push('Vocal: take() does not wait for the staff');
  else {
    if (iu < 0 || iw < iu) errs.push('Vocal: the staff wait comes before piano.unlock()');
    if (il < 0 || il < iw) errs.push("Vocal: the staff wait comes after setPhase('listening') (the take is live: the drawing would wait for the next take)");
    if (!/if \(vocalStaff\) \{\s*try \{\s*await staffLatch\.current\.wait\(/.test(take)) errs.push('Vocal: the wait is not limited to items with a staff');
  }
  // a take waiting for the staff must not outlive its item: moving on aborts it
  const nextBody = body(x.vocal, 'const next = () => {').replace(/^\s*\/\/[^\n]*\n/gm, '');
  if (!/^\{\s*ctl\.current\?\.abort\(\);/.test(nextBody)) errs.push('Vocal: next() does not abort the running take first');

  // controller: the wait sits before the stimulus, only for a drawn staff, only with waitForStaff, on its clock
  const rq = body(x.ctrl, 'private async runQuestion(');
  const cw = rq.indexOf('this.staffLatch.wait(q.id, signal, (ms, s) => this.ad.clock.sleep(ms, s))');
  const cs = rq.indexOf('this.playStim(q.stimulus');
  if (cw < 0 || cs < 0 || cs < cw) errs.push('controller: no staff wait before the stimulus (on this.ad.clock)');
  if (!/if \(this\.cfg\.waitForStaff && \(q\.kind === 'sing-seq' \|\| q\.kind === 'sing-run'\) && seqPulse\(q\) !== null\) \{/.test(rq)) errs.push('controller: the wait is not gated on waitForStaff and a drawn staff');
  if (!/staffReady\(qid: string\) \{\s*this\.staffLatch\.signal\(qid\);/.test(x.ctrl)) errs.push('controller: staffReady does not signal the latch');
  return errs;
}

/** A copy of the sources with one change; the change must apply (else the self-test would test nothing). */
function mutate(file: keyof Src, from: string | RegExp, to: string, all = false): Src {
  const s = REAL[file];
  const out = typeof from === 'string' ? (all ? s.split(from).join(to) : s.replace(from, to)) : s.replace(from, to);
  if (out === s) throw new Error(`mutation did not apply: ${file} ${String(from)}`);
  return { ...REAL, [file]: out };
}

describe('sung staff wiring guard', () => {
  it('the real code passes', () => {
    expect(wiringErrors(REAL)).toEqual([]);
  });

  const mutations: [string, Src][] = [
    ['key missing at one Lesson site', mutate('lesson', '<LessonSungStaff key={q.id} ', '<LessonSungStaff ')],
    ['onReady missing at one Lesson site', mutate('lesson', / onReady=\{\(\) => ctrl\?\.staffReady\(q\.id\)\}/, '')],
    ['onReady missing at both Lesson sites (r13 mutC)', mutate('lesson', ' onReady={() => ctrl?.staffReady(q.id)}', '', true)],
    ['the second site (sing-run) without onReady', mutate('lesson', ' hide={false} onReady={() => ctrl?.staffReady(q.id)}', ' hide={false}')],
    ['LessonSungStaff drops onReady', mutate('lesson', '      onReady={onReady}\n', '')],
    ['LessonSungStaff drops live', mutate('lesson', "      live={v.mic !== 'off'}\n", '')],
    ['Lesson without waitForStaff', mutate('lesson', 'waitForStaff: true,', 'waitForStaff: false,')],
    ["ScoreView without onStatus?.('drawn')", mutate('score', "        onStatus?.('drawn');\n", '')],
    ["ScoreView's catch without if (!cancelled)", mutate('score', /if \(!cancelled\) \{\n(\s*)setFailed\(true\);\n\s*onStatus\?\.\('failed'\);\n\s*\}/, "setFailed(true);\n$1onStatus?.('failed');")],
    ['ScoreView without setFailed(false)', mutate('score', '        setFailed(false);\n', '')],
    ['SungStaff: a no-op onStatus (vf never becomes drawn)', mutate('sung', 'onStatus={setVf}', 'onStatus={() => {}}')],
    ['SungStaff: onReady never called', mutate('sung', '      onReady?.();\n', '      void 0;\n')],
    ['SungStaff: onReady called outside emitReady', mutate('sung', '  const layout = useMemo(', '  if (live) onReady?.();\n  const layout = useMemo(')],
    ['SungStaff: ScoreView without onStatus', mutate('sung', ' onStatus={setVf}', '')],
    ['Vocal: SungStaff without key', mutate('vocal', '      key={item.id}\n', '')],
    ['Vocal: SungStaff without onReady', mutate('vocal', '      onReady={() => staffLatch.current.signal(item.id)}\n', '')],
    ['Vocal: SungStaff without live', mutate('vocal', "      live={phase === 'calibrating' || phase === 'listening' || phase === 'singing'}\n", '')],
    [
      "Vocal: the wait after setPhase('listening') (round 14 S1)",
      (() => {
        const m = mutate('vocal', "    const ref = referenceEvents(item, shownTargets);\n    setPhase('listening');\n", '');
        return { ...m, vocal: m.vocal.replace('    await piano.unlock();\n', "    await piano.unlock();\n    const ref = referenceEvents(item, shownTargets);\n    setPhase('listening');\n") };
      })(),
    ],
    ['Vocal: next() does not abort the take', mutate('vocal', '    ctl.current?.abort();\n    if (multiNote(item) && noteIdx < noteCount - 1) {', '    if (multiNote(item) && noteIdx < noteCount - 1) {')],
    ['Vocal: no wait in take()', mutate('vocal', 'await staffLatch.current.wait(item.id, c.signal, abortableSleep);', 'void 0;')],
    [
      'controller: the wait after the stimulus',
      (() => {
        const m = mutate('ctrl', /\n\s*\/\/ SPEC-EAR-SUNG-CHORD §3\.2\.4: the staff is on screen[^\n]*\n\s*if \(this\.cfg\.waitForStaff[\s\S]*?\n {6}\}\n/, '\n');
        const wait = "      if (this.cfg.waitForStaff && (q.kind === 'sing-seq' || q.kind === 'sing-run') && seqPulse(q) !== null) {\n        await this.staffLatch.wait(q.id, signal, (ms, s) => this.ad.clock.sleep(ms, s));\n      }\n";
        return { ...m, ctrl: m.ctrl.replace('      await this.playStim(q.stimulus, signal);\n', `      await this.playStim(q.stimulus, signal);\n${wait}`) };
      })(),
    ],
    ['controller: the wait not gated on waitForStaff', mutate('ctrl', 'if (this.cfg.waitForStaff && (q.kind', 'if ((q.kind')],
    ['controller: staffReady does nothing', mutate('ctrl', '    this.staffLatch.signal(qid);\n', '    void qid;\n')],
  ];

  for (const [name, src] of mutations)
    it(`self-test: fails on "${name}"`, () => {
      expect(wiringErrors(src).length, name).toBeGreaterThan(0);
    });
});
