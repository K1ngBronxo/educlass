"use client";

import { BuiltinActionType, parseMessage, Renderer } from "@openuidev/react-lang";
import { memo, useMemo, useState } from "react";
import { Surface } from "./tools";
import { readSurface } from "@/lib/toolkit";
import { keepLatex } from "@/lib/formula";
import { library } from "@/lib/openui";
import { GradualStudyText, StudyText } from "./study-text";
import { Thinking } from "./ui";

const OPENUI_LINE = /^\s*root\s*=\s*[A-Z]\w*\s*\(/m;

function looksLikeOpenUI(text: string): boolean {
  return OPENUI_LINE.test(text);
}

/** A tutor reply drawn from OpenUI Lang or gradual Markdown/LaTeX. Never drops or hides past replies. */
export const VisualReply = memo(function VisualReply({
  text,
  streaming = false,
  onAsk,
}: {
  text: string;
  streaming?: boolean;
  onAsk?: (text: string) => void;
}) {
  const [drawn, setDrawn] = useState(false);
  const surface = !streaming && readSurface(text);
  const isOpenUI = useMemo(() => looksLikeOpenUI(text), [text]);
  if (surface) return <Surface messages={surface} />;
  if (!isOpenUI) {
    if (streaming) return <GradualStudyText text={text} streaming className="max-w-[62ch] text-[17px]" />;
    return <StudyText text={text} className="max-w-[62ch] text-[17px]" />;
  }
  const fallbackText = parseMessage(text).content?.trim() || text;
  return (
    <div className="min-w-0">
      <Renderer
        response={keepLatex(text)}
        library={library}
        isStreaming={streaming}
        onAction={(event) => {
          if (event.type === BuiltinActionType.ContinueConversation) onAsk?.(event.humanFriendlyMessage);
        }}
        onParseResult={(result) => {
          const hasRoot = Boolean(result?.root && (!Array.isArray((result.root as { children?: unknown[] }).children) || (result.root as { children?: unknown[] }).children!.length > 0));
          setDrawn(hasRoot);
        }}
      />
      {!drawn &&
        (streaming ? (
          <Thinking label="Thinking" />
        ) : (
          <StudyText text={fallbackText} className="max-w-[62ch] text-[17px]" />
        ))}
    </div>
  );
});
