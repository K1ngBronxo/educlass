"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUp,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  FileText,
  GraduationCap,
  Headphones,
  Layers,
  ListChecks,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import { APPLE_EASE, GlassButton, GlassModal } from "@/components/glass-ui";
import { CURATED_PDFS, SUBJECTS, subjectById } from "@/data/curriculum";
import { useEduClass } from "@/lib/educlass-store";

export function AiStudioView() {
  const {
    currentUser,
    currentPrefs,
    togglePrefItem,
    mySources,
    addTextNote,
    addUploadedPdf,
    toggleSourceActive,
    deleteSource,
    myAiMessages,
    aiThinking,
    askEduClassAi,
    clearAiChat,
  } = useEduClass();

  const [prompt, setPrompt] = useState("");
  const [socraticMode, setSocraticMode] = useState(true);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteSubject, setNoteSubject] = useState("emaths");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");
  const [pendingPhoto, setPendingPhoto] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const activeCount =
    currentPrefs.activeCuratedPdfIds.length + mySources.filter((s) => s.isActive).length;

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if ((!prompt.trim() && !pendingPhoto) || aiThinking) return;
    const text = prompt.trim();
    const img = pendingPhoto ?? undefined;
    setPrompt("");
    setPendingPhoto(null);
    void askEduClassAi(text, socraticMode ? "socratic" : "chat", img);
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    addTextNote(noteSubject, noteTitle, noteContent);
    setNoteTitle("");
    setNoteContent("");
    setNoteModalOpen(false);
  }

  function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const [meta, base64] = dataUrl.split(",");
      if (!base64) return;
      const mimeMatch = meta.match(/data:(.*?);base64/);
      setPendingPhoto({
        base64,
        mimeType: mimeMatch?.[1] || file.type || "image/jpeg",
        previewUrl: dataUrl,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadNotice("");
    try {
      let extracted = "";
      if (file.type.startsWith("text/") || /\.(txt|md)$/i.test(file.name)) {
        extracted = await file.text();
      } else {
        const buf = await file.arrayBuffer();
        const raw = new TextDecoder("latin1").decode(buf);
        const matches = raw.match(/[A-Za-z0-9 ,.;:()\-=+/%^]{12,}/g) ?? [];
        extracted = matches
          .filter((m) => !/^(obj|endobj|stream|endstream|xref|trailer)/i.test(m.trim()))
          .slice(0, 180)
          .join("\n");
        if (extracted.length < 40) {
          extracted = `Uploaded PDF file "${file.name}" (${Math.round(file.size / 1024)} KB). Ask EduClass AI to summarize key syllabus points or paste extra notes.`;
        }
      }
      addUploadedPdf(
        currentUser?.focusSubjects[0] ?? "emaths",
        file.name.replace(/\.[^.]+$/, ""),
        file.name,
        file.size,
        extracted,
      );
      setUploadNotice(`Added "${file.name}" to your active sources.`);
    } catch {
      setUploadNotice("Could not read that file. Try a text-based PDF or paste your notes.");
    } finally {
      e.target.value = "";
    }
  }

  function speakMessage(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replace(/[*#`_]/g, ""));
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="grid lg:grid-cols-12 gap-5 pb-6"
    >
      {/* Left Rail: Notebook Sources */}
      <div className="lg:col-span-4 space-y-4">
        <div className="paper-card rounded-[20px] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-[19px] font-medium">Notebook sources</h2>
              <p className="font-mono-num text-[11px] text-[#7D776F]">
                {activeCount} active in notebook
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md"
                onChange={handleFileUpload}
                className="hidden"
              />
              <GlassButton
                variant="clear"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                title="Upload PDF or text file"
              >
                <Upload className="w-3.5 h-3.5" />
                PDF
              </GlassButton>
              <GlassButton variant="tinted" size="sm" onClick={() => setNoteModalOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                Note
              </GlassButton>
            </div>
          </div>

          {uploadNotice && (
            <div className="px-3 py-2 rounded-[10px] bg-[#E7EFEA] text-[#2D5947] text-[12px]">
              {uploadNotice}
            </div>
          )}

          {mySources.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#7D776F]">
                Your uploaded sources
              </p>
              {mySources.map((src) => {
                const s = subjectById(src.subjectId);
                return (
                  <div
                    key={src.id}
                    className={`p-2.5 rounded-[12px] border flex items-center gap-2.5 transition-colors ${
                      src.isActive
                        ? "bg-[#FDFCF9] border-[#B44722]/35"
                        : "bg-[#F6F2E9]/70 border-[#1C1B19]/[0.06]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSourceActive(src.id)}
                      className={`w-5 h-5 rounded-[6px] flex items-center justify-center border shrink-0 cursor-pointer ${
                        src.isActive
                          ? "bg-[#B44722] border-[#B44722] text-white"
                          : "bg-white border-[#1C1B19]/20"
                      }`}
                    >
                      {src.isActive && <Check className="w-3 h-3" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-medium truncate">{src.title}</p>
                      <p className="text-[11px] text-[#7D776F] truncate">
                        {s.label} · {src.kind === "pdf_upload" ? "Uploaded PDF" : "Personal Note"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSource(src.id)}
                      className="p-1 text-[#7D776F] hover:text-[#B33629] cursor-pointer"
                      title="Delete source"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-1.5 pt-1">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#7D776F]">
              Curated WASSCE PDFs
            </p>
            <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
              {CURATED_PDFS.map((pdf) => {
                const active = currentPrefs.activeCuratedPdfIds.includes(pdf.id);
                const s = subjectById(pdf.subjectId);
                return (
                  <button
                    key={pdf.id}
                    type="button"
                    onClick={() => togglePrefItem("activeCuratedPdfIds", pdf.id)}
                    className={`w-full text-left p-2.5 rounded-[12px] border flex items-center gap-2.5 cursor-pointer transition-colors ${
                      active
                        ? "bg-[#FDFCF9] border-[#2D5947]/35"
                        : "bg-[#F6F2E9]/60 border-[#1C1B19]/[0.06] hover:border-[#1C1B19]/15"
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-[6px] flex items-center justify-center border shrink-0 ${
                        active
                          ? "bg-[#2D5947] border-[#2D5947] text-white"
                          : "bg-white border-[#1C1B19]/20"
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-medium truncate">{pdf.title}</p>
                      <p className="text-[11px] text-[#7D776F]">
                        {s.label} · {pdf.pageCount} pages
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Right Workspace: Socratic AI Tutor, Snap-a-Problem & On-the-Spot Practice */}
      <div className="lg:col-span-8 flex flex-col gap-3.5">
        <div className="relative rounded-[20px] overflow-hidden border border-[#1C1B19]/[0.08] bg-[#FDFCF9] flex items-center justify-between gap-4 p-4 sm:p-5">
          <div>
            <div className="flex items-center gap-2 text-[11.5px] font-medium text-[#2D5947]">
              <span className="w-2 h-2 rounded-full bg-[#2D5947]" />
              Personal AI Tutor
            </div>
            <h1 className="font-display text-[23px] font-medium mt-0.5">EduClass AI</h1>
            <p className="text-[12.5px] text-[#57534E]">
              {activeCount} active source{activeCount === 1 ? "" : "s"} · Snap a problem photo or
              spin up practice on the spot
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSocraticMode((v) => !v)}
            className={`px-3 py-2 rounded-[11px] border text-[12px] font-medium cursor-pointer transition-colors shrink-0 inline-flex items-center gap-1.5 ${
              socraticMode
                ? "bg-[#E7EFEA] border-[#2D5947]/30 text-[#2D5947]"
                : "bg-[#F6F2E9] border-[#1C1B19]/[0.12] text-[#57534E]"
            }`}
            title="Step-by-step tutor guides you with hints instead of giving away the answer immediately"
          >
            <GraduationCap className="w-4 h-4" />
            {socraticMode ? "Step-by-step tutor: ON" : "Direct answer mode"}
          </button>
        </div>

        {/* On-the-spot Practice Generators */}
        <div className="flex flex-wrap items-center gap-1.5">
          <GlassButton
            variant="clear"
            size="sm"
            disabled={aiThinking}
            onClick={() =>
              askEduClassAi("Teach a 4-part Guided Lesson from my active sources.", "guided_lesson")
            }
          >
            <BookOpen className="w-3.5 h-3.5 text-[#2D5947]" />
            Guided lesson
          </GlassButton>
          <GlassButton
            variant="clear"
            size="sm"
            disabled={aiThinking}
            onClick={() =>
              askEduClassAi("Create a 2-minute spoken study podcast from my active sources.", "podcast")
            }
          >
            <Headphones className="w-3.5 h-3.5 text-[#633D58]" />
            Podcast
          </GlassButton>
          <GlassButton
            variant="clear"
            size="sm"
            disabled={aiThinking}
            onClick={() =>
              askEduClassAi("Create 5 crisp revision flashcards from my active sources.", "flashcards")
            }
          >
            <Layers className="w-3.5 h-3.5 text-[#334B69]" />
            Flashcards
          </GlassButton>
          <GlassButton
            variant="clear"
            size="sm"
            disabled={aiThinking}
            onClick={() =>
              askEduClassAi("Build a 4-question WASSCE practice quiz from my active sources.", "practice_quiz")
            }
          >
            <ListChecks className="w-3.5 h-3.5 text-[#B44722]" />
            Quiz
          </GlassButton>
          <GlassButton
            variant="clear"
            size="sm"
            disabled={aiThinking}
            onClick={() =>
              askEduClassAi("Create 5 rapid True/False checks from my active sources.", "true_false")
            }
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-[#2D5947]" />
            True / False
          </GlassButton>
          <GlassButton
            variant="clear"
            size="sm"
            disabled={aiThinking}
            onClick={() =>
              askEduClassAi("Identify the top 4 exam knowledge gaps in my active sources.", "knowledge_gaps")
            }
          >
            <AlertTriangle className="w-3.5 h-3.5 text-[#9C6E1D]" />
            Knowledge gaps
          </GlassButton>
          {myAiMessages.length > 0 && (
            <button
              onClick={clearAiChat}
              className="ml-auto text-[12px] text-[#7D776F] hover:text-[#1C1B19] cursor-pointer px-2 py-1"
            >
              Clear
            </button>
          )}
        </div>

        {/* Chat Stream */}
        <div className="paper-card rounded-[20px] p-4 sm:p-5 flex flex-col min-h-[410px] max-h-[540px]">
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {myAiMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-10">
                <img src="/icons/notebook.png" alt="" className="w-12 h-12 mb-3" />
                <h3 className="font-display text-[19px] font-medium">
                  Ask anything or snap a photo of a question
                </h3>
                <p className="text-[13px] text-[#57534E] max-w-md mt-1">
                  Your tutor walks you through problems step by step, generates flashcards, audio
                  podcasts, or quizzes grounded in your own notes.
                </p>
              </div>
            ) : (
              myAiMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.role === "user" ? (
                    <div className="max-w-[82%] rounded-[16px] rounded-br-[4px] bg-[#B44722] text-[#FDFCF9] px-4 py-2.5 text-[14px] leading-relaxed space-y-2">
                      {msg.imagePreview && (
                        <img
                          src={msg.imagePreview}
                          alt="Scanned problem"
                          className="max-h-44 rounded-[10px] border border-white/20 object-contain"
                        />
                      )}
                      <p>{msg.text}</p>
                    </div>
                  ) : (
                    <div className="max-w-[92%] rounded-[16px] rounded-tl-[4px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#2D5947]">
                          <Sparkles className="w-3.5 h-3.5" />
                          EduClass Tutor
                        </span>
                        <button
                          type="button"
                          onClick={() => speakMessage(msg.text)}
                          className="inline-flex items-center gap-1 text-[11px] text-[#57534E] hover:text-[#1C1B19] cursor-pointer"
                          title="Read aloud"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Listen
                        </button>
                      </div>
                      <div className="text-[14px] text-[#1C1B19] whitespace-pre-wrap leading-relaxed">
                        {msg.text}
                      </div>
                      {msg.citations.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {msg.citations.map((c) => (
                            <span
                              key={c}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[#EEE9DF] text-[11px] text-[#57534E]"
                            >
                              <FileText className="w-3 h-3" />
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}

            {aiThinking && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-[#EEE9DF] text-[12.5px] text-[#57534E]">
                <span className="w-2 h-2 rounded-full bg-[#B44722] animate-pulse" />
                EduClass Tutor is thinking...
              </div>
            )}
          </div>

          {/* Pending Scanned Photo Preview */}
          {pendingPhoto && (
            <div className="mt-3 flex items-center gap-3 p-2 rounded-[12px] bg-[#F6F2E9] border border-[#1C1B19]/[0.1]">
              <img
                src={pendingPhoto.previewUrl}
                alt="Problem preview"
                className="w-12 h-12 rounded-[8px] object-cover"
              />
              <span className="text-[12px] text-[#57534E] flex-1">
                Problem photo ready to scan step by step
              </span>
              <button
                type="button"
                onClick={() => setPendingPhoto(null)}
                className="p-1 text-[#7D776F] hover:text-[#1C1B19] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <form onSubmit={handleSend} className="mt-3 pt-3 border-t border-[#1C1B19]/[0.08] flex gap-2">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="px-3 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] hover:border-[#B44722] text-[#1C1B19] inline-flex items-center gap-1.5 text-[12.5px] font-medium cursor-pointer transition-colors shrink-0"
              title="Snap or upload a photo of a homework/exam problem"
            >
              <Camera className="w-4 h-4 text-[#B44722]" />
              <span className="hidden sm:inline">Scan</span>
            </button>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                socraticMode
                  ? "Ask a question or snap a photo — I'll guide you step by step..."
                  : "Ask your PDFs, derive a formula, or check a past question..."
              }
              className="flex-1 px-4 py-2.5 rounded-[12px] bg-[#F6F2E9] border border-[#1C1B19]/[0.12] text-[14px] focus:outline-none focus:border-[#B44722]"
            />
            <GlassButton
              variant="tinted"
              type="submit"
              disabled={aiThinking || (!prompt.trim() && !pendingPhoto)}
            >
              <ArrowUp className="w-4 h-4" />
            </GlassButton>
          </form>
        </div>
      </div>

      {/* Add Personal Note Modal */}
      <GlassModal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        title="Add personal study note"
        subtitle="Saved privately to your account and immediately available to EduClass AI."
      >
        <form onSubmit={handleAddNote} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Note title</label>
            <input
              type="text"
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="e.g. Calculus Turning Points Summary"
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Subject</label>
            <select
              value={noteSubject}
              onChange={(e) => setNoteSubject(e.target.value)}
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
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">
              Note content or pasted excerpt
            </label>
            <textarea
              required
              rows={5}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Paste formulas, teacher notes, or past paper questions here..."
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="ghost" size="sm" onClick={() => setNoteModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="tinted">
              Save note
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </motion.div>
  );
}
