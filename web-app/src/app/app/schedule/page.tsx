"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ClassesView } from "@/components/views/classes-view";
import { useEduClass } from "@/lib/educlass-store";

export default function AssignedSchedulePage() {
  const router = useRouter();
  const { currentPrefs, togglePrefItem, askEduClassAi } = useEduClass();

  function handleOpenInAi(pdfId: string, prompt: string) {
    if (!currentPrefs.activeCuratedPdfIds.includes(pdfId)) {
      togglePrefItem("activeCuratedPdfIds", pdfId);
    }
    void askEduClassAi(prompt, "chat");
    router.push("/app/studio");
  }

  return <ClassesView initialSubTab="assigned" onOpenInAi={handleOpenInAi} />;
}
