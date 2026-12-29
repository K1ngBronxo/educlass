"use client";

import { BuiltinActionType, parseMessage, Renderer } from "@openuidev/react-lang";
import { memo, useState } from "react";
import { Surface } from "./tools";
import { readSurface } from "@/lib/toolkit";
import { keepLatex } from "@/lib/formula";
import { library } from "@/lib/openui";
import { StudyText } from "./study-text";
import { Thinking } from "./ui";

/** A tutor reply drawn from OpenUI Lang. Older replies, and any that arrive as text, show as text. */
export const VisualReply = memo(function VisualReply({ text, streaming = false, onAsk }: { text: string; streaming?: boolean; onAsk?: (text: string) => void }) {
  const [drawn, setDrawn] = useState(true);
  const surface = !streaming && readSurface(text);
  if (surface) return <Surface messages={surface} />;
  return (
    <div className="min-w-0">
      <Renderer
        response={keepLatex(text)}
        library={library}
        isStreaming={streaming}
        onAction={(event) => {
          if (event.type === BuiltinActionType.ContinueConversation) onAsk?.(event.humanFriendlyMessage);
        }}
        onParseResult={(result) => setDrawn(Boolean(result?.root))}
      />
      {!drawn && (streaming ? <Thinking label="Thinking" /> : <StudyText text={parseMessage(text).content ?? text} className="max-w-[62ch] text-[17px]" />)}
    </div>
  );
});
