"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CalendarPlus, Clock, ExternalLink, Play, Sparkles, Video } from "lucide-react";
import {
  APPLE_EASE,
  GlassButton,
  GlassModal,
  LiquidGlassTabs,
  LiveBadge,
  SubjectPill,
} from "@/components/glass-ui";
import {
  LIVE_CLASSES,
  LiveClassSession,
  SHORT_TUTORIALS,
  SUBJECTS,
  youtubeThumb,
  youtubeUrl,
} from "@/data/curriculum";
import { AssignedClass, useEduClass } from "@/lib/educlass-store";

interface ClassesViewProps {
  initialSubTab?: string;
  onOpenInAi: (pdfId: string, prompt: string) => void;
}

export function ClassesView({ initialSubTab = "live", onOpenInAi }: ClassesViewProps) {
  const { currentUser, groups, assignedClasses, scheduleAssignedClass } = useEduClass();
  const [subTab, setSubTab] = useState<string>(initialSubTab);
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [activeSession, setActiveSession] = useState<LiveClassSession | null>(null);
  const [waitingClass, setWaitingClass] = useState<AssignedClass | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  // Schedule form state (for group admins)
  const myAdminGroups = useMemo(
    () => groups.filter((g) => g.adminUid === currentUser?.uid),
    [groups, currentUser],
  );
  const [schGroupId, setSchGroupId] = useState("");
  const [schSubject, setSchSubject] = useState("emaths");
  const [schTitle, setSchTitle] = useState("");
  const [schDateTime, setSchDateTime] = useState("");
  const [schYoutube, setSchYoutube] = useState("https://www.youtube.com/watch?v=meOi2SbTLMc");
  const [schNote, setSchNote] = useState("");

  const filteredLive =
    subjectFilter === "all"
      ? LIVE_CLASSES
      : LIVE_CLASSES.filter((c) => c.subjectId === subjectFilter);

  const filteredTutorials =
    subjectFilter === "all"
      ? SHORT_TUTORIALS
      : SHORT_TUTORIALS.filter((t) => t.subjectId === subjectFilter);

  function extractVideoId(input: string): string {
    const match = input.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : input.trim() || "ueTCFj8L5fk";
  }

  function handleScheduleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const gid = schGroupId || myAdminGroups[0]?.id;
    if (!gid || !schTitle.trim() || !schDateTime) return;
    scheduleAssignedClass({
      groupId: gid,
      subjectId: schSubject,
      title: schTitle,
      scheduledAt: new Date(schDateTime).getTime(),
      youtubeVideoId: extractVideoId(schYoutube),
      prepNote: schNote || "Bring your notebook and active PDF pack.",
    });
    setScheduleOpen(false);
    setSchTitle("");
    setSchNote("");
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-5 pb-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src="/icons/classes.png" alt="" className="w-10 h-10 object-contain" />
          <div>
            <h1 className="font-display text-[26px] font-medium leading-tight">
              Classes & Tutorials
            </h1>
            <p className="text-[13px] text-[#57534E]">
              Verified YouTube teaching sessions, group-assigned schedules & short topic clips
            </p>
          </div>
        </div>
        <LiquidGlassTabs
          layoutId="classes-sub-tabs"
          value={subTab}
          onChange={setSubTab}
          items={[
            { id: "live", label: "Live now", count: LIVE_CLASSES.length },
            { id: "assigned", label: "Assigned", count: assignedClasses.length },
            { id: "tutorials", label: "Tutorials", count: SHORT_TUTORIALS.length },
          ]}
        />
      </div>

      {subTab !== "assigned" && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[{ id: "all", label: "All subjects" }, ...SUBJECTS].map((s) => {
            const active = subjectFilter === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSubjectFilter(s.id)}
                className={`px-3.5 py-1.5 rounded-[10px] text-[12.5px] font-medium shrink-0 cursor-pointer transition-colors border ${
                  active
                    ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                    : "bg-[#FDFCF9] text-[#57534E] border-[#1C1B19]/[0.1] hover:border-[#1C1B19]/25"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      )}

      {/* LIVE NOW */}
      {subTab === "live" && (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredLive.map((session) => (
            <div
              key={session.id}
              onClick={() => setActiveSession(session)}
              className="paper-card paper-card-interactive rounded-[18px] overflow-hidden cursor-pointer flex flex-col"
            >
              <div className="relative aspect-[16/9] bg-[#EEE9DF]">
                <img
                  src={youtubeThumb(session.youtubeVideoId)}
                  alt={session.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-[#1C1B19]/25 flex items-center justify-center">
                  <span className="w-12 h-12 rounded-full glass-dock flex items-center justify-center">
                    <Play className="w-5 h-5 text-[#B44722] fill-[#B44722] ml-0.5" />
                  </span>
                </div>
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  <span className="glass-overlay-dark px-2 py-0.5 rounded-[8px] text-[11px] text-[#FDFCF9] inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#EF6B5B]" />
                    YouTube class
                  </span>
                  <span className="glass-overlay-dark px-2 py-0.5 rounded-[8px] font-mono-num text-[10.5px] text-[#FDFCF9]">
                    {session.durationLabel}
                  </span>
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <div className="mb-2">
                  <SubjectPill subjectId={session.subjectId} compact />
                </div>
                <h3 className="text-[15px] font-medium text-[#1C1B19] leading-snug">
                  {session.title}
                </h3>
                <p className="text-[12.5px] text-[#57534E] mt-1">{session.channelName}</p>
                <p className="text-[12.5px] text-[#7D776F] mt-2 line-clamp-2 flex-1">
                  {session.summary}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ASSIGNED CLASSES (Group-Admin Scheduled with real timestamp gate) */}
      {subTab === "assigned" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-[18px] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[14px] font-medium text-[#1C1B19]">
                Group-assigned class sessions
              </p>
              <p className="text-[12.5px] text-[#57534E]">
                Group admins schedule a date and time. Members can join once online, or see a calm
                countdown when a class has not started yet.
              </p>
            </div>
            <GlassButton
              variant="tinted"
              size="sm"
              disabled={myAdminGroups.length === 0}
              onClick={() => {
                setSchGroupId(myAdminGroups[0]?.id ?? "");
                setScheduleOpen(true);
              }}
            >
              <CalendarPlus className="w-4 h-4" />
              {myAdminGroups.length > 0 ? "Assign class date" : "Create a group to assign"}
            </GlassButton>
          </div>

          {assignedClasses.length === 0 ? (
            <div className="paper-card rounded-[20px] p-10 text-center flex flex-col items-center">
              <img src="/images/empty_class.png" alt="" className="w-32 h-32 object-contain mb-3" />
              <h3 className="font-display text-[21px] font-medium">No assigned classes yet</h3>
              <p className="text-[13.5px] text-[#57534E] max-w-md mt-1">
                Create a study group in Community first, then schedule a real assigned session date
                for your classmates here.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {assignedClasses.map((item) => {
                const isLiveNow = Date.now() >= item.scheduledAt;
                const formatted = new Date(item.scheduledAt).toLocaleString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                });
                return (
                  <div key={item.id} className="paper-card rounded-[18px] p-5 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <SubjectPill subjectId={item.subjectId} compact />
                        {isLiveNow ? (
                          <LiveBadge label="Online now" />
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] bg-[#EEE9DF] text-[11px] text-[#57534E]">
                            <Clock className="w-3 h-3" />
                            Upcoming
                          </span>
                        )}
                      </div>
                      <span className="font-mono-num text-[11px] text-[#7D776F]">{formatted}</span>
                    </div>
                    <h3 className="text-[15.5px] font-medium text-[#1C1B19]">{item.title}</h3>
                    <p className="text-[12.5px] text-[#57534E] mt-0.5">
                      Hosted by {item.hostName} · {item.groupName}
                    </p>
                    <p className="text-[12.5px] text-[#57534E] mt-3 p-3 rounded-[12px] bg-[#F6F2E9] border border-[#1C1B19]/[0.06] flex-1">
                      {item.prepNote}
                    </p>
                    <div className="mt-4">
                      {isLiveNow ? (
                        <GlassButton
                          variant="tinted"
                          size="sm"
                          className="w-full"
                          onClick={() =>
                            window.open(youtubeUrl(item.youtubeVideoId), "_blank", "noopener,noreferrer")
                          }
                        >
                          <Video className="w-4 h-4" />
                          Join assigned class
                        </GlassButton>
                      ) : (
                        <GlassButton
                          variant="clear"
                          size="sm"
                          className="w-full"
                          onClick={() => setWaitingClass(item)}
                        >
                          <Clock className="w-4 h-4" />
                          Class has not started yet · View details
                        </GlassButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SHORT TUTORIALS */}
      {subTab === "tutorials" && (
        <div className="grid sm:grid-cols-2 gap-3.5">
          {filteredTutorials.map((tut) => (
            <a
              key={tut.id}
              href={youtubeUrl(tut.youtubeVideoId)}
              target="_blank"
              rel="noreferrer"
              className="paper-card paper-card-interactive rounded-[16px] p-3.5 flex items-start gap-3.5 group"
            >
              <div className="relative w-32 h-[84px] rounded-[10px] overflow-hidden shrink-0 bg-[#EEE9DF]">
                <img
                  src={youtubeThumb(tut.youtubeVideoId)}
                  alt={tut.topic}
                  className="w-full h-full object-cover"
                />
                <span className="absolute right-1.5 bottom-1.5 px-1.5 py-0.5 rounded-[5px] glass-overlay-dark font-mono-num text-[10px] text-[#FDFCF9]">
                  {tut.duration}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <SubjectPill subjectId={tut.subjectId} compact />
                  <ExternalLink className="w-3.5 h-3.5 text-[#B44722]" />
                </div>
                <h3 className="text-[14px] font-medium text-[#1C1B19] group-hover:text-[#B44722] transition-colors leading-snug">
                  {tut.topic}
                </h3>
                <p className="text-[12px] text-[#57534E] mt-1 line-clamp-2">{tut.hookLine}</p>
                <p className="text-[11px] text-[#7D776F] mt-1.5">{tut.creator} · YouTube</p>
              </div>
            </a>
          ))}
        </div>
      )}

      {/* Live Class Detail Modal */}
      <GlassModal
        open={Boolean(activeSession)}
        onClose={() => setActiveSession(null)}
        title={activeSession?.title ?? ""}
        subtitle={
          activeSession ? `${activeSession.teacherName} · ${activeSession.durationLabel}` : undefined
        }
        maxWidthClass="max-w-xl"
      >
        {activeSession && (
          <div className="space-y-4">
            <div className="relative aspect-video rounded-[14px] overflow-hidden bg-[#1C1B19]">
              <img
                src={youtubeThumb(activeSession.youtubeVideoId)}
                alt={activeSession.title}
                className="w-full h-full object-cover opacity-85"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <GlassButton
                  variant="clear"
                  onClick={() =>
                    window.open(youtubeUrl(activeSession.youtubeVideoId), "_blank", "noopener,noreferrer")
                  }
                >
                  <Play className="w-4 h-4 text-[#B44722] fill-[#B44722]" />
                  Watch on YouTube
                </GlassButton>
              </div>
            </div>
            <p className="text-[14px] text-[#57534E] leading-relaxed">{activeSession.summary}</p>
            <div className="rounded-[14px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] p-4">
              <p className="text-[12px] font-medium text-[#2D5947] mb-2">Class notes preview</p>
              <ul className="space-y-1.5 text-[13px] text-[#1C1B19]">
                {activeSession.keyTakeaways.map((k) => (
                  <li key={k} className="flex items-start gap-2">
                    <span className="text-[#B44722]">•</span>
                    <span>{k}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex gap-2.5">
              <GlassButton
                variant="clear"
                className="flex-1"
                onClick={() => {
                  const s = activeSession;
                  setActiveSession(null);
                  onOpenInAi(s.relatedPdfId, `Summarize key WASSCE ideas for ${s.title}`);
                }}
              >
                <Sparkles className="w-4 h-4 text-[#B44722]" />
                Study in AI Studio
              </GlassButton>
              <GlassButton
                variant="tinted"
                className="flex-1"
                onClick={() =>
                  window.open(youtubeUrl(activeSession.youtubeVideoId), "_blank", "noopener,noreferrer")
                }
              >
                <ExternalLink className="w-4 h-4" />
                Open YouTube
              </GlassButton>
            </div>
          </div>
        )}
      </GlassModal>

      {/* Calm Waiting Modal for Upcoming Assigned Classes */}
      <GlassModal
        open={Boolean(waitingClass)}
        onClose={() => setWaitingClass(null)}
        title="Class has not started yet"
        maxWidthClass="max-w-md"
      >
        {waitingClass && (
          <div className="text-center space-y-4">
            <img src="/images/empty_class.png" alt="" className="w-32 h-32 mx-auto object-contain" />
            <div>
              <SubjectPill subjectId={waitingClass.subjectId} />
              <h4 className="font-display text-[19px] font-medium mt-2">{waitingClass.title}</h4>
              <p className="text-[13px] text-[#57534E] mt-1">
                Scheduled by {waitingClass.hostName} ({waitingClass.groupName}) for{" "}
                <span className="font-mono-num text-[#1C1B19]">
                  {new Date(waitingClass.scheduledAt).toLocaleString()}
                </span>
              </p>
            </div>
            <div className="text-left p-3.5 rounded-[12px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08]">
              <p className="text-[11.5px] font-medium text-[#2D5947] mb-1">Prep note</p>
              <p className="text-[13px] text-[#1C1B19]">{waitingClass.prepNote}</p>
            </div>
            <GlassButton variant="clear" className="w-full" onClick={() => setWaitingClass(null)}>
              Got it
            </GlassButton>
          </div>
        )}
      </GlassModal>

      {/* Schedule Assigned Class Modal */}
      <GlassModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Assign a class date"
        subtitle="Schedule a study session for your group with a real start time gate."
      >
        <form onSubmit={handleScheduleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Study group</label>
            <select
              value={schGroupId || myAdminGroups[0]?.id || ""}
              onChange={(e) => setSchGroupId(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            >
              {myAdminGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#57534E] mb-1">Subject</label>
              <select
                value={schSubject}
                onChange={(e) => setSchSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#57534E] mb-1">Start date & time</label>
              <input
                type="datetime-local"
                required
                value={schDateTime}
                onChange={(e) => setSchDateTime(e.target.value)}
                className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Session title</label>
            <input
              type="text"
              required
              value={schTitle}
              onChange={(e) => setSchTitle(e.target.value)}
              placeholder="e.g. E-Maths Parametric Differentiation Clinic"
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">YouTube lesson URL</label>
            <input
              type="url"
              required
              value={schYoutube}
              onChange={(e) => setSchYoutube(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Prep note for classmates</label>
            <textarea
              rows={2}
              value={schNote}
              onChange={(e) => setSchNote(e.target.value)}
              placeholder="Which PDF section or past paper should everyone bring?"
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>
          <GlassButton variant="tinted" type="submit" className="w-full">
            Publish assigned class
          </GlassButton>
        </form>
      </GlassModal>
    </motion.div>
  );
}
