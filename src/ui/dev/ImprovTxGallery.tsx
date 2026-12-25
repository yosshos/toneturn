// Dev-only (#/dev/improvtx?lang=he|en&v=live|strict|loose|play|hands|select|saved|open|takes|pa-live|pa-result|pa-select|pa-saved|rules|
// lh-live|lh-counted|lh-miss): the lh- ones are SPEC-LH-COMP-AXIS B4 (the jazz blues 4a with the comping step of a learner at
// level 4, a frontier take, through the real take analysis):
// the improvisation transcript
// (docs/mockups/improv-transcript.html) on the real components and styles, for the screenshots. The played line is a
// mechanical exercise pattern over the stage's own chords (an arpeggio up, the scale down, a chromatic note now and then,
// swung eighths, a triplet) — generated, not composed — classified by the real capture (stageMeasure capturedNotes).
import { useState } from 'react';
import '../../engine/topics';
import { generate } from '../../engine/drills/generate';
import { STAGES } from '../../engine/improv/stageLadder';
import { capturedNotes, classifyNotes, type CapturedNote, type StageGoal } from '../../engine/improv/stageMeasure';
import type { Drill, DrillSpec, PlayedNote } from '../../engine/drills/types';
import { LeadSheet, LiveLeadSheet, TakeTranscript, txSourceOf, type SentPhrase } from '../ImprovTranscript';
import { chartKeyOf, openGoal, transcriptOf } from '../../engine/improv/transcript';
import { CHART_TEMPLATES, parseChart } from '../../engine/charts';
import { RULE_CARDS } from '../../engine/ruleCards';
import { RuleExamplePanel } from '../StageRules';
import { TX_BPM, TX_TAKES } from './txTakes';
import { lhAccomp } from '../../engine/improv/lhAccomp';
import { analyzeTake } from '../../engine/drills/analyze';
import { lhCompTake } from '../../engine/improv/stageGen';
import { lhTakeResult, type LhTakeResult } from '../../engine/alsoEvidence';

const stage = (code: string): Drill => {
  const i = STAGES.findIndex((s) => s.code === code);
  const st = STAGES[i];
  return generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key: 0, tempo: st.tempo[0], ...(st.mode === 'minor' ? { minor: true } : {}) } as DrillSpec);
};

/** The exercise pattern: per chord span, eighths — the chord's tones up from its root near C5, then its scale down. */
function pattern(g: StageGoal, bpm: number, o: { lh: boolean; chromatic: boolean; straight?: boolean }): PlayedNote[] {
  const ms = 60000 / bpm;
  const out: PlayedNote[] = [];
  const swingAt = (b: number) => (o.straight ? b : Math.floor(b) + (b % 1 > 0.25 ? 0.64 : 0));
  let k = 0;
  for (const s of g.scales) {
    const root = 60 + (((s.root % 12) + 12) % 12);
    const cts = [...s.cts].map((pc) => root + ((((pc - s.root) % 12) + 12) % 12)).sort((a, b) => a - b);
    const sc = [...s.pcs].map((pc) => root + ((((pc - s.root) % 12) + 12) % 12)).sort((a, b) => a - b);
    const up = cts.concat(cts[0] + 12);
    const down = [...sc].filter((p) => p > root).reverse();
    const line = [...up, ...down].slice(0, Math.round(s.beats * 2));
    const bar = Math.floor(s.at / 4);
    line.forEach((p, j) => {
      const b = s.at + j * 0.5;
      // a triplet in bars 7 and 14, a rest at the start of bars 1 and 16
      if ((bar === 0 || bar === 15) && j < 2) return;
      const trip = (bar === 6 || bar === 13) && j < 3;
      const beat = trip ? s.at + (j * 1) / 3 : swingAt(b);
      // a chromatic note: a half step under the next note (bars 5, 13) or a leap away (bar 13's second)
      const chrom = o.chromatic && bar === 4 && j === 2 ? p - 1 : o.chromatic && bar === 4 && j === 3 ? line[2] : o.chromatic && bar === 12 && j === 3 ? p - 1 : o.chromatic && bar === 12 && j === 5 ? p + 6 : p;
      out.push({ pitch: chrom, on: beat * ms + (k++ % 3) * 6, off: (beat + (trip ? 0.3 : 0.45)) * ms, vel: 70 + ((j * 7) % 20) } as PlayedNote);
    });
    if (o.lh) {
      // shells: the 7th, 3rd and 5th under middle C; bars 9 and 14 one note a half step off
      const low = (p: number) => 48 + ((((p - 48) % 12) + 12) % 12);
      const v = [low(cts[3] ?? cts[0]), low(cts[1]), low(cts[2])].sort((a, b) => a - b);
      if (bar === 8 || bar === 13) v[1] += 1;
      for (const p of v) out.push({ pitch: p, on: s.at * ms, off: (s.at + Math.min(2, s.beats) - 0.1) * ms, vel: 60 } as PlayedNote);
    }
  }
  return out.sort((a, b) => a.on - b.on);
}

export function ImprovTxGallery() {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const lang = (q.get('lang') as 'he' | 'en') ?? 'en';
  const v = q.get('v') ?? 'loose';
  const d0 = stage(q.get('stage') ?? '4c');
  const strict = v === 'strict';
  const g: StageGoal = { ...d0.goal.stage!, ...(strict ? { constraints: [{ id: 'pool-ct', card: 'chord-tones' }] } : {}), split: v === 'hands' || v === 'select' || v === 'saved' || v === 'wide' ? 60 : undefined };
  const drill: Drill = { ...d0, goal: { ...d0.goal, stage: g } };
  const bpm = 132;
  const played = pattern(g, bpm, { lh: g.split !== undefined, chromatic: true });
  const notes: CapturedNote[] = capturedNotes(g, bpm, played);
  const [colours, setColours] = useState(false);
  const sent = (sel: [number, number]): SentPhrase => ({ id: 'enc-demo', chords: (drill.chart ?? []).slice(sel[0] - 1, sel[1]).flatMap((c) => c.split(/\s+/)).filter((c, i, a) => c && a.indexOf(c) === i), key: 0, keepsOut: [], twoHands: g.split !== undefined, onAllKeys: () => {}, onFix: () => {}, onNow: () => {} });
  const beatMs = 60000 / bpm;
  // §14.4: the left hand graded as the learner's own accompaniment (the split only reads the hands here); &lh=late: a left
  // hand a third of a beat late (the time measure under its aim)
  const late = q.get('lh') === 'late';
  const acc = g.split !== undefined ? lhAccomp({ ...g, split: undefined }, late ? notes.map((n) => (n.hand === 'L' ? { ...n, beat: n.beat + 0.3 } : n)) : notes, bpm) : null;
  const credit: LhTakeResult | null = acc ? { credit: acc.ok ? { state: 'counted', sessions: 1, of: 2 } : { state: 'acc', acc } } : null;
  // the take's onHeard gives beats with the swing already straightened
  const heard = pattern(g, bpm, { lh: false, chromatic: true, straight: true }).filter((p) => p.on < 22.6 * beatMs).map((p) => ({ beat: p.on / beatMs, midi: p.pitch, dur: ((p.off ?? p.on) - p.on) / beatMs }));
  // SPEC-IMPROV-FOLD §15: the ten crafted takes, Play-along (its live sheet and its open transcript over a B♭ jazz blues,
  // spelled in B♭), and the ornament rule card with its example
  const wide = typeof matchMedia !== 'undefined' && matchMedia('(min-width: 900px)').matches;
  if (v.startsWith('lh-')) {
    const base = generate({ ...stage('4a').spec, hands: 'RL', key: 0, tempo: 112 } as DrillSpec);
    const d = lhCompTake(base, { level: () => 4, known: () => true }, { kind: 'take', solo: true });
    const g2 = d.goal.stage!;
    const ms = 60000 / 112;
    // the written left hand as asked (lh-miss: two chords with one note a half step up), under the pattern's right hand
    const bars = new Set(v === 'lh-miss' ? [8, 16] : []);
    const hit = new Set<number>();
    const lhPlayed = d.notes
      .filter((n) => n.hand === 'L')
      .map((n) => {
        const bar = Math.floor(n.beat / 4);
        const bend = bars.has(bar) && !hit.has(bar);
        if (bend) hit.add(bar);
        return { pitch: n.pitch + (bend ? 1 : 0), on: n.beat * ms, off: (n.beat + Math.max(0.5, n.dur - 0.1)) * ms, vel: 60 } as PlayedNote;
      });
    const rhPlayed = pattern(g2, 112, { lh: false, chromatic: false });
    const m = analyzeTake(d, 112, [...lhPlayed, ...rhPlayed].sort((a, b) => a.on - b.on));
    const clean = !!m.parts && Object.values(m.parts).some(Boolean);
    const lhRes = lhTakeResult(d, m, { wrote: clean, log: clean ? [{ at: new Date().toISOString(), bpm: 112, ...(m.parts?.bass ? { bass: true as const } : {}), ...(m.parts?.chord ? { chord: true as const } : {}), rung: m.lhRung }] : [], others: [], countFrom: 100 });
    return (
      <div dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang} className="drills">
        <section data-shot={v} className="drill-run" style={{ maxWidth: 1180, marginInline: 'auto' }}>
          {v === 'lh-live' ? (
            <LiveLeadSheet src={txSourceOf(d)} heard={heard} beat={22.6} lang={lang} colours={colours} onColours={setColours} />
          ) : (
            <TakeTranscript src={txSourceOf(d)} notes={m.captured ?? []} bpm={112} lang={lang} actions={{ onSend: sent }} lh={lhRes} />
          )}
        </section>
      </div>
    );
  }
  if (v === 'takes')
    return (
      <div dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang} className="drills">
        <section data-shot={v} className="drill-run" style={{ maxWidth: 1180, marginInline: 'auto' }}>
          {TX_TAKES.map((tk) => {
            const g1: StageGoal = tk.strict ? { ...d0.goal.stage!, constraints: [{ id: 'pool-ct', card: 'chord-tones' }] } : { ...d0.goal.stage!, feel: tk.swing ? 'swing' : 'straight' };
            const t = transcriptOf(g1, classifyNotes(g1, tk.notes), { meter: 4, key: { fifths: 0, minor: false }, mode: tk.strict ? 'graded' : 'open', bpm: TX_BPM });
            const last = Math.max(...t.piece.notes.map((n) => n.bar)) + 1;
            return (
              <div key={tk.id} className="tx-card k-card" data-tx-take={tk.id} style={{ marginBlock: 'var(--space-4)' }}>
                <h4 className="tx-h">
                  <span>{tk.name[lang]}</span>
                </h4>
                <LeadSheet t={t} from={0} count={last} line={wide ? 4 : 2} lang={lang} />
              </div>
            );
          })}
        </section>
      </div>
    );
  if (v === 'pa-live' || v === 'pa-result' || v === 'pa-select' || v === 'pa-saved') {
    const tpl = CHART_TEMPLATES.find((x) => x.id === 'jazz-blues')!;
    const p = parseChart(tpl.text, 4);
    const og = openGoal(p.chords, p.bars, 4, 1, 'swing');
    const home = chartKeyOf(p.chords, 4);
    const chart = Array.from({ length: p.bars }, (_, i) => p.chords.filter((c) => c.bar === i).map((c) => c.sym).join(' '));
    const pnotes = capturedNotes(og, bpm, pattern(og, bpm, { lh: false, chromatic: false })).filter((n) => n.beat >= 4);
    const src = { g: og, meter: 4, key: home, drill: undefined, band: () => [] };
    const sentPa = (sel: [number, number]): SentPhrase => ({ id: 'enc-demo', chords: chart.slice(sel[0] - 1, sel[1]).flatMap((c) => c.split(/\s+/)).filter((c, i, a) => c && a.indexOf(c) === i), key: home.key, keepsOut: [], twoHands: false, onAllKeys: () => {}, onFix: () => {}, onNow: () => {} });
    return (
      <div dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang}>
        <main data-shot={v} className="panel-screen charts ch-play" style={{ maxWidth: 1180, marginInline: 'auto' }}>
          {v === 'pa-live' ? (
            <>
              <p className="vocal-cue">{lang === 'he' ? 'עכשיו לנגן!' : 'Now play!'}</p>
              <LiveLeadSheet src={src} open bpm={bpm} heard={pnotes.filter((n) => n.beat < 26.4).map((n) => ({ beat: n.beat, midi: n.midi, dur: n.dur }))} beat={26.4} lang={lang} colours={colours} onColours={setColours} />
            </>
          ) : (
            <TakeTranscript src={src} notes={pnotes} bpm={bpm} lang={lang} mode="open" actions={{ onSend: sentPa }} start={v === 'pa-saved' || v === 'pa-select' ? { sel: [5, 6], saved: v === 'pa-saved' } : undefined} />
          )}
        </main>
      </div>
    );
  }
  if (v === 'rules')
    return (
      <div dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang} className="drills">
        <section data-shot={v} className="drill-run" style={{ maxWidth: 1180, marginInline: 'auto' }}>
          {['blue-crush'].map((id) => (
            <div key={id} className="tx-card k-card" data-rule-card={id}>
              <h4 className="tx-h">
                <span>{RULE_CARDS[id].name[lang]}</span>
              </h4>
              <p className="tx-small">{RULE_CARDS[id].how[lang]}</p>
              <RuleExamplePanel card={id} takeKey={0} lang={lang} />
            </div>
          ))}
        </section>
      </div>
    );
  return (
    <div dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang} className="drills">
      <section data-shot={v} className="drill-run" style={{ maxWidth: 1180, marginInline: 'auto' }}>
        {v === 'live' ? (
          <LiveLeadSheet src={txSourceOf(drill)} heard={heard} beat={22.6} lang={lang} colours={colours} onColours={setColours} />
        ) : (
          <TakeTranscript src={txSourceOf(drill)} notes={notes} bpm={bpm} lang={lang} mode={v === 'open' ? 'open' : 'graded'} actions={{ onSend: sent }} lh={credit} start={v === 'play' ? { listenAt: 14 } : v === 'select' || v === 'saved' ? { sel: [9, 12], saved: v === 'saved' } : undefined} />
        )}
      </section>
    </div>
  );
}
