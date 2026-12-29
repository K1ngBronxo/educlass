"use client";

import { useState } from "react";
import { inviteLink } from "@/lib/together";
import { Check, Copy } from "./icons";
import { Button } from "./ui";

/** A code to read out, and a link to send. */
export function Invite({ code, text, path }: { code: string; text: string; path?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = inviteLink(code, path);
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {} // Closing the share sheet is not a problem.
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-wash p-4 pl-5">
      <p className="font-display text-[22px] font-semibold tracking-wide select-all">{code}</p>
      <Button onClick={() => void share()}>
        {copied ? <Check className="size-5" /> : <Copy className="size-5" />}
        {copied ? "Link copied" : "Send invite"}
      </Button>
    </div>
  );
}
