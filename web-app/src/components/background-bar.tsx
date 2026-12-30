"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { CompactProgressBar, taskKindForJobId } from "@/components/ai-progress";
import { ArrowRight, Check, X } from "@/components/icons";
import { backgroundJobs, saveTabPath } from "@/lib/background-jobs";

const EMPTY: never[] = [];

/**
 * Global floating session-saver bar:
 * 1. Tracks the last visited sub-route per tab so switching tabs returns you to where you left off.
 * 2. Displays a compact live pill whenever an AI generation (quiz, WASSCE paper, flashcards, live quiz,
 *    or lesson check) is running in the background or finished while you were on another page.
 */
export function BackgroundSessionBar() {
  const pathname = usePathname();
  const jobs = useSyncExternalStore(
    backgroundJobs.subscribe,
    () => backgroundJobs.all(),
    () => EMPTY,
  );

  useEffect(() => {
    if (pathname) saveTabPath(pathname);
  }, [pathname]);

  // Show jobs that are not dismissed AND either:
  // - running while the user is browsing a different page, OR
  // - ready/error while the user is browsing a different page (on the target page itself, the page consumes it).
  const visible = jobs.filter((job) => {
    if (job.dismissed) return false;
    const jobBase = job.href.split("?")[0];
    const onSamePage = pathname === jobBase;
    if (onSamePage) return false;
    return true;
  });

  if (!visible.length) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-center gap-2 px-4 md:bottom-5"
    >
      {visible.slice(0, 2).map((job) => {
        const isReady = job.status === "ready";
        const isError = job.status === "error";
        const isRunning = job.status === "running";
        return (
          <div
            key={job.id}
            className={`pointer-events-auto flex w-full max-w-lg items-center gap-3 rounded-3xl border px-4 py-2.5 text-[14px] shadow-lift ${
              isReady
                ? "border-yes bg-yes-wash text-ink"
                : isError
                  ? "border-no bg-no-wash text-ink"
                  : "border-line bg-ink text-bg"
            }`}
          >
            {isRunning ? (
              <span className="size-2.5 shrink-0 animate-pulse rounded-full bg-gold" aria-hidden="true" />
            ) : isReady ? (
              <Check className="size-4 shrink-0 text-yes" />
            ) : (
              <span className="size-2.5 shrink-0 rounded-full bg-no" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <span className="block truncate font-medium">
                {isRunning
                  ? job.label
                  : isReady
                    ? job.readyLabel
                    : job.error || "Background task failed"}
              </span>
              {isRunning && (
                <CompactProgressBar startedAt={job.startedAt} kind={taskKindForJobId(job.id)} />
              )}
            </div>
            <Link
              href={job.href}
              onClick={() => {
                if (isReady || isError) backgroundJobs.dismiss(job.id);
              }}
              className={`press inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[13px] font-semibold ${
                isRunning ? "bg-bg text-ink" : "bg-ink text-bg"
              }`}
            >
              {isReady ? "Open" : "Return"}
              <ArrowRight className="size-3.5" />
            </Link>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => backgroundJobs.dismiss(job.id)}
              className="press grid size-7 shrink-0 place-items-center rounded-full opacity-75 hover:opacity-100"
            >
              <X className="size-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
