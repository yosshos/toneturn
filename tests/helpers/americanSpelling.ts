// The one list of British spellings the app does not show (owner 2026-12-21: all English on screen is American), and the
// scan that finds them in the text a screen can show. Used by tests/americanSpelling.test.ts.
// "Visible" means a string, template text or JSX text in the code, minus what is code: object keys, imports, literal
// types, comparisons and switch cases, id-like attributes (className, id, key, data-*), single-token ids, and the
// provenance notes of the library data (…Basis, notice, source…) that no screen shows.
import { parseAst } from 'rolldown/parseAst';

/** -ise stems (British) and their -ize twins; each takes the suffixes below. */
const ISE_STEMS: Record<string, string> = { organ: 'organis', recogn: 'recognis', memor: 'memoris', harmon: 'harmonis', reharmon: 'reharmonis', emphas: 'emphasis', character: 'characteris', summar: 'summaris', normal: 'normalis', real: 'realis', quanti: 'quantis', serial: 'serialis', synthes: 'synthesis', parameter: 'parameteris', personal: 'personalis', penal: 'penalis', regular: 'regularis', roman: 'romanis', synchron: 'synchronis', tempor: 'temporis', tonic: 'tonicis', human: 'humanis', initial: 'initialis', final: 'finalis', capital: 'capitalis', renormal: 'renormalis', reorgan: 'reorganis', special: 'specialis', custom: 'customis', minim: 'minimis', maxim: 'maximis', visual: 'visualis', stabil: 'stabilis', optim: 'optimis', util: 'utilis', familiar: 'familiaris', general: 'generalis', critic: 'criticis', priorit: 'prioritis', categor: 'categoris', author: 'authoris', apolog: 'apologis', standard: 'standardis', item: 'itemis', ideal: 'idealis', dramat: 'dramatis', local: 'localis', formal: 'formalis', symbol: 'symbolis', popular: 'popularis', equal: 'equalis', central: 'centralis', neutral: 'neutralis', legal: 'legalis', modern: 'modernis', civil: 'civilis', digit: 'digitis', random: 'randomis', intern: 'internalis', sensit: 'sensitis' };
const SUF = ['e', 'es', 'ed', 'ing', 'ation', 'ations', 'er', 'ers', 'able', 'ably'];
/** British word (lower case) → American. */
export const MAP = new Map<string, string>();
const add = (b: string, a: string) => MAP.set(b, a);
for (const k of Object.keys(ISE_STEMS)) {
  const ise = ISE_STEMS[k];
  const ize = ise.replace(/is$/, 'iz');
  for (const s of SUF) add(ise + s, ize + s);
}
for (const [b, a] of [
  ['analyse', 'analyze'], ['analysed', 'analyzed'], ['analysing', 'analyzing'], ['analyser', 'analyzer'], ['analysers', 'analyzers'],
  ['practise', 'practice'], ['practises', 'practices'], ['practised', 'practiced'], ['practising', 'practicing'], ['unpractised', 'unpracticed'],
  ['paralyse', 'paralyze'], ['parenthesised', 'parenthesized'], ['ellipsised', 'ellipsized'],
  ['metre', 'meter'], ['metres', 'meters'], ['centre', 'center'], ['centres', 'centers'], ['centred', 'centered'], ['centring', 'centering'], ['centrepiece', 'centerpiece'],
  ['catalogue', 'catalog'], ['catalogues', 'catalogs'], ['analogue', 'analog'], ['licence', 'license'], ['licences', 'licenses'], ['licenced', 'licensed'],
  ['cancelled', 'canceled'], ['cancelling', 'canceling'], ['labelled', 'labeled'], ['labelling', 'labeling'], ['unlabelled', 'unlabeled'], ['relabelled', 'relabeled'],
  ['modelled', 'modeled'], ['modelling', 'modeling'], ['levelled', 'leveled'], ['levelling', 'leveling'], ['signalled', 'signaled'], ['signalling', 'signaling'],
  ['travelled', 'traveled'], ['travelling', 'traveling'], ['traveller', 'traveler'], ['channelled', 'channeled'], ['pedalling', 'pedaling'], ['pedalled', 'pedaled'], ['fuelled', 'fueled'], ['counselled', 'counseled'], ['tunnelled', 'tunneled'], ['totalled', 'totaled'], ['jewellery', 'jewelry'],
  ['theatre', 'theater'], ['theatres', 'theaters'], ['grey', 'gray'], ['greys', 'grays'], ['greyed', 'grayed'], ['greying', 'graying'], ['greyish', 'grayish'],
  ['fulfil', 'fulfill'], ['enrol', 'enroll'], ['enrolment', 'enrollment'], ['instalment', 'installment'], ['skilful', 'skillful'], ['wilful', 'willful'], ['learnt', 'learned'], ['spelt', 'spelled'], ['whilst', 'while'], ['amongst', 'among'],
  ['defence', 'defense'], ['offence', 'offense'], ['programme', 'program'], ['programmes', 'programs'], ['sceptic', 'skeptic'], ['sceptical', 'skeptical'], ['aluminium', 'aluminum'], ['plough', 'plow'], ['mould', 'mold'], ['ageing', 'aging'], ['acknowledgement', 'acknowledgment'], ['judgement', 'judgment'], ['cheque', 'check'], ['storey', 'story'], ['sulphur', 'sulfur'], ['artefact', 'artifact'], ['artefacts', 'artifacts'], ['manoeuvre', 'maneuver'], ['manoeuvres', 'maneuvers'], ['tonne', 'ton'], ['litre', 'liter'], ['litres', 'liters'], ['fibre', 'fiber'], ['calibre', 'caliber'], ['sombre', 'somber'], ['lustre', 'luster'], ['sabre', 'saber'], ['spectre', 'specter'], ['kerb', 'curb'], ['tyre', 'tire'], ['draught', 'draft'], ['maths', 'math'], ['anaesthetic', 'anesthetic'], ['paediatric', 'pediatric'], ['oestrogen', 'estrogen'], ['colourise', 'colorize'], ['colourised', 'colorized'],
  ['behaviour', 'behavior'], ['behaviours', 'behaviors'], ['behavioural', 'behavioral'], ['favourite', 'favorite'], ['favourites', 'favorites'], ['favourable', 'favorable'], ['favour', 'favor'], ['favours', 'favors'], ['favoured', 'favored'], ['flavour', 'flavor'], ['flavours', 'flavors'],
  ['neighbour', 'neighbor'], ['neighbours', 'neighbors'], ['neighbouring', 'neighboring'], ['neighbourhood', 'neighborhood'], ['neighbourly', 'neighborly'], ['honour', 'honor'], ['honours', 'honors'], ['honoured', 'honored'], ['harbour', 'harbor'], ['parlour', 'parlor'], ['humour', 'humor'], ['labour', 'labor'], ['rumour', 'rumor'], ['vigour', 'vigor'], ['rigour', 'rigor'], ['savour', 'savor'], ['tumour', 'tumor'], ['armour', 'armor'], ['endeavour', 'endeavor'], ['odour', 'odor'], ['valour', 'valor'], ['clamour', 'clamor'], ['splendour', 'splendor'], ['candour', 'candor'], ['ardour', 'ardor'], ['fervour', 'fervor'], ['saviour', 'savior'],
  ['colour', 'color'], ['colours', 'colors'], ['coloured', 'colored'], ['colouring', 'coloring'], ['colourful', 'colorful'], ['colourless', 'colorless'], ['colourist', 'colorist'], ['recolour', 'recolor'], ['recoloured', 'recolored'], ['discoloured', 'discolored'], ['colourblind', 'colorblind'], ['colourways', 'colorways'],
] as [string, string][]) add(b, a);
export const BRIT = [...MAP.keys()].sort((x, y) => y.length - x.length);
export const RX = new RegExp('(?<![A-Za-z0-9_])(' + BRIT.join('|') + ')(?![A-Za-z0-9_])', 'gi');
export const britishWords = (s: string): string[] => [...s.matchAll(RX)].map((m) => m[0].toLowerCase());
export const hasBritish = (s: string): boolean => britishWords(s).length > 0;
const caseLike = (src: string, tgt: string) => (src === src.toUpperCase() && src.length > 1 ? tgt.toUpperCase() : src[0] === src[0].toUpperCase() ? tgt[0].toUpperCase() + tgt.slice(1) : tgt);
/** The American spelling of a text. */
export const american = (s: string): string => s.replace(RX, (m) => caseLike(m, MAP.get(m.toLowerCase())!));

/** Texts that keep their own spelling: titles of public-domain songs, ids of documents. */
export const ALLOW = new Set(['Grey Morning', 'Harbour Lights', 'the k-classic drill set ends at L7; the library has L8 pieces (CLASSICAL-CATALOGUE)']);
const PROVENANCE = /Basis$|^(notice|melodyCheck|checkLog|sourceEdition|source|cite|basis|ref)$/;
const NOT_TEXT_ATTR = /^(className|id|key|data-.*|htmlFor|href|role|type|name|src|d|fill|stroke|style)$/;

export interface Hit { line: number; text: string; words: string[] }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const keyOf = (p: N): string => (p?.key?.type === 'Identifier' ? p.key.name : p?.key?.type === 'Literal' ? String(p.key.value) : '');
/** Every visible text in a source file that holds a British word. */
export function scanSource(code: string, file: string): Hit[] {
  if (!hasBritish(code)) return [];
  const ast: N = parseAst(code, { lang: file.endsWith('x') ? 'tsx' : 'ts' }, file);
  const hits: Hit[] = [];
  const skip = (n: N, text: string, parent: N, key: string): boolean => {
    if (n.type === 'JSXText') return false;
    if (parent?.type === 'Property' && key === 'key' && !parent.computed) return true;
    if (parent && /^(ImportDeclaration|ExportAllDeclaration|ExportNamedDeclaration|TSLiteralType|SwitchCase|TSExternalModuleReference|TSImportType)$/.test(parent.type)) return true;
    if (parent?.type === 'MemberExpression') return true;
    if (parent?.type === 'BinaryExpression' && /^(===|!==|==|!=)$/.test(parent.operator)) return true;
    if (parent?.type === 'JSXAttribute' && NOT_TEXT_ATTR.test(parent.name?.name ?? '')) return true;
    const pkey = parent?.type === 'Property' && key === 'value' ? keyOf(parent) : '';
    if (PROVENANCE.test(pkey)) return true;
    if (!/\s/.test(text.trim())) return !(/^[A-Z]/.test(text) || pkey === 'en');
    return false;
  };
  const visit = (n: N, parent: N, key: string) => {
    if (!n || typeof n.type !== 'string') return;
    const text: string | null = n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateElement' ? (n.value.cooked ?? n.value.raw) : n.type === 'JSXText' ? n.value : null;
    if (text !== null && hasBritish(text) && !ALLOW.has(text) && !skip(n, text, parent, key))
      hits.push({ line: code.slice(0, n.start).split('\n').length, text: text.replace(/\s+/g, ' ').trim().slice(0, 120), words: britishWords(text) });
    for (const k in n) {
      if (k === 'type' || k === 'start' || k === 'end' || k === 'range' || k === 'loc') continue;
      const v = n[k];
      if (Array.isArray(v)) for (const c of v) visit(c, n, k);
      else if (v && typeof v === 'object' && typeof v.type === 'string') visit(v, n, k);
    }
  };
  visit(ast, null, '');
  return hits;
}
