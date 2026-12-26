"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Search,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
  UploadCloud,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import {
  useGetAdminBlogPostsQuery,
  useCreateAdminBlogPostMutation,
  useUpdateAdminBlogPostMutation,
  useDeleteAdminBlogPostMutation,
  type BlogPostRecord,
  type BlogPostStatus,
} from "@/features/blog/api/blog-api";
import {
  useCreateUploadSignatureMutation,
  useConfirmUploadedMediaMutation,
} from "@/features/admin/api/admin-media-api";
import {
  validateMediaFile,
  validateImageDimensions,
  uploadToCloudinaryWithProgress,
} from "@/features/admin/utils/cloudinary-upload";
import { Button } from "@/components/ui/button";

function slugify(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function BlogManagementView() {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | BlogPostStatus>("ALL");
  const [page, setPage] = React.useState(1);

  const { data, isLoading, isError, refetch } = useGetAdminBlogPostsQuery({
    page,
    limit: 12,
    search: search.trim() || undefined,
    status: statusFilter === "ALL" ? undefined : statusFilter,
  });

  const [createPost, { isLoading: isCreating }] = useCreateAdminBlogPostMutation();
  const [updatePost, { isLoading: isUpdating }] = useUpdateAdminBlogPostMutation();
  const [deletePost, { isLoading: isDeleting }] = useDeleteAdminBlogPostMutation();
  const [createSignature] = useCreateUploadSignatureMutation();
  const [confirmMedia] = useConfirmUploadedMediaMutation();

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingPost, setEditingPost] = React.useState<BlogPostRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<BlogPostRecord | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Form state
  const [title, setTitle] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [excerpt, setExcerpt] = React.useState("");
  const [content, setContent] = React.useState("");
  const [featuredImage, setFeaturedImage] = React.useState("");
  const [seoTitle, setSeoTitle] = React.useState("");
  const [metaDescription, setMetaDescription] = React.useState("");

  // Upload state
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [uploadError, setUploadError] = React.useState<string | null>(null);

  const posts = data?.items ?? [];
  const pagination = data?.pagination;

  const openCreate = () => {
    setEditingPost(null);
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setExcerpt("");
    setContent("");
    setFeaturedImage("");
    setSeoTitle("");
    setMetaDescription("");
    setUploadError(null);
    setModalOpen(true);
    setFeedback(null);
  };

  const openEdit = (post: BlogPostRecord) => {
    setEditingPost(post);
    setTitle(post.title);
    setSlug(post.slug);
    setSlugTouched(true);
    setExcerpt(post.excerpt || "");
    setContent(post.content);
    setFeaturedImage(post.featuredImage || "");
    setSeoTitle(post.seoTitle || "");
    setMetaDescription(post.metaDescription || "");
    setUploadError(null);
    setModalOpen(true);
    setFeedback(null);
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError(null);

    const v = validateMediaFile(file);
    if (!v.valid) {
      setUploadError(v.error || "Invalid image file.");
      return;
    }
    const dv = await validateImageDimensions(file);
    if (!dv.valid) {
      setUploadError(dv.error || "Invalid image dimensions.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(10);
    try {
      const sigRes = await createSignature({}).unwrap();
      if (!sigRes.success || !sigRes.data) {
        throw new Error(sigRes.message || "Unable to initialize upload.");
      }
      setUploadProgress(20);
      const cld = await uploadToCloudinaryWithProgress(file, sigRes.data, (pct) => {
        setUploadProgress(Math.min(Math.round(20 + pct * 0.65), 85));
      });
      setUploadProgress(90);
      const conf = await confirmMedia({
        publicId: cld.public_id || sigRes.data.publicId,
        uploadToken: sigRes.data.uploadToken,
        assetId: cld.asset_id,
      }).unwrap();
      const url = conf?.data?.secureUrl || cld.secure_url;
      if (!url) throw new Error("No image URL returned.");
      setFeaturedImage(url);
      setUploadProgress(100);
    } catch (err: any) {
      setUploadError(err?.data?.message || err?.message || "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async (targetStatus: BlogPostStatus) => {
    if (!title.trim() || !content.trim()) {
      setFeedback({ type: "error", message: "Title and Content are required." });
      return;
    }
    setFeedback(null);
    const payload = {
      title: title.trim(),
      slug: (slug.trim() || slugify(title)).toLowerCase(),
      excerpt: excerpt.trim(),
      content: content.trim(),
      featuredImage: featuredImage.trim(),
      status: targetStatus,
      seoTitle: seoTitle.trim(),
      metaDescription: metaDescription.trim(),
    };
    try {
      if (editingPost) {
        await updatePost({ postId: editingPost.id, body: payload }).unwrap();
        setFeedback({
          type: "success",
          message:
            targetStatus === "PUBLISHED"
              ? "Blog post updated and published."
              : "Blog post saved as draft.",
        });
      } else {
        await createPost(payload).unwrap();
        setFeedback({
          type: "success",
          message:
            targetStatus === "PUBLISHED"
              ? "Blog post published."
              : "Draft blog post created.",
        });
      }
      setModalOpen(false);
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.data?.message || "Could not save blog post.",
      });
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setFeedback(null);
    try {
      await deletePost({ postId: confirmDelete.id }).unwrap();
      setFeedback({ type: "success", message: "Blog post deleted." });
      setConfirmDelete(null);
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.data?.message || "Could not delete blog post.",
      });
    }
  };

  const isSaving = isCreating || isUpdating;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#18282A]">
            Blog Management
          </h1>
          <p className="mt-1 text-sm text-[#5C6C6E]">
            Write, publish, and manage blog articles for PhuketTours.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCreate}
          className="bg-[#3297A3] text-white hover:bg-[#2B8691]"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New Blog Post
        </Button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {(["ALL", "PUBLISHED", "DRAFT"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? "bg-[#3297A3] text-white"
                  : "border border-[#D7E2E4] bg-white text-[#5C6C6E] hover:bg-slate-50"
              }`}
            >
              {st === "ALL" ? "All" : st === "PUBLISHED" ? "Published" : "Drafts"}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A9A9C]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search posts..."
            className="w-full rounded-xl border border-[#D7E2E4] bg-white py-2 pl-9 pr-3 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none"
          />
        </div>
      </div>

      {/* Posts List */}
      <section className="rounded-2xl border border-[#E5EAEB] bg-white p-5 shadow-2xs">
        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-sm text-[#5C6C6E]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3297A3]" />
            Loading blog posts...
          </div>
        ) : isError ? (
          <div className="py-8 text-center">
            <p className="text-sm text-red-600">Could not load blog posts.</p>
            <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-3">
              Retry
            </Button>
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D7E2E4] bg-[#F8FAFB] py-10 text-center">
            <BookOpen className="mx-auto mb-2 h-7 w-7 text-[#8A9A9C]" />
            <p className="text-sm font-medium text-[#18282A]">No blog posts yet</p>
            <p className="mt-1 text-xs text-[#5C6C6E]">
              Click &ldquo;New Blog Post&rdquo; to write your first article.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF2F3] rounded-xl border border-[#EEF2F3]">
            {posts.map((post) => (
              <div
                key={post.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {post.featuredImage ? (
                      <img
                        src={post.featuredImage}
                        alt={post.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#8A9A9C]">
                        <BookOpen className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[#18282A]">
                        {post.title}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          post.status === "PUBLISHED"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {post.status === "PUBLISHED" ? "Published" : "Draft"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#5C6C6E]">
                      /blog/{post.slug} • Updated{" "}
                      {new Date(post.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {post.status === "PUBLISHED" && (
                    <Button asChild variant="outline" size="sm">
                      <Link
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                        View
                      </Link>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => openEdit(post)}>
                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmDelete(post)}
                    className="border-red-200 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between text-xs text-[#5C6C6E]">
            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex gap-2">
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
          </div>
        )}
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#18282A]">
                {editingPost ? "Edit Blog Post" : "New Blog Post"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="rounded-full p-1 text-[#5C6C6E] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Title
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!slugTouched) setSlug(slugify(e.target.value));
                  }}
                  placeholder="e.g., Top 5 Island Tours in Phuket"
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                  }}
                  placeholder="top-5-island-tours-in-phuket"
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Featured Image
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                {featuredImage ? (
                  <div className="space-y-2">
                    <div className="h-40 w-full overflow-hidden rounded-xl border border-[#D7E2E4] bg-slate-100">
                      <img
                        src={featuredImage}
                        alt={title || "Featured"}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isUploading}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                        Replace
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isUploading}
                        onClick={() => setFeaturedImage("")}
                        className="border-red-200 text-red-600"
                      >
                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <UploadCloud className="mr-1.5 h-4 w-4" />
                    Upload Featured Image
                  </Button>
                )}
                {isUploading && (
                  <p className="mt-1 text-xs text-[#5C6C6E]">
                    Uploading... {uploadProgress}%
                  </p>
                )}
                {uploadError && (
                  <p className="mt-1 text-xs text-red-600">{uploadError}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Excerpt / Summary
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Short summary shown on the blog listing page..."
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Article Content
                </label>
                <textarea
                  rows={8}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your blog article content here..."
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                    SEO Title (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                    Meta Description (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={320}
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving || isUploading}
                  onClick={() => handleSave("DRAFT")}
                >
                  Save Draft
                </Button>
                <Button
                  type="button"
                  disabled={isSaving || isUploading}
                  onClick={() => handleSave("PUBLISHED")}
                  className="bg-[#3297A3] text-white hover:bg-[#2B8691]"
                >
                  {isSaving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Publish
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#18282A]">Delete Blog Post?</h3>
            <p className="mt-2 text-sm text-[#5C6C6E]">
              &ldquo;{confirmDelete.title}&rdquo; will be permanently deleted.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmDelete(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={isDeleting}
                onClick={handleDelete}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                {isDeleting && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
