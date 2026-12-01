// The PM leftover guards' AST helper (docs/SPEC-PROGRESS-MODEL.md §9): rolldown/parseAst (oxc, the parser the i18n
// extractor uses). `importsOf(file)` → specifier → imported names; `stringsOf(file)` → every string literal, template
// quasi (interpolations replaced by "⟨x⟩") and JSX text, with its object key when it is a property value. Object keys,
// className / data-* / key / id attribute values and id-like strings are skipped (§9 engine rules).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseAst } from 'rolldown/parseAst';

export const ROOT = new URL('../..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
export const read = (f: string): string => readFileSync(join(ROOT, f), 'utf8');

type Node = { type: string; [k: string]: unknown };
const parse = (f: string): Node => parseAst(read(f), { lang: f.endsWith('x') ? 'tsx' : 'ts' }) as unknown as Node;

function walk(n: unknown, fn: (x: Node, parent: Node | null) => void, parent: Node | null = null): void {
  if (!n || typeof n !== 'object') return;
  if (Array.isArray(n)) {
    for (const x of n) walk(x, fn, parent);
    return;
  }
  const node = n as Node;
  if (typeof node.type === 'string') fn(node, parent);
  for (const [k, v] of Object.entries(node)) if (k !== 'parent' && v && typeof v === 'object') walk(v, fn, typeof node.type === 'string' ? node : parent);
}

/** Resolved import specifier (as written) → the imported names. */
export function importsOf(f: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  walk(parse(f), (x) => {
    if (x.type !== 'ImportDeclaration') return;
    const src = (x.source as { value: string }).value;
    const names = ((x.specifiers as Node[]) ?? []).map((s) => ((s.imported as { name?: string; value?: string } | undefined)?.name ?? (s.local as { name: string }).name));
    out.set(src, [...(out.get(src) ?? []), ...names]);
  });
  return out;
}

export interface Str {
  text: string;
  /** The object key this string is the value of (or an ancestor property's key), when any. */
  key: string | null;
}
const ID_LIKE = /^[a-z0-9:_./~-]+$/;
const SKIP_ATTR = /^(className|key|id|href|role|type|d|viewBox|points|fill|stroke|transform|style)$|^data-/;

/** Every user-facing string of a file (§9 `stringsOf`: literal text only; interpolations → "⟨x⟩"). */
export function stringsOf(f: string): Str[] {
  const out: Str[] = [];
  const keyStack: string[] = [];
  const visit = (n: unknown, parent: Node | null, key: string | null): void => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach((x) => visit(x, parent, key));
    const x = n as Node;
    if (x.type === 'Property' || x.type === 'ObjectProperty') {
      const k = x.key as Node;
      const kn = (k?.name as string) ?? (k?.value as string) ?? null;
      visit(x.value, x, typeof kn === 'string' ? kn : key);
      return;
    }
    if (x.type === 'ImportDeclaration' || x.type === 'ExportAllDeclaration' || x.type === 'TSTypeAnnotation' || x.type === 'TSLiteralType') return;
    if (x.type === 'JSXAttribute') {
      const an = ((x.name as Node)?.name as string) ?? '';
      if (SKIP_ATTR.test(an)) return;
    }
    if (x.type === 'MemberExpression' && x.computed) {
      visit(x.object, x, key);
      return;
    }
    if (x.type === 'BinaryExpression' && (x.operator === '===' || x.operator === '!==' || x.operator === '==' || x.operator === '!=')) return;
    if ((x.type === 'Literal' || x.type === 'StringLiteral') && typeof x.value === 'string') {
      const t = (x.value as string).trim();
      if (t && !ID_LIKE.test(t)) out.push({ text: t, key });
      return;
    }
    if (x.type === 'TemplateLiteral') {
      const qs = (x.quasis as Node[]).map((q) => ((q.value as { cooked?: string; raw: string }).cooked ?? (q.value as { raw: string }).raw));
      const t = qs.join('⟨x⟩').trim();
      if (t && !ID_LIKE.test(t)) out.push({ text: t, key });
      for (const e of x.expressions as Node[]) visit(e, x, key);
      return;
    }
    if (x.type === 'JSXText') {
      const t = (x.value as string).replace(/\s+/g, ' ').trim();
      if (t) out.push({ text: t, key });
      return;
    }
    for (const [k, v] of Object.entries(x)) if (k !== 'parent' && v && typeof v === 'object') visit(v, x, key);
  };
  void keyStack;
  visit(parse(f), null, null);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Rendered HTML: text nodes with their ancestors' attributes (G3, G6)

export interface TextNode {
  text: string;
  /** Attributes of every open ancestor element, innermost last. */
  anc: Record<string, string>[];
  tags: string[];
}
const VOID = new Set(['br', 'img', 'input', 'meta', 'link', 'hr', 'circle', 'path', 'line', 'rect', 'polygon', 'stop', 'use', 'ellipse', 'polyline', 'source', 'col', 'wbr']);

/** A small HTML walker over react-dom/server output (well-formed; self-closing SVG children). */
export function textNodes(html: string): TextNode[] {
  const out: TextNode[] = [];
  const stack: { tag: string; attrs: Record<string, string> }[] = [];
  const re = /<\/?([a-zA-Z][\w-]*)([^>]*?)(\/?)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m[4] !== undefined) {
      const t = m[4].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").trim();
      if (t) out.push({ text: t, anc: stack.map((s) => s.attrs), tags: stack.map((s) => s.tag) });
      continue;
    }
    const tag = m[1].toLowerCase();
    if (m[0].startsWith('</')) {
      const i = stack.map((s) => s.tag).lastIndexOf(tag);
      if (i >= 0) stack.length = i;
      continue;
    }
    if (m[3] === '/' || VOID.has(tag)) continue;
    const attrs: Record<string, string> = {};
    for (const a of m[2].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) attrs[a[1]] = a[2] ?? '';
    stack.push({ tag, attrs });
  }
  return out;
}
export const within = (n: TextNode, attr: string): boolean => n.anc.some((a) => attr in a);
