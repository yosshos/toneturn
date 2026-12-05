// Window keyboard shortcuts (Space starts the click, F/J tap, W/S fly…) must never fire while the player types in a
// text box: the Report-a-problem sheet, a search, a note. Every window / document keydown listener in src/ui asks this
// first (sweep: tests/typingTarget.test.ts).

const TEXT_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/** True when the key event (or target) is inside an input, textarea, select or contenteditable element. */
export function isTypingTarget(e: Event | EventTarget | null | undefined): boolean {
  if (!e) return false;
  const ev = e as Event;
  const first = typeof ev.composedPath === 'function' ? ev.composedPath()[0] : undefined;
  const t = (first ?? ('target' in ev ? ev.target : e)) as (EventTarget & { tagName?: string; isContentEditable?: boolean; closest?: (s: string) => Element | null }) | null;
  if (!t || typeof t !== 'object') return false;
  if (t.tagName && TEXT_TAGS.has(t.tagName.toUpperCase())) return true;
  if (t.isContentEditable) return true;
  return !!t.closest?.('[contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]');
}
