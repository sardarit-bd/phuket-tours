"use client";

import * as React from "react";
import {
  MessageCircle,
  Link2,
  Check,
  Search,
  Tag,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useGetAdminTourCategoriesQuery } from "../../api/admin-api";
import {
  buildCategoryUrl,
  buildCategoryShareMessage,
  buildWhatsAppShareUrl,
} from "@/lib/share/whatsapp";

export interface ShareLinksDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShareLinksDialog({ isOpen, onClose }: ShareLinksDialogProps) {
  const [search, setSearch] = React.useState("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const {
    data: response,
    isLoading,
    isError,
    refetch,
  } = useGetAdminTourCategoriesQuery(undefined, {
    skip: !isOpen,
  });

  const categories = response?.data ?? [];

  const filteredCategories = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) || cat.slug.toLowerCase().includes(q)
    );
  }, [categories, search]);

  const handleCopy = async (id: string, url: string) => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Share Public Links"
      description="Copy or share public tour category links directly via WhatsApp."
      size="lg"
    >
      <div className="space-y-4 pt-1" data-testid="share-links-dialog">
        {/* Tabs Header */}
        <div
          role="tablist"
          aria-label="Share link types"
          className="flex items-center gap-2 border-b border-[#E5EAED] pb-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={true}
            data-testid="share-links-categories-tab"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8F6F8] px-3 py-1.5 text-xs font-semibold text-[#176779]"
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Categories</span>
            {!isLoading && (
              <span className="ml-0.5 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-[#176779]">
                {categories.length}
              </span>
            )}
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#74818A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter categories..."
            aria-label="Filter categories"
            data-testid="share-links-search-input"
            className="w-full rounded-xl border border-[#E5EAED] bg-[#F8FAFB] py-2 pl-9 pr-3 text-xs text-[#18282A] placeholder:text-[#8A9A9C] focus:border-[#176779] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Categories List */}
        <div className="max-h-[360px] overflow-y-auto space-y-2 pr-1">
          {isLoading ? (
            <div
              className="flex items-center justify-center gap-2 py-10 text-xs text-[#74818A]"
              data-testid="share-links-loading"
            >
              <Loader2 className="h-4 w-4 animate-spin text-[#176779]" />
              <span>Loading categories...</span>
            </div>
          ) : isError ? (
            <div
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50/50 py-8 text-center"
              data-testid="share-links-error"
            >
              <AlertCircle className="h-5 w-5 text-red-500" />
              <p className="text-xs font-medium text-red-700">
                Unable to load tour categories.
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
          ) : filteredCategories.length === 0 ? (
            <div
              className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] py-8 text-center text-xs text-[#74818A]"
              data-testid="share-links-empty"
            >
              {categories.length === 0
                ? "No tour categories found yet."
                : "No categories match your search."}
            </div>
          ) : (
            filteredCategories.map((category) => {
              const categoryUrl = buildCategoryUrl(category.slug);
              const whatsappUrl = buildWhatsAppShareUrl(
                buildCategoryShareMessage(category.name),
                categoryUrl
              );
              const isCopied = copiedId === category.id;

              return (
                <div
                  key={category.id}
                  data-testid={`share-category-row-${category.slug}`}
                  className="flex flex-col gap-2 rounded-xl border border-[#E5EAED] bg-white p-3 sm:flex-row sm:items-center sm:justify-between hover:border-[#C9D6D8] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-semibold text-[#18282A]">
                        {category.name}
                      </span>
                      {typeof category.usageCount === "number" && (
                        <span className="shrink-0 rounded-full bg-[#F5F8F9] px-2 py-0.5 text-[10px] font-medium text-[#74818A]">
                          {category.usageCount}{" "}
                          {category.usageCount === 1 ? "tour" : "tours"}
                        </span>
                      )}
                    </div>
                    <p
                      className="mt-0.5 truncate text-[11px] text-[#74818A]"
                      title={categoryUrl}
                    >
                      {categoryUrl}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopy(category.id, categoryUrl)}
                      data-testid={`copy-category-url-${category.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] cursor-pointer"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5 text-[#74818A]" />
                      )}
                      <span>{isCopied ? "Copied!" : "Copy URL"}</span>
                    </Button>

                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`whatsapp-category-${category.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Share via WhatsApp</span>
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[#E5EAED] pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-xl text-xs font-semibold text-[#74818A] hover:bg-[#F8FAFB] cursor-pointer"
          >
            Close
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
