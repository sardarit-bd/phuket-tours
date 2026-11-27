import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Container } from "@/components/layout/container";

export const metadata: Metadata = {
  title: "Privacy Policy | QBIC Travel",
  description: "Privacy Policy for QBIC Travel, LLC.",
};

const KNOWN_HEADINGS = new Set([
  "Collection of Information by Site Users",
  "Uses of Personal Information Collected",
  "Disclosure of Your Personal Information",
  "Security of Information",
  "Links to Third-Party Sites",
  "Disclaimer Regarding Third-Party Sites",
  "Children’s Privacy",
  "Children's Privacy",
  "Changes to this Privacy Policy",
  "Applicability of this Policy",
  "Your Consent to This Privacy Policy",
  "Providing Third Party Personal Information",
  "Questions or Comments?",
  "Right to Contact Visitor",
]);

function isHeadingLine(line: string): boolean {
  const trimmed = line.trim();
  return /^#{1,6}\s+/.test(trimmed) || KNOWN_HEADINGS.has(trimmed);
}

function isRomanListItem(line: string): boolean {
  return /^\([ivxlcdm]+\)\s+/i.test(line.trim());
}

export default function PrivacyPolicyPage() {
  const filePath = path.join(process.cwd(), "public", "PrivacyPolicy.md");
  const rawContent = fs.readFileSync(filePath, "utf-8");
  const lines = rawContent.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  return (
    <main className="bg-[#F8FAFB] py-10 sm:py-14 lg:py-16">
      <Container className="max-w-4xl">
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 sm:p-10 lg:p-12 shadow-2xs space-y-6 font-outfit text-[#18282A]">
          <header className="border-b border-[#EEF2F3] pb-6">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#18282A]">
              Privacy Policy
            </h1>
          </header>

          <div className="space-y-4 text-sm sm:text-base leading-relaxed text-[#4A585D]">
            {lines.map((line, index) => {
              if (isHeadingLine(line)) {
                const headingText = line.replace(/^#{1,6}\s+/, "");
                return (
                  <h2
                    key={index}
                    className="pt-4 text-lg sm:text-xl font-bold text-[#18282A] border-t border-[#EEF2F3] first:border-t-0 first:pt-0"
                  >
                    {headingText}
                  </h2>
                );
              }

              if (isRomanListItem(line)) {
                return (
                  <p key={index} className="pl-4 sm:pl-6">
                    {line}
                  </p>
                );
              }

              return <p key={index}>{line}</p>;
            })}
          </div>
        </div>
      </Container>
    </main>
  );
}
