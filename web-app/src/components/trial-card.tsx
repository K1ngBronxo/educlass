"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import { Card } from "./shadcn/card";
import { Progress } from "./shadcn/progress";
import { Skeleton } from "./shadcn/skeleton";
import { Sparkles } from "lucide-react";
import { Button } from "./ui";

type Project = { number: string; id: string };
type Result = { status?: string; expires?: number; projects?: Project[]; url?: string; error?: string };

async function request(action?: string, number?: string): Promise<Result> {
  const res = await fetch(
    "/api/trial",
    action
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, number }),
        }
      : { cache: "no-store" },
  );
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || "Sign in with Google to continue.");
  return result;
}

export function TrialCard({ home = false }: { home?: boolean }) {
  const { bridge, session } = useSession();
  if (!bridge || !session) return null;
  if (session.provider !== "google") return <p className="mb-5">The seven-day AI trial requires Google sign-in.</p>;
  return <Setup key={session.uid} home={home} />;
}

function Setup({ home }: { home: boolean }) {
  const [data, setData] = useState<Result>({});
  const [busy, setBusy] = useState("Checking access…");
  const [problem, setProblem] = useState("");
  const [number, setNumber] = useState("");
  const [review, setReview] = useState(false);
  useEffect(() => {
    let live = true;
    const result = new URLSearchParams(location.search).get("trial");
    async function load() {
      const row = await request();
      if (!live) return;
      setData(row);
      if (row.status !== "new") return;
      if (result === "select") {
        setBusy("Finding your Google Cloud projects…");
        const list = await request("list");
        if (live) setData({ ...row, ...list });
      } else if (result)
        setProblem(
          result === "account"
            ? "Choose the same account you used for Educlass."
            : "Connection cancelled. No trial started.",
        );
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
  }, []);
  async function act(action: "create" | "start" | "end") {
    if (action === "end" && !confirm("End this trial permanently and erase your saved key?")) return;
    setBusy({ start: "Opening Google…", create: "Creating and checking your key…", end: "Removing access…" }[action]);
    setProblem("");
    try {
      const result = await request(action, number);
      if (result.url) return location.assign(result.url);
      setData(result);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Please try again.");
    }
    setBusy("");
  }
  const active = data.status === "active";
  const finished = data.status === "expired" || data.status === "ended";
  if (home && (active || finished)) return null;
  return (
    <Card aria-live="polite" className="mb-8 gap-4 overflow-hidden rounded-[28px] border-line p-5 sm:p-6">
      {data.status === "new" && !review && !busy && !data.projects?.length && (
        <div
          aria-hidden
          className="-mx-5 -mt-5 h-40 bg-[#fff1c5] bg-[url('/images/study-orbit.svg')] bg-contain bg-center bg-no-repeat sm:-mx-6 sm:-mt-6 sm:h-48"
        />
      )}
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Sparkles className="size-5 fill-gold" aria-hidden />
        Gemini · 7 days
        {!finished && !active && !busy && data.status && (
          <span className="ml-auto text-ink-2">Step {data.projects?.length ? 3 : review ? 2 : 1} of 3</span>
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
            {active ? "Access ends " + new Date(data.expires!).toLocaleString() + ". " : ""}Educlass erases its copy
            when access ends. Delete the Educlass key separately in{" "}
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
          <h2 className="text-2xl">Choose your project</h2>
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
            Educlass will create a Gemini-only key and store it encrypted for your account for seven days. The key stays
            in Google Cloud until you delete it.
          </p>
          <Button disabled={!number} onClick={() => act("create")}>
            Create key and start trial
          </Button>
          {problem && <button onClick={() => act("start")}>Reconnect Google</button>}
        </>
      ) : data.status === "new" ? (
        <>
          <h2 className="text-2xl">{review ? "Review Google access" : "Try your AI tutor for a week"}</h2>
          {data.projects && <p>No projects found. You need an existing Google Cloud project with Gemini enabled.</p>}
          {review ? (
            <>
              <p>
                Google will ask for broad permission to manage Cloud resources. Educlass uses it to list projects, check
                billing and Gemini access, and create and verify a restricted key in the project you choose.
              </p>
              <p className="text-sm text-ink-2">
                Setup access lasts up to five minutes in Educlass. Your study requests go to Google. Only continue if
                you’re eligible to use the Gemini API and own the project.
              </p>
              <Button onClick={() => act("start")}>Continue to Google</Button>
              <button onClick={() => setReview(false)}>Go back</button>
            </>
          ) : (
            <>
              <p className="text-ink-2">
                Use your Google project’s free Gemini quota for lessons and practice. Google sets usage limits. You’ll
                need a project with billing off.
              </p>
              <Button onClick={() => setReview(true)}>Connect Gemini</Button>
            </>
          )}
        </>
      ) : null}
      {problem && (
        <p role="alert" className="text-wrong">
          {problem}
        </p>
      )}
    </Card>
  );
}
