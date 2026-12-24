"use client";

import React from "react";

export function MarkdownRenderer({ content }: { content: string }) {
  const blocks = content.split(/```[\w]*\n?([\s\S]*?)```/g);

  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      {blocks.map((block, idx) => {
        if (idx % 2 === 1) {
          return (
            <pre
              key={idx}
              className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 p-3 text-xs font-mono"
            >
              <code>{block.trim()}</code>
            </pre>
          );
        }
        return block.split("\n").map((line, lIdx) => {
          const trimmed = line.trim();
          if (!trimmed) return null;
          if (trimmed.startsWith("### ")) {
            return (
              <h4
                key={`${idx}-${lIdx}`}
                className="text-sm font-semibold text-slate-900 dark:text-white pt-2"
              >
                {trimmed.slice(4)}
              </h4>
            );
          }
          if (trimmed.startsWith("- ") || /^\d+\.\s/.test(trimmed)) {
            return (
              <div key={`${idx}-${lIdx}`} className="flex gap-2 pl-2 text-xs sm:text-sm">
                <span className="text-indigo-400 font-mono">•</span>
                <span>{formatInline(trimmed.replace(/^-\s+|^\d+\.\s+/, ""))}</span>
              </div>
            );
          }
          return <p key={`${idx}-${lIdx}`}>{formatInline(trimmed)}</p>;
        });
      })}
    </div>
  );
}

function formatInline(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 text-xs font-mono text-indigo-600 dark:text-indigo-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}
