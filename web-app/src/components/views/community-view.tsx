"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Bookmark,
  Check,
  Hash,
  Lock,
  Megaphone,
  Plus,
  Search,
  Send,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  APPLE_EASE,
  GlassButton,
  GlassModal,
  LiquidGlassTabs,
  SubjectPill,
} from "@/components/glass-ui";
import { EDU_NEWS_GH, EduNewsArticle, SUBJECTS } from "@/data/curriculum";
import { StudyGroup, useEduClass } from "@/lib/educlass-store";

interface CommunityViewProps {
  initialSubTab?: string;
}

export function CommunityView({ initialSubTab = "groups" }: CommunityViewProps) {
  const {
    currentUser,
    currentPrefs,
    togglePrefItem,
    groups,
    createGroup,
    joinGroup,
    addSubChannel,
    getChannelMessages,
    sendGroupMessage,
    registeredStudents,
    friendships,
    sendFriendRequest,
    respondFriendRequest,
  } = useEduClass();

  const [subTab, setSubTab] = useState(initialSubTab);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");

  // Create Group Modal
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [grpName, setGrpName] = useState("");
  const [grpSubject, setGrpSubject] = useState("emaths");
  const [grpMotto, setGrpMotto] = useState("");
  const [grpSubs, setGrpSubs] = useState("past-questions, announcements");

  // Add Sub-Group Modal
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [subName, setSubName] = useState("");
  const [subDesc, setSubDesc] = useState("");
  const [subAdminOnly, setSubAdminOnly] = useState(false);

  // Friends & News filters
  const [friendSearch, setFriendSearch] = useState("");
  const [newsCategory, setNewsCategory] = useState("All");
  const [readingArticle, setReadingArticle] = useState<EduNewsArticle | null>(null);

  const activeGroup: StudyGroup | null =
    groups.find((g) => g.id === activeGroupId) ?? groups[0] ?? null;
  const activeChannel =
    activeGroup?.channels.find((c) => c.id === activeChannelId) ?? activeGroup?.channels[0] ?? null;
  const channelMessages = activeChannel ? getChannelMessages(activeChannel.id) : [];

  function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!grpName.trim()) return;
    const created = createGroup(
      grpName,
      grpSubject,
      grpMotto,
      grpSubs.split(",").map((s) => s.trim()),
    );
    setCreateGroupOpen(false);
    setGrpName("");
    setGrpMotto("");
    if (created) {
      setActiveGroupId(created.id);
      setActiveChannelId(created.channels[0]?.id ?? null);
    }
  }

  function handleAddSubChannel(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGroup || !subName.trim()) return;
    addSubChannel(activeGroup.id, subName, subDesc, subAdminOnly);
    setSubModalOpen(false);
    setSubName("");
    setSubDesc("");
    setSubAdminOnly(false);
  }

  function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGroup || !activeChannel || !chatInput.trim()) return;
    sendGroupMessage(activeGroup.id, activeChannel.id, chatInput);
    setChatInput("");
  }

  // Friends directory computed strictly from real registered student accounts
  const otherStudents = registeredStudents.filter((s) => {
    if (s.uid === currentUser?.uid) return false;
    if (!friendSearch.trim()) return true;
    const q = friendSearch.toLowerCase();
    return (
      s.displayName.toLowerCase().includes(q) ||
      s.school.toLowerCase().includes(q) ||
      s.programme.toLowerCase().includes(q) ||
      s.focusSubjects.join(" ").toLowerCase().includes(q)
    );
  });

  const incomingRequests = friendships.filter(
    (f) => f.addresseeUid === currentUser?.uid && f.status === "pending",
  );

  const filteredNews =
    newsCategory === "All"
      ? EDU_NEWS_GH
      : EDU_NEWS_GH.filter((a) => a.category === newsCategory);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-5 pb-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src={subTab === "news" ? "/icons/news.png" : "/icons/groups.png"}
            alt=""
            className="w-10 h-10 object-contain"
          />
          <div>
            <h1 className="font-display text-[26px] font-medium leading-tight">
              {subTab === "news" ? "Edu News GH" : "Study Community"}
            </h1>
            <p className="text-[13px] text-[#57534E]">
              {subTab === "groups"
                ? "Discord-style #general chat & admin-managed sub-groups"
                : subTab === "friends"
                  ? "Search real registered SHS students & send friend requests"
                  : "GES, WAEC, teacher strike advisories & Ghanaian scholarships"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <LiquidGlassTabs
            layoutId="community-sub-tabs"
            value={subTab}
            onChange={setSubTab}
            items={[
              { id: "groups", label: "Groups", count: groups.length },
              { id: "friends", label: "Friends", count: incomingRequests.length || undefined },
              { id: "news", label: "Edu News" },
            ]}
          />
          {subTab === "groups" && (
            <GlassButton variant="tinted" size="sm" onClick={() => setCreateGroupOpen(true)}>
              <Plus className="w-4 h-4" />
              New group
            </GlassButton>
          )}
        </div>
      </div>

      {/* STUDY GROUPS (Discord-style workspace) */}
      {subTab === "groups" && (
        <>
          {groups.length === 0 ? (
            <div className="paper-card rounded-[20px] overflow-hidden">
              <div className="h-44 relative">
                <img src="/images/groups_cover.jpg" alt="" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1B19]/75 to-transparent flex items-end p-6">
                  <div>
                    <h2 className="font-display text-[24px] font-medium text-[#FDFCF9]">
                      Start your first SHS study group
                    </h2>
                    <p className="text-[13.5px] text-[#FDFCF9]/85 mt-1">
                      Every group starts with an open #general room plus custom sub-groups you control as admin.
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-6 flex flex-wrap items-center justify-between gap-4">
                <p className="text-[13.5px] text-[#57534E]">
                  No fake demo groups here — create a real group for your school or WASSCE subject.
                </p>
                <GlassButton variant="tinted" onClick={() => setCreateGroupOpen(true)}>
                  <Plus className="w-4 h-4" />
                  Create study group
                </GlassButton>
              </div>
            </div>
          ) : (
            <div className="grid lg:grid-cols-12 gap-4">
              {/* Group List */}
              <div className="lg:col-span-4 space-y-2.5">
                {groups.map((g) => {
                  const selected = activeGroup?.id === g.id;
                  const isMember = currentUser ? g.memberUids.includes(currentUser.uid) : false;
                  return (
                    <div
                      key={g.id}
                      onClick={() => {
                        setActiveGroupId(g.id);
                        setActiveChannelId(g.channels[0]?.id ?? null);
                      }}
                      className={`rounded-[16px] p-4 border cursor-pointer transition-colors ${
                        selected
                          ? "bg-[#FDFCF9] border-[#B44722] shadow-sm"
                          : "paper-card paper-card-interactive"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <SubjectPill subjectId={g.subjectId} compact />
                        <span className="font-mono-num text-[11px] text-[#7D776F]">
                          {g.memberUids.length} member{g.memberUids.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-medium text-[#1C1B19]">{g.name}</h3>
                      <p className="text-[12px] text-[#57534E] mt-0.5 line-clamp-2">{g.motto}</p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {g.channels.map((ch) => (
                          <span
                            key={ch.id}
                            className="text-[11px] px-2 py-0.5 rounded-[6px] bg-[#EEE9DF] text-[#57534E]"
                          >
                            #{ch.name}
                          </span>
                        ))}
                      </div>
                      {!isMember && (
                        <GlassButton
                          variant="clear"
                          size="sm"
                          className="w-full mt-3"
                          onClick={(e) => {
                            e.stopPropagation();
                            joinGroup(g.id);
                          }}
                        >
                          Join group
                        </GlassButton>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Active Group Channel Workspace */}
              {activeGroup && activeChannel && (
                <div className="lg:col-span-8 paper-card rounded-[20px] flex flex-col min-h-[460px] max-h-[600px] overflow-hidden">
                  <div className="p-4 border-b border-[#1C1B19]/[0.08] bg-[#F6F2E9]/70 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-[19px] font-medium">{activeGroup.name}</h3>
                      <p className="text-[12px] text-[#57534E]">
                        Admin: {activeGroup.adminName} · #{activeChannel.name} ({activeChannel.description})
                      </p>
                    </div>
                    {activeGroup.adminUid === currentUser?.uid && (
                      <GlassButton variant="clear" size="sm" onClick={() => setSubModalOpen(true)}>
                        <Plus className="w-3.5 h-3.5" />
                        Sub-group
                      </GlassButton>
                    )}
                  </div>

                  {/* Channel Pills */}
                  <div className="px-4 py-2.5 bg-[#EEE9DF]/70 border-b border-[#1C1B19]/[0.08] flex items-center gap-2 overflow-x-auto">
                    {activeGroup.channels.map((ch) => {
                      const active = ch.id === activeChannel.id;
                      return (
                        <button
                          key={ch.id}
                          onClick={() => setActiveChannelId(ch.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[12px] font-medium shrink-0 cursor-pointer transition-colors ${
                            active
                              ? "bg-[#1C1B19] text-[#FDFCF9]"
                              : "bg-[#FDFCF9] text-[#57534E] border border-[#1C1B19]/[0.08]"
                          }`}
                        >
                          {ch.adminOnlyPost ? (
                            <Megaphone className="w-3.5 h-3.5" />
                          ) : (
                            <Hash className="w-3.5 h-3.5" />
                          )}
                          {ch.name}
                        </button>
                      );
                    })}
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {channelMessages.length === 0 ? (
                      <p className="text-center text-[13px] text-[#7D776F] py-10">
                        Start the conversation in #{activeChannel.name}.
                      </p>
                    ) : (
                      channelMessages.map((m) => {
                        const isMe = m.senderUid === currentUser?.uid;
                        return (
                          <div
                            key={m.id}
                            className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[80%] rounded-[14px] px-3.5 py-2.5 ${
                                isMe
                                  ? "bg-[#B44722] text-[#FDFCF9]"
                                  : "bg-[#F6F2E9] border border-[#1C1B19]/[0.08] text-[#1C1B19]"
                              }`}
                            >
                              <div className="flex items-center gap-2 text-[11px] mb-1">
                                <span className="font-medium">{m.senderName}</span>
                                {m.isAdmin && (
                                  <span
                                    className={`px-1.5 py-0.2 rounded text-[9.5px] font-medium ${
                                      isMe
                                        ? "bg-white/20 text-white"
                                        : "bg-[#F4E6DF] text-[#B44722]"
                                    }`}
                                  >
                                    Admin
                                  </span>
                                )}
                                <span className={isMe ? "text-white/70" : "text-[#7D776F]"}>
                                  {m.senderSchool}
                                </span>
                              </div>
                              <p className="text-[13.5px] leading-relaxed">{m.text}</p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Composer */}
                  <div className="p-3.5 border-t border-[#1C1B19]/[0.08] bg-[#FDFCF9]">
                    {activeChannel.adminOnlyPost && activeGroup.adminUid !== currentUser?.uid ? (
                      <div className="flex items-center justify-center gap-2 py-1.5 text-[12.5px] text-[#7D776F]">
                        <Lock className="w-4 h-4" />
                        Only the group admin can post in #{activeChannel.name}
                      </div>
                    ) : (
                      <form onSubmit={handleSendChat} className="flex gap-2">
                        <input
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder={`Message #${activeChannel.name}...`}
                          className="flex-1 px-3.5 py-2 rounded-[10px] bg-[#F6F2E9] border border-[#1C1B19]/[0.12] text-[13.5px] focus:outline-none focus:border-[#B44722]"
                        />
                        <GlassButton variant="tinted" size="sm" type="submit">
                          <Send className="w-4 h-4" />
                        </GlassButton>
                      </form>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* REAL FRIENDS DIRECTORY (Zero Mock Friends) */}
      {subTab === "friends" && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#7D776F] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={friendSearch}
              onChange={(e) => setFriendSearch(e.target.value)}
              placeholder="Search registered students by name, school, or subject..."
              className="w-full pl-10 pr-4 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.12] text-[13.5px] focus:outline-none focus:border-[#B44722]"
            />
          </div>

          {incomingRequests.length > 0 && (
            <div className="glass-panel rounded-[18px] p-4 space-y-2.5">
              <p className="text-[12.5px] font-medium text-[#B44722]">
                Incoming friend requests ({incomingRequests.length})
              </p>
              {incomingRequests.map((req) => {
                const sender = registeredStudents.find((s) => s.uid === req.requesterUid);
                if (!sender) return null;
                return (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.08]"
                  >
                    <div>
                      <p className="text-[14px] font-medium">{sender.displayName}</p>
                      <p className="text-[12px] text-[#57534E]">
                        {sender.school} · {sender.formLevel}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <GlassButton
                        variant="tinted"
                        size="sm"
                        onClick={() => respondFriendRequest(req.id, true)}
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept
                      </GlassButton>
                      <GlassButton
                        variant="ghost"
                        size="sm"
                        onClick={() => respondFriendRequest(req.id, false)}
                      >
                        <X className="w-3.5 h-3.5" />
                      </GlassButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {otherStudents.length === 0 ? (
            <div className="paper-card rounded-[20px] p-10 text-center flex flex-col items-center">
              <Users className="w-10 h-10 text-[#7D776F] mb-3" />
              <h3 className="font-display text-[21px] font-medium">
                No other registered students yet
              </h3>
              <p className="text-[13.5px] text-[#57534E] max-w-md mt-1">
                All mock demo accounts have been removed. As soon as your classmates create their
                own student UID on EDUCLASS, they appear here automatically for real friend requests.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3.5">
              {otherStudents.map((stu) => {
                const rel = friendships.find(
                  (f) =>
                    (f.requesterUid === currentUser?.uid && f.addresseeUid === stu.uid) ||
                    (f.requesterUid === stu.uid && f.addresseeUid === currentUser?.uid),
                );
                const statusLabel = !rel
                  ? "Add friend"
                  : rel.status === "accepted"
                    ? "Friends"
                    : "Pending";
                return (
                  <div
                    key={stu.uid}
                    className="paper-card rounded-[16px] p-4 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-10 h-10 rounded-[12px] flex items-center justify-center text-[#FDFCF9] font-medium text-[13px] shrink-0"
                        style={{ backgroundColor: stu.avatarColor }}
                      >
                        {stu.displayName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-[14.5px] font-medium">{stu.displayName}</p>
                        <p className="text-[12px] text-[#57534E]">
                          {stu.school} · {stu.formLevel}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {stu.focusSubjects.slice(0, 3).map((sid) => (
                            <SubjectPill key={sid} subjectId={sid} compact />
                          ))}
                        </div>
                      </div>
                    </div>
                    <GlassButton
                      variant={rel?.status === "accepted" ? "clear" : "tinted"}
                      size="sm"
                      disabled={Boolean(rel)}
                      onClick={() => sendFriendRequest(stu.uid)}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {statusLabel}
                    </GlassButton>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* EDU NEWS GH */}
      {subTab === "news" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {["All", "Teachers & Strikes", "WAEC", "GES", "Scholarships"].map((cat) => {
              const active = newsCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setNewsCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-[10px] text-[12.5px] font-medium shrink-0 cursor-pointer border transition-colors ${
                    active
                      ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                      : "bg-[#FDFCF9] text-[#57534E] border-[#1C1B19]/[0.1]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="rounded-[20px] overflow-hidden relative h-44 border border-[#1C1B19]/[0.08]">
            <img src="/images/news_cover.jpg" alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1C1B19]/80 to-transparent flex items-end p-5">
              <div>
                <h2 className="font-display text-[22px] font-medium text-[#FDFCF9]">
                  Edu News GH · Campus Noticeboard
                </h2>
                <p className="text-[13px] text-[#FDFCF9]/85">
                  Verified GES calendar updates, teacher union notices & WASSCE alerts.
                </p>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {filteredNews.map((article) => {
              const saved = currentPrefs.bookmarkedNewsIds.includes(article.id);
              return (
                <div
                  key={article.id}
                  onClick={() => setReadingArticle(article)}
                  className="paper-card paper-card-interactive rounded-[18px] p-5 cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-[6px] text-[11px] font-medium ${
                            article.isUrgent
                              ? "bg-[#F7E5E2] text-[#B33629]"
                              : "bg-[#EEE9DF] text-[#57534E]"
                          }`}
                        >
                          {article.category}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#7D776F]">
                          {article.publishedAgo}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePrefItem("bookmarkedNewsIds", article.id);
                        }}
                        aria-label="Bookmark bulletin"
                        className="p-1 cursor-pointer"
                      >
                        <Bookmark
                          className={`w-4 h-4 ${
                            saved ? "fill-[#B44722] text-[#B44722]" : "text-[#7D776F]"
                          }`}
                        />
                      </button>
                    </div>
                    <h3 className="font-display text-[18px] font-medium leading-snug">
                      {article.headline}
                    </h3>
                    <p className="text-[13px] text-[#57534E] mt-2 line-clamp-3">{article.summary}</p>
                  </div>
                  <p className="text-[12px] font-medium text-[#B44722] mt-3">
                    {article.source} · Read full bulletin
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create Group Modal */}
      <GlassModal
        open={createGroupOpen}
        onClose={() => setCreateGroupOpen(false)}
        title="Create study group"
        subtitle="Includes an open #general room plus custom admin-managed sub-groups."
      >
        <form onSubmit={handleCreateGroup} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Group name</label>
            <input
              required
              value={grpName}
              onChange={(e) => setGrpName(e.target.value)}
              placeholder="e.g. PRESEC WASSCE Science Prep"
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Primary subject</label>
            <select
              value={grpSubject}
              onChange={(e) => setGrpSubject(e.target.value)}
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
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Motto / focus</label>
            <input
              value={grpMotto}
              onChange={(e) => setGrpMotto(e.target.value)}
              placeholder="e.g. Evening pasco, E-Maths proofs & Bio diagrams"
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">
              Sub-groups (comma separated)
            </label>
            <input
              value={grpSubs}
              onChange={(e) => setGrpSubs(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
            <p className="text-[11px] text-[#7D776F] mt-1">
              #general is created automatically. &ldquo;announcements&rdquo; becomes admin-only.
            </p>
          </div>
          <GlassButton variant="tinted" type="submit" className="w-full">
            Create group & open #general
          </GlassButton>
        </form>
      </GlassModal>

      {/* Add Sub-Group Channel Modal */}
      <GlassModal
        open={subModalOpen}
        onClose={() => setSubModalOpen(false)}
        title="New sub-group channel"
      >
        <form onSubmit={handleAddSubChannel} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Channel name</label>
            <input
              required
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="e.g. physics-practicals"
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Description</label>
            <input
              value={subDesc}
              onChange={(e) => setSubDesc(e.target.value)}
              placeholder="What belongs in this sub-group?"
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>
          <label className="flex items-center gap-2.5 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              checked={subAdminOnly}
              onChange={(e) => setSubAdminOnly(e.target.checked)}
              className="rounded accent-[#B44722]"
            />
            Admin-only announcements channel
          </label>
          <GlassButton variant="tinted" type="submit" className="w-full">
            Create sub-group
          </GlassButton>
        </form>
      </GlassModal>

      {/* News Article Reader Modal */}
      <GlassModal
        open={Boolean(readingArticle)}
        onClose={() => setReadingArticle(null)}
        title={readingArticle?.headline ?? ""}
        subtitle={
          readingArticle
            ? `${readingArticle.source} · ${readingArticle.publishedAgo} · ${readingArticle.readMinutes}`
            : undefined
        }
        maxWidthClass="max-w-xl"
      >
        {readingArticle && (
          <div className="space-y-4">
            {readingArticle.bodyParagraphs.map((p) => (
              <p key={p} className="text-[14.5px] text-[#1C1B19] leading-relaxed">
                {p}
              </p>
            ))}
          </div>
        )}
      </GlassModal>
    </motion.div>
  );
}
