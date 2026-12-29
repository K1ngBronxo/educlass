"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { LibraryView } from "@/components/views/library-view";
import { useEduClass } from "@/lib/educlass-store";

export default function QuizzesPage() {
  const router = useRouter();
  const { currentPrefs, togglePrefItem, askEduClassAi } = useEduClass();

  function handleOpenInAi(pdfId: string, prompt: string) {
    if (!currentPrefs.activeCuratedPdfIds.includes(pdfId)) {
      togglePrefItem("activeCuratedPdfIds", pdfId);
    }
    void askEduClassAi(prompt, "chat");
    router.push("/app/studio");
  }

  return <LibraryView initialSubTab="quizzes" onOpenInAi={handleOpenInAi} />;
}
