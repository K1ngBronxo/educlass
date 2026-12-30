"use client";
import {Username,Direct,InviteQR} from "@/components/connect";

import Link from "next/link";
import { useEffect, useState } from "react";
import { mySubjects, offeredSubjects, subjectById } from "@/lib/subjects";
import { AccountForm } from "@/components/account-form";
import { ClassList } from "@/components/class-list";
import { CodeBox } from "@/components/code-box";
import { ArrowRight, Check, Group, MoreHorizontal, Plus, X } from "@/components/icons";
import { Face } from "@/components/face";
import { Invite } from "@/components/invite";
import { Button, Field, SelectField, IconButton, Problem, Sheet, Thinking } from "@/components/ui";
import { useProfile, useSession } from "@/lib/session";
import { call, keepInvite, takeInvite, useLive, type Home, type Person } from "@/lib/together";
import { problemText } from "@/lib/tutor";

export default function TogetherPage() {
  const { accounts, google, session } = useSession();
  const guest = session?.provider === "guest";
  return (
    <div className="max-w-3xl">
      <h1 className="text-[34px] md:text-[44px]">Together</h1>
      <p className="mt-2 text-ink-2">Your collaboration hub for study groups, questions and shared notes.</p>
      {!accounts ? (
        <div className="mt-3 max-w-xl">
          <p className="text-[18px] text-ink-2">
            Study groups, friends and live classes will be here. They are not switched on yet, so carry on with your own path for now.
          </p>
        </div>
      ) : guest ? (
        <SignIn possible={google || accounts} />
      ) : (
        <Everyone />
      )}
    </div>
  );
}

function SignIn({ possible }: { possible: boolean }) {
  // Google takes the student away from this page, so remember what they were invited to.
  useEffect(() => {
    const code = new URLSearchParams(location.search).get("code");
    if (code) keepInvite(code);
  }, []);
  return (
    <div className="mt-3 max-w-md">
      <p className="mb-7 text-[18px] text-ink-2">
        Join study groups, add friends and go to live classes. You need an account so your friends know it is you.
      </p>
      {possible && <AccountForm start="signup" onDone={() => {}} />}
    </div>
  );
}

function Everyone() {
  const profile = useProfile();
  const { role, avatar } = profile;
  const { owner } = useSession();
  const name = role === "parent" ? "Parent" : profile.name;
  const [filter, choose] = useState("");
  const [matches, showMatches] = useState(false);
  const [known, setKnown] = useState(false);
  const [start, setStart] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const { data, problem: stuck, refresh } = useLive<Home>("home", {}, 12_000, known);
  const [making, setMaking] = useState(false);
  const [person, setPerson] = useState<Person | null>(null);

  useEffect(() => {
    setStart(new URLSearchParams(location.search).get("code") ?? takeInvite());
  }, []);
  useEffect(() => {
    call("hello", { name, avatar, role, age: profile.age ?? undefined }).then(
      () => setKnown(true),
      (err) => setProblem(problemText(err)),
    );
  }, [name, avatar, role, profile.age]);

  async function friend(other: string, answer: "yes" | "remove" | "block") {
    setProblem("");
    try {
      await call("answerFriend", { other, answer });
      setPerson(null);
      await refresh();
    } catch (err) {
      setProblem(problemText(err));
    }
  }

  if (!data) {
    const text = problem || stuck;
    return (
      <div className="mt-8">
        {text ? <Problem text={text} onRetry={() => location.reload()} /> : <Thinking label="Finding your groups" />}
      </div>
    );
  }
  const main = data.groups.filter((g) => !g.parent);
  const groups = data.groups.filter((g) => !filter || g.subjectId === filter);
  const names = new Map(main.map((g) => [g.id, g.name]));

  return (
    <>
      <div className="mt-6 max-w-lg">{start !== null && <CodeBox start={start} onDone={() => void refresh()} />}</div>
      <Link className="mt-5 block rounded-2xl bg-wash p-4 font-semibold" href="/app/community">Communities & school announcements ↗</Link>
      {problem && <Problem text={problem} className="mt-5" />}

      {data.asks.length > 0 && (
        <section className="mt-10">
          <h2 className="text-[22px]">Wants to be your friend</h2>
          <ul className="mt-3 grid gap-2">
            {data.asks.map((p) => (
              <li key={p.uid} className="flex items-center gap-3 rounded-3xl bg-gold-wash p-3">
                <Face code={p.avatar} seed={p.uid} />
                <span className="min-w-0 flex-1 truncate text-[18px] font-semibold">{p.name}</span>
                <IconButton label={`Say no to ${p.name}`} onClick={() => void friend(p.uid, "remove")}>
                  <X className="size-5" />
                </IconButton>
                <Button onClick={() => void friend(p.uid, "yes")}>
                  <Check className="size-5" /> Accept
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.classes.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-[22px]">{data.classes[0].live ? "Live now" : "Your next classes"}</h2>
          <ClassList classes={data.classes.slice(0, 8)} />
        </section>
      )}

      <section className="mt-10">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[22px]">{role === "teacher" ? "My classrooms" : "Study groups"}</h2>
          <Button look="soft" onClick={() => setMaking(true)}>
            <Plus className="size-5" /> {role === "teacher" ? "Create class" : "New group"}
          </Button>
        </div>
        {data.groups.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {["", ...new Set(data.groups.map((g) => g.subjectId).filter(Boolean))].map((s) => (
              <Button key={s} aria-pressed={filter === s} look={filter === s ? "solid" : "soft"} onClick={() => choose(s)}>
                {s ? subjectById(s).name : "All"}
              </Button>
            ))}
          </div>
        )}
        {groups.length ? (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {groups.map((g) => (
              <li key={g.id}>
                <Link href={`/app/together/${g.id}${g.teacher?"?work=1":""}`} className="group flex items-center gap-4 py-4">
                  <Group className="size-7 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[18px] font-semibold underline-offset-4 group-hover:underline">{g.name}</span>
                    <span className="block text-[15px] text-ink-2">
                      {g.subjectId && subjectById(g.subjectId).name + " · "}
                      {g.teacher && (g.mine ? "You teach this · " : `Teacher ${g.teacher} · `)}
                      {g.school && `${g.school} · `}
                      {g.parent && `In ${names.get(g.parent) ?? "a group"}. `}
                      {g.members} {g.members === 1 ? "person" : "people"}
                    </span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-ink-3" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 max-w-[52ch] text-ink-2">
            Start one for your class or your study partners. You can chat and set class times in it.
          </p>
        )}
      </section>

      <section className="mt-12">
        <h2 className="text-[22px]">Friends</h2>
        <p className="mt-1 mb-4 text-ink-2">Share your code or exact username to connect. Accept only people you know.</p>{data.handle?<strong>@{data.handle}</strong>:<Username compact/>}<InviteQR code={data.code}/>
        <Button look="soft" className="mb-4" onClick={() => showMatches(true)}>
          Match subjects with friends
        </Button>
        <Sheet open={matches} onClose={() => showMatches(false)} title="Find study partners">
          <p className="mb-4 text-ink-2">
            Choose subjects to match with accepted friends. Each friend sees only the subjects you both select. Clear your choices to stop
            sharing.
          </p>
          {matches && (
            <SubjectMatches
              initial={data.subjects ?? []}
              done={() => {
                showMatches(false);
                void refresh();
              }}
            />
          )}
        </Sheet>
        <Invite code={data.code} text={`${name} wants to study with you on EduClass.`} />
        {(data.friends.length > 0 || data.waiting.length > 0) && (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {data.friends.map((p) => (
              <li key={p.uid} className="flex min-h-15 items-center gap-3 py-1">
                <Face code={p.avatar} seed={p.uid} />
                <span className="min-w-0 flex-1 truncate text-[18px] font-medium">
                  {p.name}
                  {!!p.shared?.length && (
                    <small className="block text-sm text-ink-2">{p.shared.map((s) => subjectById(s).name).join(" · ")}</small>
                  )}
                </span>
                {role==="student"&&<Direct friend={p}/>}<IconButton label={`More about ${p.name}`} onClick={() => setPerson(p)}>
                  <MoreHorizontal className="size-6" />
                </IconButton>
              </li>
            ))}
            {data.waiting.map((p) => (
              <li key={p.uid} className="flex min-h-15 items-center gap-3 py-1 text-ink-2">
                <Face code={p.avatar} seed={p.uid} />
                <span className="min-w-0 flex-1 truncate text-[18px]">{p.name}</span>
                <span className="text-[15px]">Asked</span>
                <IconButton label={`Take back your request to ${p.name}`} onClick={() => void friend(p.uid, "remove")}>
                  <X className="size-5" />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12 grid gap-2 sm:grid-cols-2">
        {[
          { href: "/app/family", title: "Family", line: role === "parent" ? "See your child’s marks" : "Let a parent follow your marks" },
          ...(role === "teacher" || owner ? [{ href: "/app/school", title: "Your school", line: "Get your classes checked" }] : []),
          { href: "/app/competitions", title: "Competition centre", line: "Weekly challenges and leaderboards" },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="press flex items-center gap-3 rounded-3xl border border-line p-5 hover:bg-wash">
            <span className="flex-1">
              <b className="block text-[18px]">{l.title}</b>
              <span className="text-[15px] text-ink-2">{l.line}</span>
            </span>
            <ArrowRight className="size-5 shrink-0" />
          </Link>
        ))}
      </section>

      <Sheet open={making} onClose={() => setMaking(false)} title={role === "teacher" ? "Create a classroom" : "New study group"}>
        <NewGroup />
      </Sheet>
      <Sheet open={person !== null} onClose={() => setPerson(null)} title={person?.name ?? ""}>
        <p className="mb-6 text-ink-2">Blocking also hides their messages in your groups and stops new requests. They are not told.</p>
        <div className="flex flex-wrap gap-2">
          <Button look="soft" onClick={() => person && void friend(person.uid, "remove")}>
            Remove friend
          </Button>
          <Button onClick={() => person && void friend(person.uid, "block")}>Block</Button>
        </div>
      </Sheet>
    </>
  );
}

function SubjectMatches({ initial, done }: { initial: string[]; done: () => void }) {
  const profile = useProfile();
  const [chosen, set] = useState(initial);
  const [problem, warn] = useState("");
  return (
    <div className="grid gap-3">
      {[...new Set([...mySubjects(profile), ...initial])].map((s) => (
        <label key={s} className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={chosen.includes(s)}
            onChange={(e) => set(e.target.checked ? [...chosen, s] : chosen.filter((id) => id !== s))}
          />
          {subjectById(s).name}
        </label>
      ))}
      {problem && <Problem text={problem} />}
      <Button onClick={() => void call("matchSubjects", { subjects: chosen }).then(done, (e) => warn(problemText(e)))}>Save choices</Button>
    </div>
  );
}

function NewGroup() {
  const profile = useProfile();
  const subjects = offeredSubjects(profile);
  const [subjectId, setSubject] = useState(subjects[0]?.id ?? "");
  const [teacher, setTeacher] = useState(profile.role === "teacher");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function make(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      location.assign(`/app/together/${await call<string>("makeGroup", { title, teacher, subjectId })}?invite=1`);
    } catch (err) {
      setProblem(problemText(err));
      setBusy(false);
    }
  }
  return (
    <form onSubmit={(e) => void make(e)} className="grid gap-4">
      <SelectField label="Subject" value={subjectId} onChange={(e) => setSubject(e.target.value)}>
        {subjects.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </SelectField>
      {profile.role === "teacher" && (
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={teacher} onChange={(e) => setTeacher(e.target.checked)} /> I teach this class
        </label>
      )}
      <p className="text-sm text-ink-2">
        Everyone who joins sees the board, chat, files and who is here. Classes show a school’s name only when the teacher has joined a school
        that EduClass has checked.
      </p>
      <Field
        label="Group or topic"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="3 Science 2 Chemistry"
        maxLength={50}
        autoFocus
      />
      {problem && <Problem text={problem} />}
      <Button type="submit" size="lg" disabled={busy || !title.trim()}>
        Create and get invite code
      </Button>
    </form>
  );
}
