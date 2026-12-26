"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Calendar, BookOpen } from "lucide-react";
import { useGetPublicBlogPostsQuery } from "../api/blog-api";
import { Button } from "@/components/ui/button";

export function PublicBlogList() {
  const [page, setPage] = React.useState(1);
  const { data, isLoading, isError } = useGetPublicBlogPostsQuery({
    page,
    limit: 9,
  });

  const posts = data?.items ?? [];
  const pagination = data?.pagination;

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-100" />
        ))}
      </div>
    );
  }

  if (isError || posts.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card py-14 text-center">
        <BookOpen className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
        <p className="text-base font-medium text-foreground">
          No blog articles published yet.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Check back soon for Phuket island guides and travel tips.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <article
            key={post.id}
            className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5EAEB] bg-white shadow-xs transition-all hover:shadow-md"
          >
            <Link
              href={`/blog/${post.slug}`}
              className="relative block aspect-[16/10] w-full overflow-hidden bg-[#EEF4F5]"
            >
              {post.featuredImage ? (
                <img
                  src={post.featuredImage}
                  alt={post.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#8A9A9C]">
                  <BookOpen className="h-8 w-8 opacity-40" />
                </div>
              )}
            </Link>
            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                {post.publishedAt && (
                  <p className="flex items-center gap-1.5 text-xs text-[#8A9A9C]">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>
                      {new Date(post.publishedAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  </p>
                )}
                <h2 className="mt-2 font-outfit text-lg font-bold text-[#18282A] line-clamp-2">
                  <Link
                    href={`/blog/${post.slug}`}
                    className="hover:text-[#3297A3] transition-colors"
                  >
                    {post.title}
                  </Link>
                </h2>
                {post.excerpt && (
                  <p className="mt-2 text-sm text-[#5C6C6E] line-clamp-3">
                    {post.excerpt}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#EEF2F3]">
                <Link
                  href={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3297A3] hover:text-[#2B8691]"
                >
                  <span>Read More</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
