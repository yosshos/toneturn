// Reads the content-tier tables out of the spec documents themselves (tests/contentTier.test.ts compares them with
// src/engine/contentTier.ts, so a spec edit that the module does not follow fails the test).
//
//   • `parseAppendixB(md, families)`: docs/SPEC-SKILL-MAP.md Appendix B, `family n–m:Xk` tokens per family (X = r path
//     rating proposal, G guitar grade proposal, R key-ladder rung, '' = a rung tier in parentheses, as `k-keyx (1:3 …)`).
//   • `parseSection42(md)` / `parseAnchors(md)`: §4.2's single-tier rows and §4.1's content anchors.
//   • `parseSwitching(md)`: docs/SPEC-SCALE-SWITCHING.md's rung tables (level → tier or tier range).

export interface SpecCell {
  kind: 'r' | 'G' | 'R' | '';
  /** The value as written (a T tier for r / R, a grade for G). */
  v: number;
  /** `r0–r2`: the upper end of a range. */
  hi?: number;
}
/** family → level number (or '*' for the whole family) → cell. */
export type AppendixB = Map<string, Map<number | '*', SpecCell>>;

/** A spec section by its heading; a missing heading fails with the doc and section named (the spec was renamed or
 *  restructured: update the parser here and the table in src/engine/contentTier.ts together). */
const section = (md: string, from: RegExp, to: RegExp, where: string): string => {
  const a = md.search(from);
  if (a < 0) throw new Error(`contentTier spec parse: ${where} — heading ${from} not found. Was the section renamed or moved? Update tests/contentTierSpecParse.ts and src/engine/contentTier.ts together.`);
  const rest = md.slice(a);
  const b = rest.slice(1).search(to);
  if (b < 0) throw new Error(`contentTier spec parse: ${where} — the end marker ${to} after it was not found, so the section's extent is unknown.`);
  return rest.slice(0, b + 1);
};
/** Fails with the section named when a parsed table comes back empty (its rows changed shape). */
export function nonEmpty<T extends { size: number }>(m: T, where: string): T {
  if (m.size === 0) throw new Error(`contentTier spec parse: ${where} — no table rows parsed. Did the table's columns or row format change?`);
  return m;
}

const expandNums = (s: string): number[] =>
  s.split(',').flatMap((p) => {
    const [a, b] = p.trim().split('–').map(Number);
    return b === undefined ? [a] : Array.from({ length: b - a + 1 }, (_, i) => a + i);
  });

export function parseAppendixB(md: string, families: readonly string[]): AppendixB {
  const body = section(md, /^## Appendix B\./m, /^## Appendix C\./m, 'docs/SPEC-SKILL-MAP.md Appendix B (content-tier proposals)');
  const out: AppendixB = new Map();
  const famRe = [...families].sort((a, b) => b.length - a.length).map((f) => f.replace(/[-]/g, '\\-')).join('|');
  const put = (fams: string[], n: number | '*', c: SpecCell) => {
    for (const f of fams) {
      if (!out.has(f)) out.set(f, new Map());
      out.get(f)!.set(n, c);
    }
  };
  for (const line of body.split(/\r?\n/)) {
    if (!line.startsWith('| ')) continue;
    const cells = line.split('|').map((c) => c.trim());
    let text = cells.slice(2).join(' | ');
    // explicit level ids written with their family: "control-11:r0, -12:r2", "moved: k-reharm-7 r8, jazz-8 r7",
    // "harris-9/10/13 r5–r6", "b-scale `-11` (r8)" — rewritten as family tokens
    text = text.replace(/(?<![\w-])([a-z][a-z-]*[a-z])-(\d+):([rRG]\d)((?:,\s*-\d+:[rRG]\d)*)/g, (_m, f: string, n: string, v: string, more: string) => ` ${f} ${n}:${v}${more.replace(/,\s*-(\d+):/g, ' $1:')} `);
    text = text.replace(/(?<![\w-])([a-z][a-z-]*[a-z])-([\d/]+) r(\d)(?:–r(\d))?/g, (_m, f: string, ns: string, a: string, b?: string) => ` ${f} ${ns.split('/').join(', ')}:r${a}${b ? `–r${b}` : ''} `);
    text = text.replace(/(?<![\w-])([a-z][a-z-]*[a-z]) `-(\d+)` \(([rRG]\d)\)/g, ' $1 $2:$3 ');
    // "k-modes 3:R5, rest r8": every level not listed
    text = text.replace(/\brest ([rG]\d)\b/g, ' 0:$1 ');
    const re = new RegExp(`(?<![\\w-])(${famRe})(?![\\w-])|(?<![\\w–\\-.§:])((?:\\d+(?:–\\d+)?,\\s*)*\\d+(?:–\\d+)?):([rRG]?)(\\d)(?:–[rRG]?(\\d))?(?!\\d)`, 'g');
    let cur: string[] = [];
    let lastFamEnd = -1;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (m[1]) {
        const between = lastFamEnd >= 0 ? text.slice(lastFamEnd, m.index) : '';
        cur = lastFamEnd >= 0 && /^,\s*$/.test(between) ? [...cur, m[1]] : [m[1]];
        lastFamEnd = m.index + m[0].length;
        const whole = /^\s+R(\d)(?![\d:–])/.exec(text.slice(lastFamEnd));
        if (whole) put(cur, '*', { kind: 'R', v: Number(whole[1]) });
        continue;
      }
      lastFamEnd = -1;
      if (!cur.length) continue;
      const kind = m[3] as SpecCell['kind'];
      const c: SpecCell = { kind, v: Number(m[4]), ...(m[5] !== undefined ? { hi: Number(m[5]) } : {}) };
      for (const n of expandNums(m[2])) put(cur, n === 0 ? '*' : n, c);
    }
  }
  return nonEmpty(out, 'docs/SPEC-SKILL-MAP.md Appendix B (content-tier proposals)');
}

/** §4.2 rows of the form `| <level>[, -n] <title> | r Tk | Tj | basis |` and the k-odd / accomp / drums lists. */
export function parseSection42(md: string): Map<string, number> {
  const body = section(md, /^### 4\.2 /m, /^### 4\.3 /m, 'docs/SPEC-SKILL-MAP.md §4.2 (values set by this spec)');
  const out = new Map<string, number>();
  for (const line of body.split(/\r?\n/)) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 5) continue;
    const head = cells[1].replace(/\*\*/g, '');
    const tierCell = cells[3].replace(/\*\*/g, '');
    const one = /^([a-z][a-z-]*[a-z]-\d+)\b/.exec(head);
    if (one && /^T\d$/.test(tierCell)) out.set(one[1], Number(tierCell.slice(1)));
    // "accomp-5, -6 | r T3, T4 | T3, T4"
    const two = /^([a-z][a-z-]*[a-z])-(\d+), -(\d+)$/.exec(head);
    const tt = /^T(\d), T(\d)$/.exec(tierCell);
    if (two && tt) {
      out.set(`${two[1]}-${two[2]}`, Number(tt[1]));
      out.set(`${two[1]}-${two[3]}`, Number(tt[2]));
    }
    // "k-odd-1…7 | … | 1–2 T4, 3 T5, …"
    const odd = /^([a-z][a-z-]*[a-z])-\d+…\d+$/.exec(head);
    if (odd) for (const part of tierCell.split(',')) {
      const p = /^\s*(\d+(?:–\d+)?) T(\d)\s*$/.exec(part);
      if (p) for (const n of expandNums(p[1])) out.set(`${odd[1]}-${n}`, Number(p[2]));
    }
    // the drums list: "`d-pas-6`, `-7`, `-10`, `-11` T7; `d-stick-1`, `-2` T7; `d-chapin-1`–`-3` T7, …"
    if (head.startsWith('Drums (RESEARCH')) {
      // sequential: level refs accumulate until a "Tk" assigns them; "`a`–`-b`" / "`a`–`b`" is a range
      let fam = '';
      let last = -1;
      let pending: string[] = [];
      for (const mm of cells[3].matchAll(/(–\s*)?`(d-[a-z]+-)?-?(\d+)`|\bT(\d)\b/g)) {
        if (mm[4] !== undefined) {
          for (const id of pending) out.set(id, Number(mm[4]));
          pending = [];
          continue;
        }
        if (mm[2]) fam = mm[2].slice(0, -1);
        const n = Number(mm[3]);
        if (mm[1] && last >= 0) for (let k = last + 1; k <= n; k++) pending.push(`${fam}-${k}`);
        else pending.push(`${fam}-${n}`);
        last = n;
      }
    }
  }
  return nonEmpty(out, 'docs/SPEC-SKILL-MAP.md §4.2 (values set by this spec)');
}

/** §4.1's content anchors: the Source cell's level ids at the anchor's tier. */
export function parseAnchors(md: string): Map<string, number> {
  const body = section(md, /^\*\*Content anchors\*\*/m, /^\*\*Comping tier rule/m, 'docs/SPEC-SKILL-MAP.md §4.1 content anchors table');
  const out = new Map<string, number>();
  for (const line of body.split(/\r?\n/)) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 6 || !/^T\d$/.test(cells[3])) continue;
    const t = Number(cells[3].slice(1));
    let fam = '';
    for (const mm of cells[4].matchAll(/`([a-z][a-z-]*[a-z])?-(\d+)`/g)) {
      if (mm[1]) fam = mm[1];
      if (fam) out.set(`${fam}-${mm[2]}`, t);
    }
  }
  return nonEmpty(out, 'docs/SPEC-SKILL-MAP.md §4.1 content anchors table');
}

/** SPEC-SCALE-SWITCHING §2 rung tables: `| <rung> | \`<level>\` / … | … | Tk | …` (or `Tk–Tm`, `Tk, Tm`). */
export function parseSwitching(md: string): Map<string, { lo: number; hi: number }> {
  const out = new Map<string, { lo: number; hi: number }>();
  for (const line of md.split(/\r?\n/)) {
    const cells = line.split('|').map((c) => c.trim().replace(/\*\*/g, ''));
    if (cells.length < 5) continue;
    const id = /^`([kgb]-(?:switch|changes)-\d+|harris-\d+)`/.exec(cells[2]);
    if (!id) continue;
    for (const c of cells.slice(3)) {
      const m = /^T(\d)(?:\s*[–,]\s*T(\d))?$/.exec(c);
      if (m) {
        out.set(id[1], { lo: Number(m[1]), hi: Number(m[2] ?? m[1]) });
        break;
      }
    }
  }
  return nonEmpty(out, 'docs/SPEC-SCALE-SWITCHING.md §2 rung tables');
}
