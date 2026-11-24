"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Ship,
  Info,
  DollarSign,
  Compass,
  Calendar,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Eye,
  Clock,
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
import {
  AquaThrillLivePreview,
  type AquaThrillBoatOptionItem,
  type AquaThrillDepartureSessionItem,
  type AquaThrillPickupZoneItem,
} from "./aquathrill-live-preview";
import { AquaThrillBoatSection } from "./aquathrill-boat-section";
import { AquaThrillSessionZoneSection } from "./aquathrill-session-zone-section";
import { WizardStepper, WIZARD_STEPS } from "./wizard-stepper";
import { WizardNavigationFooter } from "./wizard-navigation-footer";
import { AquaThrillReviewStep } from "./aquathrill-review-step";
import type { TourItineraryItem } from "@/features/admin/types/admin";

export const INITIAL_AQUATHRILL_BASIC: BasicInfoFormData = {
  name: "AquaThrill Speedboat Charter",
  slug: "aquathrill-speedboat-charter",
  subtitle: "Self-Drive & Captained Private Speedboat Adventure",
  description:
    "Experience the thrilling freedom of captaining your own private speedboat in Phuket. Explore hidden lagoons, pristine beaches, and turquoise waters at your own pace with state-of-the-art navigation and safety gear.",
  destination: "Phuket",
  city: "Phuket",
  country: "Thailand",
  departurePoint: "Royal Phuket Marina / Chalong Pier",
  duration: "1 to 4 Hours",
  durationCategory: "half-day",
  tourType: "water-activities",
  groupSize: "1 to 6 Travelers per Boat",
  languages: ["English", "Thai"],
  providerName: "AquaThrill",
  providerId: "",
  badge: "Popular",
};

export const INITIAL_AQUATHRILL_PRICING: PricingFormData = {
  currency: "THB",
  basePrice: 3500,
  discountedPrice: null,
  taxRate: 7,
  pricingTiers: [
    { tierName: "12 Ft Speedboat (1-2 Pax)", price: 3500, description: "60 minutes self-drive charter" },
    { tierName: "14 Ft Speedboat (1-4 Pax)", price: 7500, description: "120 minutes self-drive charter" },
    { tierName: "17 Ft Speedboat (1-6 Pax)", price: 12500, description: "240 minutes self-drive charter" },
  ],
  highlights: [
    "Captain your own private high-performance speedboat (No license required, safety briefing provided)",
    "Available in 12 Ft, 14 Ft, and 17 Ft hull configurations with modern Yamaha outboards",
    "Choice of morning or afternoon departure sessions with pier arrival coordination",
    "Complimentary hotel round-trip transfer in designated zones & optional private transfer upgrade",
    "Complete safety equipment, life vests, snorkel masks, and comprehensive marine insurance",
  ],
  included: [
    "Private speedboat charter with fuel and navigation GPS",
    "Professional pier safety orientation and driving briefing",
    "Hotel pickup & drop-off transfers in designated Phuket areas",
    "Snorkeling gear, fresh drinking water, and ice box",
    "Marine accident travel insurance coverage",
  ],
  excluded: [
    "National Park entry fees (if visiting marine park islands)",
    "Personal expenses and crew gratuities",
    "Alcoholic beverages",
  ],
};

export const INITIAL_AQUATHRILL_BOATS: AquaThrillBoatOptionItem[] = [
  {
    id: "boat-init-1",
    name: "12 Ft Speedboat Charter (60 Min)",
    boatSize: "12 Ft",
    durationMinutes: 60,
    minPax: 1,
    maxCapacity: 2,
    sellingPrice: 3500,
    netPrice: 2800,
    currency: "THB",
    isActive: true,
    sortOrder: 0,
    description: "Compact & agile 12-foot private speedboat charter for up to 2 passengers.",
  },
  {
    id: "boat-init-2",
    name: "12 Ft Speedboat Charter (120 Min)",
    boatSize: "12 Ft",
    durationMinutes: 120,
    minPax: 1,
    maxCapacity: 2,
    sellingPrice: 5500,
    netPrice: 4400,
    currency: "THB",
    isActive: true,
    sortOrder: 1,
    description: "Extended 2-hour 12-foot private speedboat charter for up to 2 passengers.",
  },
  {
    id: "boat-init-3",
    name: "14 Ft Speedboat Charter (120 Min)",
    boatSize: "14 Ft",
    durationMinutes: 120,
    minPax: 1,
    maxCapacity: 4,
    sellingPrice: 7500,
    netPrice: 6000,
    currency: "THB",
    isActive: true,
    sortOrder: 2,
    description: "Mid-size 14-foot private speedboat charter for families and small groups up to 4 passengers.",
  },
  {
    id: "boat-init-4",
    name: "17 Ft Speedboat Charter (240 Min)",
    boatSize: "17 Ft",
    durationMinutes: 240,
    minPax: 1,
    maxCapacity: 6,
    sellingPrice: 12500,
    netPrice: 10000,
    currency: "THB",
    isActive: true,
    sortOrder: 3,
    description: "Flagship 17-foot private speedboat charter for groups up to 6 passengers.",
  },
];

export const INITIAL_AQUATHRILL_SESSIONS: AquaThrillDepartureSessionItem[] = [
  {
    id: "session-init-1",
    name: "Morning Departure",
    departureTime: "09:00",
    capacity: 25,
    isActive: true,
    sortOrder: 0,
  },
  {
    id: "session-init-2",
    name: "Afternoon Departure",
    departureTime: "13:30",
    capacity: 25,
    isActive: true,
    sortOrder: 1,
  },
];

export const INITIAL_AQUATHRILL_ZONES: AquaThrillPickupZoneItem[] = [
  {
    id: "zone-init-1",
    zoneName: "Patong, Kalim, Tri Trang",
    morningPickupTime: "07:30",
    afternoonPickupTime: "12:30",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 0,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 0,
    description: "Free round-trip transfer included",
  },
  {
    id: "zone-init-2",
    zoneName: "Kata, Karon",
    morningPickupTime: "07:15",
    afternoonPickupTime: "12:15",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 0,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 1,
    description: "Free round-trip transfer included",
  },
  {
    id: "zone-init-3",
    zoneName: "Laguna, Bangtao, Surin Beach",
    morningPickupTime: "07:30",
    afternoonPickupTime: "12:00",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 250,
    surchargeUnit: "PER_PERSON",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 2,
    description: "THB 250 / Person",
  },
  {
    id: "zone-init-4",
    zoneName: "Maikhao, Nai Yang, Nai Thon",
    morningPickupTime: "07:00",
    afternoonPickupTime: "12:00",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 2000,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 3,
    description: "THB 2,000 / Van",
  },
];

export const INITIAL_AQUATHRILL_ITINERARY: TourItineraryItem[] = [
  {
    day: 1,
    time: "07:30 - 08:30",
    title: "Hotel Pickup & Transfer to Marina",
    description: "Air-conditioned van collects travelers and transfers them to the departure pier.",
  },
  {
    day: 1,
    time: "08:30 - 09:00",
    title: "Pier Check-In & Comprehensive Safety Orientation",
    description: "Meet instructors, receive life vests, radio check, and self-drive controls briefing.",
  },
  {
    day: 1,
    time: "09:00 - 11:30",
    title: "Speedboat Charter & Island Exploring",
    description: "Cruise coastal Phuket waters, stop for swimming and snorkeling in emerald bays.",
  },
  {
    day: 1,
    time: "11:30 - 12:30",
    title: "Return to Pier & Hotel Drop-Off",
    description: "Dock speedboat, check out, and return transfer to your hotel lobby.",
  },
];

export const INITIAL_AQUATHRILL_AVAILABILITY: AvailabilityFormData = {
  scheduleDetails: {
    isDaily: true,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    timeSlots: ["09:00", "13:30"],
    operatingHours: "08:00 - 18:00",
  },
  capacity: 25,
  specificDates: [],
};

export const INITIAL_AQUATHRILL_MEDIA: MediaFormData = {
  featuredImage: undefined,
  images: [],
};

export interface CreateAquathrillViewProps {
  tourId?: string;
  isEditMode?: boolean;
}

export function CreateAquathrillView({ tourId, isEditMode = false }: CreateAquathrillViewProps = {}) {
  const router = useRouter();

  // If in edit mode, fetch existing tour details
  const { data: tourDetailResponse, isLoading: isLoadingTour } = useGetAdminServiceByIdQuery(
    tourId || "",
    { skip: !tourId }
  );

  // Step Management (1 to 8)
  const [currentStep, setCurrentStep] = React.useState<number>(1);
  const [highestStepReached, setHighestStepReached] = React.useState<number>(1);
  const [completedSteps, setCompletedSteps] = React.useState<number[]>([]);
  const [isMobilePreviewOpen, setIsMobilePreviewOpen] = React.useState<boolean>(false);

  // Master Form State
  const [basicInfo, setBasicInfo] = React.useState<BasicInfoFormData>(INITIAL_AQUATHRILL_BASIC);
  const [boats, setBoats] = React.useState<AquaThrillBoatOptionItem[]>(INITIAL_AQUATHRILL_BOATS);
  const [sessions, setSessions] = React.useState<AquaThrillDepartureSessionItem[]>(INITIAL_AQUATHRILL_SESSIONS);
  const [zones, setZones] = React.useState<AquaThrillPickupZoneItem[]>(INITIAL_AQUATHRILL_ZONES);
  const [pricing, setPricing] = React.useState<PricingFormData>(INITIAL_AQUATHRILL_PRICING);
  const [itinerary, setItinerary] = React.useState<TourItineraryItem[]>(INITIAL_AQUATHRILL_ITINERARY);
  const [availability, setAvailability] = React.useState<AvailabilityFormData>(INITIAL_AQUATHRILL_AVAILABILITY);
  const [media, setMedia] = React.useState<MediaFormData>(INITIAL_AQUATHRILL_MEDIA);

  // Mutation and Submission States
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [persistedId, setPersistedId] = React.useState<string | null>(tourId || null);

  // Prepopulate existing tour data in edit mode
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
        duration: meta.duration || "1 to 4 Hours",
        durationCategory: meta.durationCategory || "half-day",
        tourType: meta.tourType || "water-activities",
        groupSize: meta.groupSize || "",
        languages: meta.languages || ["English", "Thai"],
        providerName: tour.providerName || "AquaThrill",
        providerId: tour.providerId || "",
        badge: meta.badge || "",
      });

      if (tour.packages && tour.packages.length > 0) {
        setBoats(
          tour.packages.map((pkg: any) => ({
            id: pkg.id,
            name: pkg.name,
            description: pkg.description || "",
            boatSize: pkg.boatSize || "12 Ft",
            durationMinutes: pkg.durationMinutes || 60,
            minPax: pkg.minPax || 1,
            maxCapacity: pkg.maxCapacity || 2,
            sellingPrice: pkg.sellingPrice || 0,
            netPrice: pkg.netPrice || 0,
            currency: pkg.currency || "THB",
            isActive: pkg.isActive ?? true,
            sortOrder: pkg.sortOrder || 0,
          }))
        );
      }

      if (tour.timeSlots && tour.timeSlots.length > 0) {
        setSessions(
          tour.timeSlots.map((ts: any) => ({
            id: ts.id,
            name: ts.name,
            departureTime: ts.departureTime,
            capacity: ts.capacity,
            isActive: ts.isActive ?? true,
            sortOrder: ts.sortOrder || 0,
          }))
        );
      }

      if (tour.pickupZones && tour.pickupZones.length > 0) {
        setZones(
          tour.pickupZones.map((pz: any) => ({
            id: pz.id,
            zoneName: pz.zoneName,
            description: pz.description || "",
            morningPickupTime: pz.morningPickupTime || "07:30",
            afternoonPickupTime: pz.afternoonPickupTime || "12:30",
            hasPrivateTransfer: pz.hasPrivateTransfer ?? true,
            privateTransferCharge: pz.privateTransferCharge || 1600,
            morningPierArrival: pz.morningPierArrival || "08:30 AM",
            afternoonPierArrival: pz.afternoonPierArrival || "12:30 PM",
            surchargeAmount: pz.surchargeAmount || 0,
            surchargeUnit: pz.surchargeUnit || "PER_BOOKING",
            currency: pz.currency || "THB",
            isActive: pz.isActive ?? true,
            sortOrder: pz.sortOrder || 0,
          }))
        );
      }

      setPricing((prev) => ({
        ...prev,
        currency: tour.pricingSummary?.currency || "THB",
        basePrice: tour.pricingSummary?.basePrice || prev.basePrice,
        discountedPrice: tour.pricingSummary?.discountedPrice ?? null,
        taxRate: tour.pricingSummary?.taxRate ?? 7,
        highlights: meta.highlights || prev.highlights,
        included: meta.included || prev.included,
        excluded: meta.excluded || prev.excluded,
      }));

      if (meta.itinerary) {
        setItinerary(meta.itinerary);
      }

      if (meta.featuredImage || meta.images) {
        setMedia({
          featuredImage: meta.featuredImage || undefined,
          images: meta.images || [],
        });
      }
    }
  }, [isEditMode, tourDetailResponse]);

  const [createService] = useCreateAdminServiceMutation();
  const [updateService] = useUpdateAdminServiceMutation();

  // Step-Specific Validation Rules
  const validateStep = (stepNumber: number): { isValid: boolean; reason?: string } => {
    switch (stepNumber) {
      case 1: {
        if (!basicInfo.name || basicInfo.name.trim().length < 3) {
          return { isValid: false, reason: "Tour name is required and must be at least 3 characters." };
        }
        if (!basicInfo.destination || !basicInfo.destination.trim()) {
          return { isValid: false, reason: "Destination is required." };
        }
        if (!basicInfo.duration || !basicInfo.duration.trim()) {
          return { isValid: false, reason: "Tour duration is required." };
        }
        return { isValid: true };
      }
      case 2: {
        const activeBoats = boats.filter((b) => b.isActive);
        if (activeBoats.length === 0) {
          return { isValid: false, reason: "At least one active speedboat option is required." };
        }
        const invalidBoat = activeBoats.find((b) => !b.name.trim() || b.sellingPrice <= 0 || b.maxCapacity <= 0);
        if (invalidBoat) {
          return { isValid: false, reason: "All boat options must have a valid name, capacity, and selling price (> 0)." };
        }
        return { isValid: true };
      }
      case 3: {
        if (!pricing.currency || !pricing.currency.trim()) {
          return { isValid: false, reason: "Currency is required." };
        }
        return { isValid: true };
      }
      case 4: {
        const activeSessions = sessions.filter((s) => s.isActive);
        if (activeSessions.length === 0) {
          return { isValid: false, reason: "Please configure at least one active departure session." };
        }
        return { isValid: true };
      }
      case 5: {
        // Itinerary is optional
        return { isValid: true };
      }
      case 6: {
        if (!availability.capacity || availability.capacity < 1) {
          return { isValid: false, reason: "Standard passenger capacity must be at least 1." };
        }
        return { isValid: true };
      }
      case 7: {
        // Photos optional
        return { isValid: true };
      }
      case 8: {
        // Cross-step final review check
        for (let s = 1; s <= 7; s++) {
          const res = validateStep(s);
          if (!res.isValid) {
            return { isValid: false, reason: `Step ${s} has unresolved requirements: ${res.reason}` };
          }
        }
        return { isValid: true };
      }
      default:
        return { isValid: true };
    }
  };

  // Current Step Validation State
  const currentStepValidation = React.useMemo(() => {
    return validateStep(currentStep);
  }, [currentStep, basicInfo, boats, sessions, zones, pricing, itinerary, availability, media]);

  // Aggregate validation issues across all steps for Review step
  const allValidationIssues = React.useMemo(() => {
    const issues: { step: number; stepTitle: string; message: string }[] = [];
    for (const step of WIZARD_STEPS) {
      if (step.number === 8) continue;
      const res = validateStep(step.number);
      if (!res.isValid && res.reason) {
        issues.push({
          step: step.number,
          stepTitle: step.title,
          message: res.reason,
        });
      }
    }
    return issues;
  }, [basicInfo, boats, sessions, zones, pricing, itinerary, availability, media]);

  // Navigation handlers
  const canNavigateToStep = (targetStep: number): boolean => {
    if (targetStep === currentStep) return true;
    if (targetStep < currentStep) return true; // Always allow going back

    // To navigate forward, all intervening steps must be valid
    for (let s = 1; s < targetStep; s++) {
      if (!validateStep(s).isValid) {
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    const validation = validateStep(currentStep);
    if (!validation.isValid) return;

    setCompletedSteps((prev) => (prev.includes(currentStep) ? prev : [...prev, currentStep]));
    const nextStep = Math.min(WIZARD_STEPS.length, currentStep + 1);
    setCurrentStep(nextStep);
    setHighestStepReached((prev) => Math.max(prev, nextStep));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrevious = () => {
    const prevStep = Math.max(1, currentStep - 1);
    setCurrentStep(prevStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectStep = (targetStep: number) => {
    if (canNavigateToStep(targetStep)) {
      setCurrentStep(targetStep);
      setHighestStepReached((prev) => Math.max(prev, targetStep));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Full Atomic Persistence
  const handleSave = async (targetStatus: "DRAFT" | "PUBLISHED") => {
    // For publish, enforce all steps valid
    if (targetStatus === "PUBLISHED") {
      const finalCheck = validateStep(8);
      if (!finalCheck.isValid) {
        setSubmitError(finalCheck.reason || "Please resolve all required fields before publishing.");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    } else {
      // For draft, at least tour name is required
      if (!basicInfo.name || basicInfo.name.trim().length < 3) {
        setSubmitError("Please enter a tour name of at least 3 characters to save a draft.");
        setCurrentStep(1);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const effectiveSlug = basicInfo.slug.trim() || slugify(basicInfo.name.trim());
      const effectiveLowestPrice =
        boats.length > 0 ? Math.min(...boats.map((b) => b.sellingPrice)) : pricing.basePrice;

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
        tourType: basicInfo.tourType,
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
        operator: "AquaThrill",
        editorType: "AQUATHRILL",
      };

      const payload = {
        name: basicInfo.name.trim(),
        description: basicInfo.description.trim() || undefined,
        type: "TOUR" as const,
        status: targetStatus,
        pricingType: "PER_PACKAGE" as const,
        providerName: basicInfo.providerName.trim() || "AquaThrill",
        providerId: basicInfo.providerId.trim() || undefined,
        metadata,
        pricing: {
          currency: pricing.currency || "THB",
          basePrice: effectiveLowestPrice,
          discountedPrice: pricing.discountedPrice ?? null,
          taxRate: pricing.taxRate ?? 0,
        },
        availability: availability.specificDates.map((d) => ({
          date: d.date,
          isAvailable: d.isAvailable,
          capacity: d.capacity !== undefined ? d.capacity : availability.capacity,
        })),
        packages: boats.map((b, idx) => ({
          name: b.name,
          description: b.description,
          boatSize: b.boatSize,
          durationMinutes: b.durationMinutes,
          minPax: b.minPax,
          maxCapacity: b.maxCapacity,
          sellingPrice: b.sellingPrice,
          netPrice: b.netPrice,
          currency: b.currency || "THB",
          isActive: b.isActive,
          sortOrder: idx,
        })),
        timeSlots: sessions.map((s, idx) => ({
          name: s.name,
          departureTime: s.departureTime,
          capacity: s.capacity,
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
          currency: z.currency || "THB",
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
        if (res.data?.id) {
          setPersistedId(res.data.id);
        }
      }

      // Navigate back to Admin Tours dashboard
      router.push("/dashboard/admin/tours");
    } catch (err: any) {
      setSubmitError(
        err?.data?.message || err?.message || "Failed to save AquaThrill speedboat tour. Please review form entries."
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFB] py-4 sm:py-6 px-1 sm:px-2 lg:px-4" data-testid="create-aquathrill-page">
      <div className="mx-auto w-full max-w-[1600px] space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard/admin/tours"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#74818A] hover:text-[#176779] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Tours Management</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#E8F8F5] text-[#176779] px-2.5 py-0.5 text-xs font-bold flex items-center gap-1">
              <Ship className="h-3 w-3" />
              <span>AquaThrill Speedboat Wizard</span>
            </span>
            {/* Mobile preview toggle button */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsMobilePreviewOpen((prev) => !prev)}
              className="lg:hidden text-xs font-semibold h-7 text-[#176779] border-[#176779]/30"
            >
              <Eye className="h-3.5 w-3.5 mr-1" />
              {isMobilePreviewOpen ? "Hide Preview" : "Live Preview"}
            </Button>
          </div>
        </div>

        {/* Page Header */}
        <div className="border-b border-[#E5EAED] pb-3">
          <h1 className="font-outfit text-2xl sm:text-3xl font-bold tracking-tight text-[#18282A]">
            Create AquaThrill Speedboat Tour
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#74818A]">
            Step-by-step creation wizard for speedboat packages, departure sessions, pickup zones, and rates.
          </p>
        </div>

        {/* Sticky Stepper Progress Bar Navigation (sticks below fixed DashboardTopbar h-16 = 64px) */}
        <div className="sticky top-16 z-20 -mx-1 sm:-mx-2 lg:-mx-4 px-1 sm:px-2 lg:px-4 py-2 bg-[#F8FAFB]/95 backdrop-blur-xs transition-all">
          <WizardStepper
            currentStep={currentStep}
            highestStepReached={highestStepReached}
            completedSteps={completedSteps}
            onSelectStep={handleSelectStep}
            canNavigateToStep={canNavigateToStep}
          />
        </div>

        {/* Error notification banner */}
        {submitError && (
          <ErrorAlert
            title="Unable to Complete Submission"
            description={submitError}
          />
        )}

        {/* Mobile Collapsible Preview */}
        {isMobilePreviewOpen && (
          <div className="lg:hidden rounded-2xl border border-[#E5EAED] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF2F3] mb-3">
              <h3 className="font-outfit text-sm font-bold text-[#18282A] flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-[#176779]" />
                Customer Live Preview
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsMobilePreviewOpen(false)}
                className="text-xs h-6 px-2 text-[#74818A]"
              >
                Close
              </Button>
            </div>
            <AquaThrillLivePreview
              basicInfo={basicInfo}
              pricing={pricing}
              boats={boats}
              sessions={sessions}
              zones={zones}
              itinerary={itinerary}
              availability={availability}
              media={media}
            />
          </div>
        )}

        {/* Main Two-Column Layout (Optimized: Form ~60% col-span-7, Preview ~40% col-span-5) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
          {/* Left Column: Current Wizard Step Only (~60% width) */}
          <div className="lg:col-span-7 xl:col-span-7 space-y-6">
            {/* Step 1: Tour Information */}
            {currentStep === 1 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-1-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Info className="h-4 w-4 text-[#176779]" />
                  <div>
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      Step 1 — Tour Information
                    </h2>
                    <p className="text-xs text-[#74818A]">
                      Define tour name, destination, duration, category, and languages.
                    </p>
                  </div>
                </div>
                <BasicInfoTab
                  data={basicInfo}
                  onChange={(updates) => setBasicInfo((prev) => ({ ...prev, ...updates }))}
                  errors={{}}
                  isEditMode={false}
                />
              </div>
            )}

            {/* Step 2: Speedboat Options */}
            {currentStep === 2 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-2-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Ship className="h-4 w-4 text-[#176779]" />
                  <div>
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      Step 2 — Speedboat Options &amp; Booking
                    </h2>
                    <p className="text-xs text-[#74818A]">
                      Add boat variants (12 Ft, 14 Ft, 17 Ft), passenger capacity, duration, and selling/net prices.
                    </p>
                  </div>
                </div>
                <AquaThrillBoatSection
                  boats={boats}
                  onChange={setBoats}
                  currency={pricing.currency || "THB"}
                />
              </div>
            )}

            {/* Step 3: Pricing & Inclusions */}
            {currentStep === 3 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-3-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <DollarSign className="h-4 w-4 text-[#176779]" />
                  <div>
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      Step 3 — Pricing &amp; Inclusions
                    </h2>
                    <p className="text-xs text-[#74818A]">
                      Configure currency, tax rate, key tour highlights, what is included and excluded.
                    </p>
                  </div>
                </div>
                <PricingTab
                  data={pricing}
                  onChange={(updates) => setPricing((prev) => ({ ...prev, ...updates }))}
                  errors={{}}
                />
              </div>
            )}

            {/* Step 4: Departure & Pickup Configuration */}
            {currentStep === 4 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-4-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Compass className="h-4 w-4 text-[#176779]" />
                  <div>
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      Step 4 — Departure &amp; Pickup Configuration
                    </h2>
                    <p className="text-xs text-[#74818A]">
                      Set morning and afternoon departure sessions, pier arrivals, and pickup zone surcharges.
                    </p>
                  </div>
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
                  <div>
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      Step 5 — Tour Itinerary
                    </h2>
                    <p className="text-xs text-[#74818A]">
                      Add and reorder activities, departure briefings, island stops, and hotel return times.
                    </p>
                  </div>
                </div>
                <ItineraryTab
                  itinerary={itinerary}
                  onChange={setItinerary}
                />
              </div>
            )}

            {/* Step 6: Availability & Dates */}
            {currentStep === 6 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-6-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Calendar className="h-4 w-4 text-[#176779]" />
                  <div>
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      Step 6 — Availability &amp; Dates
                    </h2>
                    <p className="text-xs text-[#74818A]">
                      Configure operating days, standard capacity, operating hours, and date-specific overrides.
                    </p>
                  </div>
                </div>
                <AvailabilityTab
                  data={availability}
                  onChange={(updates) => setAvailability((prev) => ({ ...prev, ...updates }))}
                />
              </div>
            )}

            {/* Step 7: Tour Photos */}
            {currentStep === 7 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-7-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <ImageIcon className="h-4 w-4 text-[#176779]" />
                  <div>
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      Step 7 — Tour Photos
                    </h2>
                    <p className="text-xs text-[#74818A]">
                      Upload photos, select cover image, and manage the customer tour gallery.
                    </p>
                  </div>
                </div>
                <MediaTab
                  data={media}
                  onChange={(updates) => setMedia((prev) => ({ ...prev, ...updates }))}
                />
              </div>
            )}

            {/* Step 8: Review & Publish */}
            {currentStep === 8 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="wizard-step-8-content">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <CheckCircle2 className="h-4 w-4 text-[#176779]" />
                  <div>
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      Step 8 — Review &amp; Publish
                    </h2>
                    <p className="text-xs text-[#74818A]">
                      Review all configured specifications, check validation status, and publish or save as draft.
                    </p>
                  </div>
                </div>
                <AquaThrillReviewStep
                  basicInfo={basicInfo}
                  pricing={pricing}
                  boats={boats}
                  sessions={sessions}
                  zones={zones}
                  itinerary={itinerary}
                  availability={availability}
                  media={media}
                  onGoToStep={handleSelectStep}
                  validationIssues={allValidationIssues}
                />
              </div>
            )}

            {/* Shared Navigation Footer */}
            <WizardNavigationFooter
              currentStep={currentStep}
              totalSteps={WIZARD_STEPS.length}
              onPrevious={handlePrevious}
              onNext={handleNext}
              onSaveDraft={() => handleSave("DRAFT")}
              onPublish={() => handleSave("PUBLISHED")}
              isNextDisabled={!currentStepValidation.isValid}
              nextDisabledReason={currentStepValidation.reason}
              isSubmitting={isSubmitting}
              onCancel={() => router.push("/dashboard/admin/tours")}
            />
          </div>

          {/* Right Column: Live Tour Preview (Desktop Sticky - sticks below topbar 64px + stepper ~90px = top-40) */}
          <div className="hidden lg:block lg:col-span-5 xl:col-span-5 sticky top-36">
            <AquaThrillLivePreview
              basicInfo={basicInfo}
              pricing={pricing}
              boats={boats}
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
