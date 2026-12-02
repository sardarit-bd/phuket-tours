"use client";

import * as React from "react";
import Image from "next/image";
import {
  HeartHandshake,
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
import type { ElephantProgramItem } from "./create-sirey-elephants-view";
import { formatDurationFromMinutes } from "@/features/tours/utils/duration-converter";

export interface SireyElephantsLivePreviewProps {
  basicInfo: BasicInfoFormData;
  pricing: PricingFormData;
  programs: ElephantProgramItem[];
  itinerary: TourItineraryItem[];
  availability: AvailabilityFormData;
  media: MediaFormData;
}

export function SireyElephantsLivePreview({
  basicInfo,
  pricing,
  programs,
  itinerary,
  availability,
  media,
}: SireyElephantsLivePreviewProps) {
  const activePrograms = programs.filter((p) => p.isActive);
  const coverPhoto = media.featuredImage || media.images[0] || null;
  const lowestPrice = activePrograms.length > 0 ? Math.min(...activePrograms.map((p) => p.adultPrice)) : pricing.basePrice;

  return (
    <div
      className="rounded-2xl border border-[#E5EAED] bg-white shadow-xs overflow-hidden"
      data-testid="sirey-elephants-live-preview"
    >
      <div className="bg-[#18282A] text-white px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Customer Live Preview
          </span>
        </div>
        <span className="text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full">
          Ethical Sanctuary
        </span>
      </div>

      <div className="relative aspect-video w-full bg-[#18282A]/5 overflow-hidden">
        {coverPhoto ? (
          <Image
            src={coverPhoto}
            alt={basicInfo.name || "Sanctuary Preview"}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 450px"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#8A9A9C]">
            <HeartHandshake className="h-10 w-10 stroke-[1.5]" />
            <span className="text-xs font-medium">Sanctuary photo will render here</span>
          </div>
        )}

        {basicInfo.badge && (
          <div className="absolute top-3 left-3 rounded-full bg-amber-600 text-white text-[10px] font-bold px-2.5 py-0.5 shadow-sm">
            {basicInfo.badge}
          </div>
        )}

        <div className="absolute bottom-3 right-3 rounded-lg bg-black/75 backdrop-blur-xs text-white px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1.5 shadow-sm">
          <Clock className="h-3 w-3 text-amber-400" />
          <span>{basicInfo.duration || "45 Mins – 2.5 Hours"}</span>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#74818A] font-medium mb-1">
            <MapPin className="h-3.5 w-3.5 text-[#176779]" />
            <span>{basicInfo.destination || "Koh Sirey, Phuket"}</span>
            <span className="text-slate-300">•</span>
            <span>{basicInfo.providerName || "Phuket Siray Elephant Care Camp Co., Ltd."}</span>
          </div>
          <h3 className="font-outfit text-lg font-bold text-[#18282A] leading-tight">
            {basicInfo.name || "Phuket Siray Elephant Care Camp"}
          </h3>
          {basicInfo.subtitle && (
            <p className="text-xs text-[#74818A] mt-1 line-clamp-2">
              {basicInfo.subtitle}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3.5 flex items-baseline justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
              Admission From
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-outfit text-2xl font-bold text-[#18282A]">
                {pricing.currency || "THB"} {lowestPrice.toLocaleString()}
              </span>
              <span className="text-xs text-[#74818A]">/ adult</span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-full font-semibold">
              Non-Riding Care
            </span>
          </div>
        </div>

        {/* Programs */}
        {activePrograms.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#18282A]">Contract Sanctuary Programs</span>
              <span className="text-[11px] text-[#74818A]">{activePrograms.length} programs</span>
            </div>
            <div className="space-y-2">
              {activePrograms.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-[#E5EAED] bg-[#F8FAFB] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-[#18282A]">{p.name}</span>
                    <span className="font-bold text-[#176779] whitespace-nowrap">
                      {pricing.currency || "THB"} {p.adultPrice.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#74818A]">
                    <span>Adult: {pricing.currency} {p.adultPrice.toLocaleString()} | Child: {pricing.currency} {p.childPrice.toLocaleString()}</span>
                    <span>{formatDurationFromMinutes(p.durationMinutes)}</span>
                  </div>
                  {p.transferNotes && (
                    <p className="text-[10px] text-slate-500 border-t border-slate-200/60 pt-1">
                      {p.transferNotes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3 text-xs text-emerald-900 space-y-1">
          <span className="font-semibold block flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
            Ethical Care Guarantee
          </span>
          <p className="text-[11px] text-emerald-800/80 leading-relaxed">
            100% non-riding sanctuary on Koh Sirey. Free fruit buffet and refreshments included at Sea Cafe.
          </p>
        </div>
      </div>
    </div>
  );
}
