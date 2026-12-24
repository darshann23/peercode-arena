"use client";

import React, { useEffect, useRef } from "react";
import Editor, { OnMount } from "@monaco-editor/react";

export interface RemoteCursor {
  socketId: string;
  userId: string;
  fullName: string;
  avatarColor: string;
  lineNumber: number;
  column: number;
}

interface CodeEditorProps {
  value: string;
  language: string;
  fontSize?: number;
  onChange: (nextCode: string) => void;
  onCursorMove?: (lineNumber: number, column: number) => void;
  remoteCursors?: RemoteCursor[];
  theme?: "vs-dark" | "light";
}

const MONACO_LANG_MAP: Record<string, string> = {
  javascript: "javascript",
  python: "python",
  java: "java",
  cpp: "cpp",
  sql: "sql",
};

export function CodeEditor({
  value,
  language,
  fontSize = 14,
  onChange,
  onCursorMove,
  remoteCursors = [],
  theme = "vs-dark",
}: CodeEditorProps) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const monacoRef = useRef<Parameters<OnMount>[1] | null>(null);
  const decorationsRef = useRef<string[]>([]);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    editor.onDidChangeCursorPosition((e) => {
      onCursorMove?.(e.position.lineNumber, e.position.column);
    });
  };

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const newDecorations = remoteCursors.map((cursor) => ({
      range: new monaco.Range(
        cursor.lineNumber,
        cursor.column,
        cursor.lineNumber,
        cursor.column + 1
      ),
      options: {
        className: "border-l-2 border-emerald-400 bg-emerald-500/20",
        hoverMessage: {
          value: `**${cursor.fullName}** (Ln ${cursor.lineNumber}, Col ${cursor.column})`,
        },
      },
    }));

    decorationsRef.current = editor.deltaDecorations(
      decorationsRef.current,
      newDecorations
    );
  }, [remoteCursors]);

  return (
    <div className="h-full w-full overflow-hidden">
      <Editor
        height="100%"
        language={MONACO_LANG_MAP[language] || "javascript"}
        value={value}
        theme={theme}
        onMount={handleMount}
        onChange={(val) => onChange(val ?? "")}
        options={{
          minimap: { enabled: false },
          fontSize,
          fontFamily: "var(--font-jetbrains-mono), JetBrains Mono, monospace",
          fontLigatures: true,
          tabSize: 2,
          scrollBeyondLastLine: false,
          automaticLayout: true,
          padding: { top: 12, bottom: 12 },
          smoothScrolling: true,
          cursorBlinking: "smooth",
        }}
      />
    </div>
  );
}
