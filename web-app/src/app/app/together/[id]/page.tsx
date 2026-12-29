"use client";

import dynamic from "next/dynamic";
const Room=dynamic(()=>import("@/components/room"));
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { Classwork } from "@/components/classwork";
import { StudyBoard } from "@/components/study-board";
import { ClassList } from "@/components/class-list";
import { ArrowLeft, Group as GroupIcon, MoreHorizontal, Plus, Send } from "@/components/icons";
import { Face } from "@/components/face";
import { Invite } from "@/components/invite";
import { Segments } from "@/components/segments";
import { Button, Choice, Field, IconButton, LinkButton, Problem, SelectField, Sheet, Thinking } from "@/components/ui";
import { useProfile, useSession } from "@/lib/session";
import { subjectById, offeredSubjects } from "@/lib/subjects";
import { call, useLive, type Group } from "@/lib/together";
import { problemText } from "@/lib/tutor";

type View = "room" | "work" | "board" | "chat" | "classes" | "people";

export default function GroupPage() {
  const {session}=useSession();
  const { id } = useParams<{ id: string }>();
  const { data, problem, refresh } = useLive<Group>("group", { group: id }, 3500);
  const [view, setView] = useState<View>("board");
  useLayoutEffect(() => {
    const params=new URLSearchParams(location.search);
    setView(params.has("room")?"room":params.has("invite")?"people":params.has("work")?"work":"board");
  }, [id]);

  if (!data || problem || data.id !== id) {
    return (
      <div className="grid min-h-dvh place-items-center p-6">
        {problem ? (
          <div className="text-center">
            <h1 className="mb-5 text-[26px]">{problem}</h1>
            <LinkButton href="/app/together">Back to your groups</LinkButton>
          </div>
        ) : (
          <Thinking label="Opening the group" />
        )}
      </div>
    );
  }
  return (
    <div className="mx-auto flex h-dvh max-w-2xl flex-col">
      <header className="shrink-0 px-3 pt-2 pb-3">
        <div className="flex items-center gap-1">
          <Link
            href={data.parent ? `/app/together/${data.parent.id}` : "/app/together"}
            aria-label={data.parent ? `Back to ${data.parent.name}` : "Back to your groups"}
            className="press grid size-11 shrink-0 place-items-center rounded-full hover:bg-wash"
          >
            <ArrowLeft className="size-6" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[20px]">{data.name}</h1>
            {data.subjectId && (
              <p className="truncate text-sm text-ink-2">
                {subjectById(data.subjectId).name}
                {data.teacher && " · Teacher " + data.members.find((m) => m.uid === data.teacher)?.name}
                {data.teacher && (data.school ? " · " + data.school : " · School not checked")}
              </p>
            )}
            {data.parent && <p className="truncate text-[14px] text-ink-2">In {data.parent.name}</p>}
          </div>
          {data.teacher && <Button look={view==="work"?"solid":"soft"} aria-pressed={view==="work"} onClick={()=>setView("work")}>{data.teacher===session?.uid?"Dashboard":"Classwork"}</Button>}
        </div>
        <Segments
          label="Group"
          value={view}
          onChange={setView}
          className="mx-auto mt-3 [&_button]:px-1"
          options={[
            { id: "board", name: "Board" },{id:"room",name:"Room"},
            { id: "chat", name: "Chat" },
            { id: "classes", name: data.classes.some((c) => c.live) ? "Live" : "Classes" },
            { id: "people", name: "People" },
          ]}
        />
      </header>
      {view==="room"&&<Room key={id} group={data}/>}
      {data.teacher && view==="work" && <Classwork key={id} group={data}/>}
      {(view === "board" || (view==="work" && !data.teacher)) && <StudyBoard key={id} group={data} />}
      {view === "chat" && <Chat group={data} refresh={refresh} />}
      {view === "classes" && <Classes group={data} refresh={refresh} />}
      {view === "people" && <People group={data} refresh={refresh} />}
    </div>
  );
}

function Chat({ group, refresh }: { group: Group; refresh: () => Promise<void> }) {
  const { session } = useSession();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [open, setOpen] = useState<Group["messages"][number] | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const last = group.messages.at(-1)?.id;
  // New messages pull the view down only for someone already reading the newest ones.
  useLayoutEffect(() => {
    if (atEnd.current && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [last]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setProblem("");
    try {
      await call("say", { group: group.id, text });
      setText("");
      atEnd.current = true;
      await refresh();
    } catch (err) {
      setProblem(problemText(err));
    }
    setBusy(false);
  }
  async function drop() {
    if (!open) return;
    try {
      await call("dropMessage", { message: open.id });
      setOpen(null);
      await refresh();
    } catch (err) {
      setProblem(problemText(err));
      setOpen(null);
    }
  }
  const canRemove = open && (open.uid === session?.uid || group.admin);

  return (
    <>
      <div
        ref={box}
        role="log"
        aria-label="Messages"
        tabIndex={0}
        onScroll={(e) => {
          const b = e.currentTarget;
          atEnd.current = b.scrollHeight - b.scrollTop - b.clientHeight < 60;
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-3"
      >
        {!group.messages.length && <p className="pt-6 text-center text-ink-2">Say hello, or ask the first question.</p>}
        <ul className="grid gap-1.5">
          {group.messages.map((m, i) => {
            const mine = m.uid === session?.uid;
            const first = group.messages[i - 1]?.uid !== m.uid;
            return (
              <li key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"} ${first && i ? "mt-3" : ""}`}>
                {first && !mine && <span className="mb-1 ml-1 text-[14px] font-medium text-ink-2">{m.name}</span>}
                <button
                  type="button"
                  onClick={() => setOpen(m)}
                  className={`max-w-[82%] rounded-[22px] px-4 py-2.5 text-left text-[16px] whitespace-pre-wrap wrap-anywhere ${mine ? "rounded-br-md bg-ink text-bg" : "rounded-bl-md bg-wash"}`}
                >
                  {m.text}
                </button>
                {m.reported && <span className="mt-1 text-[14px] font-medium text-no">Someone reported this. Tap it to remove it.</span>}
              </li>
            );
          })}
        </ul>
      </div>
      <form onSubmit={(e) => void send(e)} className="safe-bottom shrink-0 px-4 pt-2">
        {problem && <Problem text={problem} className="mb-2" />}
        <div className="flex items-center gap-2 rounded-full border border-edge p-1.5 pl-5 focus-within:border-ink">
          <input
            aria-label="Message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            autoComplete="off"
            placeholder={`Message ${group.name}`}
            className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-ink-3"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={!text.trim() || busy}
            className="press grid size-11 shrink-0 place-items-center rounded-full bg-ink text-bg disabled:bg-wash disabled:text-ink-3"
          >
            <Send className="size-5" />
          </button>
        </div>
      </form>
      <Sheet open={open !== null} onClose={() => setOpen(null)} title={canRemove ? "Remove this message?" : "Report this message?"}>
        <p className="mb-5 line-clamp-4 rounded-2xl bg-wash px-4 py-3 wrap-anywhere">{open?.text}</p>
        <p className="mb-6 text-ink-2">
          {canRemove
            ? "It goes for everyone in the group."
            : "It goes from your chat, and the group's admins are asked to look at it. They do not see who reported it."}
        </p>
        <div className="flex gap-2">
          <Button onClick={() => void drop()}>{canRemove ? "Remove" : "Report"}</Button>
          <Button look="soft" onClick={() => setOpen(null)}>
            Leave it
          </Button>
        </div>
      </Sheet>
    </>
  );
}

function Classes({ group, refresh }: { group: Group; refresh: () => Promise<void> }) {
  const [making, setMaking] = useState(false);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3 pb-10">
      {group.classes.length ? (
        <ClassList classes={group.classes} admin={group.admin} onChange={() => void refresh()} />
      ) : (
        <p className="pt-6 text-center text-ink-2">
          {group.admin ? "Set a time and everyone in the group will see it." : "No classes yet. They show here when an admin sets one."}
        </p>
      )}
      {group.admin && (
        <Button size="lg" className="mt-5 w-full" onClick={() => setMaking(true)}>
          <Plus className="size-5" /> Set a class
        </Button>
      )}
      <Sheet open={making} onClose={() => setMaking(false)} title="Set a class">
        <NewClass
          initialSubject={group.subjectId}
          group={group.id}
          onDone={() => {
            setMaking(false);
            void refresh();
          }}
        />
      </Sheet>
    </div>
  );
}

function NewClass({ group, initialSubject, onDone }: { group: string; initialSubject: string; onDone: () => void }) {
  const subjects = offeredSubjects(useProfile());
  const [subjectId, setSubject] = useState(subjects.some((s) => s.id === initialSubject) ? initialSubject : subjects[0].id);
  const [title, setTitle] = useState("");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function make(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      await call("makeClass", { group, subjectId, title, link, at: new Date(`${day}T${time}`).getTime() });
      onDone();
    } catch (err) {
      setProblem(problemText(err));
      setBusy(false);
    }
  }
  return (
    <form onSubmit={(e) => void make(e)} className="grid gap-4">
      <Field
        label="What is it about?"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Balancing equations"
        maxLength={80}
      />
      <SelectField label="Subject" value={subjectId} onChange={(e) => setSubject(e.target.value)}>
        {subjects.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </SelectField>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Day" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        <Field label="Time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </div>
      <div>
        <Field
          label="Class link"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="meet.google.com/..."
          inputMode="url"
          autoCapitalize="none"
          maxLength={400}
        />
        <p className="mt-2 text-[15px] text-ink-2">
          From Google Meet, Zoom or Microsoft Teams. Students only see it once you start the class.
        </p>
      </div>
      {problem && <Problem text={problem} />}
      <Button type="submit" size="lg" disabled={busy || !title.trim() || !day || !time || !link.trim()}>
        Set the class
      </Button>
    </form>
  );
}

function People({ group, refresh }: { group: Group; refresh: () => Promise<void> }) {
  const router = useRouter();
  const { session } = useSession();
  const [open, setOpen] = useState<Group["members"][number] | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [making, setMaking] = useState(false);
  const [problem, setProblem] = useState("");

  async function act(action: string, person: string) {
    setProblem("");
    try {
      await call(action, { group: group.id, person });
      setOpen(null);
      if (action === "leave" && person === session?.uid) return router.replace("/app/together");
      await refresh();
    } catch (err) {
      setOpen(null);
      setLeaving(false);
      setProblem(problemText(err));
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3 pb-10">
      {problem && <Problem text={problem} className="mb-4" />}
      {group.code && (
        <>
          <h2 className="mb-2 text-xl">{group.teacher ? "Class" : "Group"} invite code</h2>
          <Invite code={group.code} text={`Join ${group.name} on EduClass.`} />
          <p className="mt-2 text-sm text-ink-2">
            Anyone with this code can join. Share privately with students and parents. Replacing the code expires all old links.
          </p>
          <Button
            look="plain"
            onClick={() => {
              if (confirm("Replace this code and expire existing invite links?")) void act("rotateCode", "");
            }}
          >
            Replace code
          </Button>
        </>
      )}

      {!group.parent && (group.admin || group.subs.length > 0) && (
        <section className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[20px]">Sub-groups</h2>
            {group.admin && (
              <Button look="soft" onClick={() => setMaking(true)}>
                <Plus className="size-5" /> New
              </Button>
            )}
          </div>
          {group.subs.length ? (
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {group.subs.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/app/together/${s.id}`}
                    className="flex min-h-15 items-center gap-3 font-medium underline-offset-4 hover:underline"
                  >
                    <GroupIcon className="size-6" /> {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-ink-2">Smaller groups for a few of these people. You choose who is in each one.</p>
          )}
        </section>
      )}

      <section className="mt-8">
        {group.teacher && (
          <p className="mb-4 rounded-2xl bg-wash px-4 py-3 text-[15px]">
            {group.school
              ? `The teacher belongs to ${group.school}. EduClass checked the school, and the school approved the teacher.`
              : "No school has confirmed this teacher on EduClass yet. Join only if you know them."}
          </p>
        )}
        <h2 className="text-[20px]">
          {group.members.length} {group.members.length === 1 ? "person" : "people"}
        </h2>
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {group.members.map((m) => (
            <li key={m.uid} className="flex min-h-15 items-center gap-3">
              <Face code={m.avatar} seed={m.uid} />
              <span className="min-w-0 flex-1 truncate text-[17px] font-medium">
                {m.name}
                {m.uid === session?.uid && " (you)"}
              </span>
              <span className="text-sm text-ink-2">
                {m.uid === group.teacher ? "Teacher" : m.admin ? "Admin" : m.parentRole ? "Parent" : group.teacher ? "Student" : "Member"}
              </span>
              {group.admin && m.uid !== session?.uid && m.uid !== group.teacher && (
                <IconButton label={`Change ${m.name}`} onClick={() => setOpen(m)}>
                  <MoreHorizontal className="size-6" />
                </IconButton>
              )}
            </li>
          ))}
        </ul>
      </section>

      {group.others.length > 0 && (
        <section className="mt-8">
          <h2 className="text-[20px]">Add from {group.parent?.name}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {group.others.map((p) => (
              <Button key={p.uid} look="soft" onClick={() => void act("putInSubgroup", p.uid)}>
                <Plus className="size-4" /> {p.name}
              </Button>
            ))}
          </div>
        </section>
      )}

      <Button look="plain" className="mt-8 -ml-5" onClick={() => setLeaving(true)}>
        Leave this group
      </Button>

      <Sheet open={open !== null} onClose={() => setOpen(null)} title={open?.name ?? ""}>
        <p className="mb-6 text-ink-2">
          Admins can set classes, remove messages and choose who is here.
          {!group.parent && " Removing someone also changes the invite code."}
        </p>
        <div className="flex flex-wrap gap-2">
          {!open?.admin && (
            <Button look="soft" onClick={() => open && void act("makeAdmin", open.uid)}>
              Make admin
            </Button>
          )}
          <Button onClick={() => open && void act("leave", open.uid)}>Remove from group</Button>
        </div>
      </Sheet>
      <Sheet open={leaving} onClose={() => setLeaving(false)} title={`Leave ${group.name}?`}>
        <p className="mb-6 text-ink-2">
          {group.members.length === 1
            ? "You are the last one here, so the group and its messages will be deleted."
            : group.teacher === session?.uid
              ? "This class will become a study group. If there is no other admin, the longest-standing member will take over."
              : "You will need a new invite to come back."}
        </p>
        <div className="flex gap-2">
          <Button onClick={() => session && void act("leave", session.uid)}>Leave</Button>
          <Button look="soft" onClick={() => setLeaving(false)}>
            Stay
          </Button>
        </div>
      </Sheet>
      <Sheet open={making} onClose={() => setMaking(false)} title="New sub-group">
        <NewSubgroup group={group} />
      </Sheet>
    </div>
  );
}

function NewSubgroup({ group }: { group: Group }) {
  const router = useRouter();
  const { session } = useSession();
  const [title, setTitle] = useState("");
  const [people, setPeople] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function make(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      router.push(`/app/together/${await call<string>("makeGroup", { title, parent: group.id, people })}`);
    } catch (err) {
      setProblem(problemText(err));
      setBusy(false);
    }
  }
  const others = group.members.filter((m) => m.uid !== session?.uid);
  return (
    <form onSubmit={(e) => void make(e)} className="grid gap-5">
      <Field label="Name" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Organic chemistry" maxLength={50} />
      {others.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-[15px] font-medium">Who is in it?</legend>
          <div className="flex flex-wrap gap-2">
            {others.map((m) => (
              <Choice
                key={m.uid}
                on={people.includes(m.uid)}
                onClick={() => setPeople((p) => (p.includes(m.uid) ? p.filter((x) => x !== m.uid) : [...p, m.uid]))}
              >
                {m.name}
              </Choice>
            ))}
          </div>
        </fieldset>
      )}
      {problem && <Problem text={problem} />}
      <Button type="submit" size="lg" disabled={busy || !title.trim()}>
        Make the sub-group
      </Button>
    </form>
  );
}
