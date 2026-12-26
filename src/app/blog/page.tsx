import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { SectionHeader } from "@/components/shared/section-header";
import { PublicBlogList } from "@/features/blog/components/public-blog-list";

export const metadata: Metadata = {
  title: "Phuket Travel Blog & Island Guides",
  description:
    "Explore Phuket travel tips, island-hopping guides, and local insights from PhuketTours.",
  alternates: { canonical: "/blog" },
};

export default function BlogListingPage() {
  return (
    <div className="py-12 sm:py-16">
      <Container>
        <SectionHeader
          badge="Travel Journal"
          title="Phuket Travel Blog"
          subtitle="Guides, tips, and stories to help you plan your unforgettable Phuket adventure."
          align="left"
        />
        <PublicBlogList />
      </Container>
    </div>
  );
}
