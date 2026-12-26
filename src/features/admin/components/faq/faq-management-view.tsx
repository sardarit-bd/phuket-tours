"use client";

import * as React from "react";
import {
  HelpCircle,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  useGetAdminFaqsQuery,
  useCreateAdminFaqMutation,
  useUpdateAdminFaqMutation,
  useToggleAdminFaqPublishMutation,
  useDeleteAdminFaqMutation,
  useReorderAdminFaqsMutation,
  type FaqRecord,
} from "@/features/faq/api/faq-api";
import { Button } from "@/components/ui/button";

export function FaqManagementView() {
  const { data: faqs = [], isLoading, isError, refetch } = useGetAdminFaqsQuery();
  const [createFaq, { isLoading: isCreating }] = useCreateAdminFaqMutation();
  const [updateFaq, { isLoading: isUpdating }] = useUpdateAdminFaqMutation();
  const [togglePublish] = useToggleAdminFaqPublishMutation();
  const [deleteFaq, { isLoading: isDeleting }] = useDeleteAdminFaqMutation();
  const [reorderFaqs, { isLoading: isReordering }] = useReorderAdminFaqsMutation();

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingFaq, setEditingFaq] = React.useState<FaqRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<FaqRecord | null>(null);
  const [question, setQuestion] = React.useState("");
  const [answer, setAnswer] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [isPublished, setIsPublished] = React.useState(true);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const openCreate = () => {
    setEditingFaq(null);
    setQuestion("");
    setAnswer("");
    setCategory("");
    setIsPublished(true);
    setModalOpen(true);
    setFeedback(null);
  };

  const openEdit = (faq: FaqRecord) => {
    setEditingFaq(faq);
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setCategory(faq.category || "");
    setIsPublished(faq.isPublished);
    setModalOpen(true);
    setFeedback(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !answer.trim()) {
      setFeedback({ type: "error", message: "Question and Answer are required." });
      return;
    }
    setFeedback(null);
    try {
      if (editingFaq) {
        await updateFaq({
          faqId: editingFaq.id,
          body: {
            question: question.trim(),
            answer: answer.trim(),
            category: category.trim(),
            isPublished,
          },
        }).unwrap();
        setFeedback({ type: "success", message: "FAQ updated." });
      } else {
        await createFaq({
          question: question.trim(),
          answer: answer.trim(),
          category: category.trim(),
          isPublished,
        }).unwrap();
        setFeedback({ type: "success", message: "FAQ created." });
      }
      setModalOpen(false);
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.data?.message || "Could not save FAQ.",
      });
    }
  };

  const handleToggle = async (faq: FaqRecord) => {
    setFeedback(null);
    try {
      await togglePublish({
        faqId: faq.id,
        isPublished: !faq.isPublished,
      }).unwrap();
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.data?.message || "Could not update FAQ visibility.",
      });
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setFeedback(null);
    try {
      await deleteFaq({ faqId: confirmDelete.id }).unwrap();
      setFeedback({ type: "success", message: "FAQ deleted." });
      setConfirmDelete(null);
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.data?.message || "Could not delete FAQ.",
      });
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= faqs.length || isReordering) return;
    const next = [...faqs];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    try {
      await reorderFaqs({ faqIds: next.map((f) => f.id) }).unwrap();
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.data?.message || "Could not reorder FAQs.",
      });
    }
  };

  const isSaving = isCreating || isUpdating;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#18282A]">
            FAQ Management
          </h1>
          <p className="mt-1 text-sm text-[#5C6C6E]">
            Add, edit, reorder, and control which Frequently Asked Questions appear on your website.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCreate}
          className="bg-[#3297A3] text-white hover:bg-[#2B8691]"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add FAQ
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

      <section className="rounded-2xl border border-[#E5EAEB] bg-white p-5 shadow-2xs">
        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-sm text-[#5C6C6E]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3297A3]" />
            Loading FAQs...
          </div>
        ) : isError ? (
          <div className="py-8 text-center">
            <p className="text-sm text-red-600">Could not load FAQs.</p>
            <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-3">
              Retry
            </Button>
          </div>
        ) : faqs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D7E2E4] bg-[#F8FAFB] py-10 text-center">
            <HelpCircle className="mx-auto mb-2 h-7 w-7 text-[#8A9A9C]" />
            <p className="text-sm font-medium text-[#18282A]">No FAQs yet</p>
            <p className="mt-1 text-xs text-[#5C6C6E]">
              Click &ldquo;Add FAQ&rdquo; to publish your first question and answer.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF2F3] rounded-xl border border-[#EEF2F3]">
            {faqs.map((faq, idx) => (
              <div
                key={faq.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex flex-col gap-1 pt-0.5">
                    <button
                      type="button"
                      disabled={idx === 0 || isReordering}
                      onClick={() => handleMove(idx, -1)}
                      aria-label="Move up"
                      className="rounded p-1 text-[#5C6C6E] hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === faqs.length - 1 || isReordering}
                      onClick={() => handleMove(idx, 1)}
                      aria-label="Move down"
                      className="rounded p-1 text-[#5C6C6E] hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#18282A]">
                        {faq.question}
                      </p>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          faq.isPublished
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {faq.isPublished ? "Published" : "Hidden"}
                      </span>
                      {faq.category && (
                        <span className="rounded-full bg-[#EEF7F8] px-2 py-0.5 text-[11px] font-medium text-[#176779]">
                          {faq.category}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[#5C6C6E]">
                      {faq.answer}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggle(faq)}
                  >
                    {faq.isPublished ? (
                      <>
                        <EyeOff className="mr-1.5 h-3.5 w-3.5" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="mr-1.5 h-3.5 w-3.5" />
                        Publish
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(faq)}
                  >
                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmDelete(faq)}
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
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#18282A]">
                {editingFaq ? "Edit FAQ" : "Add FAQ"}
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
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Question
                </label>
                <input
                  type="text"
                  required
                  maxLength={300}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g., Is hotel pick-up included?"
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Answer
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={4000}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Write a clear, helpful answer..."
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Category (optional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g., Bookings, Transfers, Weather"
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-[#18282A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D7E2E4] accent-[#3297A3]"
                />
                <span>Published (visible on website)</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-[#3297A3] text-white hover:bg-[#2B8691]"
                >
                  {isSaving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Save FAQ
                </Button>
              </div>
            </form>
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
            <h3 className="text-base font-bold text-[#18282A]">Delete FAQ?</h3>
            <p className="mt-2 text-sm text-[#5C6C6E]">
              &ldquo;{confirmDelete.question}&rdquo; will be permanently deleted.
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
