"use client";
import { useState } from "react";
import { useProfile, useSession } from "@/lib/session";
import { call, useLive } from "@/lib/together";
import { problemText } from "@/lib/tutor";
import { offeredSubjects, subjectById } from "@/lib/subjects";
import { Button, SelectField, TextArea, LinkButton, Problem } from "@/components/ui";
import directory from "@/data/schools.json";
import { StudyText } from "@/components/study-text";
type Post = {
  id: string;
  subject: string;
  mine: boolean;
  at: number;
  approved: boolean;
  text: string;
  kind: string;
  liked: boolean;
  helpful: number;
  scope: string;
  answered: string;
};
type Feed = { school: string; verified: { name: string; region: string } | null; rows: Post[] };
export default function Community() {
  const p = useProfile(),
    { owner } = useSession();
  const [scope, select] = useState("Ghana"),
    [kind, choose] = useState("Question"),
    [subject, pick] = useState(p.subjects[0] || "core_maths"),
    [text, set] = useState(""),
    [reply, respond] = useState<Post | null>(null),
    [issue, warn] = useState(""),
    [notice, say] = useState(""),
    [busy, wait] = useState(false),
    [filter, show] = useState("");
  const { data, problem, refresh } = useLive<Feed>("campus", { scope }, 60000);
  const school = directory.schools.find((s) => s[0] === p.school);
  const scopes = [
    ...new Set(
      [
        "Ghana",
        "Global",
        p.programme && "Programme · " + p.programme,
        school && "Region · " + directory.regions[Number(school[2])],
        school && "School · " + p.school,
        data?.school && "School · " + data.school,
        owner && "Review",
      ].filter(Boolean) as string[],
    ),
  ];
  const staff = data?.school && scope === "School · " + data.school;
  async function run(id = "", op = "") {
    wait(true);
    warn("");
    say("");
    try {
      if (op) await call("bulletinAction", { id, op });
      else {
        await call("contribute", { text, subject, kind, scope, reply: reply?.id ?? "" });
        say(kind === "Announcement" && !reply ? "Published." : "Submitted for review. It will appear after approval.");
        respond(null);
        set("");
      }
      await refresh();
    } catch (e) {
      warn(problemText(e));
    } finally {
      wait(false);
    }
  }
  const list = data?.rows.filter((r) => !filter || r.subject === filter);
  return (
    <main className="grid max-w-2xl grid-cols-1 gap-5">
      <h1 className="text-4xl">Communities</h1>
      <p>
        Public study boards. Questions and answers are reviewed before publication. For private class discussions, use Together.
      </p>
      <div className="flex flex-wrap gap-2">
        {scopes.map((s) => (
          <Button
            key={s}
            look={s === scope ? "solid" : "soft"}
            onClick={() => {
              select(s);
              respond(null);
              choose("Question");
              say("");
              show("");
            }}
          >
            {s}
          </Button>
        ))}
      </div>
      {data?.verified && (
        <div className="rounded-3xl bg-wash p-5">
          <p>Verified school · {data.verified.region}</p>
          <h2 className="text-2xl">{data.verified.name}</h2>
          <LinkButton className="mt-3" href="/app/competitions">
            School competitions
          </LinkButton>
        </div>
      )}
      {scope !== "Review" && (
        <section className="grid gap-3 rounded-3xl border border-line p-4">
          {reply ? (
            <button className="text-left" onClick={() => respond(null)}>
              Reply to “{reply.text.slice(0, 80)}” · Cancel
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <SelectField label="Post" value={kind} onChange={(e) => choose(e.target.value)}>
                <option>Question</option>
                <option>Note</option>
                {staff && <option>Announcement</option>}
              </SelectField>
              <div className="min-w-0">
                <SelectField label="Subject" value={subject} onChange={(e) => pick(e.target.value)}>
                  {offeredSubjects(p).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>
          )}
          <TextArea
            label="Keep personal details private"
            rows={3}
            value={text}
            onChange={(e) => set(e.target.value)}
            maxLength={800}
          />
          <Button disabled={busy || !text.trim()} onClick={() => run()}>
            {kind === "Announcement" && !reply ? "Publish announcement" : "Submit for review"}
          </Button>
          {notice}
        </section>
      )}
      {(issue || problem) && <Problem text={issue || problem} />}
      <SelectField label="Browse by subject" value={filter} onChange={(e) => show(e.target.value)}>
        <option value="">All subjects</option>
        {[...new Set(data?.rows.map((r) => r.subject))].map((id) => (
          <option key={id} value={id}>
            {subjectById(id).name}
          </option>
        ))}
      </SelectField>
      {list?.length === 0 && <p>No posts here yet.</p>}
      {list?.map((r) => (
        <article key={r.id} className="grid gap-3 rounded-3xl bg-wash p-5 wrap-anywhere">
          <b>
            {r.kind} · {subjectById(r.subject).name}
          </b>
          <small>
            {r.scope} · {new Date(r.at).toLocaleDateString()}
          </small>
          {r.answered && <blockquote>{r.answered}</blockquote>}
          <StudyText text={r.text} />
          <div className="flex flex-wrap gap-3">
            {r.approved ? (
              <>
                <button disabled={busy || r.mine || r.liked} onClick={() => run(r.id, "helpful")}>
                  Helpful · {r.helpful}
                </button>
                <button
                  onClick={() => {
                    respond(r);
                    choose("Question");
                    document.querySelector("textarea")?.focus();
                  }}
                >
                  Answer
                </button>
              </>
            ) : (
              owner && (
                <Button disabled={busy} onClick={() => run(r.id, "approve")}>
                  Approve
                </Button>
              )
            )}
            {(owner || r.mine) && (
              <button disabled={busy} onClick={() => run(r.id, "remove")}>
                Remove
              </button>
            )}
          </div>
        </article>
      ))}
      <LinkButton href="/app/together" look="soft">
        My classes and study groups
      </LinkButton>
    </main>
  );
}
