"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Check, GraduationCap } from "lucide-react";
import { APPLE_EASE, GlassButton } from "@/components/glass-ui";
import { SHS_FORMS, SHS_PROGRAMMES, SHS_SCHOOLS, SUBJECTS } from "@/data/curriculum";
import { useEduClass } from "@/lib/educlass-store";

const AVATAR_SWATCHES = [
  "#B44722",
  "#2D5947",
  "#334B69",
  "#9C6E1D",
  "#633D58",
  "#1C1B19",
];

export default function OnboardingPage() {
  const router = useRouter();
  const { currentUser, ready, completeOnboarding } = useEduClass();

  const [displayName, setDisplayName] = useState("");
  const [school, setSchool] = useState(SHS_SCHOOLS[0]);
  const [customSchool, setCustomSchool] = useState("");
  const [formLevel, setFormLevel] = useState<string>("SHS 3");
  const [programme, setProgramme] = useState<string>("General Science");
  const [focusSubjects, setFocusSubjects] = useState<string[]>(["emaths", "core_maths", "physics"]);
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_SWATCHES[0]);
  const [bio, setBio] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!currentUser) {
      router.replace("/auth");
      return;
    }
    if (currentUser.displayName && !displayName) {
      setDisplayName(currentUser.displayName);
    }
  }, [ready, currentUser, router, displayName]);

  function toggleSubject(id: string) {
    setFocusSubjects((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((s) => s !== id) : prev) : [...prev, id],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) return;
    completeOnboarding({
      displayName: displayName.trim(),
      school: school === "__other__" ? customSchool.trim() || "SHS Ghana" : school,
      formLevel,
      programme,
      focusSubjects,
      avatarColor,
      bio,
    });
    router.push("/app");
  }

  if (!ready || !currentUser) {
    return <div className="min-h-screen bg-[#F6F2E9]" />;
  }

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "ST";

  return (
    <div className="min-h-screen bg-[#F6F2E9] flex items-center justify-center px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: APPLE_EASE }}
        className="w-full max-w-2xl glass-dock rounded-[24px] p-7 sm:p-9"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
          <div className="flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-[14px] flex items-center justify-center text-[#FDFCF9] font-semibold text-[16px] shadow-sm transition-colors"
              style={{ backgroundColor: avatarColor }}
            >
              {initials}
            </div>
            <div>
              <h1 className="font-display text-[25px] font-medium leading-tight">
                Personalize your study desk
              </h1>
              <p className="text-[13px] text-[#57534E]">
                Signed in as <span className="text-[#1C1B19]">{currentUser.email}</span>
              </p>
            </div>
          </div>

          <span className="font-mono-num text-[11px] px-2.5 py-1 rounded-[8px] bg-[#EEE9DF] text-[#57534E] border border-[#1C1B19]/[0.08]">
            UID: {currentUser.uid}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[#57534E] mb-1.5">
                Display name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Ama Serwaa"
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[14px] focus:outline-none focus:border-[#B44722]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#57534E] mb-1.5">
                Avatar pigment
              </label>
              <div className="flex items-center gap-2.5 pt-1">
                {AVATAR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAvatarColor(hex)}
                    aria-label={`Select color ${hex}`}
                    className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                    style={{
                      backgroundColor: hex,
                      boxShadow: avatarColor === hex ? `0 0 0 2px #F6F2E9, 0 0 0 4px ${hex}` : undefined,
                    }}
                  >
                    {avatarColor === hex && <Check className="w-4 h-4 text-white" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className="block text-[12.5px] font-medium text-[#57534E] mb-1.5">
                Form level
              </label>
              <select
                value={formLevel}
                onChange={(e) => setFormLevel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[14px] focus:outline-none focus:border-[#B44722]"
              >
                {SHS_FORMS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[12.5px] font-medium text-[#57534E] mb-1.5">
                Programme
              </label>
              <select
                value={programme}
                onChange={(e) => setProgramme(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[14px] focus:outline-none focus:border-[#B44722]"
              >
                {SHS_PROGRAMMES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[#57534E] mb-1.5">
              Senior High School
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <select
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[14px] focus:outline-none focus:border-[#B44722]"
              >
                {SHS_SCHOOLS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                <option value="__other__">Other SHS in Ghana...</option>
              </select>

              {school === "__other__" && (
                <input
                  type="text"
                  required
                  value={customSchool}
                  onChange={(e) => setCustomSchool(e.target.value)}
                  placeholder="Enter your school name"
                  className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[14px] focus:outline-none focus:border-[#B44722]"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[#57534E] mb-2">
              Focus WASSCE subjects
            </label>
            <div className="flex flex-wrap gap-2">
              {SUBJECTS.map((s) => {
                const active = focusSubjects.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSubject(s.id)}
                    className={`px-3 py-1.5 rounded-[10px] text-[13px] font-medium cursor-pointer transition-colors border ${
                      active
                        ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                        : "bg-[#FDFCF9] text-[#57534E] border-[#1C1B19]/[0.12] hover:border-[#1C1B19]/30"
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[#57534E] mb-1.5">
              Short study goal (optional)
            </label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="e.g. Targeting 8As in WASSCE, looking for E-Maths & Bio prep partners"
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[14px] focus:outline-none focus:border-[#B44722]"
            />
          </div>

          <div className="pt-2 flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#7D776F]">
              <GraduationCap className="w-4 h-4 text-[#2D5947]" />
              Editable anytime in Profile & Settings
            </span>
            <GlassButton variant="tinted" size="lg" type="submit">
              Enter EDUCLASS
              <ArrowRight className="w-4 h-4" />
            </GlassButton>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
