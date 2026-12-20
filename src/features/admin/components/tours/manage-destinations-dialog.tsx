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
  UploadCloud,
  ImageIcon,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  useGetAdminTourDestinationsQuery,
  useCreateAdminTourDestinationMutation,
  useUpdateAdminTourDestinationMutation,
  useDeleteAdminTourDestinationMutation,
  useGetAdminMinimalToursQuery,
  useLazyGetAdminMinimalToursQuery,
} from "../../api/admin-api";
import {
  useCreateUploadSignatureMutation,
  useConfirmUploadedMediaMutation,
} from "../../api/admin-media-api";
import {
  validateMediaFile,
  validateImageDimensions,
  uploadToCloudinaryWithProgress,
} from "../../utils/cloudinary-upload";
import { getCardImageUrl } from "../../utils/cloudinary-url";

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

export function slugifyDestinationName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function makeUniqueSlug(
  baseSlug: string,
  existingSlugs: Set<string>
): string {
  if (!baseSlug) return "";
  if (!existingSlugs.has(baseSlug)) return baseSlug;
  let suffix = 2;
  while (existingSlugs.has(`${baseSlug}-${suffix}`)) {
    suffix += 1;
  }
  return `${baseSlug}-${suffix}`;
}

function buildAutoSeoTitle(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "";
  return trimmed.toLowerCase().includes("tour")
    ? trimmed
    : `${trimmed} Tours`;
}

function buildAutoMetaDescription(description: string): string {
  const trimmed = description.trim().replace(/\s+/g, " ");
  if (!trimmed) return "";
  return trimmed.length > 160 ? `${trimmed.slice(0, 157)}...` : trimmed;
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

  // Main form state
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [heroImage, setHeroImage] = React.useState("");
  const [isPublished, setIsPublished] = React.useState(false);
  const [selectedTourIds, setSelectedTourIds] = React.useState<string[]>([]);
  const [selectedTourLabels, setSelectedTourLabels] = React.useState<
    Record<string, string>
  >({});
  const [tourSearch, setTourSearch] = React.useState("");
  const [debouncedTourSearch, setDebouncedTourSearch] = React.useState("");

  // Infinite scroll state for Select Tours (cursor-based, 20 per batch)
  const [tourItems, setTourItems] = React.useState<
    Array<{ id: string; name: string; status: string }>
  >([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [hasMoreTours, setHasMoreTours] = React.useState<boolean>(false);
  const [totalTours, setTotalTours] = React.useState<number | null>(null);
  const [isToursInitialLoading, setIsToursInitialLoading] =
    React.useState<boolean>(false);
  const [isToursLoadingMore, setIsToursLoadingMore] =
    React.useState<boolean>(false);
  const [toursError, setToursError] = React.useState<boolean>(false);

  const tourListContainerRef = React.useRef<HTMLDivElement | null>(null);
  const tourSentinelRef = React.useRef<HTMLDivElement | null>(null);
  const inFlightRef = React.useRef<boolean>(false);
  const requestVersionRef = React.useRef<number>(0);
  const activeQueryRef = React.useRef<{ abort?: () => void } | null>(null);

  const [triggerMinimalTours] = useLazyGetAdminMinimalToursQuery();

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTourSearch(tourSearch.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [tourSearch]);

  // Advanced SEO state (auto-populated, collapsed by default)
  const [isAdvancedSeoOpen, setIsAdvancedSeoOpen] = React.useState(false);
  const [slug, setSlug] = React.useState("");
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [seoTitle, setSeoTitle] = React.useState("");
  const [seoTitleTouched, setSeoTitleTouched] = React.useState(false);
  const [metaDescription, setMetaDescription] = React.useState("");
  const [metaDescriptionTouched, setMetaDescriptionTouched] =
    React.useState(false);

  // Cover image upload state
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isUploadingImage, setIsUploadingImage] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [uploadError, setUploadError] = React.useState<string | null>(null);

  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    data: destResponse,
    isLoading,
    isError,
    refetch,
  } = useGetAdminTourDestinationsQuery(undefined, { skip: !isOpen });

  const fetchToursBatch = React.useCallback(
    async (opts: { cursor?: string | null; search: string; reset: boolean }) => {
      if (!opts.reset && inFlightRef.current) return;

      if (opts.reset && activeQueryRef.current?.abort) {
        activeQueryRef.current.abort();
      }

      const version = ++requestVersionRef.current;
      inFlightRef.current = true;
      setToursError(false);

      if (opts.reset) {
        setIsToursInitialLoading(true);
        setIsToursLoadingMore(false);
      } else {
        setIsToursLoadingMore(true);
      }

      try {
        const queryHandle = triggerMinimalTours(
          {
            limit: 20,
            cursor: opts.cursor || undefined,
            search: opts.search || undefined,
            status: "PUBLISHED",
          },
          true
        );
        activeQueryRef.current = queryHandle;

        const res = await queryHandle.unwrap();
        if (version !== requestVersionRef.current) return;

        const incoming = res?.data?.items ?? [];
        const pagination = res?.data?.pagination;

        setTourItems((prev) => {
          if (opts.reset) return incoming;
          const seen = new Set(prev.map((t) => t.id));
          const uniqueIncoming = incoming.filter((t) => !seen.has(t.id));
          return [...prev, ...uniqueIncoming];
        });
        setNextCursor(pagination?.nextCursor ?? null);
        setHasMoreTours(Boolean(pagination?.hasMore));
        setTotalTours(
          typeof pagination?.total === "number" ? pagination.total : incoming.length
        );
      } catch (err: any) {
        if (version !== requestVersionRef.current) return;
        if (err?.name === "AbortError") return;
        setToursError(true);
      } finally {
        if (version === requestVersionRef.current) {
          inFlightRef.current = false;
          setIsToursInitialLoading(false);
          setIsToursLoadingMore(false);
        }
      }
    },
    [triggerMinimalTours]
  );

  // Trigger initial/reset fetch when form opens or debounced search changes
  React.useEffect(() => {
    if (!isOpen || mode !== "form") return;
    fetchToursBatch({
      cursor: null,
      search: debouncedTourSearch,
      reset: true,
    });
  }, [isOpen, mode, debouncedTourSearch, fetchToursBatch]);

  // Abort pending tour fetches when form closes
  React.useEffect(() => {
    if (!isOpen || mode !== "form") {
      requestVersionRef.current += 1;
      inFlightRef.current = false;
      if (activeQueryRef.current?.abort) {
        activeQueryRef.current.abort();
      }
    }
  }, [isOpen, mode]);

  // IntersectionObserver sentinel for infinite scroll inside Select Tours container
  React.useEffect(() => {
    if (!isOpen || mode !== "form") return;
    if (!hasMoreTours || isToursInitialLoading || isToursLoadingMore || toursError) {
      return;
    }
    if (typeof IntersectionObserver === "undefined") return;

    const sentinel = tourSentinelRef.current;
    const root = tourListContainerRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry?.isIntersecting &&
          hasMoreTours &&
          nextCursor &&
          !inFlightRef.current
        ) {
          fetchToursBatch({
            cursor: nextCursor,
            search: debouncedTourSearch,
            reset: false,
          });
        }
      },
      {
        root: root || null,
        rootMargin: "80px",
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    isOpen,
    mode,
    hasMoreTours,
    nextCursor,
    isToursInitialLoading,
    isToursLoadingMore,
    toursError,
    debouncedTourSearch,
    fetchToursBatch,
  ]);

  // Hydrate labels for already-selected tours when editing a destination
  const editingTourIdsParam =
    editing && editing.tourIds.length > 0 ? editing.tourIds.join(",") : "";
  const { data: selectedToursLookup } = useGetAdminMinimalToursQuery(
    {
      ids: editingTourIdsParam,
      status: "ALL",
      limit: 50,
    },
    { skip: !isOpen || mode !== "form" || !editingTourIdsParam }
  );

  React.useEffect(() => {
    const items = selectedToursLookup?.data?.items;
    if (!items || items.length === 0) return;
    setSelectedTourLabels((prev) => {
      const next = { ...prev };
      for (const t of items) {
        next[t.id] = t.name;
      }
      return next;
    });
  }, [selectedToursLookup]);

  const [createDestination, { isLoading: isCreating }] =
    useCreateAdminTourDestinationMutation();
  const [updateDestination, { isLoading: isUpdating }] =
    useUpdateAdminTourDestinationMutation();
  const [deleteDestination, { isLoading: isDeleting }] =
    useDeleteAdminTourDestinationMutation();

  const [createSignature] = useCreateUploadSignatureMutation();
  const [confirmMedia] = useConfirmUploadedMediaMutation();

  const destinations = destResponse?.data ?? [];
  const filteredTours = tourItems;

  const existingSlugs = React.useMemo(() => {
    const set = new Set<string>();
    for (const d of destinations) {
      if (!editing || d.id !== editing.id) {
        set.add(d.slug);
      }
    }
    return set;
  }, [destinations, editing]);



  const resetForm = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setHeroImage("");
    setIsPublished(false);
    setSelectedTourIds([]);
    setSelectedTourLabels({});
    setTourSearch("");
    setDebouncedTourSearch("");
    setTourItems([]);
    setNextCursor(null);
    setHasMoreTours(false);
    setTotalTours(null);
    setToursError(false);
    setIsAdvancedSeoOpen(false);
    setSlug("");
    setSlugTouched(false);
    setSeoTitle("");
    setSeoTitleTouched(false);
    setMetaDescription("");
    setMetaDescriptionTouched(false);
    setIsUploadingImage(false);
    setUploadProgress(0);
    setUploadError(null);
    setFormError(null);
  };

  const openCreate = () => {
    resetForm();
    setMode("form");
  };

  const openEdit = (item: DestinationItem) => {
    setEditing(item);
    setName(item.name);
    setDescription(item.description || "");
    setHeroImage(item.heroImage || "");
    setIsPublished(Boolean(item.isPublished));
    setSelectedTourIds(Array.isArray(item.tourIds) ? item.tourIds : []);
    setSelectedTourLabels({});
    setTourSearch("");
    setDebouncedTourSearch("");
    setTourItems([]);
    setNextCursor(null);
    setHasMoreTours(false);
    setTotalTours(null);
    setToursError(false);
    setIsAdvancedSeoOpen(false);

    // Preserve existing saved SEO values and prevent silent overwrites on name/description edit
    setSlug(item.slug);
    setSlugTouched(true);
    setSeoTitle(item.seoTitle || "");
    setSeoTitleTouched(Boolean(item.seoTitle));
    setMetaDescription(item.metaDescription || "");
    setMetaDescriptionTouched(Boolean(item.metaDescription));

    setIsUploadingImage(false);
    setUploadProgress(0);
    setUploadError(null);
    setFormError(null);
    setMode("form");
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugTouched) {
      const base = slugifyDestinationName(val);
      setSlug(makeUniqueSlug(base, existingSlugs));
    }
    if (!seoTitleTouched) {
      setSeoTitle(buildAutoSeoTitle(val));
    }
  };

  const handleDescriptionChange = (val: string) => {
    setDescription(val);
    if (!metaDescriptionTouched) {
      setMetaDescription(buildAutoMetaDescription(val));
    }
  };

  const handleImageFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    // Reset input so selecting the same file again triggers onChange
    e.target.value = "";
    if (!file) return;

    setUploadError(null);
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
      // 1. Request signed Cloudinary upload params from backend
      const sigResponse = await createSignature({}).unwrap();
      if (!sigResponse.success || !sigResponse.data) {
        throw new Error(
          sigResponse.message || "Unable to initialize image upload."
        );
      }

      const sigData = sigResponse.data;
      setUploadProgress(20);

      // 2. Upload directly to Cloudinary with live progress
      const cldResponse = await uploadToCloudinaryWithProgress(
        file,
        sigData,
        (percent) => {
          setUploadProgress(Math.min(Math.round(20 + percent * 0.65), 85));
        }
      );

      // 3. Confirm uploaded media with backend media library
      setUploadProgress(90);
      const confirmResponse = await confirmMedia({
        publicId: cldResponse.public_id || sigData.publicId,
        uploadToken: sigData.uploadToken,
        assetId: cldResponse.asset_id,
      }).unwrap();

      if (!confirmResponse.success || !confirmResponse.data) {
        throw new Error(
          confirmResponse.message || "Unable to save uploaded image."
        );
      }

      const uploadedUrl =
        confirmResponse.data.secureUrl || cldResponse.secure_url;
      if (!uploadedUrl) {
        throw new Error("Upload completed, but no image URL was returned.");
      }

      setHeroImage(uploadedUrl);
      setUploadProgress(100);
    } catch (err: any) {
      const msg =
        err?.data?.message ||
        err?.message ||
        "Image upload failed. Please try again.";
      setUploadError(msg);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const toggleTour = (tourId: string, tourName?: string) => {
    setSelectedTourIds((prev) =>
      prev.includes(tourId)
        ? prev.filter((id) => id !== tourId)
        : [...prev, tourId]
    );
    if (tourName) {
      setSelectedTourLabels((prev) => ({ ...prev, [tourId]: tourName }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isUploadingImage) {
      setFormError("Please wait for the cover image upload to finish.");
      return;
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Destination name is required.");
      return;
    }

    const finalSlug = (
      slug.trim().toLowerCase() ||
      makeUniqueSlug(slugifyDestinationName(trimmedName), existingSlugs)
    ).trim();

    if (!finalSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(finalSlug)) {
      setFormError(
        "URL slug must contain only lowercase letters, numbers, and hyphens."
      );
      setIsAdvancedSeoOpen(true);
      return;
    }

    const finalSeoTitle =
      seoTitle.trim() || buildAutoSeoTitle(trimmedName);
    const finalMetaDescription =
      metaDescription.trim() || buildAutoMetaDescription(description);

    const payload = {
      name: trimmedName,
      slug: finalSlug,
      description: description.trim(),
      seoTitle: finalSeoTitle,
      metaDescription: finalMetaDescription,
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
            ? "Manage Destinations"
            : editing
              ? `Edit Destination: ${editing.name}`
              : "Create Destination"
        }
        description={
          mode === "list"
            ? "Create and manage destination landing pages and choose which tours appear on each page."
            : "Add basic destination details, a cover photo, and the tours you want to feature."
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
                      No destinations yet
                    </p>
                    <p className="mt-1 text-[11px] text-[#74818A]">
                      Create your first destination page to group tours and
                      share them with customers via WhatsApp.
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

              <div className="max-h-[440px] overflow-y-auto space-y-5 pr-1">
                {/* A. Destination Information */}
                <section className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#74818A]">
                    Destination Information
                  </h3>

                  <div>
                    <label
                      htmlFor="destination-name"
                      className="mb-1 block text-xs font-semibold text-[#18282A]"
                    >
                      Destination Name *
                    </label>
                    <input
                      id="destination-name"
                      type="text"
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="e.g. Jet Ski Phuket"
                      data-testid="destination-name-input"
                      className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                      required
                    />
                    <p className="mt-1 text-[11px] text-[#74818A]">
                      The main heading shown to customers on this destination
                      page.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="destination-description"
                      className="mb-1 block text-xs font-semibold text-[#18282A]"
                    >
                      Short Description
                    </label>
                    <textarea
                      id="destination-description"
                      rows={3}
                      value={description}
                      onChange={(e) => handleDescriptionChange(e.target.value)}
                      placeholder="Briefly describe what makes this destination special for travelers..."
                      data-testid="destination-description-input"
                      className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                    />
                  </div>
                </section>

                {/* B. Destination Cover Image */}
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#74818A]">
                    Destination Cover Image
                  </h3>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleImageFileChange}
                    data-testid="destination-cover-image-input"
                    className="hidden"
                  />

                  {heroImage ? (
                    <div
                      className="overflow-hidden rounded-xl border border-[#E5EAED] bg-white"
                      data-testid="destination-cover-preview"
                    >
                      <div className="relative h-40 w-full bg-[#F5F8F9]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getCardImageUrl(heroImage)}
                          alt={name || "Destination cover preview"}
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#74818A]">
                          <ImageIcon className="h-3.5 w-3.5 text-[#176779]" />
                          Cover image uploaded
                        </span>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isUploadingImage}
                            onClick={() => fileInputRef.current?.click()}
                            data-testid="replace-cover-image-button"
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>Replace Image</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isUploadingImage}
                            onClick={() => {
                              setHeroImage("");
                              setUploadError(null);
                            }}
                            data-testid="remove-cover-image-button"
                            className="inline-flex items-center gap-1 rounded-lg border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isUploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      data-testid="upload-cover-image-button"
                      className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#C9D6D8] bg-[#F8FAFB] px-4 py-6 text-center transition-colors hover:border-[#176779] hover:bg-[#E8F6F8]/40 cursor-pointer disabled:opacity-60"
                    >
                      <UploadCloud className="h-6 w-6 text-[#176779]" />
                      <div>
                        <span className="block text-xs font-semibold text-[#18282A]">
                          Upload a cover photo
                        </span>
                        <span className="mt-0.5 block text-[11px] text-[#74818A]">
                          JPEG, PNG, WebP, or AVIF up to 10MB
                        </span>
                      </div>
                    </button>
                  )}

                  {isUploadingImage && (
                    <div
                      className="space-y-1.5 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3"
                      data-testid="cover-image-upload-progress"
                    >
                      <div className="flex items-center justify-between text-[11px] font-medium text-[#18282A]">
                        <span className="inline-flex items-center gap-1.5">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#176779]" />
                          Uploading cover image...
                        </span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5EAED]">
                        <div
                          className="h-full rounded-full bg-[#176779] transition-all duration-200"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {uploadError && (
                    <div
                      className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                      data-testid="cover-image-upload-error"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{uploadError}</span>
                    </div>
                  )}
                </section>

                {/* C. Select Tours */}
                <section className="space-y-2 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#18282A]">
                      Select Tours ({selectedTourIds.length} selected)
                    </h3>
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

                  {selectedTourIds.length > 0 && (
                    <div
                      className="flex flex-wrap gap-1.5"
                      data-testid="selected-tours-chips"
                    >
                      {selectedTourIds.map((id) => (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1 rounded-full border border-[#176779]/30 bg-[#E8F6F8] px-2.5 py-0.5 text-[11px] font-medium text-[#176779]"
                        >
                          <span className="max-w-[180px] truncate">
                            {selectedTourLabels[id] || id}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleTour(id)}
                            aria-label={`Remove ${selectedTourLabels[id] || id}`}
                            className="hover:text-red-600 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#74818A]" />
                    <input
                      type="text"
                      value={tourSearch}
                      onChange={(e) => setTourSearch(e.target.value)}
                      placeholder="Search published tours to include on this page..."
                      data-testid="destination-tour-search-input"
                      className="w-full rounded-lg border border-[#E5EAED] bg-white py-1.5 pl-8 pr-3 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                    />
                  </div>

                  <div
                    ref={tourListContainerRef}
                    data-testid="destination-tours-scroll-container"
                    className="max-h-48 overflow-y-auto overscroll-contain space-y-1 pr-0.5"
                  >
                    {isToursInitialLoading ? (
                      <div
                        className="flex items-center justify-center gap-1.5 py-4 text-[11px] text-[#74818A]"
                        data-testid="destination-tours-loading"
                      >
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#176779]" />
                        <span>Loading tours...</span>
                      </div>
                    ) : toursError && filteredTours.length === 0 ? (
                      <div
                        className="flex flex-col items-center gap-1.5 py-4 text-center text-[11px] text-red-700"
                        data-testid="destination-tours-error"
                      >
                        <span>Unable to load tours.</span>
                        <button
                          type="button"
                          onClick={() =>
                            fetchToursBatch({
                              cursor: null,
                              search: debouncedTourSearch,
                              reset: true,
                            })
                          }
                          className="font-semibold underline cursor-pointer"
                        >
                          Retry
                        </button>
                      </div>
                    ) : filteredTours.length === 0 ? (
                      <p
                        className="py-3 text-center text-[11px] text-[#74818A]"
                        data-testid="destination-tours-empty"
                      >
                        No tours found.
                      </p>
                    ) : (
                      <>
                        {filteredTours.map((tour) => {
                          const checked = selectedTourIds.includes(tour.id);
                          return (
                            <button
                              key={tour.id}
                              type="button"
                              onClick={() => toggleTour(tour.id, tour.name)}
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
                        })}

                        {hasMoreTours && (
                          <div
                            ref={tourSentinelRef}
                            data-testid="destination-tours-sentinel"
                            className="h-2 w-full"
                            aria-hidden="true"
                          />
                        )}

                        {isToursLoadingMore && (
                          <div
                            className="flex items-center justify-center gap-1.5 py-2 text-[11px] text-[#74818A]"
                            data-testid="destination-tours-loading-more"
                          >
                            <Loader2 className="h-3 w-3 animate-spin text-[#176779]" />
                            <span>Loading more tours...</span>
                          </div>
                        )}

                        {toursError && filteredTours.length > 0 && (
                          <div className="flex items-center justify-center gap-2 py-2 text-[11px] text-red-700">
                            <span>Failed to load more.</span>
                            <button
                              type="button"
                              onClick={() =>
                                fetchToursBatch({
                                  cursor: nextCursor,
                                  search: debouncedTourSearch,
                                  reset: false,
                                })
                              }
                              className="font-semibold underline cursor-pointer"
                            >
                              Retry
                            </button>
                          </div>
                        )}

                        {!hasMoreTours && !isToursLoadingMore && !toursError && (
                          <p
                            className="py-1.5 text-center text-[10px] text-[#8A9A9C]"
                            data-testid="destination-tours-end-of-list"
                          >
                            All {totalTours ?? filteredTours.length} published{" "}
                            {(totalTours ?? filteredTours.length) === 1
                              ? "tour"
                              : "tours"}{" "}
                            loaded
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </section>

                {/* D. Publishing Status */}
                <section>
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
                        Publish this destination page
                      </span>
                      <span className="block text-[11px] text-[#74818A]">
                        Published pages are publicly accessible on the website
                        and ready to share via WhatsApp. Leave unchecked to save
                        as a Draft.
                      </span>
                    </div>
                  </label>
                </section>

                {/* Collapsed Advanced SEO Settings */}
                <section className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB]">
                  <button
                    type="button"
                    onClick={() => setIsAdvancedSeoOpen((prev) => !prev)}
                    aria-expanded={isAdvancedSeoOpen}
                    data-testid="advanced-seo-toggle"
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-left cursor-pointer"
                  >
                    <div>
                      <span className="block text-xs font-semibold text-[#18282A]">
                        Advanced SEO Settings
                      </span>
                      <span className="block text-[11px] text-[#74818A]">
                        Optional — automatically filled from the destination
                        name and description.
                      </span>
                    </div>
                    {isAdvancedSeoOpen ? (
                      <ChevronUp className="h-4 w-4 text-[#74818A]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#74818A]" />
                    )}
                  </button>

                  {isAdvancedSeoOpen && (
                    <div
                      className="space-y-3 border-t border-[#E5EAED] bg-white p-3.5 rounded-b-xl"
                      data-testid="advanced-seo-panel"
                    >
                      <div>
                        <label
                          htmlFor="destination-slug"
                          className="mb-1 block text-xs font-semibold text-[#18282A]"
                        >
                          URL Slug
                        </label>
                        <input
                          id="destination-slug"
                          type="text"
                          value={slug}
                          onChange={(e) => {
                            setSlugTouched(true);
                            setSlug(e.target.value);
                          }}
                          placeholder="e.g. jet-ski-phuket"
                          data-testid="destination-slug-input"
                          className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 font-mono text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                        />
                        <p className="mt-1 text-[11px] text-[#74818A]">
                          The web address for this page: /tour-destination/
                          {slug || "your-slug"}/
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="destination-seo-title"
                          className="mb-1 block text-xs font-semibold text-[#18282A]"
                        >
                          SEO Title
                        </label>
                        <input
                          id="destination-seo-title"
                          type="text"
                          value={seoTitle}
                          onChange={(e) => {
                            setSeoTitleTouched(true);
                            setSeoTitle(e.target.value);
                          }}
                          placeholder="e.g. Jet Ski Phuket Tours"
                          data-testid="destination-seo-title-input"
                          className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                        />
                        <p className="mt-1 text-[11px] text-[#74818A]">
                          The headline shown in Google search results and link
                          previews.
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="destination-meta-description"
                          className="mb-1 block text-xs font-semibold text-[#18282A]"
                        >
                          Meta Description
                        </label>
                        <textarea
                          id="destination-meta-description"
                          rows={2}
                          value={metaDescription}
                          onChange={(e) => {
                            setMetaDescriptionTouched(true);
                            setMetaDescription(e.target.value);
                          }}
                          placeholder="Short summary shown below the title in Google and WhatsApp previews..."
                          data-testid="destination-meta-description-input"
                          className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none"
                        />
                        <p className="mt-1 text-[11px] text-[#74818A]">
                          A brief summary shown under your link in search
                          engines and WhatsApp.
                        </p>
                      </div>
                    </div>
                  )}
                </section>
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
                  disabled={isCreating || isUpdating || isUploadingImage}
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
        title="Delete Destination"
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
