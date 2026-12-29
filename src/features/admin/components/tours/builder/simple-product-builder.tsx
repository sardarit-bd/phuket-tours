"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Save,
  Eye,
  Archive,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  useCreateAdminServiceMutation,
  useGetAdminServiceByIdQuery,
  useGetOrCreateServiceRevisionMutation,
  useSaveServiceRevisionMutation,
  usePublishServiceRevisionMutation,
  useDiscardServiceRevisionMutation,
  useArchiveAdminServiceMutation,
  useRestoreAdminServiceMutation,
} from "../../../api/admin-api";
import type {
  AquaThrillConfig,
  AtvPickupScheduleConfig,
  AtvPricingConfig,
  BuggyPricingConfig,
  BuilderCustomPickupZone,
  BuilderDraftData,
  BuilderOptionItem,
  BuilderPackageType,
  BuilderTimeSlotItem,
  PackageTransferSettings,
  PickupAssignmentExtra,
  ServiceDraftRevision,
  SireyElephantsConfig,
  TourPackagePickupConfig,
  TourPackagePricingConfig,
} from "../../../types/product-builder";
import { TourInfoSection } from "./tour-info-section";
import { ItinerarySection } from "./itinerary-section";
import { JetskiModelsSection } from "./jetski-models-section";
import {
  SireyProgramsSection,
  DEFAULT_SIREY_ELEPHANTS_CONFIG,
} from "./sirey-programs-section";
import {
  AquaThrillBoatsSection,
  DEFAULT_AQUATHRILL_CONFIG,
} from "./aquathrill-boats-section";
import {
  CatamaranConfigSection,
  DEFAULT_CATAMARAN_CONFIG,
} from "./catamaran-config-section";
import { getCatamaranStartingPrice } from "@/features/tours/utils/catamaran-pricing";
import { PricingSection } from "./pricing-section";
import { deriveJetskiDisplayPrice } from "@/lib/pricing";
import { formatDurationFromMinutes } from "@/features/tours/utils/duration-converter";
import {
  PickupTransfersSection,
  DEFAULT_SIREY_PICKUP_SCHEDULE,
  DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG,
} from "./pickup-transfers-section";
import { PhotosMediaSection } from "./photos-media-section";
import { AvailabilitySection } from "./availability-section";
import {
  PreviewPublishSection,
  getPublishValidation,
  type PreviewTargetStep,
} from "./preview-publish-section";

export interface SimpleProductBuilderProps {
  serviceId?: string;
  packageType?: BuilderPackageType;
  initialStep?: string;
  basePath?: string;
  onClose?: () => void;
  onServiceCreated?: (serviceId: string) => void;
  onStepChange?: (step: string) => void;
}

const STEPS = [
  { id: "basic", number: 1, label: "Basic Information" },
  { id: "itinerary", number: 2, label: "Itinerary" },
  { id: "models", number: 3, label: "Jet Ski Models" },
  { id: "pricing", number: 4, label: "Pricing" },
  { id: "pickup", number: 5, label: "Pickup" },
  { id: "photos", number: 6, label: "Photos & Gallery" },
  { id: "availability", number: 7, label: "Availability" },
  { id: "preview", number: 8, label: "Preview & Publish" },
] as const;

type StepId = (typeof STEPS)[number]["id"];

const EMPTY_DRAFT: BuilderDraftData = {
  name: "",
  description: "",
  itineraryContent: "",
  itinerary: [],
  importantInfo: [],
  packages: [],
  pricing: {
    currency: "THB",
    basePrice: 0,
    discountedPrice: null,
    taxRate: 0,
  },
  pickupAssignments: [],
  featuredImage: null,
  images: [],
  imageAlts: {},
  timeSlots: [],
  scheduleDetails: {
    isDaily: true,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    operatingHours: "",
  },
  availability: [],
  metadata: {},
};

function isConflictError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as Record<string, unknown>;
  if (record.status === 409) return true;
  if (record.data && typeof record.data === "object") {
    const data = record.data as Record<string, unknown>;
    if (data.statusCode === 409) return true;
  }
  return false;
}

function hydrateDraftFromRevision(
  revision: ServiceDraftRevision,
  packageType?: BuilderPackageType
): BuilderDraftData {
  const raw = revision.draftData ?? ({} as Partial<BuilderDraftData>);
  const meta = (raw.metadata && typeof raw.metadata === "object"
    ? raw.metadata
    : {}) as Record<string, unknown>;
  const isAquaThrill =
    packageType === "AQUATHRILL" || String(meta.editorType || "").toUpperCase() === "AQUATHRILL";
  const rawAquaCfg = (raw.aquaThrillConfig ?? meta.aquaThrillConfig) as
    | AquaThrillConfig
    | undefined;
  const resolvedAquaThrillConfig: AquaThrillConfig | undefined =
    rawAquaCfg &&
    Array.isArray(rawAquaCfg.durations) &&
    rawAquaCfg.durations.length > 0 &&
    Array.isArray(rawAquaCfg.boats) &&
    rawAquaCfg.boats.length > 0
      ? rawAquaCfg
      : isAquaThrill
        ? structuredClone(DEFAULT_AQUATHRILL_CONFIG)
        : undefined;

  const isCatamaran =
    packageType === "CATAMARAN" || String(meta.editorType || "").toUpperCase() === "CATAMARAN";
  const rawCatamaranCfg = (raw.catamaranConfig ?? meta.catamaranConfig) as
    | BuilderDraftData["catamaranConfig"]
    | undefined;
  const resolvedCatamaranConfig =
    rawCatamaranCfg && Array.isArray(rawCatamaranCfg.programs) && rawCatamaranCfg.programs.length > 0
      ? rawCatamaranCfg
      : isCatamaran
        ? structuredClone(DEFAULT_CATAMARAN_CONFIG)
        : undefined;

  const rawWeights =
    meta.jetskiModelWeights && typeof meta.jetskiModelWeights === "object"
      ? (meta.jetskiModelWeights as Record<string, unknown>)
      : undefined;

  const rawPackages = Array.isArray(raw.packages) ? raw.packages : [];
  const packages: BuilderOptionItem[] = rawPackages.map((p, idx) => {
    const rawWeight =
      p.maxWeightKg !== undefined && p.maxWeightKg !== null
        ? Number(p.maxWeightKg)
        : p.id && rawWeights && rawWeights[p.id] !== undefined
          ? Number(rawWeights[p.id])
          : NaN;
    return {
      id: p.id,
      name: p.name ?? "",
      description: p.description ?? "",
      boatSize: p.boatSize ?? "",
      durationMinutes: Number(p.durationMinutes) || 180,
      minPax: Number(p.minPax) || 1,
      maxCapacity: Number(p.maxCapacity) || 2,
      ...(Number.isFinite(rawWeight) && rawWeight > 0 ? { maxWeightKg: rawWeight } : { maxWeightKg: null }),
      sellingPrice: Number(p.sellingPrice) || 0,
      netPrice: p.netPrice !== undefined && p.netPrice !== null ? Number(p.netPrice) : null,
      netPriceChild:
        (p as { netPriceChild?: number | null }).netPriceChild !== undefined &&
        (p as { netPriceChild?: number | null }).netPriceChild !== null
          ? Number((p as { netPriceChild?: number | null }).netPriceChild)
          : null,
      currency: p.currency || "THB",
      isActive: p.isActive ?? true,
      sortOrder: p.sortOrder ?? idx,
    };
  });

  const rawSlots = Array.isArray(raw.timeSlots) ? raw.timeSlots : [];
  const timeSlots: BuilderTimeSlotItem[] = rawSlots.map((s, idx) => ({
    id: s.id,
    name: s.name ?? "",
    departureTime: s.departureTime ?? "09:00",
    capacity: s.capacity !== undefined && s.capacity !== null ? Number(s.capacity) : null,
    isActive: s.isActive ?? true,
    sortOrder: s.sortOrder ?? idx,
  }));

  const rawSchedule = (raw.scheduleDetails ?? meta.scheduleDetails) as
    | Partial<BuilderDraftData["scheduleDetails"]>
    | undefined;

  const rawImportant: unknown = raw.importantInfo ?? meta.importantInfo;
  const importantInfo: string[] = Array.isArray(rawImportant)
    ? rawImportant.map(String).filter((s) => s.trim().length > 0)
    : typeof rawImportant === "string" && rawImportant.trim()
      ? rawImportant
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  return {
    ...EMPTY_DRAFT,
    name: raw.name ?? "",
    description: raw.description ?? "",
    providerName: raw.providerName ?? "",
    providerId: raw.providerId ?? "",
    itineraryContent:
      typeof raw.itineraryContent === "string"
        ? raw.itineraryContent
        : typeof meta.itineraryContent === "string"
          ? meta.itineraryContent
          : "",
    itinerary: Array.isArray(raw.itinerary)
      ? raw.itinerary
      : Array.isArray(meta.itinerary)
        ? (meta.itinerary as BuilderDraftData["itinerary"])
        : [],
    importantInfo,
    packages,
    pricing: {
      currency: raw.pricing?.currency || "THB",
      basePrice: Number(raw.pricing?.basePrice) || 0,
      discountedPrice:
        raw.pricing?.discountedPrice !== undefined && raw.pricing?.discountedPrice !== null
          ? Number(raw.pricing.discountedPrice)
          : null,
      netPrice:
        raw.pricing?.netPrice !== undefined && raw.pricing?.netPrice !== null
          ? Number(raw.pricing.netPrice)
          : null,
      netPriceChild:
        (raw.pricing as { netPriceChild?: number | null } | undefined)?.netPriceChild !== undefined &&
        (raw.pricing as { netPriceChild?: number | null } | undefined)?.netPriceChild !== null
          ? Number((raw.pricing as { netPriceChild?: number | null }).netPriceChild)
          : null,
      taxRate: Number(raw.pricing?.taxRate) || 0,
    },
    atvPricingConfig: (raw.atvPricingConfig ?? meta.atvPricingConfig) as
      | AtvPricingConfig
      | undefined,
    buggyPricingConfig: (raw.buggyPricingConfig ?? meta.buggyPricingConfig) as
      | BuggyPricingConfig
      | undefined,
    sireyElephantsConfig: (raw.sireyElephantsConfig ?? meta.sireyElephantsConfig) as
      | SireyElephantsConfig
      | undefined,
    aquaThrillConfig: resolvedAquaThrillConfig,
    catamaranConfig: resolvedCatamaranConfig,
    jetskiInsuranceConfig: (raw.jetskiInsuranceConfig ?? meta.jetskiInsuranceConfig) as
      | BuilderDraftData["jetskiInsuranceConfig"]
      | undefined,
    showGlobalTime: Boolean(raw.showGlobalTime ?? meta.showGlobalTime ?? false),
    tourPackagePricing: (raw.tourPackagePricing ?? meta.tourPackagePricing) as
      | TourPackagePricingConfig
      | undefined,
    tourPackagePickup:
      ((raw.tourPackagePickup ?? meta.tourPackagePickup) as TourPackagePickupConfig | undefined) ??
      (packageType === "TOUR_PACKAGE" ||
      String(meta.editorType || "").toUpperCase() === "TOUR_PACKAGE"
        ? structuredClone(DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG)
        : undefined),
    pickupAssignments: Array.isArray(raw.pickupAssignments) ? raw.pickupAssignments : [],
    pickupZones: Array.isArray(raw.pickupZones)
      ? (raw.pickupZones as BuilderCustomPickupZone[]).map((z, idx) => ({
          ...z,
          surchargeAmount: Number(z.surchargeAmount ?? 0),
          privateTransferCharge:
            z.privateTransferCharge !== undefined && z.privateTransferCharge !== null
              ? Number(z.privateTransferCharge)
              : null,
          hasPrivateTransfer: Boolean(z.hasPrivateTransfer),
          transferType:
            z.transferType ??
            (Number(z.surchargeAmount ?? 0) > 0
              ? "PAID"
              : z.hasPrivateTransfer && Number(z.privateTransferCharge ?? 0) > 0
                ? "PRIVATE"
                : "FREE"),
          currency: z.currency || "THB",
          isActive: z.isActive ?? true,
          sortOrder: z.sortOrder ?? idx,
        }))
      : [],
    pickupAssignmentExtras:
      (raw.pickupAssignmentExtras ??
        (meta.pickupAssignmentExtras as Record<string, PickupAssignmentExtra> | undefined)) ??
      {},
    removedGlobalZoneIds: Array.isArray(raw.removedGlobalZoneIds)
      ? (raw.removedGlobalZoneIds as string[])
      : Array.isArray(meta.removedGlobalZoneIds)
        ? (meta.removedGlobalZoneIds as string[])
        : [],
    transferSettings:
      (raw.transferSettings ??
        (meta.transferSettings as PackageTransferSettings | undefined)) ?? {
        allowNoTransferNeeded: false,
        meetingPoint: null,
      },
    atvPickupSchedule: (raw.atvPickupSchedule ?? meta.atvPickupSchedule) as
      | AtvPickupScheduleConfig
      | undefined,
    buggyPickupSchedule: (raw.buggyPickupSchedule ?? meta.buggyPickupSchedule) as
      | AtvPickupScheduleConfig
      | undefined,
    featuredImage:
      raw.featuredImage !== undefined
        ? raw.featuredImage
        : ((meta.featuredImage as string | null | undefined) ?? null),
    images: Array.isArray(raw.images)
      ? raw.images
      : Array.isArray(meta.images)
        ? (meta.images as string[])
        : [],
    imageAlts:
      raw.imageAlts && typeof raw.imageAlts === "object"
        ? raw.imageAlts
        : meta.imageAlts && typeof meta.imageAlts === "object"
          ? (meta.imageAlts as Record<string, string>)
          : {},
    timeSlots,
    scheduleDetails: {
      isDaily: rawSchedule?.isDaily ?? true,
      daysOfWeek: Array.isArray(rawSchedule?.daysOfWeek)
        ? rawSchedule.daysOfWeek
        : [0, 1, 2, 3, 4, 5, 6],
      operatingHours: rawSchedule?.operatingHours ?? "",
      programOperatingHours: Array.isArray(rawSchedule?.programOperatingHours)
        ? rawSchedule.programOperatingHours
        : [],
    },
    availability: Array.isArray(raw.availability) ? raw.availability : [],
    metadata: meta,
  };
}

/**
 * Converts AquaThrill duration + boat options into relational ServicePackage items
 * while preserving existing package UUIDs so repeated saves do not duplicate or corrupt records.
 */
export function syncAquaThrillBoatsToPackages(
  aquaConfig: AquaThrillConfig,
  existingPackages: BuilderOptionItem[] = []
): BuilderOptionItem[] {
  const durationsMap = new Map((aquaConfig.durations || []).map((d) => [d.id, d]));
  const existingByBoatSizeAndDuration = new Map<string, BuilderOptionItem>();
  const existingById = new Map<string, BuilderOptionItem>();

  for (const pkg of existingPackages) {
    if (pkg.id) {
      existingById.set(pkg.id, pkg);
      const key = `${(pkg.boatSize || "").trim().toLowerCase()}__${pkg.durationMinutes}`;
      if (!existingByBoatSizeAndDuration.has(key)) {
        existingByBoatSizeAndDuration.set(key, pkg);
      }
    }
  }

  const isUuid = (id?: string): boolean =>
    Boolean(id && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id));

  return (aquaConfig.boats || []).map((boat, idx) => {
    const dur = durationsMap.get(boat.durationId);
    const durationMinutes = dur?.durationMinutes || 60;
    const boatSizeLabel = `${boat.boatLengthFt} FT`;
    const lookupKey = `${boatSizeLabel.toLowerCase()}__${durationMinutes}`;

    // Preserve existing database UUID if present
    const matchedExisting =
      (boat.id && isUuid(boat.id) ? existingById.get(boat.id) : undefined) ||
      (boat.id && existingById.has(boat.id) ? existingById.get(boat.id) : undefined) ||
      existingByBoatSizeAndDuration.get(lookupKey);

    const stableId = (boat.id && isUuid(boat.id))
      ? boat.id
      : (matchedExisting?.id && isUuid(matchedExisting.id))
        ? matchedExisting.id
        : undefined;

    return {
      ...(stableId ? { id: stableId } : {}),
      name: `${boat.boatModel} (${dur?.label || formatDurationFromMinutes(durationMinutes)})`,
      description: `High performance speedboat charter (${boat.boatLengthFt} FT). Maximum passenger capacity: ${boat.maxPassengers}. Maximum weight: ${boat.maxWeightKg} KG.`,
      boatSize: boatSizeLabel,
      durationMinutes,
      minPax: Math.max(1, boat.minPax || 1),
      maxCapacity: Math.max(1, boat.maxPassengers || 2),
      sellingPrice: Number(boat.sellingPrice) || 0,
      netPrice: boat.netPrice != null ? Number(boat.netPrice) : null,
      currency: boat.currency || aquaConfig.currency || "THB",
      isActive: Boolean(boat.isActive && (dur ? dur.isActive : true)),
      sortOrder: idx,
    };
  });
}

/**
 * Merges edited fields into existing Service.metadata so legacy keys
 * (slug, destination, location, pricingTiers, editorType, etc.) are never lost.
 */
function serializeDraftForApi(
  draft: BuilderDraftData,
  packageType: BuilderPackageType = "JETSKI"
): BuilderDraftData {
  const existingMeta = draft.metadata ?? {};
  const isAqua = packageType === "AQUATHRILL" || existingMeta.editorType === "AQUATHRILL";
  const resolvedAquaConfig =
    draft.aquaThrillConfig ??
    (isAqua ? structuredClone(DEFAULT_AQUATHRILL_CONFIG) : undefined);

  const isCatamaran = packageType === "CATAMARAN" || existingMeta.editorType === "CATAMARAN";
  const resolvedCatamaranConfig =
    draft.catamaranConfig ??
    (isCatamaran ? structuredClone(DEFAULT_CATAMARAN_CONFIG) : undefined);

  const syncedPackages =
    isAqua && resolvedAquaConfig
      ? syncAquaThrillBoatsToPackages(resolvedAquaConfig, draft.packages)
      : draft.packages;

  const isJetski = packageType === "JETSKI";
  const catamaranDerivedBasePrice =
    isCatamaran && resolvedCatamaranConfig
      ? getCatamaranStartingPrice(resolvedCatamaranConfig)
      : null;
  const resolvedPricing = isJetski
    ? {
        ...draft.pricing,
        basePrice: deriveJetskiDisplayPrice(syncedPackages) ?? 0,
        discountedPrice: null,
      }
    : isCatamaran && catamaranDerivedBasePrice !== null
      ? {
          ...draft.pricing,
          basePrice: catamaranDerivedBasePrice,
          discountedPrice: null,
        }
      : draft.pricing;

  const jetskiModelWeights: Record<string, number> = {};
  if (isJetski) {
    for (const pkg of syncedPackages) {
      if (pkg.id && pkg.maxWeightKg != null && Number.isFinite(pkg.maxWeightKg) && pkg.maxWeightKg > 0) {
        jetskiModelWeights[pkg.id] = pkg.maxWeightKg;
      }
    }
  }
  const nextMeta: Record<string, unknown> = { ...existingMeta };
  if (isJetski) {
    if (Object.keys(jetskiModelWeights).length > 0) {
      nextMeta.jetskiModelWeights = jetskiModelWeights;
    } else {
      delete nextMeta.jetskiModelWeights;
    }
  }

  const validCustomPickupZones = Array.isArray(draft.pickupZones)
    ? draft.pickupZones
        .filter((z) => typeof z?.zoneName === "string" && z.zoneName.trim().length > 0)
        .map((z, idx) => ({
          ...z,
          zoneName: z.zoneName.trim(),
          sortOrder: typeof z.sortOrder === "number" ? z.sortOrder : idx,
        }))
    : undefined;

  return {
    ...draft,
    ...(validCustomPickupZones !== undefined ? { pickupZones: validCustomPickupZones } : {}),
    pricing: resolvedPricing,
    packages: syncedPackages,
    ...(resolvedAquaConfig ? { aquaThrillConfig: resolvedAquaConfig } : {}),
    ...(resolvedCatamaranConfig ? { catamaranConfig: resolvedCatamaranConfig } : {}),
    showGlobalTime: Boolean(draft.showGlobalTime),
    pricingType: packageType === "TOUR_PACKAGE" ? "PER_PERSON" : "PER_PACKAGE",
    metadata: {
      ...nextMeta,
      editorType: existingMeta.editorType || packageType,
      ...(draft.atvPricingConfig ? { atvPricingConfig: draft.atvPricingConfig } : {}),
      ...(draft.atvPickupSchedule ? { atvPickupSchedule: draft.atvPickupSchedule } : {}),
      ...(draft.buggyPricingConfig ? { buggyPricingConfig: draft.buggyPricingConfig } : {}),
      ...(draft.buggyPickupSchedule ? { buggyPickupSchedule: draft.buggyPickupSchedule } : {}),
      ...(draft.sireyElephantsConfig ? { sireyElephantsConfig: draft.sireyElephantsConfig } : {}),
      ...(resolvedAquaConfig ? { aquaThrillConfig: resolvedAquaConfig } : {}),
      ...(resolvedCatamaranConfig ? { catamaranConfig: resolvedCatamaranConfig } : {}),
      ...(draft.jetskiInsuranceConfig ? { jetskiInsuranceConfig: draft.jetskiInsuranceConfig } : {}),
      showGlobalTime: Boolean(draft.showGlobalTime),
      ...(draft.tourPackagePricing ? { tourPackagePricing: draft.tourPackagePricing } : {}),
      ...(draft.tourPackagePickup
        ? { tourPackagePickup: draft.tourPackagePickup }
        : packageType === "TOUR_PACKAGE"
          ? { tourPackagePickup: structuredClone(DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG) }
          : {}),
      itineraryContent: draft.itineraryContent,
      featuredImage: draft.featuredImage ?? null,
      images: draft.images,
      imageAlts: draft.imageAlts,
      scheduleDetails: draft.scheduleDetails,
      ...(draft.pickupAssignmentExtras
        ? { pickupAssignmentExtras: draft.pickupAssignmentExtras }
        : {}),
      ...(draft.removedGlobalZoneIds && draft.removedGlobalZoneIds.length > 0
        ? { removedGlobalZoneIds: draft.removedGlobalZoneIds }
        : { removedGlobalZoneIds: [] }),
      ...(draft.transferSettings
        ? { transferSettings: draft.transferSettings }
        : {}),
    },
  } as BuilderDraftData;
}

export function SimpleProductBuilder({
  serviceId: initialServiceId,
  packageType = "JETSKI",
  initialStep,
  basePath = "/dashboard/admin/tours",
  onClose,
  onServiceCreated,
  onStepChange,
}: SimpleProductBuilderProps) {
  const validInitialStep: StepId = STEPS.some((s) => s.id === initialStep)
    ? (initialStep as StepId)
    : "basic";
  const [activeStep, setActiveStepState] = React.useState<StepId>(validInitialStep);
  const setActiveStep = React.useCallback(
    (next: StepId) => {
      setActiveStepState(next);
      onStepChange?.(next);
    },
    [onStepChange]
  );
  const [serviceId, setServiceId] = React.useState<string | undefined>(initialServiceId);
  const [revisionId, setRevisionId] = React.useState<string | undefined>(undefined);
  const [revisionVersion, setRevisionVersion] = React.useState<number>(1);
  const [baseServiceVersion, setBaseServiceVersion] = React.useState<number>(1);
  const [draft, setDraft] = React.useState<BuilderDraftData>(() =>
    !initialServiceId && packageType === "SIREY_ELEPHANTS"
      ? {
          ...EMPTY_DRAFT,
          sireyElephantsConfig: DEFAULT_SIREY_ELEPHANTS_CONFIG,
          atvPickupSchedule: DEFAULT_SIREY_PICKUP_SCHEDULE,
        }
      : !initialServiceId && packageType === "AQUATHRILL"
        ? {
            ...EMPTY_DRAFT,
            aquaThrillConfig: DEFAULT_AQUATHRILL_CONFIG,
            pricing: {
              ...EMPTY_DRAFT.pricing,
              taxRate: 7,
            },
          }
        : !initialServiceId && packageType === "CATAMARAN"
          ? {
              ...EMPTY_DRAFT,
              catamaranConfig: structuredClone(DEFAULT_CATAMARAN_CONFIG),
              pricing: {
                ...EMPTY_DRAFT.pricing,
                taxRate: 7,
              },
            }
        : !initialServiceId && packageType === "TOUR_PACKAGE"
          ? {
              ...EMPTY_DRAFT,
              tourPackagePickup: structuredClone(DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG),
            }
          : !initialServiceId && packageType === "ATV"
            ? {
                ...EMPTY_DRAFT,
                packages: [
                  {
                    name: "ATV",
                    boatSize: "200 cc ATV",
                    description: "",
                    durationMinutes: 60,
                    minPax: 1,
                    maxCapacity: 2,
                    sellingPrice: 1800,
                    netPrice: null,
                    currency: "THB",
                    isActive: true,
                    sortOrder: 0,
                  },
                ],
                pricing: {
                  ...EMPTY_DRAFT.pricing,
                  basePrice: 1200,
                },
                atvPricingConfig: {
                  atvCharterPrice: 1800,
                  adultPrice: 1300,
                  childPrice: 1100,
                  durationOptions: [
                    {
                      id: "atv-duration-30m",
                      durationValue: 30,
                      durationUnit: "MINUTES",
                      label: "30 Minutes",
                      driverPrice: 1200,
                      passengerPrice: 900,
                      routeDescription: "Sea View + Jungle",
                      isActive: true,
                    },
                    {
                      id: "atv-duration-60m",
                      durationValue: 60,
                      durationUnit: "MINUTES",
                      label: "60 Minutes",
                      driverPrice: 1800,
                      passengerPrice: 1300,
                      routeDescription: "Big Buddha + Sea View + Jungle",
                      isActive: true,
                    },
                    {
                      id: "atv-duration-90m",
                      durationValue: 1.5,
                      durationUnit: "HOURS",
                      label: "1.5 Hours",
                      driverPrice: 2200,
                      passengerPrice: 1600,
                      routeDescription: "Big Buddha + Sea View + Jungle",
                      isActive: true,
                    },
                    {
                      id: "atv-duration-120m",
                      durationValue: 2,
                      durationUnit: "HOURS",
                      label: "2 Hours",
                      driverPrice: 2500,
                      passengerPrice: 2200,
                      routeDescription: "Big Buddha + Sea View + Jungle",
                      isActive: true,
                    },
                  ],
                },
              }
            : EMPTY_DRAFT
  );
  const effectivePackageType: BuilderPackageType =
    packageType === "TOUR_PACKAGE" || draft.metadata?.editorType === "TOUR_PACKAGE"
      ? "TOUR_PACKAGE"
      : packageType === "AQUATHRILL" || draft.metadata?.editorType === "AQUATHRILL"
        ? "AQUATHRILL"
        : packageType === "CATAMARAN" || draft.metadata?.editorType === "CATAMARAN"
          ? "CATAMARAN"
          : packageType === "SIREY_ELEPHANTS" || draft.metadata?.editorType === "SIREY_ELEPHANTS"
            ? "SIREY_ELEPHANTS"
            : packageType === "BUGGY" || draft.metadata?.editorType === "BUGGY"
              ? "BUGGY"
              : packageType === "ATV" || draft.metadata?.editorType === "ATV"
                ? "ATV"
                : "JETSKI";
  const [isDirty, setIsDirty] = React.useState(false);
  const [saveState, setSaveState] = React.useState<
    "idle" | "saving" | "saved" | "error" | "conflict"
  >("idle");
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [showPickupValidation, setShowPickupValidation] = React.useState(false);
  const [isPublishConfirmOpen, setIsPublishConfirmOpen] = React.useState(false);
  const [isArchiveConfirmOpen, setIsArchiveConfirmOpen] = React.useState(false);
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = React.useState(false);
  const [isInitialLoading, setIsInitialLoading] = React.useState<boolean>(
    Boolean(initialServiceId)
  );
  const [isArchived, setIsArchived] = React.useState(false);

  const { data: serviceResponse, refetch: refetchService } = useGetAdminServiceByIdQuery(
    serviceId ?? "",
    { skip: !serviceId }
  );

  const [createService] = useCreateAdminServiceMutation();
  const [getOrCreateRevision] = useGetOrCreateServiceRevisionMutation();
  const [saveRevision, { isLoading: isSavingRevision }] = useSaveServiceRevisionMutation();
  const [publishRevision, { isLoading: isPublishing }] = usePublishServiceRevisionMutation();
  const [discardRevision, { isLoading: isDiscarding }] = useDiscardServiceRevisionMutation();
  const [archiveService, { isLoading: isArchiving }] = useArchiveAdminServiceMutation();
  const [restoreService, { isLoading: isRestoring }] = useRestoreAdminServiceMutation();

  const loadRevisionForService = React.useCallback(
    async (targetServiceId: string) => {
      try {
        setErrorMessage(null);
        const res = await getOrCreateRevision(targetServiceId).unwrap();
        if (res?.data) {
          setRevisionId(res.data.id);
          setRevisionVersion(res.data.version);
          setBaseServiceVersion(res.data.baseServiceVersion);
          setDraft(hydrateDraftFromRevision(res.data, packageType));
          setIsDirty(false);
          setSaveState("saved");
        }
      } catch (err: any) {
        const msg =
          err?.data?.message ||
          err?.message ||
          "Failed to load draft revision for this package.";
        setErrorMessage(msg);
      } finally {
        setIsInitialLoading(false);
      }
    },
    [getOrCreateRevision]
  );

  const loadedServiceIdRef = React.useRef<string | undefined>(undefined);
  const draftMutationSeqRef = React.useRef<number>(0);
  const isSavingRef = React.useRef<boolean>(false);
  const isPublishingRef = React.useRef<boolean>(false);
  const inFlightSavePromiseRef = React.useRef<Promise<unknown> | null>(null);

  React.useEffect(() => {
    if (initialServiceId && loadedServiceIdRef.current !== initialServiceId) {
      loadedServiceIdRef.current = initialServiceId;
      void loadRevisionForService(initialServiceId);
    }
  }, [initialServiceId, loadRevisionForService]);

  React.useEffect(() => {
    const svc = serviceResponse?.data as { archivedAt?: string | null } | undefined;
    if (svc) {
      setIsArchived(Boolean(svc.archivedAt));
    }
  }, [serviceResponse]);

  const updateDraft = React.useCallback((updates: Partial<BuilderDraftData>) => {
    draftMutationSeqRef.current += 1;
    setDraft((prev) => ({ ...prev, ...updates }));
    setIsDirty(true);
    setStatusMessage(null);
  }, []);

  const persistDraft = React.useCallback(
    async (
      currentDraft: BuilderDraftData
    ): Promise<{ serviceId: string; revisionId: string; version: number } | null> => {
      if (saveState === "conflict") return null;
      if (isSavingRef.current && inFlightSavePromiseRef.current) {
        await inFlightSavePromiseRef.current;
      }
      if (isSavingRef.current) return null;

      isSavingRef.current = true;
      const saveSeq = draftMutationSeqRef.current;
      setSaveState("saving");
      setErrorMessage(null);

      const runSave = async () => {

      try {
        let activeServiceId = serviceId;
        let activeRevisionId = revisionId;
        let activeVersion = revisionVersion;
        let activeBaseServiceVersion = baseServiceVersion;

        if (!activeServiceId) {
          const created = await createService({
            name: currentDraft.name.trim() || "Untitled Draft Package",
            description: currentDraft.description || "Draft package description",
            type: "TOUR",
            status: "DRAFT",
            pricingType: "PER_PACKAGE",
            providerName: currentDraft.providerName?.trim() || undefined,
            providerId: currentDraft.providerId?.trim() || undefined,
            metadata: {
              editorType: effectivePackageType,
              ...(currentDraft.metadata?.groupSize
                ? { groupSize: currentDraft.metadata.groupSize }
                : {}),
            },
          }).unwrap();
          activeServiceId = created.data.id;
          // Mark this newly created serviceId as already loaded so updating the URL
          // via onServiceCreated does not trigger loadRevisionForService and overwrite
          // the in-memory draft with an empty initial revision before saveRevision runs.
          loadedServiceIdRef.current = activeServiceId;
          setServiceId(activeServiceId);
          onServiceCreated?.(activeServiceId);

          const rev = await getOrCreateRevision(activeServiceId).unwrap();
          activeRevisionId = rev.data.id;
          activeVersion = rev.data.version;
          activeBaseServiceVersion = rev.data.baseServiceVersion;
          setRevisionId(activeRevisionId);
          setRevisionVersion(activeVersion);
          setBaseServiceVersion(activeBaseServiceVersion);
        } else if (!activeRevisionId) {
          const rev = await getOrCreateRevision(activeServiceId).unwrap();
          activeRevisionId = rev.data.id;
          activeVersion = rev.data.version;
          activeBaseServiceVersion = rev.data.baseServiceVersion;
          setRevisionId(activeRevisionId);
          setRevisionVersion(activeVersion);
          setBaseServiceVersion(activeBaseServiceVersion);
        }

        const saved = await saveRevision({
          serviceId: activeServiceId,
          revisionId: activeRevisionId,
          draftData: serializeDraftForApi(currentDraft, effectivePackageType),
          expectedVersion: activeVersion,
        }).unwrap();

        setRevisionVersion(saved.data.version);
        // Only clear isDirty if no newer in-memory edits occurred while this save was in flight
        if (draftMutationSeqRef.current === saveSeq) {
          setIsDirty(false);
          setSaveState("saved");
        } else {
          setSaveState("idle");
        }
        return {
          serviceId: activeServiceId,
          revisionId: activeRevisionId,
          version: saved.data.version,
          baseServiceVersion: saved.data.baseServiceVersion ?? activeBaseServiceVersion,
        };
      } catch (err) {
        if (isConflictError(err)) {
          setSaveState("conflict");
          setErrorMessage(
            "Conflict detected: another editor updated this package. Autosave has been paused to prevent overwriting their changes."
          );
        } else {
          setSaveState("error");
          const apiMsg =
            (err as { data?: { message?: string }; message?: string })?.data?.message ||
            (err as { message?: string })?.message;
          setErrorMessage(apiMsg || "Could not save draft. Please try again.");
        }
        return null;
      } finally {
        isSavingRef.current = false;
        inFlightSavePromiseRef.current = null;
      }
      };

      const promise = runSave();
      inFlightSavePromiseRef.current = promise;
      return promise;
    },
    [
      saveState,
      serviceId,
      revisionId,
      revisionVersion,
      createService,
      getOrCreateRevision,
      saveRevision,
    ]
  );

  // Debounced autosave
  React.useEffect(() => {
    if (!isDirty || !serviceId || !revisionId || saveState === "conflict") return;
    const timer = setTimeout(() => {
      void persistDraft(draft);
    }, 1200);
    return () => clearTimeout(timer);
  }, [draft, isDirty, serviceId, revisionId, saveState, persistDraft]);

  const handleReloadLatest = async () => {
    if (!serviceId) return;
    setSaveState("idle");
    setErrorMessage(null);
    await refetchService();
    await loadRevisionForService(serviceId);
    setStatusMessage("Reloaded the latest version.");
  };

  const handleConfirmPublish = async () => {
    if (saveState === "conflict" || isPublishingRef.current) return;

    const { requiredErrors } = getPublishValidation(draft, effectivePackageType);
    if (requiredErrors.length > 0) {
      setIsPublishConfirmOpen(false);
      setStatusMessage(null);
      setErrorMessage(
        `Cannot publish yet: ${requiredErrors.map((e) => `${e.label} (${e.status})`).join(", ")}.`
      );
      return;
    }

    isPublishingRef.current = true;
    try {
      setErrorMessage(null);
      setStatusMessage(null);
      let activeServiceId = serviceId;
      let activeRevisionId = revisionId;
      let activeVersion = revisionVersion;
      let activeBaseServiceVersion = baseServiceVersion;

      // Always await any in-flight autosave or manual save before publishing
      // so we never publish with a stale revision version.
      if (inFlightSavePromiseRef.current) {
        const inFlightResult = (await inFlightSavePromiseRef.current) as {
          serviceId: string;
          revisionId: string;
          version: number;
          baseServiceVersion?: number;
        } | null;
        if (inFlightResult) {
          activeServiceId = inFlightResult.serviceId;
          activeRevisionId = inFlightResult.revisionId;
          activeVersion = inFlightResult.version;
          if (typeof inFlightResult.baseServiceVersion === "number") {
            activeBaseServiceVersion = inFlightResult.baseServiceVersion;
          }
        }
      }

      if (!activeServiceId || !activeRevisionId || isDirty) {
        const persisted = await persistDraft(draft);
        if (!persisted) return;
        activeServiceId = persisted.serviceId;
        activeRevisionId = persisted.revisionId;
        activeVersion = persisted.version;
        if ("baseServiceVersion" in persisted && typeof persisted.baseServiceVersion === "number") {
          activeBaseServiceVersion = persisted.baseServiceVersion;
        }
      }

      if (!activeServiceId || !activeRevisionId) return;

      await publishRevision({
        serviceId: activeServiceId,
        revisionId: activeRevisionId,
        expectedVersion: activeVersion,
        expectedServiceVersion: activeBaseServiceVersion,
      }).unwrap();

      setIsPublishConfirmOpen(false);
      setRevisionId(undefined);
      setStatusMessage("Package published successfully.");
      if (onClose) {
        onClose();
      } else {
        await refetchService();
        await loadRevisionForService(activeServiceId);
      }
    } catch (err: unknown) {
      if (isConflictError(err)) {
        setIsPublishConfirmOpen(false);
        setSaveState("conflict");
        setErrorMessage(
          "Conflict detected while publishing: the live package was updated by another user. Reload the latest version before publishing."
        );
      } else {
        const apiMsg =
          (err as { data?: { message?: string }; message?: string })?.data?.message ||
          (err as { message?: string })?.message;
        setErrorMessage(
          apiMsg || "Failed to publish package. Please check required fields and try again."
        );
      }
    } finally {
      isPublishingRef.current = false;
    }
  };

  const handleArchive = async () => {
    if (!serviceId) return;
    try {
      await archiveService(serviceId).unwrap();
      setIsArchived(true);
      setIsArchiveConfirmOpen(false);
      setStatusMessage("Package archived.");
    } catch {
      setErrorMessage("Failed to archive package.");
    }
  };

  const handleRestore = async () => {
    if (!serviceId) return;
    try {
      await restoreService(serviceId).unwrap();
      setIsArchived(false);
      setStatusMessage("Package restored.");
    } catch {
      setErrorMessage("Failed to restore package.");
    }
  };

  const handleDiscardDraft = async () => {
    if (!serviceId || !revisionId) return;
    try {
      await discardRevision({ serviceId, revisionId }).unwrap();
      setIsDiscardConfirmOpen(false);
      setStatusMessage("Draft changes discarded. Loaded latest live package.");
      await loadRevisionForService(serviceId);
    } catch {
      setErrorMessage("Failed to discard draft revision.");
    }
  };

  const visibleSteps = React.useMemo(
    () =>
      effectivePackageType === "ATV"
        ? STEPS.filter((s) => s.id !== "models")
        : effectivePackageType === "CATAMARAN"
          ? STEPS.filter((s) => s.id !== "pricing" && s.id !== "pickup")
          : [...STEPS],
    [effectivePackageType]
  );

  React.useEffect(() => {
    if (effectivePackageType === "ATV" && activeStep === "models") {
      setActiveStep("pricing");
    } else if (
      effectivePackageType === "CATAMARAN" &&
      (activeStep === "pricing" || activeStep === "pickup")
    ) {
      setActiveStep("models");
    }
  }, [effectivePackageType, activeStep, setActiveStep]);

  const activeStepIndex = Math.max(
    0,
    visibleSteps.findIndex((s) => s.id === activeStep)
  );
  const liveStatus = (serviceResponse?.data as { status?: string } | undefined)?.status;
  const publishValidation = React.useMemo(
    () => getPublishValidation(draft, effectivePackageType),
    [draft, effectivePackageType]
  );
  const hasBlockingPublishErrors = publishValidation.requiredErrors.length > 0;

  const handleManualSave = () => {
    const incompleteCustomIndexes = (draft.pickupZones ?? [])
      .map((z, idx) => (!z.zoneName || !z.zoneName.trim() ? idx + 1 : null))
      .filter((n): n is number => n !== null);
    if (incompleteCustomIndexes.length > 0) {
      setShowPickupValidation(true);
      setActiveStep("pickup");
      return;
    }
    setShowPickupValidation(false);
    void persistDraft(draft);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-white rounded-2xl border border-[#E5EAED]" data-testid="simple-product-builder">
      {/* Top Header Bar */}
      <header className="sticky top-16 z-20 border-b border-[#E5EAED] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 px-3 py-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              {onClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  data-testid="back-to-tours-button"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-[#74818A] hover:bg-[#F8FAFC] hover:text-[#176779] cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Tours</span>
                </button>
              ) : (
                <Link
                  href={basePath}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-[#74818A] hover:bg-[#F8FAFC] hover:text-[#176779]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Tours</span>
                </Link>
              )}
              <span className="text-[#CBD5E1] shrink-0">/</span>
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-[#18282A] truncate">
                  {serviceId ? "Edit Package" : "Create Package"}
                </h1>
                {isArchived ? (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 shrink-0">
                    Archived
                  </span>
                ) : liveStatus ? (
                  <span className="rounded-full bg-[#E8F6F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#176779] shrink-0">
                    {liveStatus}
                  </span>
                ) : null}
                <span
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center"
                  data-testid="save-status-indicator"
                  title={
                    saveState === "saving"
                      ? "Saving draft"
                      : saveState === "error" || saveState === "conflict"
                        ? "Save failed"
                        : saveState === "saved" && !isDirty
                          ? "All changes saved"
                          : undefined
                  }
                  aria-label={
                    saveState === "saving"
                      ? "Saving draft"
                      : saveState === "error" || saveState === "conflict"
                        ? "Save failed"
                        : saveState === "saved" && !isDirty
                          ? "All changes saved"
                          : undefined
                  }
                >
                  {saveState === "saving" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#176779]" aria-hidden="true" />
                  ) : saveState === "error" || saveState === "conflict" ? (
                    <AlertTriangle className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                  ) : saveState === "saved" && !isDirty ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  ) : null}
                </span>
              </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            {serviceId && revisionId && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDiscardConfirmOpen(true)}
                disabled={isDiscarding}
                data-testid="discard-draft-button"
                className="inline-flex items-center gap-1.5 rounded-xl border-[#E5EAED] px-3 py-2 text-xs font-semibold text-[#74818A] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Discard</span>
              </Button>
            )}
            {serviceId && !isArchived && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsArchiveConfirmOpen(true)}
                data-testid="archive-product-button"
                className="inline-flex items-center gap-1.5 rounded-xl border-[#E5EAED] px-3 py-2 text-xs font-semibold text-[#74818A] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <Archive className="h-3.5 w-3.5" />
                <span>Archive</span>
              </Button>
            )}
            {serviceId && isArchived && (
              <Button
                type="button"
                variant="outline"
                onClick={handleRestore}
                disabled={isRestoring}
                data-testid="restore-product-button"
                className="inline-flex items-center gap-1.5 rounded-xl border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{isRestoring ? "Restoring..." : "Restore"}</span>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={handleManualSave}
              disabled={isSavingRevision || saveState === "conflict"}
              data-testid="manual-save-button"
              className="inline-flex items-center gap-1.5 rounded-xl border-[#E5EAED] px-3.5 py-2 text-xs font-semibold text-[#176779] hover:bg-[#E8F6F8] cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Draft</span>
            </Button>
            <Button
              type="button"
              onClick={() => setActiveStep("preview")}
              disabled={saveState === "conflict"}
              data-testid="preview-publish-button"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview &amp; Publish</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Layout: Left Sidebar Steps + Focused Content */}
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        {/* Alerts */}
        {saveState === "conflict" && (
          <div
            data-testid="conflict-warning-banner"
            className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5 text-xs text-red-900">
              <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Version Conflict Detected (409)</p>
                <p className="mt-0.5">{errorMessage}</p>
              </div>
            </div>
            <Button
              type="button"
              onClick={() => void handleReloadLatest()}
              data-testid="reload-latest-button"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reload Latest Version</span>
            </Button>
          </div>
        )}

        {errorMessage && saveState !== "conflict" && (
          <div
            role="alert"
            data-testid="save-error-toast"
            className="fixed bottom-5 right-5 z-50 flex max-w-md items-start gap-2.5 rounded-xl border border-red-200 bg-white px-4 py-3 text-xs font-medium text-red-800 shadow-lg"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span className="flex-1 leading-relaxed">{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Dismiss error"
              className="shrink-0 rounded-md p-0.5 text-red-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {statusMessage && (
          <div
            data-testid="builder-status-message"
            className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
          >
            {statusMessage}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left-Side 8-Step Navigation (Sticky on Desktop) */}
          <aside className="lg:col-span-3 lg:sticky lg:top-36 lg:self-start">
            <nav
              aria-label="Package Creator Steps"
              className="flex gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible"
            >
              {visibleSteps.map((step, idx) => {
                const isActive = activeStep === step.id;
                const hasError =
                  step.id !== "preview" &&
                  publishValidation.invalidSteps.has(step.id as PreviewTargetStep);
                return (
                  <button
                    key={step.id}
                    type="button"
                    data-testid={`tab-${step.id}`}
                    aria-current={isActive ? "step" : undefined}
                    onClick={() => setActiveStep(step.id)}
                    className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#E8F6F8] text-[#125261] font-semibold"
                        : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#18282A]"
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isActive
                            ? "bg-[#176779] text-white"
                            : "bg-[#F1F5F9] text-[#74818A]"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="truncate">
                        {step.id === "models" && effectivePackageType === "ATV"
                          ? "ATV Configuration"
                          : step.id === "models" && effectivePackageType === "BUGGY"
                            ? "Buggy Configuration"
                            : step.id === "models" && effectivePackageType === "SIREY_ELEPHANTS"
                              ? "Elephant Programs"
                              : step.id === "models" && effectivePackageType === "AQUATHRILL"
                                ? "Boat & Duration Options"
                                : step.id === "models" && effectivePackageType === "TOUR_PACKAGE"
                                  ? "Tour Options"
                                  : step.id === "models" && effectivePackageType === "CATAMARAN"
                                    ? "Catamaran Configuration"
                                    : step.label}
                      </span>
                    </span>
                    {hasError && (
                      <span
                        title="Missing required fields"
                        className="h-2 w-2 shrink-0 rounded-full bg-red-500"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Focused Active Step Content */}
          <main className="min-w-0 lg:col-span-9 space-y-6">
            {isInitialLoading ? (
              <div
                data-testid="builder-loading-state"
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#E5EAED] bg-white py-16 text-xs text-[#74818A]"
              >
                <Loader2 className="h-5 w-5 animate-spin text-[#176779]" />
                <span>Loading package draft...</span>
              </div>
            ) : (
              <>
                {activeStep === "basic" && (
                  <TourInfoSection
                    data={draft}
                    packageType={effectivePackageType}
                    onChange={updateDraft}
                  />
                )}
                {activeStep === "itinerary" && (
                  <ItinerarySection
                    value={draft.itineraryContent}
                    onChange={(itineraryContent) => updateDraft({ itineraryContent })}
                  />
                )}
                {activeStep === "models" && effectivePackageType !== "ATV" && (
                  effectivePackageType === "SIREY_ELEPHANTS" ? (
                    <SireyProgramsSection
                      config={draft.sireyElephantsConfig}
                      onChange={(sireyElephantsConfig) => updateDraft({ sireyElephantsConfig })}
                    />
                  ) : effectivePackageType === "AQUATHRILL" ? (
                    <AquaThrillBoatsSection
                      config={draft.aquaThrillConfig}
                      onChange={(aquaThrillConfig) => updateDraft({ aquaThrillConfig })}
                    />
                  ) : effectivePackageType === "CATAMARAN" ? (
                    <CatamaranConfigSection
                      config={draft.catamaranConfig}
                      onChange={(catamaranConfig) => updateDraft({ catamaranConfig })}
                    />
                  ) : (
                    <JetskiModelsSection
                      packages={draft.packages}
                      defaultCurrency={draft.pricing.currency}
                      packageType={effectivePackageType}
                      insuranceConfig={draft.jetskiInsuranceConfig}
                      onChangeInsuranceConfig={(jetskiInsuranceConfig) =>
                        updateDraft({ jetskiInsuranceConfig })
                      }
                      onChange={(packages) => updateDraft({ packages })}
                    />
                  )
                )}
                {activeStep === "pricing" && effectivePackageType !== "CATAMARAN" && (
                  <PricingSection
                    pricing={draft.pricing}
                    packages={draft.packages}
                    packageType={effectivePackageType}
                    atvPricingConfig={draft.atvPricingConfig}
                    buggyPricingConfig={draft.buggyPricingConfig}
                    sireyElephantsConfig={draft.sireyElephantsConfig}
                    aquaThrillConfig={draft.aquaThrillConfig}
                    tourPackagePricing={draft.tourPackagePricing}
                    onChangePricing={(patch) =>
                      updateDraft({ pricing: { ...draft.pricing, ...patch } })
                    }
                    onChangeAtvPricing={(patch) => {
                      const nextAtv = {
                        atvCharterPrice: 0,
                        adultPrice: 0,
                        childPrice: 0,
                        ...(draft.atvPricingConfig ?? {}),
                        ...patch,
                      };
                      const activeDriverPrices = (nextAtv.durationOptions || [])
                        .filter((o) => o.isActive)
                        .map((o) => Number(o.driverPrice))
                        .filter((p) => Number.isFinite(p) && p > 0);
                      updateDraft({
                        atvPricingConfig: nextAtv,
                        ...(activeDriverPrices.length > 0
                          ? {
                              pricing: {
                                ...draft.pricing,
                                basePrice: Math.min(...activeDriverPrices),
                              },
                            }
                          : {}),
                      });
                    }}
                    onChangeBuggyPricing={(patch) => {
                      const nextBuggy = {
                        riderPrice: 0,
                        adultPassengerPrice: 0,
                        childPassengerPrice: 0,
                        ...(draft.buggyPricingConfig ?? {}),
                        ...patch,
                      };
                      const activeDriverPrices = (nextBuggy.durationOptions || [])
                        .filter((o) => o.isActive)
                        .map((o) => Number(o.driverPrice))
                        .filter((p) => Number.isFinite(p) && p > 0);
                      const fallbackLegacyPrice =
                        activeDriverPrices.length === 0 && Number(nextBuggy.riderPrice) > 0
                          ? Number(nextBuggy.riderPrice)
                          : null;
                      const syncedBasePrice =
                        activeDriverPrices.length > 0
                          ? Math.min(...activeDriverPrices)
                          : fallbackLegacyPrice;
                      updateDraft({
                        buggyPricingConfig: nextBuggy,
                        ...(syncedBasePrice !== null
                          ? {
                              pricing: {
                                ...draft.pricing,
                                basePrice: syncedBasePrice,
                              },
                            }
                          : {}),
                      });
                    }}
                    onChangeSireyConfig={(sireyElephantsConfig) =>
                      updateDraft({ sireyElephantsConfig })
                    }
                    onChangeAquaThrillConfig={(aquaThrillConfig) =>
                      updateDraft({ aquaThrillConfig })
                    }
                    onChangeTourPackagePricing={(tourPackagePricing) =>
                      updateDraft({
                        tourPackagePricing,
                        pricing: {
                          ...draft.pricing,
                          basePrice: tourPackagePricing.adultPrice,
                          discountedPrice: tourPackagePricing.discountedPrice ?? null,
                        },
                      })
                    }
                  />
                )}
                {activeStep === "pickup" && effectivePackageType !== "CATAMARAN" && (
                  <PickupTransfersSection
                    assignments={draft.pickupAssignments}
                    customPickupZones={draft.pickupZones ?? []}
                    pickupAssignmentExtras={draft.pickupAssignmentExtras ?? {}}
                    removedGlobalZoneIds={draft.removedGlobalZoneIds ?? []}
                    transferSettings={
                      draft.transferSettings ?? {
                        allowNoTransferNeeded: false,
                        meetingPoint: null,
                      }
                    }
                    timeSlots={draft.timeSlots}
                    packageType={effectivePackageType}
                    aquaThrillConfig={draft.aquaThrillConfig}
                    tourPackagePickup={draft.tourPackagePickup}
                    showGlobalTime={Boolean(draft.showGlobalTime)}
                    onChangeShowGlobalTime={(showGlobalTime) =>
                      updateDraft({ showGlobalTime })
                    }
                    onChangeAquaThrillConfig={(aquaThrillConfig) =>
                      updateDraft({ aquaThrillConfig })
                    }
                    onChangeTourPackagePickup={(tourPackagePickup) =>
                      updateDraft({ tourPackagePickup })
                    }
                    atvPickupSchedule={
                      effectivePackageType === "BUGGY"
                        ? draft.buggyPickupSchedule
                        : draft.atvPickupSchedule
                    }
                    onChange={(pickupAssignments) => updateDraft({ pickupAssignments })}
                    onChangeCustomPickupZones={(pickupZones) => {
                      updateDraft({ pickupZones });
                      if (
                        showPickupValidation &&
                        pickupZones.every((z) => z.zoneName.trim().length > 0)
                      ) {
                        setShowPickupValidation(false);
                      }
                    }}
                    showValidationErrors={showPickupValidation}
                    onChangePickupAssignmentExtras={(pickupAssignmentExtras) =>
                      updateDraft({ pickupAssignmentExtras })
                    }
                    onChangeRemovedGlobalZoneIds={(removedGlobalZoneIds) =>
                      updateDraft({ removedGlobalZoneIds })
                    }
                    onChangeTransferSettings={(transferSettings) =>
                      updateDraft({ transferSettings })
                    }
                    onChangeTimeSlots={(timeSlots) => updateDraft({ timeSlots })}
                    onChangeAtvPickupSchedule={(schedule) =>
                      updateDraft(
                        effectivePackageType === "BUGGY"
                          ? { buggyPickupSchedule: schedule }
                          : { atvPickupSchedule: schedule }
                      )
                    }
                  />
                )}
                {activeStep === "photos" && (
                  <PhotosMediaSection
                    featuredImage={draft.featuredImage}
                    images={draft.images}
                    imageAlts={draft.imageAlts}
                    onChange={(updates) => updateDraft(updates)}
                  />
                )}
                {activeStep === "availability" && (
                  <AvailabilitySection
                    timeSlots={draft.timeSlots}
                    scheduleDetails={draft.scheduleDetails}
                    availability={draft.availability}
                    packageType={effectivePackageType}
                    sireyPrograms={draft.sireyElephantsConfig?.programs}
                    onChangeSireyPrograms={(programs) =>
                      updateDraft({
                        sireyElephantsConfig: {
                          ...(draft.sireyElephantsConfig ?? { programs: [] }),
                          programs,
                        },
                      })
                    }
                    onChangeTimeSlots={(timeSlots) => updateDraft({ timeSlots })}
                    onChangeScheduleDetails={(scheduleDetails) =>
                      updateDraft({ scheduleDetails })
                    }
                    onChangeAvailability={(availability) => updateDraft({ availability })}
                  />
                )}
                {activeStep === "preview" && (
                  <PreviewPublishSection
                    draft={draft}
                    packageType={effectivePackageType}
                    isPublishing={isPublishing}
                    hasConflict={saveState === "conflict"}
                    onOpenConfirmPublish={() => setIsPublishConfirmOpen(true)}
                    onNavigateToStep={(step) => setActiveStep(step)}
                  />
                )}

                {/* Bottom Step Navigation */}
                <div className="flex items-center justify-between border-t border-[#F1F5F9] pt-5">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={activeStepIndex <= 0}
                    onClick={() => setActiveStep(visibleSteps[activeStepIndex - 1].id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border-[#E5EAED] px-4 py-2 text-xs font-semibold text-[#475569] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </Button>

                  <span className="text-xs font-medium text-[#74818A]">
                    Step {activeStepIndex + 1} of {visibleSteps.length}
                  </span>

                  {activeStepIndex < visibleSteps.length - 1 ? (
                    <Button
                      type="button"
                      onClick={() => setActiveStep(visibleSteps[activeStepIndex + 1].id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
                    >
                      <span>Next</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => setIsPublishConfirmOpen(true)}
                      disabled={saveState === "conflict" || isPublishing || hasBlockingPublishErrors}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261] disabled:opacity-50 cursor-pointer"
                    >
                      <span>Publish Package</span>
                    </Button>
                  )}
                </div>
              </>
            )}
          </main>
        </div>
      </div>

      {/* Confirm Publish Modal */}
      <Dialog
        isOpen={isPublishConfirmOpen}
        onClose={() => setIsPublishConfirmOpen(false)}
        title="Confirm Publish"
        size="sm"
      >
        <div className="space-y-4" data-testid="confirm-publish-modal">
          <p className="text-xs text-[#475569]">
            Publishing will apply your draft changes to the live PhuketTours package while preserving existing package, time slot, and booking references.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsPublishConfirmOpen(false)}
              disabled={isPublishing}
              className="rounded-xl border-[#E5EAED] px-3.5 py-2 text-xs font-semibold text-[#475569] cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleConfirmPublish()}
              disabled={isPublishing}
              data-testid="confirm-publish-button"
              className="rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
            >
              {isPublishing ? "Publishing..." : "Confirm & Publish"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Discard Draft Confirmation Modal */}
      <Dialog
        isOpen={isDiscardConfirmOpen}
        onClose={() => setIsDiscardConfirmOpen(false)}
        title="Discard Draft Changes"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#475569]">
            Are you sure you want to discard your unpublished draft changes? The live package will remain unchanged.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDiscardConfirmOpen(false)}
              className="rounded-xl border-[#E5EAED] px-3.5 py-2 text-xs font-semibold text-[#475569] cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleDiscardDraft()}
              disabled={isDiscarding}
              data-testid="confirm-discard-button"
              className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              {isDiscarding ? "Discarding..." : "Discard Draft"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Archive Confirmation Modal */}
      <Dialog
        isOpen={isArchiveConfirmOpen}
        onClose={() => setIsArchiveConfirmOpen(false)}
        title="Archive Package"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#475569]">
            Are you sure you want to archive this package? Its prior status will be preserved if you restore it later.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsArchiveConfirmOpen(false)}
              className="rounded-xl border-[#E5EAED] px-3.5 py-2 text-xs font-semibold text-[#475569] cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleArchive()}
              disabled={isArchiving}
              data-testid="confirm-archive-button"
              className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              {isArchiving ? "Archiving..." : "Confirm Archive"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
