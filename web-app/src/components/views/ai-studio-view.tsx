"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUp,
  BookOpen,
  Check,
  FilePlus2,
  FileText,
  Layers,
  ListChecks,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { APPLE_EASE, GlassButton, GlassModal, SubjectPill } from "@/components/glass-ui";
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
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteSubject, setNoteSubject] = useState("emaths");
  const [noteBody, setNoteBody] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeCount =
    currentPrefs.activeCuratedPdfIds.length + mySources.filter((s) => s.isActive).length;

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus(`Reading ${file.name}...`);

    try {
      let extracted = "";
      if (file.type === "text/plain" || file.name.endsWith(".md") || file.name.endsWith(".txt")) {
        extracted = await file.text();
      } else {
        // Lightweight client-side text extraction for PDFs (extracts readable ASCII/UTF-8 text runs)
        const buf = await file.arrayBuffer();
        const raw = new TextDecoder("latin1").decode(buf);
        const matches = raw.match(/\(([^()]{3,200})\)/g) ?? [];
        const cleaned = matches
          .map((m) => m.slice(1, -1).replace(/\\[()\\]/g, ""))
          .filter((s) => /[a-zA-Z]{3,}/.test(s))
          .join("\n");
        extracted =
          cleaned.length > 40
            ? cleaned
            : `Uploaded PDF document: ${file.name} (${Math.ceil(file.size / 1024)} KB). Ready for WASSCE study questions and summaries.`;
      }

      addUploadedPdf(
        currentUser?.focusSubjects[0] ?? "core_maths",
        file.name.replace(/\.(pdf|txt|md)$/i, ""),
        file.name,
        file.size,
        extracted,
      );
      setUploadStatus(`Added "${file.name}" to your active Notebook sources.`);
      setTimeout(() => setUploadStatus(""), 3500);
    } catch {
      setUploadStatus("Could not read file. Try a text-based PDF or .txt note.");
    } finally {
      e.target.value = "";
    }
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim() || !noteBody.trim()) return;
    addTextNote(noteSubject, noteTitle, noteBody);
    setNoteTitle("");
    setNoteBody("");
    setNoteModalOpen(false);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || aiThinking) return;
    const text = prompt;
    setPrompt("");
    await askEduClassAi(text, "chat");
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="grid lg:grid-cols-12 gap-5 pb-6"
    >
      {/* Left Rail: Per-UID NotebookLM Sources */}
      <div className="lg:col-span-4 space-y-4">
        <div className="paper-card rounded-[20px] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-[19px] font-medium">Notebook sources</h2>
              <p className="font-mono-num text-[11px] text-[#7D776F]">
                {activeCount} active for Gemini Helium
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
                title="Upload PDF or text note"
              >
                <Upload className="w-3.5 h-3.5" />
                PDF
              </GlassButton>
              <GlassButton variant="tinted" size="sm" onClick={() => setNoteModalOpen(true)}>
                <FilePlus2 className="w-3.5 h-3.5" />
                Note
              </GlassButton>
            </div>
          </div>

          {uploadStatus && (
            <div className="px-3 py-2 rounded-[10px] bg-[#E7EFEA] text-[#2D5947] text-[12px]">
              {uploadStatus}
            </div>
          )}

          {/* Student's Personal Uploaded PDFs & Notes */}
          {mySources.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-[#7D776F]">Your personal sources</p>
              {mySources.map((src) => (
                <div
                  key={src.id}
                  className={`flex items-center gap-2.5 p-2.5 rounded-[12px] border transition-colors ${
                    src.isActive
                      ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                      : "bg-[#F6F2E9] text-[#1C1B19] border-[#1C1B19]/[0.08]"
                  }`}
                >
                  <button
                    onClick={() => toggleSourceActive(src.id)}
                    className="flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded-[5px] flex items-center justify-center shrink-0 ${
                        src.isActive ? "bg-[#B44722] text-white" : "border border-[#1C1B19]/25"
                      }`}
                    >
                      {src.isActive && <Check className="w-3 h-3" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-medium truncate">{src.title}</p>
                      <p
                        className={`text-[10.5px] ${
                          src.isActive ? "text-[#FDFCF9]/70" : "text-[#7D776F]"
                        }`}
                      >
                        {src.kind === "pdf_upload" ? "Uploaded PDF" : "Personal note"} ·{" "}
                        {subjectById(src.subjectId).label}
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => deleteSource(src.id)}
                    aria-label="Delete source"
                    className={`p-1 rounded hover:bg-white/10 cursor-pointer ${
                      src.isActive ? "text-[#FDFCF9]/70" : "text-[#7D776F]"
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Curated WASSCE Study Packs */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-[#7D776F]">Curated WASSCE PDF packs</p>
            <div className="max-h-[300px] overflow-y-auto space-y-1.5 pr-1">
              {CURATED_PDFS.map((pdf) => {
                const active = currentPrefs.activeCuratedPdfIds.includes(pdf.id);
                return (
                  <button
                    key={pdf.id}
                    onClick={() => togglePrefItem("activeCuratedPdfIds", pdf.id)}
                    className={`w-full flex items-center gap-2.5 p-2.5 rounded-[12px] border text-left cursor-pointer transition-colors ${
                      active
                        ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                        : "bg-[#F6F2E9] text-[#1C1B19] border-[#1C1B19]/[0.08] hover:border-[#1C1B19]/20"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-[5px] flex items-center justify-center shrink-0 ${
                        active ? "bg-[#B44722] text-white" : "border border-[#1C1B19]/25"
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-medium truncate">{pdf.title}</p>
                      <p
                        className={`text-[10.5px] ${
                          active ? "text-[#FDFCF9]/70" : "text-[#7D776F]"
                        }`}
                      >
                        {subjectById(pdf.subjectId).label} · {pdf.wassceTag}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Right Workspace: Gemini Helium NotebookLM Chat & Studio Tools */}
      <div className="lg:col-span-8 flex flex-col gap-4">
        {/* Seamless AI Studio Banner matched to sampled #EEE9DF sand */}
        <div className="relative rounded-[20px] overflow-hidden border border-[#1C1B19]/[0.08] bg-[#EEE9DF] min-h-[126px] flex items-center">
          <div
            className="hidden sm:block absolute right-0 top-0 bottom-0 w-[44%] pointer-events-none"
            style={{
              maskImage: "linear-gradient(to right, transparent 0%, black 34%, black 100%)",
              WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 34%, black 100%)",
            }}
          >
            <img
              src="/images/ai_studio_banner.jpg"
              alt=""
              className="w-full h-full object-cover object-right"
            />
          </div>
          <div className="relative z-10 p-5 flex-1">
            <div className="flex items-center gap-2 text-[11.5px] font-medium text-[#2D5947]">
              <span className="w-2 h-2 rounded-full bg-[#2D5947]" />
              NotebookLM Studio · gemini-helium
            </div>
            <h1 className="font-display text-[25px] font-medium mt-1">EduClass AI</h1>
            <p className="text-[13px] text-[#57534E] mt-0.5">
              {activeCount} active source{activeCount === 1 ? "" : "s"} grounded for{" "}
              {currentUser?.displayName}
            </p>
          </div>
        </div>

        {/* One-Click NotebookLM Studio Generators */}
        <div className="flex flex-wrap items-center gap-2">
          <GlassButton
            variant="clear"
            size="sm"
            disabled={aiThinking}
            onClick={() =>
              askEduClassAi("Generate a WASSCE Study Guide from my active sources.", "study_guide")
            }
          >
            <BookOpen className="w-3.5 h-3.5 text-[#2D5947]" />
            Study guide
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
            Practice quiz
          </GlassButton>
          {myAiMessages.length > 0 && (
            <button
              onClick={clearAiChat}
              className="ml-auto text-[12px] text-[#7D776F] hover:text-[#1C1B19] cursor-pointer px-2 py-1"
            >
              Clear thread
            </button>
          )}
        </div>

        {/* Chat Stream */}
        <div className="paper-card rounded-[20px] p-4 sm:p-5 flex flex-col min-h-[400px] max-h-[540px]">
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {myAiMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-10">
                <img src="/icons/notebook.png" alt="" className="w-12 h-12 mb-3" />
                <h3 className="font-display text-[19px] font-medium">
                  Ask anything across your active sources
                </h3>
                <p className="text-[13px] text-[#57534E] max-w-md mt-1">
                  Toggle WASSCE PDFs or upload your own class notes on the left, then ask for
                  step-by-step derivations, WAEC marking tips, study guides, or flashcards.
                </p>
              </div>
            ) : (
              myAiMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.role === "user" ? (
                    <div className="max-w-[82%] rounded-[16px] rounded-br-[4px] bg-[#B44722] text-[#FDFCF9] px-4 py-2.5 text-[14px] leading-relaxed">
                      {msg.text}
                    </div>
                  ) : (
                    <div className="max-w-[92%] rounded-[16px] rounded-tl-[4px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#2D5947]">
                          <Sparkles className="w-3.5 h-3.5" />
                          EduClass Tutor
                        </span>
                        <span className="font-mono-num text-[10.5px] text-[#7D776F]">
                          {msg.modelLabel ?? "gemini-helium"}
                        </span>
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
                Gemini Helium is reading your active notebook sources...
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="mt-4 pt-3 border-t border-[#1C1B19]/[0.08] flex gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask your PDFs, derive a formula, or check a WASSCE past question..."
              className="flex-1 px-4 py-2.5 rounded-[12px] bg-[#F6F2E9] border border-[#1C1B19]/[0.12] text-[14px] focus:outline-none focus:border-[#B44722]"
            />
            <GlassButton variant="tinted" type="submit" disabled={aiThinking || !prompt.trim()}>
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
        subtitle="Saved directly to your student UID and immediately available to EduClass AI."
      >
        <form onSubmit={handleAddNote} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Note title</label>
            <input
              type="text"
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="e.g. Chemistry Organic Functional Groups"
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
              Notes, definitions, or past questions
            </label>
            <textarea
              required
              rows={5}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Paste your class notes here..."
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>
          <GlassButton variant="tinted" type="submit" className="w-full">
            Save to my Notebook sources
          </GlassButton>
        </form>
      </GlassModal>
    </motion.div>
  );
}
