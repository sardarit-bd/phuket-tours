import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  plainTextToRichHtml,
  sanitizeRichTextHtml,
} from "./rich-text-sanitizer";
import { RichTextContent } from "@/components/RichTextContent";
import { RichTextEditor } from "@/features/admin/components/tours/builder/rich-text-editor";

describe("sanitizeRichTextHtml", () => {
  it("strips Word/Google Docs/website inline styles, classes, and fonts while converting semantic bold/italic/underline", () => {
    const dirty =
      '<h1 class="MsoNormal" style="font-family: Calibri, sans-serif; font-size: 30px; color: red; margin: 20px 0;">Overview</h1>' +
      '<p class="MsoNormal" style="margin: 0 0 10px 3em; background-color: yellow; line-height: 2.5;">' +
      '<span style="font-weight: 700; color: #555;">Price:</span> ' +
      '<span style="font-style: italic;">Guided</span> ' +
      '<span style="text-decoration: underline;">Route</span><o:p></o:p></p>' +
      '<ul style="padding: 0; margin-left: 3em;"><li>Step 1</li><li>Step 2</li></ul>' +
      '<p>&nbsp;</p><p><br></p>';

    const clean = sanitizeRichTextHtml(dirty);
    expect(clean).not.toMatch(/style=|class=|font-family|font-size|Calibri|MsoNormal|background-color|margin|padding|o:p/i);
    expect(clean).toContain("<h2>Overview</h2>");
    expect(clean).toContain("<strong>Price:</strong>");
    expect(clean).toContain("<em>Guided</em>");
    expect(clean).toContain("<u>Route</u>");
    expect(clean).toContain("<ul><li>Step 1</li><li>Step 2</li></ul>");
    expect(clean).not.toContain("<p></p>");
  });

  it("removes scripts, iframes, event handlers, and javascript: URLs while preserving safe links", () => {
    const xss =
      '<p onclick="alert(1)">Hello <script>alert(2)</script><iframe src="https://evil.com"></iframe>' +
      '<a href="javascript:alert(3)">Bad Link</a> ' +
      '<a href="https://phukettours.com/atv">Safe Link</a></p>';

    const clean = sanitizeRichTextHtml(xss);
    expect(clean).not.toMatch(/script|iframe|onclick|javascript:/i);
    expect(clean).toContain("Bad Link");
    expect(clean).toContain('href="https://phukettours.com/atv"');
    expect(clean).toContain('rel="noopener noreferrer"');
  });

  it("normalizes plain text into semantic paragraphs with line breaks", () => {
    const html = plainTextToRichHtml("Line one\nLine two\n\nSecond paragraph");
    expect(html).toBe("<p>Line one<br>Line two</p><p>Second paragraph</p>");
  });
});

describe("RichTextContent shared renderer", () => {
  it("renders sanitized HTML with global font-sans and preserves legacy plain text", () => {
    const { rerender } = render(
      <RichTextContent
        data-testid="rt-content"
        content='<p style="font-family: Georgia; font-size: 28px;"><strong>ATV</strong> tour</p>'
      />
    );
    const el = screen.getByTestId("rt-content");
    expect(el.className).toContain("font-sans");
    expect(el.className).toContain("[&_*]:!font-sans");
    expect(el.innerHTML).toBe("<p><strong>ATV</strong> tour</p>");

    rerender(
      <RichTextContent
        data-testid="rt-content"
        content={"Legacy plain text\nSecond line"}
      />
    );
    const plain = screen.getByTestId("rt-content");
    expect(plain.tagName).toBe("P");
    expect(plain.className).toContain("whitespace-pre-line");
    expect(plain.textContent).toContain("Legacy plain text");
  });
});

describe("RichTextEditor normalization on paste & hydration", () => {
  it("normalizes both HTML paste and plain-text paste and keeps toolbar controls", () => {
    const onChange = vi.fn();
    const execSpy = vi.fn();
    document.execCommand = execSpy;

    render(
      <RichTextEditor
        data-testid="editor"
        value='<p style="font-family: Times; font-size: 24px;"><span style="font-weight: 700;">Hi</span></p>'
        onChange={onChange}
      />
    );
    const editor = screen.getByTestId("editor");
    expect(editor.innerHTML).toBe("<p><strong>Hi</strong></p>");

    fireEvent.paste(editor, {
      clipboardData: {
        getData: (t: string) =>
          t === "text/html"
            ? '<p style="font-family: Arial; color: red;">Pasted</p>'
            : "",
      },
    });
    expect(execSpy).toHaveBeenCalledWith("insertHTML", false, "<p>Pasted</p>");

    fireEvent.paste(editor, {
      clipboardData: {
        getData: (t: string) => (t === "text/plain" ? "Plain A\nPlain B" : ""),
      },
    });
    expect(execSpy).toHaveBeenCalledWith("insertHTML", false, "<p>Plain A<br>Plain B</p>");
  });
});
