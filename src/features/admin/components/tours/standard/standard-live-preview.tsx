"use client";

import * as React from "react";
import Image from "next/image";
import {
  Compass,
  MapPin,
  Clock,
  Calendar,
  Users,
  CheckCircle2,
  DollarSign,
  Sparkles,
  Info,
  Tag,
} from "lucide-react";
import type { BasicInfoFormData } from "../tour-editor/basic-info-tab";
import type { PricingFormData } from "../tour-editor/pricing-tab";
import type { AvailabilityFormData } from "../tour-editor/availability-tab";
import type { MediaFormData } from "../tour-editor/media-tab";
import type { TourItineraryItem } from "../../../types/admin";
import type { StandardTourVariantItem } from "./create-standard-tour-view";

export interface StandardLivePreviewProps {
  basicInfo: BasicInfoFormData;
  pricing: PricingFormData;
  packages: StandardTourVariantItem[];
  itinerary: TourItineraryItem[];
  availability: AvailabilityFormData;
  media: MediaFormData;
}

export function StandardLivePreview({
  basicInfo,
  pricing,
  packages,
  itinerary,
  availability,
  media,
}: StandardLivePreviewProps) {
  const activePackages = packages.filter((p) => p.isActive);
  const coverPhoto = media.featuredImage || media.images[0] || null;

  return (
    <div
      className="rounded-2xl border border-[#E5EAED] bg-white shadow-xs overflow-hidden"
      data-testid="standard-live-preview"
    >
      {/* Live Preview Header Badge */}
      <div className="bg-[#18282A] text-white px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Customer Live Preview
          </span>
        </div>
        <span className="text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
          Standard Day Tour
        </span>
      </div>

      {/* Hero Media Card */}
      <div className="relative aspect-video w-full bg-[#18282A]/5 overflow-hidden">
        {coverPhoto ? (
          <Image
            src={coverPhoto}
            alt={basicInfo.name || "Tour Preview"}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 450px"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#8A9A9C]">
            <Compass className="h-10 w-10 stroke-[1.5]" />
            <span className="text-xs font-medium">Cover photo will render here</span>
          </div>
        )}

        {basicInfo.badge && (
          <div className="absolute top-3 left-3 rounded-full bg-emerald-600 text-white text-[10px] font-bold px-2.5 py-0.5 shadow-sm">
            {basicInfo.badge}
          </div>
        )}

        <div className="absolute bottom-3 right-3 rounded-lg bg-black/75 backdrop-blur-xs text-white px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1.5 shadow-sm">
          <Clock className="h-3 w-3 text-emerald-400" />
          <span>{basicInfo.duration || "Full Day"}</span>
        </div>
      </div>

      {/* Content Body */}
      <div className="p-4 sm:p-5 space-y-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#74818A] font-medium mb-1">
            <MapPin className="h-3.5 w-3.5 text-[#176779]" />
            <span>{basicInfo.destination || "Phuket, Thailand"}</span>
            <span className="text-slate-300">•</span>
            <span>{basicInfo.providerName || "PhuketTours"}</span>
          </div>
          <h3 className="font-outfit text-lg font-bold text-[#18282A] leading-tight">
            {basicInfo.name || "Untitled Tour Package"}
          </h3>
          {basicInfo.subtitle && (
            <p className="text-xs text-[#74818A] mt-1 line-clamp-2">
              {basicInfo.subtitle}
            </p>
          )}
        </div>

        {/* Pricing Banner */}
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3.5 flex items-baseline justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
              Adult Ticket From
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-outfit text-2xl font-bold text-[#18282A]">
                {pricing.currency || "THB"} {pricing.basePrice.toLocaleString()}
              </span>
              <span className="text-xs text-[#74818A]">/ person</span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full font-semibold">
              Per-Person Pricing
            </span>
          </div>
        </div>

        {/* Package Variations */}
        {activePackages.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#18282A]">Package Variations</span>
              <span className="text-[11px] text-[#74818A]">{activePackages.length} options</span>
            </div>
            <div className="space-y-1.5">
              {activePackages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="rounded-lg border border-[#E5EAED] bg-[#F8FAFB] p-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#18282A] block">{pkg.name}</span>
                    <span className="text-[10px] text-[#74818A]">Child: {pricing.currency} {pkg.priceChild.toLocaleString()}</span>
                  </div>
                  <span className="font-bold text-[#176779]">
                    {pricing.currency} {pkg.priceAdult.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Availability & Capacity Info */}
        <div className="rounded-xl border border-[#EEF2F4] bg-[#F8FAFB] p-3 text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[#74818A] flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#176779]" /> Schedule:
            </span>
            <span className="font-semibold text-[#18282A]">
              {availability.scheduleDetails.isDaily ? "Daily Departure" : `${availability.scheduleDetails.daysOfWeek?.length || 7} Days / Week`}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#74818A] flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#176779]" /> Group Size:
            </span>
            <span className="font-semibold text-[#18282A]">
              Max {availability.capacity} Guests
            </span>
          </div>
        </div>

        {/* Key Highlights */}
        {pricing.highlights.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-[#EEF2F4]">
            <span className="text-xs font-bold text-[#18282A] flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Tour Highlights
            </span>
            <ul className="space-y-1 text-xs text-[#263238]">
              {pricing.highlights.slice(0, 3).map((h, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{h}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
