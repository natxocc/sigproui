/**
 * Shared animation base. Components only add/remove a small set of classes
 * (`sp-anim`, `sp-anim-in|out`, `sp-anim-<kind>`); the timing lives in CSS
 * behind `--sp-anim-duration`, so consumers can retune every component at once.
 *
 * Exit animations need the node to stay in the DOM until the animation ends,
 * hence `animateOut` returning a cancellable handle (essential when a popup is
 * reopened while it is still fading out).
 */

export type AnimKind = "popup" | "overlay" | "toast";

const FALLBACK_DURATION = 160;
/** Grace period on top of the CSS duration before force-finishing. */
const SAFETY = 60;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function durationOf(el: HTMLElement): number {
  const raw = getComputedStyle(el)
    .getPropertyValue("--sp-anim-duration")
    .trim();
  if (!raw) return FALLBACK_DURATION;
  const value = parseFloat(raw);
  if (!Number.isFinite(value)) return FALLBACK_DURATION;
  return raw.endsWith("ms") ? value : value * 1000;
}

export interface AnimationHandle {
  /** Stops the exit and leaves the node in the DOM (used when reopening). */
  cancel: () => void;
}

/** Plays the enter animation. Safe to call on every reopen. */
export function animateIn(el: HTMLElement, kind: AnimKind = "popup"): void {
  el.classList.remove("sp-anim-out");
  el.classList.add("sp-anim", `sp-anim-${kind}`);
  if (prefersReducedMotion()) {
    el.classList.remove("sp-anim-in");
    return;
  }
  // Re-adding the class restarts the keyframes after a fast reopen.
  el.classList.remove("sp-anim-in");
  void el.offsetWidth;
  el.classList.add("sp-anim-in");
}

/**
 * Plays the exit animation and calls `done` when it finishes (or immediately
 * with reduced motion / a detached node).
 */
export function animateOut(
  el: HTMLElement,
  done: () => void,
  kind: AnimKind = "popup",
): AnimationHandle {
  if (!el.isConnected || prefersReducedMotion()) {
    done();
    return { cancel: () => {} };
  }

  el.classList.remove("sp-anim-in");
  el.classList.add("sp-anim", `sp-anim-${kind}`, "sp-anim-out");

  let finished = false;
  let timer = 0;
  const finish = (): void => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    el.classList.remove("sp-anim-out");
    done();
  };
  timer = window.setTimeout(finish, durationOf(el) + SAFETY);

  return {
    cancel: () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      el.classList.remove("sp-anim-out");
    },
  };
}
