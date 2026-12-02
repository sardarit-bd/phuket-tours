"use client";

import * as React from "react";
import Image from "next/image";
import {
  Ship,
  MapPin,
  Clock,
  Calendar,
  Users,
  Anchor,
  CheckCircle2,
  DollarSign,
  Car,
  Sparkles,
  Info,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { formatDurationFromMinutes } from "@/features/tours/utils/duration-converter";
import type { BasicInfoFormData } from "../tour-editor/basic-info-tab";
import type { PricingFormData } from "../tour-editor/pricing-tab";
import type { AvailabilityFormData } from "../tour-editor/availability-tab";
import type { MediaFormData } from "../tour-editor/media-tab";
import type { TourItineraryItem } from "../../../types/admin";

export interface AquaThrillBoatOptionItem {
  id: string;
  name: string;
  description?: string;
  boatSize: "12 Ft" | "14 Ft" | "17 Ft" | string;
  durationMinutes: number;
  minPax: number;
  maxCapacity: number;
  sellingPrice: number;
  netPrice: number;
  currency: string;
  isActive: boolean;
  sortOrder: number;
}

export interface AquaThrillDepartureSessionItem {
  id: string;
  name: string;
  departureTime: string;
  capacity?: number;
  isActive: boolean;
  sortOrder: number;
}

export interface AquaThrillPickupZoneItem {
  id: string;
  zoneName: string;
  description?: string;
  morningPickupTime?: string;
  afternoonPickupTime?: string;
  hasPrivateTransfer?: boolean;
  privateTransferCharge?: number;
  morningPierArrival?: string;
  afternoonPierArrival?: string;
  surchargeAmount: number;
  surchargeUnit: "PER_BOOKING" | "PER_VEHICLE" | "PER_PERSON";
  currency: string;
  isActive: boolean;
  sortOrder: number;
}

export interface AquaThrillLivePreviewProps {
  basicInfo: BasicInfoFormData;
  pricing: PricingFormData;
  boats: AquaThrillBoatOptionItem[];
  sessions: AquaThrillDepartureSessionItem[];
  zones: AquaThrillPickupZoneItem[];
  itinerary: TourItineraryItem[];
  availability: AvailabilityFormData;
  media: MediaFormData;
  selectedBoatId?: string;
}

export function AquaThrillLivePreview({
  basicInfo,
  pricing,
  boats,
  sessions,
  zones,
  itinerary,
  availability,
  media,
}: AquaThrillLivePreviewProps) {
  const activeBoats = boats.filter((b) => b.isActive);
  const activeSessions = sessions.filter((s) => s.isActive);
  const activeZones = zones.filter((z) => z.isActive);

  const displayImage = media.featuredImage || media.images[0] || null;
  const lowestPrice =
    activeBoats.length > 0
      ? Math.min(...activeBoats.map((b) => b.sellingPrice))
      : pricing.basePrice > 0
      ? pricing.basePrice
      : 0;

  return (
    <div
      className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-xs sticky top-6 space-y-5"
      data-testid="aquathrill-live-preview"
    >
      <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#176779]" />
          <h3 className="font-outfit text-sm font-bold text-[#18282A]">Live Customer Preview</h3>
        </div>
        <span className="inline-flex items-center rounded-full bg-[#E8F8F5] px-2 py-0.5 text-[10px] font-semibold text-[#176779]">
          Updates in Real-Time
        </span>
      </div>

      {/* Main Tour Image */}
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#E5EAED] bg-[#F8FAFB]">
        {displayImage ? (
          <Image
            src={displayImage}
            alt={basicInfo.name || "AquaThrill Tour Preview"}
            fill
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-center p-4 text-[#A0ACB2]">
            <Ship className="h-8 w-8 mb-1.5 opacity-50" />
            <span className="text-xs font-semibold">No Tour Image Selected</span>
            <span className="text-[10px] mt-0.5">Upload photos in Section 6 below</span>
          </div>
        )}

        {basicInfo.badge && (
          <div className="absolute top-2.5 left-2.5 rounded-full bg-[#176779] text-white px-2.5 py-0.5 text-[10px] font-bold shadow-xs">
            {basicInfo.badge}
          </div>
        )}
      </div>

      {/* Tour Title & Meta */}
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-outfit text-lg font-bold text-[#18282A] leading-snug">
            {basicInfo.name || "AquaThrill Speedboat Charter"}
          </h2>
        </div>
        {basicInfo.subtitle && (
          <p className="text-xs text-[#74818A] mt-0.5 font-medium">{basicInfo.subtitle}</p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#74818A]">
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[#176779]" />
            <span>{basicInfo.destination || "Phuket"}</span>
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[#176779]" />
            <span>{basicInfo.duration || "Self-Drive Charter"}</span>
          </span>
          <span className="flex items-center gap-1">
            <Anchor className="h-3.5 w-3.5 text-[#176779]" />
            <span>{basicInfo.providerName || "AquaThrill"}</span>
          </span>
        </div>
      </div>

      {/* Price Banner */}
      <div className="rounded-xl bg-[#E8F8F5]/50 border border-[#A3E5D9]/50 p-3.5 flex items-center justify-between">
        <div>
          <span className="text-[11px] font-semibold text-[#176779] block">Charter Price Starts From</span>
          <span className="text-[10px] text-[#74818A]">Flat price per speedboat package</span>
        </div>
        <div className="text-right">
          <span className="font-outfit text-xl font-bold text-[#176779]">
            {lowestPrice > 0 ? formatPrice(lowestPrice, pricing.currency || "THB") : "—"}
          </span>
        </div>
      </div>

      {/* Speedboat Variants Preview */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-[#18282A] flex items-center gap-1.5">
            <Ship className="h-3.5 w-3.5 text-[#176779]" />
            <span>Available Boat Options ({activeBoats.length})</span>
          </span>
        </div>

        {activeBoats.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-[11px] text-slate-400">
            No boat variants added yet.
          </div>
        ) : (
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {activeBoats.map((boat) => (
              <div
                key={boat.id}
                className="flex items-center justify-between p-2.5 rounded-lg border border-[#EEF2F3] bg-[#F8FAFB] text-xs"
              >
                <div>
                  <div className="font-semibold text-[#18282A] flex items-center gap-1.5">
                    <span>{boat.name}</span>
                    <span className="inline-flex rounded bg-[#176779]/10 text-[#176779] px-1.5 py-0.2 text-[10px] font-bold">
                      {boat.boatSize}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#74818A] flex items-center gap-2 mt-0.5">
                    <span>{formatDurationFromMinutes(boat.durationMinutes)}</span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5">
                      <Users className="h-3 w-3" /> Max {boat.maxCapacity} Pax
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-[#18282A]">
                    {formatPrice(boat.sellingPrice, boat.currency || "THB")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Departure Sessions Preview */}
      <div>
        <span className="text-xs font-bold text-[#18282A] flex items-center gap-1.5 mb-2">
          <Clock className="h-3.5 w-3.5 text-[#176779]" />
          <span>Departure Sessions ({activeSessions.length})</span>
        </span>
        {activeSessions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 p-2.5 text-center text-[11px] text-slate-400">
            No sessions configured.
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {activeSessions.map((session) => (
              <span
                key={session.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-[#18282A]"
              >
                <span className="font-semibold">{session.name}:</span>
                <span className="font-mono text-[#176779] font-bold">{session.departureTime}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Pickup & Transfer Preview */}
      <div>
        <span className="text-xs font-bold text-[#18282A] flex items-center gap-1.5 mb-2">
          <Car className="h-3.5 w-3.5 text-[#176779]" />
          <span>Hotel Transfers ({activeZones.length} Zones)</span>
        </span>
        {activeZones.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 p-2.5 text-center text-[11px] text-slate-400">
            No pickup zones configured.
          </div>
        ) : (
          <div className="text-[11px] space-y-1 text-[#74818A]">
            <div className="flex items-center justify-between">
              <span>Standard Surcharges:</span>
              <span className="font-medium text-[#18282A]">
                {activeZones.filter((z) => z.surchargeAmount === 0).length} Free /{" "}
                {activeZones.filter((z) => z.surchargeAmount > 0).length} Paid
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Private Car Transfer:</span>
              <span className="font-medium text-[#176779]">
                {activeZones.some((z) => z.hasPrivateTransfer)
                  ? "Available (+1,600 THB)"
                  : "Not offered"}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Highlights Preview */}
      {pricing.highlights.length > 0 && (
        <div className="border-t border-[#EEF2F3] pt-3">
          <span className="text-xs font-bold text-[#18282A] block mb-2">Experience Highlights</span>
          <ul className="space-y-1 text-[11px] text-[#74818A]">
            {pricing.highlights.slice(0, 3).map((hl, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0 mt-0.5" />
                <span className="line-clamp-1">{hl}</span>
              </li>
            ))}
            {pricing.highlights.length > 3 && (
              <li className="text-[10px] text-[#176779] font-medium pl-4.5">
                +{pricing.highlights.length - 3} more highlights
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
