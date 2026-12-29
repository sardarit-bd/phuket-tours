"use client";

import * as React from "react";
import {
  Building2,
  CalendarCheck,
  Compass,
  Eye,
  MapPin,
  Pencil,
  Trash2,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { TourStatusBadge } from "./tour-status-badge";
import { resolveTourPricing } from "@/lib/pricing";
import { mapAdminTourCardData } from "../../utils/admin-tour-card-mapper";
import { getCardImageUrl } from "../../utils/cloudinary-url";
import { resolveAdminTourNetCostSummary } from "../../utils/tour-net-cost";
import type { AdminServiceRecord } from "../../types/admin-services";

function toPlainTextExcerpt(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export interface AdminTourCardProps {
  tour: AdminServiceRecord;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onViewDetails: (tour: AdminServiceRecord) => void;
  onEditTour?: (tour: AdminServiceRecord) => void;
  onDeleteTour?: (tour: AdminServiceRecord) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export function AdminTourCard({
  tour,
  isSelected,
  onToggleSelect,
  onViewDetails,
  onEditTour,
  onDeleteTour,
  canEdit = true,
  canDelete = false,
}: AdminTourCardProps) {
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
      data-testid={`tour-card-${tour.id}`}
      className={`group flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-white shadow-2xs transition-all duration-200 hover:shadow-md ${
        isSelected
          ? "border-[#176779] ring-1 ring-[#176779]/20 bg-[#F4FBFB]/30"
          : "border-[#E5EAED] hover:border-[#C9D6D8]"
      }`}
    >
      {/* 1 & 2. Fixed-Height Image Section + Selection Checkbox & Status Badge */}
      <div className="relative h-48 w-full shrink-0 overflow-hidden bg-[#EEF4F5]">
        {featuredImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={getCardImageUrl(featuredImage)}
            alt={tour.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#8A9A9C]">
            <Compass className="h-8 w-8 opacity-40" aria-hidden="true" />
          </div>
        )}

        {/* Compact Centered Selection Checkbox */}
        {canEdit && (
          <div className="absolute left-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-lg bg-white/95 shadow-xs backdrop-blur-xs transition-colors hover:bg-white">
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
      <div className="flex flex-1 flex-col p-4">
        {/* 3. Title & Description */}
        <div>
          <button
            type="button"
            onClick={() => onViewDetails(tour)}
            className="text-left font-outfit text-[15px] font-bold leading-snug text-[#18282A] line-clamp-1 hover:text-[#176779] transition-colors cursor-pointer"
            title={tour.name}
          >
            {tour.name}
          </button>

          {plainDescription && (
            <p
              className="mt-1 text-xs leading-relaxed text-[#74818A] line-clamp-2"
              title={plainDescription}
            >
              {plainDescription}
            </p>
          )}
        </div>

        {/* 4. Destination & Provider Metadata */}
        {(destination || providerName) && (
          <div className="mt-3 space-y-1 text-xs text-[#5C6C6E]">
            {destination && (
              <div className="flex items-center gap-1.5 truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8A9A9C]" aria-hidden="true" />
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
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[#8A9A9C]" aria-hidden="true" />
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

        {/* 5. Standardized Pricing & Internal Net Cost Panel */}
        <div className="mt-auto pt-3">
          <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3 space-y-2">
            {/* Selling Price Row */}
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-medium text-[#74818A]">
                Selling Price
              </span>
              {tour.pricingSummary && pricing ? (
                <div className="flex flex-wrap items-baseline justify-end gap-1.5">
                  {pricing.hasDiscount && pricing.originalPrice != null && (
                    <span className="text-[11px] text-[#8A9A9C] line-through">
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
                <span className="rounded-md bg-[#EEF2F3] px-2 py-0.5 text-[10px] font-medium text-[#74818A]">
                  Not configured
                </span>
              )}
            </div>

            {/* Internal Net Cost & Gross Profit Row(s) */}
            <div
              className="border-t border-[#E5EAED]/80 pt-2 text-[11px]"
              data-testid={`tour-card-net-cost-${tour.id}`}
            >
              {!netCostSummary.hasNetCost ? (
                <div className="flex items-center justify-between">
                  <span className="text-[#74818A]">Net Cost</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-[#74818A]">
                    Net Cost Not Set
                  </span>
                </div>
              ) : netCostSummary.items.length === 1 ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#74818A]">
                      {netCostSummary.items[0].childNetCost != null ? "Adult Net Cost" : "Net Cost"}
                    </span>
                    <span className="font-semibold text-amber-800">
                      {netCostSummary.currency}{" "}
                      {netCostSummary.items[0].netCost.toLocaleString()}
                    </span>
                  </div>
                  {netCostSummary.items[0].childNetCost != null && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#74818A]">Child Net Cost</span>
                      <span className="font-semibold text-amber-800">
                        {netCostSummary.currency}{" "}
                        {netCostSummary.items[0].childNetCost.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {netCostSummary.items[0].grossProfit != null && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#74818A]">Gross Profit</span>
                      <span className="font-semibold text-emerald-700">
                        {netCostSummary.currency}{" "}
                        {netCostSummary.items[0].grossProfit.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {netCostSummary.items[0].extraNote && netCostSummary.items[0].childNetCost == null && (
                    <div className="text-[10px] text-[#74818A]">
                      {netCostSummary.items[0].extraNote}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  {netCostSummary.items.slice(0, 2).map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span
                        className="truncate font-medium text-[#18282A] max-w-[130px]"
                        title={item.label}
                      >
                        {item.label}
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="font-semibold text-amber-800">
                          {netCostSummary.currency} {item.netCost.toLocaleString()}
                        </span>
                        {item.grossProfit != null && (
                          <span className="ml-1.5 font-semibold text-emerald-700">
                            (+{item.grossProfit.toLocaleString()})
                          </span>
                        )}
                      </span>
                    </div>
                  ))}
                  {netCostSummary.items.length > 2 && (
                    <button
                      type="button"
                      onClick={() => onViewDetails(tour)}
                      className="text-[10px] font-semibold text-[#176779] hover:underline cursor-pointer"
                    >
                      +{netCostSummary.items.length - 2} more tiers — View details
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 6. Footer: Availability & Action Controls */}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EEF2F3] pt-2.5">
          <div className="min-w-0 flex-1">
            {availability ? (
              <div
                className={`flex items-center gap-1.5 text-[11px] truncate ${
                  availability.tone === "full"
                    ? "font-medium text-amber-700"
                    : "text-[#176779]"
                }`}
                data-testid={`tour-card-availability-${tour.id}`}
              >
                <CalendarCheck
                  className="h-3.5 w-3.5 shrink-0 text-[#8A9A9C]"
                  aria-hidden="true"
                />
                <span className="truncate">{availability.label}</span>
              </div>
            ) : (
              <span className="text-[11px] text-[#9AA8AA]">
                Schedule not set
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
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
    </article>
  );
}
