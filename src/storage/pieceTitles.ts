// Piece titles for badge facts (SPEC-SESSION-SUMMARY §9.3, review N5): the P06 fact names a piece by its id (the
// library id or the uploaded score's id), and the badge shows its title instead. The title is kept on this device when
// the run is recorded; a piece with no title here (another device) shows no name at all, never its id.

import type { Lang } from '../engine/badgeTypes';

const KEY = 'toneturn-piece-titles';
const MAX = 200;
type Titles = Record<string, { en: string; he: string }>;

const read = (): Titles => {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    const v = raw ? (JSON.parse(raw) as unknown) : null;
    return v && typeof v === 'object' ? (v as Titles) : {};
  } catch {
    return {};
  }
};

/** Keep a piece's title (both languages) for its badge facts. */
export function rememberPieceTitle(id: string, title: { en: string; he: string }): void {
  if (!id || !title.en.trim()) return;
  try {
    const all = read();
    if (all[id]?.en === title.en && all[id]?.he === title.he) return;
    delete all[id];
    const next = Object.fromEntries([...Object.entries(all), [id, title]].slice(-MAX));
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: the badge then shows no name */
  }
}

/** A piece's title in `lang`, or undefined when this device never saw it. */
export const pieceTitle = (id: string, lang: Lang): string | undefined => {
  const t = read()[id];
  return (lang === 'he' ? t?.he : t?.en) || t?.en || undefined;
};

/** SPEC-MYSONG-IMPORT §4.5: a deleted piece's title leaves this device too. */
export function forgetPieceTitle(id: string): void {
  try {
    const all = read();
    if (!(id in all)) return;
    delete all[id];
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* blocked storage: nothing kept to forget */
  }
}
