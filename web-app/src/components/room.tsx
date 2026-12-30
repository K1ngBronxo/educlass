"use client";
import { useState, useEffect, useRef } from "react";
import { Group, call, useLive } from "@/lib/together";
import { resources, titleOf } from "@/lib/curriculum";
import { useStudyClock } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import { LinkButton, Button, Field, Problem, SelectField, TextArea } from "./ui";
import { TutorProblem, problemText, streamTutor, visibleText } from "@/lib/tutor";
import { newId, vault } from "@/lib/vault";
import { GradualStudyText } from "./study-text";
import Reader from "./curriculum-reader";
type State = { revision: number; notes: string; book: string; page: number; drawing: string; until: number; now: number };
export default function Room({ group }: { group: Group }) {
  useStudyClock();
  const { session } = useSession(),
    { data, problem, refresh } = useLive<State>("room", { group: group.id }, 6000);
  const [draft, set] = useState<State | null>(null),
    [issue, warn] = useState(""),
    [left, tick] = useState(0),
    [busy, wait] = useState(false),
    [answer, say] = useState(""),
    [savedDraft, setSavedDraft] = useState(false);
  const drawing = useRef(false);
  useEffect(() => {
    if (!data?.until) {
      tick(0);
      return;
    }
    const end = Date.now() + data.until - data.now;
    const update = () => tick(Math.max(0, Math.ceil((end - Date.now()) / 1000)) || 0);
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [data]);
  if (!data || problem) return <p className="p-4">{problem || "Opening study room…"}</p>;
  const state = draft ?? data;
  const edit = (patch: Partial<State>) => {
    if ("notes" in patch) setSavedDraft(false);
    set((old) => ({ ...(old ?? data), ...patch }));
  };
  const can = group.teacher ? group.admin : !group.members.find((m) => m.uid === session?.uid)?.parentRole;
  const book = resources.find((r) => r.id === state.book && r.paths.length);
  async function save(minutes = 0) {
    wait(true);
    warn("");
    try {
      if (state.drawing?.length > 30000) throw new TutorProblem("Board full. Undo a stroke or clear the board.");
      await call("updateRoom", { ...state, minutes, group: group.id });
      await refresh();
      set(null);
      setSavedDraft(false);
    } catch (e) {
      warn(problemText(e));
    } finally {
      wait(false);
    }
  }
  async function explain() {
    wait(true);
    warn("");
    try {
      say(
        visibleText(
          await streamTutor(
            {
              signal: new AbortController().signal,
              messages: [
                {
                  id: newId(),
                  role: "student",
                  text: "Explain these shared study notes and suggest a practice problem. " + state.notes,
                },
              ],
            },
            say,
          ),
        ),
      );
    } catch (e) {
      warn(problemText(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-24">
      <section className="mx-auto grid max-w-2xl grid-cols-1 gap-4">
        <div className="rounded-3xl bg-wash p-5">
          <p className="text-sm font-medium">Shared focus · {group.members.length} members</p>
          <h2 className="my-2 text-4xl tabular-nums">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </h2>
          {can && (
            <div className="grid grid-cols-4 gap-1 [&_button]:px-1">
              {[15, 25, 45, -1].map((n) => (
                <Button key={n} disabled={busy || !!draft} onClick={() => save(n)}>
                  {n < 0 ? "Stop" : n + "m"}
                </Button>
              ))}
            </div>
          )}
        </div>
        <TextArea
          rows={4}
          maxLength={4000}
          disabled={!can || busy}
          label="Shared notes"
          placeholder="Write your approach to a problem"
          value={state.notes ?? ""}
          onChange={(e) => edit({ notes: e.target.value })}
        />
        <div className="flex items-center justify-between">
          <h3>Whiteboard</h3>
          {can && (
            <div className="flex gap-4">
              <button onClick={() => edit({ drawing: (state.drawing ?? "").split("M").slice(0, -1).join("M") })}>Undo</button>
              <button onClick={() => edit({ drawing: "" })}>Clear</button>
            </div>
          )}
        </div>
        <svg
          viewBox="0 0 400 220"
          aria-label="Shared whiteboard"
          className="w-full touch-none rounded-2xl border border-line bg-wash"
          onPointerDown={(e) => {
            if (!can || busy) return;
            drawing.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            const rect = e.currentTarget.getBoundingClientRect();
            edit({
              drawing:
                (state.drawing ?? "") +
                "M" +
                Math.round(((e.clientX - rect.left) * 400) / rect.width) +
                " " +
                Math.round(((e.clientY - rect.top) * 220) / rect.height),
            });
          }}
          onPointerMove={(e) => {
            if (!drawing.current || !can || busy) return;
            const rect = e.currentTarget.getBoundingClientRect();
            set((old) =>
              old && old.drawing.length < 29960
                ? {
                    ...old,
                    drawing:
                      old.drawing +
                      "L" +
                      Math.round(((e.clientX - rect.left) * 400) / rect.width) +
                      " " +
                      Math.round(((e.clientY - rect.top) * 220) / rect.height),
                  }
                : old,
            );
          }}
          onLostPointerCapture={() => (drawing.current = false)}
        >
          <path d={state.drawing || ""} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        {can && (
          <div className="grid grid-cols-[1fr_5rem] gap-3">
            <div className="min-w-0">
              <SelectField
                label="Shared reading"
                value={state.book ?? ""}
                onChange={(e) => edit({ book: e.target.value, page: 1 })}
              >
                <option value="">Choose PDF</option>
                {resources
                  .filter((r) => r.paths.length && r.kind === "learner")
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {titleOf(r)}
                    </option>
                  ))}
              </SelectField>
            </div>
            <Field
              type="number"
              min={1}
              label="Page"
              value={state.page || 1}
              onChange={(e) => edit({ page: Number(e.target.value) })}
            />
          </div>
        )}
        {issue && <Problem text={issue} />}
        {draft && (
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy || draft.revision !== data.revision} onClick={() => save()}>
              Share changes
            </Button>
            <Button
              look="soft"
              onClick={() => {
                set(null);
                setSavedDraft(false);
                warn("");
              }}
            >
              Discard & reload
            </Button>
            {draft.revision !== data.revision && (
              <>
                {draft.notes.trim() && (
                  <Button
                    look="soft"
                    disabled={savedDraft}
                    onClick={() => {
                      vault.put("material", newId(), {
                        title: `${group.name} · Room draft`,
                        subjectId: group.subjectId || "other",
                        from: "note",
                        text: draft.notes,
                        topicsReady: false,
                        createdAt: Date.now(),
                      });
                      setSavedDraft(true);
                    }}
                  >
                    {savedDraft ? "Draft saved to Library" : "Save draft to Library"}
                  </Button>
                )}
                <p className="w-full text-sm text-ink-2">
                  Another person saved changes. Save your draft to Library before reloading.
                </p>
              </>
            )}
          </div>
        )}
        <LinkButton look="soft" href={"/app/quiz?group=" + encodeURIComponent(group.id)}>
          Play a live quiz
        </LinkButton>
        {state.notes && (
          <Button look="soft" disabled={busy} onClick={explain}>
            Ask tutor privately about these notes
          </Button>
        )}
        {answer && <GradualStudyText text={answer} streaming={busy} />}
        {book && (
          <>
            <strong>
              {titleOf(book)} · p. {state.page}
            </strong>
            <Reader key={book.id} item={book} initialPage={state.page} />
          </>
        )}
      </section>
    </div>
  );
}
