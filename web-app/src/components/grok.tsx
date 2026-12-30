"use client";
import { useEffect, useState } from "react";
import { Button, Sheet, TextArea } from "@/components/ui";

async function request(body?: object) {
  const response = await fetch("/api/openrouter", {
    cache: "no-store",
    ...(body && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "OpenRouter is unavailable.");
  return result;
}

export function Grok() {
  const [open, show] = useState(false);
  const [consent, confirm] = useState(false);
  const [expires, setExpires] = useState<number | null>();
  const [busy, setBusy] = useState(false);
  const [question, edit] = useState("");
  const [answer, setAnswer] = useState("");
  const [message, notify] = useState("");

  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get("grok");
    if (!result) return;
    show(true);
    if (result === "failed")
      notify(
        "Couldn’t verify the key or its limits. Check OpenRouter and revoke any unused EduClass key.",
      );
    if (result === "cancelled") notify("Connection cancelled or timed out.");
    url.searchParams.delete("grok");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    request()
      .then((data) => {
        if (active) setExpires(data.expires);
      })
      .catch(() => {
        if (active)
          notify(
            "Couldn’t check your connection. Close this panel and try again.",
          );
      });
    return () => {
      active = false;
    };
  }, [open]);

  async function run(action: "start" | "disconnect" | "askGrok") {
    if (busy) return;
    setBusy(true);
    notify("");
    setAnswer("");
    try {
      const data = await request(
        action === "start"
          ? { action, adultConsent: consent }
          : action === "askGrok"
            ? { action, question }
            : { action },
      );
      if (action === "start") {
        window.location.assign(data.url);
        return;
      }
      if (action === "disconnect") {
        setExpires(null);
        confirm(false);
        edit("");
        notify(
          "Disconnected here. Revoke the key in OpenRouter to disable it everywhere.",
        );
      } else setAnswer(data.answer);
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Connection interrupted.",
      );
      if (action === "askGrok")
        await request()
          .then((data) => setExpires(data.expires))
          .catch(() => {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        className="press rounded-full bg-wash px-3 py-2 text-sm font-semibold"
        onClick={() => show(true)}
      >
        Grok · 18+
      </button>
      <Sheet
        open={open}
        onClose={() => {
          show(false);
          confirm(false);
        }}
        title="Grok via OpenRouter"
      >
        <div className="grid gap-4 text-[15px] leading-relaxed">
          {message && (
            <p role="status" className="rounded-2xl bg-wash p-4">
              {message}
            </p>
          )}
          {expires === undefined ? (
            !message && <p>Checking connection…</p>
          ) : expires ? (
            <>
              <p>
                Only this question goes to OpenRouter and xAI. Each send uses
                your OpenRouter credits. Leave out personal details.
              </p>
              <TextArea
                label="Study question"
                maxLength={2000}
                value={question}
                disabled={busy}
                onChange={(e) => edit(e.target.value)}
              />
              <Button
                disabled={busy || !question.trim()}
                onClick={() => run("askGrok")}
              >
                {busy ? "Working…" : "Send to Grok"}
              </Button>
              {answer && (
                <p
                  role="status"
                  className="whitespace-pre-wrap break-words rounded-2xl bg-wash p-4"
                >
                  {answer}
                </p>
              )}
              <p className="text-sm text-ink-2">
                Connected on this device until{" "}
                {new Date(expires).toLocaleString()} or sign-out. Disconnecting
                removes access here. Revoke the key in OpenRouter to disable it
                everywhere.
              </p>
              <Button
                look="soft"
                disabled={busy}
                onClick={() => run("disconnect")}
              >
                Disconnect
              </Button>
            </>
          ) : (
            <>
              <p>
                Ask Grok a separate study question. Gemini stays your default.
                Your chat history, profile and photos stay out of Grok requests.
              </p>
              <p>
                OpenRouter will ask you to create an API key. Keep the limit at
                $1 or less with no reset and the expiry at 7 days or less. Grok
                uses paid OpenRouter credits.
              </p>
              <p>
                EduClass encrypts the key for this browser session. Sign-out
                removes it here. You can revoke it on OpenRouter.
              </p>
              <label className="flex items-start gap-3 rounded-2xl bg-wash p-4">
                <input
                  className="mt-1 size-5 shrink-0 accent-current"
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => confirm(e.target.checked)}
                />
                I’m 18 or older and allow EduClass to connect my OpenRouter
                account and send questions I choose to OpenRouter and xAI.
              </label>
              <Button disabled={busy || !consent} onClick={() => run("start")}>
                Allow and continue to OpenRouter
              </Button>
            </>
          )}
          <a
            href="https://openrouter.ai/settings/keys"
            target="_blank"
            rel="noreferrer"
            className="text-center font-medium underline"
          >
            Manage keys on OpenRouter
          </a>
        </div>
      </Sheet>
    </>
  );
}
