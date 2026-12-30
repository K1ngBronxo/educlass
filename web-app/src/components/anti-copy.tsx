"use client";

import { useEffect } from "react";

/**
 * App-wide anti-copy lockdown:
 * - Sets body[data-anticopy="on"] so CSS disables text selection everywhere except inputs/textareas.
 * - Blocks copy, cut, dragstart, and right-click context menu outside editable controls.
 * - Blocks common copy/inspect/save/print keyboard shortcuts (Ctrl/Cmd+C, X, U, S, P, F12, Ctrl/Cmd+Shift+I/J/C).
 */
export function AntiCopyGuard() {
  useEffect(() => {
    document.body.setAttribute("data-anticopy", "on");

    const isEditable = (target: EventTarget | null): boolean => {
      const el = target instanceof HTMLElement ? target : target instanceof Node ? target.parentElement : null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable || Boolean(el.closest('[contenteditable="true"]'));
    };

    const onCopyOrCut = (e: ClipboardEvent) => {
      if (!isEditable(e.target)) {
        e.preventDefault();
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (!isEditable(e.target)) {
        e.preventDefault();
      }
    };

    const onDragStart = (e: DragEvent) => {
      if (!isEditable(e.target)) {
        e.preventDefault();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (
        e.key === "F12" ||
        (mod && e.shiftKey && (key === "i" || key === "j" || key === "c")) ||
        (mod && (key === "u" || key === "s" || key === "p")) ||
        (mod && (key === "c" || key === "x") && !isEditable(e.target))
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener("copy", onCopyOrCut, true);
    document.addEventListener("cut", onCopyOrCut, true);
    document.addEventListener("contextmenu", onContextMenu, true);
    document.addEventListener("dragstart", onDragStart, true);
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.body.removeAttribute("data-anticopy");
      document.removeEventListener("copy", onCopyOrCut, true);
      document.removeEventListener("cut", onCopyOrCut, true);
      document.removeEventListener("contextmenu", onContextMenu, true);
      document.removeEventListener("dragstart", onDragStart, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, []);

  return null;
}
