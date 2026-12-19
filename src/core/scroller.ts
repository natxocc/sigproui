/**
 * Scroll watching shared by Nav (progress) and Fab (scrollTop mode).
 *
 * Scroll events don't bubble, but the capture phase reaches window, so a single
 * capture listener sees every scroll in the document. To avoid false positives
 * from unrelated scrollers (sidebars, tables, code blocks…), only two kinds of
 * scrolls are reported:
 *
 *  - viewport scrolls (target = document/window) → y = window.scrollY
 *  - scrolls of a container that *contains* `el` → y = element.scrollTop
 *
 * The ancestor rule mirrors how position:sticky picks its scrollport, so the
 * reported position always matches what the user sees move.
 */
export function watchScroll(
  el: Element,
  onPos: (y: number, tgt: EventTarget) => void,
): () => void {
  const listener = (e: Event) => {
    const tgt = e.target as Node | null;
    if (
      tgt != null &&
      tgt !== document &&
      !(tgt as Node).contains?.(el)
    ) {
      return; // unrelated scroller elsewhere in the page
    }
    const isWindow = tgt == null || tgt === document || (tgt as unknown as Window) === window;
    onPos(isWindow ? window.scrollY : ((tgt as Element).scrollTop ?? 0), tgt ?? document);
  };

  window.addEventListener("scroll", listener, { passive: true, capture: true });
  return () => window.removeEventListener("scroll", listener, true);
}