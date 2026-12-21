import { effect, unmount, untrack } from "@natxocc/sigpro";
import { animateIn, animateOut, type AnimKind, type AnimationHandle } from "./animation.ts";

export interface PortalOptions {
  /** Reactive open state (getter). */
  open: () => boolean;
  /** Content node, or factory called on every open. */
  content: HTMLElement | (() => HTMLElement);
  /** Mount target (default `document.body`). */
  parent?: HTMLElement;
  /** Enter animation kind; omit for none. */
  enter?: AnimKind;
  /** Exit animation kind; omit to detach immediately on close. */
  exit?: AnimKind;
  /**
   * Runs after the content is attached, on every open. May return a teardown
   * function that runs when the portal closes or is disposed.
   */
  onOpen?: (node: HTMLElement) => (() => void) | void;
  /** Runs after the content is detached following a close (never on dispose). */
  onClosed?: () => void;
}

/**
 * Owns the attach/detach lifecycle of overlay content driven by a reactive
 * `open` signal: appends while open, detaches on close (playing an optional
 * exit animation and cancelling it when reopened), fully unmounts on dispose.
 *
 * Closing only detaches — content keeps its listeners and scopes so reused
 * nodes survive reopenings; the returned disposer releases them once via
 * SigPro's `unmount`.
 */
export function createPortal(options: PortalOptions): () => void {
  const parent = options.parent ?? document.body;
  let lastNode: HTMLElement | null = null;
  let exitingHandle: AnimationHandle | null = null;
  let exitingNode: HTMLElement | null = null;
  let runTeardown: (() => void) | undefined;
  let disposed = false;

  const stop = effect(() => {
    if (!options.open()) return;

    // Only `open` drives this effect. Content builders and onOpen hooks may
    // read unrelated signals (selection state, shared stores...): those reads
    // must not tear down and re-attach an already-open portal.
    return untrack(() => {
      const node =
        typeof options.content === "function" ? options.content() : options.content;
      lastNode = node;

      // A previous close animation may still be running: cancel it. Factory-style
      // content builds a fresh node on every open, so the old one is dropped;
      // reused-node content is re-attached below instead.
      if (exitingHandle) {
        exitingHandle.cancel();
        exitingHandle = null;
        if (exitingNode && exitingNode !== node) exitingNode.remove();
        exitingNode = null;
      }

      parent.appendChild(node);
      const teardown = options.onOpen?.(node);
      if (typeof teardown === "function") {
        // Keep the reference so the cleanup closure below can run it.
        runTeardown = teardown;
      }
      if (options.enter) animateIn(node, options.enter);

      return () => {
        const teardown = runTeardown;
        runTeardown = undefined;
        teardown?.();
        // On dispose the disposer releases the node via unmount() instead.
        if (disposed) return;
        // Detach without unmounting: content keeps its listeners/scopes so it can
        // be reused on reopen. Released once, fully, by the disposer.
        if (!options.exit) {
          node.remove();
          options.onClosed?.();
          return;
        }
        exitingHandle = animateOut(
          node,
          () => {
            exitingHandle = null;
            exitingNode = null;
            node.remove();
            options.onClosed?.();
          },
          options.exit,
        );
        exitingNode = node;
      };
    });
  });

  return () => {
    disposed = true;
    if (exitingHandle) {
      exitingHandle.cancel();
      exitingHandle = null;
    }
    exitingNode = null;
    stop(); // runs the open-run cleanup (teardown) when currently open
    const node = lastNode;
    lastNode = null;
    if (node) unmount(node); // full release: scopes, listeners, detach
  };
}