"use client";

import katex from "katex";
import { memo, useMemo } from "react";

const escape = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function math(expr: string, display: boolean): string {
  try {
    return katex.renderToString(expr.trim(), { displayMode: display, throwOnError: false, strict: false });
  } catch {
    return escape(expr);
  }
}

const plain = (t: string) =>
  escape(t)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?!\w)/g, "$1<em>$2</em>");

/** Everything is escaped before any tag is added, so model or student text can never inject HTML. */
export function toHtml(content: string): string {
  const held: string[] = [];
  const hold = (html: string) => `\u0000${held.push(html) - 1}\u0000`;

  const source = content
    .replace(/\u0000/g, "")
    .replace(/```\w*\n?([\s\S]*?)(```|$)/g, (_, code: string) => `\n${hold(`<pre>${escape(code.trimEnd())}</pre>`)}\n`)
    .replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g, (_, a?: string, b?: string) =>
      `\n${hold(`<div class="math-block">${math(a ?? b ?? "", true)}</div>`)}\n`,
    )
    // A price such as "$5 and $10" is not maths: the dollar must hug its contents.
    .replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)|\\\((.+?)\\\)/g, (_, a?: string, b?: string) => hold(math(a ?? b ?? "", false)));

  const out: string[] = [];
  let list: "ul" | "ol" | null = null;
  const end = () => {
    if (list) out.push(`</${list}>`);
    list = null;
  };

  for (const raw of source.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = line.match(/^[•\-*]\s+(.*)$/);
    const numbered = line.match(/^(\d+)[.)]\s+(.*)$/);
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    if (bullet || numbered) {
      const kind = bullet ? "ul" : "ol";
      if (list !== kind) {
        end();
        out.push(numbered ? `<ol start="${numbered[1]}">` : "<ul>");
        list = kind;
      }
      out.push(`<li>${plain(bullet ? bullet[1] : numbered![2])}</li>`);
      continue;
    }
    end();
    if (heading) out.push(`<h4>${plain(heading[1])}</h4>`);
    else if (/^\u0000\d+\u0000$/.test(line) && /^<(div|pre)/.test(held[Number(line.slice(1, -1))])) out.push(line);
    else out.push(`<p>${plain(line)}</p>`);
  }
  end();
  return out.join("").replace(/\u0000(\d+)\u0000/g, (_, i: string) => held[Number(i)]);
}

import { useGradualText } from "@/lib/gradual";

export const StudyText = memo(function StudyText({ text, className = "" }: { text: string; className?: string }) {
  const html = useMemo(() => toHtml(text), [text]);
  return <div className={`prose-study ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
});

/** Reveals AI replies smoothly like natural typing with a live caret instead of copy-paste dumps. */
export const GradualStudyText = memo(function GradualStudyText({
  text,
  streaming = false,
  startEmpty = false,
  className = "",
}: {
  text: string;
  streaming?: boolean;
  startEmpty?: boolean;
  className?: string;
}) {
  const { shown, typing } = useGradualText(text, streaming, { startEmpty });
  const html = useMemo(() => toHtml(shown), [shown]);
  return (
    <div className={`prose-study ${typing ? "typing-live" : ""} ${className}`}>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      {typing && <span className="typing-caret" aria-hidden="true" />}
    </div>
  );
});
