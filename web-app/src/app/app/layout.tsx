"use client";
import { Toolkit } from "@/components/tools";
import { TrialCard } from "@/components/trial-card";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button, Mark, Wordmark } from "@/components/ui";
import { useProfile, useSession } from "@/lib/session";
import { hasInvite, keepInvite } from "@/lib/together";
import { useSaveFailed } from "@/lib/vault";

export default function AppGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { ready, session, offline, refresh, bridge, trialExempt, trialStatus } = useSession();
  const { onboarded } = useProfile();
  const saveFailed = useSaveFailed();
  const allowed = ready && session && onboarded;
  const needsConsent = Boolean(
    bridge &&
      !trialExempt &&
      session &&
      session.provider !== "guest" &&
      (trialStatus === "new" || trialStatus === "google_required"),
  );

  useEffect(() => {
    if (!ready || offline) return;
    const invite = new URLSearchParams(location.search).get("code");
    if (!session || !onboarded) {
      if (invite && (location.pathname === "/app/together" || location.pathname === "/app/family")) keepInvite(invite.slice(0, 40));
      router.replace("/onboarding");
    } else if (hasInvite() && location.pathname === "/app") router.replace("/app/together");
  }, [ready, offline, session, onboarded, router]);

  if (!allowed) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        {offline ? (
          <div>
            <h1 className="text-[28px]">You are offline</h1>
            <p className="mt-2 mb-5 text-ink-2">Connect once to sign in. After that, your notes open without internet.</p>
            <Button onClick={() => void refresh()}>Try again</Button>
          </div>
        ) : (
          <Mark className="size-9 animate-pulse" />
        )}
      </div>
    );
  }
  if (needsConsent) {
    return (
      <div className="flex min-h-dvh flex-col">
        <header className="mx-auto flex h-16 w-full max-w-5xl items-center px-5 md:px-8">
          <Wordmark />
        </header>
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 pb-16">
          <TrialCard forced />
        </main>
      </div>
    );
  }
  return (
    <>
      {saveFailed && (
        <p role="alert" className="bg-ink px-5 py-3 text-center text-[15px] text-bg">
          This device is out of space, so new work is not being saved. Remove some notes from your library.
        </p>
      )}
      <Toolkit>{children}</Toolkit>
    </>
  );
}
