"use client";

import * as React from "react";
import { HelpCircle } from "lucide-react";
import { useGetPublicFaqsQuery } from "../api/faq-api";

export function PublicFaqList() {
  const { data: faqs = [], isLoading, isError } = useGetPublicFaqsQuery();

  const faqJsonLd =
    faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        }
      : null;

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-3xl">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-100" />
        ))}
      </div>
    );
  }

  if (isError || faqs.length === 0) {
    return (
      <div className="max-w-3xl rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        No frequently asked questions are currently published.
      </div>
    );
  }

  return (
    <>
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <div className="space-y-4 max-w-3xl">
        {faqs.map((faq) => (
          <div
            key={faq.id}
            className="rounded-2xl border border-border bg-card p-6 shadow-xs"
          >
            <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <HelpCircle className="h-4 w-4 text-primary shrink-0" />
              {faq.question}
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
              {faq.answer}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}
