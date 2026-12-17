"use client";

import * as React from "react";
import { RichTextContent } from "@/components/RichTextContent";
import { CheckCircle2, AlertTriangle, Clock, MapPin, Users, Info, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deriveJetskiDisplayPrice } from "@/lib/pricing";
import { getCatamaranStartingPrice } from "@/features/tours/utils/catamaran-pricing";
import { formatDurationFromMinutes } from "@/features/tours/utils/duration-converter";
import type { BuilderDraftData, BuilderPackageType } from "../../../types/product-builder";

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
  packageType?: BuilderPackageType;
  isPublishing: boolean;
  hasConflict: boolean;
  onOpenConfirmPublish: () => void;
  onNavigateToStep?: (step: PreviewTargetStep) => void;
}

export interface PublishValidationItem {
  label: string;
  status: string;
  isMissing: boolean;
  isRequired: boolean;
  step: PreviewTargetStep;
}

export function getPublishValidation(
  draft: BuilderDraftData,
  packageType: BuilderPackageType = "JETSKI"
): {
  requiredErrors: PublishValidationItem[];
  recommendedWarnings: PublishValidationItem[];
  allItems: PublishValidationItem[];
  invalidSteps: Set<PreviewTargetStep>;
} {
  const isAtv = packageType === "ATV";
  const isBuggy = packageType === "BUGGY";
  const isSirey = packageType === "SIREY_ELEPHANTS";
  const isAquaThrill = packageType === "AQUATHRILL";
  const isTourPackage = packageType === "TOUR_PACKAGE";
  const isCatamaran = packageType === "CATAMARAN";
  const atvCfg = draft.atvPricingConfig;
  const buggyCfg = draft.buggyPricingConfig;
  const sireyCfg = draft.sireyElephantsConfig;
  const aquaCfg = draft.aquaThrillConfig;
  const catamaranCfg = draft.catamaranConfig;
  const plainDescription = draft.description.replace(/<[^>]*>/g, "").trim();
  const activePackages = draft.packages.filter((p) => p.isActive);
  const hasValidSireyPrograms =
    isSirey &&
    Array.isArray(sireyCfg?.programs) &&
    sireyCfg.programs.length > 0 &&
    sireyCfg.programs.every((p) => p.name.trim().length > 0 && p.duration.trim().length > 0);
  const activeAquaDurations = (aquaCfg?.durations ?? []).filter((d) => d.isActive);
  const activeAquaDurationIds = new Set(activeAquaDurations.map((d) => d.id));
  const activeAquaBoats = (aquaCfg?.boats ?? []).filter(
    (b) => b.isActive && activeAquaDurationIds.has(b.durationId)
  );
  const hasValidAquaThrillOptions =
    isAquaThrill &&
    activeAquaDurations.length > 0 &&
    activeAquaBoats.length > 0 &&
    activeAquaBoats.every(
      (b) =>
        b.boatModel.trim().length > 0 &&
        Number.isFinite(b.maxPassengers) &&
        b.maxPassengers >= 1 &&
        Number.isFinite(b.sellingPrice) &&
        b.sellingPrice > 0
    );
  const hasValidCatamaranPrograms =
    isCatamaran &&
    Array.isArray(catamaranCfg?.programs) &&
    catamaranCfg.programs.some((p) => p.isActive !== false) &&
    catamaranCfg.programs
      .filter((p) => p.isActive !== false)
      .every(
        (p) =>
          p.name.trim().length > 0 &&
          p.durationLabel.trim().length > 0 &&
          p.includedGuests >= 1 &&
          p.maxGuests >= p.includedGuests
      );
  const hasConfirmedCatamaranPriceBasis =
    isCatamaran &&
    catamaranCfg?.customerFacingPriceBasis !== undefined &&
    catamaranCfg.customerFacingPriceBasis !== "UNCONFIRMED";
  const hasValidCatamaranPrice =
    hasValidCatamaranPrograms &&
    hasConfirmedCatamaranPriceBasis &&
    (catamaranCfg?.programs ?? []).some(
      (p) =>
        p.isActive !== false &&
        ((p.recommendedSellingPrice ?? 0) > 0 || (p.netSellingPrice ?? 0) > 0)
    );
  const hasValidActivePackage = isSirey
    ? hasValidSireyPrograms
    : isAquaThrill
      ? hasValidAquaThrillOptions
      : isCatamaran
        ? hasValidCatamaranPrograms
        : isTourPackage
          ? true
          : activePackages.length > 0 &&
      activePackages.every(
        (p) =>
          p.name.trim().length > 0 &&
          Number.isFinite(p.durationMinutes) &&
          p.durationMinutes >= 1 &&
          Number.isFinite(p.maxCapacity) &&
          p.maxCapacity >= 1 &&
          (isBuggy ? true : Number.isFinite(p.sellingPrice) && p.sellingPrice > 0)
      );
  const hasValidCurrency = (draft.pricing.currency || "").trim().length === 3;
  const hasValidAtvPrice =
    isAtv && atvCfg
      ? atvCfg.atvCharterPrice > 0 || atvCfg.adultPrice > 0 || atvCfg.childPrice > 0
      : false;
  const hasValidBuggyPrice =
    isBuggy && buggyCfg
      ? buggyCfg.riderPrice > 0 ||
        buggyCfg.adultPassengerPrice > 0 ||
        buggyCfg.childPassengerPrice > 0
      : false;
  const hasValidSireyPrice =
    isSirey &&
    Array.isArray(sireyCfg?.programs) &&
    sireyCfg.programs.some((p) => p.adultSellingPrice > 0 || p.childSellingPrice > 0);
  const hasValidPrice = isAtv
    ? hasValidAtvPrice || draft.pricing.basePrice > 0 || activePackages.some((p) => p.sellingPrice > 0)
    : isBuggy
      ? hasValidBuggyPrice || draft.pricing.basePrice > 0 || activePackages.some((p) => p.sellingPrice > 0)
      : isSirey
        ? hasValidSireyPrice
        : isAquaThrill
          ? hasValidAquaThrillOptions
          : isCatamaran
            ? hasValidCatamaranPrice
            : isTourPackage
            ? (draft.tourPackagePricing?.adultPrice ?? 0) > 0 ||
              draft.pricing.basePrice > 0 ||
              activePackages.some((p) => p.sellingPrice > 0)
            : deriveJetskiDisplayPrice(draft.packages) !== null;
  const hasPickupConfig =
    draft.pickupAssignments.length > 0 ||
    (draft.pickupZones?.length ?? 0) > 0 ||
    Boolean(draft.transferSettings?.allowNoTransferNeeded) ||
    draft.timeSlots.length > 0 ||
    (isAtv && (draft.atvPickupSchedule?.sessions?.length ?? 0) > 0) ||
    (isBuggy && (draft.buggyPickupSchedule?.sessions?.length ?? 0) > 0) ||
    (isSirey && (draft.atvPickupSchedule?.sessions?.length ?? 0) > 0) ||
    (isAquaThrill && (draft.aquaThrillConfig?.transferRules?.length ?? 0) > 0) ||
    (isCatamaran && Boolean(catamaranCfg?.departurePier)) ||
    (isTourPackage && (draft.tourPackagePickup?.locations?.length ?? 0) > 0);

  if (isCatamaran) {
    const activeCatPrograms = (catamaranCfg?.programs ?? []).filter((p) => p.isActive !== false);
    const activeCatDestinations = (catamaranCfg?.destinations ?? []).filter(
      (d) => d.isActive !== false && d.name.trim().length > 0
    );
    const hasDeparturePier = Boolean(catamaranCfg?.departurePier?.trim());
    const hasSchedules = activeCatPrograms.some(
      (p) => Array.isArray(p.departureSchedules) && p.departureSchedules.length > 0
    );
    const hasProgramPrices = activeCatPrograms.some(
      (p) => (p.recommendedSellingPrice ?? 0) > 0 || (p.netSellingPrice ?? 0) > 0
    );
    const configMissingReasons: string[] = [];
    if (!hasValidCatamaranPrograms) configMissingReasons.push("valid program, duration & capacity");
    if (!hasProgramPrices) configMissingReasons.push("program pricing");
    if (!hasDeparturePier) configMissingReasons.push("departure pier");
    if (activeCatDestinations.length === 0) configMissingReasons.push("destinations");
    if (!hasSchedules) configMissingReasons.push("departure schedules");
    if (!hasConfirmedCatamaranPriceBasis) {
      configMissingReasons.push("confirm customer-facing price basis (currently UNCONFIRMED)");
    }

    const isCatConfigComplete = configMissingReasons.length === 0;
    const catAllItems: PublishValidationItem[] = [
      {
        label: "Package Name",
        status:
          draft.name.trim().length >= 3
            ? "Complete"
            : "Missing (at least 3 characters required)",
        isMissing: draft.name.trim().length < 3,
        isRequired: true,
        step: "basic",
      },
      {
        label: "Description",
        status: plainDescription ? "Complete" : "Missing package description",
        isMissing: !plainDescription,
        isRequired: true,
        step: "basic",
      },
      {
        label: "Catamaran Configuration",
        status: isCatConfigComplete
          ? `${activeCatPrograms.length} programs · ${activeCatDestinations.length} destinations · ${catamaranCfg?.departurePier}`
          : `Incomplete: ${configMissingReasons.join("; ")}`,
        isMissing: !isCatConfigComplete,
        isRequired: true,
        step: "models",
      },
      {
        label: "Itinerary",
        status:
          draft.itineraryContent.replace(/<[^>]*>/g, "").trim().length > 0
            ? "Added"
            : draft.itinerary.length > 0
              ? `${draft.itinerary.length} stops`
              : "Not added (recommended)",
        isMissing:
          draft.itineraryContent.replace(/<[^>]*>/g, "").trim().length === 0 &&
          draft.itinerary.length === 0,
        isRequired: false,
        step: "itinerary",
      },
      {
        label: "Cover & Gallery Photos",
        status:
          draft.images.length > 0
            ? `${draft.images.length} photos`
            : "Not added (recommended)",
        isMissing: draft.images.length === 0,
        isRequired: false,
        step: "photos",
      },
      {
        label: "Availability",
        status:
          (catamaranCfg?.seasonPeriods?.length ?? 0) > 0 || draft.availability.length > 0
            ? `${catamaranCfg?.seasonPeriods?.length ?? 0} seasonal rules configured`
            : "Not added (optional)",
        isMissing:
          (catamaranCfg?.seasonPeriods?.length ?? 0) === 0 && draft.availability.length === 0,
        isRequired: false,
        step: "availability",
      },
    ];

    const requiredErrors = catAllItems.filter((i) => i.isRequired && i.isMissing);
    const recommendedWarnings = catAllItems.filter((i) => !i.isRequired && i.isMissing);
    const invalidSteps = new Set<PreviewTargetStep>(requiredErrors.map((e) => e.step));
    return { requiredErrors, recommendedWarnings, allItems: catAllItems, invalidSteps };
  }

  const allItems: PublishValidationItem[] = [
    {
      label: "Package Name",
      status:
        draft.name.trim().length >= 3
          ? "Complete"
          : "Missing (at least 3 characters required)",
      isMissing: draft.name.trim().length < 3,
      isRequired: true,
      step: "basic",
    },
    {
      label: "Description",
      status: plainDescription ? "Complete" : "Missing package description",
      isMissing: !plainDescription,
      isRequired: true,
      step: "basic",
    },
    {
      label: isAtv
        ? "ATV Configuration"
        : isBuggy
          ? "Buggy Configuration"
          : isSirey
            ? "Elephant Programs"
            : isAquaThrill
              ? "Boat & Duration Options"
              : isCatamaran
                ? "Catamaran Configuration"
                : isTourPackage
                  ? "Tour Options"
                  : "Jet Ski Models",
      status: hasValidActivePackage
        ? isSirey
          ? `${sireyCfg?.programs?.length ?? 0} active program${(sireyCfg?.programs?.length ?? 0) > 1 ? "s" : ""}`
          : isAquaThrill
            ? `${activeAquaBoats.length} active boat option${activeAquaBoats.length > 1 ? "s" : ""} across ${activeAquaDurations.length} duration${activeAquaDurations.length > 1 ? "s" : ""}`
            : isTourPackage && activePackages.length === 0
              ? "Optional (none configured — standard tour pricing applies)"
              : `${activePackages.length} active option${activePackages.length > 1 ? "s" : ""}`
        : (isSirey
              ? (sireyCfg?.programs?.length ?? 0) === 0
              : isAquaThrill
                ? activeAquaBoats.length === 0
                : activePackages.length === 0)
          ? isSirey
            ? "Missing active elephant program"
            : isAquaThrill
              ? "Missing active duration & compatible boat option"
              : "Missing active package option"
          : "Incomplete option (name, duration, capacity & price > 0 required)",
      isMissing: !hasValidActivePackage,
      isRequired: !isTourPackage,
      step: "models",
    },
    {
      label: "Pricing",
      status:
        hasValidCurrency && hasValidPrice
          ? "Complete"
          : !hasValidCurrency
            ? "Missing valid 3-letter currency"
            : "Missing valid selling price",
      isMissing: !(hasValidCurrency && hasValidPrice),
      isRequired: true,
      step: "pricing",
    },
    {
      label: "Pickup",
      status: hasPickupConfig
        ? isSirey || isAtv
          ? `${draft.atvPickupSchedule?.sessions?.length ?? draft.pickupAssignments.length} pickup areas configured`
          : isBuggy
            ? `${draft.buggyPickupSchedule?.sessions?.length ?? draft.pickupAssignments.length} pickup areas configured`
            : isAquaThrill
              ? `${aquaCfg?.transferRules?.length ?? 0} transfer rule${(aquaCfg?.transferRules?.length ?? 0) === 1 ? "" : "s"} configured`
              : isTourPackage && (draft.tourPackagePickup?.locations?.length ?? 0) > 0
                ? `${draft.tourPackagePickup?.locations?.length ?? 0} pickup locations configured`
                : `${draft.pickupAssignments.length} zones configured`
        : "Missing pickup schedule (apply Standard Schedule or add custom time)",
      isMissing: !hasPickupConfig,
      isRequired: true,
      step: "pickup",
    },
    {
      label: "Itinerary",
      status:
        draft.itineraryContent.replace(/<[^>]*>/g, "").trim().length > 0
          ? "Added"
          : draft.itinerary.length > 0
            ? `${draft.itinerary.length} legacy stops`
            : "Not added (recommended)",
      isMissing:
        draft.itineraryContent.replace(/<[^>]*>/g, "").trim().length === 0 &&
        draft.itinerary.length === 0,
      isRequired: false,
      step: "itinerary",
    },
    {
      label: "Cover & Gallery Photos",
      status:
        draft.images.length > 0
          ? `${draft.images.length} photos`
          : "Not added (recommended)",
      isMissing: draft.images.length === 0,
      isRequired: false,
      step: "photos",
    },
    {
      label: "Departure Sessions",
      status:
        draft.timeSlots.length > 0
          ? `${draft.timeSlots.length} sessions`
          : "Not added (optional)",
      isMissing: draft.timeSlots.length === 0,
      isRequired: false,
      step: "availability",
    },
  ];

  const requiredErrors = allItems.filter((i) => i.isRequired && i.isMissing);
  const recommendedWarnings = allItems.filter((i) => !i.isRequired && i.isMissing);
  const invalidSteps = new Set<PreviewTargetStep>(requiredErrors.map((e) => e.step));

  return { requiredErrors, recommendedWarnings, allItems, invalidSteps };
}

export function PreviewPublishSection({
  draft,
  packageType = "JETSKI",
  isPublishing,
  hasConflict,
  onOpenConfirmPublish,
  onNavigateToStep,
}: PreviewPublishSectionProps) {
  const { requiredErrors, recommendedWarnings, allItems } = getPublishValidation(draft, packageType);
  const blockingErrors = requiredErrors;
  const sectionStatuses = allItems;
  const missingRecommended = recommendedWarnings;

  const isSirey = packageType === "SIREY_ELEPHANTS";
  const isAtv = packageType === "ATV";
  const isBuggy = packageType === "BUGGY";
  const isAquaThrill = packageType === "AQUATHRILL";
  const isCatamaran = packageType === "CATAMARAN";
  const catamaranCfg = draft.catamaranConfig;
  const catamaranPrograms = (catamaranCfg?.programs ?? []).filter((p) => p.isActive !== false);
  const catamaranDestinations = (catamaranCfg?.destinations ?? []).filter(
    (d) => d.isActive !== false && d.name.trim().length > 0
  );
  const catamaranSchedules = Array.from(
    new Set(catamaranPrograms.flatMap((p) => p.departureSchedules ?? []))
  );
  const catamaranStartingPrice = isCatamaran ? (getCatamaranStartingPrice(catamaranCfg) ?? 0) : 0;
  const isCatamaranPriceUnconfirmed =
    isCatamaran &&
    (!catamaranCfg?.customerFacingPriceBasis ||
      catamaranCfg.customerFacingPriceBasis === "UNCONFIRMED");
  const sireyPrograms = draft.sireyElephantsConfig?.programs ?? [];
  const aquaCfg = draft.aquaThrillConfig;
  const activeAquaDurations = (aquaCfg?.durations ?? []).filter((d) => d.isActive);
  const activeAquaDurationIds = new Set(activeAquaDurations.map((d) => d.id));
  const activeAquaBoats = (aquaCfg?.boats ?? []).filter(
    (b) => b.isActive && activeAquaDurationIds.has(b.durationId)
  );
  const aquaPickupAreaCount = (aquaCfg?.transferRules ?? []).reduce(
    (sum, r) => sum + (Array.isArray(r.areas) ? r.areas.length : 0),
    0
  );
  const pickupCount = isSirey || isAtv
    ? (draft.atvPickupSchedule?.sessions?.length ?? draft.pickupAssignments.length)
    : isBuggy
      ? (draft.buggyPickupSchedule?.sessions?.length ?? draft.pickupAssignments.length)
      : isAquaThrill
        ? aquaPickupAreaCount
        : packageType === "TOUR_PACKAGE" && (draft.tourPackagePickup?.locations?.length ?? 0) > 0
          ? (draft.tourPackagePickup?.locations?.length ?? 0)
          : draft.pickupAssignments.length;
  const sessionCount = isSirey
    ? (draft.scheduleDetails?.programOperatingHours?.length ?? sireyPrograms.length)
    : draft.timeSlots.length;

  const lowestPrice = isSirey && sireyPrograms.length > 0
    ? Math.min(
        ...sireyPrograms
          .flatMap((p) => [p.adultSellingPrice, p.childSellingPrice])
          .filter((n) => Number.isFinite(n) && n > 0)
      )
    : isAquaThrill && activeAquaBoats.length > 0
      ? Math.min(
          ...activeAquaBoats
            .map((b) =>
              b.discountedPrice != null && b.discountedPrice > 0 && b.discountedPrice < b.sellingPrice
                ? b.discountedPrice
                : b.sellingPrice
            )
            .filter((n) => Number.isFinite(n) && n > 0)
        )
      : isCatamaran
        ? catamaranStartingPrice
        : packageType === "JETSKI"
        ? (deriveJetskiDisplayPrice(draft.packages) ?? 0)
        : draft.packages.length > 0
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

      {/* Blocking Required Validation Errors */}
      {blockingErrors.length > 0 && (
        <div
          data-testid="blocking-validation-errors"
          className="rounded-2xl border border-red-300 bg-red-50 p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-red-900">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Your package is not ready to publish.</span>
          </div>
          <ul className="space-y-1.5 text-xs text-red-800">
            {blockingErrors.map((err) => (
              <li key={err.label} className="flex items-center justify-between gap-2">
                <span>
                  • <strong>{err.label}:</strong> {err.status}
                </span>
                {onNavigateToStep && (
                  <button
                    type="button"
                    onClick={() => onNavigateToStep(err.step)}
                    className="shrink-0 font-semibold underline hover:text-red-950 cursor-pointer"
                  >
                    Go to step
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
                {isCatamaran ? (
                  <>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#176779]" />
                      {catamaranCfg?.departurePier || "Chalong Pier, Phuket"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#176779]" />
                      {catamaranPrograms.length} Programs ({catamaranPrograms.map((p) => p.name).join(", ")})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#176779]" />
                      {catamaranDestinations.length} Destinations · {catamaranSchedules.length} Schedules
                    </span>
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#176779]" />
                      {pickupCount} {isSirey || isAtv || isBuggy || isAquaThrill ? "Pickup Areas" : "Pickup Zones"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#176779]" />
                      {sessionCount} {isSirey ? "Operating Schedules" : "Departure Sessions"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#176779]" />
                      {isSirey
                        ? `${sireyPrograms.length} Elephant Programs`
                        : isAquaThrill
                          ? `${activeAquaBoats.length} Boat Options`
                          : `${draft.packages.length} Model Options`}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-[#E8F6F8] px-4 py-2.5 text-right">
              {isCatamaran && isCatamaranPriceUnconfirmed ? (
                <>
                  <p className="text-[11px] font-semibold text-amber-800">
                    Price Basis Pending Confirmation
                  </p>
                  <p className="text-base font-bold text-[#176779]">
                    From {lowestPrice.toLocaleString()} {draft.pricing.currency || "THB"} (Unconfirmed)
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[11px] font-medium text-[#125261]">Starting from</p>
                  <p className="text-xl font-bold text-[#176779]">
                    {lowestPrice.toLocaleString()} {draft.pricing.currency || "THB"}
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="border-t border-[#F1F5F9] pt-4">
            <h4 className="text-sm font-bold text-[#18282A] mb-2">Overview</h4>
            <RichTextContent
              content={draft.description}
              emptyFallback={<p className="text-sm text-[#74818A]">No description provided yet.</p>}
            />
          </div>

          {isAquaThrill && activeAquaBoats.length > 0 && (
            <div className="border-t border-[#F1F5F9] pt-4 space-y-2.5">
              <h4 className="text-sm font-bold text-[#18282A]">Available Boat &amp; Duration Options</h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {activeAquaBoats.map((boat) => {
                  const dur = activeAquaDurations.find((d) => d.id === boat.durationId);
                  const displayPrice =
                    boat.discountedPrice != null &&
                    boat.discountedPrice > 0 &&
                    boat.discountedPrice < boat.sellingPrice
                      ? boat.discountedPrice
                      : boat.sellingPrice;
                  return (
                    <div
                      key={boat.id}
                      className="rounded-xl border border-[#E5EAED] p-3.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#18282A]">
                          {boat.boatModel} ({boat.boatLengthFt} FT)
                        </p>
                        <p className="text-xs text-[#74818A]">
                          {[
                            dur?.label,
                            `Capacity: Up to ${boat.maxPassengers} passengers`,
                            `Max weight: ${boat.maxWeightKg} KG`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[#176779]">
                        {displayPrice.toLocaleString()} {boat.currency || draft.pricing.currency || "THB"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!isAquaThrill && draft.packages.length > 0 && (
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
                        {[
                          pkg.boatSize,
                          packageType === "JETSKI"
                            ? null
                            : formatDurationFromMinutes(pkg.durationMinutes),
                          `Up to ${pkg.maxCapacity} pax`,
                          packageType === "JETSKI" && pkg.maxWeightKg && pkg.maxWeightKg > 0
                            ? `Max ${pkg.maxWeightKg} kg`
                            : null,
                        ]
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

          {draft.itineraryContent.replace(/<[^>]*>/g, "").trim().length > 0 ? (
            <div className="border-t border-[#F1F5F9] pt-4 space-y-2">
              <h4 className="text-sm font-bold text-[#18282A]">Itinerary</h4>
              <RichTextContent content={draft.itineraryContent} />
            </div>
          ) : draft.itinerary.length > 0 ? (
            <div className="border-t border-[#F1F5F9] pt-4 space-y-2">
              <h4 className="text-sm font-bold text-[#18282A]">Itinerary</h4>
              <ol className="space-y-2">
                {draft.itinerary.map((stop, idx) => (
                  <li key={idx} className="text-xs text-[#334155]">
                    <span className="font-semibold text-[#176779]">
                      {stop.time ? `${stop.time} — ` : `• `}
                    </span>
                    <span className="font-semibold text-[#18282A]">{stop.title}</span>
                    {stop.description && (
                      <p className="text-[#74818A] mt-0.5">{stop.description}</p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {draft.importantInfo.length > 0 && (
            <div className="border-t border-[#F1F5F9] pt-4 space-y-2">
              <h4 className="text-sm font-bold text-[#18282A]">Additional Tour Information</h4>
              <ul className="space-y-1 text-xs text-[#334155]">
                {draft.importantInfo.map((note, idx) => (
                  <li key={idx}>• {note}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
