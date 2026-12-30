"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Reveals AI text smoothly instead of popping chunks in like a copy-paste dump.
 * - While `active` is true (streaming or fresh non-streaming reveal), advances smoothly on rAF.
 * - Automatically speeds up when buffered text grows large so fast Gemini Helium streams never feel sluggish.
 * - Respects `prefers-reduced-motion: reduce`.
 */
export function useGradualText(target: string, active: boolean, options?: { startEmpty?: boolean }): {
  shown: string;
  typing: boolean;
} {
  const startEmpty = options?.startEmpty ?? false;
  const [shownLen, setShownLen] = useState(() => (active && startEmpty ? 0 : active ? 0 : target.length));
  const targetRef = useRef(target);
  const lenRef = useRef(shownLen);
  targetRef.current = target;
  lenRef.current = shownLen;

  useEffect(() => {
    if (!target) {
      setShownLen(0);
      lenRef.current = 0;
      return;
    }
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShownLen(target.length);
      lenRef.current = target.length;
      return;
    }
    if (!active && !startEmpty) {
      setShownLen(target.length);
      lenRef.current = target.length;
      return;
    }
    // If target shrank (new reply started), reset cleanly.
    if (target.length < lenRef.current) {
      setShownLen(0);
      lenRef.current = 0;
    }
  }, [target, active, startEmpty]);

  useEffect(() => {
    if (!target) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (!active && !startEmpty) return;

    let raf = 0;
    let last = performance.now();

    const step = (now: number) => {
      const full = targetRef.current;
      const cur = lenRef.current;
      if (cur >= full.length) {
        raf = 0;
        return;
      }
      const dt = Math.min(64, Math.max(8, now - last));
      last = now;
      const remaining = full.length - cur;
      // Adaptive smooth pace: gentle ~90 chars/sec for small tails, faster catch-up if a big chunk arrives.
      const charsPerSec = remaining > 400 ? 420 : remaining > 160 ? 240 : remaining > 50 ? 150 : 95;
      let advance = Math.max(1, Math.round((charsPerSec * dt) / 1000));
      let next = Math.min(full.length, cur + advance);

      // Avoid slicing in the middle of a LaTeX token ($...$) or HTML/Markdown marker when possible
      while (next < full.length && next - cur < advance + 14 && /[\\$]/.test(full[next - 1])) {
        next++;
      }

      lenRef.current = next;
      setShownLen(next);
      if (next < full.length) {
        raf = requestAnimationFrame(step);
      } else {
        raf = 0;
      }
    };

    if (lenRef.current < target.length) {
      raf = requestAnimationFrame(step);
    }
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [target, active, startEmpty]);

  const effectiveLen = !active && !startEmpty ? target.length : Math.min(shownLen, target.length);
  const shown = target.slice(0, effectiveLen);
  const typing = (active || startEmpty) && (active || effectiveLen < target.length);
  return { shown, typing };
}
