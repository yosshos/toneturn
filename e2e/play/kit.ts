// The played runs' kit: a learner who opens the app in a real browser and plays what it asks for on a virtual MIDI keyboard,
// in real time, writing down after each take what was asked, what was played, the app's OWN verdict and line, the next tempo,
// when Toni spoke, how long the next take took to come and every freeze. What the app must never do is checked from that diary.
// Two kinds of failure are kept apart: `faults` (the app did something it must not) and `script` (this script could not go on).
import { expect, type Page } from '@playwright/test';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { resolve } from 'node:path';
import { boot as bootBrowser, seed } from '../acceptance/kit';
import { startLevel, revealLevel } from '../drillLevels';
import { preparePieces } from '../pieceScreenKit';
import { GROUPS } from '../wideTake';
import type { Looked, Plan, Played } from './player';

export const OUT = process.env.PLAY_OUT ?? 'test-results/play/out';
export const LANG = (process.env.PLAY_LANG ?? 'en') as 'en' | 'he';
/** The seed of every draw of the player's hands: the same number plays the same run. */
const SEED = Number(process.env.PLAY_SEED ?? 264);
const STOP_GB = 0.7;
const SILENT_MS = 30_000;
const FREEZE_MS = 500;
/** A page that stands still this long is a fault. */
export const FROZEN_MS = 3000;
type Player = typeof import('./player');
export const freeGB = () => Math.round((os.freemem() / 2 ** 30) * 100) / 100;
mkdirSync(OUT, { recursive: true });

export interface Row {
  n: number;
  at: number;
  block: string | null;
  item: string;
  title: string;
  kind: string;
  bpm: number;
  /** Onsets a beat (quarters 1, eighths 2). */
  dense: number;
  played: string;
  sent: number;
  wrong: number;
  improvised: boolean;
  late: number;
  /** The timing spread as played, and the app's own reading of the take. */
  sd: number;
  slips: string;
  read: Awaited<ReturnType<Player['metrics']>>;
  verdict: boolean | null;
  line: string;
  /** Ms from the end of the take to Toni's first sound; null = the line was only read (`voiceWhy`). */
  voice: number | null;
  voiceWhy: string | null;
  /** What Toni said, from the app's own record (speech/voiceLog.ts). */
  said: string;
  /** The next take: its item and tempo, and the ms from this take's end until it was armed (its count-in begins). */
  next: string | null;
  nextBpm: number | null;
  wait: number | null;
  pressed: string[];
  freezes: number[];
  gb: number;
  heap: number;
  shot: string | null;
  /** Page time of the take's end (its later lines are looked up from here). */
  end: number;
  since: number;
}
export interface Stop {
  why: 'end' | 'takes' | 'time' | 'left' | 'stuck';
}
export interface DriveOpts {
  /** What the k-th take of this drive is played as (1-based). */
  plan?: (k: number, l: Looked) => Plan;
  takes?: number;
  ms?: number;
  /** Leave the loop when this holds between two takes. */
  until?: (l: Looked) => boolean;
  /** Called before a wanted press; false leaves the button alone. */
  mayPress?: (sel: string) => boolean;
}

/** How long a learner looks at a screen before pressing (ms): what starts by itself gets the time to do so. */
const PATIENCE: Record<string, number> = { '[data-lat-skip]': 700, '[data-drill-play]': 9000, '[data-handoff-go]': 14_000, '[data-brief-ready]': 9000, '[data-wk-go]': 3000, '[data-glance-start]': 45_000, '.coach-demo button': 25_000 };
const CALM_MS = 2800;

export class Run {
  readonly rows: Row[] = [];
  readonly faults: string[] = [];
  readonly script: string[] = [];
  readonly blocks: { name: string; at: number; takes: number; answers: number; presses: string[]; first: number | null }[] = [];
  private readonly t0 = Date.now();
  private lastId = 0;
  private shots = 0;
  private lowest = freeGB();
  private readonly guard: ReturnType<typeof setInterval>;
  answers = 0;
  private lowSince = 0;
  private lowTold = false;
  private covered = false;
  constructor(readonly page: Page, readonly name: string) {
    this.guard = setInterval(() => {
      const gb = freeGB();
      this.lowest = Math.min(this.lowest, gb);
      if (gb >= STOP_GB) (this.lowSince = 0), (this.lowTold = false);
      else this.lowSince ||= Date.now();
    }, 2000);
    page.on('pageerror', (e) => this.fault(`the page threw: ${String(e).slice(0, 200)}`));
    page.on('crash', () => this.script.push('the browser tab crashed'));
    // a new document counts its takes from 1 again, and nothing on it follows the last take of the page that was left
    page.on('domcontentloaded', () => {
      this.lastId = 0;
      const r = this.rows[this.rows.length - 1];
      if (r) r.next ??= 'left';
    });
  }
  /** The page's own memory (JS heap in use, MB). */
  async heap(): Promise<number> {
    try {
      const c = await this.page.context().newCDPSession(this.page);
      await c.send('Performance.enable');
      const { metrics } = await c.send('Performance.getMetrics');
      await c.detach();
      return Math.round((metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0) / 2 ** 20);
    } catch {
      return 0;
    }
  }
  /** Record what the page computes while `fn` runs: the functions it spent the most time under (a freeze's owner), in ms. */
  async profile<T>(fn: () => Promise<T>): Promise<{ value: T; top: string[] }> {
    const c = await this.page.context().newCDPSession(this.page);
    await c.send('Profiler.enable');
    await c.send('Profiler.setSamplingInterval', { interval: 5000 });
    await c.send('Profiler.start');
    const value = await fn();
    const { profile } = await c.send('Profiler.stop');
    await c.detach();
    const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    const parent = new Map(profile.nodes.flatMap((n) => (n.children ?? []).map((k) => [k, n.id] as const)));
    const total = new Map<string, number>();
    (profile.samples ?? []).forEach((id, i) => {
      const ms = (profile.timeDeltas?.[i] ?? 0) / 1000;
      const seen = new Set<string>();
      for (let n: number | undefined = id; n !== undefined; n = parent.get(n)) {
        const f = byId.get(n)!.callFrame;
        const at = f.url.includes('/src/') ? `${f.functionName || '(arrow)'} ${f.url.replace(/^.*\/src\//, 'src/').replace(/\?.*$/, '')}:${f.lineNumber + 1}` : '';
        if (at && !seen.has(at)) seen.add(at), total.set(at, (total.get(at) ?? 0) + ms);
      }
    });
    return { value, top: [...total].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => `${Math.round(v)} ms ${k}`) };
  }
  sec = () => Math.round((Date.now() - this.t0) / 100) / 10;
  log(s: string) {
    const line = `[${this.name} +${this.sec().toFixed(1)}s] ${s}`;
    console.log(line);
    appendFileSync(resolve(OUT, `${this.name}.log`), line + '\n');
  }
  fault(s: string) {
    if (!this.faults.includes(s)) this.faults.push(s);
    this.log(`APP FAULT: ${s}`);
  }
  /** A picture — never while a take plays (a capture holds the page and spoils the take). */
  async shot(tag: string, o: { during?: boolean } = {}): Promise<string | null> {
    if (!o.during && await this.page.evaluate(() => { const t = (window as unknown as { __ttTake?: { ended: boolean } }).__ttTake; return !!t && !t.ended; }).catch(() => true)) return null;
    const path = resolve(OUT, `${this.name}-${String(++this.shots).padStart(3, '0')}-${tag.replace(/[^\w-]+/g, '_').slice(0, 40)}.png`);
    const ok = await this.page.screenshot({ path, timeout: 8000, animations: 'allow', caret: 'initial' }).then(() => true, () => false);
    return ok ? path : null;
  }
  /** Call the player inside the page. */
  async in<K extends keyof Player>(fn: K, ...args: Player[K] extends (...a: infer A) => unknown ? A : never): Promise<Player[K] extends (...a: never[]) => infer R ? Awaited<R> : never> {
    return (await this.page.evaluate(async ([fn, args]) => {
      const m = (await import(/* @vite-ignore */ '/e2e/play/player.ts' as string)) as Record<string, (...a: unknown[]) => unknown>;
      m.install();
      return m[fn as string](...(args as unknown[]));
    }, [fn, args] as const)) as never;
  }
  /** Under the limit for a whole minute the run stops; a shorter dip (the machine's other work) is only noted. */
  private async memory() {
    if (!this.lowSince) return;
    if (!this.lowTold) {
      this.lowTold = true;
      this.log(`memory fell to ${freeGB()} GB (times measured around here are the machine's, not the app's)`);
    }
    if (Date.now() - this.lowSince < 60_000) return;
    const m = `Stopped: under ${STOP_GB} GB of memory free for a minute (now ${freeGB()} GB). This is the machine, not the app: close something and run again.`;
    this.script.push(m);
    await this.finish();
    throw new Error(m);
  }

  /** Play whatever the app asks for, until the drive's end. */
  async drive(o: DriveOpts = {}): Promise<Stop> {
    const { page } = this;
    const from = Date.now();
    let k = 0;
    let quietSince = Date.now();
    let sig = '';
    let press = '';
    let pressAt = 0;
    let armedAt = 0;
    let armedId = 0;
    let pendAt = 0;
    let pendTried = false;
    let begun = false;
    let answered = -1;
    let answerAt = 0;
    let silentTold = false;
    let presses: string[] = [];
    let stuck = 0;
    let overSince = 0;
    const active = () => ((quietSince = Date.now()), (silentTold = false));
    for (;;) {
      await this.memory();
      if (o.ms && Date.now() - from > o.ms) return { why: 'time' };
      const l = await this.in('look').catch(() => null);
      if (!l) {
        await page.waitForTimeout(300);
        continue;
      }
      if (l.end !== null) return { why: 'end' };
      // a block of the workout opened
      if (l.block && this.blocks[this.blocks.length - 1]?.name !== l.block && !l.between) {
        this.blocks.push({ name: l.block, at: this.sec(), takes: 0, answers: 0, presses: [], first: null });
        this.log(`BLOCK ${l.block}`);
        presses = [];
        overSince = 0;
      }
      // (the clock still shows the last block's time-up while the next one opens: a block is over only once it had a take)
      if (l.over && this.blocks[this.blocks.length - 1]?.takes) overSince ||= this.rows.length || 1;
      // the block's time was up and the takes go on: past the take that was running and one more, it is a fault. The learner
      // then sits a take out, which lets the workout go on.
      if (overSince && this.rows.length > overSince + 1) {
        this.fault(`the time of the block "${this.blocks[this.blocks.length - 1]?.name}" was up at take ${overSince} and ${this.rows.length - overSince} takes later it had not handed over`);
        await this.letGo();
        overSince = 0;
        continue;
      }
      const block = this.blocks[this.blocks.length - 1];
      const s = `${l.hash}|${l.between}|${l.press?.sel}|${l.lesson?.index}|${l.lesson?.phase}|${l.text.replace(/\d+:\d\d|\d+/g, '#').slice(0, 200)}`;
      if (s !== sig) {
        sig = s;
        active();
        if (!l.take || l.take.ended) this.log(`screen ${l.hash}${l.between ? ` between(${l.between})` : ''} ${l.press ? `[${l.press.text}]` : ''} scroll ${l.scroll.join('/')} ${l.text.slice(0, 170)}`);
      }
      // ── a take ──
      if (l.take && l.take.id > this.lastId && !l.take.ended && armedId !== l.take.id) {
        armedId = l.take.id;
        armedAt = Date.now();
        active();
      }
      if (l.take && l.take.id > this.lastId && l.take.live) {
        k++;
        const plan = o.plan?.(k, l) ?? { how: 'clean' };
        plan.seed ??= SEED;
        await this.link(l.take.itemId, l.take.bpm, armedAt, presses, l.take.dense);
        const p = await this.in('playTake', plan, begun);
        begun = false;
        this.lastId = p.id;
        if (block) block.first ??= this.sec();
        await this.collect(p, plan, presses);
        presses = [];
        press = '';
        active();
        if (o.takes && k >= o.takes) return { why: 'takes' };
        continue;
      }
      if (l.take && l.take.id > this.lastId && l.take.ended) {
        // it ended before it was played (left, or a silent take)
        this.log(`take #${l.take.id} ${l.take.itemId} ended without a note played`);
        this.lastId = l.take.id;
        continue;
      }
      if (o.until?.(l) && (!l.take || l.take.ended || l.take.id <= this.lastId)) return { why: 'left' };
      if (l.take && !l.take.ended) {
        // armed, its count-in runs
        if (Date.now() - armedAt > SILENT_MS && !silentTold) (silentTold = true), this.fault(`a take was armed and its count-in never ended in ${SILENT_MS / 1000} s (${l.take.itemId})`);
        await page.waitForTimeout(40);
        continue;
      }
      // ── a free take behind its card: it starts by itself in a coach's run; else a note, the pedal, the button ──
      if (l.pending && l.press?.sel !== '[data-glance-start]') {
        pendAt ||= Date.now();
        if (Date.now() - pendAt > 6500 && !pendTried) {
          pendTried = true;
          const st = await this.in('startPending');
          if (st.by === 'note') begun = true;
          this.log(`the free take waited behind its card; started by: ${st.by}`);
          if (st.saysNote && st.by !== 'note') this.fault(`the free take's card says "play a note" and a note does not start it (${st.by === 'pedal' ? 'the pedal does' : 'only the button does'})`);
          presses.push(st.by === 'nothing' ? 'a note and the pedal, no effect' : st.by);
          active();
          continue;
        }
      } else (pendAt = 0), (pendTried = false);
      // ── a piece's untimed bars ──
      if (l.wait) {
        k++;
        await this.link(l.wait, 0, Date.now(), presses);
        const r = await this.in('playWait');
        this.log(`untimed "${l.wait}": ${r.groups} groups played, ${r.ended ? 'ended' : 'STILL OPEN'}`);
        await this.collect({ title: '', id: this.lastId, kind: 'untimed', itemId: l.wait, bpm: 0, dense: 1, zero: 0, sent: r.groups, wrong: 0, improvised: false, late: 0, sd: 0, slips: '', lastAt: 0, endedAt: r.lastAt }, { how: 'clean' }, presses);
        presses = [];
        active();
        if (o.takes && k >= o.takes) return { why: 'takes' };
        continue;
      }
      // ── an ear question ──
      if (l.lesson) {
        if (l.lesson.phase === 'listening' && !l.lesson.paused) {
          if (answered !== l.lesson.index || Date.now() - answerAt > 6000) {
            await page.waitForTimeout(700);
            const how = await this.in('answerLesson');
            if (how !== 'not asked') {
              answered = l.lesson.index;
              answerAt = Date.now();
              this.answers++;
              if (block) block.answers++, (block.first ??= this.sec());
              this.log(`ear question ${l.lesson.index + 1} (${l.lesson.kind}): answered ${how}`);
              await page.waitForTimeout(500);
              if (l.lesson.index === 0) await this.shot('ear');
              active();
            }
          }
        } else if (l.lesson.awaitNext) {
          await page.waitForTimeout(900);
          await this.in('key');
          active();
        }
      }
      if (l.calling) active();
      // ── a press ──
      const want = l.press && (o.mayPress?.(l.press.sel) ?? true) ? l.press : null;
      const pk = want ? `${want.sel}|${want.text}` : '';
      if (pk !== press) (press = pk), (pressAt = Date.now());
      if (want && Date.now() - pressAt > (PATIENCE[want.sel] ?? CALM_MS)) {
        if (want.sel !== '[data-lat-skip]') await this.shot(`press-${want.text || 'button'}`);
        this.log(`press [${want.text}] ${want.sel} after ${((Date.now() - pressAt) / 1000).toFixed(1)} s on: ${l.text.slice(0, 160)}`);
        presses.push(want.text || want.sel);
        block?.presses.push(want.text || want.sel);
        await page.locator(want.sel).nth(want.n).click({ timeout: 4000 }).catch((e) => this.log(`press failed: ${String(e).slice(0, 120)}`));
        press = '';
        stuck = 0;
        this.log(`  page scrolled ${(await this.in('look').catch(() => l)).scroll.join(' of ')} px after it`);
        active();
      }
      // ── silence ──
      const voice = Date.now() - quietSince > SILENT_MS ? (await this.in('diary', l.t - SILENT_MS)).voice.length : 1;
      if (!voice && !silentTold && !want) {
        silentTold = true;
        const at = await this.shot('silence');
        this.fault(`nothing happened for ${SILENT_MS / 1000} s and nothing asked for a press, on ${l.hash}: "${l.text.slice(0, 160)}" (${at})`);
        if (++stuck > 1) return { why: 'stuck' };
      }
      if (Date.now() - quietSince > 3 * SILENT_MS) return { why: 'stuck' };
      await page.waitForTimeout(80);
    }
  }

  /** Leave the running take unplayed (a take kept for a picture): wait for its end, it is not on the record. */
  async letGo() {
    const w0 = Date.now();
    for (;;) {
      const t = (await this.in('look')).take;
      if (!t || t.ended || Date.now() - w0 > 60_000) return void (this.lastId = Math.max(this.lastId, t?.id ?? 0));
      await this.page.waitForTimeout(100);
    }
  }

  /** The take that has now come is what the row before it led to. */
  private async link(item: string, bpm: number, armedAt: number, presses: string[], dense = 1) {
    const r = this.rows[this.rows.length - 1];
    if (!r || r.next !== null) return;
    await this.spoken(r);
    r.next = item;
    r.nextBpm = bpm;
    r.wait = Math.round(Math.max(0, armedAt - this.t0 - r.at));
    r.pressed = [...presses];
    this.toldNext(r, item, bpm);
    this.log(`  next: ${item} at ${bpm || 'free time'}; its count-in began ${(r.wait / 1000).toFixed(1)} s after the take's end${presses.length ? ` (pressed ${presses.join(', ')})` : ''}`);
if (r.kind === 'timed' && r.verdict === true && item === r.item && bpm > 0 && dense === r.dense && bpm < r.bpm) this.fault(`after a clean take at ${r.bpm} the same exercise was asked slower, at ${bpm} (${item}); line "${r.line}"`);
    // the line names the tempo of the take that follows (not the one just reached): it must be the one asked
    const told = item === r.item && bpm > 0 && !/clean at|reached|level now|הגעתם|ברמה/i.test(r.line) ? [...r.line.matchAll(/♩\s*=?\s*(\d+)/g)].map((m) => Number(m[1])).pop() : undefined;
    if (told !== undefined && Math.abs(told - bpm) > 1) this.fault(`the line after take ${r.n} says ♩${told} and the take that follows is asked at ♩${bpm} (${r.title || item}): "${r.line}"`);
  }

  /** Toni's line on a take is on the record once it was said to its end: read it when the next take comes. */
  async spoken(r: Row) {
    const d = await this.in('diary', r.since).catch(() => null);
    const v = d?.voice.find((x) => x.start !== null) ?? d?.voice[0];
    if (!d || r.voice !== null) return;
    r.voice = v?.start != null ? Math.round(v.t + v.start - r.end) : null;
    r.voiceWhy = v ? (v.start != null ? (v.cut ? 'cut' : null) : (v.why ?? v.source)) : 'no line';
    r.said = v?.start != null ? v.said : '';
    r.freezes = d.long.map((x) => x.ms).filter((x) => x >= FREEZE_MS);
    for (const ms of r.freezes) if (ms >= FROZEN_MS) this.fault(`the page stood still for ${(ms / 1000).toFixed(1)} s around take ${r.n} (${r.title || r.item})`);
    this.log(`  Toni after take ${r.n}: ${r.voice !== null ? `heard ${r.voice} ms after the take's end` : 'not heard'}${r.voiceWhy ? ` (${r.voiceWhy})` : ''}${v ? ` "${v.said}"` : ''}${d.voice.length > 1 ? ` (all: ${d.voice.map((x) => `${Math.round(x.t - r.end)} ms ${x.source}${x.start === null ? ` unheard ${x.why ?? ''}` : ''}${x.cut ? ' cut' : ''} "${x.said}"`).join('; ')})` : ''}${r.freezes.length ? ` · freezes ${r.freezes.join(', ')} ms` : ''}`);
  }
  /** In a piece Toni says how it went and what comes next: the tempo said is the next take's, never a bare verdict, "Target
   *  reached" only for a learned piece (owner 2026-12-23). */
  private toldNext(r: Row, item: string, bpm: number) {
    if (!r.item.startsWith('piece:') || !item.startsWith('piece:')) return;
    const n = spokenNumber(r.said);
    this.log(`  SAID "${r.said || '(nothing heard)'}" | SHOWN "${r.line}" | NEXT ${item.split(':').pop()} at ${bpm || 'free time'}`);
    // (Hebrew has no voice: the line is read on the screen, the learner's own setting, not a fault: workoutPiece does the same)
    if (!r.said) return r.voiceWhy === 'language' ? undefined : this.fault(`Toni was not heard after take ${r.n} of the piece (${r.voiceWhy}); shown "${r.line}"`);
    if (/^(Passed|Clean|Not yet|Almost|Nearly)\.?$/i.test(r.said.trim())) this.fault(`Toni said only "${r.said}" after take ${r.n}, not what comes next`);
    if (n !== null && bpm > 0 && n !== Math.round(bpm)) this.fault(`Toni said ${n} after take ${r.n} and the next take is at ${bpm}: "${r.said}"`);
    if (n === null && bpm > 0 && (item !== r.item || bpm !== r.bpm)) this.fault(`Toni named no tempo after take ${r.n} though the next take is another one, at ${bpm}: "${r.said}"`);
    if (/target reached/i.test(r.said) && !/learned/i.test(r.line)) this.fault(`Toni said "Target reached" after take ${r.n} of a piece that is not learned: "${r.line}"`);
  }
  private async collect(p: Played, plan: Plan, presses: string[]) {
    const { page } = this;
    const at = Date.now() - this.t0 - (await page.evaluate((e) => performance.now() - e, p.endedAt).catch(() => 0));
    // (what is said on a take can come before this script sees its end: the page stands still there)
    const since = p.lastAt ? Math.min(p.lastAt, p.endedAt - 400) : p.endedAt - 400;
    let d = await this.in('diary', since);
    const w0 = Date.now();
    const went: string[] = [];
    while (Date.now() - w0 < 9000 && !(d.said.length && (d.verdicts.length || Date.now() - w0 > 2500))) {
      await page.waitForTimeout(80);
      d = await this.in('diary', since).catch(() => d);
      if (!d.said.length && Date.now() - w0 > 400) {
        const l = await this.in('look').catch(() => null);
        const at = l ? `${l.hash}${l.between ? ` between(${l.between})` : ''} "${l.text.replace(/\d/g, '#').slice(0, 70)}"` : '';
        if (at && at !== went[went.length - 1]) {
          went.push(at);
          if (went.length === 1) await this.shot(`noline${this.rows.length + 1}`);
        }
      }
    }
    await page.waitForTimeout(650);
    const shot = await this.shot(`take${this.rows.length + 1}`);
    d = await this.in('diary', since).catch(() => d);
    const hidden = await this.in('hiddenLines').catch(() => []);
    if (hidden.length && !this.covered) {
      this.covered = true;
      this.fault(`a line of the take is covered or cut after take ${this.rows.length + 1}: ${hidden.join('; ')}`);
    }
    const line = d.said[0]?.text ?? d.verdicts[0]?.line ?? '';
    // (a passed stage of a piece is said without a verdict of its own: its words are the verdict)
    const verdict = d.verdicts[0]?.clean ?? (/^(Clean|Passed|נקי|עבר)/.test(line) ? true : null);
    const own = await this.in('metrics').catch(() => null);
    const during = await this.in('diary', p.zero || p.endedAt - 8000).catch(() => d);
    const row: Row = {
      n: this.rows.length + 1, at, block: this.blocks[this.blocks.length - 1]?.name ?? null, item: p.itemId, title: p.title, kind: p.kind, bpm: p.bpm, dense: p.dense, played: plan.how, sent: p.sent, wrong: p.wrong, improvised: p.improvised, late: p.late, sd: p.sd, slips: p.slips, read: own,
      verdict, line, voice: null, voiceWhy: null, said: '',
      next: null, nextBpm: null, wait: null, pressed: [...presses], freezes: during.long.map((x) => x.ms).filter((x) => x >= FREEZE_MS), gb: freeGB(), heap: await this.heap(), shot, end: p.endedAt, since,
    };
    this.rows.push(row);
    const b = this.blocks[this.blocks.length - 1];
    if (b) b.takes++;
    this.log(`TAKE ${row.n} ${row.title || row.item} (${row.item}) ${row.kind === 'timed' ? `♩${row.bpm}` : row.kind} · played ${plan.how} (${row.sent} notes, ${row.wrong} mistakes${row.improvised ? ', improvised' : ''}, spread ${row.sd} ms, latest ${row.late} ms${row.slips ? `: ${row.slips}` : ''}) → app${own ? ` (read: ${own.verdict}, spread ${own.sd} ms, right ${own.acc} %)` : ''}: ${verdict === null ? 'no verdict' : verdict ? 'CLEAN' : 'not clean'} "${line}"${row.freezes.length ? ` · FREEZE during the take ${row.freezes.join(', ')} ms` : ''} · ${row.gb} GB free, page ${row.heap} MB`);
    if (!line) this.fault(`take ${row.n} (${row.item} ♩${row.bpm}) ended with no result line on the screen; the screen went to ${went.join(' then ')}`);
    else if (verdict === false && !reasoned(line)) this.fault(`take ${row.n} was not clean and the line gives no reason: "${line}"`);
    if (plan.how === 'clean' && verdict === false) this.log(`  FINDING: meant clean (every written note, the owner's own spread) and not passed: "${line}"`);
    if (plan.how === 'broken' && verdict === true && p.wrong > 3) this.fault(`take ${row.n} had ${p.wrong} mistakes and was judged clean: "${line}"`);
  }

  /** The workout's own promises, read from the diary. */
  checkWorkout(stop: Stop) {
    const done = new Map<string, number>();
    for (const [i, r] of this.rows.entries()) {
      if (done.has(r.item)) this.fault(`${r.item} was finished at take ${done.get(r.item)} and asked again at take ${r.n}`);
      // finished: the run said a new exercise follows, and the next take is another item
      if (r.verdict && /New step|New exercise|שלב חדש/i.test(r.line) && this.rows[i + 1] && this.rows[i + 1].item !== r.item) done.set(r.item, r.n);
    }
    for (const b of this.blocks) if (!b.takes && !b.answers && !b.presses.length) this.fault(`the block "${b.name}" opened and neither started a take nor asked for a press`);
    if (stop.why !== 'end') this.fault(`the workout did not reach its closing screen (stopped: ${stop.why})`);
  }

  /** The hands in the order they worked ("R 5 (2.1 min) · L 4 (1.9 min) …"), and each hand's minutes: from an item's own id. */
  hands(): string {
    const of = (r: Row) => /:(RL|R|L)(?::|$)/.exec(r.item)?.[1] ?? '?';
    const out: { h: string; n: number; min: number }[] = [];
    const sum: Record<string, number> = {};
    this.rows.forEach((r, i) => {
      const min = Math.max(0, (this.rows[i + 1]?.at ?? r.at + 20_000) - r.at) / 60_000;
      const h = of(r);
      const last = out[out.length - 1];
      if (last?.h === h) (last.n++, (last.min += min));
      else out.push({ h, n: 1, min });
      sum[h] = (sum[h] ?? 0) + min;
    });
    const one = out.filter((x) => x.h === 'R' || x.h === 'L');
    const top = one.reduce((a, x) => (x.min > a.min ? x : a), { h: '-', n: 0, min: 0 });
    return `${out.map((x) => `${x.h} ${x.n}`).join(' · ')} | minutes ${Object.entries(sum).map(([h, m]) => `${h} ${m.toFixed(1)}`).join(', ')} | longest with one hand: ${top.h} ${top.n} takes, ${top.min.toFixed(1)} min`;
  }

  /** Write the numbers down; the test fails on a fault of the app or of this script. */
  async finish() {
    clearInterval(this.guard);
    const end = this.rows[this.rows.length - 1];
    if (end && end.voice === null && !this.page.isClosed()) {
      await this.page.waitForTimeout(3500); // (a line is on the record once it was said to its end)
      await this.spoken(end);
    }
    const minutes = Math.round(this.sec() / 6) / 10;
    const t = this.rows.filter((r) => r.voice !== null).map((r) => r.voice!);
    const waits = this.rows.filter((r) => r.wait !== null && !r.pressed.length).map((r) => r.wait!);
    const meant = this.rows.filter((r) => r.played === 'clean' && r.kind === 'timed' && r.verdict !== null);
    const passed = meant.filter((r) => r.verdict).length;
    this.log(`meant clean and passed: ${passed} of ${meant.length}${meant.length > passed ? `; not passed: ${meant.filter((r) => !r.verdict).map((r) => `take ${r.n} (spread ${r.sd} ms, the app read ${r.read?.sd ?? '?'}) "${r.line}"`).join('; ')}` : ''}`);
    const med = (x: number[]) => [...x].sort((a, b) => a - b)[x.length >> 1] ?? null;
    writeFileSync(resolve(OUT, `${this.name}.json`), JSON.stringify({ name: this.name, minutes, lowestGB: this.lowest, meantClean: meant.length, meantCleanPassed: passed, faults: this.faults, script: this.script, blocks: this.blocks, answers: this.answers, takes: this.rows }, null, 1));
    this.log(`hands: ${this.hands()}`);
    this.log(`DONE ${this.rows.length} takes, ${this.answers} ear answers, ${minutes} min · Toni heard after ${t.length} takes, median ${med(t)} ms, latest ${t.length ? Math.max(...t) : '-'} ms · wait to the next count-in median ${med(waits)} ms, longest ${waits.length ? Math.max(...waits) : '-'} ms · freezes ${this.rows.flatMap((r) => r.freezes).length} · lowest memory ${this.lowest} GB · faults ${this.faults.length}`);
    expect.soft(this.script, 'the script itself').toEqual([]);
    expect.soft(this.faults, 'the app').toEqual([]);
  }
}
/** The number in Toni's words ("One hundred and eighteen."), or null. */
export function spokenNumber(s: string): number | null {
  const U = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const T = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  let out: number | null = null;
  for (const part of s.toLowerCase().split('.')) {
    const ws = part.replace(/-/g, ' ').trim().split(/\s+/).filter((w) => w !== 'and');
    if (!ws.length || !ws.every((w) => U.includes(w) || T.includes(w) || w === 'hundred')) continue;
    out = ws.reduce((n, w) => (w === 'hundred' ? n * 100 : n + (U.includes(w) ? U.indexOf(w) : (T.indexOf(w) + 2) * 10)), 0);
  }
  return out;
}
/** A line that says why: a number, or what was wrong. */
export const reasoned = (s: string) => /\d|note|beat|late|early|rush|drag|bar|hand|miss|uneven|even|short|long|soft|loud|slow|fast|rest|rule|chord|root|third|key|צליל|תיב|קצב|יד|מאוחר|מוקדם|איט|מהר|אקורד/i.test(s);

// ───────── the browser and the learner ─────────
/** A learner's browser: not an automated one (voice, free time and hands-free on), the keyboard connected, freezes recorded. */
export async function open(page: Page, name: string): Promise<Run> {
  await bootBrowser(page);
  await page.addInitScript((g) => {
    if (location.protocol === 'about:') return;
    localStorage.setItem('toneturn.drillgroups', JSON.stringify(g));
    const w = window as unknown as { __playLong: { t: number; ms: number }[] };
    w.__playLong = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => w.__playLong.push({ t: Math.round(e.startTime), ms: Math.round(e.duration) }))).observe({ type: 'longtask', buffered: true });
  }, GROUPS);
  return new Run(page, name);
}
/** The piece the scenarios play: public domain, two hands, 32 bars, two notes a beat at most. */
export const preparedPiece = process.env.PLAY_PIECE ?? 'minuet-g-anh114';
const localDay = (ago: number) => new Date(Date.now() - ago * 864e5).toLocaleDateString('sv-SE');
export interface LearnerOpts {
  lang?: 'en' | 'he';
  minutes?: number;
  settings?: Record<string, unknown>;
  /** One exercise already played clean at this tempo (its climb starts there). */
  clean?: { level: string; key: number; bpm: number };
  /** The areas the last sessions practised (the plan serves the others first). Default: all but technique, improvisation, by ear and repertoire. */
  covered?: string[];
  /** A library piece in progress (its chunks past the read-through). */
  piece?: string;
}
/** A jazz player on the piano about Level 3 with nine days of practice behind them. Returns the piece's stored id, if any. */
export async function jazzLearner(page: Page, o: LearnerOpts = {}): Promise<string | null> {
  const lang = o.lang ?? LANG;
  const now = Date.now();
  const day = (n: number) => new Date(now - n * 864e5).toISOString();
  await seed(page, {
    lang,
    minutes: o.minutes ?? 15,
    localStorage: {
      'toneturn.daCover.ids': '2',
      'toneturn.daCover': JSON.stringify({ keys: Object.fromEntries([1, 2, 3].map((n) => [`${localDay(n)}T18:00`, o.covered ?? ['harmony', 'comping', 'solo', 'reading', 'time', 'touch', 'dose-time', 'dose-touch']])) }),
    },
    settings: {
      // the mid-size sound set: the studio one keeps 1.6 GB of samples in the page, and the machine's other work needs it
      soundQuality: process.env.PLAY_SOUND ?? 'standard', headphones: true, midiSoundAsked: true, dailyMinutes: o.minutes ?? 15, courseStart: { keys: { legacy: true } }, pathMode: 'choose', courseTracks: { keys: { tracks: ['jazz'], electives: [] } }, styleFocus: { keys: { main: 'jazz', also: [] } },
      intake: { v: 1, at: day(20), music: 3, singing: 1, theory: 3, reading: 2, plays: ['keys'], priorities: null, motivation: 'learn', minutes: o.minutes ?? 15, goal: 'jazz', leaveOut: [], packs: [], noSing: true, noMic: true },
      ...(o.settings ?? {}),
    },
    progress: { xp: 2300, streak: { count: 9, lastDay: day(1).slice(0, 10) }, lessons: { placement: { completions: 1 }, 'bflat-two-homes': { best: 6, completions: 1, lastAt: day(3) } }, history: [{ lessonId: 'bflat-two-homes', lessonVersion: 1, sessionId: 's1', completedAt: day(3), firstTry: 5, total: 6, xp: 40, missed: [] }] },
  });
  await page.evaluate(async ({ now, clean }) => {
    const J = { technique: 3, touch: 3, time: 3, harmony: 3, comping: 3, solo: 3, improv: 3, byear: 3, reading: 2, repertoire: 2 };
    const sec = (hw: Record<string, number>, l: number) => ({ shownHW: hw, rankHW: hw, courseHW: { l, nLast: 0 } });
    const store = { kind: 'store', ...sec(J, 3), tracks: { jazz: sec(J, 3) } };
    const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const [G, P, L] = [await imp('/src/engine/drills/generate.ts'), await imp('/src/engine/drills/plan.ts'), await imp('/src/engine/drills/ladder.ts')];
    const items: Record<string, unknown> = {};
    const lvls = G.catalog().flatMap((f: { levels: { id: string }[] }) => f.levels).filter((l: { id: string }) => /^(scales|arpeggios|voicings|chords|fingers|k-istage)-[1-6]$/.test(l.id));
    lvls.forEach((l: { id: string }, i: number) => {
      try {
        const d = P.levelDrills({ ...l, keys: [(i * 5) % 12] }, 'fifths-up')[0];
        const bpm = 60 + (i % 4) * 6;
        items[d.itemId] = { ...L.newItem(d), takes: 4, cleanBpm: bpm, last: new Date(now - (1 + (i % 6)) * 864e5).toISOString(), history: [{ at: new Date(now - (1 + (i % 6)) * 864e5).toISOString(), bpm, cv: 0.04 }] };
      } catch {
        /* a level without this key */
      }
    });
    if (clean) {
      const l = G.catalog().flatMap((f: { levels: { id: string }[] }) => f.levels).find((x: { id: string }) => x.id === clean.level);
      const at = new Date(now - 864e5).toISOString();
      for (const d of P.levelDrills({ ...l, keys: [clean.key] }, 'fifths-up')) items[d.itemId] = { ...L.newItem(d), takes: 12, cleanBpm: clean.bpm, last: at, rubato: { free: 3, quarters: 3 }, history: [{ at, bpm: clean.bpm, cv: 0.03 }] };
    }
    await new Promise<void>((res, rej) => {
      const r = indexedDB.open('toneturn', 1);
      r.onerror = rej;
      r.onsuccess = () => {
        const tx = r.result.transaction('kv', 'readwrite');
        const st = tx.objectStore('kv');
        const q = st.get('progress');
        q.onsuccess = () => st.put({ ...q.result, drillItems: items, axisRows: { 'ax:keys:store': store } }, 'progress');
        tx.oncomplete = () => (r.result.close(), res());
      };
    });
  }, { now, clean: o.clean ?? null });
  if (!o.piece) return null;
  await page.goto(`/?lang=${lang}#/classical`);
  await expect(page.locator('[data-classical-library]')).toBeVisible({ timeout: 120_000 });
  const [id] = await preparePieces(page, lang, [o.piece]);
  return id;
}
/** Open an address afresh, as a learner who comes back to the app. */
export async function goTo(page: Page, hash: string, lang = LANG, q = '') {
  await page.goto('about:blank');
  await page.goto(`/?lang=${lang}${q}${hash}`);
  await page.waitForFunction(() => document.body.innerText.trim().length > 120, null, { timeout: 120_000 });
}
/** Open a drill step from the Drills hub (in one key: its cell), to the press that starts it. */
export async function openStep(page: Page, family: string, level: string, key?: string, lang = LANG) {
  await goTo(page, '#/drills', lang, '&unlock=all');
  await page.locator('[data-topic="all"]').click({ timeout: 60_000 });
  await page.locator(`[data-family-levels="${family}"][data-steps~="${level}"], [data-family="${family}"][data-steps~="${level}"]:not([data-family-direct])`).first().click();
  if (key) {
    const card = await revealLevel(page, level);
    if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
    await page.locator(`[data-level="${level}"] ~ .drill-opts .heat-cell, .drill-level-block:has([data-level="${level}"]) .heat-cell`).filter({ hasText: new RegExp(`^(${key})$`) }).first().click();
  } else await startLevel(page, level);
  await expect(page.locator('[data-drills="run"], [data-brief-play]').first()).toBeVisible({ timeout: 60_000 });
}

export interface SavedBlock {
  id: string;
  target: Record<string, unknown> & { kind: string };
  minutes: number;
}
/** Today's workout as the app saved it when Start was pressed. */
export const savedBlocks = (page: Page) =>
  page.evaluate(() => (JSON.parse(localStorage.getItem('toneturn.slots.v1') ?? '[]') as { key: string; data: { blocks: SavedBlock[] } }[]).find((x) => x.key.startsWith('workout:'))?.data.blocks ?? []) as Promise<SavedBlock[]>;
/** Today's workout with other blocks (in the app's own saved form), then the app opened afresh on Today. */
export async function replan(page: Page, blocks: SavedBlock[], lang = LANG) {
  await page.evaluate((blocks) => {
    const all = JSON.parse(localStorage.getItem('toneturn.slots.v1') ?? '[]') as { key: string; total: number; data: { blocks: unknown[]; at: number } }[];
    const w = all.find((x) => x.key.startsWith('workout:'))!;
    w.data.blocks = blocks;
    w.total = blocks.length;
    localStorage.setItem('toneturn.slots.v1', JSON.stringify(all));
  }, blocks);
  await goTo(page, '#/home', lang);
  await page.locator('.wk-start').first().click({ timeout: 90_000 });
  await page.waitForTimeout(1200);
}
export const blockLine = (b: SavedBlock) => `${b.id} ${JSON.stringify(b.target).slice(0, 170)} ${b.minutes} min`;
