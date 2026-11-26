"use client";

import * as React from "react";
import {
  Ship,
  Calendar,
  MapPin,
  Clock,
  DollarSign,
  Compass,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Edit,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BasicInfoFormData } from "../tour-editor/basic-info-tab";
import type { PricingFormData } from "../tour-editor/pricing-tab";
import type { AvailabilityFormData } from "../tour-editor/availability-tab";
import type { MediaFormData } from "../tour-editor/media-tab";
import type { TourItineraryItem } from "@/features/admin/types/admin";
import type {
  AquaThrillBoatOptionItem,
  AquaThrillDepartureSessionItem,
  AquaThrillPickupZoneItem,
} from "./aquathrill-live-preview";

export interface AquaThrillReviewStepProps {
  basicInfo: BasicInfoFormData;
  pricing: PricingFormData;
  boats: AquaThrillBoatOptionItem[];
  sessions: AquaThrillDepartureSessionItem[];
  zones: AquaThrillPickupZoneItem[];
  itinerary: TourItineraryItem[];
  availability: AvailabilityFormData;
  media: MediaFormData;
  onGoToStep: (stepNumber: number) => void;
  validationIssues: { step: number; stepTitle: string; message: string }[];
}

export function AquaThrillReviewStep({
  basicInfo,
  pricing,
  boats,
  sessions,
  zones,
  itinerary,
  availability,
  media,
  onGoToStep,
  validationIssues,
}: AquaThrillReviewStepProps) {
  const activeBoats = boats.filter((b) => b.isActive);
  const activeSessions = sessions.filter((s) => s.isActive);
  const activeZones = zones.filter((z) => z.isActive);

  return (
    <div className="space-y-6" data-testid="aquathrill-review-step">
      {/* Validation status notice */}
      {validationIssues.length > 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>Please review and complete the following required items before publishing:</span>
          </div>
          <ul className="space-y-1.5 pl-6 list-disc text-xs text-amber-800">
            {validationIssues.map((issue, idx) => (
              <li key={idx}>
                <span className="font-semibold">Step {issue.step} ({issue.stepTitle}):</span>{" "}
                {issue.message}{" "}
                <button
                  type="button"
                  onClick={() => onGoToStep(issue.step)}
                  className="font-bold underline text-amber-900 ml-1 hover:text-amber-700"
                >
                  Edit Step {issue.step}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-center gap-2.5 text-emerald-900 text-xs font-semibold">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>All required sections are complete and valid. Ready to save or publish!</span>
        </div>
      )}

      {/* Review Section 1: Basic Information */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
          <div className="flex items-center gap-2">
            <span className="h-5 w-5 rounded-full bg-[#E8F8F5] text-[#176779] text-xs font-bold flex items-center justify-center">
              1
            </span>
            <h3 className="font-outfit text-sm font-bold text-[#18282A]">Tour Information</h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onGoToStep(1)}
            className="text-xs text-[#176779] hover:bg-[#E8F8F5] h-7 px-2.5 font-semibold"
          >
            <Edit className="h-3 w-3 mr-1" /> Edit
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[#74818A] block">Tour Name:</span>
            <span className="font-semibold text-[#18282A]">{basicInfo.name || "Untitled Tour"}</span>
          </div>
          <div>
            <span className="text-[#74818A] block">Destination / Meeting Pier:</span>
            <span className="font-semibold text-[#18282A]">
              {basicInfo.destination} ({basicInfo.departurePoint || "Pier TBD"})
            </span>
          </div>
          <div>
            <span className="text-[#74818A] block">Duration & Type:</span>
            <span className="font-semibold text-[#18282A]">
              {basicInfo.duration} • {basicInfo.durationCategory}
            </span>
          </div>
          <div>
            <span className="text-[#74818A] block">Operator & Group:</span>
            <span className="font-semibold text-[#18282A]">
              {basicInfo.providerName} • {basicInfo.groupSize}
            </span>
          </div>
        </div>
      </div>

      {/* Review Section 2: Speedboat Options */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
          <div className="flex items-center gap-2">
            <span className="h-5 w-5 rounded-full bg-[#E8F8F5] text-[#176779] text-xs font-bold flex items-center justify-center">
              2
            </span>
            <h3 className="font-outfit text-sm font-bold text-[#18282A]">
              Speedboat Options ({activeBoats.length} Active)
            </h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onGoToStep(2)}
            className="text-xs text-[#176779] hover:bg-[#E8F8F5] h-7 px-2.5 font-semibold"
          >
            <Edit className="h-3 w-3 mr-1" /> Edit
          </Button>
        </div>

        <div className="divide-y divide-[#EEF2F3]">
          {boats.map((b) => (
            <div key={b.id} className="py-2 flex items-center justify-between text-xs">
              <div>
                <div className="flex items-center gap-1.5 font-semibold text-[#18282A]">
                  <Ship className="h-3.5 w-3.5 text-[#176779]" />
                  <span>{b.name}</span>
                  {!b.isActive && (
                    <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded font-medium">
                      Inactive
                    </span>
                  )}
                </div>
                <p className="text-[#74818A] text-[11px] mt-0.5">
                  Size: {b.boatSize} • {b.durationMinutes} Mins • Capacity: {b.minPax}–{b.maxCapacity} Pax
                </p>
              </div>
              <div className="text-right">
                <span className="font-bold text-[#176779] text-sm">
                  {b.currency || "THB"} {b.sellingPrice.toLocaleString()}
                </span>
                {b.netPrice !== undefined && (
                  <span className="text-[10px] text-[#74818A] block">
                    Net: {b.currency || "THB"} {b.netPrice.toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Review Section 3: Pricing & Highlights */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
          <div className="flex items-center gap-2">
            <span className="h-5 w-5 rounded-full bg-[#E8F8F5] text-[#176779] text-xs font-bold flex items-center justify-center">
              3
            </span>
            <h3 className="font-outfit text-sm font-bold text-[#18282A]">Pricing, Inclusions & Highlights</h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onGoToStep(3)}
            className="text-xs text-[#176779] hover:bg-[#E8F8F5] h-7 px-2.5 font-semibold"
          >
            <Edit className="h-3 w-3 mr-1" /> Edit
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-[#F8FAFB] p-3 rounded-xl">
            <span className="text-[#74818A] block text-[11px]">Key Highlights:</span>
            <span className="font-bold text-[#18282A] text-sm">{pricing.highlights.length} Highlights</span>
          </div>
          <div className="bg-[#F8FAFB] p-3 rounded-xl">
            <span className="text-[#74818A] block text-[11px]">Inclusions:</span>
            <span className="font-bold text-[#18282A] text-sm">{pricing.included.length} Items</span>
          </div>
          <div className="bg-[#F8FAFB] p-3 rounded-xl">
            <span className="text-[#74818A] block text-[11px]">Exclusions:</span>
            <span className="font-bold text-[#18282A] text-sm">{pricing.excluded.length} Items</span>
          </div>
        </div>
      </div>

      {/* Review Section 4: Departure Sessions & Pickup Schedule */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
          <div className="flex items-center gap-2">
            <span className="h-5 w-5 rounded-full bg-[#E8F8F5] text-[#176779] text-xs font-bold flex items-center justify-center">
              4
            </span>
            <h3 className="font-outfit text-sm font-bold text-[#18282A]">Departure Sessions & Pickup Schedule</h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onGoToStep(4)}
            className="text-xs text-[#176779] hover:bg-[#E8F8F5] h-7 px-2.5 font-semibold"
          >
            <Edit className="h-3 w-3 mr-1" /> Edit
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="font-semibold text-[#18282A] block mb-1">Departure Sessions:</span>
            <div className="space-y-1">
              {sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between bg-[#F8FAFB] px-2.5 py-1.5 rounded-lg">
                  <span className="text-[#18282A]">{s.name} ({s.departureTime})</span>
                  <span className="text-[11px] text-[#74818A]">Cap: {s.capacity}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <span className="font-semibold text-[#18282A] block mb-1">
              Pickup Zones ({activeZones.length} Active):
            </span>
            <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
              {zones.map((z) => (
                <div key={z.id} className="flex items-center justify-between bg-[#F8FAFB] px-2.5 py-1.5 rounded-lg text-[11px]">
                  <span className="text-[#18282A] truncate max-w-[140px]">{z.zoneName}</span>
                  <span className="font-semibold text-[#176779]">
                    {z.surchargeAmount === 0 ? "Free Transfer" : `+THB ${z.surchargeAmount}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Review Section 5 & 6: Itinerary & Availability */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
            <div className="flex items-center gap-2">
              <span className="h-5 w-5 rounded-full bg-[#E8F8F5] text-[#176779] text-xs font-bold flex items-center justify-center">
                5
              </span>
              <h3 className="font-outfit text-sm font-bold text-[#18282A]">Itinerary ({itinerary.length} Stops)</h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onGoToStep(5)}
              className="text-xs text-[#176779] hover:bg-[#E8F8F5] h-7 px-2.5 font-semibold"
            >
              <Edit className="h-3 w-3 mr-1" /> Edit
            </Button>
          </div>
          <div className="space-y-1.5 text-xs">
            {itinerary.slice(0, 3).map((item, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="text-[10px] font-mono text-[#74818A] shrink-0">{item.time || `Stop ${idx + 1}`}</span>
                <span className="text-[#18282A] font-medium truncate">{item.title}</span>
              </div>
            ))}
            {itinerary.length > 3 && (
              <span className="text-[11px] text-[#74818A] block">+{itinerary.length - 3} more stops</span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
            <div className="flex items-center gap-2">
              <span className="h-5 w-5 rounded-full bg-[#E8F8F5] text-[#176779] text-xs font-bold flex items-center justify-center">
                6
              </span>
              <h3 className="font-outfit text-sm font-bold text-[#18282A]">Availability</h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onGoToStep(6)}
              className="text-xs text-[#176779] hover:bg-[#E8F8F5] h-7 px-2.5 font-semibold"
            >
              <Edit className="h-3 w-3 mr-1" /> Edit
            </Button>
          </div>
          <div className="text-xs space-y-1">
            <p className="text-[#18282A]">
              Operating Days: <span className="font-semibold">{availability.scheduleDetails.isDaily ? "Daily (All 7 Days)" : `${availability.scheduleDetails.daysOfWeek?.length} Days/Wk`}</span>
            </p>
            <p className="text-[#18282A]">
              Guest Capacity: <span className="font-semibold">{availability.capacity} Pax Standard</span>
            </p>
            <p className="text-[#74818A] text-[11px]">
              {availability.specificDates.length} Specific Date Overrides Configured
            </p>
          </div>
        </div>
      </div>

      {/* Review Section 7: Photos */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
          <div className="flex items-center gap-2">
            <span className="h-5 w-5 rounded-full bg-[#E8F8F5] text-[#176779] text-xs font-bold flex items-center justify-center">
              7
            </span>
            <h3 className="font-outfit text-sm font-bold text-[#18282A]">
              Photos ({media.images.length} in Gallery)
            </h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onGoToStep(7)}
            className="text-xs text-[#176779] hover:bg-[#E8F8F5] h-7 px-2.5 font-semibold"
          >
            <Edit className="h-3 w-3 mr-1" /> Edit
          </Button>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto py-1">
          {media.featuredImage ? (
            <div className="relative h-16 w-24 shrink-0 rounded-lg overflow-hidden border border-[#E5EAED]">
              <img
                src={media.featuredImage}
                alt="Cover"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] text-white text-center py-0.5">
                Cover
              </span>
            </div>
          ) : (
            <div className="h-16 w-24 shrink-0 rounded-lg border border-dashed border-[#CCD6DB] flex items-center justify-center text-[10px] text-[#74818A]">
              No Cover
            </div>
          )}

          {media.images
            .filter((url) => url !== media.featuredImage)
            .slice(0, 4)
            .map((url, idx) => (
              <div key={idx} className="h-16 w-20 shrink-0 rounded-lg overflow-hidden border border-[#E5EAED]">
                <img src={url} alt={`Gallery ${idx + 1}`} className="h-full w-full object-cover" />
              </div>
            ))}
          {media.images.length > 5 && (
            <div className="h-16 w-16 shrink-0 rounded-lg bg-[#F8FAFB] border border-[#E5EAED] flex items-center justify-center text-xs font-bold text-[#74818A]">
              +{media.images.length - 5}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
