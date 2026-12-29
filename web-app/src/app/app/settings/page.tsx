"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, LogOut, Sparkles } from "lucide-react";
import { GlassButton } from "@/components/glass-ui";
import { SHS_FORMS, SHS_PROGRAMMES, SHS_SCHOOLS, SUBJECTS } from "@/data/curriculum";
import { useEduClass } from "@/lib/educlass-store";

const AVATAR_SWATCHES = ["#B44722", "#2D5947", "#334B69", "#9C6E1D", "#633D58", "#1C1B19"];

export default function SettingsPage() {
  const router = useRouter();
  const {
    currentUser,
    creditsRemaining,
    creditsTotal,
    creditsPlan,
    completeOnboarding,
    signOut,
  } = useEduClass();

  const [displayName, setDisplayName] = useState("");
  const [school, setSchool] = useState("");
  const [formLevel, setFormLevel] = useState("SHS 3");
  const [programme, setProgramme] = useState("General Science");
  const [focusSubjects, setFocusSubjects] = useState<string[]>([]);
  const [avatarColor, setAvatarColor] = useState("#B44722");
  const [bio, setBio] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    setDisplayName(currentUser.displayName);
    setSchool(currentUser.school);
    setFormLevel(currentUser.formLevel);
    setProgramme(currentUser.programme);
    setFocusSubjects(currentUser.focusSubjects);
    setAvatarColor(currentUser.avatarColor);
    setBio(currentUser.bio);
  }, [currentUser]);

  if (!currentUser) return null;

  const pct = creditsTotal > 0 ? Math.max(0, Math.min(100, Math.round((creditsRemaining / creditsTotal) * 100))) : 0;

  function toggleSubject(id: string) {
    setFocusSubjects((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((s) => s !== id) : prev) : [...prev, id],
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    completeOnboarding({
      displayName,
      school,
      formLevel,
      programme,
      focusSubjects,
      avatarColor,
      bio,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-medium leading-tight">Settings & Credits</h1>
        <p className="text-[13.5px] text-[#57534E] mt-1">
          Manage your student profile, subjects, and AI study credit balance.
        </p>
      </div>

      {/* Study Credits Card */}
      <section className="paper-card rounded-[18px] p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[10px] bg-[#E7EFEA] text-[#2D5947] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[14.5px] font-semibold text-[#1C1B19]">Study Credits</h2>
              <p className="text-[12px] text-[#57534E]">{creditsPlan}</p>
            </div>
          </div>
          <div className="text-right">
            <span className="font-mono-num text-[20px] font-medium text-[#1C1B19]">
              {creditsRemaining}
            </span>
            <span className="font-mono-num text-[12.5px] text-[#7D776F]"> / {creditsTotal} left</span>
          </div>
        </div>

        <div className="h-2 rounded-full bg-[#EEE9DF] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#2D5947] transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <p className="text-[12px] text-[#7D776F]">
          Each AI Studio question, study guide, or flashcard deck uses 1 credit. Top-up credit packs
          will be available soon.
        </p>
      </section>

      {/* Profile Settings Form */}
      <form onSubmit={handleSave} className="paper-card rounded-[18px] p-5 space-y-4">
        <h2 className="text-[14.5px] font-semibold text-[#1C1B19]">Student Profile</h2>

        <div className="grid sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Display name</label>
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px] focus:outline-none focus:border-[#B44722]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Avatar color</label>
            <div className="flex items-center gap-2 pt-1">
              {AVATAR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAvatarColor(hex)}
                  className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                  style={{
                    backgroundColor: hex,
                    boxShadow: avatarColor === hex ? `0 0 0 2px #FDFCF9, 0 0 0 4px ${hex}` : undefined,
                  }}
                >
                  {avatarColor === hex && <Check className="w-3.5 h-3.5 text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3.5">
          <div className="sm:col-span-2">
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Senior High School</label>
            <input
              list="shs-schools-settings"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px] focus:outline-none focus:border-[#B44722]"
            />
            <datalist id="shs-schools-settings">
              {SHS_SCHOOLS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Form</label>
            <select
              value={formLevel}
              onChange={(e) => setFormLevel(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            >
              {SHS_FORMS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Programme</label>
            <select
              value={programme}
              onChange={(e) => setProgramme(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            >
              {SHS_PROGRAMMES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Study goal</label>
            <input
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="e.g. Targeting 8As in WASSCE"
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-[#57534E] mb-1.5">Focus subjects</label>
          <div className="flex flex-wrap gap-1.5">
            {SUBJECTS.map((s) => {
              const active = focusSubjects.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSubject(s.id)}
                  className={`px-2.5 py-1 rounded-[8px] text-[12px] font-medium cursor-pointer border transition-colors ${
                    active
                      ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                      : "bg-[#FDFCF9] text-[#57534E] border-[#1C1B19]/[0.12] hover:border-[#1C1B19]/25"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between gap-3 border-t border-[#1C1B19]/[0.08]">
          <span className="text-[12px] text-[#2D5947] font-medium">
            {saved ? "Changes saved." : ""}
          </span>
          <GlassButton variant="tinted" type="submit">
            Save profile
          </GlassButton>
        </div>
      </form>

      {/* Account & Sign Out */}
      <section className="paper-card rounded-[18px] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-[#1C1B19]">{currentUser.email}</p>
          <p className="text-[12px] text-[#7D776F]">
            {currentUser.provider === "google" ? "Signed in with Google" : "Signed in with student email"}
          </p>
        </div>
        <GlassButton
          type="button"
          variant="ghost"
          size="sm"
          onClick={async () => {
            await signOut();
            router.push("/");
          }}
        >
          <LogOut className="w-4 h-4 text-[#B33629]" />
          <span className="text-[#B33629]">Sign out</span>
        </GlassButton>
      </section>
    </div>
  );
}
