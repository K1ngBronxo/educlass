"use client";

import { useEffect, useState } from "react";
import { carryWorkToAccount, useSession } from "@/lib/session";
import { vault } from "@/lib/vault";
import { LOGOS } from "@/data/logos";
import { Card } from "./shadcn/card";
import { Progress } from "./shadcn/progress";
import { Skeleton } from "./shadcn/skeleton";
import { Sparkles } from "lucide-react";
import { Button } from "./ui";

type Project = { number: string; id: string };
type Result = { status?: string; expires?: number; projects?: Project[]; url?: string; error?: string; configured?: boolean };

async function request(action?: string, payload?: { number?: string; returnTo?: string }): Promise<Result> {
  const res = await fetch(
    "/api/trial",
    action
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, ...payload }),
        }
      : { cache: "no-store" },
  );
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || "Sign in with Google to continue.");
  return result;
}

function currentReturnPath() {
  if (typeof location === "undefined") return "/app";
  const p = location.pathname;
  if (p === "/onboarding" || p === "/app/you" || p === "/app/tutor" || p === "/app") return p;
  return "/app";
}

export function TrialCard({ home = false, forced = false }: { home?: boolean; forced?: boolean }) {
  const { bridge, session, trialExempt, google, signOut } = useSession();
  if (!bridge || !session || trialExempt) return null;
  if (session.provider !== "google") {
    return (
      <Card aria-live="polite" className="mb-8 gap-4 overflow-hidden rounded-[28px] border-line p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="size-5 fill-gold" aria-hidden />
          AI Tutor · Explicit consent required
        </div>
        <h2 className="text-2xl">Allow the tutor to use its best features</h2>
        <p className="text-ink-2">
          Sign in with Google to allow EduClass to create a Gemini-only key in your Google Cloud project, verify it, and
          store it encrypted for seven days. You never need to paste an API key.
        </p>
        {google ? (
          <a
            href="/api/auth/google"
            onClick={() => {
              if (session.provider === "guest") carryWorkToAccount();
              vault.flush();
            }}
            className="press inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-ink px-6 text-[16px] font-semibold text-bg hover:opacity-85"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
              <path d={LOGOS.google} />
            </svg>
            Continue with Google
          </a>
        ) : (
          <p role="alert" className="text-no">
            Google sign-in is not configured on this server yet.
          </p>
        )}
        {forced && (
          <Button look="plain" onClick={() => void signOut(false)}>
            Sign out
          </Button>
        )}
      </Card>
    );
  }
  return <Setup key={session.uid} home={home} forced={forced} />;
}

function Setup({ home, forced }: { home: boolean; forced: boolean }) {
  const { refresh, signOut } = useSession();
  const [data, setData] = useState<Result>({});
  const [busy, setBusy] = useState("Checking access…");
  const [problem, setProblem] = useState("");
  const [number, setNumber] = useState("");
  useEffect(() => {
    let live = true;
    const result = new URLSearchParams(location.search).get("trial");
    async function load() {
      const row = await request();
      if (!live) return;
      setData(row);
      if (row.status !== "new") return;
      if (result === "select") {
        setBusy("Creating and checking your key…");
        const auto = await request("auto");
        if (!live) return;
        if (auto.status === "active") {
          setData(auto);
          history.replaceState(null, "", location.pathname);
          await refresh();
          return;
        }
        setData({ ...row, ...auto });
        if (auto.error) setProblem(auto.error);
      } else if (result) {
        setProblem(
          result === "account"
            ? "Choose the same Google account you used for EduClass."
            : "Connection cancelled. Tap Allow to unlock the AI tutor.",
        );
      }
    }
    load()
      .catch((e) => {
        if (live) setProblem(e.message);
      })
      .finally(() => {
        if (live) setBusy("");
      });
    return () => {
      live = false;
    };
  }, [refresh]);

  async function act(action: "create" | "start" | "end") {
    if (action === "end" && !confirm("End this trial permanently and erase your saved key?")) return;
    setBusy({ start: "Opening Google…", create: "Creating and checking your key…", end: "Removing access…" }[action]);
    setProblem("");
    try {
      const result = await request(action, {
        number: action === "create" ? number : undefined,
        returnTo: action === "start" ? currentReturnPath() : undefined,
      });
      if (result.url) return location.assign(result.url);
      setData(result);
      if (result.status === "active" || result.status === "ended") {
        history.replaceState(null, "", location.pathname);
        await refresh();
      }
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Please try again.");
    }
    setBusy("");
  }

  if (data.status === "exempt") return null;
  const active = data.status === "active";
  const finished = data.status === "expired" || data.status === "ended";
  if (home && (active || finished)) return null;

  return (
    <Card aria-live="polite" className="mb-8 gap-4 overflow-hidden rounded-[28px] border-line p-5 sm:p-6">
      {data.status === "new" && !busy && !data.projects?.length && (
        <div
          aria-hidden
          className="-mx-5 -mt-5 h-40 bg-[#fff1c5] bg-[url('/images/study-orbit.svg')] bg-contain bg-center bg-no-repeat sm:-mx-6 sm:-mt-6 sm:h-48"
        />
      )}
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Sparkles className="size-5 fill-gold" aria-hidden />
        Gemini · 7 days
        {!finished && !active && !busy && data.status && (
          <span className="ml-auto text-ink-2">Step {data.projects?.length ? 2 : 1} of 2</span>
        )}
      </div>
      {active && data.expires && (
        <Progress
          aria-label="Trial time used"
          value={Math.max(0, Math.min(100, 100 * (1 - (data.expires - Date.now()) / 604800000)))}
        />
      )}
      {busy ? (
        <div role="status" className="grid gap-3">
          <p>{busy}</p>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="mt-2 h-12 rounded-full" />
        </div>
      ) : active || finished ? (
        <>
          <h2 className="text-2xl">{active ? "Your tutor is connected" : "Your trial has ended"}</h2>
          <p>
            {active ? "Access ends " + new Date(data.expires!).toLocaleString() + ". " : ""}EduClass erases its copy
            when access ends. Delete the EduClass key separately in{" "}
            <a
              className="underline"
              href="https://console.cloud.google.com/apis/credentials"
              target="_blank"
              rel="noreferrer"
            >
              Google Cloud
            </a>
            .
          </p>
          {active && <Button onClick={() => act("end")}>End trial early</Button>}
        </>
      ) : data.projects?.length ? (
        <>
          <h2 className="text-2xl">Choose your Google Cloud project</h2>
          <p>Select a project you own with Gemini enabled and billing off. Keep billing off to avoid charges.</p>
          <select
            className="min-w-0 w-full rounded-xl border border-line bg-bg p-3"
            aria-label="Google Cloud project"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
          >
            <option value="">Select a project</option>
            {data.projects.map((p) => (
              <option key={p.number} value={p.number}>
                {p.id}
              </option>
            ))}
          </select>
          <p className="text-sm text-ink-2">
            EduClass will create a Gemini-only key, verify it live, and store it encrypted for your account for seven
            days. The key stays in Google Cloud until you delete it.
          </p>
          <Button disabled={!number} onClick={() => act("create")}>
            Allow and create key
          </Button>
          {problem && (
            <Button look="soft" onClick={() => act("start")}>
              Reconnect Google
            </Button>
          )}
        </>
      ) : data.status === "new" ? (
        <>
          <h2 className="text-2xl">Allow the tutor to use its best features</h2>
          {data.projects && (
            <p role="alert" className="text-no">
              No projects found. You need an existing Google Cloud project with Gemini enabled and billing off.
            </p>
          )}
          <p className="text-ink-2">
            Tap <strong>Allow</strong> and EduClass will automatically create a Gemini-only key inside your own Google
            Cloud project, verify it, and store it encrypted for seven days. You don’t need to paste an API key.
          </p>
          <p className="text-sm text-ink-2">
            Google will ask for Cloud permission so EduClass can check billing is off and Gemini is enabled, then create
            and verify a restricted key. Setup access lasts up to five minutes. The key stays in your Google Cloud until
            you delete it.
          </p>
          <Button onClick={() => act("start")}>Allow</Button>
          {forced && (
            <Button look="plain" onClick={() => void signOut(false)}>
              Sign out
            </Button>
          )}
        </>
      ) : null}
      {problem && (
        <p role="alert" className="text-no">
          {problem}
        </p>
      )}
    </Card>
  );
}
