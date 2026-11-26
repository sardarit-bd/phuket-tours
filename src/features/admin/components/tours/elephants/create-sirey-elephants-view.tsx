"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  HeartHandshake,
  Info,
  DollarSign,
  Clock,
  Calendar,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Sparkles,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorAlert } from "@/components/ui/alert";
import {
  useCreateAdminServiceMutation,
  useGetAdminServiceByIdQuery,
  useUpdateAdminServiceMutation,
} from "@/features/admin/api/admin-api";
import { BasicInfoTab, type BasicInfoFormData, slugify } from "../tour-editor/basic-info-tab";
import { PricingTab, type PricingFormData } from "../tour-editor/pricing-tab";
import { ItineraryTab } from "../tour-editor/itinerary-tab";
import { AvailabilityTab, type AvailabilityFormData } from "../tour-editor/availability-tab";
import { MediaTab, type MediaFormData } from "../tour-editor/media-tab";
import { WizardStepper, type WizardStepDef } from "../aquathrill/wizard-stepper";
import { WizardNavigationFooter } from "../aquathrill/wizard-navigation-footer";
import { SireyElephantsLivePreview } from "./sirey-elephants-live-preview";
import type { TourItineraryItem } from "@/features/admin/types/admin";

export interface ElephantProgramItem {
  id: string;
  name: string;
  programType: string;
  durationMinutes: number;
  adultPrice: number; // Selling Price (Adult)
  childPrice: number; // Selling Price (Child 4-11)
  netPriceAdult?: number; // Confidential Net Price (Adult)
  netPriceChild?: number; // Confidential Net Price (Child 4-11)
  transferIncluded: boolean;
  transferNotes?: string;
  operatingHours: string;
  activities: string[];
  isActive: boolean;
}

export interface ElephantPickupZoneItem {
  id: string;
  zoneName: string;
  surchargeAmount: number;
  surchargeUnit: "PER_PERSON" | "PER_BOOKING";
  minPax: number;
  applicableProgram: string; // "prog-2" or "ALL"
  notes?: string;
}

export const ELEPHANT_WIZARD_STEPS: WizardStepDef[] = [
  {
    number: 1,
    id: "info",
    title: "Sanctuary Information",
    shortTitle: "Information",
    description: "Sanctuary location, ethics & overview",
  },
  {
    number: 2,
    id: "programs",
    title: "Client Programs & Rates",
    shortTitle: "Programs",
    description: "Program 1 & 2 rates, durations & care",
  },
  {
    number: 3,
    id: "transfers",
    title: "Transfer & Surcharge Zones",
    shortTitle: "Transfers",
    description: "Program transfer policies & 8 remote zones",
  },
  {
    number: 4,
    id: "itinerary",
    title: "Program Schedule & Itinerary",
    shortTitle: "Schedule",
    description: "Operating hours, feeding & bath routines",
  },
  {
    number: 5,
    id: "availability",
    title: "Sessions & Capacity",
    shortTitle: "Sessions",
    description: "Daily operating sessions & group sizes",
  },
  {
    number: 6,
    id: "photos",
    title: "Sanctuary Photos",
    shortTitle: "Photos",
    description: "Ethical care & habitat gallery",
  },
  {
    number: 7,
    id: "review",
    title: "Review & Publish",
    shortTitle: "Review",
    description: "Verify contract rates & publish",
  },
];

// Contract specifications: Phuket Siray Elephant Care Camp Co., Ltd.
const INITIAL_ELEPHANTS_BASIC: BasicInfoFormData = {
  name: "Phuket Siray Elephant Care Camp Experience",
  slug: "phuket-siray-elephant-care-camp-experience",
  subtitle: "Ethical Non-Riding Sanctuary: Care, Feed & Beach Bathing",
  description:
    "Phuket Siray Elephant Care Camp Co., Ltd. is an ethical, non-riding sanctuary on Koh Sirey, Phuket. Guests can observe and connect with rescued Asian elephants in an ethical environment, prepare dietary vitamin balls, hand-feed fresh fruits, and participate in natural beach bathing and shower scrub routines.",
  destination: "Phuket",
  city: "Phuket",
  country: "Thailand",
  departurePoint: "Phuket Siray Elephant Care Camp, Koh Sirey",
  duration: "45 Mins – 2.5 Hours",
  durationCategory: "half-day",
  tourType: "cultural-sightseeing",
  groupSize: "1 to 20 Guests per Session",
  languages: ["English", "Thai"],
  providerName: "Phuket Siray Elephant Care Camp Co., Ltd.",
  providerId: "",
  badge: "Bestseller",
};

// Contract Exact Two Programs
export const CONTRACT_ELEPHANT_PROGRAMS: ElephantProgramItem[] = [
  {
    id: "prog-1",
    name: "Program 1: Feed and Care",
    programType: "Feeding, Vitamin Balls & Cafe Fruit Buffet",
    durationMinutes: 45,
    adultPrice: 900,
    childPrice: 900,
    netPriceAdult: 600,
    netPriceChild: 600,
    transferIncluded: false,
    transferNotes: "Transfer is not included. Guests arrive directly at camp.",
    operatingHours: "09:00 AM - 05:00 PM (Daily)",
    activities: [
      "Prepare healthy vitamin supplements & nutrient balls",
      "Hand-feed rescued elephants fresh fruits and seasonal vegetables",
      "Observe natural elephant communication & behaviors",
      "Complimentary seasonal fruit buffet and refreshments at Sea Cafe",
    ],
    isActive: true,
  },
  {
    id: "prog-2",
    name: "Program 2: Feed and Bathe at the Private Beach",
    programType: "Feed, Walk, Private Beach Bathing & Thai Buffet",
    durationMinutes: 150,
    adultPrice: 2900,
    childPrice: 2500,
    netPriceAdult: 1500,
    netPriceChild: 1200,
    transferIncluded: true,
    transferNotes: "Free transfer in select Phuket areas. 8 remote zones have surcharge.",
    operatingHours: "09:30 AM - 01:30 PM (Daily Morning Session)",
    activities: [
      "Prepare dietary vitamin balls and nutritional supplements",
      "Hand-feed elephants fresh bananas and nutrient treats",
      "Walk alongside gentle giants through natural green trails to private beach",
      "Bathing and splashing with elephants at the secluded private beach",
      "Gentle skin brushing and rain shower scrub with caretakers",
      "Complimentary seasonal fruits buffet & authentic Thai meal with panoramic sea view",
    ],
    isActive: true,
  },
];

// 8 Contract Surcharge Areas (THB 250 / Person, min 2 pax)
export const CONTRACT_SURCHARGE_ZONES: ElephantPickupZoneItem[] = [
  { id: "zone-layan", zoneName: "Layan", surchargeAmount: 250, surchargeUnit: "PER_PERSON", minPax: 2, applicableProgram: "prog-2", notes: "Min 2 people required" },
  { id: "zone-paklok", zoneName: "Paklok", surchargeAmount: 250, surchargeUnit: "PER_PERSON", minPax: 2, applicableProgram: "prog-2", notes: "Min 2 people required" },
  { id: "zone-yamu", zoneName: "Yamu", surchargeAmount: 250, surchargeUnit: "PER_PERSON", minPax: 2, applicableProgram: "prog-2", notes: "Min 2 people required" },
  { id: "zone-aopor", zoneName: "Ao Por", surchargeAmount: 250, surchargeUnit: "PER_PERSON", minPax: 2, applicableProgram: "prog-2", notes: "Min 2 people required" },
  { id: "zone-naithon", zoneName: "Naithon", surchargeAmount: 250, surchargeUnit: "PER_PERSON", minPax: 2, applicableProgram: "prog-2", notes: "Min 2 people required" },
  { id: "zone-airport", zoneName: "Airport (HKT)", surchargeAmount: 250, surchargeUnit: "PER_PERSON", minPax: 2, applicableProgram: "prog-2", notes: "Min 2 people required" },
  { id: "zone-naiyang", zoneName: "Naiyang", surchargeAmount: 250, surchargeUnit: "PER_PERSON", minPax: 2, applicableProgram: "prog-2", notes: "Min 2 people required" },
  { id: "zone-maikhao", zoneName: "Maikhao", surchargeAmount: 250, surchargeUnit: "PER_PERSON", minPax: 2, applicableProgram: "prog-2", notes: "Min 2 people required" },
];

const INITIAL_ELEPHANTS_PRICING: PricingFormData = {
  currency: "THB",
  basePrice: 900,
  discountedPrice: null,
  taxRate: 0,
  pricingTiers: [
    { tierName: "Adult Visitor (12+ yrs)", price: 900, description: "Program 1: 900 THB / Program 2: 2,900 THB" },
    { tierName: "Child Visitor (4-11 yrs)", price: 900, description: "Program 1: 900 THB / Program 2: 2,500 THB" },
    { tierName: "Infant (0-3 yrs)", price: 0, description: "Free complimentary admission" },
  ],
  highlights: [
    "Ethical non-riding sanctuary on scenic Koh Sirey, Phuket",
    "Hands-on dietary care: prepare vitamin nutrient balls & feed fresh bananas",
    "Exclusive private beach bathing & rain shower skin scrub in Program 2",
    "Panoramic sea view dining with seasonal fresh fruit buffet and Thai cuisine",
    "Infants (0-3) participate completely free of charge",
  ],
  included: [
    "Educational orientation and safety briefing by expert English-speaking mahout",
    "Fresh ingredients for vitamin balls, elephant fruits and supplements",
    "Clean rain shower facilities, rubber boots, and lockers",
    "Seasonal fruit buffet and Thai refreshments at Sea Cafe",
    "Accident insurance coverage during sanctuary visit",
  ],
  excluded: [
    "Hotel transfers for Program 1 (guests arrive directly at Koh Sirey camp)",
    "Remote zone transfer surcharges for Program 2 (THB 250/pax, min 2 pax)",
    "Gratuities and tips for sanctuary mahouts and caretakers",
    "Alcoholic beverages and personal souvenir purchases",
  ],
};

const INITIAL_ELEPHANTS_ITINERARY: TourItineraryItem[] = [
  {
    time: "09:00 AM",
    title: "Sanctuary Arrival & Welcome Briefing",
    description: "Welcome to Phuket Siray Elephant Care Camp. Meet your mahout guide and learn about our ethical non-riding care standards.",
  },
  {
    time: "09:30 AM",
    title: "Nutritional Vitamin Ball Making & Feeding",
    description: "Prepare healthy dietary supplements packed with vitamins, herbs, and fruits. Hand-feed the elephants and capture memorable photos.",
  },
  {
    time: "10:30 AM",
    title: "Jungle Walk & Private Beach Bathing (Program 2)",
    description: "Walk alongside rescued elephants to our private beach. Join them in refreshing sea bathing followed by a soothing skin scrub.",
  },
  {
    time: "12:00 PM",
    title: "Sea Cafe Fruit Buffet & Thai Lunch",
    description: "Relax at Sea Cafe overlooking the Andaman ocean with complimentary seasonal fresh fruits and authentic Thai cuisine.",
  },
];

const INITIAL_ELEPHANTS_AVAILABILITY: AvailabilityFormData = {
  scheduleDetails: {
    isDaily: true,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    timeSlots: ["09:00 AM - 05:00 PM (Program 1)", "09:30 AM - 01:30 PM (Program 2)"],
    operatingHours: "09:00 - 17:00",
  },
  capacity: 20,
  specificDates: [],
};

const INITIAL_ELEPHANTS_MEDIA: MediaFormData = {
  featuredImage: undefined,
  images: [],
};

export interface CreateSireyElephantsViewProps {
  tourId?: string;
  isEditMode?: boolean;
}

export function CreateSireyElephantsView({
  tourId,
  isEditMode = false,
}: CreateSireyElephantsViewProps = {}) {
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

  const [basicInfo, setBasicInfo] = React.useState<BasicInfoFormData>(INITIAL_ELEPHANTS_BASIC);
  const [programs, setPrograms] = React.useState<ElephantProgramItem[]>(CONTRACT_ELEPHANT_PROGRAMS);
  const [pickupZones, setPickupZones] = React.useState<ElephantPickupZoneItem[]>(CONTRACT_SURCHARGE_ZONES);
  const [pricing, setPricing] = React.useState<PricingFormData>(INITIAL_ELEPHANTS_PRICING);
  const [itinerary, setItinerary] = React.useState<TourItineraryItem[]>(INITIAL_ELEPHANTS_ITINERARY);
  const [availability, setAvailability] = React.useState<AvailabilityFormData>(INITIAL_ELEPHANTS_AVAILABILITY);
  const [media, setMedia] = React.useState<MediaFormData>(INITIAL_ELEPHANTS_MEDIA);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [persistedId, setPersistedId] = React.useState<string | null>(tourId || null);
  const [createService] = useCreateAdminServiceMutation();
  const [updateService] = useUpdateAdminServiceMutation();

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
        duration: meta.duration || "45 Mins – 2.5 Hours",
        durationCategory: meta.durationCategory || "half-day",
        tourType: meta.tourType || "cultural-sightseeing",
        groupSize: meta.groupSize || "",
        languages: meta.languages || ["English", "Thai"],
        providerName: tour.providerName || "Phuket Siray Elephant Care Camp Co., Ltd.",
        providerId: tour.providerId || "",
        badge: meta.badge || "",
      });

      if (tour.packages && tour.packages.length > 0) {
        setPrograms(
          tour.packages.map((pkg: any, idx: number) => {
            const fallbackProg = CONTRACT_ELEPHANT_PROGRAMS[idx] || CONTRACT_ELEPHANT_PROGRAMS[0];
            return {
              id: pkg.id,
              name: pkg.name,
              programType: pkg.description || fallbackProg.programType,
              durationMinutes: pkg.durationMinutes || fallbackProg.durationMinutes,
              adultPrice: pkg.sellingPrice || fallbackProg.adultPrice,
              childPrice: meta.programs?.[idx]?.childPrice ?? fallbackProg.childPrice,
              netPriceAdult: pkg.netPrice || fallbackProg.netPriceAdult,
              netPriceChild: meta.programs?.[idx]?.netPriceChild ?? fallbackProg.netPriceChild,
              transferIncluded: meta.programs?.[idx]?.transferIncluded ?? fallbackProg.transferIncluded,
              transferNotes: meta.programs?.[idx]?.transferNotes ?? fallbackProg.transferNotes,
              operatingHours: meta.programs?.[idx]?.operatingHours ?? fallbackProg.operatingHours,
              activities: meta.programs?.[idx]?.activities ?? fallbackProg.activities,
              isActive: pkg.isActive ?? true,
            };
          })
        );
      }

      setPricing((prev) => ({
        ...prev,
        currency: tour.pricingSummary?.currency || "THB",
        basePrice: tour.pricingSummary?.basePrice || prev.basePrice,
        discountedPrice: tour.pricingSummary?.discountedPrice ?? null,
        taxRate: tour.pricingSummary?.taxRate ?? 0,
        highlights: meta.highlights || prev.highlights,
        included: meta.included || prev.included,
        excluded: meta.excluded || prev.excluded,
        pricingTiers: meta.pricingTiers || prev.pricingTiers,
      }));

      if (meta.itinerary) setItinerary(meta.itinerary);
      if (meta.featuredImage || meta.images) {
        setMedia({
          featuredImage: meta.featuredImage || undefined,
          images: meta.images || [],
        });
      }
    }
  }, [isEditMode, tourDetailResponse]);

  const validateStep = (stepNumber: number): { isValid: boolean; reason?: string } => {
    switch (stepNumber) {
      case 1: {
        if (!basicInfo.name || basicInfo.name.trim().length < 3) {
          return { isValid: false, reason: "Sanctuary title is required (min 3 chars)." };
        }
        if (!basicInfo.destination) {
          return { isValid: false, reason: "Destination is required." };
        }
        return { isValid: true };
      }
      case 2: {
        const active = programs.filter((p) => p.isActive);
        if (active.length === 0) {
          return { isValid: false, reason: "At least one active sanctuary program is required." };
        }
        const invalid = active.find((p) => !p.name.trim() || p.adultPrice <= 0 || p.childPrice <= 0);
        if (invalid) {
          return { isValid: false, reason: "All active programs must have valid names, adult prices (> 0), and child prices (> 0)." };
        }
        return { isValid: true };
      }
      case 3:
      case 4:
        return { isValid: true };
      case 5: {
        if (!availability.capacity || availability.capacity < 1) {
          return { isValid: false, reason: "Sanctuary visitor capacity must be at least 1." };
        }
        return { isValid: true };
      }
      case 6:
        return { isValid: true };
      case 7: {
        for (let s = 1; s <= 6; s++) {
          const res = validateStep(s);
          if (!res.isValid) return res;
        }
        return { isValid: true };
      }
      default:
        return { isValid: true };
    }
  };

  const currentStepValidation = React.useMemo(() => {
    return validateStep(currentStep);
  }, [currentStep, basicInfo, programs, pricing, itinerary, availability, media]);

  const canNavigateToStep = (targetStep: number): boolean => {
    if (targetStep <= currentStep) return true;
    for (let s = 1; s < targetStep; s++) {
      if (!validateStep(s).isValid) return false;
    }
    return true;
  };

  const handleNext = () => {
    const val = validateStep(currentStep);
    if (!val.isValid) return;
    setCompletedSteps((prev) => (prev.includes(currentStep) ? prev : [...prev, currentStep]));
    const next = Math.min(ELEPHANT_WIZARD_STEPS.length, currentStep + 1);
    setCurrentStep(next);
    setHighestStepReached((prev) => Math.max(prev, next));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrevious = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSave = async (targetStatus: "DRAFT" | "PUBLISHED") => {
    if (targetStatus === "PUBLISHED") {
      const finalCheck = validateStep(7);
      if (!finalCheck.isValid) {
        setSubmitError(finalCheck.reason || "Please resolve required fields before publishing.");
        return;
      }
    } else {
      if (!basicInfo.name || basicInfo.name.trim().length < 3) {
        setSubmitError("Please enter a title to save draft.");
        return;
      }
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const effectiveSlug = basicInfo.slug.trim() || slugify(basicInfo.name.trim());
      const lowestPrice = programs.length > 0 ? Math.min(...programs.map((p) => p.adultPrice)) : pricing.basePrice;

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
        tourType: "cultural-sightseeing",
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
        programs: programs.map((p) => ({
          id: p.id,
          name: p.name,
          adultPrice: p.adultPrice,
          childPrice: p.childPrice,
          netPriceAdult: p.netPriceAdult,
          netPriceChild: p.netPriceChild,
          transferIncluded: p.transferIncluded,
          transferNotes: p.transferNotes,
          operatingHours: p.operatingHours,
          activities: p.activities,
        })),
        scheduleDetails: availability.scheduleDetails,
        operator: "Phuket Siray Elephant Care Camp Co., Ltd.",
        editorType: "SIREY_ELEPHANTS",
      };

      const payload = {
        name: basicInfo.name.trim(),
        description: basicInfo.description.trim() || undefined,
        type: "TOUR" as const,
        status: targetStatus,
        pricingType: "PER_PERSON" as const,
        providerName: basicInfo.providerName.trim() || "Phuket Siray Elephant Care Camp Co., Ltd.",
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
        packages: programs.map((p, idx) => ({
          name: p.name,
          description: p.programType,
          boatSize: undefined,
          durationMinutes: p.durationMinutes,
          minPax: 1,
          maxCapacity: 20,
          sellingPrice: p.adultPrice,
          netPrice: p.netPriceAdult || p.adultPrice,
          currency: pricing.currency || "THB",
          isActive: p.isActive,
          sortOrder: idx,
        })),
        timeSlots: [
          {
            name: "Program 1: Daily Continuous Care (09:00 - 17:00)",
            departureTime: "09:00 AM",
            capacity: availability.capacity,
            isActive: true,
            sortOrder: 0,
          },
          {
            name: "Program 2: Morning Beach Session (09:30 - 13:30)",
            departureTime: "09:30 AM",
            capacity: availability.capacity,
            isActive: true,
            sortOrder: 1,
          },
        ],
        pickupZones: [
          {
            zoneName: "Direct Arrival (Koh Sirey Camp)",
            description: "No transfer included. Recommended for Program 1 guests.",
            morningPickupTime: "09:00 AM - 16:30 PM",
            afternoonPickupTime: undefined,
            hasPrivateTransfer: false,
            privateTransferCharge: undefined,
            surchargeAmount: 0,
            surchargeUnit: "PER_PERSON" as const,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
          {
            zoneName: "Phuket Central Free Zones (Program 2)",
            description: "Phuket Town, Chalong, Koh Sirey free hotel transfer for Program 2.",
            morningPickupTime: "08:30 AM - 09:00 AM",
            afternoonPickupTime: undefined,
            hasPrivateTransfer: false,
            privateTransferCharge: undefined,
            surchargeAmount: 0,
            surchargeUnit: "PER_PERSON" as const,
            currency: "THB",
            isActive: true,
            sortOrder: 1,
          },
          ...pickupZones.map((z, idx) => ({
            zoneName: z.zoneName,
            description: `${z.notes || "Remote zone transfer"} (Applicable to Program 2)`,
            morningPickupTime: "08:00 AM - 08:30 AM",
            afternoonPickupTime: undefined,
            hasPrivateTransfer: false,
            privateTransferCharge: undefined,
            surchargeAmount: z.surchargeAmount,
            surchargeUnit: z.surchargeUnit,
            currency: "THB",
            isActive: true,
            sortOrder: idx + 2,
          })),
        ],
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
      setSubmitError(err?.data?.message || err?.message || "Failed to save elephant sanctuary package.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFB] py-4 sm:py-6 px-1 sm:px-2 lg:px-4" data-testid="create-sirey-elephants-page">
      <div className="mx-auto w-full max-w-[1500px] space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href={toursHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#74818A] hover:text-[#176779] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Tours Management</span>
          </Link>

          <span className="rounded-full bg-amber-50 text-amber-800 px-3 py-1 text-xs font-bold flex items-center gap-1.5 border border-amber-200">
            <HeartHandshake className="h-3.5 w-3.5 text-amber-600" />
            <span>{isEditMode ? "Sirey Elephants Sanctuary Editor" : "Sirey Elephants Sanctuary Creator"}</span>
          </span>
        </div>

        <div className="border-b border-[#E5EAED] pb-3">
          <h1 className="font-outfit text-2xl sm:text-3xl font-bold tracking-tight text-[#18282A]">
            {isEditMode ? "Edit Sirey Elephants Sanctuary Package" : "Create Sirey Elephants Sanctuary Package"}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#74818A]">
            Configure Phuket Siray Elephant Care Camp ethical programs, adult/child selling &amp; net rates, availability, and remote transfer zones.
          </p>
        </div>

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
          <ErrorAlert title="Unable to Save Sanctuary Package" description={submitError} />
        )}

        {/* Main Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
          <div className="lg:col-span-7 xl:col-span-7 space-y-6">
            {/* Step 1: Sanctuary Info */}
            {currentStep === 1 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Info className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">1. Sanctuary Information</h2>
                </div>
                <BasicInfoTab
                  data={basicInfo}
                  onChange={(updates) => setBasicInfo((prev) => ({ ...prev, ...updates }))}
                  errors={{}}
                  isEditMode={false}
                />
              </div>
            )}

            {/* Step 2: Contract Programs & Rates */}
            {currentStep === 2 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-5" data-testid="elephant-programs-step">
                <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                  <div className="flex items-center gap-2">
                    <HeartHandshake className="h-4 w-4 text-[#176779]" />
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      2. Client Contract Programs &amp; Rates
                    </h2>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                    Confidential Contract Rates
                  </span>
                </div>

                <div className="space-y-4">
                  {programs.map((p, idx) => (
                    <div
                      key={p.id}
                      className="p-5 rounded-2xl border border-[#E5EAED] bg-[#F8FAFB] space-y-4 shadow-2xs"
                      data-testid={`elephant-program-card-${p.id}`}
                    >
                      <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#176779] text-white text-xs font-bold">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-sm text-[#18282A]">{p.name}</span>
                        </div>
                        <span className="text-xs font-medium text-[#74818A] bg-white px-2.5 py-1 rounded-lg border border-[#E5EAED]">
                          Duration: {p.durationMinutes} mins
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Program Name
                          </label>
                          <Input
                            value={p.name}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPrograms((prev) =>
                                prev.map((item) => (item.id === p.id ? { ...item, name: val } : item))
                              );
                            }}
                            className="h-8 text-xs bg-white"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Operating Hours / Session
                          </label>
                          <Input
                            value={p.operatingHours}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPrograms((prev) =>
                                prev.map((item) => (item.id === p.id ? { ...item, operatingHours: val } : item))
                              );
                            }}
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                      </div>

                      {/* Selling Rates (Customer Visible) */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#176779]">
                            Customer Selling Price (THB)
                          </span>
                          <span className="text-[10px] text-slate-500">Public rates</span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-medium text-[#74818A] block mb-1">
                              Adult Selling Price
                            </label>
                            <Input
                              type="number"
                              value={p.adultPrice}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setPrograms((prev) =>
                                  prev.map((item) => (item.id === p.id ? { ...item, adultPrice: val } : item))
                                );
                              }}
                              className="h-8 text-xs bg-[#F8FAFB]"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-medium text-[#74818A] block mb-1">
                              Child Selling Price (4–11 yrs)
                            </label>
                            <Input
                              type="number"
                              value={p.childPrice}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setPrograms((prev) =>
                                  prev.map((item) => (item.id === p.id ? { ...item, childPrice: val } : item))
                                );
                              }}
                              className="h-8 text-xs bg-[#F8FAFB]"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Internal Confidential Net Rates */}
                      <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                            <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                            Internal Net Price (THB) — Never Disclosed
                          </span>
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                            Confidential
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-medium text-amber-900 block mb-1">
                              Adult Net Price
                            </label>
                            <Input
                              type="number"
                              value={p.netPriceAdult || 0}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setPrograms((prev) =>
                                  prev.map((item) => (item.id === p.id ? { ...item, netPriceAdult: val } : item))
                                );
                              }}
                              className="h-8 text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-medium text-amber-900 block mb-1">
                              Child Net Price (4–11 yrs)
                            </label>
                            <Input
                              type="number"
                              value={p.netPriceChild || 0}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setPrograms((prev) =>
                                  prev.map((item) => (item.id === p.id ? { ...item, netPriceChild: val } : item))
                                );
                              }}
                              className="h-8 text-xs bg-white"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Transfer Remark for this program */}
                      <div className="text-xs space-y-1">
                        <label className="text-[11px] font-semibold text-[#74818A] block">
                          Contract Transfer Policy
                        </label>
                        <p className="p-2.5 rounded-lg bg-white border border-[#E5EAED] text-slate-700 text-xs">
                          {p.transferNotes}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step 3: Transfer & Surcharge Zones */}
            {currentStep === 3 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-5" data-testid="elephant-transfers-step">
                <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#176779]" />
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      3. Transfer Policies &amp; Surcharge Zones
                    </h2>
                  </div>
                  <span className="text-[11px] font-semibold text-[#176779] bg-[#EBF7F5] px-2.5 py-1 rounded-full">
                    8 Contract Remote Zones
                  </span>
                </div>

                <div className="space-y-3 text-xs leading-relaxed">
                  <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/60 text-blue-900">
                    <strong className="block text-sm mb-1 text-blue-950">Program 1 Transfer Rule:</strong>
                    Transfer is <strong>NOT included</strong>. Guests make their own way to Koh Sirey Elephant Care Camp.
                  </div>

                  <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/60 text-emerald-900">
                    <strong className="block text-sm mb-1 text-emerald-950">Program 2 Transfer Rule:</strong>
                    <strong>Free transfer</strong> is provided in select Phuket areas (Phuket Town, Koh Sirey, Chalong). An additional surcharge applies to the 8 remote zones below:
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#18282A] uppercase tracking-wider block">
                    8 Remote Surcharge Zones (THB 250 / Person, Min 2 Pax)
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {pickupZones.map((zone) => (
                      <div
                        key={zone.id}
                        className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-bold text-[#18282A] block">{zone.zoneName}</span>
                          <span className="text-[10px] text-[#74818A]">{zone.notes} • Program 2</span>
                        </div>
                        <span className="font-mono font-bold text-[#176779] bg-white px-2.5 py-1 rounded-lg border border-[#E5EAED]">
                          +{zone.surchargeAmount} THB/pax
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Schedule & Routines */}
            {currentStep === 4 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Clock className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">4. Sanctuary Schedule &amp; Routines</h2>
                </div>
                <ItineraryTab itinerary={itinerary} onChange={setItinerary} />
              </div>
            )}

            {/* Step 5: Sessions & Capacity */}
            {currentStep === 5 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Calendar className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">5. Visitor Sessions &amp; Capacity</h2>
                </div>
                <AvailabilityTab
                  data={availability}
                  onChange={(updates) => setAvailability((prev) => ({ ...prev, ...updates }))}
                />
              </div>
            )}

            {/* Step 6: Habitat Photos */}
            {currentStep === 6 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <ImageIcon className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">6. Sanctuary Habitat Photos</h2>
                </div>
                <MediaTab
                  data={media}
                  onChange={(updates) => setMedia((prev) => ({ ...prev, ...updates }))}
                />
              </div>
            )}

            {/* Step 7: Review & Publish */}
            {currentStep === 7 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="elephants-review-step">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <CheckCircle2 className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">7. Review Contract Specifications &amp; Publish</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#F8FAFB] p-4 rounded-xl space-y-1">
                    <span className="text-[#74818A] block">Sanctuary Experience</span>
                    <span className="font-bold text-[#18282A] text-sm">{basicInfo.name}</span>
                    <span className="text-[#74818A] block">{basicInfo.providerName} • {basicInfo.destination}</span>
                  </div>
                  <div className="bg-[#F8FAFB] p-4 rounded-xl space-y-1">
                    <span className="text-[#74818A] block">Programs Configured</span>
                    <span className="font-bold text-[#176779] text-sm">{programs.length} Contract Programs</span>
                    <span className="text-[#74818A] block">
                      Program 1: 900 THB | Program 2: 2,900 THB Adult
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 text-xs text-amber-900">
                  <strong className="block mb-1 font-bold">Confidential Net Rate Assurance:</strong>
                  Net rates (Program 1: 600/600 THB; Program 2: 1,500/1,200 THB) are stored in secure admin metadata and sanitized from customer public APIs.
                </div>
              </div>
            )}

            <WizardNavigationFooter
              currentStep={currentStep}
              totalSteps={ELEPHANT_WIZARD_STEPS.length}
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

          {/* Right Column: Live Customer Preview */}
          <div className="hidden lg:block lg:col-span-5 xl:col-span-5 sticky top-36">
            <SireyElephantsLivePreview
              basicInfo={basicInfo}
              pricing={pricing}
              programs={programs}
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
