"use client";

import * as React from "react";
import { useIsAdminRole } from "@/features/auth/hooks/use-is-admin";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Compass,
  Info,
  DollarSign,
  Clock,
  Calendar,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Eye,
  Check,
  ArrowRight,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { StandardLivePreview } from "./standard-live-preview";
import type { TourItineraryItem } from "@/features/admin/types/admin";

export interface StandardTourVariantItem {
  id: string;
  name: string;
  description?: string;
  priceAdult: number;
  priceChild: number;
  isActive: boolean;
}

export const STANDARD_WIZARD_STEPS: WizardStepDef[] = [
  {
    number: 1,
    id: "info",
    title: "Tour Information",
    shortTitle: "Information",
    description: "Title, duration, destination & operator",
  },
  {
    number: 2,
    id: "pricing",
    title: "Pricing & Inclusions",
    shortTitle: "Pricing",
    description: "Adult/child rates, taxes & highlights",
  },
  {
    number: 3,
    id: "packages",
    title: "Package Variations",
    shortTitle: "Packages",
    description: "Standard, VIP, or Speedboat options",
  },
  {
    number: 4,
    id: "itinerary",
    title: "Tour Itinerary",
    shortTitle: "Itinerary",
    description: "Schedule stops & activity timeline",
  },
  {
    number: 5,
    id: "availability",
    title: "Availability & Dates",
    shortTitle: "Availability",
    description: "Operating days & guest capacity",
  },
  {
    number: 6,
    id: "photos",
    title: "Tour Photos",
    shortTitle: "Photos",
    description: "Cover image & tour gallery",
  },
  {
    number: 7,
    id: "review",
    title: "Review & Publish",
    shortTitle: "Review",
    description: "Verify all specs & publish",
  },
];

const INITIAL_STANDARD_BASIC: BasicInfoFormData = {
  name: "",
  slug: "",
  subtitle: "",
  description: "",
  destination: "Phuket",
  city: "Phuket",
  country: "Thailand",
  departurePoint: "Rassada Pier / Chalong Pier",
  duration: "Full Day (8 Hours)",
  durationCategory: "full-day",
  tourType: "island-tours",
  groupSize: "1 to 25 Travelers",
  languages: ["English", "Thai"],
  providerName: "PhuketTours Premier",
  providerId: "",
  badge: "Popular",
};

const INITIAL_STANDARD_PRICING: PricingFormData = {
  currency: "THB",
  basePrice: 2800,
  discountedPrice: null,
  taxRate: 7,
  pricingTiers: [
    { tierName: "Adult (12+ yrs)", price: 2800, description: "Standard adult admission & transfer" },
    { tierName: "Child (4-11 yrs)", price: 1900, description: "Child ticket with lunch & equipment" },
    { tierName: "Infant (0-3 yrs)", price: 0, description: "Complimentary infant seat" },
  ],
  highlights: [
    "Scenic island hopping cruise across pristine turquoise bays",
    "Buffet lunch and fresh tropical fruits included",
    "Snorkeling equipment, safety life vests, and marine guide",
    "Round-trip air conditioned hotel van transfer included",
  ],
  included: [
    "Hotel round-trip transfers in designated Phuket areas",
    "English-speaking licensed professional guide",
    "Delicious buffet lunch, seasonal fruits & bottled drinking water",
    "Snorkeling gear (mask, snorkel, life vest)",
    "Comprehensive accident travel insurance",
  ],
  excluded: [
    "National Park conservation entry fees (paid on arrival)",
    "Personal expenses and crew gratuities",
    "Alcoholic beverages",
  ],
};

const INITIAL_STANDARD_AVAILABILITY: AvailabilityFormData = {
  scheduleDetails: {
    isDaily: true,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    timeSlots: ["08:00 AM"],
    operatingHours: "07:30 - 17:30",
  },
  capacity: 30,
  specificDates: [],
};

const INITIAL_STANDARD_MEDIA: MediaFormData = {
  featuredImage: undefined,
  images: [],
};

export interface CreateStandardTourViewProps {
  tourId?: string;
  isEditMode?: boolean;
}

export function CreateStandardTourView({
  tourId,
  isEditMode = false,
}: CreateStandardTourViewProps = {}) {
  const isAdmin = useIsAdminRole();
  const router = useRouter();
  const pathname = usePathname();
  const isStaff = pathname?.startsWith("/dashboard/staff") ?? false;
  const toursHome = isStaff ? "/dashboard/staff/tours" : "/dashboard/admin/tours";

  const { data: tourDetailResponse } = useGetAdminServiceByIdQuery(tourId || "", {
    skip: !tourId,
  });

  // Wizard state
  const [currentStep, setCurrentStep] = React.useState<number>(1);
  const [highestStepReached, setHighestStepReached] = React.useState<number>(1);
  const [completedSteps, setCompletedSteps] = React.useState<number[]>([]);

  // Form state
  const [basicInfo, setBasicInfo] = React.useState<BasicInfoFormData>(INITIAL_STANDARD_BASIC);
  const [pricing, setPricing] = React.useState<PricingFormData>(INITIAL_STANDARD_PRICING);
  const [packages, setPackages] = React.useState<StandardTourVariantItem[]>([
    {
      id: "pkg-std-1",
      name: "Standard Day Cruise Package",
      description: "Island hopping cruise with buffet lunch, snorkeling gear, and transfers",
      priceAdult: 2800,
      priceChild: 1900,
      isActive: true,
    },
    {
      id: "pkg-std-2",
      name: "VIP Premium Catamaran Package",
      description: "Upgraded luxury catamaran cruise with rooftop sunbed and gourmet lunch",
      priceAdult: 3800,
      priceChild: 2500,
      isActive: true,
    },
  ]);
  const [itinerary, setItinerary] = React.useState<TourItineraryItem[]>([]);
  const [availability, setAvailability] = React.useState<AvailabilityFormData>(INITIAL_STANDARD_AVAILABILITY);
  const [media, setMedia] = React.useState<MediaFormData>(INITIAL_STANDARD_MEDIA);

  // Status & mutations
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [persistedId, setPersistedId] = React.useState<string | null>(tourId || null);
  const [createService] = useCreateAdminServiceMutation();
  const [updateService] = useUpdateAdminServiceMutation();

  // Populate data on edit mode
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
        duration: meta.duration || "Full Day (8 Hours)",
        durationCategory: meta.durationCategory || "full-day",
        tourType: meta.tourType || "island-tours",
        groupSize: meta.groupSize || "",
        languages: meta.languages || ["English", "Thai"],
        providerName: tour.providerName || "PhuketTours Premier",
        providerId: tour.providerId || "",
        badge: meta.badge || "",
      });

      if (tour.packages && tour.packages.length > 0) {
        const childPriceMap = (meta.packageChildPrices || {}) as Record<string, number>;
        setPackages(
          tour.packages.map((pkg: any, idx: number) => ({
            id: pkg.id,
            name: pkg.name,
            description: pkg.description || "",
            priceAdult: pkg.sellingPrice || 0,
            priceChild:
              childPriceMap[pkg.id] ??
              childPriceMap[pkg.name] ??
              childPriceMap[String(idx)] ??
              0,
            netPrice: pkg.netPrice != null ? Number(pkg.netPrice) : null,
            netPriceChild: pkg.netPriceChild != null ? Number(pkg.netPriceChild) : null,
            isActive: pkg.isActive ?? true,
          }))
        );
      }

      setPricing((prev) => ({
        ...prev,
        currency: tour.pricingSummary?.currency || "THB",
        basePrice: tour.pricingSummary?.basePrice || prev.basePrice,
        discountedPrice: tour.pricingSummary?.discountedPrice ?? null,
        netPrice: (tour.pricingSummary as { netPrice?: number | null } | undefined)?.netPrice ?? null,
        netPriceChild:
          (tour.pricingSummary as { netPriceChild?: number | null } | undefined)?.netPriceChild ?? null,
        taxRate: tour.pricingSummary?.taxRate ?? 7,
        highlights: meta.highlights || prev.highlights,
        included: meta.included || prev.included,
        excluded: meta.excluded || prev.excluded,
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
        if (!pricing.currency || !pricing.currency.trim()) {
          return { isValid: false, reason: "Currency is required." };
        }
        if (pricing.basePrice <= 0) {
          return { isValid: false, reason: "Base adult price must be greater than 0." };
        }
        return { isValid: true };
      }
      case 3:
      case 4:
        return { isValid: true };
      case 5: {
        if (!availability.capacity || availability.capacity < 1) {
          return { isValid: false, reason: "Capacity must be at least 1 guest." };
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
  }, [currentStep, basicInfo, pricing, packages, itinerary, availability, media]);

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
    const next = Math.min(STANDARD_WIZARD_STEPS.length, currentStep + 1);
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
        setSubmitError("Please enter a tour name of at least 3 characters to save draft.");
        return;
      }
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const effectiveSlug = basicInfo.slug.trim() || slugify(basicInfo.name.trim());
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
        operator: basicInfo.providerName || "PhuketTours",
        packageChildPrices: Object.fromEntries(
          packages.map((pkg, idx) => [pkg.name || String(idx), pkg.priceChild])
        ),
        editorType: "TOUR_PACKAGE",
      };

      const payload = {
        name: basicInfo.name.trim(),
        description: basicInfo.description.trim() || undefined,
        type: "TOUR" as const,
        status: targetStatus,
        pricingType: "PER_PERSON" as const,
        providerName: basicInfo.providerName.trim() || "PhuketTours",
        providerId: basicInfo.providerId.trim() || undefined,
        metadata,
        pricing: {
          currency: pricing.currency || "THB",
          basePrice: pricing.basePrice,
          discountedPrice: pricing.discountedPrice ?? null,
          netPrice: (pricing as { netPrice?: number | null }).netPrice ?? undefined,
          netPriceChild: (pricing as { netPriceChild?: number | null }).netPriceChild ?? undefined,
          taxRate: pricing.taxRate ?? 0,
        },
        availability: availability.specificDates.map((d) => ({
          date: d.date,
          isAvailable: d.isAvailable,
          capacity: d.capacity !== undefined ? d.capacity : availability.capacity,
        })),
        packages: packages.map((pkg, idx) => ({
          name: pkg.name,
          description: pkg.description,
          boatSize: undefined,
          durationMinutes: 480,
          minPax: 1,
          maxCapacity: 30,
          sellingPrice: pkg.priceAdult,
          netPrice: (pkg as { netPrice?: number | null }).netPrice ?? undefined,
          netPriceChild: (pkg as { netPriceChild?: number | null }).netPriceChild ?? undefined,
          currency: pricing.currency || "THB",
          isActive: true,
          sortOrder: idx,
        })),
        timeSlots: (availability.scheduleDetails.timeSlots || ["08:00 AM"]).map((time, idx) => ({
          name: `Departure ${idx + 1}`,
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
      router.push(toursHome);
    } catch (err: any) {
      setSubmitError(err?.data?.message || err?.message || "Failed to create tour package.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFB] py-6 px-3 sm:px-6 lg:px-8" data-testid="create-standard-tour-page">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href={toursHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#74818A] hover:text-[#176779] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Tours Management</span>
          </Link>

          <span className="rounded-full bg-emerald-50 text-emerald-800 px-3 py-1 text-xs font-bold flex items-center gap-1.5">
            <Compass className="h-3.5 w-3.5" />
            <span>{isEditMode ? "Standard Tour Package Editor" : "Standard Tour Package Creator"}</span>
          </span>
        </div>

        {/* Page Header */}
        <div className="border-b border-[#E5EAED] pb-3">
          <h1 className="font-outfit text-2xl sm:text-3xl font-bold tracking-tight text-[#18282A]">
            {isEditMode ? "Edit Standard Tour Package" : "Create Standard Tour Package"}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#74818A]">
            Configure per-person pricing tiers (Adult, Child, Infant), itinerary stops, weekly schedules, and photo gallery.
          </p>
        </div>

        {/* Sticky Stepper */}
        <div className="sticky top-16 z-20 -mx-1 sm:-mx-2 lg:-mx-4 px-1 sm:px-2 lg:px-4 py-2 bg-[#F8FAFB]/95 backdrop-blur-xs">
          <WizardStepper
            steps={STANDARD_WIZARD_STEPS}
            currentStep={currentStep}
            highestStepReached={isEditMode ? STANDARD_WIZARD_STEPS.length : highestStepReached}
            completedSteps={completedSteps}
            onSelectStep={(step) => {
              if (isEditMode || canNavigateToStep(step)) {
                setCurrentStep(step);
                setHighestStepReached((prev) => Math.max(prev, step));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            canNavigateToStep={(step) => (isEditMode ? true : canNavigateToStep(step))}
          />
        </div>

        {submitError && (
          <ErrorAlert title="Unable to Save Tour" description={submitError} />
        )}

        {/* Full-Width Single-Column Form Layout */}
        <div className="space-y-6">
          <div className="w-full space-y-6">
            {currentStep === 1 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Info className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">1. Tour Information</h2>
                </div>
                <BasicInfoTab
                  data={basicInfo}
                  onChange={(updates) => setBasicInfo((prev) => ({ ...prev, ...updates }))}
                  errors={{}}
                  isEditMode={isEditMode}
                />
              </div>
            )}

            {currentStep === 2 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <DollarSign className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">2. Per-Person Pricing &amp; Inclusions</h2>
                </div>
                <PricingTab
                  data={pricing}
                  onChange={(updates) => setPricing((prev) => ({ ...prev, ...updates }))}
                  errors={{}}
                />
              </div>
            )}

            {currentStep === 3 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                  <div className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-[#176779]" />
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      3. Tour Package Variations
                    </h2>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const newId = `pkg-${Date.now()}`;
                      setPackages((prev) => [
                        ...prev,
                        {
                          id: newId,
                          name: "Custom Tour Option",
                          description: "Optional package tier or upgraded transport",
                          priceAdult: pricing.basePrice,
                          priceChild: Math.round(pricing.basePrice * 0.7),
                          isActive: true,
                        },
                      ]);
                    }}
                    className="text-xs h-8 text-[#176779] border-[#176779]/30 hover:bg-[#E8F8F5]"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add Package Option
                  </Button>
                </div>

                <div className="space-y-3">
                  {packages.map((pkg, idx) => (
                    <div
                      key={pkg.id}
                      className="p-4 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-[#18282A]">Package #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setPackages((prev) => prev.filter((item) => item.id !== pkg.id))}
                          className="text-xs text-rose-600 hover:bg-rose-50 h-7 px-2"
                        >
                          <Trash2 className="h-3 w-3 mr-1" /> Remove
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Option Name
                          </label>
                          <Input
                            value={pkg.name}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPackages((prev) =>
                                prev.map((item) => (item.id === pkg.id ? { ...item, name: val } : item))
                              );
                            }}
                            placeholder="e.g. Sunset Dinner Catamaran Cruise"
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Short Description
                          </label>
                          <Input
                            value={pkg.description || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPackages((prev) =>
                                prev.map((item) => (item.id === pkg.id ? { ...item, description: val } : item))
                              );
                            }}
                            placeholder="e.g. Includes seafood BBQ dinner on board"
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Adult Rate ({pricing.currency || "THB"})
                          </label>
                          <Input
                            type="number"
                            value={pkg.priceAdult}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setPackages((prev) =>
                                prev.map((item) => (item.id === pkg.id ? { ...item, priceAdult: val } : item))
                              );
                            }}
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Child Rate ({pricing.currency || "THB"})
                          </label>
                          <Input
                            type="number"
                            value={pkg.priceChild}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setPackages((prev) =>
                                prev.map((item) => (item.id === pkg.id ? { ...item, priceChild: val } : item))
                              );
                            }}
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                        {isAdmin && (
                          <div>
                            <label className="text-[11px] font-semibold text-amber-800 block mb-1">
                              Adult Net Cost ({pricing.currency || "THB"}){" "}
                              <span className="text-[10px] font-normal text-amber-600">(Admin Only)</span>
                            </label>
                            <Input
                              type="number"
                              min={0}
                              placeholder="Optional adult net cost"
                              data-testid="input-standard-pkg-net-price"
                              value={(pkg as { netPrice?: number | null }).netPrice ?? ""}
                              onChange={(e) => {
                                const val = e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0);
                                setPackages((prev) =>
                                  prev.map((item) => (item.id === pkg.id ? { ...item, netPrice: val } : item))
                                );
                              }}
                              className="h-8 text-xs bg-amber-50/40 border-amber-200"
                            />
                          </div>
                        )}
                        {isAdmin && Number(pkg.priceChild) > 0 && (
                          <div>
                            <label className="text-[11px] font-semibold text-amber-800 block mb-1">
                              Child Net Cost ({pricing.currency || "THB"}){" "}
                              <span className="text-[10px] font-normal text-amber-600">(Admin Only)</span>
                            </label>
                            <Input
                              type="number"
                              min={0}
                              placeholder="Optional child net cost"
                              data-testid="input-standard-pkg-net-price-child"
                              value={(pkg as { netPriceChild?: number | null }).netPriceChild ?? ""}
                              onChange={(e) => {
                                const val = e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0);
                                setPackages((prev) =>
                                  prev.map((item) => (item.id === pkg.id ? { ...item, netPriceChild: val } : item))
                                );
                              }}
                              className="h-8 text-xs bg-amber-50/40 border-amber-200"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Clock className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">4. Tour Itinerary</h2>
                </div>
                <ItineraryTab itinerary={itinerary} onChange={setItinerary} />
              </div>
            )}

            {currentStep === 5 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Calendar className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">5. Availability &amp; Operating Days</h2>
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
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">6. Tour Photos &amp; Cover Image</h2>
                </div>
                <MediaTab
                  data={media}
                  onChange={(updates) => setMedia((prev) => ({ ...prev, ...updates }))}
                />
              </div>
            )}

            {currentStep === 7 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="standard-tour-review-step">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <CheckCircle2 className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">7. Review &amp; Summary</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#F8FAFB] p-4 rounded-xl space-y-1">
                    <span className="text-[#74818A] block">Tour Package Name</span>
                    <span className="font-bold text-[#18282A] text-sm">{basicInfo.name || "Untitled Package"}</span>
                    <span className="text-[#74818A] block">{basicInfo.destination} • {basicInfo.duration}</span>
                  </div>
                  <div className="bg-[#F8FAFB] p-4 rounded-xl space-y-1">
                    <span className="text-[#74818A] block">Adult Pricing Tier</span>
                    <span className="font-bold text-[#176779] text-sm">
                      {pricing.currency} {pricing.basePrice.toLocaleString()} / person
                    </span>
                    <span className="text-[#74818A] block">{pricing.pricingTiers.length} Pricing Tiers Configured</span>
                  </div>
                  <div className="bg-[#F8FAFB] p-4 rounded-xl space-y-1">
                    <span className="text-[#74818A] block">Schedule & Availability</span>
                    <span className="font-semibold text-[#18282A]">
                      {availability.scheduleDetails.isDaily ? "Daily Operations" : `${availability.scheduleDetails.daysOfWeek?.length} Days/Week`}
                    </span>
                    <span className="text-[#74818A] block">Capacity: {availability.capacity} Guests</span>
                  </div>
                  <div className="bg-[#F8FAFB] p-4 rounded-xl space-y-1">
                    <span className="text-[#74818A] block">Media & Details</span>
                    <span className="font-semibold text-[#18282A]">{media.images.length} Photos in Gallery</span>
                    <span className="text-[#74818A] block">{itinerary.length} Itinerary Stops • {pricing.highlights.length} Highlights</span>
                  </div>
                </div>
              </div>
            )}

            {/* Footer Controls */}
            <WizardNavigationFooter
              currentStep={currentStep}
              totalSteps={STANDARD_WIZARD_STEPS.length}
              onPrevious={handlePrevious}
              onNext={handleNext}
              onSaveDraft={() => handleSave("DRAFT")}
              onPublish={() => handleSave("PUBLISHED")}
              isEditMode={isEditMode}
              isNextDisabled={!currentStepValidation.isValid}
              nextDisabledReason={currentStepValidation.reason}
              isSubmitting={isSubmitting}
              onCancel={() => router.push(toursHome)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
