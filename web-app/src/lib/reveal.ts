import { flip } from "./theme";

export const circleAt = (size: number, x: number, y: number) => `circle(${size.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;

/** The other mode, opening out from a point. `amount` runs from 0 (none of it) to 1 (the whole screen). `seek` answers with the size of the circle. */
export type Reveal = { ready: Promise<unknown>; seek: (amount: number, x: number, y: number) => number; end: () => void };

/**
 * The browser keeps a picture of the page as it was and paints the page in the other mode over it, inside a circle.
 * Moving the circle repaints nothing else, so it can follow a finger. `control` stays above both.
 * Browsers without this, and people who ask for less motion, get a plain change at the halfway point.
 */
export function reveal(control: HTMLElement, toDark: boolean, plain: boolean): Reveal {
  let over = false;
  let last: [number, number, number] = [0, 0, 0];
  let circle: Animation | null = null;
  let moving: ViewTransition | null = null;
  let simple = plain || !document.startViewTransition;

  const draw = () => {
    const [size, x, y] = last;
    if (simple) return flip(size > 0 ? toDark : !toDark);
    if (!circle) return;
    const clipPath = circleAt(size, x, y);
    (circle.effect as KeyframeEffect).setKeyframes({ clipPath: [clipPath, clipPath] });
  };

  let ready: Promise<unknown> = Promise.resolve();
  if (!simple) {
    control.style.viewTransitionName = "appearance";
    moving = document.startViewTransition(() => {
      if (!over) flip(toDark);
    });
    ready = moving.ready.then(
      () => {
        if (over) return;
        // Paused, so it lasts exactly as long as the finger does.
        circle = document.documentElement.animate({ clipPath: ["circle(0px)", "circle(0px)"] }, { duration: 1000, fill: "both", pseudoElement: "::view-transition-new(root)" });
        circle.pause();
        draw();
      },
      () => {},
    );
    // The browser may stop early, for example when the window is resized.
    moving.finished
      .catch(() => {})
      .then(() => {
        if (over) return;
        simple = true;
        draw();
      });
  }

  return {
    ready,
    seek: (amount, x, y) => {
      const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 2;
      last = [simple ? (amount > 0.5 ? far : 0) : Math.max(0, Math.min(1, amount)) * far, x, y];
      draw();
      return last[0];
    },
    end: () => {
      over = true;
      moving?.skipTransition();
      circle?.cancel();
      control.style.viewTransitionName = "";
    },
  };
}
