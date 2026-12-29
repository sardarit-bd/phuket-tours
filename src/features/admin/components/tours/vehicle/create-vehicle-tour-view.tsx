"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Bike, Car } from "lucide-react";
import { ErrorAlert } from "@/components/ui/alert";
import {
  useCreateAdminServiceMutation,
  useUpdateAdminServiceMutation,
  useGetAdminServiceByIdQuery,
} from "@/features/admin/api/admin-api";
import { BasicInfoTab, type BasicInfoFormData, slugify } from "../tour-editor/basic-info-tab";
import { PricingTab, type PricingFormData } from "../tour-editor/pricing-tab";
import { ItineraryTab } from "../tour-editor/itinerary-tab";
import { AvailabilityTab, type AvailabilityFormData } from "../tour-editor/availability-tab";
import { MediaTab, type MediaFormData } from "../tour-editor/media-tab";
import { WizardStepper, type WizardStepDef } from "../aquathrill/wizard-stepper";
import { WizardNavigationFooter } from "../aquathrill/wizard-navigation-footer";
import { VehicleModelSection, type VehicleModelItem } from "./vehicle-model-section";
import {
  VehicleZoneSection,
  type VehicleSessionItem,
  type VehiclePickupZoneItem,
} from "./vehicle-zone-section";
import type { TourItineraryItem } from "@/features/admin/types/admin";

export interface CreateVehicleTourViewProps {
  editorType: "ATV" | "BUGGY";
  editId?: string;
}

const getWizardSteps = (editorType: "ATV" | "BUGGY"): WizardStepDef[] => {
  const label = editorType === "ATV" ? "ATV" : "Buggy";
  return [
    { number: 1, id: "info", title: "Tour Information", shortTitle: "Info", description: `${label} title, operator & overview` },
    { number: 2, id: "models", title: `${label} Models & Pricing`, shortTitle: `${label}s`, description: "Models, capacity & flexible pricing" },
    { number: 3, id: "pricing", title: "Inclusions & Taxes", shortTitle: "Inclusions", description: "Inclusions, exclusions & highlights" },
    { number: 4, id: "pickup", title: "Pickup Schedules & Zones", shortTitle: "Pickup", description: "Time slots, zones & transfer rules" },
    { number: 5, id: "itinerary", title: "Tour Itinerary", shortTitle: "Itinerary", description: "Chronological stops & timing" },
    { number: 6, id: "availability", title: "Availability", shortTitle: "Availability", description: "Operating days & capacity" },
    { number: 7, id: "photos", title: "Photos & Gallery", shortTitle: "Photos", description: "Cover image & gallery" },
  ];
};

const getInitialBasic = (editorType: "ATV" | "BUGGY"): BasicInfoFormData =>
  editorType === "ATV"
    ? {
        name: "ATV Phuket — ATV 1 Hour Tour",
        slug: "atv-phuket-1-hour-tour",
        subtitle: "Guided Off-Road Jungle & Viewpoint ATV Adventure",
        description:
          "Explore Phuket's scenic jungle trails and viewpoints on an automatic ATV with safety briefing, helmet, and experienced local guides.",
        destination: "Phuket",
        city: "Phuket",
        country: "Thailand",
        departurePoint: "Phuket ATV Camp",
        duration: "1 Hour",
        durationCategory: "half-day",
        tourType: "adventure",
        groupSize: "1 to 2 per ATV",
        languages: ["English", "Thai"],
        providerName: "ATV Phuket",
        providerId: "",
        badge: "Popular",
      }
    : {
        name: "Buggy Phuket — Buggy 60 Minutes (600cc)",
        slug: "buggy-phuket-60-minutes-600cc",
        subtitle: "600cc Off-Road Buggy Adventure in Phuket",
        description:
          "Drive a powerful 600cc off-road buggy through Phuket's tropical trails and hills with full safety equipment and professional guides.",
        destination: "Phuket",
        city: "Phuket",
        country: "Thailand",
        departurePoint: "Phuket Buggy Camp",
        duration: "60 Minutes",
        durationCategory: "half-day",
        tourType: "adventure",
        groupSize: "1 to 2 per Buggy",
        languages: ["English", "Thai"],
        providerName: "Buggy Phuket",
        providerId: "",
        badge: "Popular",
      };

const getInitialModels = (editorType: "ATV" | "BUGGY"): VehicleModelItem[] =>
  editorType === "ATV"
    ? [
        {
          id: "atv-1h",
          name: "ATV 1 Hour Tour",
          model: "200cc Automatic ATV",
          engineSpecs: "200cc Automatic",
          maxCapacity: 2,
          minVehicles: 1,
          maxVehicles: 10,
          durationMinutes: 60,
          sellingPrice: 1800,
          netPrice: 1200,
          pricingMode: "RIDER_PASSENGER_CHILD",
          riderPrice: 1800,
          passengerPrice: 1300,
          childPrice: 1300,
          childAgeRange: "4-11",
          description: "1-hour guided ATV adventure. Configurable rider, passenger, and child rates.",
          isActive: true,
        },
      ]
    : [
        {
          id: "buggy-600cc",
          name: "Buggy 60 Minutes (600cc)",
          model: "600cc Off-Road Buggy",
          engineSpecs: "600cc 4-Stroke",
          maxCapacity: 2,
          minVehicles: 1,
          maxVehicles: 10,
          durationMinutes: 60,
          sellingPrice: 1900,
          netPrice: 1400,
          pricingMode: "PER_VEHICLE",
          riderPrice: 1900,
          passengerPrice: 0,
          childPrice: 1900,
          childAgeRange: "4-11",
          description: "60-minute 600cc off-road buggy tour. Configurable vehicle or guest pricing.",
          isActive: true,
        },
      ];

const getInitialSessions = (editorType: "ATV" | "BUGGY"): VehicleSessionItem[] =>
  editorType === "ATV"
    ? [
        { id: "slot-1", name: "Morning 08:30", departureTime: "08:30", isActive: true, sortOrder: 0 },
        { id: "slot-2", name: "Midday 12:00", departureTime: "12:00", isActive: true, sortOrder: 1 },
        { id: "slot-3", name: "Afternoon 14:30", departureTime: "14:30", isActive: true, sortOrder: 2 },
      ]
    : [
        { id: "slot-1", name: "Morning 09:00", departureTime: "09:00", isActive: true, sortOrder: 0 },
        { id: "slot-2", name: "Afternoon 13:30", departureTime: "13:30", isActive: true, sortOrder: 1 },
      ];

const getInitialZones = (editorType: "ATV" | "BUGGY"): VehiclePickupZoneItem[] =>
  editorType === "ATV"
    ? [
        { id: "z-patong", zoneName: "Patong", pickupTimes: "08:30, 12:00, 14:30", surchargeAmount: 0, surchargeUnit: "PER_BOOKING", minPax: 1, payableOnDay: false, hasPrivateTransfer: false, privateTransferCharge: 1500, description: "Included transfer", isActive: true },
        { id: "z-kata-karon", zoneName: "Kata / Karon", pickupTimes: "08:45, 12:15, 14:45", surchargeAmount: 0, surchargeUnit: "PER_BOOKING", minPax: 1, payableOnDay: false, hasPrivateTransfer: false, privateTransferCharge: 1500, description: "Included transfer", isActive: true },
        { id: "z-chalong", zoneName: "Chalong", pickupTimes: "08:30, 11:00, 13:30", surchargeAmount: 0, surchargeUnit: "PER_BOOKING", minPax: 1, payableOnDay: false, hasPrivateTransfer: false, privateTransferCharge: 1500, description: "Included transfer", isActive: true },
        { id: "z-town", zoneName: "Phuket Town / Cape Panwa / Kathu / Siray Bay", pickupTimes: "08:30, 12:00, 14:30", surchargeAmount: 300, surchargeUnit: "PER_PERSON", minPax: 1, payableOnDay: true, hasPrivateTransfer: false, privateTransferCharge: 1500, description: "Extra transfer charge", isActive: true },
        { id: "z-north", zoneName: "Kamala / Surin / Bang Tao / Nai Yang / Boat Lagoon", pickupTimes: "08:30, 12:00", surchargeAmount: 1500, surchargeUnit: "PER_VEHICLE", minPax: 1, payableOnDay: true, hasPrivateTransfer: true, privateTransferCharge: 1500, description: "Private van transfer", isActive: true },
      ]
    : [
        { id: "z-included", zoneName: "Patong / Kata / Karon / Chalong / Nai Harn / Rawai", pickupTimes: "09:00, 13:30", surchargeAmount: 0, surchargeUnit: "PER_BOOKING", minPax: 1, payableOnDay: false, hasPrivateTransfer: false, privateTransferCharge: 1500, description: "Included transfer", isActive: true },
        { id: "z-town", zoneName: "Phuket Town / Koh Sirey / Thavorn Beach Village", pickupTimes: "09:00, 13:30", surchargeAmount: 300, surchargeUnit: "PER_PERSON", minPax: 2, payableOnDay: false, hasPrivateTransfer: false, privateTransferCharge: 1500, description: "Min 2 persons", isActive: true },
        { id: "z-private", zoneName: "Cape Panwa / Surin / Bang Tao / Kamala / Nai Yang / Boat Lagoon", pickupTimes: "09:00, 13:30", surchargeAmount: 1500, surchargeUnit: "PER_VEHICLE", minPax: 1, payableOnDay: false, hasPrivateTransfer: true, privateTransferCharge: 1500, description: "Private transfer per car/van", isActive: true },
      ];

export function CreateVehicleTourView({ editorType, editId }: CreateVehicleTourViewProps) {
  const router = useRouter();
  const pathname = usePathname() || "";
  const isStaff = pathname.startsWith("/dashboard/staff");
  const toursHome = isStaff ? "/dashboard/staff/tours" : "/dashboard/admin/tours";
  const isEditMode = Boolean(editId);
  const steps = React.useMemo(() => getWizardSteps(editorType), [editorType]);

  const { data: existingService, isLoading: isLoadingExisting } = useGetAdminServiceByIdQuery(
    editId || "",
    { skip: !editId }
  );
  const [createService, { isLoading: isCreating }] = useCreateAdminServiceMutation();
  const [updateService, { isLoading: isUpdating }] = useUpdateAdminServiceMutation();
  const isSaving = isCreating || isUpdating;
  const [existingStatus, setExistingStatus] = React.useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const existingMetaRef = React.useRef<Record<string, any>>({});

  const [currentStep, setCurrentStep] = React.useState(1);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [basicInfo, setBasicInfo] = React.useState<BasicInfoFormData>(() => getInitialBasic(editorType));
  const [models, setModels] = React.useState<VehicleModelItem[]>(() => getInitialModels(editorType));
  const [sessions, setSessions] = React.useState<VehicleSessionItem[]>(() => getInitialSessions(editorType));
  const [zones, setZones] = React.useState<VehiclePickupZoneItem[]>(() => getInitialZones(editorType));
  const [pricing, setPricing] = React.useState<PricingFormData>({
    currency: "THB",
    basePrice: editorType === "ATV" ? 1800 : 1900,
    discountedPrice: null,
    taxRate: 0,
    pricingTiers: [],
    included: ["Safety briefing & helmet", "Professional local guide", "Drinking water"],
    excluded: ["Personal expenses", "Gratuities"],
    highlights: ["Scenic Phuket jungle trails", "Beginner-friendly automatic controls"],
  });
  const [itinerary, setItinerary] = React.useState<TourItineraryItem[]>([
    { day: 1, time: "00:00", title: "Hotel Pickup & Arrival", description: "Transfer to camp and safety briefing." },
    { day: 1, time: "00:15", title: "Off-Road Trail Ride", description: "Guided 60-minute ride through jungle and viewpoint trails." },
    { day: 1, time: "01:15", title: "Refreshments & Return", description: "Cool down with water and return transfer to hotel." },
  ]);
  const [availability, setAvailability] = React.useState<AvailabilityFormData>({
    scheduleDetails: {
      isDaily: true,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      timeSlots: ["08:30 AM", "12:00 PM", "02:30 PM"],
      operatingHours: "08:30 - 16:30",
    },
    capacity: 20,
    specificDates: [],
  });
  const [media, setMedia] = React.useState<MediaFormData>({ featuredImage: undefined, images: [] });

  // Hydrate ALL fields when editing an existing ATV / Buggy tour
  React.useEffect(() => {
    const tour = existingService?.data;
    if (!tour) return;
    const meta = (tour.metadata || {}) as Record<string, any>;
    existingMetaRef.current = meta;
    if (tour.status === "PUBLISHED" || tour.status === "DRAFT") {
      setExistingStatus(tour.status);
    }

    setBasicInfo((prev) => ({
      ...prev,
      name: tour.name || prev.name,
      slug: meta.slug || slugify(tour.name || prev.name),
      subtitle: meta.subtitle ?? prev.subtitle,
      description: tour.description ?? prev.description,
      destination: meta.destination || prev.destination,
      city: meta.location?.city || meta.city || prev.city,
      country: meta.location?.country || meta.country || prev.country,
      departurePoint: meta.location?.departurePoint || meta.departurePoint || prev.departurePoint,
      duration: meta.duration || prev.duration,
      durationCategory: meta.durationCategory || prev.durationCategory,
      tourType: meta.tourType || prev.tourType,
      groupSize: meta.groupSize || prev.groupSize,
      languages: Array.isArray(meta.languages) && meta.languages.length > 0 ? meta.languages : prev.languages,
      providerName: tour.providerName || prev.providerName,
      providerId: tour.providerId || prev.providerId,
      badge: meta.badge ?? prev.badge,
    }));

    const pkgConfigs = Array.isArray(meta.packagePricingConfigs) ? meta.packagePricingConfigs : [];
    if (Array.isArray(tour.packages) && tour.packages.length > 0) {
      setModels(
        tour.packages.map((p: any) => {
          const cfg = pkgConfigs.find((c: any) => c.packageId === p.id || c.name === p.name) || {};
          return {
            id: p.id,
            name: p.name,
            model: p.boatSize || p.name,
            engineSpecs: cfg.engineSpecs || "",
            maxCapacity: p.maxCapacity ?? 2,
            minVehicles: cfg.minVehicles ?? 1,
            maxVehicles: cfg.maxVehicles ?? 10,
            durationMinutes: p.durationMinutes ?? 60,
            sellingPrice: Number(p.sellingPrice ?? 0),
            netPrice: Number(p.netPrice ?? 0),
            netPriceChild: p.netPriceChild != null ? Number(p.netPriceChild) : null,
            pricingMode: cfg.pricingMode || "PER_VEHICLE",
            riderPrice: Number(cfg.riderPrice ?? p.sellingPrice ?? 0),
            passengerPrice: Number(cfg.passengerPrice ?? 0),
            childPrice: Number(cfg.childPrice ?? p.sellingPrice ?? 0),
            childAgeRange: cfg.childAgeRange || "4-11",
            description: p.description || "",
            isActive: p.isActive !== false,
          };
        })
      );
    }

    const tourPricing = tour.pricing?.[0];
    setPricing((prev) => ({
      ...prev,
      currency: tourPricing?.currency || meta.currency || prev.currency,
      basePrice: tourPricing ? Number(tourPricing.basePrice) : prev.basePrice,
      discountedPrice: tourPricing?.discountedPrice != null ? Number(tourPricing.discountedPrice) : null,
      taxRate: tourPricing ? Number(tourPricing.taxRate) : prev.taxRate,
      pricingTiers: Array.isArray(meta.pricingTiers) ? meta.pricingTiers : prev.pricingTiers,
      highlights: Array.isArray(meta.highlights) ? meta.highlights : prev.highlights,
      included: Array.isArray(meta.included) ? meta.included : prev.included,
      excluded: Array.isArray(meta.excluded) ? meta.excluded : prev.excluded,
    }));

    if (Array.isArray(tour.timeSlots) && tour.timeSlots.length > 0) {
      setSessions(
        tour.timeSlots.map((s: any, idx: number) => ({
          id: s.id,
          name: s.name,
          departureTime: s.departureTime,
          capacity: s.capacity,
          isActive: s.isActive !== false,
          sortOrder: s.sortOrder ?? idx,
        }))
      );
    }

    const zConfigs = Array.isArray(meta.zoneConfigs) ? meta.zoneConfigs : [];
    if (Array.isArray(tour.pickupZones) && tour.pickupZones.length > 0) {
      setZones(
        tour.pickupZones.map((z: any) => {
          const zc = zConfigs.find((c: any) => c.zoneId === z.id || c.zoneName === z.zoneName) || {};
          return {
            id: z.id,
            zoneName: z.zoneName,
            pickupTimes: Array.isArray(zc.pickupTimes) ? zc.pickupTimes.join(", ") : z.morningPickupTime || "",
            surchargeAmount: Number(z.surchargeAmount ?? 0),
            surchargeUnit: z.surchargeUnit || "PER_BOOKING",
            minPax: Number(zc.minPax ?? 1),
            payableOnDay: Boolean(zc.payableOnDay),
            hasPrivateTransfer: Boolean(z.hasPrivateTransfer),
            privateTransferCharge: Number(z.privateTransferCharge ?? 1500),
            description: z.description || "",
            isActive: z.isActive !== false,
          };
        })
      );
    }

    if (Array.isArray(meta.itinerary)) {
      setItinerary(meta.itinerary);
    }

    const savedDates = Array.isArray(tour.availability)
      ? tour.availability.map((av: any) => ({
          date: typeof av.date === "string" ? av.date.slice(0, 10) : new Date(av.date).toISOString().slice(0, 10),
          isAvailable: av.isAvailable !== false,
          capacity: av.capacity != null ? Number(av.capacity) : undefined,
        }))
      : [];

    setAvailability((prev) => ({
      scheduleDetails: meta.scheduleDetails || prev.scheduleDetails,
      capacity:
        meta.capacity != null
          ? Number(meta.capacity)
          : savedDates[0]?.capacity ?? prev.capacity,
      specificDates: savedDates,
    }));

    const mediaUrlsFromRelation = Array.isArray((tour as any).media)
      ? (tour as any).media.map((m: any) => m.url).filter(Boolean)
      : [];
    const hydratedImages =
      Array.isArray(meta.images) && meta.images.length > 0
        ? meta.images
        : mediaUrlsFromRelation;
    const hydratedFeatured =
      meta.featuredImage || hydratedImages[0] || undefined;

    if (hydratedFeatured || hydratedImages.length > 0) {
      setMedia({
        featuredImage: hydratedFeatured,
        images: hydratedImages,
      });
    }
  }, [existingService]);

  const handleSubmit = async (targetStatus: "DRAFT" | "PUBLISHED") => {
    setErrorMsg(null);
    if (!basicInfo.name.trim()) {
      setErrorMsg("Tour name is required.");
      setCurrentStep(1);
      return;
    }
    const activeModels = models.filter((m) => m.name.trim());
    if (activeModels.length === 0) {
      setErrorMsg(`At least one ${editorType} model/package is required.`);
      setCurrentStep(2);
      return;
    }

    const lowestPrice = Math.min(...activeModels.map((m) => m.sellingPrice));
    const payload: any = {
      name: basicInfo.name.trim(),
      description: basicInfo.description.trim(),
      type: "TOUR",
      status: targetStatus,
      pricingType: "PER_PACKAGE",
      providerName: basicInfo.providerName || `${editorType} Phuket`,
      pricing: {
        currency: pricing.currency || "THB",
        basePrice: lowestPrice,
        discountedPrice: pricing.discountedPrice ?? null,
        taxRate: pricing.taxRate || 0,
      },
      availability: availability.specificDates.map((d) => ({
        date: d.date,
        isAvailable: d.isAvailable,
        capacity: d.capacity !== undefined ? d.capacity : availability.capacity,
      })),
      packages: activeModels.map((m, idx) => ({
        name: m.name.trim(),
        description: m.description.trim() || undefined,
        durationMinutes: m.durationMinutes,
        boatSize: m.model.trim() || undefined,
        minPax: 1,
        maxCapacity: m.maxCapacity,
        sellingPrice: m.sellingPrice,
        netPrice: m.netPrice || undefined,
        netPriceChild:
          m.pricingMode === "ADULT_CHILD" || m.pricingMode === "RIDER_PASSENGER_CHILD"
            ? (m.netPriceChild ?? null)
            : null,
        currency: pricing.currency || "THB",
        isActive: m.isActive,
        sortOrder: idx,
      })),
      timeSlots: sessions
        .filter((s) => s.name.trim() && s.departureTime.trim())
        .map((s, idx) => ({
          name: s.name.trim(),
          departureTime: s.departureTime.trim(),
          capacity: s.capacity,
          isActive: s.isActive,
          sortOrder: idx,
        })),
      pickupZones: zones
        .filter((z) => z.zoneName.trim())
        .map((z, idx) => ({
          zoneName: z.zoneName.trim(),
          description: z.description.trim() || undefined,
          morningPickupTime: z.pickupTimes.split(",")[0]?.trim() || undefined,
          surchargeAmount: z.surchargeAmount,
          surchargeUnit: z.surchargeUnit,
          hasPrivateTransfer: z.hasPrivateTransfer,
          privateTransferCharge: z.hasPrivateTransfer ? z.privateTransferCharge : undefined,
          currency: pricing.currency || "THB",
          isActive: z.isActive,
          sortOrder: idx,
        })),
      metadata: {
        ...existingMetaRef.current,
        editorType,
        slug: basicInfo.slug || slugify(basicInfo.name),
        subtitle: basicInfo.subtitle,
        destination: basicInfo.destination,
        city: basicInfo.city,
        country: basicInfo.country,
        location: {
          city: basicInfo.city,
          country: basicInfo.country,
          departurePoint: basicInfo.departurePoint || undefined,
        },
        departurePoint: basicInfo.departurePoint,
        duration: basicInfo.duration,
        durationCategory: basicInfo.durationCategory,
        tourType: basicInfo.tourType,
        groupSize: basicInfo.groupSize,
        languages: basicInfo.languages,
        badge: basicInfo.badge,
        included: pricing.included,
        excluded: pricing.excluded,
        highlights: pricing.highlights,
        pricingTiers: pricing.pricingTiers,
        itinerary,
        scheduleDetails: availability.scheduleDetails,
        capacity: availability.capacity,
        featuredImage: media.featuredImage,
        images: media.images,
        packagePricingConfigs: activeModels.map((m) => ({
          packageId: m.id,
          name: m.name.trim(),
          pricingMode: m.pricingMode,
          minVehicles: m.minVehicles,
          maxVehicles: m.maxVehicles,
          vehiclePrice: m.sellingPrice,
          riderPrice: m.riderPrice,
          passengerPrice: m.passengerPrice,
          childPrice: m.childPrice,
          childAgeRange: m.childAgeRange,
          engineSpecs: m.engineSpecs,
        })),
        zoneConfigs: zones
          .filter((z) => z.zoneName.trim())
          .map((z) => ({
            zoneId: z.id,
            zoneName: z.zoneName.trim(),
            minPax: z.minPax,
            payableOnDay: z.payableOnDay,
            pickupTimes: z.pickupTimes
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean),
          })),
      },
    };

    try {
      if (isEditMode && editId) {
        await updateService({ serviceId: editId, ...payload }).unwrap();
      } else {
        await createService(payload).unwrap();
      }
      router.push(toursHome);
    } catch (err: any) {
      setErrorMsg(err?.data?.message || err?.message || `Failed to save ${editorType} package.`);
    }
  };

  if (isEditMode && isLoadingExisting) {
    return (
      <div className="min-h-screen bg-[#F8FAFB] py-12 px-4 flex items-center justify-center">
        <p className="text-sm font-medium text-[#74818A]">Loading {editorType} package details...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFB] py-6 px-3 sm:px-6 lg:px-8" data-testid={`create-${editorType.toLowerCase()}-page`}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={toursHome} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#74818A] hover:text-[#176779]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Tours
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E5EAED] px-3 py-1 text-xs font-bold text-[#18282A]">
            {editorType === "ATV" ? <Bike className="h-3.5 w-3.5 text-orange-600" /> : <Car className="h-3.5 w-3.5 text-indigo-600" />}
            {isEditMode ? `Edit ${editorType} Package` : `Create ${editorType} Package`}
          </span>
        </div>

        <WizardStepper
          currentStep={currentStep}
          highestStepReached={steps.length}
          completedSteps={Array.from({ length: currentStep - 1 }, (_, i) => i + 1)}
          onSelectStep={(step: number) => setCurrentStep(step)}
          canNavigateToStep={() => true}
        />

        {errorMsg && <ErrorAlert title={`Unable to Save ${editorType} Package`} description={errorMsg} />}

        <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 sm:p-6 shadow-2xs">
          {currentStep === 1 && (
            <BasicInfoTab
              data={basicInfo}
              onChange={(updates) => setBasicInfo((prev) => ({ ...prev, ...updates }))}
              errors={{}}
              isEditMode={isEditMode}
            />
          )}
          {currentStep === 2 && (
            <VehicleModelSection
              editorType={editorType}
              models={models}
              onChange={setModels}
              currency={pricing.currency || "THB"}
            />
          )}
          {currentStep === 3 && (
            <PricingTab
              data={pricing}
              onChange={(updates) => setPricing((prev) => ({ ...prev, ...updates }))}
              errors={{}}
            />
          )}
          {currentStep === 4 && (
            <VehicleZoneSection
              sessions={sessions}
              onSessionsChange={setSessions}
              zones={zones}
              onZonesChange={setZones}
              currency={pricing.currency || "THB"}
            />
          )}
          {currentStep === 5 && <ItineraryTab itinerary={itinerary} onChange={setItinerary} />}
          {currentStep === 6 && (
            <AvailabilityTab
              data={availability}
              onChange={(updates) => setAvailability((prev) => ({ ...prev, ...updates }))}
            />
          )}
          {currentStep === 7 && (
            <MediaTab
              data={media}
              onChange={(updates) => setMedia((prev) => ({ ...prev, ...updates }))}
            />
          )}
        </div>

        <WizardNavigationFooter
          currentStep={currentStep}
          totalSteps={steps.length}
          onPrevious={() => setCurrentStep((s) => Math.max(1, s - 1))}
          onNext={() => setCurrentStep((s) => Math.min(steps.length, s + 1))}
          onSaveDraft={() => handleSubmit("DRAFT")}
          onSaveChanges={() => handleSubmit(existingStatus)}
          onPublish={() => handleSubmit("PUBLISHED")}
          isEditMode={isEditMode}
          isNextDisabled={false}
          isSubmitting={isSaving}
          onCancel={() => router.push(toursHome)}
        />
      </div>
    </div>
  );
}
