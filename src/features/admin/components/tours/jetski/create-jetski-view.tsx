"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Waves,
  Info,
  DollarSign,
  Compass,
  Calendar,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Clock,
  Gauge,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { JetskiModelSection, type JetskiModelItem } from "./jetski-model-section";
import { JetskiLivePreview } from "./jetski-live-preview";
import { JetskiReviewStep } from "./jetski-review-step";
import { AquaThrillSessionZoneSection } from "../aquathrill/aquathrill-session-zone-section";
import type {
  AquaThrillDepartureSessionItem,
  AquaThrillPickupZoneItem,
} from "../aquathrill/aquathrill-live-preview";
import type { TourItineraryItem } from "@/features/admin/types/admin";

export const JETSKI_WIZARD_STEPS: WizardStepDef[] = [
  {
    number: 1,
    id: "info",
    title: "Tour Information",
    shortTitle: "Information",
    description: "Safari title, operator, duration & departure",
  },
  {
    number: 2,
    id: "jetskis",
    title: "Jet Ski Models & Packages",
    shortTitle: "Jet Skis",
    description: "Engine specs, seats & per-jetski rates",
  },
  {
    number: 3,
    id: "pricing",
    title: "Pricing & Inclusions",
    shortTitle: "Inclusions",
    description: "Safety gear, fuel, highlights & taxes",
  },
  {
    number: 4,
    id: "departure",
    title: "Departure & Pickup",
    shortTitle: "Pickup",
    description: "Morning/Afternoon waves & transfer zones",
  },
  {
    number: 5,
    id: "itinerary",
    title: "Tour Itinerary",
    shortTitle: "Itinerary",
    description: "Chronological safari stops & route timing",
  },
  {
    number: 6,
    id: "availability",
    title: "Availability & Dates",
    shortTitle: "Availability",
    description: "Operating days, hours & capacity limits",
  },
  {
    number: 7,
    id: "photos",
    title: "Photos & Gallery",
    shortTitle: "Photos",
    description: "Cover image & action gallery",
  },
  {
    number: 8,
    id: "review",
    title: "Review & Publish",
    shortTitle: "Review",
    description: "Verify safari specs & publish",
  },
];

export const INITIAL_JETSKI_BASIC: BasicInfoFormData = {
  name: "Phuket Coastal Jet Ski Safari Adventure",
  slug: "phuket-coastal-jet-ski-safari-adventure",
  subtitle: "Guided High-Speed Island Hopping by Modern Jet Ski",
  description:
    "Experience the thrilling rush of piloting your own Yamaha or Sea-Doo jet ski across the crystal-clear waters of Phuket. Visit secluded beaches, tropical islands, and mangrove channels with an experienced safety marshal guide.",
  destination: "Phuket",
  city: "Phuket",
  country: "Thailand",
  departurePoint: "Yamu Marina / Ao Por Pier",
  duration: "3 to 4 Hours",
  durationCategory: "half-day",
  tourType: "water-activities",
  groupSize: "1 to 2 Riders per Jetski",
  languages: ["English", "Thai"],
  providerName: "Sunrise Jetski Safari",
  providerId: "",
  badge: "Popular",
};

export const INITIAL_JETSKI_MODELS: JetskiModelItem[] = [
  {
    id: "jetski-1",
    name: "Yamaha 1100 Single/Double Cruiser",
    model: "Yamaha VX 1100",
    engineSpecs: "1,049cc 3-cylinder TR-1 High Output",
    seats: 2,
    maxCapacity: 2,
    weightLimitKg: 180,
    durationMinutes: 180,
    sellingPrice: 5900,
    netPrice: 4800,
    description: "Agile, nimble and fuel-efficient. Perfect for solo riders or lightweight couples.",
    isActive: true,
  },
  {
    id: "jetski-2",
    name: "Sea-Doo 1630 High Performance Safari",
    model: "Sea-Doo GTX 1630",
    engineSpecs: "1,630cc Rotax ACE 170HP Engine",
    seats: 2,
    maxCapacity: 2,
    weightLimitKg: 220,
    durationMinutes: 180,
    sellingPrice: 6900,
    netPrice: 5600,
    description: "Premium stability with spacious touring seat, deep V-hull and high cruising speed.",
    isActive: true,
  },
  {
    id: "jetski-3",
    name: "Yamaha 1800 Supercharged Power Ski",
    model: "Yamaha FX SVHO 1800",
    engineSpecs: "1,812cc Super Vortex High Output Supercharged",
    seats: 2,
    maxCapacity: 2,
    weightLimitKg: 240,
    durationMinutes: 240,
    sellingPrice: 8900,
    netPrice: 7200,
    description: "Maximum acceleration and luxury comfort for long-range coastal exploration.",
    isActive: true,
  },
];

export const INITIAL_JETSKI_PRICING: PricingFormData = {
  currency: "THB",
  basePrice: 5900,
  discountedPrice: null,
  taxRate: 7,
  pricingTiers: [
    { tierName: "Single / Double Jet Ski", price: 5900, description: "Up to 2 riders per ski" },
  ],
  highlights: [
    "Pilot your own high-powered modern jet ski across scenic island channels",
    "Professional safety guide escort with backup support rescue boat",
    "Complete fuel and premium safety buoyancy vest included",
    "Snorkeling stops at secluded private beaches and coral lagoons",
  ],
  included: [
    "Jet ski usage with full tank of fuel",
    "Certified professional lead guide and rescue marshal",
    "USCG approved life jacket & dry bag for valuables",
    "Round-trip hotel pickup & drop-off van transfer in designated areas",
    "Bottled drinking water and fresh fruit refreshments",
    "Comprehensive watersports accident insurance",
  ],
  excluded: [
    "National marine park fees (if island landing applicable)",
    "Personal beach expenses and crew gratuities",
    "Action camera rental / photo package (optional add-on)",
  ],
};

export const INITIAL_JETSKI_SESSIONS: AquaThrillDepartureSessionItem[] = [
  {
    id: "session-morning",
    name: "Morning Safari Session",
    departureTime: "09:00",
    capacity: 12,
    isActive: true,
    sortOrder: 0,
  },
  {
    id: "session-afternoon",
    name: "Afternoon Sunset Safari",
    departureTime: "13:30",
    capacity: 12,
    isActive: true,
    sortOrder: 1,
  },
];

export const INITIAL_JETSKI_ITINERARY: TourItineraryItem[] = [
  {
    day: 1,
    time: "08:00 - 08:45",
    title: "Hotel Pickup & Transfer to Marina",
    description: "Minivan transfer from your resort lobby to Yamu Marina / Ao Por Pier.",
  },
  {
    day: 1,
    time: "09:00 - 09:30",
    title: "Registration & Comprehensive Safety Briefing",
    description: "Safety marshal explains jet ski controls, kill switch lanyard, convoy rules, and assigns life jackets.",
  },
  {
    day: 1,
    time: "09:30 - 11:00",
    title: "Open Water Cruising & Island Hopping",
    description: "High-speed ride across the channel visiting secluded bays, limestone karsts, and mangrove passages.",
  },
  {
    day: 1,
    time: "11:00 - 12:00",
    title: "Beach Landing, Swimming & Snorkeling",
    description: "Anchor jet skis in turquoise lagoon for swimming, snorkeling, and fresh fruit refreshments on the beach.",
  },
  {
    day: 1,
    time: "12:00 - 12:30",
    title: "Return Cruise to Pier & Hotel Drop-off",
    description: "Scenic return journey to pier base, post-tour wash up, and comfortable transfer back to your hotel.",
  },
];

export const INITIAL_JETSKI_AVAILABILITY: AvailabilityFormData = {
  scheduleDetails: {
    isDaily: true,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    timeSlots: ["09:00 AM", "01:30 PM"],
    operatingHours: "08:30 - 17:30",
  },
  capacity: 12,
  specificDates: [],
};

export const INITIAL_JETSKI_MEDIA: MediaFormData = {
  featuredImage: undefined,
  images: [],
};

export interface CreateJetskiViewProps {
  tourId?: string;
  isEditMode?: boolean;
}

export function CreateJetskiView({ tourId, isEditMode = false }: CreateJetskiViewProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const isStaff = pathname?.startsWith("/dashboard/staff") ?? false;
  const toursHome = isStaff ? "/dashboard/staff/tours" : "/dashboard/admin/tours";

  const { data: tourDetailResponse } = useGetAdminServiceByIdQuery(tourId || "", {
    skip: !tourId,
  });

  const [currentStep, setCurrentStep] = React.useState<number>(1);
  const [highestStepReached, setHighestStepReached] = React.useState<number>(1);
  const [completedSteps, setCompletedSteps] = React.useState<number[]>([]);

  const [basicInfo, setBasicInfo] = React.useState<BasicInfoFormData>(INITIAL_JETSKI_BASIC);
  const [jetskis, setJetskis] = React.useState<JetskiModelItem[]>(INITIAL_JETSKI_MODELS);
  const [pricing, setPricing] = React.useState<PricingFormData>(INITIAL_JETSKI_PRICING);
  const [sessions, setSessions] = React.useState<AquaThrillDepartureSessionItem[]>(INITIAL_JETSKI_SESSIONS);
  const [zones, setZones] = React.useState<AquaThrillPickupZoneItem[]>([]);
  const [itinerary, setItinerary] = React.useState<TourItineraryItem[]>(INITIAL_JETSKI_ITINERARY);
  const [availability, setAvailability] = React.useState<AvailabilityFormData>(INITIAL_JETSKI_AVAILABILITY);
  const [media, setMedia] = React.useState<MediaFormData>(INITIAL_JETSKI_MEDIA);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [persistedId, setPersistedId] = React.useState<string | null>(tourId || null);
  const [createService] = useCreateAdminServiceMutation();
  const [updateService] = useUpdateAdminServiceMutation();

  // Load existing data in edit mode
  React.useEffect(() => {
    if (isEditMode && tourDetailResponse?.data) {
      const tour = tourDetailResponse.data;
      const meta = (tour.metadata || {}) as Record<string, any>;

      setBasicInfo({
        name: tour.name || "",
        slug: meta.slug || "",
        subtitle: meta.subtitle || "",
        description: tour.description || "",
        destination: meta.destination || "Phuket",
        city: meta.location?.city || "Phuket",
        country: meta.location?.country || "Thailand",
        departurePoint: meta.location?.departurePoint || "",
        duration: meta.duration || "3 to 4 Hours",
        durationCategory: meta.durationCategory || "half-day",
        tourType: meta.tourType || "water-activities",
        groupSize: meta.groupSize || "",
        languages: meta.languages || ["English", "Thai"],
        providerName: tour.providerName || "Sunrise Jetski Safari",
        providerId: tour.providerId || "",
        badge: meta.badge || "",
      });

      if (tour.packages && tour.packages.length > 0) {
        setJetskis(
          tour.packages.map((p: any) => ({
            id: p.id,
            name: p.name,
            model: p.boatSize || p.description || p.name,
            engineSpecs: p.description || "",
            seats: p.maxCapacity || 2,
            maxCapacity: p.maxCapacity || 2,
            durationMinutes: p.durationMinutes,
            sellingPrice: typeof p.sellingPrice === "number" ? p.sellingPrice : Number(p.sellingPrice) || 0,
            netPrice: typeof p.netPrice === "number" ? p.netPrice : Number(p.netPrice) || 0,
            description: p.description || "",
            isActive: p.isActive,
          }))
        );
      }

      if (tour.timeSlots && tour.timeSlots.length > 0) {
        setSessions(
          tour.timeSlots.map((s: any, idx: number) => ({
            id: s.id,
            name: s.name,
            departureTime: s.departureTime,
            capacity: s.capacity,
            isActive: s.isActive ?? true,
            sortOrder: s.sortOrder ?? idx,
          }))
        );
      }

      if (tour.pickupZones && tour.pickupZones.length > 0) {
        setZones(
          tour.pickupZones.map((z: any, idx: number) => ({
            id: z.id,
            zoneName: z.zoneName,
            description: z.description || "",
            morningPickupTime: z.morningPickupTime || "07:30",
            afternoonPickupTime: z.afternoonPickupTime || "12:30",
            hasPrivateTransfer: z.hasPrivateTransfer ?? true,
            privateTransferCharge: z.privateTransferCharge ? Number(z.privateTransferCharge) : 1600,
            morningPierArrival: z.morningPierArrival || "08:30 AM",
            afternoonPierArrival: z.afternoonPierArrival || "12:30 PM",
            surchargeAmount: Number(z.surchargeAmount) || 0,
            surchargeUnit: z.surchargeUnit || "PER_BOOKING",
            currency: z.currency || "THB",
            isActive: z.isActive ?? true,
            sortOrder: z.sortOrder ?? idx,
          }))
        );
      }

      const tourPricing = tour.pricing?.[0];
      setPricing({
        currency: tourPricing?.currency || meta.currency || "THB",
        basePrice: tourPricing ? Number(tourPricing.basePrice) : 5900,
        discountedPrice: tourPricing?.discountedPrice ? Number(tourPricing.discountedPrice) : null,
        taxRate: tourPricing ? Number(tourPricing.taxRate) : 7,
        pricingTiers: meta.pricingTiers || [],
        highlights: meta.highlights || [],
        included: meta.included || [],
        excluded: meta.excluded || [],
      });

      if (meta.itinerary && Array.isArray(meta.itinerary)) {
        setItinerary(meta.itinerary);
      }

      if (meta.scheduleDetails) {
        setAvailability((prev) => ({
          ...prev,
          scheduleDetails: meta.scheduleDetails,
        }));
      }

      if (meta.featuredImage || meta.images) {
        setMedia({
          featuredImage: meta.featuredImage || undefined,
          images: meta.images || [],
        });
      }
    }
  }, [isEditMode, tourDetailResponse]);

  // Validation rules per step
  const validateStep = (step: number): { isValid: boolean; reason?: string } => {
    switch (step) {
      case 1:
        if (!basicInfo.name.trim()) return { isValid: false, reason: "Tour Name is required." };
        if (!basicInfo.destination.trim()) return { isValid: false, reason: "Destination is required." };
        if (!basicInfo.duration.trim()) return { isValid: false, reason: "Tour Duration is required." };
        return { isValid: true };
      case 2: {
        const active = jetskis.filter((j) => j.isActive);
        if (active.length === 0) return { isValid: false, reason: "Add at least one active Jet Ski model." };
        const invalid = active.find((j) => !j.name.trim() || j.sellingPrice <= 0 || j.maxCapacity < 1);
        if (invalid) return { isValid: false, reason: "All active models must have a name, selling price, and capacity." };
        return { isValid: true };
      }
      case 3:
        if (pricing.basePrice <= 0 && jetskis.length === 0) return { isValid: false, reason: "Base selling price must be greater than 0." };
        return { isValid: true };
      case 4:
        if (sessions.filter((s) => s.isActive).length === 0) return { isValid: false, reason: "Configure at least one active departure session." };
        return { isValid: true };
      case 5:
        return { isValid: true };
      case 6:
        if (!availability.capacity || availability.capacity < 1) return { isValid: false, reason: "Standard capacity must be at least 1." };
        return { isValid: true };
      case 7:
        return { isValid: true };
      case 8:
        return { isValid: true };
      default:
        return { isValid: true };
    }
  };

  const currentStepValidation = validateStep(currentStep);

  const canNavigateToStep = (step: number): boolean => {
    if (step <= highestStepReached) return true;
    for (let s = 1; s < step; s++) {
      if (!validateStep(s).isValid) return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!currentStepValidation.isValid) return;
    setCompletedSteps((prev) => Array.from(new Set([...prev, currentStep])));
    const next = currentStep + 1;
    setCurrentStep(next);
    setHighestStepReached((prev) => Math.max(prev, next));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const collectValidationIssues = (): { step: number; stepTitle: string; message: string }[] => {
    const issues: { step: number; stepTitle: string; message: string }[] = [];
    for (let s = 1; s <= 7; s++) {
      const v = validateStep(s);
      if (!v.isValid && v.reason) {
        const stepDef = JETSKI_WIZARD_STEPS.find((item) => item.number === s);
        issues.push({
          step: s,
          stepTitle: stepDef ? stepDef.shortTitle : `Step ${s}`,
          message: v.reason,
        });
      }
    }
    return issues;
  };

  const handleSave = async (targetStatus: "DRAFT" | "PUBLISHED") => {
    const issues = collectValidationIssues();
    if (targetStatus === "PUBLISHED" && issues.length > 0) {
      setSubmitError(`Cannot publish tour: ${issues[0].message} (Step ${issues[0].step})`);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const effectiveSlug = basicInfo.slug.trim() || slugify(basicInfo.name);
      const activeJetskis = jetskis.filter((j) => j.isActive);
      const lowestPrice = activeJetskis.length > 0 ? Math.min(...activeJetskis.map((j) => j.sellingPrice)) : pricing.basePrice;

      const metadata = {
        slug: effectiveSlug,
        subtitle: basicInfo.subtitle || undefined,
        destination: basicInfo.destination,
        destinationCategory: slugify(basicInfo.destination),
        location: {
          city: basicInfo.city,
          country: basicInfo.country,
          departurePoint: basicInfo.departurePoint || undefined,
        },
        duration: basicInfo.duration,
        durationCategory: basicInfo.durationCategory,
        tourType: "water-activities",
        groupSize: basicInfo.groupSize || undefined,
        languages: basicInfo.languages,
        badge: basicInfo.badge || undefined,
        featuredImage: media.featuredImage || undefined,
        images: media.images,
        highlights: pricing.highlights,
        itinerary: itinerary,
        included: pricing.included,
        excluded: pricing.excluded,
        pricingTiers: pricing.pricingTiers,
        scheduleDetails: availability.scheduleDetails,
        operator: basicInfo.providerName || "Sunrise Jetski Safari",
        editorType: "JETSKI",
      };

      const payload = {
        name: basicInfo.name.trim(),
        description: basicInfo.description.trim() || undefined,
        type: "TOUR" as const,
        status: targetStatus,
        pricingType: "PER_PACKAGE" as const,
        providerName: basicInfo.providerName.trim() || "Sunrise Jetski Safari",
        providerId: basicInfo.providerId.trim() || undefined,
        metadata,
        pricing: {
          currency: pricing.currency || "THB",
          basePrice: lowestPrice,
          discountedPrice: pricing.discountedPrice ?? null,
          taxRate: pricing.taxRate ?? 0,
        },
        availability: availability.specificDates.map((d) => ({
          date: d.date,
          isAvailable: d.isAvailable,
          capacity: d.capacity !== undefined ? d.capacity : availability.capacity,
        })),
        packages: jetskis.map((j, idx) => ({
          name: j.name,
          description: j.engineSpecs ? `${j.model} • ${j.engineSpecs}` : j.model,
          boatSize: j.model,
          durationMinutes: j.durationMinutes,
          minPax: 1,
          maxCapacity: j.maxCapacity,
          sellingPrice: j.sellingPrice,
          netPrice: j.netPrice,
          currency: pricing.currency || "THB",
          isActive: j.isActive,
          sortOrder: idx,
        })),
        timeSlots: sessions.map((s, idx) => ({
          name: s.name,
          departureTime: s.departureTime,
          capacity: s.capacity ? Number(s.capacity) : availability.capacity,
          isActive: s.isActive,
          sortOrder: idx,
        })),
        pickupZones: zones.map((z, idx) => ({
          zoneName: z.zoneName,
          description: z.description,
          morningPickupTime: z.morningPickupTime,
          afternoonPickupTime: z.afternoonPickupTime,
          hasPrivateTransfer: z.hasPrivateTransfer,
          privateTransferCharge: z.privateTransferCharge,
          morningPierArrival: z.morningPierArrival,
          afternoonPierArrival: z.afternoonPierArrival,
          surchargeAmount: z.surchargeAmount,
          surchargeUnit: z.surchargeUnit,
          currency: pricing.currency || "THB",
          isActive: z.isActive,
          sortOrder: idx,
        })),
      };

      if (persistedId) {
        await updateService({
          serviceId: persistedId,
          ...payload,
        }).unwrap();
      } else {
        const res = await createService(payload).unwrap();
        if (res.data?.id) setPersistedId(res.data.id);
      }
      router.push(toursHome);
    } catch (err: any) {
      setSubmitError(err?.data?.message || err?.message || "Failed to create jetski package.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFB] py-4 sm:py-6 px-1 sm:px-2 lg:px-4" data-testid="create-jetski-page">
      <div className="mx-auto w-full max-w-[1500px] space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href={toursHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#74818A] hover:text-[#176779] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Tours Management</span>
          </Link>

          <span className="rounded-full bg-sky-50 text-sky-800 px-3 py-1 text-xs font-bold flex items-center gap-1.5">
            <Waves className="h-3.5 w-3.5" />
            <span>{isEditMode ? "Jetski Safari Editor" : "Jetski Safari Creator"}</span>
          </span>
        </div>

        <div className="border-b border-[#E5EAED] pb-3">
          <h1 className="font-outfit text-2xl sm:text-3xl font-bold tracking-tight text-[#18282A]">
            {isEditMode ? "Edit Jetski Safari Package" : "Create Jetski Safari Package"}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#74818A]">
            Configure jet ski models (Yamaha, Sea-Doo), engine specs, passenger capacity (1-2 riders), guided safari routes, safety inclusions, and pricing.
          </p>
        </div>

        {/* Wizard Stepper Bar */}
        <div className="sticky top-16 z-20 -mx-1 sm:-mx-2 lg:-mx-4 px-1 sm:px-2 lg:px-4 py-2 bg-[#F8FAFB]/95 backdrop-blur-xs">
          <WizardStepper
            currentStep={currentStep}
            highestStepReached={highestStepReached}
            completedSteps={completedSteps}
            onSelectStep={(step) => {
              if (canNavigateToStep(step)) {
                setCurrentStep(step);
                setHighestStepReached((prev) => Math.max(prev, step));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            canNavigateToStep={canNavigateToStep}
          />
        </div>

        {submitError && (
          <ErrorAlert title="Unable to Save Jetski Package" description={submitError} />
        )}

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
          <div className="lg:col-span-7 xl:col-span-7 space-y-6">
            {/* Step 1: Tour Information */}
            {currentStep === 1 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-1-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Info className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">1. Tour Information</h2>
                </div>
                <BasicInfoTab
                  data={basicInfo}
                  onChange={(updates) => setBasicInfo((prev) => ({ ...prev, ...updates }))}
                  errors={{}}
                  isEditMode={false}
                />
              </div>
            )}

            {/* Step 2: Jet Ski Models & Packages */}
            {currentStep === 2 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-2-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Waves className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">2. Jet Ski Models &amp; Packages</h2>
                </div>
                <JetskiModelSection
                  jetskis={jetskis}
                  onChange={setJetskis}
                  currency={pricing.currency || "THB"}
                />
              </div>
            )}

            {/* Step 3: Pricing & Inclusions */}
            {currentStep === 3 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-3-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <DollarSign className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">3. Pricing, Fuel &amp; Inclusions</h2>
                </div>
                <PricingTab
                  data={pricing}
                  onChange={(updates) => setPricing((prev) => ({ ...prev, ...updates }))}
                  errors={{}}
                />
              </div>
            )}

            {/* Step 4: Departure Sessions & Pickup */}
            {currentStep === 4 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-4-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Compass className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">4. Departure Sessions &amp; Pickup</h2>
                </div>
                <AquaThrillSessionZoneSection
                  sessions={sessions}
                  onSessionsChange={setSessions}
                  zones={zones}
                  onZonesChange={setZones}
                  currency={pricing.currency || "THB"}
                />
              </div>
            )}

            {/* Step 5: Tour Itinerary */}
            {currentStep === 5 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-5-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Clock className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">5. Tour Itinerary &amp; Course Stops</h2>
                </div>
                <ItineraryTab itinerary={itinerary} onChange={setItinerary} />
              </div>
            )}

            {/* Step 6: Availability & Dates */}
            {currentStep === 6 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-6-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Calendar className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">6. Availability &amp; Capacity Overrides</h2>
                </div>
                <AvailabilityTab
                  data={availability}
                  onChange={(updates) => setAvailability((prev) => ({ ...prev, ...updates }))}
                />
              </div>
            )}

            {/* Step 7: Photos & Gallery */}
            {currentStep === 7 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-7-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <ImageIcon className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">7. Tour Photos &amp; Action Gallery</h2>
                </div>
                <MediaTab
                  data={media}
                  onChange={(updates) => setMedia((prev) => ({ ...prev, ...updates }))}
                />
              </div>
            )}

            {/* Step 8: Review & Publish */}
            {currentStep === 8 && (
              <JetskiReviewStep
                basicInfo={basicInfo}
                pricing={pricing}
                jetskis={jetskis}
                sessions={sessions}
                zones={zones}
                itinerary={itinerary}
                availability={availability}
                media={media}
                onGoToStep={(stepNumber) => {
                  setCurrentStep(stepNumber);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                validationIssues={collectValidationIssues()}
              />
            )}

            <WizardNavigationFooter
              currentStep={currentStep}
              totalSteps={JETSKI_WIZARD_STEPS.length}
              onPrevious={handlePrevious}
              onNext={handleNext}
              onSaveDraft={() => handleSave("DRAFT")}
              onPublish={() => handleSave("PUBLISHED")}
              isNextDisabled={!currentStepValidation.isValid}
              nextDisabledReason={currentStepValidation.reason}
              isSubmitting={isSubmitting}
              onCancel={() => router.push(toursHome)}
            />
          </div>

          {/* Right Column: Real-time Live Preview */}
          <div className="hidden lg:block lg:col-span-5 xl:col-span-5 sticky top-36">
            <JetskiLivePreview
              basicInfo={basicInfo}
              pricing={pricing}
              jetskis={jetskis}
              sessions={sessions}
              zones={zones}
              itinerary={itinerary}
              availability={availability}
              media={media}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
