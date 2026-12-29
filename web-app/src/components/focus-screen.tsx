"use client";
import { ToolsButton } from "@/components/tools";

import { X } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useStudyClock } from "@/lib/hooks";
import { IconButton } from "./ui";

/** Full screen practice with nothing else on it. */
export function FocusScreen({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  useStudyClock();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 bg-bg">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-3 py-2">
          <IconButton label="Back to practice" onClick={() => router.push("/app/practice")}>
            <X className="size-6" />
          </IconButton>
          <h1 className="text-[18px]">{title}</h1><div className="ml-auto"><ToolsButton /></div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-5 pt-5">{children}</main>
    </div>
  );
}
