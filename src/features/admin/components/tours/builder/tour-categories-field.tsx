"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Search,
  Tag,
  Trash2,
  X,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  useGetAdminTourCategoriesQuery,
  useCreateAdminTourCategoryMutation,
  useDeleteAdminTourCategoryMutation,
} from "../../../api/admin-api";

export interface TourCategoryItem {
  id: string;
  slug: string;
  name: string;
  usageCount?: number;
}

export interface TourCategoriesFieldProps {
  metadata?: Record<string, unknown>;
  onChange: (metadataPatch: {
    categories: string[];
    categoryIds: string[];
    tourType: string | undefined;
  }) => void;
}

const MAX_DROPDOWN_HEIGHT = 232;
const SAFE_TOP_OFFSET = 88;
const VIEWPORT_PADDING = 12;

function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

function toSlug(raw: string): string {
  return normalizeName(raw)
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatFallbackLabel(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: "bottom" | "top";
}

/**
 * Shared Multi-Select Tour Categories field with permanent "+ Create New Category" link
 * and Create Category modal, used across all 6 Package Builders.
 * Connected to the centralized /admin/tour-categories registry.
 */
export function TourCategoriesField({ metadata, onChange }: TourCategoriesFieldProps) {
  const {
    data: categoriesResponse,
    isLoading,
    isError,
    refetch,
  } = useGetAdminTourCategoriesQuery();
  const [createCategory, { isLoading: isCreating }] = useCreateAdminTourCategoryMutation();
  const [deleteCategory, { isLoading: isDeleting }] = useDeleteAdminTourCategoryMutation();

  const allCategories: TourCategoryItem[] = React.useMemo(
    () => categoriesResponse?.data ?? [],
    [categoriesResponse?.data]
  );

  const bySlug = React.useMemo(() => {
    const map = new Map<string, TourCategoryItem>();
    for (const c of allCategories) map.set(c.slug, c);
    return map;
  }, [allCategories]);

  const byId = React.useMemo(() => {
    const map = new Map<string, TourCategoryItem>();
    for (const c of allCategories) map.set(c.id, c);
    return map;
  }, [allCategories]);

  // Resolve currently assigned category slugs from metadata (multi-category + legacy fallback)
  const selectedSlugs: string[] = React.useMemo(() => {
    const meta = (metadata || {}) as Record<string, unknown>;
    const slugs = new Set<string>();

    if (Array.isArray(meta.categoryIds)) {
      for (const id of meta.categoryIds) {
        if (typeof id === "string") {
          const found = byId.get(id);
          if (found) slugs.add(found.slug);
        }
      }
    }

    if (Array.isArray(meta.categories)) {
      for (const c of meta.categories) {
        if (typeof c === "string" && c.trim()) {
          const s = toSlug(c);
          if (s && s !== "all") slugs.add(s);
        }
      }
    } else {
      if (typeof meta.tourType === "string" && meta.tourType.trim()) {
        const s = toSlug(meta.tourType);
        if (s && s !== "all") slugs.add(s);
      }
      if (typeof meta.category === "string" && meta.category.trim()) {
        const s = toSlug(meta.category);
        if (s && s !== "all") slugs.add(s);
      }
    }

    return Array.from(slugs);
  }, [metadata, byId]);

  // Dropdown state
  const [isOpen, setIsOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [menuPos, setMenuPos] = React.useState<MenuPosition | null>(null);

  // Create modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [newCategoryName, setNewCategoryName] = React.useState("");
  const [createError, setCreateError] = React.useState<string | null>(null);

  // Delete confirmation modal state
  const [categoryToDelete, setCategoryToDelete] = React.useState<TourCategoryItem | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  // Success toast state
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  const triggerRef = React.useRef<HTMLDivElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const createInputRef = React.useRef<HTMLInputElement>(null);
  const createInFlightRef = React.useRef(false);

  // Auto-dismiss transient success toast
  React.useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Auto-focus modal input when Create Category modal opens
  React.useEffect(() => {
    if (!isCreateModalOpen) return;
    const frame = requestAnimationFrame(() => {
      createInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [isCreateModalOpen]);

  const computeMenuPosition = React.useCallback((): MenuPosition | null => {
    const el = triggerRef.current;
    if (!el || typeof window === "undefined") return null;

    const rect = el.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    const spaceBelow = Math.max(0, viewportHeight - rect.bottom - VIEWPORT_PADDING);
    const spaceAbove = Math.max(0, rect.top - SAFE_TOP_OFFSET);

    const openUpward = spaceBelow < 200 && spaceAbove > spaceBelow;
    const placement: "bottom" | "top" = openUpward ? "top" : "bottom";

    const available = placement === "top" ? spaceAbove : spaceBelow;
    const maxHeight = Math.min(MAX_DROPDOWN_HEIGHT, Math.max(120, Math.floor(available)));

    const maxAllowedWidth = Math.max(200, viewportWidth - VIEWPORT_PADDING * 2);
    const width = Math.min(rect.width, maxAllowedWidth);
    const left = Math.max(
      VIEWPORT_PADDING,
      Math.min(rect.left, viewportWidth - width - VIEWPORT_PADDING)
    );
    const top = placement === "top" ? rect.top - 4 : rect.bottom + 4;

    return { top, left, width, maxHeight, placement };
  }, []);

  React.useEffect(() => {
    if (!isOpen) {
      setMenuPos(null);
      return;
    }

    const updatePos = () => {
      const next = computeMenuPosition();
      if (next) setMenuPos(next);
    };

    updatePos();

    const handleScroll = (e: Event) => {
      if (dropdownRef.current && e.target instanceof Node && dropdownRef.current.contains(e.target)) {
        return;
      }
      updatePos();
    };

    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [isOpen, computeMenuPosition]);

  // Close dropdown reliably on outside click or Escape key
  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (dropdownRef.current?.contains(target)) return;
      setIsOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const commitSlugs = React.useCallback(
    (nextSlugs: string[], extraCategory?: TourCategoryItem) => {
      const uniqueSlugs = Array.from(new Set(nextSlugs.filter(Boolean)));
      const nextIds: string[] = [];
      for (const slug of uniqueSlugs) {
        const matched =
          extraCategory && extraCategory.slug === slug ? extraCategory : bySlug.get(slug);
        if (matched?.id) nextIds.push(matched.id);
      }
      onChange({
        categories: uniqueSlugs,
        categoryIds: nextIds,
        tourType: uniqueSlugs[0],
      });
    },
    [bySlug, onChange]
  );

  const handleSelectExisting = (slug: string) => {
    if (selectedSlugs.includes(slug)) {
      commitSlugs(selectedSlugs.filter((s) => s !== slug));
    } else {
      commitSlugs([...selectedSlugs, slug]);
    }
    setSearchTerm("");
    setIsOpen(false);
  };

  const removeSlug = (e: React.MouseEvent, slug: string) => {
    e.stopPropagation();
    commitSlugs(selectedSlugs.filter((s) => s !== slug));
  };

  const normalizedSearch = normalizeName(searchTerm);
  const searchSlug = toSlug(normalizedSearch);

  const filteredCategories = React.useMemo(() => {
    if (!normalizedSearch) return allCategories;
    const lower = normalizedSearch.toLowerCase();
    return allCategories.filter(
      (c) => c.name.toLowerCase().includes(lower) || c.slug.includes(searchSlug)
    );
  }, [allCategories, normalizedSearch, searchSlug]);

  const exactSearchMatch = React.useMemo(() => {
    if (!normalizedSearch) return undefined;
    const lower = normalizedSearch.toLowerCase();
    return allCategories.find(
      (c) => c.slug === searchSlug || c.name.toLowerCase() === lower
    );
  }, [allCategories, normalizedSearch, searchSlug]);

  const handleOpenCreateModal = () => {
    setIsOpen(false);
    setNewCategoryName("");
    setCreateError(null);
    setIsCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    if (createInFlightRef.current || isCreating) return;
    setIsCreateModalOpen(false);
    setNewCategoryName("");
    setCreateError(null);
  };

  const handleCreateCategory = async () => {
    if (createInFlightRef.current || isCreating) return;

    const normalizedName = normalizeName(newCategoryName);
    const candidateSlug = toSlug(normalizedName);

    if (!normalizedName) {
      setCreateError("Category name is required.");
      return;
    }

    if (!candidateSlug || candidateSlug === "all") {
      setCreateError("Please enter a valid category name.");
      return;
    }

    const existingDuplicate = allCategories.find(
      (c) => c.slug === candidateSlug || c.name.toLowerCase() === normalizedName.toLowerCase()
    );
    if (existingDuplicate) {
      setCreateError(`Category "${existingDuplicate.name}" already exists.`);
      return;
    }

    createInFlightRef.current = true;
    setCreateError(null);

    try {
      const res = await createCategory({ name: normalizedName }).unwrap();
      const created = res?.data;
      if (created?.slug) {
        commitSlugs([...selectedSlugs, created.slug], created);
        setIsCreateModalOpen(false);
        setNewCategoryName("");
        setCreateError(null);
        setToastMessage(`Category "${created.name}" created and assigned`);
      }
    } catch (err: any) {
      setCreateError(
        err?.data?.message || err?.message || "Failed to create category. Please try again."
      );
    } finally {
      createInFlightRef.current = false;
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!categoryToDelete || isDeleting) return;
    setDeleteError(null);
    const target = categoryToDelete;
    try {
      await deleteCategory({ categoryId: target.id }).unwrap();
      if (selectedSlugs.includes(target.slug)) {
        commitSlugs(selectedSlugs.filter((s) => s !== target.slug));
      }
      setCategoryToDelete(null);
      setToastMessage(`Deleted category "${target.name}"`);
    } catch (err: any) {
      setDeleteError(
        err?.data?.message || err?.message || "Failed to delete category. Please try again."
      );
    }
  };

  const dropdownMenu =
    isOpen && menuPos ? (
      <div
        ref={dropdownRef}
        role="listbox"
        aria-label="Tour categories options"
        data-testid="tour-categories-dropdown"
        data-placement={menuPos.placement}
        style={{
          position: "fixed",
          top: menuPos.top,
          left: menuPos.left,
          width: menuPos.width,
          transform: menuPos.placement === "top" ? "translateY(-100%)" : undefined,
        }}
        className="z-40 rounded-xl border border-[#DCE4E8] bg-white shadow-lg overflow-hidden"
      >
        <div
          style={{ maxHeight: menuPos.maxHeight }}
          className="overflow-y-auto overscroll-contain p-1.5 space-y-0.5"
          data-testid="tour-categories-scroll-container"
        >
          {isError && (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <span className="flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Failed to load categories.
              </span>
              <button
                type="button"
                onClick={() => refetch()}
                className="font-semibold underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {!isError && filteredCategories.length === 0 && (
            <p className="px-2.5 py-2.5 text-xs text-[#74818A] text-center">
              {isLoading
                ? "Loading categories..."
                : normalizedSearch
                  ? "No matching categories found."
                  : "No categories available yet."}
            </p>
          )}

          {filteredCategories.map((cat) => {
            const isSelected = selectedSlugs.includes(cat.slug);
            return (
              <div
                key={cat.id}
                className={`group flex items-center justify-between gap-1 rounded-lg transition-colors ${
                  isSelected
                    ? "bg-[#E8F4F6] text-[#176779]"
                    : "text-[#18282A] hover:bg-[#F5F8F9]"
                }`}
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectExisting(cat.slug)}
                  data-testid={`tour-category-option-${cat.slug}`}
                  className={`flex-1 min-w-0 flex items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs cursor-pointer ${
                    isSelected ? "font-semibold" : ""
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 text-[#176779] shrink-0" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteError(null);
                    setIsOpen(false);
                    setCategoryToDelete(cat);
                  }}
                  aria-label={`Delete ${cat.name}`}
                  title={`Delete "${cat.name}"`}
                  data-testid={`tour-category-delete-${cat.slug}`}
                  className="mr-1 p-1 rounded-md text-[#96A4AB] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    ) : null;

  const successToast =
    toastMessage ? (
      <div
        role="status"
        aria-live="polite"
        data-testid="tour-category-toast"
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-xs font-medium text-emerald-800 shadow-lg"
      >
        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
        <span>{toastMessage}</span>
        <button
          type="button"
          onClick={() => setToastMessage(null)}
          aria-label="Dismiss notification"
          className="ml-1 rounded-md p-0.5 text-emerald-600/70 hover:bg-emerald-50 hover:text-emerald-800 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    ) : null;

  return (
    <div
      className="space-y-2 pt-3 border-t border-[#EEF2F3]"
      data-testid="tour-categories-field"
    >
      <div className="flex items-center justify-between gap-2 min-h-[20px]">
        <label
          htmlFor="tour-categories-search-input"
          className="block text-sm font-semibold text-[#18282A]"
        >
          Tour Categories
        </label>
        {selectedSlugs.length > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              commitSlugs([]);
            }}
            className="text-xs font-medium text-[#74818A] hover:text-rose-600 cursor-pointer shrink-0"
            data-testid="tour-categories-clear-all"
          >
            Clear
          </button>
        )}
      </div>

      {/* Selected Category Chips */}
      {selectedSlugs.length > 0 && (
        <div className="flex flex-wrap gap-1.5" data-testid="tour-categories-selected-chips">
          {selectedSlugs.map((slug) => {
            const label = bySlug.get(slug)?.name || formatFallbackLabel(slug);
            return (
              <span
                key={slug}
                data-testid={`tour-category-chip-${slug}`}
                className="inline-flex items-center gap-1 rounded-full border border-[#176779]/25 bg-[#E8F4F6] px-2.5 py-0.5 text-xs font-medium text-[#176779]"
              >
                <Tag className="h-3 w-3 shrink-0" />
                <span>{label}</span>
                <button
                  type="button"
                  onClick={(e) => removeSlug(e, slug)}
                  aria-label={`Remove ${label}`}
                  data-testid={`tour-category-remove-${slug}`}
                  className="rounded-full p-0.5 hover:bg-[#176779]/15 transition-colors cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Search / Select Input */}
      <div
        ref={triggerRef}
        className={`flex items-center gap-2 rounded-xl border bg-white px-3 h-10 transition-colors ${
          isOpen
            ? "border-[#176779] ring-2 ring-[#176779]/15"
            : "border-[#E5EAED] hover:border-[#C9D6D8]"
        }`}
        onClick={() => {
          setIsOpen(true);
          inputRef.current?.focus();
        }}
      >
        <Search className="h-3.5 w-3.5 text-[#74818A] shrink-0" />
        <input
          ref={inputRef}
          id="tour-categories-search-input"
          type="text"
          value={searchTerm}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (exactSearchMatch) {
                handleSelectExisting(exactSearchMatch.slug);
              }
            } else if (e.key === "Escape") {
              e.preventDefault();
              setIsOpen(false);
              inputRef.current?.blur();
            }
          }}
          placeholder="Search categories..."
          className="flex-1 bg-transparent text-xs sm:text-sm text-[#18282A] placeholder:text-[#96A4AB] focus:outline-none min-w-0"
          data-testid="tour-categories-search-input"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
        />
        <button
          type="button"
          aria-label={isOpen ? "Close categories dropdown" : "Open categories dropdown"}
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen((prev) => !prev);
          }}
          className="p-0.5 text-[#74818A] hover:text-[#18282A] cursor-pointer shrink-0"
          data-testid="tour-categories-toggle-btn"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#176779]" />
          ) : (
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
            />
          )}
        </button>
      </div>

      {/* Permanent "+ Create New Category" Link */}
      <div className="flex justify-center pt-0.5">
        <button
          type="button"
          onClick={handleOpenCreateModal}
          data-testid="tour-category-open-create-modal-btn"
          className="text-xs font-medium text-[#176779] underline underline-offset-2 hover:text-[#114F5D] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176779] rounded-sm px-1 py-0.5"
        >
          + Create New Category
        </button>
      </div>

      {/* Portal Dropdown */}
      {typeof document !== "undefined" && dropdownMenu
        ? createPortal(dropdownMenu, document.body)
        : null}

      {/* Floating Success Toast */}
      {typeof document !== "undefined" && successToast
        ? createPortal(successToast, document.body)
        : null}

      {/* Create New Category Modal */}
      <Dialog
        isOpen={isCreateModalOpen}
        onClose={handleCloseCreateModal}
        title="Create New Category"
        description="Enter a name for your new tour category."
        size="sm"
        showCloseButton={!isCreating}
      >
        <div className="space-y-4" data-testid="create-tour-category-modal">
          <div className="space-y-1.5">
            <label
              htmlFor="new-tour-category-name"
              className="block text-xs font-semibold text-[#18282A]"
            >
              Category Name
            </label>
            <input
              ref={createInputRef}
              id="new-tour-category-name"
              type="text"
              value={newCategoryName}
              disabled={isCreating}
              onChange={(e) => {
                setNewCategoryName(e.target.value);
                if (createError) setCreateError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleCreateCategory();
                }
              }}
              placeholder="e.g. Family Island Tours"
              data-testid="create-category-name-input"
              className={`w-full h-10 rounded-xl border bg-white px-3 text-sm text-[#18282A] placeholder:text-[#96A4AB] focus:outline-none transition-colors disabled:bg-[#F5F8F9] disabled:opacity-70 ${
                createError
                  ? "border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                  : "border-[#DCE4E8] focus:border-[#176779] focus:ring-2 focus:ring-[#176779]/15"
              }`}
            />
            {createError && (
              <p
                className="flex items-center gap-1.5 text-xs text-rose-600 pt-0.5"
                role="alert"
                data-testid="create-category-error-msg"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{createError}</span>
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#E5EAED] pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isCreating}
              onClick={handleCloseCreateModal}
              className="text-xs cursor-pointer"
              data-testid="create-category-cancel-btn"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isCreating}
              onClick={() => void handleCreateCategory()}
              className="bg-[#176779] text-xs font-semibold text-white hover:bg-[#114F5D] cursor-pointer"
              data-testid="create-category-submit-btn"
            >
              {isCreating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Creating...
                </>
              ) : (
                "Create Category"
              )}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Global Shared Category Delete Confirmation Dialog */}
      <Dialog
        isOpen={categoryToDelete !== null}
        onClose={() => {
          if (!isDeleting) {
            setCategoryToDelete(null);
            setDeleteError(null);
          }
        }}
        title="Delete Category?"
        size="sm"
        showCloseButton={!isDeleting}
      >
        <div className="space-y-4 pt-1" data-testid="delete-tour-category-dialog">
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div className="space-y-1.5 text-xs text-[#465D61]">
              <p className="font-semibold text-[#18282A]">
                {categoryToDelete?.name}
              </p>
              <p className="leading-relaxed">
                This category will be removed from all tours currently assigned to it and will no
                longer appear in the public Tour Listing filters. This action cannot be undone.
              </p>
              {typeof categoryToDelete?.usageCount === "number" && (
                <p
                  className="font-medium text-rose-800"
                  data-testid="delete-category-usage-count"
                >
                  {categoryToDelete.usageCount === 0
                    ? "Not currently assigned to any tours."
                    : `Currently assigned to ${categoryToDelete.usageCount} ${
                        categoryToDelete.usageCount === 1 ? "tour" : "tours"
                      }.`}
                </p>
              )}
            </div>
          </div>

          {deleteError && (
            <p
              className="flex items-center gap-1.5 text-xs text-rose-600"
              role="alert"
              data-testid="delete-category-error-msg"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{deleteError}</span>
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#E5EAED] pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDeleting}
              onClick={() => {
                setCategoryToDelete(null);
                setDeleteError(null);
              }}
              className="text-xs cursor-pointer"
              data-testid="delete-category-cancel-btn"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isDeleting}
              onClick={() => void handleConfirmDeleteCategory()}
              className="bg-rose-600 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              data-testid="delete-category-confirm-btn"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Deleting...
                </>
              ) : (
                "Delete Category"
              )}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
