import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { stripFontFamilyFromHtml } from "./sanitize-rich-text-font";
import { RichTextEditor } from "@/features/admin/components/tours/builder/rich-text-editor";

describe("stripFontFamilyFromHtml", () => {
  it("strips external font-family declarations while preserving headings, lists, links, and bold/italic", () => {
    const pasted =
      '<h2 style="font-family: &quot;Open Sans&quot;, Helvetica, Arial, sans-serif; font-weight: 700;">Itinerary</h2>' +
      '<ul style="font-family: Arial, sans-serif;"><li><strong>Pick-up</strong> from hotel</li></ul>' +
      '<p style="color: rgb(85, 85, 85); font-family: Georgia, serif;"><a href="https://example.com">Details</a></p>' +
      '<font face="Times New Roman">Legacy text</font>';

    const cleaned = stripFontFamilyFromHtml(pasted);
    expect(cleaned).not.toMatch(/font-family/i);
    expect(cleaned).not.toMatch(/Open Sans/i);
    expect(cleaned).not.toMatch(/face=/i);
    expect(cleaned).toContain("font-weight: 700");
    expect(cleaned).toContain("<strong>Pick-up</strong>");
    expect(cleaned).toContain('<a href="https://example.com">Details</a>');
    expect(cleaned).toContain("Legacy text");
  });
});

describe("RichTextEditor global font enforcement", () => {
  it("strips inline font-family on initial mount, enforces global font-sans, and has no font selector", () => {
    const onChange = vi.fn();
    render(
      <RichTextEditor
        data-testid="itinerary-editor"
        value='<p style="font-family: Comic Sans MS, cursive;">Hello <b>ATV</b></p>'
        onChange={onChange}
      />
    );

    const editor = screen.getByTestId("itinerary-editor");
    expect(editor.className).toContain("font-sans");
    expect(editor.className).toContain("[&_*]:!font-sans");
    expect(editor.innerHTML).not.toMatch(/font-family/i);
    expect(editor.innerHTML).toContain("<b>ATV</b>");

    // Formatting toolbar keeps headings/bold/italic/underline/lists/link and has no font selector
    expect(screen.getByRole("button", { name: "Bold" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Italic" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Underline" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Bullet List" })).toBeTruthy();
    expect(screen.queryByRole("combobox", { name: /font/i })).toBeNull();
  });

  it("strips font-family when pasting external HTML", () => {
    const onChange = vi.fn();
    const execSpy = vi.fn();
    document.execCommand = execSpy;

    render(
      <RichTextEditor
        data-testid="itinerary-editor"
        value=""
        onChange={onChange}
      />
    );

    const editor = screen.getByTestId("itinerary-editor");
    fireEvent.paste(editor, {
      clipboardData: {
        getData: (type: string) =>
          type === "text/html"
            ? '<p style="font-family: Times New Roman, serif; font-weight: 700;">Pasted Text</p>'
            : "Pasted Text",
      },
    });

    expect(execSpy).toHaveBeenCalledWith(
      "insertHTML",
      false,
      expect.not.stringMatching(/font-family/i)
    );
  });
});
