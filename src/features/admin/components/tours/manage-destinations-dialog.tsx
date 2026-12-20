"use client";

import * as React from "react";
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Search,
  Check,
  Loader2,
  AlertCircle,
  Globe,
  EyeOff,
  ArrowLeft,
  X,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  useGetAdminTourDestinationsQuery,
  useCreateAdminTourDestinationMutation,
  useUpdateAdminTourDestinationMutation,
  useDeleteAdminTourDestinationMutation,
  useGetAdminServicesQuery,
} from "../../api/admin-api";

export interface ManageDestinationsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  canEdit?: boolean;
}

interface DestinationItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  seoTitle: string;
  metaDescription: string;
  heroImage: string;
  isPublished: boolean;
  tourIds: string[];
  tourCount: number;
  publishedTourCount: number;
  createdAt: string;
  updatedAt: string;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function ManageDestinationsDialog({
  isOpen,
  onClose,
  canEdit = true,
}: ManageDestinationsDialogProps) {
  const [mode, setMode] = React.useState<"list" | "form">("list");
  const [editing, setEditing] = React.useState<DestinationItem | null>(null);
  const [deletingTarget, setDeletingTarget] =
    React.useState<DestinationItem | null>(null);

  // Form state
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [description, setDescription] = React.useState("");
  const [seoTitle, setSeoTitle] = React.useState("");
  const [metaDescription, setMetaDescription] = React.useState("");
  const [heroImage, setHeroImage] = React.useState("");
  const [isPublished, setIsPublished] = React.useState(false);
  const [selectedTourIds, setSelectedTourIds] = React.useState<string[]>([]);
  const [tourSearch, setTourSearch] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    data: destResponse,
    isLoading,
    isError,
    refetch,
  } = useGetAdminTourDestinationsQuery(undefined, { skip: !isOpen });

  const { data: toursResponse, isLoading: isLoadingTours } =
    useGetAdminServicesQuery(
      { type: "TOUR", limit: 100, page: 1 },
      { skip: !isOpen || mode !== "form" }
    );

  const [createDestination, { isLoading: isCreating }] =
    useCreateAdminTourDestinationMutation();
  const [updateDestination, { isLoading: isUpdating }] =
    useUpdateAdminTourDestinationMutation();
  const [deleteDestination, { isLoading: isDeleting }] =
    useDeleteAdminTourDestinationMutation();

  const destinations = destResponse?.data ?? [];
  const availableTours = toursResponse?.data?.items ?? [];

  const filteredTours = React.useMemo(() => {
    const q = tourSearch.trim().toLowerCase();
    if (!q) return availableTours;
    return availableTours.filter(
      (t) =>
        t.name.toLowerCase().includes(q) || t.id.toLowerCase().includes(q)
    );
  }, [availableTours, tourSearch]);

  const resetForm = () => {
    setEditing(null);
    setName("");
    setSlug("");
    setSlugTouched(false);
    setDescription("");
    setSeoTitle("");
    setMetaDescription("");
    setHeroImage("");
    setIsPublished(false);
    setSelectedTourIds([]);
    setTourSearch("");
    setFormError(null);
  };

  const openCreate = () => {
    resetForm();
    setMode("form");
  };

  const openEdit = (item: DestinationItem) => {
    setEditing(item);
    setName(item.name);
    setSlug(item.slug);
    setSlugTouched(true);
    setDescription(item.description || "");
    setSeoTitle(item.seoTitle || "");
    setMetaDescription(item.metaDescription || "");
    setHeroImage(item.heroImage || "");
    setIsPublished(Boolean(item.isPublished));
    setSelectedTourIds(Array.isArray(item.tourIds) ? item.tourIds : []);
    setTourSearch("");
    setFormError(null);
    setMode("form");
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const toggleTour = (tourId: string) => {
    setSelectedTourIds((prev) =>
      prev.includes(tourId)
        ? prev.filter((id) => id !== tourId)
        : [...prev, tourId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const trimmedSlug = slug.trim().toLowerCase();
    if (!trimmedName) {
      setFormError("Destination name is required.");
      return;
    }
    if (!trimmedSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmedSlug)) {
      setFormError(
        "URL slug must contain only lowercase letters, numbers, and hyphens."
      );
      return;
    }

    const payload = {
      name: trimmedName,
      slug: trimmedSlug,
      description: description.trim(),
      seoTitle: seoTitle.trim(),
      metaDescription: metaDescription.trim(),
      heroImage: heroImage.trim(),
      isPublished,
      tourIds: selectedTourIds,
    };

    try {
      if (editing) {
        await updateDestination({
          destinationId: editing.id,
          body: payload,
        }).unwrap();
      } else {
        await createDestination(payload).unwrap();
      }
      resetForm();
      setMode("list");
    } catch (err: any) {
      setFormError(
        err?.data?.message ||
          err?.message ||
          "Failed to save destination. Please check your inputs."
      );
    }
  };

  const handleTogglePublish = async (item: DestinationItem) => {
    try {
      await updateDestination({
        destinationId: item.id,
        body: { isPublished: !item.isPublished },
      }).unwrap();
    } catch {
      // handled by RTK Query
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;
    try {
      await deleteDestination({ destinationId: deletingTarget.id }).unwrap();
      setDeletingTarget(null);
    } catch {
      setDeletingTarget(null);
    }
  };

  const handleClose = () => {
    resetForm();
    setMode("list");
    onClose();
  };

  return (
    <>
      <Dialog
        isOpen={isOpen}
        onClose={handleClose}
        title={
          mode === "list"
            ? "Manage SEO Destinations"
            : editing
              ? `Edit Destination: ${editing.name}`
              : "Create SEO Destination"
        }
        description={
          mode === "list"
            ? "Create and manage SEO destination landing pages (/tour-destination/[slug]) and their associated tours."
            : "Configure destination details, SEO metadata, and manually associated tours."
        }
        size="xl"
      >
        <div
          className="space-y-4 pt-1"
          data-testid="manage-destinations-dialog"
        >
          {mode === "list" ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#74818A]">
                  {destinations.length}{" "}
                  {destinations.length === 1 ? "destination" : "destinations"}
                </p>
                {canEdit && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={openCreate}
                    data-testid="create-destination-button"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New Destination</span>
                  </Button>
                )}
              </div>

              <div className="max-h-[420px] overflow-y-auto space-y-2.5 pr-1">
                {isLoading ? (
                  <div
                    className="flex items-center justify-center gap-2 py-12 text-xs text-[#74818A]"
                    data-testid="destinations-loading"
                  >
                    <Loader2 className="h-4 w-4 animate-spin text-[#176779]" />
                    <span>Loading destinations...</span>
                  </div>
                ) : isError ? (
                  <div
                    className="flex flex-col items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50/50 py-8 text-center"
                    data-testid="destinations-error"
                  >
                    <AlertCircle className="h-5 w-5 text-red-500" />
                    <p className="text-xs font-medium text-red-700">
                      Unable to load destinations.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => refetch()}
                      className="rounded-lg text-xs cursor-pointer"
                    >
                      Retry
                    </Button>
                  </div>
                ) : destinations.length === 0 ? (
                  <div
                    className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] py-10 text-center"
                    data-testid="destinations-empty"
                  >
                    <MapPin className="mx-auto h-7 w-7 text-[#8A9A9C]" />
                    <p className="mt-2 text-xs font-semibold text-[#18282A]">
                      No SEO destinations yet
                    </p>
                    <p className="mt-1 text-[11px] text-[#74818A]">
                      Create your first destination landing page to curate tours
                      and share via WhatsApp.
                    </p>
                  </div>
                ) : (
                  destinations.map((dest) => (
                    <div
                      key={dest.id}
                      data-testid={`destination-row-${dest.slug}`}
                      className="flex flex-col gap-3 rounded-xl border border-[#E5EAED] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between hover:border-[#C9D6D8] transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#18282A] truncate">
                            {dest.name}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              dest.isPublished
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {dest.isPublished ? "Published" : "Draft"}
                          </span>
                          <span className="rounded-full bg-[#F5F8F9] px-2 py-0.5 text-[10px] font-medium text-[#74818A]">
                            {dest.tourCount}{" "}
                            {dest.tourCount === 1 ? "tour" : "tours"} (
                            {dest.publishedTourCount} published)
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#74818A]">
                          <span className="font-mono text-[#176779]">
                            /tour-destination/{dest.slug}/
                          </span>
                          <span>Updated {formatDate(dest.updatedAt)}</span>
                        </div>
                      </div>

                      {canEdit && (
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleTogglePublish(dest)}
                            disabled={isUpdating}
                            data-testid={`toggle-publish-${dest.slug}`}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer"
                          >
                            {dest.isPublished ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                <span>Unpublish</span>
                              </>
                            ) : (
                              <>
                                <Globe className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Publish</span>
                              </>
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(dest)}
                            data-testid={`edit-destination-${dest.slug}`}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDeletingTarget(dest)}
                            data-testid={`delete-destination-${dest.slug}`}
                            className="inline-flex items-center gap-1 rounded-lg border-red-200 px-2.5 py-1.5 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-end border-t border-[#E5EAED] pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  className="rounded-xl text-xs font-semibold text-[#74818A] cursor-pointer"
                >
                  Close
                </Button>
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-4"
              data-testid="destination-form"
            >
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setMode("list");
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#176779] hover:underline cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Destinations
              </button>

              {formError && (
                <div
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                  data-testid="destination-form-error"
                >
                  {formError}
                </div>
              )}

              <div className="max-h-[420px] overflow-y-auto space-y-4 pr-1">
                {/* Basic Info */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                      Destination Name *
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="e.g. Jet Ski Phuket"
                      data-testid="destination-name-input"
                      className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                      URL Slug *
                    </label>
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(e.target.value);
                      }}
                      placeholder="e.g. jet-ski-phuket"
                      data-testid="destination-slug-input"
                      className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 font-mono text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Introduce this destination for travelers..."
                    data-testid="destination-description-input"
                    className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                  />
                </div>

                {/* SEO Settings */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                      SEO Title
                    </label>
                    <input
                      type="text"
                      value={seoTitle}
                      onChange={(e) => setSeoTitle(e.target.value)}
                      placeholder="Custom browser/search title"
                      data-testid="destination-seo-title-input"
                      className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                      Hero Image URL
                    </label>
                    <input
                      type="text"
                      value={heroImage}
                      onChange={(e) => setHeroImage(e.target.value)}
                      placeholder="https://... or /images/..."
                      data-testid="destination-hero-image-input"
                      className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#18282A]">
                    Meta Description
                  </label>
                  <textarea
                    rows={2}
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="Concise SEO summary for search results and WhatsApp previews..."
                    data-testid="destination-meta-description-input"
                    className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                  />
                </div>

                {/* Associated Tours */}
                <div className="space-y-2 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#18282A]">
                      Associated Tours ({selectedTourIds.length} selected)
                    </label>
                    {selectedTourIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedTourIds([])}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#74818A] hover:text-red-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                        Clear all
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#74818A]" />
                    <input
                      type="text"
                      value={tourSearch}
                      onChange={(e) => setTourSearch(e.target.value)}
                      placeholder="Search existing tours to associate..."
                      data-testid="destination-tour-search-input"
                      className="w-full rounded-lg border border-[#E5EAED] bg-white py-1.5 pl-8 pr-3 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                    />
                  </div>

                  <div className="max-h-40 overflow-y-auto space-y-1">
                    {isLoadingTours ? (
                      <p className="py-3 text-center text-[11px] text-[#74818A]">
                        Loading tours...
                      </p>
                    ) : filteredTours.length === 0 ? (
                      <p className="py-3 text-center text-[11px] text-[#74818A]">
                        No tours found.
                      </p>
                    ) : (
                      filteredTours.map((tour) => {
                        const checked = selectedTourIds.includes(tour.id);
                        return (
                          <button
                            key={tour.id}
                            type="button"
                            onClick={() => toggleTour(tour.id)}
                            data-testid={`select-tour-${tour.id}`}
                            className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                              checked
                                ? "border-[#176779] bg-[#E8F6F8] text-[#18282A]"
                                : "border-transparent bg-white text-[#18282A] hover:border-[#C9D6D8]"
                            }`}
                          >
                            <div className="min-w-0 flex-1 pr-2">
                              <span className="block truncate font-medium">
                                {tour.name}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="rounded-full bg-[#F5F8F9] px-1.5 py-0.5 text-[10px] text-[#74818A]">
                                {tour.status}
                              </span>
                              {checked && (
                                <Check className="h-3.5 w-3.5 text-[#176779]" />
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Publish status */}
                <label className="flex items-center gap-2.5 rounded-xl border border-[#E5EAED] bg-white px-3 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    data-testid="destination-published-checkbox"
                    className="h-4 w-4 rounded border-[#C9D6D8] text-[#176779] focus:ring-[#176779]"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-[#18282A]">
                      Publish Destination Landing Page
                    </span>
                    <span className="block text-[11px] text-[#74818A]">
                      Only published destinations are publicly accessible and
                      shareable via WhatsApp.
                    </span>
                  </div>
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-[#E5EAED] pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetForm();
                    setMode("list");
                  }}
                  className="rounded-xl text-xs font-semibold text-[#74818A] cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  data-testid="save-destination-button"
                  className="rounded-xl bg-[#176779] px-4 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
                >
                  {isCreating || isUpdating
                    ? "Saving..."
                    : editing
                      ? "Save Changes"
                      : "Create Destination"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </Dialog>

      <ConfirmDialog
        isOpen={Boolean(deletingTarget)}
        onClose={() => setDeletingTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete SEO Destination"
        description={
          deletingTarget
            ? `Are you sure you want to delete "${deletingTarget.name}"? Associated tours will remain untouched.`
            : ""
        }
        confirmLabel="Delete Destination"
        variant="danger"
        isLoading={isDeleting}
      />
    </>
  );
}
