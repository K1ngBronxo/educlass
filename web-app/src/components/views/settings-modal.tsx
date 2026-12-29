"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, LogOut, ShieldCheck } from "lucide-react";
import { GlassButton, GlassModal } from "@/components/glass-ui";
import { SHS_FORMS, SHS_PROGRAMMES, SHS_SCHOOLS, SUBJECTS } from "@/data/curriculum";
import { useEduClass } from "@/lib/educlass-store";

const AVATAR_SWATCHES = ["#B44722", "#2D5947", "#334B69", "#9C6E1D", "#633D58", "#1C1B19"];

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const {
    currentUser,
    currentPrefs,
    convexConnected,
    completeOnboarding,
    updateGeminiKey,
    signOut,
  } = useEduClass();

  const [displayName, setDisplayName] = useState("");
  const [school, setSchool] = useState("");
  const [formLevel, setFormLevel] = useState("SHS 3");
  const [programme, setProgramme] = useState("General Science");
  const [focusSubjects, setFocusSubjects] = useState<string[]>([]);
  const [avatarColor, setAvatarColor] = useState("#B44722");
  const [bio, setBio] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!currentUser || !open) return;
    setDisplayName(currentUser.displayName);
    setSchool(currentUser.school);
    setFormLevel(currentUser.formLevel);
    setProgramme(currentUser.programme);
    setFocusSubjects(currentUser.focusSubjects);
    setAvatarColor(currentUser.avatarColor);
    setBio(currentUser.bio);
    setGeminiKey(currentPrefs.personalGeminiKey);
  }, [currentUser, currentPrefs.personalGeminiKey, open]);

  if (!currentUser) return null;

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
    updateGeminiKey(geminiKey);
    onClose();
  }

  function copyUid() {
    navigator.clipboard?.writeText(currentUser!.uid);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title="Account & profile"
      subtitle="Customize your student identity, subjects, and AI preferences."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="p-3.5 rounded-[14px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-[#7D776F]">Unique student UID</p>
            <p className="font-mono-num text-[13px] text-[#1C1B19]">{currentUser.uid}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] bg-[#E7EFEA] text-[#2D5947] text-[11px] font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              {convexConnected ? "Convex Cloud live" : "Local UID session"}
            </span>
            <button
              type="button"
              onClick={copyUid}
              className="p-2 rounded-[8px] bg-[#FDFCF9] border border-[#1C1B19]/[0.1] cursor-pointer"
              title="Copy UID"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#2D5947]" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Display name</label>
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Avatar pigment</label>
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

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Senior High School</label>
            <input
              list="shs-schools-list"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
            <datalist id="shs-schools-list">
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
          <label className="block text-[12px] font-medium text-[#57534E] mb-1.5">Focus subjects</label>
          <div className="flex flex-wrap gap-1.5">
            {SUBJECTS.map((s) => {
              const active = focusSubjects.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSubject(s.id)}
                  className={`px-2.5 py-1 rounded-[8px] text-[12px] font-medium cursor-pointer border ${
                    active
                      ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                      : "bg-[#FDFCF9] text-[#57534E] border-[#1C1B19]/[0.12]"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-[#57534E] mb-1">
            Personal Gemini API key (optional override for gemini-helium)
          </label>
          <input
            type="password"
            value={geminiKey}
            onChange={(e) => setGeminiKey(e.target.value)}
            placeholder="AIza... (optional if server GEMINI_API_KEY is set)"
            className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
          />
        </div>

        <div className="pt-2 flex items-center justify-between gap-3 border-t border-[#1C1B19]/[0.08]">
          <GlassButton
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              signOut();
              onClose();
              router.push("/");
            }}
          >
            <LogOut className="w-4 h-4 text-[#B33629]" />
            <span className="text-[#B33629]">Sign out</span>
          </GlassButton>
          <GlassButton variant="tinted" type="submit">
            Save changes
          </GlassButton>
        </div>
      </form>
    </GlassModal>
  );
}
