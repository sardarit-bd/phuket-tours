import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

interface PublicBlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImage: string | null;
  seoTitle: string | null;
  metaDescription: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

async function fetchBlogPost(slug: string): Promise<PublicBlogPost | null> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/blog/${encodeURIComponent(slug)}`,
      { next: { revalidate: 60 } }
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await fetchBlogPost(slug);
  if (!post) {
    return { title: "Blog Post Not Found" };
  }
  const title = post.seoTitle || post.title;
  const description = post.metaDescription || post.excerpt || post.title;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      images: post.featuredImage ? [{ url: post.featuredImage }] : undefined,
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await fetchBlogPost(slug);
  if (!post) {
    notFound();
  }

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.metaDescription || post.excerpt || undefined,
    image: post.featuredImage || undefined,
    datePublished: post.publishedAt || undefined,
    dateModified: post.updatedAt,
  };

  return (
    <article className="py-12 sm:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <Container className="max-w-3xl">
        <div className="mb-6">
          <Button asChild variant="ghost" size="sm">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Blog
            </Link>
          </Button>
        </div>

        {post.publishedAt && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-[#5C6C6E]">
            <Calendar className="h-3.5 w-3.5 text-[#3297A3]" />
            <span>
              {new Date(post.publishedAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
          </p>
        )}

        <h1 className="mt-3 font-outfit text-3xl font-bold tracking-tight text-[#18282A] sm:text-4xl">
          {post.title}
        </h1>

        {post.excerpt && (
          <p className="mt-4 text-base text-[#5C6C6E] leading-relaxed">
            {post.excerpt}
          </p>
        )}

        {post.featuredImage && (
          <div className="mt-8 overflow-hidden rounded-2xl border border-[#E5EAEB] bg-slate-100">
            <img
              src={post.featuredImage}
              alt={post.title}
              className="w-full max-h-[460px] object-cover"
            />
          </div>
        )}

        <div className="mt-8 space-y-4 text-base leading-relaxed text-[#18282A] whitespace-pre-line">
          {post.content}
        </div>
      </Container>
    </article>
  );
}
