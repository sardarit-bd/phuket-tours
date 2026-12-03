/**
 * Strips inline `font-family` declarations and legacy `<font face="...">` attributes
 * from rich-text HTML so content always inherits the website's global typography
 * (`var(--font-google-sans-flex), sans-serif`), while preserving headings, bold,
 * italic, underline, lists, links, paragraphs, and other supported formatting.
 */
export function stripFontFamilyFromHtml(html: string): string {
  if (!html) return html;

  let cleaned = html.replace(
    /\sstyle=(["'])([\s\S]*?)\1/gi,
    (_match, quote: string, styleBody: string) => {
      const normalized = styleBody.replace(/&quot;|&#34;|&#x22;/gi, "'");
      const keptDeclarations = normalized
        .split(";")
        .map((decl) => decl.trim())
        .filter((decl) => decl.length > 0 && !/^font-family\s*:/i.test(decl));
      if (keptDeclarations.length === 0) return "";
      return ` style=${quote}${keptDeclarations.join("; ")};${quote}`;
    }
  );

  // Strip legacy <font face="..."> attribute
  cleaned = cleaned.replace(/(<font\b[^>]*?)\sface=(["'])[\s\S]*?\2/gi, "$1");

  return cleaned;
}
