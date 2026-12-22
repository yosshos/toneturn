// The wide-screen score rule (owner 2026-12-22: the piano is read at the instrument from 60–90 cm on a wide screen): what
// a take's score measures on screen, read as one snapshot — the staff gap, the heads, the fingering, and what touches what.
import type { Page } from '@playwright/test';

export type WideScore = {
  /** Staff gap and staff height (px), a head's width, the smallest fingering digit (px; 0 = none drawn). */
  gap: number;
  staff: number;
  head: number;
  finger: number;
  /** Fingering digits touching a head; heads or digits of one staff touching the other staff's lines, heads or digits. */
  fingerOnHead: number;
  staffClash: number;
  /** Heads and accidentals standing on a barline; heads of one hand running into the next onset's. */
  onBarline: number;
  runInto: number;
  /** The bars of the part being played, and how many of them are whole in view (a piece). */
  part: number;
  partIn: number;
  /** The drawing's share of the box's inner width. */
  share: number;
  /** The room left over the box's top and under its bottom, to the line above and the controls below (px). */
  over: number;
  under: number;
  /** Which marks clash (for a failure's message). */
  clashes: string[];
  /** Systems drawn, systems whole in view, staves of a system cut by the box's edge. */
  systems: number;
  inView: number;
  cut: number;
  /** The box, and the page: how much it scrolls down and sideways. */
  boxW: number;
  boxH: number;
  scrollY: number;
  scrollX: number;
  /** The keyboard diagram's height and the chord chart's symbol size (px; 0 = none). */
  keysH: number;
  chord: number;
  /** The take's button is on screen. */
  play: boolean;
};

export const wideScore = (page: Page, root = 'body'): Promise<WideScore> =>
  page.evaluate((root) => {
    type R = { left: number; right: number; top: number; bottom: number };
    const host = document.querySelector(root) ?? document.body;
    const vis = (e: Element) => e.getClientRects().length > 0;
    const box = [...host.querySelectorAll<HTMLElement>('.score-view[data-score]')].find(vis) ?? null;
    const out = { gap: 0, staff: 0, head: 0, finger: 0, fingerOnHead: 0, staffClash: 0, onBarline: 0, runInto: 0, part: 0, partIn: 0, share: 0, over: 0, under: 0, clashes: [] as string[], systems: 0, inView: 0, cut: 0, boxW: 0, boxH: 0, scrollY: 0, scrollX: 0, keysH: 0, chord: 0, play: false };
    const se = document.scrollingElement!;
    out.scrollY = se.scrollHeight - innerHeight;
    out.scrollX = se.scrollWidth - innerWidth;
    const kd = host.querySelector('.keys-diagram .keys-pad');
    if (kd && vis(kd)) out.keysH = Math.round(kd.getBoundingClientRect().height);
    const cc = [...host.querySelectorAll('.chord-chart .cc-chord')].filter(vis);
    if (cc.length) out.chord = Math.min(...cc.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    const btn = [...document.querySelectorAll<HTMLElement>('[data-drill-play], [data-drill-stop], .drill-take.rubato .k-take')].filter(vis)[0];
    if (btn) {
      const r = btn.getBoundingClientRect();
      out.play = r.top >= 0 && r.bottom <= innerHeight + 1;
    }
    const svg = box?.querySelector<SVGSVGElement>('.score-inner > div > svg');
    if (!box || !svg) return out;
    const b = box.getBoundingClientRect();
    out.boxW = Math.round(b.width);
    out.boxH = Math.round(b.height);
    const s = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
    const bcs = getComputedStyle(box);
    out.share = Math.round((100 * svg.getBoundingClientRect().width) / (box.clientWidth - parseFloat(bcs.paddingLeft) - parseFloat(bcs.paddingRight))) / 100;
    const [pf, pt] = (box.dataset.part ?? '').split('-').map(Number);
    if (box.dataset.part)
      for (let i = pf; i <= pt; i++) {
        const r = box.querySelector(`[data-score-bar="${i}"]`)?.getBoundingClientRect();
        out.part++;
        if (r && r.top >= b.top - 3 && r.bottom <= b.bottom + 3 && r.left >= b.left - 2 && r.right <= b.right + 2) out.partIn++;
      }
    // (the box as laid out against the box at the top of its room: what is over it; the rest of its column is under it)
    const mb = box.style.marginBlock;
    const mid = box.getBoundingClientRect();
    box.style.marginBlock = '0 auto';
    out.over = Math.round(mid.top - box.getBoundingClientRect().top);
    box.style.marginBlock = 'auto 0';
    out.under = Math.round(box.getBoundingClientRect().top - mid.top);
    box.style.marginBlock = mb;
    out.gap = Math.round(s * 100) / 10;
    out.staff = Math.round(s * 40);
    const rect = (e: Element): R => e.getBoundingClientRect();
    const hit = (p: R, q: R, m = 0) => p.left < q.right - m && q.left < p.right - m && p.top < q.bottom - m && q.top < p.bottom - m;
    // the staves by their lines (the first five long horizontal paths of a stave group), top to bottom, in systems
    const staves = [...svg.querySelectorAll('.vf-stave')].map((g) => {
      const ls = [...g.children].map(rect).filter((r) => r.right - r.left > 20 && r.bottom - r.top < 4).slice(0, 5);
      return { left: Math.min(...ls.map((r) => r.left)), right: Math.max(...ls.map((r) => r.right)), top: Math.min(...ls.map((r) => r.top)), bottom: Math.max(...ls.map((r) => r.bottom)) };
    });
    // (a rest is drawn as a note head too: only a written note carries its staff)
    const heads = [...svg.querySelectorAll('[data-staff] .vf-notehead, .vf-notehead[data-staff]')].map((h) => ({ r: rect(h.querySelector('path') ?? h), staff: h.closest('[data-staff]')?.getAttribute('data-staff') ?? 'R' }));
    const fing = [...svg.querySelectorAll('.vf-annotation:not([data-chord]) text')].map((t) => {
      const r = rect(t);
      const fs = parseFloat(getComputedStyle(t).fontSize) * s;
      // (a digit's ink: its cap height over the baseline, not the font's whole line box)
      const base = Number(t.getAttribute('y'));
      const y = svg.getBoundingClientRect().top + (base - svg.viewBox.baseVal.y) * s;
      return { r: { left: r.left, right: r.right, top: y - fs * 0.72, bottom: y }, fs, staff: t.closest('[data-staff]')?.getAttribute('data-staff') ?? 'R' };
    });
    if (heads.length) out.head = Math.round(heads.map((h) => h.r.right - h.r.left).sort((x, y) => x - y)[Math.floor(heads.length / 2)] * 10) / 10;
    if (fing.length) out.finger = Math.round(Math.min(...fing.map((f) => f.fs)) * 10) / 10;
    out.fingerOnHead = fing.filter((f) => heads.some((h) => hit(f.r, h.r, 0.5))).length;
    // (a barline: a thin tall mark of the stave; a note of the bar stands on its own side of it)
    const inks = heads.map((h) => ({ ...h, note: null as Element | null }));
    [...svg.querySelectorAll('.vf-stavenote[data-staff], [data-staff] .vf-stavenote')].forEach((n) => [...n.querySelectorAll('.vf-modifiers path')].map(rect).filter((r) => r.bottom - r.top > s * 12 && r.right - r.left < s * 14 && r.right - r.left > s * 4).forEach((r) => inks.push({ r, staff: '', note: n })));
    const lines = [...svg.querySelectorAll('.vf-stave rect, .vf-stavebarline rect, .vf-stavebarline path')].map(rect).filter((r) => r.right - r.left < s * 5 && r.bottom - r.top > s * 30);
    out.onBarline = inks.filter((x) => lines.some((l) => x.r.left < l.left - 1 && x.r.right > l.right + 1 && x.r.top < l.bottom + s * 40 && x.r.bottom > l.top - s * 40)).length;
    const cols = (staff: string) => [...svg.querySelectorAll('.vf-stavenote')].filter((n) => (n.getAttribute('data-staff') ?? n.closest('[data-staff]')?.getAttribute('data-staff')) === staff).map((n) => { const hs = [...n.querySelectorAll('.vf-notehead')].map((h) => rect(h.querySelector('path') ?? h)); return hs.length ? { left: Math.min(...hs.map((r) => r.left)), right: Math.max(...hs.map((r) => r.right)), top: Math.min(...hs.map((r) => r.top)), bottom: Math.max(...hs.map((r) => r.bottom)) } : null; }).filter((r): r is R => !!r);
    for (const h of ['R', 'L']) { const c = cols(h); for (let i = 1; i < c.length; i++) if (c[i].left > c[i - 1].left && c[i].left < c[i - 1].right - 1 && Math.abs(c[i].top - c[i - 1].top) < s * 60) out.runInto++; }
    const tops = [...new Set(staves.map((r) => Math.round(r.top)))].sort((x, y) => x - y);
    // (data-staves: the drawing says it is a grand staff; an older drawing: both hands' notes)
    const grand = svg.dataset.staves ? svg.dataset.staves === '2' : !!svg.querySelector('.vf-stavenote[data-staff="L"]') && !!svg.querySelector('.vf-stavenote[data-staff="R"]') && staves.length > 1;
    const per = grand ? 2 : 1;
    out.systems = Math.ceil(tops.length / per);
    for (let i = 0; i < out.systems; i++) {
      const mine = tops.slice(i * per, i * per + per);
      const st = staves.filter((r) => mine.includes(Math.round(r.top)));
      const t = Math.min(...st.map((r) => r.top));
      const z = Math.max(...st.map((r) => r.bottom));
      if (t >= b.top - 1 && z <= b.bottom + 1 && z <= innerHeight + 1) out.inView++;
      else if (z > b.top + 1 && t < b.bottom - 1) out.cut++;
      if (!grand || mine.length < 2) continue;
      const up = staves.filter((r) => Math.round(r.top) === mine[0])[0];
      const lo = staves.filter((r) => Math.round(r.top) === mine[1])[0];
      const inSys = (r: R) => (r.top + r.bottom) / 2 > t - 120 && (r.top + r.bottom) / 2 < z + 120;
      const ink = [...heads.map((h) => ({ r: h.r, staff: h.staff })), ...fing.map((f) => ({ r: f.r, staff: f.staff }))].filter((x) => inSys(x.r));
      const nearest = (r: R) => { const m = (r.top + r.bottom) / 2; return tops.reduce((best, y, k) => (Math.abs(m - y) < Math.abs(m - tops[best]) ? k : best), 0) / per; };
      const R = ink.filter((x) => x.staff === 'R' && Math.floor(nearest(x.r)) === i);
      const L = ink.filter((x) => x.staff === 'L' && Math.floor(nearest(x.r)) === i);
      const say = (why: string, x: { r: R }) => out.clashes.push(`${why} @${Math.round(x.r.left)},${Math.round(x.r.top)}-${Math.round(x.r.bottom)} staves ${Math.round(up.top)}-${Math.round(up.bottom)}/${Math.round(lo.top)}-${Math.round(lo.bottom)}`);
      R.filter((x) => x.r.bottom > lo.top + 1 && x.r.top < lo.bottom).forEach((x) => say('right on the bass staff', x));
      L.filter((x) => x.r.top < up.bottom - 1 && x.r.bottom > up.top).forEach((x) => say('left on the treble staff', x));
      R.filter((x) => L.some((y) => hit(x.r, y.r, 1))).forEach((x) => say('right on left', x));
      out.staffClash = out.clashes.length;
    }
    return out;
  }, root);
