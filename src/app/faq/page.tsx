import { Container } from "@/components/layout/container";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PublicFaqList } from "@/features/faq/components/public-faq-list";

export const metadata = {
  title: "Frequently Asked Questions",
  description:
    "Find answers to common questions about Phuket boat tours, weather policies, and booking terms.",
};

export default function FaqPage() {
  return (
    <div className="py-12 sm:py-16">
      <Container>
        <div className="mb-6">
          <Button asChild variant="ghost" size="sm">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        </div>

        <SectionHeader
          badge="Help & Guidance"
          title="Frequently Asked Questions"
          subtitle="Everything you need to know before booking your Phuket island adventure."
          align="left"
        />

        <PublicFaqList />
      </Container>
    </div>
  );
}
