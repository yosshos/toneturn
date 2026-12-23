// How much room the page leaves a part of the screen (owner 2026-12-22, the piano audits: small music on an empty wide
// screen). The one measure behind the wide screen's size rule: the shared score (ScoreView, lookLayout takeLayout), the
// keyboard diagram and the chord chart all grow into it — measured on the page as it is, so no screen needs a rule of its own.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** From this width (px) a take fills its room: the piano is read from 60–90 cm. */
export const WIDE_MIN = 1024;

export function useWide(min: number = WIDE_MIN): boolean {
  const q = `(min-width: ${min}px)`;
  const [wide, setWide] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const m = matchMedia(q);
    const on = () => setWide(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [q]);
  return wide;
}

/** The height (px) the page leaves an element: the screen less what stands over it and under it, each as it is now. A part that
 *  stands in the middle of its free room (`data-mid`) is read at the top of it: that room is its own. (Its auto margins cannot
 *  be read instead: Chrome reports them as 0 after some layouts.) Nothing is painted in between. */
export function pageRoom(el: HTMLElement): number {
  const mid: [HTMLElement, string][] = [];
  for (let p: HTMLElement | null = el; p; p = p.parentElement)
    if (p.hasAttribute('data-mid')) {
      mid.push([p, p.style.marginBlock]);
      p.style.marginBlock = '0';
    }
  try {
    return roomAt(el);
  } finally {
    for (const [e, was] of mid) e.style.marginBlock = was;
  }
}
function roomAt(el: HTMLElement, skip = '.score-page'): number {
  const flow = (e: Element) => {
    const p = getComputedStyle(e);
    return p.display !== 'none' && p.position !== 'absolute' && p.position !== 'fixed';
  };
  const px = (v: string) => parseFloat(v) || 0;
  let under = 0;
  let node: HTMLElement = el;
  let bottom = el.getBoundingClientRect().bottom;
  for (let p = node.parentElement; p && p !== document.documentElement; p = node.parentElement) {
    let low = bottom;
    let own = 0;
    for (let s = node.nextElementSibling; s; s = s.nextElementSibling) {
      if (!flow(s)) continue;
      // (a row with no box of its own, `display: contents`: its children are the rows)
      if (getComputedStyle(s).display === 'contents') {
        low = Math.max(low, ...[...s.children].filter(flow).map((c) => c.getBoundingClientRect().bottom));
        continue;
      }
      const r = s.getBoundingClientRect();
      // (the row that says which lines are in view is the score's own: takeLayout keeps its room — with it and without it the
      // room is the same, or the row would come and go: it is taken off only where a row under it was measured past it)
      if (s.matches(skip)) {
        own += r.height + px(getComputedStyle(s).marginTop) + px(getComputedStyle(s).marginBottom);
        continue;
      }
      if (r.height > 0) {
        low = Math.max(low, r.bottom + px(getComputedStyle(s).marginBottom));
        under -= own;
        own = 0;
      }
    }
    under += low - bottom;
    const cs = getComputedStyle(p);
    if (cs.display === 'contents') bottom = low;
    else {
      under += px(cs.paddingBottom) + px(cs.borderBottomWidth);
      bottom = p.getBoundingClientRect().bottom;
    }
    node = p;
  }
  return innerHeight - (el.getBoundingClientRect().top + scrollY) - under;
}

export interface PageRoom {
  /** The element's own width and the height it may take (px, its padding left out). */
  w: number;
  h: number;
  /** A take is running (html[data-taking], ui/takeFrame.ts). */
  taking: boolean;
  /** The height of the row that says which lines are in view, where this screen shows it (absent: the usual one). */
  pageRow?: number;
  /** The window it was read in and the side menu's width (away while a take plays): another one is read afresh. */
  win?: string;
  /** How often it has grown and shrunk in this window and phase (settleRoom). */
  grew?: number;
  shrank?: number;
}

/** A room may grow this often in one window and phase: a take once, a page between takes for each
 *  row that is folded away. */
const GROW = { taking: 1, page: 4 };
/** …and give way this often: a row that comes is one step; more is a room that follows its own drawing. */
const SHRINK = { taking: 3, page: 8 };

/**
 * The room after a new reading. Owner 2026-12-22 (0.261.0, "the notes flash like crazy"): what is drawn can change what is read —
 * a size that made the page scroll, the scrollbar that took its width from the page, a smaller size without a scrollbar, and
 * round again. So a room is settled once for a window and a phase: it gives way SHRINK times and grows GROW times at the most —
 * whatever the page does, it comes to rest. `r`: the room held (null: read afresh). The same object back:
 * nothing changed, nothing is drawn again.
 */
export function settleRoom(r: PageRoom | null, now: { w: number; h: number; taking: boolean; win: string; pageRow?: number; slack: number }): PageRoom {
  const { slack, ...next } = now;
  const h = now.h - (now.taking ? slack : 0);
  if (!r || r.win !== now.win || r.taking !== now.taking) return { ...next, h, grew: 0, shrank: 0 };
  const grew = r.grew ?? 0;
  // (a taller room during a take is a row that stepped aside between two takes: never a reason to draw again)
  const wider = now.w > r.w + 2;
  const grows = wider || (!now.taking && h > r.h + 2);
  if (grows && grew < (now.taking ? GROW.taking : GROW.page)) return { ...next, h, grew: grew + 1, shrank: r.shrank ?? 0 };
  const w = now.w < r.w - 2 ? now.w : r.w;
  // (during a take the slack kept free is there to be used: only a row past it takes from the music)
  const low = now.taking ? now.h : h;
  const less = low < r.h - 2 ? h : r.h;
  const shrank = r.shrank ?? 0;
  if ((w === r.w && less === r.h) || shrank >= (now.taking ? SHRINK.taking : SHRINK.page)) return r;
  return { ...r, w, h: less, shrank: shrank + 1 };
}

/** While a take runs its rows change a little under the score (the timing strip in the count-in's place): this much room is
 *  left for them (px), so the music never changes its size under the player's eyes. */
const TAKE_SLACK = 24;

/** Under this (px) the page is no one-screen take (a preview in a long page, a sheet that scrolls): the room is `least`. */
const ONE_SCREEN = 200;

/** An element's room, kept up to date: the page's rows fold, come and go (a brief, the take's chrome). Null when `on` is false.
 *  `passage`: what is drawn — another one is read afresh (a held room is one passage's).
 *  `least`: its height where the page leaves it none (a share of the screen's height; absent: 120 px). */
export function usePageRoom(box: { current: HTMLElement | null }, on: boolean, least = 0, passage: unknown = null): PageRoom | null {
  const [room, setRoom] = useState<PageRoom | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!on || !el) return setRoom(null);
    let fresh = true;
    const read = () => {
      const cs = getComputedStyle(el);
      const w = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      const free = pageRoom(el) - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0) - 2;
      const taking = document.documentElement.hasAttribute('data-taking');
      // (during a take never more than the page has: the page does not scroll)
      const h = free < ONE_SCREEN ? Math.max(120, free, taking ? 0 : least * innerHeight) : free;
      // (a take block of one fixed height leaves none: path.css --take-slack)
      const own = parseFloat(cs.getPropertyValue('--take-slack'));
      const slack = Number.isFinite(own) ? own : TAKE_SLACK;
      const row = parseFloat(cs.getPropertyValue('--page-row'));
      if (!(w > 0)) return;
      const anew = fresh;
      fresh = false;
      setRoom((r) => settleRoom(anew ? null : r, { w, h, taking, slack, win: `${innerWidth}x${innerHeight}|${cs.getPropertyValue('--side-w')}`, ...(Number.isFinite(row) ? { pageRow: row } : {}) }));
    };
    read();
    // the element's width, and every row beside it up to the page
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    const mo = typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => (watch(), read()));
    const watch = () => {
      ro?.observe(el);
      for (let p: HTMLElement | null = el; p && p !== document.body; p = p.parentElement) for (const s of p.parentElement?.children ?? []) if (s !== p) ro?.observe(s);
    };
    watch();
    // (a row that comes or goes, not only one that grows)
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) mo?.observe(p, { childList: true });
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-taking'] });
    window.addEventListener('resize', read);
    return () => {
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener('resize', read);
    };
  }, [on, passage]); // eslint-disable-line react-hooks/exhaustive-deps
  return room;
}

/** Kept free under a scaled part (px): what its own unscaled gaps and the rounding of the scale may add. */
const SCALE_SLACK = 8;

/** A part's scale and what it was settled for. */
export interface PartScale {
  key: string;
  k: number;
  ups: number;
  downs: number;
}
/** How often a part may still be made larger or smaller for one thing drawn in one window and phase (its height is measured as
 *  drawn: a gap that does not grow with it is settled in a pass or two). */
const RESCALE = { ups: 1, downs: 3 };
/**
 * The scale after a drawing. It is asked in the layout step of every drawing, and every answer is a new drawing: coordinator
 * 2026-12-23, the level test stopped with "Maximum update depth exceeded" — the tries started again whenever the part's own
 * height or the room changed, and a scale changes both. So the count is by what is drawn, the window and the phase (`key`, none
 * of them a size the scale can change) and never starts again within it: at most 1 + RESCALE answers, whatever is measured.
 */
export function settleScale(s: PartScale | null, now: { key: string; own: number; w: number; h: number; partW: number; max: number }): PartScale {
  const want = Math.floor(100 * Math.max(1, Math.min(now.max, now.w / now.partW, (now.h - SCALE_SLACK) / Math.max(1, now.own)))) / 100;
  if (!s || s.key !== now.key) return { key: now.key, k: want, ups: 0, downs: 0 };
  if (want > s.k + 0.02 && s.ups < RESCALE.ups) return { ...s, k: want, ups: s.ups + 1 };
  if (want < s.k - 0.02 && s.downs < RESCALE.downs) return { ...s, k: want, downs: s.downs + 1 };
  return s;
}

/**
 * How many times its own size a part of a take is drawn to fill its room (the keyboard diagram, the chord chart): 1 to `max`,
 * no wider than the room (`w`: its width at 1). `id`: what is drawn (another diagram, a row of its own that comes or goes) — a
 * word for the content, never a size. Its style sheet scales by `--room-k`.
 */
export function useRoomScale(box: { current: HTMLElement | null }, on: boolean, o: { w: number; max: number; id: string }): number {
  const room = usePageRoom(box, on);
  const [k, setK] = useState(1);
  const at = useRef<PartScale | null>(null);
  // (after every drawing: a row of the part's own — the demonstration's bar — takes its share too)
  useLayoutEffect(() => {
    const el = box.current;
    if (!room || !el) return setK(1);
    at.current = settleScale(at.current, { key: `${room.win}|${room.taking}|${o.id}`, own: el.offsetHeight / k, w: room.w, h: room.h, partW: o.w, max: o.max });
    setK(at.current.k);
  });
  return k;
}
