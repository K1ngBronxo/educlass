"use client";
import {Username} from "@/components/connect";
import { TrialCard } from "@/components/trial-card";

import { SubjectIcon, X } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DateField } from "@/components/date-picker";
import { SubjectPicker } from "@/components/subject-picker";
import { SchoolSearch } from "@/components/onboarding/school-search";
import { TutorPage } from "@/components/onboarding/people";
import { ProfileSummary } from "@/components/learning-profile";
import { InstallSection } from "@/components/install-app";
import { Themes } from "@/components/themes";
import { Button, Choice, Field, IconButton, LinkButton, Meter, Problem, SelectField, Sheet, TextArea } from "@/components/ui";
import { carryWorkToAccount, saveProfile, useProfile, useSession } from "@/lib/session";
import { problemText } from "@/lib/problem";
import { GRADES, STYLES, TIMES } from "@/lib/about";
import { CORE, kindOf, KINDS, SCHOOL_KINDS, type SchoolKind, subjectById } from "@/lib/subjects";
import { useAll } from "@/lib/vault";

export default function YouPage() {
  const profile = useProfile();
  const { session, accounts, google, signOut } = useSession();
  const router = useRouter();
  const topics = useAll("topic");
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [problem, setProblem] = useState("");
  const [deleting, setDeleting] = useState(false);
  const guest = session?.provider === "guest";
  const synced = accounts && !guest;

  const subjects = [...new Set([...profile.subjects, ...topics.map((t) => t.subjectId)])]
    .map((id) => {
      const mine = topics.filter((t) => t.subjectId === id);
      return { id, total: mine.length, secure: mine.filter((t) => (t.mastery ?? 0) >= 0.8).length };
    })
    .sort((a, b) => b.total - a.total);

  async function leave() {
    setProblem("");
    try {
      await signOut(guest);
      router.replace("/");
    } catch {
      setLeaving(false);
      setProblem("We could not sign you out. Check your connection and try again.");
    }
  }

  return (
    <div className="grid max-w-3xl gap-14">
      <TrialCard />
      <ProfileSummary edit={()=>setEditing(true)}/>
      <section>
        <h2 className="text-[26px]">Your subjects</h2>
        <ul className="mt-4 grid gap-5">
          {subjects.map((s) => (
            <li key={s.id}>
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2.5 text-[17px] font-medium">
                  <SubjectIcon id={s.id} />
                  {subjectById(s.id).name}
                </span>
                <span className="text-[15px] text-ink-2">{s.total ? `${s.secure} of ${s.total} ${s.total === 1 ? "topic" : "topics"} secure` : "No topics yet"}</span>
              </div>
              <Meter value={s.total ? s.secure / s.total : 0} label={`${subjectById(s.id).name}, topics secure`} className="mt-2" />
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-[26px]">What your tutor remembers</h2>
        <p className="mt-1 max-w-[56ch] text-ink-2">
          Your tutor uses these to teach you better. Remove anything that is wrong.
        </p>
        {profile.struggles && (
          <p className="mt-4 rounded-2xl bg-wash px-5 py-4">
            <span className="block text-[15px] text-ink-2">You said this is hardest</span>
            {profile.struggles}
          </p>
        )}
        {profile.notes.length > 0 ? (
          <ul className="mt-2 divide-y divide-line">
            {profile.notes.map((n) => (
              <li key={n.id} className="flex items-center gap-3 py-2">
                <p className="min-w-0 flex-1">{n.text}</p>
                <IconButton label={`Forget: ${n.text}`} onClick={() => saveProfile({ notes: profile.notes.filter((x) => x.id !== n.id) })}>
                  <X className="size-4" />
                </IconButton>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-ink-2">Nothing from lessons yet. This fills in as you learn.</p>
        )}
      </section>

      <section>
        <h2 className="text-[26px]">Your tutor</h2>
        <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Your tutor">
          {STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={profile.style === s.id}
              onClick={() => saveProfile({ style: s.id })}
              className={`press grid content-start justify-items-center rounded-3xl border px-3 pt-5 pb-4 text-center ${profile.style === s.id ? "border-ink ring-1 ring-ink" : "border-line text-ink-2 hover:bg-wash"}`}
            >
              <span className="block w-16 md:w-20">
                <TutorPage who={s.id} />
              </span>
              <span className="mt-3 font-display text-[20px] font-semibold">{s.name}</span>
              <span className="text-[14px] leading-snug">{s.line}</span>
            </button>
          ))}
        </div>
      </section>

      <Themes/>

      <InstallSection />

      <section>
        <h2 className="text-[26px]">Your account</h2><Username/>
        <p className="mt-1 mb-5 max-w-[56ch] text-ink-2">
          {guest
            ? "You are using EduClass without an account. Your work is on this device only."
            : synced
              ? `Signed in as ${session?.email}. Your work is saved to your account.`
              : `Signed in as ${session?.email}. Your work is on this device only.`}
        </p>
        {problem && <Problem text={problem} className="mb-4" />}
        <div className="flex flex-wrap gap-2">
          {guest && (google || accounts) && (
            <LinkButton href="/auth" onClick={carryWorkToAccount}>
              Save my work to an account
            </LinkButton>
          )}
          <Button look="soft" onClick={() => setLeaving(true)}>
            {guest ? "Delete my work and leave" : "Sign out"}
          </Button>
          {synced && (
            <Button look="plain" onClick={() => setDeleting(true)}>
              Delete my account
            </Button>
          )}
        </div>
      </section>

      <Sheet open={leaving} onClose={() => setLeaving(false)} title={guest ? "Delete everything?" : "Sign out?"}>
        <p className="mb-6 text-ink-2">
          {guest
            ? "Your notes, lessons and progress will be removed from this device. There is no copy anywhere else."
            : synced
              ? "Your work will be here when you sign back in."
              : "Your work stays on this device and opens again when you sign back in here."}
        </p>
        <div className="flex gap-2">
          <Button onClick={() => void leave()}>{guest ? "Delete and leave" : "Sign out"}</Button>
          <Button look="soft" onClick={() => setLeaving(false)}>
            Stay
          </Button>
        </div>
      </Sheet>

      <Sheet open={deleting} onClose={() => setDeleting(false)} title="Delete your account?">
        <DeleteAccount />
      </Sheet>

      <Sheet open={editing} onClose={() => setEditing(false)} title="Your details">
        <EditDetails onDone={() => setEditing(false)} />
      </Sheet>
    </div>
  );
}

function DeleteAccount() {
  const { session, deleteAccount } = useSession();
  const router = useRouter();
  const [password, type] = useState("");
  const [sure, agree] = useState(false);
  const [busy, wait] = useState(false);
  const [problem, warn] = useState("");
  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        wait(true);
        warn("");
        try {
          await deleteAccount(password);
          router.replace("/");
        } catch (err) {
          warn(problemText(err));
          wait(false);
        }
      }}
    >
      <p className="text-ink-2">
        This removes your notes, files, lessons, progress, marks, messages and friends from EduClass. Classes you teach become study groups run by
        someone else in them. It cannot be undone.
      </p>
      {session?.provider === "email" && (
        <Field label="Your password" type="password" autoComplete="current-password" required value={password} onChange={(e) => type(e.target.value)} />
      )}
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" className="size-5 accent-ink" checked={sure} onChange={(e) => agree(e.target.checked)} /> I want to delete everything
      </label>
      {problem && <Problem text={problem} />}
      <Button type="submit" size="lg" disabled={busy || !sure || (session?.provider === "email" && !password)}>
        {busy ? "Deleting" : "Delete my account"}
      </Button>
    </form>
  );
}

function EditDetails({ onDone }: { onDone: () => void }) {
  const [p, setP] = useState(useProfile());
  const [picked, setPicked] = useState<SchoolKind | null>(null);
  const kind = picked ?? kindOf(p);
  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const { name, school, form, programme, subjects, examDate, minutesPerDay, struggles, goal, studyTime } = p;
        saveProfile({ name: name.trim(), school: school.trim(), form, programme, subjects, examDate, minutesPerDay, struggles: struggles.trim(), goal, studyTime });
        onDone();
      }}
    >
      <Field label="Name" required maxLength={60} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
      <div>
        <p className="mb-1.5 text-[15px] font-medium">School</p>
        <SchoolSearch value={p.school} onPick={(school) => setP({ ...p, school })} />
      </div>
      <div className="grid grid-cols-[3fr_2fr] gap-3">
        <SelectField
          label="Type of school"
          value={kind}
          onChange={(e) => {
            setPicked(e.target.value as SchoolKind);
            setP({ ...p, form: "", programme: "", subjects: p.subjects.filter((id) => CORE.includes(id)) });
          }}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {SCHOOL_KINDS[k].name}
            </option>
          ))}
        </SelectField>
        <SelectField label={kind === "institute" ? "Year" : "Form"} value={p.form} onChange={(e) => setP({ ...p, form: e.target.value })}>
          <option value="">Not set</option>
          {SCHOOL_KINDS[kind].forms.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </SelectField>
      </div>
      <SelectField label="Programme" value={p.programme} onChange={(e) => setP({ ...p, programme: e.target.value })}>
        <option value="">Not set</option>
        {SCHOOL_KINDS[kind].programmes.map((x) => (
          <option key={x.name}>{x.name}</option>
        ))}
      </SelectField>
      <DateField label="Exam date" value={p.examDate} onChange={(examDate) => setP({ ...p, examDate })} />
      <div className="grid grid-cols-2 gap-3">
        <SelectField label="Aiming for" value={p.goal} onChange={(e) => setP({ ...p, goal: e.target.value })}>
          <option value="">Not set</option>
          {[...GRADES].reverse().map((g) => (
            <option key={g.id}>{g.id}</option>
          ))}
        </SelectField>
        <SelectField label="Best time" value={p.studyTime} onChange={(e) => setP({ ...p, studyTime: e.target.value as typeof p.studyTime })}>
          <option value="">Not set</option>
          {TIMES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </SelectField>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-[15px] font-medium">Minutes a day</legend>
        <div className="grid grid-cols-4 gap-2">
          {[15, 30, 45, 60].map((m) => (
            <Choice key={m} on={p.minutesPerDay === m} onClick={() => setP({ ...p, minutesPerDay: m })}>
              {m}
            </Choice>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 text-[15px] font-medium">Subjects</legend>
        <SubjectPicker programme={p.programme} value={p.subjects} onChange={(subjects) => setP({ ...p, subjects })} />
      </fieldset>
      <TextArea label="What you find hardest" maxLength={800} value={p.struggles} onChange={(e) => setP({ ...p, struggles: e.target.value })} />
      <Button type="submit" size="lg" disabled={!p.name.trim() || !p.subjects.length}>
        Save
      </Button>
    </form>
  );
}
