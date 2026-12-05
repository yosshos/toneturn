// The recordings library's control symbols (RIcon). Its own module (startup 2026-12-06) so the Play tab's row icon
// does not pull the whole recordings screen into the first chunk; Recordings.tsx re-exports it.
import { Icon, type IconKey } from './icons';

/** The library's control symbols, by their old names, drawn in the Paper chrome cut (src/ui/paper/art-chrome*.ts). */
const RKEY = {
  search: 'search',
  star: 'star',
  folder: 'folder',
  trash: 'trash',
  select: 'select',
  more: 'more',
  play: 'play',
  pause: 'pause',
  loop: 'repeat',
  back5: 'skipback',
  fwd5: 'skipfwd',
  mic: 'mic',
  keys: 'keys',
  voice: 'voice',
  close: 'close',
  restore: 'restore',
  export: 'export',
} as const satisfies Record<string, IconKey>;
export type IconName = keyof typeof RKEY;
/** `fill` keeps its old meaning for the star: filled = starred, otherwise the star as a paper strip. */
export const RIcon = ({ k, size = 18, fill = false }: { k: IconName; size?: number; fill?: boolean }) => (
  <Icon k={k === 'star' && !fill ? 'staroff' : RKEY[k]} size={size} className={`rec-ico rec-ico-${k}`} />
);
