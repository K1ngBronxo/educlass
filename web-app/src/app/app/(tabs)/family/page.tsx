"use client";
import { useEffect, useState } from "react";
import { Face } from "@/components/face";
import { ArrowRight, Check } from "@/components/icons";
import { Invite } from "@/components/invite";
import { Button, Field, LinkButton, Problem, Sheet, Thinking } from "@/components/ui";
import { readCode } from "@/lib/codes";
import { useProfile, useSession } from "@/lib/session";
import { subjectById } from "@/lib/subjects";
import { call, useLive, when } from "@/lib/together";
import { problemText } from "@/lib/tutor";

interface Link {
  id: string;
  linked: boolean;
  uid: string;
  name: string;
  avatar: string;
}
interface Family {
  code: string;
  expires: number;
  parents: Link[];
  children: Link[];
}
interface Report {
  name: string;
  avatar: string;
  classes: {
    name: string;
    subjectId: string;
    teacher: string;
    school: string;
    work: { title: string; kind: string; due: number; at: number; score: number | null; feedback: string; missing: boolean }[];
  }[];
}

export default function FamilyPage() {
  const { accounts, session } = useSession();
  return (
    <div className="max-w-2xl">
      <h1 className="text-[34px] md:text-[44px]">Family</h1>
      {!accounts || !session || session.provider === "guest" ? (
        <div className="study-panel mt-5">
          <p>Sign in with an account to link a parent and a student.</p>
          <LinkButton className="mt-4" href="/app/together">
            Go to sign in
          </LinkButton>
        </div>
      ) : (
        <Links />
      )}
    </div>
  );
}

function Links() {
  const { name, role } = useProfile();
  const { data, problem: stuck, refresh } = useLive<Family>("family", {}, 20_000);
  const [problem, warn] = useState("");
  const [said, say] = useState("");
  const [busy, wait] = useState(false);
  const [code, set] = useState("");
  const [open, show] = useState<Link | null>(null);
  useEffect(() => {
    const given = new URLSearchParams(location.search).get("code");
    if (given) set(given);
  }, []);

  async function act(action: string, body: object = {}, done?: (reply: string) => string) {
    wait(true);
    warn("");
    say("");
    try {
      // The other person needs to see a name.
      await call("hello", { name });
      const reply = await call<string>(action, body);
      if (done) say(done(reply));
      await refresh();
    } catch (err) {
      warn(problemText(err));
    }
    wait(false);
  }
  if (!data) return <div className="mt-8">{stuck ? <Problem text={stuck} onRetry={() => void refresh()} /> : <Thinking label="Finding your family" />}</div>;

  const asking = data.parents.filter((p) => !p.linked);
  const student = (
    <section key="student">
      <h2 className="text-[24px]">Let a parent follow your classes</h2>
      <p className="mt-1 max-w-[56ch] text-ink-2">
        Give a code to one parent or guardian. After they use it, you say yes or no here. They see your marks, your teachers’ feedback and missing work.
        They never see your chats, your lessons or what you wrote.
      </p>
      {asking.length > 0 && (
        <ul className="mt-4 grid gap-2">
          {asking.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-3xl bg-gold-wash p-4">
              <Face code={p.avatar} seed={p.uid} />
              <p className="min-w-40 flex-1">
                <b>{p.name}</b> wants to see your marks. Say yes only if you know this is your parent or guardian.
              </p>
              <Button look="soft" disabled={busy} onClick={() => void act("answerFamily", { id: p.id, yes: false })}>
                No
              </Button>
              <Button disabled={busy} onClick={() => void act("answerFamily", { id: p.id, yes: true })}>
                Yes
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        {data.code ? (
          <>
            <Invite code={data.code} path="/app/family" text={`${name} wants to share school marks with you on EduClass.`} />
            <p className="mt-2 text-[15px] text-ink-2">Works for one person, until {when(data.expires).replace(/^T(oday|omorrow)/, "t$1")}.</p>
          </>
        ) : (
          <Button look={role === "parent" ? "soft" : "solid"} disabled={busy} onClick={() => void act("familyCode")}>
            Make a family code
          </Button>
        )}
      </div>
      {data.parents.some((p) => p.linked) && (
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {data.parents
            .filter((p) => p.linked)
            .map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <Face code={p.avatar} seed={p.uid} />
                <span className="min-w-0 flex-1 truncate">
                  <b>{p.name}</b> can see your marks
                </span>
                <Button look="plain" disabled={busy} onClick={() => confirm(`Stop sharing with ${p.name}?`) && void act("answerFamily", { id: p.id, yes: false })}>
                  Stop
                </Button>
              </li>
            ))}
        </ul>
      )}
    </section>
  );
  const parent = (
    <section key="parent">
      <h2 className="text-[24px]">Follow your child’s classes</h2>
      <p className="mt-1 mb-4 max-w-[56ch] text-ink-2">Ask your child to open Family on their own account and make a code for you. They agree before you see anything.</p>
      <form
        className="flex max-w-md items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void act("claimChild", { code }, (child) => {
            set("");
            return `We asked ${child}. Their marks show here when they agree.`;
          });
        }}
      >
        <div className="min-w-0 flex-1">
          <Field label="Family code" placeholder="P-" value={code} onChange={(e) => set(e.target.value)} maxLength={20} autoCapitalize="characters" autoComplete="off" />
        </div>
        <Button type="submit" className="min-h-13" disabled={busy || readCode(code)?.kind !== "family"}>
          Link
        </Button>
      </form>
      {data.children.length > 0 && (
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {data.children.map((c) => (
            <li key={c.id} className="flex items-center gap-2 py-2">
              <button type="button" disabled={!c.linked} onClick={() => show(c)} className="press flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl text-left">
                <Face code={c.avatar} seed={c.uid} />
                <span className="min-w-0 flex-1">
                  <b className="block truncate">{c.name}</b>
                  <span className="text-[15px] text-ink-2">{c.linked ? "See marks and feedback" : "Waiting for them to agree"}</span>
                </span>
                {c.linked && <ArrowRight className="size-5 shrink-0" />}
              </button>
              <Button look="plain" disabled={busy} onClick={() => confirm(`Stop following ${c.name}?`) && void act("answerFamily", { id: c.id, yes: false })}>
                {c.linked ? "Stop" : "Cancel"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
  return (
    <div className="mt-6 grid gap-12">
      {(problem || stuck) && <Problem text={problem || stuck} />}
      <p aria-live="polite" className={said ? "rounded-2xl bg-wash px-4 py-3" : "sr-only"}>
        {said}
      </p>
      {role === "parent" || data.children.length ? [parent, student] : [student, parent]}
      <Sheet open={!!open} onClose={() => show(null)} title={open?.name ?? ""}>
        {open && <ChildReport id={open.id} />}
      </Sheet>
    </div>
  );
}

function ChildReport({ id }: { id: string }) {
  const { data, problem } = useLive<Report>("childReport", { id }, 60_000);
  if (!data) return problem ? <Problem text={problem} /> : <Thinking label="Getting marks" />;
  const now=Date.now(),week=7*86400000;
const work=data.classes.flatMap(c=>c.work);
const turned=work.filter(w=>w.at>=now-week&&w.at<=now);
const due=work.filter(w=>!w.at&&w.due>now&&w.due<=now+week).sort((a,b)=>a.due-b.due);
const late=work.filter(w=>w.missing&&w.due>=now-week);
const marks=turned.flatMap(w=>w.score===null?[]:[w.score]);
  if (!data.classes.length) return <p className="text-ink-2">{data.name} has not joined a teacher’s class yet.</p>;
  return (
    <div className="grid gap-8">
      <section className="grid gap-2 rounded-3xl bg-wash p-5"><h2 className="text-2xl">Last seven days</h2>
<p>{turned.length} submitted · {late.length} overdue this week{marks.length?" · "+Math.round(marks.reduce((a,b)=>a+b,0)/marks.length)+"% average":""}</p>
<p>{late.length?"Help plan a catch-up session for "+late[0].title+".":marks.some(x=>x<60)?"Review a difficult question together and ask the teacher for feedback.":"Ask your child to teach you one thing they learned."}</p>
<strong>Due in the next seven days · {due.length}</strong>{due.map((w,i)=><p key={i}>{w.title} · {new Date(w.due).toLocaleDateString()}</p>)}
</section>
      {data.classes.map((c, i) => {
        const marks = c.work.flatMap((w) => (w.score === null ? [] : [w.score]));
        const missing = c.work.filter((w) => w.missing).length;
        return (
          <section key={i}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[20px] wrap-anywhere">{c.name}</h3>
                <p className="text-[15px] text-ink-2">
                  {[c.subjectId && subjectById(c.subjectId).name, c.teacher, c.school].filter(Boolean).join(" · ")}
                </p>
              </div>
              {marks.length > 0 && <b className="shrink-0 font-display text-[26px]">{Math.round(marks.reduce((a, b) => a + b, 0) / marks.length)}%</b>}
            </div>
            {missing > 0 && (
              <p className="mt-3 rounded-2xl bg-gold-wash px-4 py-3">
                {missing} {missing === 1 ? "piece of work was" : "pieces of work were"} not handed in on time.
              </p>
            )}
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {c.work.map((w, j) => (
                <li key={j} className="py-3">
                  <div className="flex justify-between gap-3">
                    <span className="wrap-anywhere">{w.title}</span>
                    <b className={`shrink-0 ${w.missing ? "text-no" : ""}`}>
                      {w.score !== null ? `${w.score}%` : w.at ? "Being marked" : w.missing ? "Missing" : w.due ? `Due ${when(w.due).replace(/^T(oday|omorrow)/, "t$1")}` : "Not yet"}
                    </b>
                  </div>
                  {w.feedback && <p className="mt-1 text-[15px] text-ink-2">Teacher: {w.feedback}</p>}
                </li>
              ))}
              {!c.work.length && (
                <li className="flex items-center gap-2 py-3 text-ink-2">
                  <Check className="size-5" /> No homework or quizzes set yet.
                </li>
              )}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
