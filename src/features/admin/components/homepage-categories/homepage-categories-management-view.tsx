"use client";

import * as React from "react";
import Link from "next/link";
import {
  Layers,
  Search,
  Plus,
  Pencil,
  Trash2,
  Eye,
  ExternalLink,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  MapPin,
  UploadCloud,
  RefreshCw,
} from "lucide-react";
import {
  useGetAdminTourCategoriesQuery,
  useGetAdminTourDestinationsQuery,
  useUpdateAdminCategoryHomepageMutation,
  useReorderAdminHomepageCategoriesMutation,
  useGetAdminHomepageExperienceSectionQuery,
  useUpdateAdminHomepageExperienceSectionMutation,
} from "@/features/admin/api/admin-api";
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
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";

interface AdminCategoryItem {
  id: string;
  slug: string;
  name: string;
  usageCount?: number;
  showOnHomepage?: boolean;
  homepageOrder?: number;
  homepageTitle?: string;
  homepageDescription?: string;
  homepageImage?: string;
  destinationId?: string | null;
  destination?: {
    id: string;
    name: string;
    slug: string;
    isPublished: boolean;
    heroImage?: string;
    description?: string;
  } | null;
}

const DEFAULT_SECTION = {
  eyebrow: "EXPLORE BY EXPERIENCE",
  heading: "Find Your Phuket Experience",
  description:
    "From island adventures to private boat trips, explore the experiences available in Phuket.",
};

export function HomepageCategoriesManagementView() {
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [addSearch, setAddSearch] = React.useState("");
  const [isSectionModalOpen, setIsSectionModalOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] = React.useState<AdminCategoryItem | null>(null);
  const [previewCategory, setPreviewCategory] = React.useState<AdminCategoryItem | null>(null);
  const [confirmRemoveCategory, setConfirmRemoveCategory] = React.useState<AdminCategoryItem | null>(null);
  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Section content form state
  const [secEyebrow, setSecEyebrow] = React.useState(DEFAULT_SECTION.eyebrow);
  const [secHeading, setSecHeading] = React.useState(DEFAULT_SECTION.heading);
  const [secDescription, setSecDescription] = React.useState(DEFAULT_SECTION.description);

  // Category edit form state
  const [formTitle, setFormTitle] = React.useState("");
  const [formDescription, setFormDescription] = React.useState("");
  const [formImage, setFormImage] = React.useState("");
  const [formDestinationId, setFormDestinationId] = React.useState("");
  const [formShowOnHomepage, setFormShowOnHomepage] = React.useState(true);

  // Image upload state
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isUploadingImage, setIsUploadingImage] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = React.useState<string | null>(null);

  const {
    data: sectionRes,
    isLoading: isLoadingSection,
  } = useGetAdminHomepageExperienceSectionQuery();

  const {
    data: categoriesRes,
    isLoading: isLoadingCategories,
    isError: isCategoriesError,
    refetch: refetchCategories,
  } = useGetAdminTourCategoriesQuery();

  const {
    data: destinationsRes,
    isLoading: isLoadingDestinations,
    isError: isDestinationsError,
  } = useGetAdminTourDestinationsQuery();

  const [updateSection, { isLoading: isSavingSection }] =
    useUpdateAdminHomepageExperienceSectionMutation();
  const [updateHomepage, { isLoading: isSavingCategory }] =
    useUpdateAdminCategoryHomepageMutation();
  const [reorderCategories, { isLoading: isReordering }] =
    useReorderAdminHomepageCategoriesMutation();
  const [createSignature] = useCreateUploadSignatureMutation();
  const [confirmMedia] = useConfirmUploadedMediaMutation();

  const sectionContent = sectionRes?.data ?? DEFAULT_SECTION;
  const allCategories: AdminCategoryItem[] = categoriesRes?.data ?? [];
  const allDestinations = destinationsRes?.data ?? [];

  const destinationOptions: SelectOption<string>[] = React.useMemo(
    () =>
      allDestinations.map((dest) => ({
        value: dest.id,
        label: dest.isPublished ? dest.name : `${dest.name} (Draft)`,
      })),
    [allDestinations]
  );

  const homepageCategories = React.useMemo(
    () =>
      allCategories
        .filter((c) => Boolean(c.showOnHomepage))
        .sort((a, b) => {
          const oa = typeof a.homepageOrder === "number" ? a.homepageOrder : 9999;
          const ob = typeof b.homepageOrder === "number" ? b.homepageOrder : 9999;
          if (oa !== ob) return oa - ob;
          return a.name.localeCompare(b.name);
        }),
    [allCategories]
  );

  const availableCategories = React.useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    return allCategories.filter((c) => {
      if (c.showOnHomepage) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q);
    });
  }, [allCategories, addSearch]);

  const openSectionModal = () => {
    setSecEyebrow(sectionContent.eyebrow);
    setSecHeading(sectionContent.heading);
    setSecDescription(sectionContent.description);
    setIsSectionModalOpen(true);
    setFeedback(null);
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingSection) return;
    setFeedback(null);
    try {
      await updateSection({
        eyebrow: secEyebrow.trim(),
        heading: secHeading.trim(),
        description: secDescription.trim(),
      }).unwrap();
      setFeedback({
        type: "success",
        message: "Section content updated.",
      });
      setIsSectionModalOpen(false);
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.data?.message || "Could not update section content.",
      });
    }
  };

  const openEditModal = (cat: AdminCategoryItem, enableForHomepage = false) => {
    setIsAddModalOpen(false);
    setEditingCategory(cat);
    setFormTitle(cat.homepageTitle || "");
    setFormDescription(cat.homepageDescription || "");
    setFormImage(cat.homepageImage || "");
    setFormDestinationId(cat.destinationId || "");
    setFormShowOnHomepage(enableForHomepage ? true : Boolean(cat.showOnHomepage));
    setIsUploadingImage(false);
    setUploadProgress(0);
    setUploadError(null);
    setUploadSuccess(null);
    setFeedback(null);
  };

  const handleImageFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadError(null);
    setUploadSuccess(null);

    const validation = validateMediaFile(file);
    if (!validation.valid) {
      setUploadError(validation.error || "Invalid image file.");
      return;
    }

    const dimValidation = await validateImageDimensions(file);
    if (!dimValidation.valid) {
      setUploadError(dimValidation.error || "Invalid image dimensions.");
      return;
    }

    setIsUploadingImage(true);
    setUploadProgress(10);

    try {
      const sigRes = await createSignature({}).unwrap();
      if (!sigRes.success || !sigRes.data) {
        throw new Error(sigRes.message || "Unable to prepare image upload.");
      }
      const sigData = sigRes.data;
      setUploadProgress(20);

      const cldResponse = await uploadToCloudinaryWithProgress(
        file,
        sigData,
        (percent) => {
          setUploadProgress(Math.min(Math.round(20 + percent * 0.65), 85));
        }
      );

      setUploadProgress(90);
      const confirmRes = await confirmMedia({
        publicId: cldResponse.public_id || sigData.publicId,
        uploadToken: sigData.uploadToken,
        assetId: cldResponse.asset_id,
      }).unwrap();

      if (!confirmRes.success || !confirmRes.data) {
        throw new Error(confirmRes.message || "Unable to save uploaded image.");
      }

      const uploadedUrl = confirmRes.data.secureUrl || cldResponse.secure_url;
      if (!uploadedUrl) {
        throw new Error("Upload completed, but no image URL was returned.");
      }

      setFormImage(uploadedUrl);
      setUploadProgress(100);
      setUploadSuccess("Image uploaded successfully.");
    } catch (err: any) {
      setUploadError(
        err?.data?.message || err?.message || "Image upload failed. Please try again."
      );
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || isSavingCategory || isUploadingImage) return;

    setPendingId(editingCategory.id);
    setFeedback(null);
    try {
      await updateHomepage({
        categoryId: editingCategory.id,
        body: {
          showOnHomepage: formShowOnHomepage,
          homepageTitle: formTitle.trim(),
          homepageDescription: formDescription.trim(),
          homepageImage: formImage.trim(),
          destinationId: formDestinationId || null,
        },
      }).unwrap();

      setFeedback({
        type: "success",
        message: `"${editingCategory.name}" saved.`,
      });
      setEditingCategory(null);
    } catch (err: any) {
      setFeedback({
        type: "error",
        message:
          err?.data?.message || "Could not save changes. Please try again.",
      });
    } finally {
      setPendingId(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmRemoveCategory || isSavingCategory) return;

    setPendingId(confirmRemoveCategory.id);
    setFeedback(null);
    try {
      await updateHomepage({
        categoryId: confirmRemoveCategory.id,
        body: { showOnHomepage: false },
      }).unwrap();

      setFeedback({
        type: "success",
        message: `"${confirmRemoveCategory.name}" removed from homepage.`,
      });
      setConfirmRemoveCategory(null);
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.data?.message || "Could not remove category.",
      });
    } finally {
      setPendingId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (
      targetIndex < 0 ||
      targetIndex >= homepageCategories.length ||
      isReordering
    ) {
      return;
    }
    const nextOrder = [...homepageCategories];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIndex, 0, moved);

    setFeedback(null);
    try {
      await reorderCategories({
        categoryIds: nextOrder.map((c) => c.id),
      }).unwrap();
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.data?.message || "Could not update display order.",
      });
    }
  };

  const resolveDisplayImage = (cat: AdminCategoryItem) =>
    cat.homepageImage || cat.destination?.heroImage || "/images/experiences/islands-tours.png";

  const resolveDisplayTitle = (cat: AdminCategoryItem) =>
    cat.homepageTitle || cat.name;

  const resolveDisplayDescription = (cat: AdminCategoryItem) =>
    cat.homepageDescription || cat.destination?.description || "";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#18282A]">
          Homepage Experience Section
        </h1>
        <p className="mt-1 text-sm text-[#5C6C6E]">
          Manage the content and categories displayed in the Explore by Experience section.
        </p>
      </div>

      {/* Feedback Banner */}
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
            className="rounded p-1 hover:bg-black/5"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Section 1: Section Content */}
      <section className="rounded-2xl border border-[#E5EAEB] bg-white p-5 shadow-2xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#3297A3]">
              {isLoadingSection ? "Loading..." : sectionContent.eyebrow}
            </span>
            <h2 className="text-lg font-bold text-[#18282A]">
              {sectionContent.heading}
            </h2>
            <p className="max-w-2xl text-sm text-[#5C6C6E]">
              {sectionContent.description}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openSectionModal}
            className="shrink-0"
          >
            <Pencil className="mr-1.5 h-3.5 w-3.5" />
            Edit Section Content
          </Button>
        </div>
      </section>

      {/* Section 2: Homepage Categories */}
      <section className="rounded-2xl border border-[#E5EAEB] bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#18282A]">
              Homepage Categories ({homepageCategories.length})
            </h2>
            <p className="text-xs text-[#5C6C6E]">
              Use the arrows to change display order. First 2 cards appear large on row 1; all following cards appear 3 per row.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setAddSearch("");
              setIsAddModalOpen(true);
            }}
            className="bg-[#3297A3] text-white hover:bg-[#2B8691]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Category
          </Button>
        </div>

        {isLoadingCategories ? (
          <div className="flex items-center justify-center py-10 text-sm text-[#5C6C6E]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3297A3]" />
            Loading categories...
          </div>
        ) : isCategoriesError ? (
          <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
            <p className="text-sm text-red-600">Could not load categories.</p>
            <Button variant="outline" size="sm" onClick={() => refetchCategories()}>
              Retry
            </Button>
          </div>
        ) : homepageCategories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D7E2E4] bg-[#F8FAFB] py-10 text-center">
            <Layers className="mx-auto mb-2 h-7 w-7 text-[#8A9A9C]" />
            <p className="text-sm font-medium text-[#18282A]">
              No categories configured yet
            </p>
            <p className="mt-1 text-xs text-[#5C6C6E]">
              Click &ldquo;Add Category&rdquo; above to add an existing category to your homepage.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF2F3] rounded-xl border border-[#EEF2F3]">
            {homepageCategories.map((cat, index) => {
              const dest = cat.destination;
              const isVisible = Boolean(dest && dest.isPublished);
              const isBusy = pendingId === cat.id;

              return (
                <div
                  key={cat.id}
                  className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Order Controls */}
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        disabled={index === 0 || isReordering}
                        onClick={() => handleMove(index, -1)}
                        aria-label={`Move ${resolveDisplayTitle(cat)} up`}
                        className="rounded p-1 text-[#5C6C6E] hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === homepageCategories.length - 1 || isReordering}
                        onClick={() => handleMove(index, 1)}
                        aria-label={`Move ${resolveDisplayTitle(cat)} down`}
                        className="rounded p-1 text-[#5C6C6E] hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Thumbnail */}
                    <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      <img
                        src={resolveDisplayImage(cat)}
                        alt={resolveDisplayTitle(cat)}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    {/* Info */}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-[#18282A]">
                          {resolveDisplayTitle(cat)}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            isVisible
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {isVisible ? "Visible" : "Hidden"}
                        </span>
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-[#5C6C6E]">
                        <MapPin className="h-3 w-3 shrink-0 text-[#3297A3]" />
                        <span>
                          {dest ? dest.name : "No destination selected"}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewCategory(cat)}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      Preview
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(cat)}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => setConfirmRemoveCategory(cat)}
                      className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      {isBusy ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      Remove
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Edit Section Content Modal */}
      {isSectionModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsSectionModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#18282A]">
                Edit Section Content
              </h3>
              <button
                type="button"
                onClick={() => setIsSectionModalOpen(false)}
                aria-label="Close modal"
                className="rounded-full p-1 text-[#5C6C6E] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSection} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Eyebrow Label
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={secEyebrow}
                  onChange={(e) => setSecEyebrow(e.target.value)}
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none focus:ring-2 focus:ring-[#3297A3]/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Main Heading
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={secHeading}
                  onChange={(e) => setSecHeading(e.target.value)}
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none focus:ring-2 focus:ring-[#3297A3]/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Section Description
                </label>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={secDescription}
                  onChange={(e) => setSecDescription(e.target.value)}
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none focus:ring-2 focus:ring-[#3297A3]/20"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsSectionModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingSection}
                  className="bg-[#3297A3] text-white hover:bg-[#2B8691]"
                >
                  {isSavingSection && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#18282A]">
                Add Category to Homepage
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Close modal"
                className="rounded-full p-1 text-[#5C6C6E] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A9A9C]" />
              <input
                type="text"
                value={addSearch}
                onChange={(e) => setAddSearch(e.target.value)}
                placeholder="Search existing categories..."
                className="w-full rounded-xl border border-[#D7E2E4] py-2 pl-9 pr-3 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none focus:ring-2 focus:ring-[#3297A3]/20"
              />
            </div>

            {availableCategories.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#5C6C6E]">
                All existing categories are already on your homepage.
              </p>
            ) : (
              <div className="max-h-72 divide-y divide-[#EEF2F3] overflow-y-auto rounded-xl border border-[#EEF2F3]">
                {availableCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between px-3.5 py-2.5"
                  >
                    <span className="text-sm font-medium text-[#18282A]">
                      {cat.name}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openEditModal(cat, true)}
                      className="bg-[#3297A3] text-white hover:bg-[#2B8691]"
                    >
                      Select
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Category Modal */}
      {editingCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingCategory(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#18282A]">
                {editingCategory.showOnHomepage ? "Edit Category" : "Add Category"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                aria-label="Close modal"
                className="rounded-full p-1 text-[#5C6C6E] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <span className="block text-xs font-semibold text-[#5C6C6E]">
                  Category
                </span>
                <p className="mt-0.5 text-sm font-semibold text-[#18282A]">
                  {editingCategory.name}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Display Title
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder={editingCategory.name}
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none focus:ring-2 focus:ring-[#3297A3]/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                  Description
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Short description shown on the card"
                  className="w-full rounded-xl border border-[#D7E2E4] px-3 py-2 text-sm text-[#18282A] focus:border-[#3297A3] focus:outline-none focus:ring-2 focus:ring-[#3297A3]/20"
                />
              </div>

              <div>
                <label
                  id="homepage-destination-label"
                  className="mb-1.5 block text-xs font-semibold text-[#18282A]"
                >
                  Destination
                </label>
                {isDestinationsError ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    Could not load destinations.
                  </p>
                ) : (
                  <CustomSelect<string>
                    id="homepage-destination-select"
                    aria-labelledby="homepage-destination-label"
                    options={destinationOptions}
                    value={formDestinationId}
                    onChange={(val) => setFormDestinationId(val)}
                    placeholder="Choose a destination..."
                    searchable
                    searchPlaceholder="Search destinations..."
                    clearable
                    onClear={() => setFormDestinationId("")}
                    isLoading={isLoadingDestinations}
                    emptyMessage="No destinations found"
                    usePortal
                    className="w-full"
                    triggerClassName="w-full"
                  />
                )}
              </div>

              {/* Image Upload */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#18282A]">
                  Card Image
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleImageFileSelect}
                  className="hidden"
                  aria-label="Upload category card image"
                />

                {formImage ? (
                  <div className="space-y-2">
                    <div className="relative h-36 w-full overflow-hidden rounded-xl border border-[#D7E2E4] bg-slate-100">
                      <img
                        src={formImage}
                        alt={formTitle || editingCategory.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isUploadingImage}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                        Replace Image
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isUploadingImage}
                        onClick={() => {
                          setFormImage("");
                          setUploadSuccess(null);
                          setUploadError(null);
                        }}
                        className="border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                        Remove Image
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#C7D6D9] bg-[#F8FAFB] px-4 py-4 text-center">
                    <UploadCloud className="mb-1 h-5 w-5 text-[#3297A3]" />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-1"
                    >
                      Upload Image
                    </Button>
                  </div>
                )}

                {isUploadingImage && (
                  <div className="mt-2 space-y-1">
                    <div className="flex justify-between text-[11px] text-[#5C6C6E]">
                      <span>Uploading...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5EAEB]">
                      <div
                        className="h-full bg-[#3297A3] transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {uploadError && (
                  <p className="mt-1.5 text-xs text-red-600">{uploadError}</p>
                )}
                {uploadSuccess && !isUploadingImage && (
                  <p className="mt-1.5 text-xs text-emerald-700">{uploadSuccess}</p>
                )}

                <input
                  type="text"
                  value={formImage}
                  onChange={(e) => {
                    setFormImage(e.target.value);
                    setUploadSuccess(null);
                  }}
                  placeholder="Optional image URL (https://... or /images/...)"
                  className="mt-2 w-full rounded-xl border border-[#D7E2E4] px-3 py-1.5 text-xs text-[#18282A] focus:border-[#3297A3] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingCategory(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingCategory || isUploadingImage}
                  className="bg-[#3297A3] text-white hover:bg-[#2B8691]"
                >
                  {isSavingCategory && (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  )}
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewCategory(null)}
        >
          <div
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#18282A]">
                Homepage Card Preview
              </h3>
              <button
                type="button"
                onClick={() => setPreviewCategory(null)}
                aria-label="Close preview"
                className="rounded-full p-1 text-[#5C6C6E] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="group relative flex h-[380px] flex-col justify-end overflow-hidden rounded-[12px] bg-slate-100 shadow-sm">
              <img
                src={resolveDisplayImage(previewCategory)}
                alt={resolveDisplayTitle(previewCategory)}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                className="relative z-10 w-full p-5 sm:p-6"
                style={{
                  backgroundColor: "rgba(0, 0, 0, 0.10)",
                  backdropFilter: "blur(12px)",
                  WebkitBackdropFilter: "blur(12px)",
                }}
              >
                <h4 className="font-outfit text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-xs">
                  {resolveDisplayTitle(previewCategory)}
                </h4>
                <p className="mt-1.5 font-outfit text-xs sm:text-sm leading-relaxed text-white/95 line-clamp-2 drop-shadow-xs">
                  {resolveDisplayDescription(previewCategory) || "Explore this Phuket experience."}
                </p>
                <div className="mt-3 sm:mt-4 inline-flex items-center gap-1.5 font-outfit text-xs sm:text-sm font-semibold text-white drop-shadow-xs">
                  <span>Explore More</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#5C6C6E]">
              <span>
                Destination:{" "}
                <strong className="text-[#18282A]">
                  {previewCategory.destination?.name || "Not linked"}
                </strong>
              </span>
              {previewCategory.destination?.isPublished && (
                <Button asChild variant="outline" size="sm">
                  <Link
                    href={`/tour-destination/${previewCategory.destination.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                    View Destination
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Remove Modal */}
      {confirmRemoveCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmRemoveCategory(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#18282A]">
              Remove from Homepage?
            </h3>
            <p className="mt-2 text-sm text-[#5C6C6E]">
              &ldquo;{confirmRemoveCategory.name}&rdquo; will no longer appear on your homepage. Your tours and category will not be affected.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmRemoveCategory(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSavingCategory}
                onClick={handleConfirmRemove}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                {isSavingCategory && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Remove
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
