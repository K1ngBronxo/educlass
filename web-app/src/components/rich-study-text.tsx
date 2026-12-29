"use client";

import React, { useMemo } from "react";
import katex from "katex";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderLatex(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return escapeHtml(expr);
  }
}

function formatInline(line: string): string {
  // Split around inline math $...$ or \(...\)
  const tokens: string[] = [];
  let cursor = 0;
  const regex = /\$([^$\n]+?)\$|\\\((.+?)\\\)/g;
  let m: RegExpExecArray | null;

  while ((m = regex.exec(line)) !== null) {
    if (m.index > cursor) {
      tokens.push(formatInlinePlain(line.slice(cursor, m.index)));
    }
    const mathExpr = m[1] ?? m[2] ?? "";
    tokens.push(renderLatex(mathExpr, false));
    cursor = regex.lastIndex;
  }
  if (cursor < line.length) {
    tokens.push(formatInlinePlain(line.slice(cursor)));
  }
  return tokens.join("");
}

function formatInlinePlain(segment: string): string {
  let s = escapeHtml(segment);
  // Inline code
  s = s.replace(
    /`([^`]+)`/g,
    '<code class="font-mono-num text-[0.88em] px-1.5 py-0.5 rounded-[5px] bg-[#EEE9DF] text-[#1C1B19]">$1</code>',
  );
  // Bold
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-[#1C1B19]">$1</strong>');
  // Italic
  s = s.replace(/\*([^*\n]+)\*/g, '<em class="italic">$1</em>');
  return s;
}

function renderMarkdownWithKatex(content: string): string {
  if (!content) return "";

  // Extract display math blocks $$...$$ or \[...\] first
  const displayBlocks: string[] = [];
  const withPlaceholders = content.replace(
    /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g,
    (_, d1, d2) => {
      const idx = displayBlocks.length;
      displayBlocks.push(renderLatex(d1 ?? d2 ?? "", true));
      return `\n@@DISPLAY_MATH_${idx}@@\n`;
    },
  );

  const lines = withPlaceholders.split("\n");
  const htmlParts: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      htmlParts.push("</ul>");
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      closeList();
      continue;
    }

    const mathMatch = trimmed.match(/^@@DISPLAY_MATH_(\d+)@@$/);
    if (mathMatch) {
      closeList();
      const idx = Number(mathMatch[1]);
      htmlParts.push(
        `<div class="my-3 py-2.5 px-3 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.07] overflow-x-auto text-center">${displayBlocks[idx]}</div>`,
      );
      continue;
    }

    if (trimmed.startsWith("### ")) {
      closeList();
      htmlParts.push(
        `<h4 class="font-display text-[17px] font-medium text-[#1C1B19] mt-3.5 mb-1.5">${formatInline(trimmed.slice(4))}</h4>`,
      );
      continue;
    }
    if (trimmed.startsWith("## ")) {
      closeList();
      htmlParts.push(
        `<h3 class="font-display text-[19px] font-medium text-[#1C1B19] mt-4 mb-1.5">${formatInline(trimmed.slice(3))}</h3>`,
      );
      continue;
    }

    if (/^([•\-*]|\d+\.)\s+/.test(trimmed)) {
      if (!inList) {
        htmlParts.push('<ul class="my-2 space-y-1.5 pl-4 list-disc marker:text-[#B44722]">');
        inList = true;
      }
      const itemBody = trimmed.replace(/^([•\-*]|\d+\.)\s+/, "");
      htmlParts.push(`<li class="leading-relaxed">${formatInline(itemBody)}</li>`);
      continue;
    }

    closeList();
    htmlParts.push(`<p class="my-1.5 leading-relaxed">${formatInline(trimmed)}</p>`);
  }

  closeList();
  return htmlParts.join("");
}

export function RichStudyText({
  content,
  className = "",
}: {
  content: string;
  className?: string;
}) {
  const html = useMemo(() => renderMarkdownWithKatex(content), [content]);
  return (
    <div
      className={`text-[14px] text-[#1C1B19] break-words ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
