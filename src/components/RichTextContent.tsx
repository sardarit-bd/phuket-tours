"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { isRichHtmlContent, sanitizeRichTextHtml } from "@/lib/rich-text-sanitizer";

/**
 * Single authoritative typography & spacing contract for rich-text Description
 * and Itinerary content across the Editor, Builder Preview, Public Tour Details,
 * and Admin Tour Details. Uses the website's global font (`Roboto`).
 */
export const RICH_TEXT_CONTENT_CLASSNAME = [
  "font-sans text-sm leading-[1.6] tracking-normal text-[#334155]",
  "[&_*]:!font-sans",
  "[&_h2]:text-base [&_h2]:font-bold [&_h2]:text-[#18282A] [&_h2]:mt-5 [&_h2]:mb-2 [&_h2:first-child]:mt-0",
  "[&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-[#18282A] [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3:first-child]:mt-0",
  "[&_p]:mb-3 [&_p:last-child]:mb-0 [&_p]:leading-relaxed",
  "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-3 [&_ul]:space-y-1.5 [&_ul_ul]:my-1.5 [&_ul_ul]:list-[circle]",
  "[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-3 [&_ol]:space-y-1.5 [&_ol_ol]:my-1.5",
  "[&_li]:leading-relaxed",
  "[&_strong]:font-semibold [&_strong]:text-[#18282A]",
  "[&_em]:italic",
  "[&_u]:underline [&_u]:underline-offset-2",
  "[&_a]:text-[#176779] [&_a]:underline [&_a]:underline-offset-2 [&_a]:hover:text-[#125261]",
].join(" ");

export interface RichTextContentProps {
  content?: string | null;
  className?: string;
  emptyFallback?: React.ReactNode;
  "data-testid"?: string;
}

export function RichTextContent({
  content,
  className,
  emptyFallback = null,
  "data-testid": testId,
}: RichTextContentProps) {
  const raw = typeof content === "string" ? content.trim() : "";
  if (!raw) {
    return <>{emptyFallback}</>;
  }

  if (isRichHtmlContent(raw)) {
    const sanitized = sanitizeRichTextHtml(raw);
    if (!sanitized) {
      return <>{emptyFallback}</>;
    }
    return (
      <div
        data-testid={testId}
        className={cn(RICH_TEXT_CONTENT_CLASSNAME, className)}
        dangerouslySetInnerHTML={{ __html: sanitized }}
      />
    );
  }

  // Legacy plain-text content: preserve original line breaks with identical global typography
  return (
    <p
      data-testid={testId}
      className={cn(
        "font-sans text-sm leading-relaxed text-[#334155] whitespace-pre-line",
        className
      )}
    >
      {raw}
    </p>
  );
}
