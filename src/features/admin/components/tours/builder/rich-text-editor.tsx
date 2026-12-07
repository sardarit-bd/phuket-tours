"use client";

import * as React from "react";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Heading2,
  Heading3,
  Pilcrow,
  Link as LinkIcon,
} from "lucide-react";
import {
  isRichHtmlContent,
  plainTextToRichHtml,
  sanitizeRichTextHtml,
} from "@/lib/rich-text-sanitizer";
import { RICH_TEXT_CONTENT_CLASSNAME } from "@/components/RichTextContent";

export interface RichTextEditorProps {
  id?: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  "data-testid"?: string;
}

export function RichTextEditor({
  id,
  value,
  onChange,
  placeholder = "Write your package description...",
  "data-testid": testId,
}: RichTextEditorProps) {
  const editorRef = React.useRef<HTMLDivElement>(null);
  const lastHtmlRef = React.useRef<string | null>(null);

  // Sync external value on initial mount (remount after step switch) and on external updates
  React.useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const sanitized = isRichHtmlContent(value)
      ? sanitizeRichTextHtml(value)
      : plainTextToRichHtml(value);
    if (lastHtmlRef.current === null || (value !== lastHtmlRef.current && el.innerHTML !== sanitized)) {
      el.innerHTML = sanitized;
      lastHtmlRef.current = sanitized;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const html = sanitizeRichTextHtml(el.innerHTML);
    lastHtmlRef.current = html;
    onChange(html);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const clipboard = e.clipboardData;
    if (!clipboard) return;
    const pastedHtml = clipboard.getData("text/html");
    const pastedText = clipboard.getData("text/plain");
    if (!pastedHtml && !pastedText) return;
    e.preventDefault();
    const cleaned = pastedHtml
      ? sanitizeRichTextHtml(pastedHtml)
      : plainTextToRichHtml(pastedText);
    if (cleaned && typeof document !== "undefined" && typeof document.execCommand === "function") {
      document.execCommand("insertHTML", false, cleaned);
    }
    emitChange();
  };

  const exec = (command: string, commandValue?: string) => {
    const lower = command.toLowerCase();
    if (lower === "fontname" || lower === "fontsize" || lower === "forecolor" || lower === "backcolor") {
      return;
    }
    editorRef.current?.focus();
    if (typeof document !== "undefined" && typeof document.execCommand === "function") {
      document.execCommand(command, false, commandValue);
    }
    emitChange();
  };

  const handleInsertLink = () => {
    const url = typeof window !== "undefined" ? window.prompt("Enter link URL (https://...):") : null;
    if (url && url.trim()) {
      exec("createLink", url.trim());
    }
  };

  const toolbarButtons = [
    { label: "Heading 2", icon: Heading2, onClick: () => exec("formatBlock", "H2") },
    { label: "Heading 3", icon: Heading3, onClick: () => exec("formatBlock", "H3") },
    { label: "Paragraph", icon: Pilcrow, onClick: () => exec("formatBlock", "P") },
    { label: "Bold", icon: Bold, onClick: () => exec("bold") },
    { label: "Italic", icon: Italic, onClick: () => exec("italic") },
    { label: "Underline", icon: Underline, onClick: () => exec("underline") },
    { label: "Bullet List", icon: List, onClick: () => exec("insertUnorderedList") },
    { label: "Numbered List", icon: ListOrdered, onClick: () => exec("insertOrderedList") },
    { label: "Insert Link", icon: LinkIcon, onClick: handleInsertLink },
  ];

  const isEmpty = !value || value.replace(/<[^>]*>/g, "").trim().length === 0;

  return (
    <div className="overflow-hidden rounded-xl border border-[#E5EAED] bg-white focus-within:border-[#176779] focus-within:ring-2 focus-within:ring-[#176779]/15 transition-colors">
      {/* Formatting Toolbar */}
      <div
        className="flex flex-wrap items-center gap-1 border-b border-[#F1F5F9] bg-[#FAFAFC] px-2.5 py-2"
        role="toolbar"
        aria-label="Description formatting"
      >
        {toolbarButtons.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.label}
              type="button"
              title={btn.label}
              aria-label={btn.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={btn.onClick}
              className="rounded-lg p-1.5 text-[#475569] hover:bg-[#E8F6F8] hover:text-[#125261] transition-colors cursor-pointer"
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>

      {/* Editable Content Area */}
      <div className="relative">
        {isEmpty && (
          <div className="pointer-events-none absolute left-4 top-3.5 text-sm text-[#94A3B8]">
            {placeholder}
          </div>
        )}
        <div
          id={id}
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Package Description"
          data-testid={testId}
          onInput={emitChange}
          onBlur={emitChange}
          onPaste={handlePaste}
          className={`min-h-[240px] px-4 py-3.5 focus:outline-none ${RICH_TEXT_CONTENT_CLASSNAME}`}
        />
      </div>
    </div>
  );
}
