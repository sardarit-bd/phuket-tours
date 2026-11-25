"use client";

import * as React from "react";
import {
  Waves,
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
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BasicInfoFormData } from "../tour-editor/basic-info-tab";
import type { PricingFormData } from "../tour-editor/pricing-tab";
import type { AvailabilityFormData } from "../tour-editor/availability-tab";
import type { MediaFormData } from "../tour-editor/media-tab";
import type { TourItineraryItem } from "@/features/admin/types/admin";
import type { JetskiModelItem } from "./jetski-model-section";
import type {
  AquaThrillDepartureSessionItem,
  AquaThrillPickupZoneItem,
} from "../aquathrill/aquathrill-live-preview";
import { formatPrice } from "@/lib/utils";

export interface JetskiReviewStepProps {
  basicInfo: BasicInfoFormData;
  pricing: PricingFormData;
  jetskis: JetskiModelItem[];
  sessions: AquaThrillDepartureSessionItem[];
  zones: AquaThrillPickupZoneItem[];
  itinerary: TourItineraryItem[];
  availability: AvailabilityFormData;
  media: MediaFormData;
  onGoToStep: (stepNumber: number) => void;
  validationIssues: { step: number; stepTitle: string; message: string }[];
}

export function JetskiReviewStep({
  basicInfo,
  pricing,
  jetskis,
  sessions,
  zones,
  itinerary,
  availability,
  media,
  onGoToStep,
  validationIssues,
}: JetskiReviewStepProps) {
  const currency = pricing.currency || "THB";
  const activeJetskis = jetskis.filter((j) => j.isActive);
  const lowestPrice =
    activeJetskis.length > 0
      ? Math.min(...activeJetskis.map((j) => j.sellingPrice))
      : pricing.basePrice;

  return (
    <div className="space-y-6" data-testid="jetski-review-step">
      {/* Validation status banner */}
      {validationIssues.length > 0 ? (
        <div
          data-testid="review-validation-issues"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-outfit text-sm font-bold text-amber-900">
                Action Required Before Publishing ({validationIssues.length} issue
                {validationIssues.length > 1 ? "s" : ""})
              </h3>
              <p className="text-xs text-amber-700 mt-0.5">
                Please resolve the following required fields across the steps before publishing this Jet Ski tour:
              </p>
              <ul className="mt-3 space-y-1.5">
                {validationIssues.map((issue, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between text-xs bg-white/70 border border-amber-200/60 rounded-xl px-3 py-1.5"
                  >
                    <span className="text-amber-900 font-medium">
                      <strong className="text-amber-950 font-bold">Step {issue.step} ({issue.stepTitle}):</strong> {issue.message}
                    </span>
                    <button
                      type="button"
                      onClick={() => onGoToStep(issue.step)}
                      className="text-xs font-bold text-[#176779] hover:underline shrink-0 ml-2 cursor-pointer"
                    >
                      Fix in Step {issue.step} →
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div
          data-testid="review-validation-clean"
          className="rounded-2xl border border-[#0E7A67]/30 bg-[#E8F8F5] p-5 shadow-xs flex items-center gap-3"
        >
          <CheckCircle2 className="h-5 w-5 text-[#0E7A67] shrink-0" />
          <div>
            <h3 className="font-outfit text-sm font-bold text-[#0E7A67]">
              Ready for Publication
            </h3>
            <p className="text-xs text-[#0E7A67]/80 mt-0.5">
              All mandatory information, Jet Ski models, itinerary, sessions, and pricing are valid.
            </p>
          </div>
        </div>
      )}

      {/* Section 1: Basic Information Summary */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Waves className="h-4 w-4 text-[#176779]" />
            <h3 className="font-outfit text-sm font-bold text-[#18282A]">
              1. Tour &amp; Safari Information
            </h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onGoToStep(1)}
            className="text-xs text-[#176779] hover:bg-[#E8F8F5] h-7 px-2"
          >
            <Edit className="h-3 w-3 mr-1" /> Edit Step 1
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
          <div>
            <span className="text-[#74818A] block">Tour Name</span>
            <span className="font-bold text-[#18282A] text-sm">{basicInfo.name || "—"}</span>
          </div>
          <div>
            <span className="text-[#74818A] block">Destination &amp; Departure</span>
            <span className="font-semibold text-[#18282A]">
              {basicInfo.destination} ({basicInfo.departurePoint || "Ao Por Pier / Yamu"})
            </span>
          </div>
          <div>
            <span className="text-[#74818A] block">Duration</span>
            <span className="font-semibold text-[#18282A]">{basicInfo.duration || "3 to 4 Hours"}</span>
          </div>
          <div>
            <span className="text-[#74818A] block">Provider / Operator</span>
            <span className="font-semibold text-[#18282A]">{basicInfo.providerName || "Sunrise Jetski Safari"}</span>
          </div>
          <div>
            <span className="text-[#74818A] block">Languages</span>
            <span className="font-semibold text-[#18282A]">
              {basicInfo.languages.length > 0 ? basicInfo.languages.join(", ") : "English, Thai"}
            </span>
          </div>
          <div>
            <span className="text-[#74818A] block">Tour Badge</span>
            <span className="font-semibold text-[#18282A]">{basicInfo.badge || "None"}</span>
          </div>
        </div>
      </div>

      {/* Section 2: Jet Ski Models & Packages Summary */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-[#176779]" />
            <h3 className="font-outfit text-sm font-bold text-[#18282A]">
              2. Jet Ski Models &amp; Fleet Packages ({jetskis.length} total, {activeJetskis.length} active)
            </h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onGoToStep(2)}
            className="text-xs text-[#176779] hover:bg-[#E8F8F5] h-7 px-2"
          >
            <Edit className="h-3 w-3 mr-1" /> Edit Step 2
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {jetskis.map((j) => (
            <div
              key={j.id}
              className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                j.isActive ? "border-[#E5EAED] bg-[#F8FAFB]" : "border-slate-200 bg-slate-50 opacity-60"
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <span className="font-bold text-[#18282A]">{j.name}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                  j.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                }`}>
                  {j.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <p className="text-[11px] text-[#74818A]">{j.model} • {j.engineSpecs}</p>
              <div className="flex items-center justify-between pt-1 border-t border-[#EEF2F3]">
                <span className="text-[#74818A]">Max {j.maxCapacity} Rider{j.maxCapacity > 1 ? "s" : ""}</span>
                <span className="font-bold text-[#176779]">{formatPrice(j.sellingPrice, currency)} / ski</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Departure Sessions & Pickup Zones */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#176779]" />
            <h3 className="font-outfit text-sm font-bold text-[#18282A]">
              4. Departure Sessions &amp; Pickup Zones
            </h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onGoToStep(4)}
            className="text-xs text-[#176779] hover:bg-[#E8F8F5] h-7 px-2"
          >
            <Edit className="h-3 w-3 mr-1" /> Edit Step 4
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="font-bold text-[#18282A] block mb-2">Departure Sessions</span>
            <div className="space-y-1.5">
              {sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-[#F8FAFB] border border-[#EEF2F3]">
                  <span className="font-medium text-[#18282A]">{s.name}</span>
                  <span className="font-mono font-bold text-[#176779]">{s.departureTime}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <span className="font-bold text-[#18282A] block mb-2">Pickup Zones Configured ({zones.length})</span>
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {zones.map((z) => (
                <div key={z.id} className="flex items-center justify-between p-2 rounded-lg bg-[#F8FAFB] border border-[#EEF2F3]">
                  <span className="font-medium text-[#18282A] truncate max-w-[180px]">{z.zoneName}</span>
                  <span className="font-bold text-[#18282A]">
                    {z.surchargeAmount === 0 ? "Free" : `${z.surchargeAmount} ${currency}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Itinerary, Availability & Photos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-2 mb-2">
            <span className="font-bold text-[#18282A] flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-[#176779]" /> Itinerary
            </span>
            <button type="button" onClick={() => onGoToStep(5)} className="text-[11px] text-[#176779] font-bold">Edit</button>
          </div>
          <span className="text-2xl font-bold text-[#18282A] block">{itinerary.length}</span>
          <span className="text-[#74818A]">Course stops &amp; activities</span>
        </div>

        <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-2 mb-2">
            <span className="font-bold text-[#18282A] flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#176779]" /> Availability
            </span>
            <button type="button" onClick={() => onGoToStep(6)} className="text-[11px] text-[#176779] font-bold">Edit</button>
          </div>
          <span className="text-2xl font-bold text-[#18282A] block">
            {availability.capacity}
          </span>
          <span className="text-[#74818A]">Guest / Jet ski daily capacity</span>
        </div>

        <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-2 mb-2">
            <span className="font-bold text-[#18282A] flex items-center gap-1.5">
              <ImageIcon className="h-3.5 w-3.5 text-[#176779]" /> Photos
            </span>
            <button type="button" onClick={() => onGoToStep(7)} className="text-[11px] text-[#176779] font-bold">Edit</button>
          </div>
          <span className="text-2xl font-bold text-[#18282A] block">
            {(media.featuredImage ? 1 : 0) + media.images.length}
          </span>
          <span className="text-[#74818A]">Action &amp; gallery photos</span>
        </div>
      </div>
    </div>
  );
}

function Gauge(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m12 14 4-4" />
      <path d="M3.34 19a10 10 0 1 1 17.32 0" />
    </svg>
  );
}
