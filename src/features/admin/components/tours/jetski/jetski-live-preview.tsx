"use client";

import * as React from "react";
import Image from "next/image";
import {
  Waves,
  MapPin,
  Clock,
  Calendar,
  Users,
  CheckCircle2,
  DollarSign,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import type { BasicInfoFormData } from "../tour-editor/basic-info-tab";
import type { PricingFormData } from "../tour-editor/pricing-tab";
import type { AvailabilityFormData } from "../tour-editor/availability-tab";
import type { MediaFormData } from "../tour-editor/media-tab";
import type { TourItineraryItem } from "../../../types/admin";
import type { JetskiModelItem } from "./jetski-model-section";
import type {
  AquaThrillDepartureSessionItem,
  AquaThrillPickupZoneItem,
} from "../aquathrill/aquathrill-live-preview";
import { formatPrice } from "@/lib/utils";

export interface JetskiLivePreviewProps {
  basicInfo: BasicInfoFormData;
  pricing: PricingFormData;
  jetskis: JetskiModelItem[];
  sessions?: AquaThrillDepartureSessionItem[];
  zones?: AquaThrillPickupZoneItem[];
  itinerary: TourItineraryItem[];
  availability: AvailabilityFormData;
  media: MediaFormData;
}

export function JetskiLivePreview({
  basicInfo,
  pricing,
  jetskis,
  sessions = [],
  zones = [],
  itinerary,
  availability,
  media,
}: JetskiLivePreviewProps) {
  const activeJetskis = jetskis.filter((j) => j.isActive);
  const coverPhoto = media.featuredImage || media.images[0] || null;
  const currency = pricing.currency || "THB";
  const lowestPrice =
    activeJetskis.length > 0
      ? Math.min(...activeJetskis.map((j) => j.sellingPrice))
      : pricing.basePrice;

  return (
    <div
      className="rounded-2xl border border-[#E5EAED] bg-white shadow-xs overflow-hidden"
      data-testid="jetski-live-preview"
    >
      <div className="bg-[#18282A] text-white px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-sky-400 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Customer Live Preview
          </span>
        </div>
        <span className="text-[10px] font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/30 px-2 py-0.5 rounded-full">
          Jetski Safari
        </span>
      </div>

      <div className="relative aspect-video w-full bg-[#18282A]/5 overflow-hidden">
        {coverPhoto ? (
          <Image
            src={coverPhoto}
            alt={basicInfo.name || "Jetski Preview"}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 450px"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#8A9A9C]">
            <Waves className="h-10 w-10 stroke-[1.5]" />
            <span className="text-xs font-medium">Jetski cover photo will render here</span>
          </div>
        )}

        {basicInfo.badge && (
          <div className="absolute top-3 left-3 rounded-full bg-sky-600 text-white text-[10px] font-bold px-2.5 py-0.5 shadow-sm">
            {basicInfo.badge}
          </div>
        )}

        <div className="absolute bottom-3 right-3 rounded-lg bg-black/75 backdrop-blur-xs text-white px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1.5 shadow-sm">
          <Clock className="h-3 w-3 text-sky-400" />
          <span>{basicInfo.duration || "Half Day"}</span>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#74818A] font-medium mb-1">
            <MapPin className="h-3.5 w-3.5 text-[#176779]" />
            <span>{basicInfo.destination || "Phuket, Thailand"}</span>
            <span className="text-slate-300">•</span>
            <span>{basicInfo.providerName || "Sunrise Jetski"}</span>
          </div>
          <h3 className="font-outfit text-lg font-bold text-[#18282A] leading-tight">
            {basicInfo.name || "Untitled Jetski Safari"}
          </h3>
          {basicInfo.subtitle && (
            <p className="text-xs text-[#74818A] mt-1 line-clamp-2">
              {basicInfo.subtitle}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3.5 flex items-baseline justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800 block">
              Vehicle Rate From
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-outfit text-2xl font-bold text-[#18282A]">
                {formatPrice(lowestPrice, currency)}
              </span>
              <span className="text-xs text-[#74818A]">/ jet ski</span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-sky-700 bg-sky-100/80 px-2 py-0.5 rounded-full font-semibold">
              Per-Jetski Pricing
            </span>
          </div>
        </div>

        {/* Jetski Fleet Options */}
        {activeJetskis.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#18282A]">Jetski Options</span>
              <span className="text-[11px] text-[#74818A]">{activeJetskis.length} fleet options</span>
            </div>
            <div className="space-y-1.5">
              {activeJetskis.map((j) => (
                <div
                  key={j.id}
                  className="rounded-lg border border-[#E5EAED] bg-[#F8FAFB] p-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#18282A] block">{j.name}</span>
                    <span className="text-[10px] text-[#74818A]">{j.model} • Max {j.maxCapacity} Rider{j.maxCapacity > 1 ? "s" : ""}</span>
                  </div>
                  <span className="font-bold text-[#176779]">
                    {formatPrice(j.sellingPrice, currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Departure Sessions */}
        {sessions.length > 0 && (
          <div className="rounded-xl border border-[#EEF2F4] bg-[#F8FAFB] p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[#74818A] flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#176779]" /> Departure Sessions:
              </span>
              <span className="font-semibold text-[#18282A]">
                {sessions.map((s) => s.departureTime).join(", ")}
              </span>
            </div>
          </div>
        )}

        {/* What's Included Preview */}
        {pricing.included.length > 0 && (
          <div className="pt-2 border-t border-[#EEF2F4]">
            <span className="text-[11px] font-bold text-[#18282A] block mb-1.5">What&apos;s Included</span>
            <div className="space-y-1">
              {pricing.included.slice(0, 3).map((inc, idx) => (
                <div key={idx} className="flex items-center gap-1.5 text-[11px] text-[#5C6C6E]">
                  <CheckCircle2 className="h-3 w-3 text-[#0E7A67] shrink-0" />
                  <span className="truncate">{inc}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
