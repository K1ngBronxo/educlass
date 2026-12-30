"use client";
import { useState } from "react";
import { Face } from "@/components/face";
import { Check, School } from "@/components/icons";
import { SchoolSearch } from "@/components/onboarding/school-search";
import { Button, Field, LinkButton, Problem, Sheet, TextArea, Thinking } from "@/components/ui";
import { readCode } from "@/lib/codes";
import { useProfile, useSession } from "@/lib/session";
import { call, useLive } from "@/lib/together";
import { problemText } from "@/lib/tutor";

interface Staff {
  uid: string;
  name: string;
  avatar: string;
  head: boolean;
  approved: boolean;
  me: boolean;
}
interface Mine {
  id: string;
  name: string;
  region: string;
  state: "waiting" | "verified" | "declined";
  head: boolean;
  approved: boolean;
  code: string;
  staff: Staff[];
}
interface Request {
  id: string;
  name: string;
  region: string;
  state: Mine["state"];
  post: string;
  proof: string;
  by: string;
  at: number;
}
type Act = (action: string, body?: object, said?: string) => Promise<boolean>;

export default function SchoolPage() {
  const { accounts, session, owner } = useSession();
  const { role } = useProfile();
  const online = accounts && !!session && session.provider !== "guest";
  const allowed = role === "teacher" || Boolean(owner);
  return (
    <div className="grid max-w-2xl gap-12">
      <div>
        <h1 className="text-[34px] md:text-[44px]">Your school</h1>
        <p className="mt-2 max-w-[58ch] text-ink-2">
          For teachers and school leaders. Once EduClass has checked a school, its administrator chooses which teachers belong to it. Their classes
          then show the school’s name.
        </p>
      </div>
      {!allowed ? (
        <div className="study-panel">
          <p className="font-semibold">Teacher accounts only</p>
          <p className="mt-2 text-ink-2">
            School administration is locked to teacher accounts. Your account is scoped to your {role} workspace.
          </p>
          <LinkButton className="mt-4" href="/app/together">
            Back to Together
          </LinkButton>
        </div>
      ) : online ? (
        <>
          <MySchool />
          {owner && <Desk />}
        </>
      ) : (
        <div className="study-panel">
          <p>Sign in with an account first.</p>
          <LinkButton className="mt-4" href="/app/together">
            Go to sign in
          </LinkButton>
        </div>
      )}
    </div>
  );
}

function useAct(refresh: () => Promise<void>) {
  const [busy, wait] = useState(false);
  const [problem, warn] = useState("");
  const act: Act = async (action, body = {}) => {
    wait(true);
    warn("");
    try {
      await call(action, body);
      await refresh();
      return true;
    } catch (err) {
      warn(problemText(err));
      return false;
    } finally {
      wait(false);
    }
  };
  return { act, busy, problem };
}

function MySchool() {
  const { name } = useProfile();
  // The server answers with nothing for someone who has no school, so "nothing" is wrapped to tell it from "not loaded".
  const live = useLive<Mine | null>("mySchool", {}, 30_000);
  const [asked, ask] = useState(false);
  const [copied, setCopied] = useState(false);
  const { act, busy, problem } = useAct(live.refresh);
  if (!live.data && !live.loaded) return live.problem ? <Problem text={live.problem} onRetry={() => void live.refresh()} /> : <Thinking label="Finding your school" />;
  const school = live.data;
  const send: Act = async (action, body) => {
    // Your colleagues need to see a name, so make sure the server has it.
    await call("hello", { name }).catch(() => {});
    return act(action, body);
  };

  if (!school)
    return (
      <section className="grid gap-8">
        {problem && !asked && <Problem text={problem} />}
        <JoinForm busy={busy} act={send} />
        <div className="border-t border-line pt-8">
          <h2 className="text-[24px]">Run a school?</h2>
          <p className="mt-1 mb-4 max-w-[56ch] text-ink-2">
            Ask us to set it up. We contact the school ourselves before anything is switched on.
          </p>
          <Button look="soft" onClick={() => ask(true)}>
            Set up a school
          </Button>
        </div>
        <Sheet open={asked} onClose={() => ask(false)} title="Set up a school">
          {problem && <Problem text={problem} className="mb-4" />}
          <AskForm busy={busy} act={async (a, b) => (await send(a, b)) && (ask(false), true)} />
        </Sheet>
      </section>
    );

  const waiting = school.staff.filter((s) => !s.approved);
  const teachers = school.staff.filter((s) => s.approved);
  const good = school.state === "verified" && school.approved;
  return (
    <section className="grid gap-8">
      {problem && <Problem text={problem} />}
      <div className="academic-hero">
        <School className="size-10" />
        <h2 className="mt-3 text-[26px] wrap-anywhere">{school.name}</h2>
        {school.region && <p>{school.region}</p>}
        <p className="mt-4 flex items-start gap-2 font-medium">
          {good && <Check className="mt-0.5 size-5 shrink-0" />}
          {school.state === "waiting"
            ? "We are checking this with the school. You can keep using EduClass while you wait."
            : school.state === "declined"
              ? "We could not confirm this with the school. Remove the request below, then try again with other contact details."
              : school.approved
                ? school.head
                  ? "Checked by EduClass. You are an administrator."
                  : "Checked by EduClass. You are one of its teachers."
                : "Waiting for your school’s administrator to approve you."}
        </p>
      </div>

      {school.code && (
        <>
          <div>
            <h3 className="text-[20px]">Staff code</h3>
            <p className="mt-1 mb-3 text-ink-2">Give this to your teachers only. You still approve each one yourself.</p>
            <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-wash p-4 pl-5">
              <p className="min-w-0 flex-1 font-display text-[22px] font-semibold tracking-wide select-all">{school.code}</p>
              <Button
                look="soft"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(school.code)
                    .then(() => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    })
                    .catch(() => {});
                }}
              >
                {copied ? "Copied" : "Copy code"}
              </Button>
            </div>
            <Button
              look="plain"
              className="mt-1 -ml-5"
              disabled={busy}
              onClick={() => confirm("Replace the staff code? The old one stops working.") && void act("newStaffCode", { school: school.id })}
            >
              Replace code
            </Button>
          </div>
          {waiting.length > 0 && (
            <div>
              <h3 className="text-[20px]">Asking to join</h3>
              <ul className="mt-3 grid gap-2">
                {waiting.map((s) => (
                  <li key={s.uid} className="flex flex-wrap items-center gap-3 rounded-3xl bg-gold-wash p-3">
                    <Face code={s.avatar} seed={s.uid} />
                    <b className="min-w-28 flex-1 wrap-anywhere">{s.name}</b>
                    <Button look="soft" disabled={busy} onClick={() => void act("answerStaff", { school: school.id, person: s.uid, answer: "remove" })}>
                      Not one of ours
                    </Button>
                    <Button disabled={busy} onClick={() => void act("answerStaff", { school: school.id, person: s.uid, answer: "yes" })}>
                      Approve
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <h3 className="text-[20px]">
              {teachers.length} {teachers.length === 1 ? "teacher" : "teachers"}
            </h3>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {teachers.map((s) => (
                <li key={s.uid} className="flex flex-wrap items-center gap-3 py-2">
                  <Face code={s.avatar} seed={s.uid} />
                  <span className="min-w-28 flex-1 wrap-anywhere">
                    <b className="block">
                      {s.name}
                      {s.me && " (you)"}
                    </b>
                    <span className="text-[15px] text-ink-2">{s.head ? "Administrator" : "Teacher"}</span>
                  </span>
                  {!s.me && (
                    <>
                      {!s.head && (
                        <Button
                          look="plain"
                          disabled={busy}
                          onClick={() => confirm(`Make ${s.name} an administrator? They can approve and remove teachers.`) && void act("answerStaff", { school: school.id, person: s.uid, answer: "head" })}
                        >
                          Make administrator
                        </Button>
                      )}
                      <Button
                        look="plain"
                        disabled={busy}
                        onClick={() => confirm(`Remove ${s.name} from ${school.name}?`) && void act("answerStaff", { school: school.id, person: s.uid, answer: "remove" })}
                      >
                        Remove
                      </Button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      <div>
        <Button
          look="plain"
          className="-ml-5"
          disabled={busy}
          onClick={() => confirm(school.state === "verified" ? `Leave ${school.name}? Your classes will no longer show its name.` : "Remove this request?") && void act("leaveSchool")}
        >
          {school.state === "verified" ? "Leave this school" : "Remove this request"}
        </Button>
      </div>
    </section>
  );
}

function JoinForm({ busy, act }: { busy: boolean; act: Act }) {
  const [code, set] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void act("joinSchool", { code });
      }}
    >
      <h2 className="text-[24px]">Teach at a school?</h2>
      <p className="mt-1 mb-4 text-ink-2">Ask your administrator for the staff code. They approve you after you use it.</p>
      <div className="flex max-w-md items-end gap-2">
        <div className="min-w-0 flex-1">
          <Field label="Staff code" placeholder="S-" value={code} onChange={(e) => set(e.target.value)} maxLength={20} autoCapitalize="characters" autoComplete="off" />
        </div>
        <Button type="submit" className="min-h-13" disabled={busy || readCode(code)?.kind !== "school"}>
          Join
        </Button>
      </div>
    </form>
  );
}

function AskForm({ busy, act }: { busy: boolean; act: Act }) {
  const [name, pick] = useState(useProfile().school);
  const [post, set] = useState("");
  const [proof, write] = useState("");
  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void act("askSchool", { name, post, proof });
      }}
    >
      <div>
        <p className="mb-1.5 text-[15px] font-medium">School</p>
        <SchoolSearch value={name} onPick={pick} />
      </div>
      <Field label="Your position there" placeholder="Headmistress, assistant head, ICT coordinator" required maxLength={80} value={post} onChange={(e) => set(e.target.value)} />
      <TextArea
        label="How can we check with the school?"
        placeholder="The school’s office phone number or official email address, and a good time to call."
        required
        maxLength={500}
        value={proof}
        onChange={(e) => write(e.target.value)}
      />
      <p className="text-[15px] text-ink-2">Only the EduClass team sees this. We use it to confirm that the school knows about you.</p>
      <Button type="submit" size="lg" disabled={busy || !name || !post.trim() || !proof.trim()}>
        Send request
      </Button>
    </form>
  );
}

function Desk() {
  const { data, problem: stuck, refresh } = useLive<Request[]>("schoolDesk", {}, 60_000);
  const { act, busy, problem } = useAct(refresh);
  if (!data) return stuck ? <Problem text={stuck} /> : <Thinking label="Opening school requests" />;
  return (
    <section className="border-t border-line pt-8">
      <h2 className="text-[26px]">School requests</h2>
      <p className="mt-1 text-ink-2">Only you can see this. Phone or email the school using details you find yourself, not only the ones given here.</p>
      {problem && <Problem text={problem} className="mt-4" />}
      {!data.length && <p className="mt-4 rounded-2xl bg-wash p-4">No requests yet.</p>}
      <ul className="mt-4 grid gap-3">
        {data.map((r) => (
          <li key={r.id} className="study-panel">
            <p className="text-[15px] text-ink-2">
              {{ waiting: "Waiting for you", verified: "Checked", declined: "Turned down" }[r.state]} · {new Date(r.at).toLocaleDateString("en-GB", { dateStyle: "medium" })}
            </p>
            <h3 className="mt-1 text-[20px]">{r.name}</h3>
            <p className="text-ink-2">{r.region || "Not in our school list"}</p>
            <p className="mt-3">
              <b>{r.by}</b>, {r.post}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{r.proof}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {r.state !== "verified" && (
                <Button disabled={busy} onClick={() => confirm(`Have you confirmed this with ${r.name} yourself?`) && void act("decideSchool", { school: r.id, yes: true })}>
                  I have checked, approve
                </Button>
              )}
              {r.state !== "declined" && (
                <Button
                  look="soft"
                  disabled={busy}
                  onClick={() => confirm(r.state === "verified" ? `Take the check away from ${r.name}? Its teachers lose the label.` : `Turn down ${r.name}?`) && void act("decideSchool", { school: r.id, yes: false })}
                >
                  {r.state === "verified" ? "Take back approval" : "Turn down"}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
