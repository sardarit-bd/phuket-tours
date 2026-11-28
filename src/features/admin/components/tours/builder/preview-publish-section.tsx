"use client";

import * as React from "react";
import { CheckCircle2, AlertTriangle, Clock, MapPin, Users, Info, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BuilderDraftData } from "../../../types/product-builder";

export type PreviewTargetStep =
  | "basic"
  | "itinerary"
  | "models"
  | "pricing"
  | "pickup"
  | "photos"
  | "availability";

export interface PreviewPublishSectionProps {
  draft: BuilderDraftData;
  isPublishing: boolean;
  hasConflict: boolean;
  onOpenConfirmPublish: () => void;
  onNavigateToStep?: (step: PreviewTargetStep) => void;
}

export function PreviewPublishSection({
  draft,
  isPublishing,
  hasConflict,
  onOpenConfirmPublish,
  onNavigateToStep,
}: PreviewPublishSectionProps) {
  const plainDescription = draft.description.replace(/<[^>]*>/g, "").trim();

  // 1. System-required (genuine backend constraints in validateDraftRevisionData / Prisma)
  const blockingErrors: { message: string; step: PreviewTargetStep }[] = [];
  if (draft.name.trim().length < 3) {
    blockingErrors.push({
      message: "Package Name must be at least 3 characters (required by backend).",
      step: "basic",
    });
  }
  if (draft.packages.some((p) => !p.name.trim())) {
    blockingErrors.push({
      message: "Every added Jet Ski model option must have a name.",
      step: "models",
    });
  }
  if (draft.packages.some((p) => !Number.isFinite(p.sellingPrice) || p.sellingPrice < 0)) {
    blockingErrors.push({
      message: "Every added Jet Ski model option must have a valid non-negative price.",
      step: "models",
    });
  }

  // 2. Recommended (non-blocking warnings — user can still save draft and publish)
  const sectionStatuses: {
    label: string;
    status: string;
    isMissing: boolean;
    step: PreviewTargetStep;
  }[] = [
    {
      label: "Description",
      status: plainDescription ? "Added" : "Not added (recommended)",
      isMissing: !plainDescription,
      step: "basic",
    },
    {
      label: "Itinerary",
      status:
        draft.itinerary.length > 0
          ? `${draft.itinerary.length} activities`
          : "Not added",
      isMissing: draft.itinerary.length === 0,
      step: "itinerary",
    },
    {
      label: "Jet Ski Models",
      status:
        draft.packages.length > 0
          ? `${draft.packages.length} options`
          : "Not added",
      isMissing: draft.packages.length === 0,
      step: "models",
    },
    {
      label: "Pickup Schedule",
      status:
        draft.pickupAssignments.length > 0
          ? `${draft.pickupAssignments.length} zones`
          : "Not configured",
      isMissing: draft.pickupAssignments.length === 0,
      step: "pickup",
    },
    {
      label: "Gallery Photos",
      status:
        draft.images.length > 0
          ? `${draft.images.length} photos`
          : "Not added",
      isMissing: draft.images.length === 0,
      step: "photos",
    },
    {
      label: "Departure Sessions",
      status:
        draft.timeSlots.length > 0
          ? `${draft.timeSlots.length} sessions`
          : "Not added",
      isMissing: draft.timeSlots.length === 0,
      step: "availability",
    },
  ];

  const missingRecommended = sectionStatuses.filter((s) => s.isMissing);

  const lowestPrice =
    draft.packages.length > 0
      ? Math.min(...draft.packages.map((p) => p.sellingPrice))
      : draft.pricing.basePrice;

  return (
    <div className="space-y-6" data-testid="section-preview-publish">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#18282A]">Preview &amp; Publish</h2>
          <p className="text-sm text-[#74818A]">
            Review your package before publishing live. Missing recommended sections will not block publishing.
          </p>
        </div>
        <Button
          type="button"
          onClick={onOpenConfirmPublish}
          disabled={blockingErrors.length > 0 || isPublishing || hasConflict}
          data-testid="open-confirm-publish-button"
          className="rounded-xl bg-[#176779] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#125261] disabled:opacity-50 cursor-pointer"
        >
          {isPublishing ? "Publishing..." : "Publish Package"}
        </Button>
      </div>

      {/* Blocking System-Required Errors */}
      {blockingErrors.length > 0 && (
        <div
          data-testid="blocking-validation-errors"
          className="rounded-2xl border border-red-300 bg-red-50 p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-red-900">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Required before publishing:</span>
          </div>
          <ul className="space-y-1 text-xs text-red-800">
            {blockingErrors.map((err) => (
              <li key={err.message} className="flex items-center justify-between gap-2">
                <span>• {err.message}</span>
                {onNavigateToStep && (
                  <button
                    type="button"
                    onClick={() => onNavigateToStep(err.step)}
                    className="shrink-0 font-semibold underline hover:text-red-950 cursor-pointer"
                  >
                    Fix
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Package Completion / Missing Information Summary (Non-Blocking) */}
      <div
        data-testid="missing-info-summary"
        className="rounded-2xl border border-[#E5EAED] bg-white p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#18282A]">
            {missingRecommended.length === 0 ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <Info className="h-4 w-4 text-[#176779] shrink-0" />
            )}
            <span>
              {missingRecommended.length === 0
                ? "All recommended sections completed"
                : `Missing Information (${missingRecommended.length} optional/recommended)`}
            </span>
          </div>
          {missingRecommended.length > 0 && (
            <span className="text-[11px] font-medium text-[#74818A]">
              Non-blocking — you can still publish
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sectionStatuses.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigateToStep?.(item.step)}
              data-testid={`summary-step-${item.step}`}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                item.isMissing
                  ? "border-amber-200 bg-amber-50/70 text-amber-900 hover:bg-amber-50"
                  : "border-[#E5EAED] bg-[#F8FAFB] text-[#18282A] hover:border-[#176779]/40"
              }`}
            >
              <div className="min-w-0">
                <p className="font-semibold truncate">{item.label}</p>
                <p
                  className={`text-[11px] truncate ${
                    item.isMissing ? "text-amber-700" : "text-[#74818A]"
                  }`}
                >
                  {item.status}
                </p>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
            </button>
          ))}
        </div>
      </div>

      {/* Customer-Facing Preview Card */}
      <div className="overflow-hidden rounded-2xl border border-[#E5EAED] bg-white">
        {draft.featuredImage && (
          <div className="aspect-[21/9] w-full bg-[#F1F5F9]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={draft.featuredImage}
              alt={draft.imageAlts[draft.featuredImage] || draft.name}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="p-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <h3 className="text-2xl font-bold text-[#18282A]">
                {draft.name.trim() || "Untitled Package"}
              </h3>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#74818A]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#176779]" />
                  {draft.pickupAssignments.length} Pickup Zones
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#176779]" />
                  {draft.timeSlots.length} Departure Sessions
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#176779]" />
                  {draft.packages.length} Model Options
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#E8F6F8] px-4 py-2.5 text-right">
              <p className="text-[11px] font-medium text-[#125261]">Starting from</p>
              <p className="text-xl font-bold text-[#176779]">
                {lowestPrice.toLocaleString()} {draft.pricing.currency || "THB"}
              </p>
            </div>
          </div>

          <div className="border-t border-[#F1F5F9] pt-4">
            <h4 className="text-sm font-bold text-[#18282A] mb-2">Overview</h4>
            <div
              className="text-sm leading-relaxed text-[#334155] [&_h2]:text-base [&_h2]:font-bold [&_h2]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
              dangerouslySetInnerHTML={{
                __html: draft.description || "<p>No description provided yet.</p>",
              }}
            />
          </div>

          {draft.packages.length > 0 && (
            <div className="border-t border-[#F1F5F9] pt-4 space-y-2.5">
              <h4 className="text-sm font-bold text-[#18282A]">Available Jet Ski Options</h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {draft.packages.map((pkg, idx) => (
                  <div
                    key={pkg.id ?? idx}
                    className="rounded-xl border border-[#E5EAED] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#18282A]">{pkg.name}</p>
                      <p className="text-xs text-[#74818A]">
                        {[pkg.boatSize, `${pkg.durationMinutes} min`, `Up to ${pkg.maxCapacity} pax`]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-[#176779]">
                      {pkg.sellingPrice.toLocaleString()} {pkg.currency || "THB"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {draft.itinerary.length > 0 && (
            <div className="border-t border-[#F1F5F9] pt-4 space-y-2">
              <h4 className="text-sm font-bold text-[#18282A]">Itinerary</h4>
              <ol className="space-y-2">
                {draft.itinerary.map((stop, idx) => (
                  <li key={idx} className="text-xs text-[#334155]">
                    <span className="font-semibold text-[#176779]">
                      {stop.time ? `${stop.time} — ` : `Stop ${idx + 1}: `}
                    </span>
                    <span className="font-semibold text-[#18282A]">{stop.title}</span>
                    {stop.description && (
                      <p className="text-[#74818A] mt-0.5">{stop.description}</p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
