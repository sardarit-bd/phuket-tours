"use client";

import * as React from "react";
import { MapPin, CalendarCheck, Compass, Eye, Pencil, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { TourStatusBadge } from "./tour-status-badge";
import { resolveTourPricing } from "@/lib/pricing";
import { mapAdminTourCardData } from "../../utils/admin-tour-card-mapper";
import { getCardImageUrl } from "../../utils/cloudinary-url";
import { resolveAdminTourNetCostSummary } from "../../utils/tour-net-cost";
import type {
  AdminServiceRecord,
  AdminServiceStatus,
} from "../../types/admin";

export interface ToursCardGridProps {
  tours: AdminServiceRecord[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onViewDetails: (tour: AdminServiceRecord) => void;
  onEditTour?: (tour: AdminServiceRecord) => void;
  onDeleteTour?: (tour: AdminServiceRecord) => void;
  onStatusChange: (tourId: string, status: AdminServiceStatus) => void;
  isUpdatingStatusId: string | null;
  canEdit?: boolean;
  canDelete?: boolean;
}

function toPlainTextExcerpt(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function ToursCardGrid({
  tours,
  selectedIds,
  onToggleSelect,
  onViewDetails,
  onEditTour,
  onDeleteTour,
  canEdit = true,
  canDelete = false,
}: ToursCardGridProps) {
  return (
    <div
      className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
      data-testid="tours-card-grid"
    >
      {tours.map((tour) => {
        const isSelected = selectedIds.includes(tour.id);
        const plainDescription = toPlainTextExcerpt(tour.description);
        const pricing = tour.pricingSummary
          ? resolveTourPricing(
              tour.pricingSummary.basePrice,
              tour.pricingSummary.discountedPrice
            )
          : null;
        const metadata = (tour.metadata ?? {}) as Record<string, unknown>;
        const images = Array.isArray(metadata.images)
          ? (metadata.images as string[])
          : [];
        const featuredImage =
          (typeof metadata.featuredImage === "string" && metadata.featuredImage) ||
          images[0] ||
          null;
        const {
          location: destination,
          provider: providerName,
          availability,
        } = mapAdminTourCardData(tour);
        const netCostSummary = resolveAdminTourNetCostSummary(tour);

        return (
          <article
            key={tour.id}
            data-testid={`tour-card-${tour.id}`}
            className={`group flex w-full max-w-[420px] flex-col justify-between overflow-hidden rounded-xl border bg-white shadow-2xs transition-all hover:shadow-md ${
              isSelected
                ? "border-[#176779] ring-1 ring-[#176779]/20 bg-[#F4FBFB]/40"
                : "border-[#E5EAED]"
            }`}
          >
            {/* Card Image & Top Bar */}
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#EEF4F5]">
              {featuredImage ? (
                <img
                  src={getCardImageUrl(featuredImage)}
                  alt={tour.name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#8A9A9C]">
                  <Compass className="h-8 w-8 opacity-40" />
                </div>
              )}

              {/* Selection Checkbox */}
              {canEdit && (
                <div className="absolute left-3 top-3 z-10 rounded-md bg-white/90 p-1 shadow-xs backdrop-blur-xs">
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => onToggleSelect(tour.id)}
                    aria-label={`Select ${tour.name}`}
                  />
                </div>
              )}

              {/* Status Badge */}
              <div className="absolute right-3 top-3 z-10">
                <TourStatusBadge status={tour.status} />
              </div>
            </div>

            {/* Card Body */}
            <div className="flex flex-1 flex-col justify-between p-4">
              <div>
                <button
                  type="button"
                  onClick={() => onViewDetails(tour)}
                  className="text-left font-outfit text-sm font-bold text-[#18282A] line-clamp-1 hover:text-[#176779] transition-colors cursor-pointer"
                  title={tour.name}
                >
                  {tour.name}
                </button>

                {plainDescription && (
                  <p
                    className="mt-1 text-xs text-[#74818A] line-clamp-2"
                    title={plainDescription}
                  >
                    {plainDescription}
                  </p>
                )}

                {/* Destination & Provider (only shown when present) */}
                {(destination || providerName) && (
                  <div className="mt-3 space-y-1 text-xs text-[#5C6C6E]">
                    {destination && (
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8A9A9C]" />
                        <span
                          className="truncate"
                          data-testid={`tour-card-location-${tour.id}`}
                        >
                          {destination}
                        </span>
                      </div>
                    )}
                    {providerName && (
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="text-[11px] font-medium text-[#8A9A9C]">
                          Provider:
                        </span>
                        <span
                          className="truncate font-medium text-[#18282A]"
                          data-testid={`tour-card-provider-${tour.id}`}
                        >
                          {providerName}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer: Pricing, Availability & Actions */}
              <div className="mt-4 border-t border-[#EEF2F3] pt-3">
                <div className="flex items-end justify-between gap-2">
                  {/* Pricing */}
                  <div>
                    {tour.pricingSummary && pricing ? (
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        {pricing.hasDiscount && pricing.originalPrice != null && (
                          <span className="text-xs text-[#8A9A9C] line-through">
                            {tour.pricingSummary.currency}{" "}
                            {pricing.originalPrice.toLocaleString()}
                          </span>
                        )}
                        <span className="text-sm font-bold text-[#176779]">
                          {tour.pricingSummary.currency}{" "}
                          {pricing.effectivePrice.toLocaleString()}
                        </span>
                      </div>
                    ) : (
                      <span className="inline-flex items-center rounded-md bg-[#F1F4F6] px-2 py-0.5 text-[10px] font-medium text-[#74818A]">
                        Not configured
                      </span>
                    )}

                    {/* Net Cost & Gross Profit (Admin & Authorized Staff) */}
                    <div
                      className="mt-1.5 space-y-0.5 text-[11px]"
                      data-testid={`tour-card-net-cost-${tour.id}`}
                    >
                      {!netCostSummary.hasNetCost ? (
                        <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-[#74818A]">
                          Net Cost Not Set
                        </span>
                      ) : netCostSummary.items.length === 1 ? (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-amber-800 font-medium">
                            Net: {netCostSummary.currency}{" "}
                            {netCostSummary.items[0].netCost.toLocaleString()}
                          </span>
                          {netCostSummary.items[0].grossProfit != null && (
                            <span className="text-emerald-700 font-semibold">
                              Profit: {netCostSummary.currency}{" "}
                              {netCostSummary.items[0].grossProfit.toLocaleString()}
                            </span>
                          )}
                          {netCostSummary.items[0].extraNote && (
                            <span className="text-[#74818A]">
                              ({netCostSummary.items[0].extraNote})
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          {netCostSummary.items.slice(0, 3).map((item, idx) => (
                            <div
                              key={idx}
                              className="flex flex-wrap items-center gap-x-1.5 text-[10px]"
                            >
                              <span className="font-medium text-[#18282A] truncate max-w-[110px]">
                                {item.label}:
                              </span>
                              <span className="text-amber-800 font-medium">
                                Net {netCostSummary.currency} {item.netCost.toLocaleString()}
                              </span>
                              {item.grossProfit != null && (
                                <span className="text-emerald-700 font-semibold">
                                  (+{netCostSummary.currency} {item.grossProfit.toLocaleString()})
                                </span>
                              )}
                            </div>
                          ))}
                          {netCostSummary.items.length > 3 && (
                            <span className="text-[10px] text-[#74818A]">
                              +{netCostSummary.items.length - 3} more tiers in Details
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Availability Summary (only shown when configured) */}
                    {availability && (
                      <div
                        className={`mt-1 flex items-center gap-1 text-[11px] ${
                          availability.tone === "full"
                            ? "font-medium text-amber-700"
                            : "text-[#176779]"
                        }`}
                        data-testid={`tour-card-availability-${tour.id}`}
                      >
                        <CalendarCheck className="h-3 w-3 shrink-0 text-[#8A9A9C]" />
                        <span>{availability.label}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewDetails(tour)}
                      aria-label={`View details for ${tour.name}`}
                      className="h-8 w-8 p-0 text-[#74818A] hover:text-[#176779]"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {canEdit && onEditTour && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onEditTour(tour)}
                        aria-label={`Edit ${tour.name}`}
                        className="h-8 w-8 p-0 text-[#74818A] hover:text-[#176779]"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {canDelete && onDeleteTour && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onDeleteTour(tour)}
                        aria-label={`Delete ${tour.name}`}
                        data-testid={`delete-tour-card-button-${tour.id}`}
                        className="h-8 w-8 p-0 text-[#74818A] hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
