// The classical library browsed by composer (library-ui spec, 2026-12-08): each composer's pieces grouped by collection
// or work (Kinderszenen, Op. 100, the Well-Tempered Clavier I, a sonata → its movements), and the composer index (years,
// period, count). Pure. Collection names are given only where the published name is certain; otherwise the group is
// named by its catalogue stem ("Op. 840") or the shared work title.

import type { Bi, LibraryItem, Period } from './schema';

export interface Collection {
  /** Groups items within one composer. */
  key: string;
  name: Bi;
  /** The catalogue stem shown beside the name ("Op. 100"), when the name does not carry it. */
  stem?: string;
  /** The row title inside the group when the work name is repeated in it ("Bourrée I"). */
  short?: Bi;
}

/** `key`: one group across several catalogue stems (no stem shown); `noStem`: a catalogue range, one group, no stem. */
const NAMED: { composer: string; test: (cat: string) => boolean; name: Bi; key?: string; noStem?: true }[] = [
  { composer: 'Bach', test: (c) => bwv(c, 772, 786), noStem: true, name: { en: 'Inventions', he: 'אינוונציות' } },
  { composer: 'Bach', test: (c) => bwv(c, 787, 801), noStem: true, name: { en: 'Sinfonias', he: 'סינפוניות' } },
  { composer: 'Bach', test: (c) => bwv(c, 846, 869), noStem: true, name: { en: 'Well-Tempered Clavier I', he: 'הפסנתר המושווה I' } },
  { composer: 'Bach', test: (c) => bwv(c, 870, 893), noStem: true, name: { en: 'Well-Tempered Clavier II', he: 'הפסנתר המושווה II' } },
  { composer: 'Bach', test: (c) => bwv(c, 924, 943), noStem: true, name: { en: 'Little Preludes', he: 'פרלודים קטנים' } },
  { composer: 'Bach', test: (c) => stemOf(c) === '371 Chorales', noStem: true, name: { en: '371 Chorales', he: '371 כוראלים' } },
  { composer: 'Burgmüller', test: (c) => stemOf(c) === 'Op. 100', name: { en: '25 Easy and Progressive Studies', he: '25 אטיודים קלים והדרגתיים' } },
  { composer: 'Czerny', test: (c) => stemOf(c) === 'Op. 599', name: { en: 'Practical Method for Beginners', he: 'שיטה מעשית למתחילים' } },
  { composer: 'Czerny', test: (c) => stemOf(c) === 'Op. 821', name: { en: '160 Eight-Measure Exercises', he: '160 תרגילים בני שמונה תיבות' } },
  { composer: 'Schumann', test: (c) => stemOf(c) === 'Op. 15', name: { en: 'Kinderszenen', he: 'סצנות מן הילדות' } },
  { composer: 'Tchaikovsky', test: (c) => stemOf(c) === 'Op. 39', name: { en: 'Album for the Young', he: 'אלבום לנוער' } },
  { composer: 'Tchaikovsky', test: (c) => stemOf(c) === 'Op. 37a', name: { en: 'The Seasons', he: 'עונות השנה' } },
  { composer: 'Chopin', test: (c) => stemOf(c) === 'Op. 28', name: { en: 'Preludes', he: 'פרלודים' } },
  { composer: 'Chopin', test: (c) => stemOf(c) === 'Op. 10' || stemOf(c) === 'Op. 25', name: { en: 'Études', he: 'אטיודים' } },
  { composer: 'Liszt', test: (c) => stemOf(c) === 'S. 172', name: { en: 'Consolations', he: 'נחמות' } },
  { composer: 'Mendelssohn', test: (c) => stemOf(c) === 'Op. 19' || stemOf(c) === 'Op. 30', name: { en: 'Songs without Words', he: 'שירים ללא מילים' }, key: 'songs-without-words' },
  { composer: 'Schubert', test: (c) => c === 'D. 899 No. 3' || c === 'D. 935 No. 2' || stemOf(c) === 'D. 899' || stemOf(c) === 'D. 935', name: { en: 'Impromptus', he: 'אימפרומפטו' }, key: 'impromptus' },
  { composer: 'Giuliani', test: (c) => stemOf(c) === 'Op. 50', name: { en: 'Le Papillon', he: 'הפרפר (Le Papillon)' } },
  { composer: 'Carcassi', test: (c) => stemOf(c) === 'Op. 60', name: { en: '25 Melodic and Progressive Studies', he: '25 אטיודים מלודיים והדרגתיים' } },
];

function bwv(cat: string, lo: number, hi: number): boolean {
  const m = /^BWV (\d+)/.exec(cat);
  return !!m && +m[1] >= lo && +m[1] <= hi;
}
/** "Op. 100 No. 2" → "Op. 100"; a catalogue without a number in a set comes back as it is. */
export function stemOf(cat: string): string {
  return cat.replace(/\s+No\.?\s*\S+.*$/, '').trim();
}

const MOVEMENT_EN = /^(.*?),\s*(\d+(?:st|nd|rd|th) movement.*)$/;
const MOVEMENT_HE = /^(.*),\s*(פרק.*)$/;

export function collectionOf(x: LibraryItem): Collection {
  const stem = stemOf(x.catalogue);
  const named = NAMED.find((n) => n.composer === x.composerKey && n.test(x.catalogue));
  const ci = x.title.en.indexOf(': ');
  const hi = x.title.he.indexOf(': ');
  if (named) {
    // "Well-Tempered Clavier I: Prelude No. 6 in D minor" reads "Prelude No. 6 in D minor" inside its group
    const short = ci > 0 && hi > 0 ? { en: x.title.en.slice(ci + 2), he: x.title.he.slice(hi + 2) } : undefined;
    return named.key || named.noStem ? { key: named.key ?? `n:${named.name.en}`, name: named.name, short } : { key: `n:${named.name.en}|${stem}`, name: named.name, stem, short };
  }
  // a work's parts: "English Suite No. 1 in A: Bourrée I", "Sonata in A, 1st movement: Theme"
  if (ci > 0 && hi > 0) {
    const name = { en: x.title.en.slice(0, ci), he: x.title.he.slice(0, hi) };
    return { key: `w:${name.en}`, name, stem: x.catalogue, short: { en: x.title.en.slice(ci + 2), he: x.title.he.slice(hi + 2) } };
  }
  // a sonata's movements: "Sonatina in C, 1st movement (Allegro)"
  const me = MOVEMENT_EN.exec(x.title.en);
  const mh = MOVEMENT_HE.exec(x.title.he);
  if (me && mh) return { key: `w:${me[1]}|${x.catalogue}`, name: { en: me[1], he: mh[1] }, stem: x.catalogue, short: { en: cap(me[2]), he: mh[2] } };
  // a numbered set: "Op. 840 No. 3" → "Op. 840"; else the catalogue itself (several items may share it)
  return { key: `c:${stem}`, name: { en: stem, he: stem } };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface CollectionGroup {
  /** null: the composer's single pieces ("Other pieces"). */
  collection: Collection | null;
  items: LibraryItem[];
}

/** One composer's pieces in groups: collections of two or more first (by their easiest piece), single pieces last. */
export function groupByCollection(items: LibraryItem[], lang: 'en' | 'he'): CollectionGroup[] {
  const m = new Map<string, { collection: Collection; items: LibraryItem[] }>();
  for (const x of items) {
    const c = collectionOf(x);
    const g = m.get(c.key);
    if (g) g.items.push(x);
    else m.set(c.key, { collection: c, items: [x] });
  }
  const byLevel = (a: LibraryItem, b: LibraryItem) => a.level - b.level || a.catalogue.localeCompare(b.catalogue, 'en', { numeric: true }) || a.title[lang].localeCompare(b.title[lang]);
  const groups: CollectionGroup[] = [];
  const singles: LibraryItem[] = [];
  for (const g of m.values()) {
    if (g.items.length > 1) groups.push({ collection: g.collection, items: g.items.sort(byLevel) });
    else singles.push(g.items[0]);
  }
  groups.sort((a, b) => a.items[0].level - b.items[0].level || a.collection!.name.en.localeCompare(b.collection!.name.en));
  if (singles.length) groups.push({ collection: null, items: singles.sort(byLevel) });
  return groups;
}

export interface ComposerEntry {
  key: string;
  name: Bi;
  born?: number;
  died: number;
  period: Period;
  count: number;
  levels: [number, number];
  /** Two Latin initials for the monogram ("JB" for Johann Sebastian Bach, "A" for Anonymous). */
  initials: string;
}

const PERIOD_ORDER: Period[] = ['renaissance', 'baroque', 'classical', 'romantic', 'impressionist', 'modern', 'jazz-roots'];

/** Every composer in these items, by period, then birth year (an unknown birth: 40 years before the death year). */
export function composerIndex(items: LibraryItem[]): ComposerEntry[] {
  const m = new Map<string, LibraryItem[]>();
  for (const x of items) m.set(x.composerKey, [...(m.get(x.composerKey) ?? []), x]);
  const out: ComposerEntry[] = [];
  for (const [key, xs] of m) {
    const f = xs[0];
    const periods = new Map<Period, number>();
    for (const x of xs) periods.set(x.period, (periods.get(x.period) ?? 0) + 1);
    const period = [...periods.entries()].sort((a, b) => b[1] - a[1] || PERIOD_ORDER.indexOf(a[0]) - PERIOD_ORDER.indexOf(b[0]))[0][0];
    const lv = xs.map((x) => x.level);
    out.push({ key, name: f.composer, born: f.composerBorn, died: f.composerDied, period, count: xs.length, levels: [Math.min(...lv), Math.max(...lv)], initials: initialsOf(f.composer.en, key) });
  }
  const birth = (c: ComposerEntry) => c.born ?? c.died - 40;
  return out.sort((a, b) => PERIOD_ORDER.indexOf(a.period) - PERIOD_ORDER.indexOf(b.period) || birth(a) - birth(b) || a.key.localeCompare(b.key));
}

export function initialsOf(fullName: string, surname: string): string {
  const name = fullName.replace(/\(.*?\)/g, '').trim();
  const s = surname.charAt(0).toUpperCase();
  const first = name.split(/\s+/)[0]?.charAt(0).toUpperCase() ?? '';
  if (!first || name.split(/\s+/).length < 2 || first === s && name.split(/\s+/)[0] === surname) return s;
  return first + s;
}
