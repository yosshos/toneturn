// The performance marks' drawing (owner 2026-12-12: one shared staff renderer — ScoreView, for drills, reading, licks and
// the piece coach): dynamics, hairpins, articulations, fermatas, slurs, pedal
// brackets and octave lines, drawn into the staff's own SVG from engine/perfMarks.ts's layout, so they scale with the
// staff and keep clear of the heads. Text marks (pp … ff, Ped., 8va) are Latin and left-to-right inside right-to-left
// screens (SVG direction="ltr", unicode-bidi embed). Plus the "Marks" legend (en + he) listing only the marks shown.

import { useState } from 'react';
type Lang = 'he' | 'en';
import type { ItemGeo, PerfKind, PerfLayout, StaffGeo } from '../engine/perfMarks';

const NS = 'http://www.w3.org/2000/svg';
const SERIF = "'Times New Roman', Times, Georgia, serif";
const INK = '#1f1f24';

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}
const n2 = (x: number) => Math.round(x * 100) / 100;
const text = (x: number, y: number, s: string, size: number, o: { italic?: boolean; bold?: boolean; perf: string }) => {
  const t = el('text', { x: n2(x), y: n2(y), 'font-family': SERIF, 'font-size': n2(size), 'font-style': o.italic ? 'italic' : 'normal', 'font-weight': o.bold ? 700 : 400, fill: INK, direction: 'ltr', 'unicode-bidi': 'embed', 'text-anchor': 'start', 'data-perf': o.perf });
  t.textContent = s;
  return t;
};

/** Draw the marks laid out for one staff line (again after every redraw: the previous layer of `key` is replaced). */
export function drawPerf(svg: SVGSVGElement | null, L: PerfLayout, sp: number, key = 'perf'): void {
  if (!svg) return;
  svg.querySelectorAll(`g.perf-layer[data-layer="${key}"]`).forEach((g) => g.remove());
  const g = el('g', { class: 'perf-layer', 'data-layer': key, direction: 'ltr' });
  const line = (x1: number, y1: number, x2: number, y2: number, w: number, perf: string, dash?: string) => el('line', { x1: n2(x1), y1: n2(y1), x2: n2(x2), y2: n2(y2), stroke: INK, 'stroke-width': n2(w), 'stroke-linecap': 'round', 'data-perf': perf, ...(dash ? { 'stroke-dasharray': dash } : {}) });
  const box = (e: SVGElement, b: { x: number; y: number; w: number; h: number }) => {
    e.setAttribute('data-box', `${n2(b.x)} ${n2(b.y)} ${n2(b.w)} ${n2(b.h)}`);
    return e;
  };
  for (const a of L.art) {
    if (a.kind === 'stac') g.append(box(el('circle', { cx: n2(a.x), cy: n2(a.y), r: n2(0.19 * sp), fill: INK, 'data-perf': 'stac' }), a.box));
    else if (a.kind === 'ten') g.append(box(line(a.x - 0.55 * sp, a.y, a.x + 0.55 * sp, a.y, 0.2 * sp, 'ten'), a.box));
    else {
      // the accent: a wedge opening to the left
      const h = a.box.h / 2;
      g.append(box(el('path', { d: `M${n2(a.x - 0.6 * sp)} ${n2(a.y - h)}L${n2(a.x + 0.6 * sp)} ${n2(a.y)}L${n2(a.x - 0.6 * sp)} ${n2(a.y + h)}`, fill: 'none', stroke: INK, 'stroke-width': n2(0.16 * sp), 'stroke-linejoin': 'miter', 'data-perf': 'accent' }), a.box));
    }
  }
  for (const f of L.ferm) {
    const r = 0.85 * sp;
    const grp = el('g', { 'data-perf': 'ferm' });
    grp.append(el('path', { d: `M${n2(f.x - r)} ${n2(f.y)}A${n2(r)} ${n2(r * 0.95)} 0 0 1 ${n2(f.x + r)} ${n2(f.y)}`, fill: 'none', stroke: INK, 'stroke-width': n2(0.18 * sp) }));
    grp.append(el('circle', { cx: n2(f.x), cy: n2(f.y - 0.18 * sp), r: n2(0.17 * sp), fill: INK }));
    g.append(box(grp, f.box));
  }
  for (const s of L.slur) {
    // a slur thick in the middle, thin at the ends: the outer and inner curves filled between
    const t = 0.11 * sp;
    const d = `M${n2(s.x0)} ${n2(s.y0)}C${n2(s.c0)} ${n2(s.cy - t)} ${n2(s.c1)} ${n2(s.cy - t)} ${n2(s.x1)} ${n2(s.y1)}C${n2(s.c1)} ${n2(s.cy + t)} ${n2(s.c0)} ${n2(s.cy + t)} ${n2(s.x0)} ${n2(s.y0)}Z`;
    g.append(box(el('path', { d, fill: INK, stroke: INK, 'stroke-width': n2(0.04 * sp), 'data-perf': 'slur' }), s.box));
  }
  for (const o of L.ott) {
    const grp = el('g', { 'data-perf': o.up ? '8va' : '8vb' });
    const num = o.text.replace(/\D+$/, '');
    const sup = o.text.slice(num.length);
    const t = text(o.x0, o.y, num, o.size, { italic: true, bold: true, perf: o.up ? '8va' : '8vb' });
    const ts = document.createElementNS(NS, 'tspan');
    ts.setAttribute('font-size', String(n2(o.size * 0.62)));
    ts.setAttribute('dy', String(n2(o.up ? -o.size * 0.32 : 0)));
    ts.textContent = sup;
    t.append(ts);
    grp.append(t);
    const lx = o.x0 + o.size * (0.55 * num.length + 0.62 * 0.5 * sup.length) + 0.4 * sp;
    const ly = o.y - o.size * 0.35;
    if (o.x1 > lx + sp) {
      grp.append(line(lx, ly, o.x1, ly, 0.12 * sp, o.up ? '8va' : '8vb', `${n2(0.6 * sp)} ${n2(0.4 * sp)}`));
      if (o.hook) grp.append(line(o.x1, ly, o.x1, ly + (o.up ? 0.9 : -0.9) * sp, 0.12 * sp, o.up ? '8va' : '8vb'));
    }
    g.append(box(grp, o.box));
  }
  for (const d of L.dyn) g.append(box(text(d.x, d.y, d.text, d.size, { italic: true, bold: true, perf: d.text }), d.box));
  for (const h of L.hair) {
    const open = h.kind === 'cresc' ? h.x1 : h.x0;
    const shut = h.kind === 'cresc' ? h.x0 : h.x1;
    const grp = el('g', { 'data-perf': h.kind });
    if (h.cont) {
      // "cresc. - - -" going on from the line before: its dashes only
      grp.append(el('line', { x1: n2(h.x0), y1: n2(h.y), x2: n2(h.x1), y2: n2(h.y), stroke: INK, 'stroke-width': n2(0.1 * sp), 'stroke-dasharray': `${n2(0.6 * sp)} ${n2(0.6 * sp)}` }));
      g.append(box(grp, h.box));
      continue;
    }
    if (h.text) {
      // the words of a long change (hairNotation): "cresc." then a dashed line to the span's end
      const size = h.size ?? 1.3 * sp;
      grp.append(text(h.x0, h.y + 0.35 * size, h.text, size, { italic: true, perf: h.kind }));
      const tx = h.x0 + 0.5 * size * h.text.length + 0.6 * sp;
      if (h.x1 > tx + sp) grp.append(el('line', { x1: n2(tx), y1: n2(h.y), x2: n2(h.x1), y2: n2(h.y), stroke: INK, 'stroke-width': n2(0.1 * sp), 'stroke-dasharray': `${n2(0.6 * sp)} ${n2(0.6 * sp)}` }));
      g.append(box(grp, h.box));
      continue;
    }
    grp.append(line(shut, h.y, open, h.y - h.h / 2, 0.12 * sp, h.kind));
    grp.append(line(shut, h.y, open, h.y + h.h / 2, 0.12 * sp, h.kind));
    g.append(box(grp, h.box));
  }
  for (const p of L.ped) {
    const grp = el('g', { 'data-perf': 'ped' });
    let lx = p.x0;
    if (p.text) {
      grp.append(text(p.x0, p.y, 'Ped.', p.size, { italic: true, bold: true, perf: 'ped' }));
      lx = p.x0 + 2.3 * p.size;
    } else {
      // a change: the notch (the old pedal up and the new one down at one place)
      grp.append(el('path', { d: `M${n2(p.x0 - 0.5 * sp)} ${n2(p.y - 0.25 * sp)}L${n2(p.x0)} ${n2(p.y - 1.1 * sp)}L${n2(p.x0 + 0.5 * sp)} ${n2(p.y - 0.25 * sp)}`, fill: 'none', stroke: INK, 'stroke-width': n2(0.12 * sp) }));
      lx = p.x0 + 0.5 * sp;
    }
    const ly = p.y - 0.25 * sp;
    if (p.x1 > lx) grp.append(line(lx, ly, p.x1, ly, 0.12 * sp, 'ped'));
    if (p.hook) grp.append(line(p.x1, ly, p.x1, ly - 0.85 * sp, 0.12 * sp, 'ped'));
    g.append(box(grp, p.box));
  }
  g.setAttribute('data-kinds', [...new Set([...L.dyn.map((d) => d.text), ...L.hair.map((h) => h.kind), ...L.art.map((a) => a.kind), ...(L.ferm.length ? ['ferm'] : []), ...(L.slur.length ? ['slur'] : []), ...(L.ped.length ? ['ped'] : []), ...(L.clef.length ? ['clef'] : []), ...L.ott.map((o) => (o.up ? '8va' : '8vb'))])].join(' '));
  svg.append(g);
}

/** A drawn VexFlow note's geometry for the layout (heads, stem, voice); `labelled`: a label under it (a finger, "late"). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function vfItemGeo(sn: any, o: { rest?: boolean; v2?: boolean; labelled?: boolean; staff: StaffGeo }): ItemGeo {
  const { sp } = o.staff;
  let x = 0;
  let hw = 0.65 * sp;
  try {
    x = (sn.getNoteHeadBeginX() + sn.getNoteHeadEndX()) / 2;
    hw = Math.max(0.4 * sp, (sn.getNoteHeadEndX() - sn.getNoteHeadBeginX()) / 2);
  } catch {
    try {
      x = sn.getAbsoluteX();
    } catch {
      /* not formatted */
    }
  }
  if (o.rest) return { x, hw, heads: [], stem: 0 };
  let heads: number[] = [];
  try {
    heads = (sn.getYs() as number[]).slice();
  } catch {
    /* not formatted */
  }
  let stem: 1 | -1 | 0 = 0;
  let tip: number | undefined;
  try {
    if (typeof sn.hasStem === 'function' && sn.hasStem()) {
      stem = sn.getStemDirection() === 1 ? 1 : -1;
      const ex = sn.getStemExtents();
      tip = stem === 1 ? Math.min(ex.topY, ex.baseY) : Math.max(ex.topY, ex.baseY);
    }
  } catch {
    /* no stem */
  }
  const below = o.labelled && heads.length ? Math.max(o.staff.bottom, Math.max(...heads) + sp / 2, stem === -1 && tip !== undefined ? tip : -Infinity) + 1.9 * sp : undefined;
  return { x, hw, heads, stem, ...(tip !== undefined ? { tip } : {}), ...(o.v2 ? { v2: true } : {}), ...(below !== undefined ? { below } : {}) };
}

// ---------------------------------------------------------------- the legend

const LABEL: Record<PerfKind, { en: string; he: string }> = {
  pp: { en: 'very soft', he: 'חלש מאוד' },
  p: { en: 'soft', he: 'חלש' },
  mp: { en: 'medium soft', he: 'חלש בינוני' },
  mf: { en: 'medium loud', he: 'חזק בינוני' },
  f: { en: 'loud', he: 'חזק' },
  ff: { en: 'very loud', he: 'חזק מאוד' },
  cresc: { en: 'getting louder', he: 'מתחזק' },
  dim: { en: 'getting softer', he: 'נחלש' },
  stac: { en: 'staccato: short', he: 'סטקטו: קצר' },
  accent: { en: 'accent: stronger', he: 'הדגשה: חזק יותר' },
  ten: { en: 'tenuto: full length', he: 'טנוטו: באורך מלא' },
  ferm: { en: 'pause: hold longer', he: 'פרמטה: להחזיק יותר' },
  slur: { en: 'slur: smoothly joined', he: 'לגאטו: מחובר וחלק' },
  ped: { en: 'pedal down, up at the hook', he: 'פדל למטה, למעלה בסוף הקו' },
  clef: { en: 'clef change', he: 'החלפת מפתח' },
  '8va': { en: 'an octave higher', he: 'אוקטבה גבוה יותר' },
  '8vb': { en: 'an octave lower', he: 'אוקטבה נמוך יותר' },
  // owner 2026-12-13: the ornament signs (engine/ornaments.ts ORN_HOW); played or left out, both count
  prall: { en: 'upper mordent: note, step up, note (optional)', he: 'מורדנט עליון: צליל, צעד למעלה, צליל (רשות)' },
  mordent: { en: 'mordent: note, step down, note (optional)', he: 'מורדנט: צליל, צעד למטה, צליל (רשות)' },
  turn: { en: 'turn: above, note, below, note (optional)', he: 'גרופטו: מעל, צליל, מתחת, צליל (רשות)' },
  trill: { en: 'trill: alternate with the note above (optional)', he: 'טריל: לסירוגין עם הצליל שמעל (רשות)' },
};

/** A small picture of each mark (the shape the staff draws), always left-to-right. */
function PerfIcon({ k }: { k: PerfKind }) {
  const s = { stroke: 'currentColor', fill: 'none', strokeWidth: 1.6, strokeLinecap: 'round' as const };
  const word = (t: string, size = 12, x = 3) => (
    <text x={x} y={13} fontFamily={SERIF} fontStyle="italic" fontWeight={700} fontSize={size} fill="currentColor" direction="ltr">
      {t}
    </text>
  );
  const body = (() => {
    switch (k) {
      case 'cresc':
        return <path d="M3 9L25 4M3 9L25 14" {...s} />;
      case 'dim':
        return <path d="M3 4L25 9M3 14L25 9" {...s} />;
      case 'stac':
        return (
          <>
            <ellipse cx={14} cy={6} rx={4.4} ry={3.2} transform="rotate(-20 14 6)" fill="currentColor" />
            <circle cx={14} cy={13.5} r={1.6} fill="currentColor" />
          </>
        );
      case 'accent':
        return <path d="M8 4L21 9L8 14" {...s} strokeLinecap="butt" />;
      case 'ten':
        return (
          <>
            <ellipse cx={14} cy={6} rx={4.4} ry={3.2} transform="rotate(-20 14 6)" fill="currentColor" />
            <path d="M9 13.5H19" {...s} strokeWidth={1.8} />
          </>
        );
      case 'ferm':
        return (
          <>
            <path d="M7 13A7 7 0 0 1 21 13" {...s} />
            <circle cx={14} cy={11.5} r={1.5} fill="currentColor" />
          </>
        );
      case 'slur':
        return <path d="M3 13Q14 2 25 13" {...s} />;
      case 'ped':
        return word('Ped.', 10, 1);
      case 'clef':
        return (
          <text x={7} y={15} fontFamily="Bravura, 'Noto Music', serif" fontSize={16} fill="currentColor" direction="ltr">
            𝄢
          </text>
        );
      case '8va':
        return word('8va', 11);
      case '8vb':
        return word('8vb', 11);
      // the ornament signs as the staff draws them: the short zigzag, with a stroke through it for the mordent
      case 'prall':
        return <path d="M5 11L9 6L13 11L17 6L21 11" {...s} />;
      case 'mordent':
        return <path d="M5 11L9 6L13 11L17 6L21 11M13 3V15" {...s} />;
      case 'turn':
        return <path d="M5 9C5 4 11 4 14 9C17 14 23 14 23 9" {...s} />;
      case 'trill':
        return word('tr', 13, 7);
      default:
        return word(k, 13, k.length > 1 ? 3 : 8);
    }
  })();
  return (
    <svg className="perf-icon" viewBox="0 0 28 18" width="28" height="18" aria-hidden="true" style={{ direction: 'ltr' }}>
      {body}
    </svg>
  );
}

/** The marks' key: a small "Marks" chip by the score opens the list of the marks this score shows (en / he). */
export function PerfLegend({ kinds, lang, open: open0 = false, titled = false, extra = [] }: { kinds: readonly PerfKind[]; lang: Lang; open?: boolean; /** A variation take (SPEC-VARIATIONS v2 mockup): the legend open under the staff with its title line, no chip. */ titled?: boolean; /** Marks drawn outside the engraving (a piece variant's swing sign, LBC §6.4), after the engraved ones. */ extra?: readonly { k: string; icon: import('react').ReactNode; label: string }[] }) {
  const [open, setOpen] = useState(open0);
  if (!kinds.length && !extra.length) return null;
  const he = lang === 'he';
  const more = extra.map((x) => (
    <li key={`x-${x.k}`} className="perf-legend-item" data-perf-kind={x.k}>
      {x.icon}
      <span>{x.label}</span>
    </li>
  ));
  if (titled)
    return (
      <div className="perf-legend titled" data-perf-legend={kinds.join(' ')}>
        <ul className="perf-legend-row" role="list">
          <li className="perf-legend-title">{he ? 'סימנים' : 'Marks'}</li>
          {kinds.map((k) => (
            <li key={k} className="perf-legend-item" data-perf-kind={k}>
              <PerfIcon k={k} />
              <span>{he ? LABEL[k].he : LABEL[k].en}</span>
            </li>
          ))}
          {more}
        </ul>
      </div>
    );
  return (
    <div className={`perf-legend${open ? ' open' : ''}`} data-perf-legend={kinds.join(' ')}>
      <button type="button" className="perf-legend-chip" aria-expanded={open} onClick={() => setOpen((x) => !x)}>
        {he ? 'סימנים' : 'Marks'}
        <span className="perf-legend-count" aria-hidden="true">
          {kinds.length + extra.length}
        </span>
      </button>
      {open && (
        <ul className="perf-legend-list" role="list">
          {kinds.map((k) => (
            <li key={k} className="perf-legend-item" data-perf-kind={k}>
              <PerfIcon k={k} />
              <span>{he ? LABEL[k].he : LABEL[k].en}</span>
            </li>
          ))}
          {more}
        </ul>
      )}
    </div>
  );
}

export const PERF_LABEL = LABEL;
