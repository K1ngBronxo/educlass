export type BackgroundJobStatus = "running" | "ready" | "error";

export interface BackgroundJob<T = unknown> {
  id: string;
  label: string;
  readyLabel: string;
  href: string;
  status: BackgroundJobStatus;
  startedAt: number;
  finishedAt?: number;
  error?: string;
  result?: T;
  dismissed?: boolean;
}

const DRAFT_PREFIX = "educlass:page-draft:";
const TAB_PATH_PREFIX = "educlass:tab-path:";

export const TAB_ROOTS = ["/app", "/app/tutor", "/app/library", "/app/practice", "/app/together"] as const;
export type TabRoot = (typeof TAB_ROOTS)[number];

/** Maps any in-app pathname to its owning main navigation tab. */
export function tabRootForPath(pathname: string): TabRoot | null {
  if (pathname === "/app") return "/app";
  if (pathname.startsWith("/app/tutor")) return "/app/tutor";
  if (pathname.startsWith("/app/library")) return "/app/library";
  if (pathname.startsWith("/app/practice") || pathname.startsWith("/app/studio") || pathname.startsWith("/app/quiz")) {
    return "/app/practice";
  }
  if (
    pathname.startsWith("/app/together") ||
    pathname.startsWith("/app/community") ||
    pathname.startsWith("/app/competitions") ||
    pathname.startsWith("/app/family") ||
    pathname.startsWith("/app/school")
  ) {
    return "/app/together";
  }
  return null;
}

export function savePageDraft<T>(key: string, data: T | null, uid = "guest"): void {
  if (typeof window === "undefined") return;
  try {
    const full = `${DRAFT_PREFIX}${uid}:${key}`;
    if (data === null) sessionStorage.removeItem(full);
    else sessionStorage.setItem(full, JSON.stringify(data));
  } catch {}
}

export function loadPageDraft<T>(key: string, uid = "guest"): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(`${DRAFT_PREFIX}${uid}:${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveTabPath(pathname: string, uid = "guest"): void {
  if (typeof window === "undefined") return;
  const root = tabRootForPath(pathname);
  if (!root) return;
  try {
    sessionStorage.setItem(`${TAB_PATH_PREFIX}${uid}:${root}`, pathname);
  } catch {}
}

export function getSavedTabPath(root: TabRoot, uid = "guest"): string {
  if (typeof window === "undefined") return root;
  try {
    const saved = sessionStorage.getItem(`${TAB_PATH_PREFIX}${uid}:${root}`);
    if (saved && saved.startsWith("/app") && tabRootForPath(saved) === root) return saved;
  } catch {}
  return root;
}

function errorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Try again.";
}

/**
 * Pure module-level background job store that lives outside React component lifecycles.
 * In-flight AI work continues seamlessly even after the user navigates away.
 */
export class BackgroundJobStore {
  private jobs = new Map<string, BackgroundJob>();
  private listeners = new Set<() => void>();
  private cachedList: BackgroundJob[] = [];

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };

  private emit() {
    this.cachedList = [...this.jobs.values()].sort((a, b) => b.startedAt - a.startedAt);
    for (const fn of this.listeners) fn();
  }

  all(): BackgroundJob[] {
    return this.cachedList;
  }

  get<T = unknown>(id: string): BackgroundJob<T> | undefined {
    return this.jobs.get(id) as BackgroundJob<T> | undefined;
  }

  dismiss(id: string) {
    const job = this.jobs.get(id);
    if (!job) return;
    if (job.status === "running") {
      this.jobs.set(id, { ...job, dismissed: true });
    } else {
      this.jobs.delete(id);
    }
    this.emit();
  }

  clear(id: string) {
    if (this.jobs.delete(id)) this.emit();
  }

  run<T>(opts: {
    id: string;
    label: string;
    readyLabel: string;
    href: string;
    formatError?: (err: unknown) => string;
    work: () => Promise<{ result: T; href?: string; readyLabel?: string }>;
  }): Promise<T | null> {
    const existing = this.jobs.get(opts.id);
    if (existing?.status === "running") return Promise.resolve(null);

    const job: BackgroundJob<T> = {
      id: opts.id,
      label: opts.label,
      readyLabel: opts.readyLabel,
      href: opts.href,
      status: "running",
      startedAt: Date.now(),
      dismissed: false,
    };
    this.jobs.set(opts.id, job);
    this.emit();

    return opts
      .work()
      .then((done) => {
        this.jobs.set(opts.id, {
          ...job,
          status: "ready",
          finishedAt: Date.now(),
          result: done.result,
          href: done.href ?? job.href,
          readyLabel: done.readyLabel ?? job.readyLabel,
          dismissed: false,
        });
        this.emit();
        return done.result;
      })
      .catch((err) => {
        this.jobs.set(opts.id, {
          ...job,
          status: "error",
          finishedAt: Date.now(),
          error: (opts.formatError ?? errorMessage)(err),
          dismissed: false,
        });
        this.emit();
        return null;
      });
  }
}
