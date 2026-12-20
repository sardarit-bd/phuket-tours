"use client";

import * as React from "react";
import {
  MessageCircle,
  Link2,
  Check,
  Search,
  Tag,
  Compass,
  MapPin,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  useGetAdminTourCategoriesQuery,
  useGetAdminServicesQuery,
  useGetAdminTourDestinationsQuery,
} from "../../api/admin-api";
import {
  buildCategoryUrl,
  buildCategoryShareMessage,
  buildTourUrl,
  buildTourShareMessage,
  buildDestinationUrl,
  buildDestinationShareMessage,
  buildWhatsAppShareUrl,
} from "@/lib/share/whatsapp";

export interface ShareLinksDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type ShareTab = "categories" | "tours" | "destinations";

export function ShareLinksDialog({ isOpen, onClose }: ShareLinksDialogProps) {
  const [activeTab, setActiveTab] = React.useState<ShareTab>("categories");
  const [search, setSearch] = React.useState("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const {
    data: categoriesResponse,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
    refetch: refetchCategories,
  } = useGetAdminTourCategoriesQuery(undefined, {
    skip: !isOpen,
  });

  const {
    data: toursResponse,
    isLoading: isToursLoading,
    isError: isToursError,
    refetch: refetchTours,
  } = useGetAdminServicesQuery(
    { type: "TOUR", status: "PUBLISHED", limit: 100, page: 1 },
    { skip: !isOpen }
  );

  const {
    data: destinationsResponse,
    isLoading: isDestinationsLoading,
    isError: isDestinationsError,
    refetch: refetchDestinations,
  } = useGetAdminTourDestinationsQuery(undefined, {
    skip: !isOpen,
  });

  const categories = categoriesResponse?.data ?? [];
  const publishedTours = React.useMemo(
    () =>
      (toursResponse?.data?.items ?? []).filter(
        (t) =>
          t.status === "PUBLISHED" &&
          !(t as { archivedAt?: string | null }).archivedAt
      ),
    [toursResponse]
  );
  const publishedDestinations = React.useMemo(
    () => (destinationsResponse?.data ?? []).filter((d) => d.isPublished),
    [destinationsResponse]
  );

  const q = search.trim().toLowerCase();

  const filteredCategories = React.useMemo(() => {
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) || cat.slug.toLowerCase().includes(q)
    );
  }, [categories, q]);

  const filteredTours = React.useMemo(() => {
    if (!q) return publishedTours;
    return publishedTours.filter(
      (tour) =>
        tour.name.toLowerCase().includes(q) || tour.id.toLowerCase().includes(q)
    );
  }, [publishedTours, q]);

  const filteredDestinations = React.useMemo(() => {
    if (!q) return publishedDestinations;
    return publishedDestinations.filter(
      (dest) =>
        dest.name.toLowerCase().includes(q) ||
        dest.slug.toLowerCase().includes(q)
    );
  }, [publishedDestinations, q]);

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

  const tabButtonClass = (tab: ShareTab) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
      activeTab === tab
        ? "bg-[#E8F6F8] text-[#176779]"
        : "text-[#74818A] hover:bg-[#F5F8F9] hover:text-[#18282A]"
    }`;

  const searchPlaceholder =
    activeTab === "tours"
      ? "Filter published tours..."
      : activeTab === "destinations"
        ? "Filter published destinations..."
        : "Filter categories...";

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Share Public Links"
      description="Copy or share public tour, category, and SEO destination links directly via WhatsApp."
      size="lg"
    >
      <div className="space-y-4 pt-1" data-testid="share-links-dialog">
        {/* Tabs Header */}
        <div
          role="tablist"
          aria-label="Share link types"
          className="flex flex-wrap items-center gap-2 border-b border-[#E5EAED] pb-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "tours"}
            data-testid="share-links-tours-tab"
            onClick={() => {
              setActiveTab("tours");
              setSearch("");
            }}
            className={tabButtonClass("tours")}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Published Tours</span>
            {!isToursLoading && (
              <span className="ml-0.5 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-[#176779]">
                {publishedTours.length}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "categories"}
            data-testid="share-links-categories-tab"
            onClick={() => {
              setActiveTab("categories");
              setSearch("");
            }}
            className={tabButtonClass("categories")}
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Categories</span>
            {!isCategoriesLoading && (
              <span className="ml-0.5 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-[#176779]">
                {categories.length}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "destinations"}
            data-testid="share-links-destinations-tab"
            onClick={() => {
              setActiveTab("destinations");
              setSearch("");
            }}
            className={tabButtonClass("destinations")}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Destinations</span>
            {!isDestinationsLoading && (
              <span className="ml-0.5 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-[#176779]">
                {publishedDestinations.length}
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
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            data-testid="share-links-search-input"
            className="w-full rounded-xl border border-[#E5EAED] bg-[#F8FAFB] py-2 pl-9 pr-3 text-xs text-[#18282A] placeholder:text-[#8A9A9C] focus:border-[#176779] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Tab Content */}
        <div className="max-h-[360px] overflow-y-auto space-y-2 pr-1">
          {activeTab === "categories" &&
            (isCategoriesLoading ? (
              <div
                className="flex items-center justify-center gap-2 py-10 text-xs text-[#74818A]"
                data-testid="share-links-loading"
              >
                <Loader2 className="h-4 w-4 animate-spin text-[#176779]" />
                <span>Loading categories...</span>
              </div>
            ) : isCategoriesError ? (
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
                  onClick={() => refetchCategories()}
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
                const isCopied = copiedId === `cat-${category.id}`;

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
                        onClick={() =>
                          handleCopy(`cat-${category.id}`, categoryUrl)
                        }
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
            ))}

          {activeTab === "tours" &&
            (isToursLoading ? (
              <div
                className="flex items-center justify-center gap-2 py-10 text-xs text-[#74818A]"
                data-testid="share-tours-loading"
              >
                <Loader2 className="h-4 w-4 animate-spin text-[#176779]" />
                <span>Loading published tours...</span>
              </div>
            ) : isToursError ? (
              <div
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50/50 py-8 text-center"
                data-testid="share-tours-error"
              >
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-xs font-medium text-red-700">
                  Unable to load published tours.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => refetchTours()}
                  className="rounded-lg text-xs cursor-pointer"
                >
                  Retry
                </Button>
              </div>
            ) : filteredTours.length === 0 ? (
              <div
                className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] py-8 text-center text-xs text-[#74818A]"
                data-testid="share-tours-empty"
              >
                {publishedTours.length === 0
                  ? "No published tours available to share."
                  : "No published tours match your search."}
              </div>
            ) : (
              filteredTours.map((tour) => {
                const tourUrl = buildTourUrl(tour.id);
                const whatsappUrl = buildWhatsAppShareUrl(
                  buildTourShareMessage(tour.name),
                  tourUrl
                );
                const isCopied = copiedId === `tour-${tour.id}`;

                return (
                  <div
                    key={tour.id}
                    data-testid={`share-tour-row-${tour.id}`}
                    className="flex flex-col gap-2 rounded-xl border border-[#E5EAED] bg-white p-3 sm:flex-row sm:items-center sm:justify-between hover:border-[#C9D6D8] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-[#18282A]">
                        {tour.name}
                      </span>
                      <p
                        className="mt-0.5 truncate text-[11px] text-[#74818A]"
                        title={tourUrl}
                      >
                        {tourUrl}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopy(`tour-${tour.id}`, tourUrl)}
                        data-testid={`copy-tour-url-${tour.id}`}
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
                        data-testid={`whatsapp-tour-${tour.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Share via WhatsApp</span>
                      </a>
                    </div>
                  </div>
                );
              })
            ))}

          {activeTab === "destinations" &&
            (isDestinationsLoading ? (
              <div
                className="flex items-center justify-center gap-2 py-10 text-xs text-[#74818A]"
                data-testid="share-destinations-loading"
              >
                <Loader2 className="h-4 w-4 animate-spin text-[#176779]" />
                <span>Loading published destinations...</span>
              </div>
            ) : isDestinationsError ? (
              <div
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50/50 py-8 text-center"
                data-testid="share-destinations-error"
              >
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-xs font-medium text-red-700">
                  Unable to load destinations.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => refetchDestinations()}
                  className="rounded-lg text-xs cursor-pointer"
                >
                  Retry
                </Button>
              </div>
            ) : filteredDestinations.length === 0 ? (
              <div
                className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] py-8 text-center text-xs text-[#74818A]"
                data-testid="share-destinations-empty"
              >
                {publishedDestinations.length === 0
                  ? "No published SEO destinations available to share."
                  : "No destinations match your search."}
              </div>
            ) : (
              filteredDestinations.map((dest) => {
                const destUrl = buildDestinationUrl(dest.slug);
                const whatsappUrl = buildWhatsAppShareUrl(
                  buildDestinationShareMessage(dest.name),
                  destUrl
                );
                const isCopied = copiedId === `dest-${dest.id}`;

                return (
                  <div
                    key={dest.id}
                    data-testid={`share-destination-row-${dest.slug}`}
                    className="flex flex-col gap-2 rounded-xl border border-[#E5EAED] bg-white p-3 sm:flex-row sm:items-center sm:justify-between hover:border-[#C9D6D8] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-[#18282A]">
                          {dest.name}
                        </span>
                        <span className="shrink-0 rounded-full bg-[#F5F8F9] px-2 py-0.5 text-[10px] font-medium text-[#74818A]">
                          {dest.publishedTourCount}{" "}
                          {dest.publishedTourCount === 1 ? "tour" : "tours"}
                        </span>
                      </div>
                      <p
                        className="mt-0.5 truncate text-[11px] text-[#74818A]"
                        title={destUrl}
                      >
                        {destUrl}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopy(`dest-${dest.id}`, destUrl)}
                        data-testid={`copy-destination-url-${dest.slug}`}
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
                        data-testid={`whatsapp-destination-${dest.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Share via WhatsApp</span>
                      </a>
                    </div>
                  </div>
                );
              })
            ))}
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
