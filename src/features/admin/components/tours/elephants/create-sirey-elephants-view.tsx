"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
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
  adultPrice: number;
  childPrice: number;
  isActive: boolean;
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
    title: "Sanctuary Programs",
    shortTitle: "Programs",
    description: "Feeding, bathing & full-day care",
  },
  {
    number: 3,
    id: "pricing",
    title: "Pricing & Inclusions",
    shortTitle: "Pricing",
    description: "Food, herbal balls, boots & guides",
  },
  {
    number: 4,
    id: "itinerary",
    title: "Program Schedule",
    shortTitle: "Schedule",
    description: "Orientation, cooking & bathing times",
  },
  {
    number: 5,
    id: "availability",
    title: "Sessions & Capacity",
    shortTitle: "Sessions",
    description: "Morning/afternoon group sizes",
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
    description: "Verify sanctuary specs & publish",
  },
];

const INITIAL_ELEPHANTS_BASIC: BasicInfoFormData = {
  name: "Sirey Island Ethical Elephant Sanctuary Experience",
  slug: "sirey-island-ethical-elephant-sanctuary-experience",
  subtitle: "Ethical Care, Mud Bathing & Natural Habitat Walking",
  description:
    "Join a compassionate and non-riding elephant sanctuary on Koh Sirey, Phuket. Learn about rescued Asian elephants, prepare healthy dietary herbal supplements, join them in a natural mud bath, and walk alongside these gentle giants through verdant jungle hills.",
  destination: "Phuket",
  city: "Phuket",
  country: "Thailand",
  departurePoint: "Koh Sirey Sanctuary Camp",
  duration: "Half-Day (4 Hours)",
  durationCategory: "half-day",
  tourType: "cultural-sightseeing",
  groupSize: "1 to 15 Guests per Session",
  languages: ["English", "Thai"],
  providerName: "Sirey Elephants Sanctuary",
  providerId: "",
  badge: "Bestseller",
};

const INITIAL_ELEPHANT_PROGRAMS: ElephantProgramItem[] = [
  {
    id: "prog-1",
    name: "Half-Day Ethical Care & Feeding Program",
    programType: "Feeding & Education",
    durationMinutes: 180,
    adultPrice: 2500,
    childPrice: 1500,
    isActive: true,
  },
  {
    id: "prog-2",
    name: "Complete Mud Spa, Bathing & Jungle Walk Experience",
    programType: "Bathing & Jungle Walk",
    durationMinutes: 240,
    adultPrice: 3200,
    childPrice: 2000,
    isActive: true,
  },
  {
    id: "prog-3",
    name: "Full-Day Elephant Caretaker Volunteering",
    programType: "Full Caretaker",
    durationMinutes: 420,
    adultPrice: 4900,
    childPrice: 3200,
    isActive: true,
  },
];

const INITIAL_ELEPHANTS_PRICING: PricingFormData = {
  currency: "THB",
  basePrice: 2500,
  discountedPrice: null,
  taxRate: 7,
  pricingTiers: [
    { tierName: "Adult Visitor (10+ yrs)", price: 2500, description: "Full sanctuary admission, food prep & transfers" },
    { tierName: "Child Visitor (4-9 yrs)", price: 1500, description: "Child sanctuary admission with activities" },
    { tierName: "Infant (0-3 yrs)", price: 0, description: "Complimentary infant admission" },
  ],
  highlights: [
    "100% Ethical & non-riding sanctuary focused on rescue and well-being",
    "Hand-feed elephants fresh bananas, sugar cane, and nutrient herbal balls",
    "Participate in refreshing mud spa and river bathing sessions",
    "Small intimate group sizes ensuring peace and safety for both guests and elephants",
  ],
  included: [
    "Round-trip hotel transfers in air-conditioned minivan",
    "Fresh ingredients for elephant food and dietary supplements",
    "Traditional Thai vegetarian buffet lunch and seasonal fruits",
    "Rubber boots, umbrellas, and clean shower facilities",
    "Accident insurance and expert English-speaking mahout guide",
  ],
  excluded: [
    "Personal locker rental & towel souvenirs",
    "Gratuities for sanctuary caretakers and drivers",
    "Alcoholic beverages",
  ],
};

const INITIAL_ELEPHANTS_AVAILABILITY: AvailabilityFormData = {
  scheduleDetails: {
    isDaily: true,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    timeSlots: ["08:30 AM", "01:30 PM"],
    operatingHours: "08:00 - 17:30",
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

  const { data: tourDetailResponse } = useGetAdminServiceByIdQuery(tourId || "", {
    skip: !tourId,
  });

  const [currentStep, setCurrentStep] = React.useState<number>(1);
  const [highestStepReached, setHighestStepReached] = React.useState<number>(1);
  const [completedSteps, setCompletedSteps] = React.useState<number[]>([]);

  const [basicInfo, setBasicInfo] = React.useState<BasicInfoFormData>(INITIAL_ELEPHANTS_BASIC);
  const [programs, setPrograms] = React.useState<ElephantProgramItem[]>(INITIAL_ELEPHANT_PROGRAMS);
  const [pricing, setPricing] = React.useState<PricingFormData>(INITIAL_ELEPHANTS_PRICING);
  const [itinerary, setItinerary] = React.useState<TourItineraryItem[]>([]);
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
        duration: meta.duration || "Half Day",
        durationCategory: meta.durationCategory || "half-day",
        tourType: meta.tourType || "cultural-sightseeing",
        groupSize: meta.groupSize || "",
        languages: meta.languages || ["English", "Thai"],
        providerName: tour.providerName || "Sirey Elephants Sanctuary",
        providerId: tour.providerId || "",
        badge: meta.badge || "",
      });

      if (tour.packages && tour.packages.length > 0) {
        setPrograms(
          tour.packages.map((pkg: any) => ({
            id: pkg.id,
            name: pkg.name,
            programType: pkg.description || "Ethical Sanctuary Care",
            durationMinutes: pkg.durationMinutes || 180,
            adultPrice: pkg.sellingPrice || 0,
            childPrice: pkg.netPrice || 0,
            isActive: pkg.isActive ?? true,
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
        const invalid = active.find((p) => !p.name.trim() || p.adultPrice <= 0);
        if (invalid) {
          return { isValid: false, reason: "All sanctuary programs must have a valid name and adult price (> 0)." };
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
        scheduleDetails: availability.scheduleDetails,
        operator: "Sirey Elephants Sanctuary",
        editorType: "SIREY_ELEPHANTS",
      };

      const payload = {
        name: basicInfo.name.trim(),
        description: basicInfo.description.trim() || undefined,
        type: "TOUR" as const,
        status: targetStatus,
        pricingType: "PER_PERSON" as const,
        providerName: basicInfo.providerName.trim() || "Sirey Elephants Sanctuary",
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
          netPrice: p.childPrice,
          currency: pricing.currency || "THB",
          isActive: p.isActive,
          sortOrder: idx,
        })),
        timeSlots: (availability.scheduleDetails.timeSlots || ["08:30 AM", "01:30 PM"]).map((time, idx) => ({
          name: `Visitor Session ${idx + 1}`,
          departureTime: time,
          capacity: availability.capacity,
          isActive: true,
          sortOrder: idx,
        })),
        pickupZones: [],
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
      router.push("/dashboard/admin/tours");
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
          <div className="flex items-center gap-3">
            <Link
              href={isEditMode ? "/dashboard/admin/tours" : "/dashboard/admin/tours/create"}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#74818A] hover:text-[#176779] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{isEditMode ? "Back to Tours Management" : "Back to Tour Type Selection"}</span>
            </Link>
            <span className="text-slate-300">|</span>
            <Link
              href="/dashboard/admin/tours"
              className="text-xs font-semibold text-[#74818A] hover:text-[#176779] transition-colors"
            >
              Tours Management
            </Link>
          </div>

          <span className="rounded-full bg-amber-50 text-amber-800 px-3 py-1 text-xs font-bold flex items-center gap-1.5">
            <HeartHandshake className="h-3.5 w-3.5" />
            <span>{isEditMode ? "Edit Sirey Elephants Sanctuary" : "Sirey Elephants Sanctuary Creator"}</span>
          </span>
        </div>

        <div className="border-b border-[#E5EAED] pb-3">
          <h1 className="font-outfit text-2xl sm:text-3xl font-bold tracking-tight text-[#18282A]">
            {isEditMode ? "Edit Sirey Elephants Sanctuary Package" : "Create Sirey Elephants Sanctuary Package"}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#74818A]">
            Configure ethical care programs, feeding activities, mud spa sessions, visitor capacities, and pricing.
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

            {currentStep === 2 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                  <div className="flex items-center gap-2">
                    <HeartHandshake className="h-4 w-4 text-[#176779]" />
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      2. Sanctuary Programs &amp; Activities
                    </h2>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const newId = `prog-${Date.now()}`;
                      setPrograms((prev) => [
                        ...prev,
                        {
                          id: newId,
                          name: "Custom Sanctuary Activity",
                          programType: "Nature Interaction",
                          durationMinutes: 180,
                          adultPrice: 2800,
                          childPrice: 1800,
                          isActive: true,
                        },
                      ]);
                    }}
                    className="text-xs h-8 text-[#176779] border-[#176779]/30 hover:bg-[#E8F8F5]"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add Program
                  </Button>
                </div>

                <div className="space-y-3">
                  {programs.map((p, idx) => (
                    <div
                      key={p.id}
                      className="p-4 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-[#18282A]">Program #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setPrograms((prev) => prev.filter((item) => item.id !== p.id))}
                          className="text-xs text-rose-600 hover:bg-rose-50 h-7 px-2"
                        >
                          <Trash2 className="h-3 w-3 mr-1" /> Remove
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                            placeholder="e.g. Half-Day Feeding & Care"
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Activity Classification
                          </label>
                          <Input
                            value={p.programType}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPrograms((prev) =>
                                prev.map((item) => (item.id === p.id ? { ...item, programType: val } : item))
                              );
                            }}
                            placeholder="e.g. Mud Spa & Bathing"
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Adult Ticket Price (THB)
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
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Child Ticket Price (THB)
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
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <DollarSign className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">3. Pricing, Supplies &amp; Inclusions</h2>
                </div>
                <PricingTab
                  data={pricing}
                  onChange={(updates) => setPricing((prev) => ({ ...prev, ...updates }))}
                  errors={{}}
                />
              </div>
            )}

            {currentStep === 4 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Clock className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">4. Sanctuary Schedule &amp; Routines</h2>
                </div>
                <ItineraryTab itinerary={itinerary} onChange={setItinerary} />
              </div>
            )}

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

            {currentStep === 7 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="elephants-review-step">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <CheckCircle2 className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">7. Review &amp; Summary</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#F8FAFB] p-4 rounded-xl space-y-1">
                    <span className="text-[#74818A] block">Sanctuary Experience Title</span>
                    <span className="font-bold text-[#18282A] text-sm">{basicInfo.name}</span>
                    <span className="text-[#74818A] block">{basicInfo.destination} • {basicInfo.departurePoint}</span>
                  </div>
                  <div className="bg-[#F8FAFB] p-4 rounded-xl space-y-1">
                    <span className="text-[#74818A] block">Programs Configured</span>
                    <span className="font-bold text-[#176779] text-sm">{programs.length} Sanctuary Programs</span>
                    <span className="text-[#74818A] block">Adult starting at THB {Math.min(...programs.map((p) => p.adultPrice)).toLocaleString()}</span>
                  </div>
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
              onCancel={() => router.push("/dashboard/admin/tours")}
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
