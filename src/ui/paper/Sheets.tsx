// The celebration motion in the Paper language (zoom-out D, 2026-12-01; owner: celebrations stay solid and mature, no
// particles, level-up included). Three tonal sheets stacked behind the hero (a medal, the streak mark, a badge) rise
// off their edges one after another and settle — the same decaying ease as the icon motion (src/paper-motion.css),
// never a bounce. With reduced motion the sheets simply sit there. Decorative only.
import '../../paper-sheets.css';

export type SheetTone = 'sun' | 'lilac' | 'teal';

export function PaperSheets({ tone = 'sun', className }: { tone?: SheetTone; className?: string }) {
  return (
    <span className={`paper-sheets ps-${tone}${className ? ` ${className}` : ''}`} aria-hidden="true" data-paper-sheets={tone}>
      <i />
      <i />
      <i />
    </span>
  );
}
