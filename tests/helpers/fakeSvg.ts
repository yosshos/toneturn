// A document just big enough for VexFlow's SVG drawing to run in a test, and to be measured: elements keep their attributes and
// children, a box is read from the drawn path's own coordinates (VexFlow writes them absolute) or a rectangle's. No fonts: a text has
// no box. Used by the bar-line sweep (tests/headsInsideBars.test.ts).

export interface Box { x: number; y: number; width: number; height: number }

export class FakeEl {
  readonly attrs = new Map<string, string>();
  readonly children: FakeEl[] = [];
  readonly style: Record<string, string> = {};
  parent: FakeEl | null = null;
  textContent = '';
  constructor(readonly tag: string, private readonly ids: Map<string, FakeEl>) {}
  setAttribute(k: string, v: unknown): void {
    this.attrs.set(k, String(v));
    if (k === 'id') this.ids.set(String(v), this);
  }
  setAttributeNS(_ns: unknown, k: string, v: unknown): void {
    this.setAttribute(k, v);
  }
  getAttribute(k: string): string | null {
    return this.attrs.get(k) ?? null;
  }
  removeAttribute(k: string): void {
    this.attrs.delete(k);
  }
  appendChild(e: FakeEl): FakeEl {
    e.parent = this;
    this.children.push(e);
    return e;
  }
  append(...es: FakeEl[]): void {
    es.forEach((e) => this.appendChild(e));
  }
  removeChild(e: FakeEl): FakeEl {
    const i = this.children.indexOf(e);
    if (i >= 0) this.children.splice(i, 1);
    e.parent = null;
    return e;
  }
  get firstElementChild(): FakeEl | null {
    return this.children[0] ?? null;
  }
  get lastElementChild(): FakeEl | null {
    return this.children[this.children.length - 1] ?? null;
  }
  get nextElementSibling(): FakeEl | null {
    const s = this.parent?.children ?? [];
    return s[s.indexOf(this) + 1] ?? null;
  }
  set innerHTML(v: string) {
    if (v) throw new Error('fakeSvg: only an empty innerHTML');
    this.children.length = 0;
  }
  /** Every element under this one that carries the class. */
  byClass(c: string): FakeEl[] {
    return this.children.flatMap((e) => [...((e.getAttribute('class') ?? '').split(' ').includes(c) ? [e] : []), ...e.byClass(c)]);
  }
  /** By tag or by #id: what the renderer asks for while it draws. */
  querySelector(sel: string): FakeEl | null {
    if (sel.startsWith('#')) return this.ids.get(sel.slice(1)) ?? null;
    for (const e of this.children) {
      const hit = e.tag === sel ? e : e.querySelector(sel);
      if (hit) return hit;
    }
    return null;
  }
  querySelectorAll(): FakeEl[] {
    return [];
  }
  getBBox(): Box {
    const xs: number[] = [];
    const ys: number[] = [];
    const add = (e: FakeEl): void => {
      if (e.tag === 'path') {
        const n = [...(e.getAttribute('d') ?? '').matchAll(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g)].map((m) => Number(m[0]));
        if (!/A/.test(e.getAttribute('d') ?? '')) n.forEach((v, i) => (i % 2 ? ys : xs).push(v));
      } else if (e.tag === 'rect') {
        const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((k) => Number(e.getAttribute(k) ?? 0));
        xs.push(x, x + w);
        ys.push(y, y + h);
      }
      e.children.forEach(add);
    };
    add(this);
    if (!xs.length) return { x: 0, y: 0, width: 0, height: 0 };
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
  }
}

/** Runs `draw` on an empty box with the stand-in document in place; the document before it is put back. */
export function withFakeSvg<T>(draw: (box: FakeEl) => T): { out: T; box: FakeEl } {
  const g = globalThis as unknown as { document?: unknown };
  const had = 'document' in g;
  const was = g.document;
  const ids = new Map<string, FakeEl>();
  g.document = { createElementNS: (_: string, tag: string) => new FakeEl(tag, ids), createElement: (tag: string) => new FakeEl(tag, ids), getElementById: (id: string) => ids.get(id) ?? null };
  try {
    const box = new FakeEl('div', ids);
    return { out: draw(box), box };
  } finally {
    if (had) g.document = was;
    else delete g.document;
  }
}
