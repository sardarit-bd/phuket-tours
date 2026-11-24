"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Waves,
  Info,
  DollarSign,
  Clock,
  Calendar,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  ShieldCheck,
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
import { JetskiLivePreview } from "./jetski-live-preview";
import type { TourItineraryItem } from "@/features/admin/types/admin";

export interface JetskiVariantItem {
  id: string;
  name: string;
  model: string;
  durationMinutes: number;
  maxRiders: number; // 1 or 2
  sellingPrice: number;
  netPrice: number;
  isActive: boolean;
}

export const JETSKI_WIZARD_STEPS: WizardStepDef[] = [
  {
    number: 1,
    id: "info",
    title: "Tour Information",
    shortTitle: "Information",
    description: "Safari title, base & briefing point",
  },
  {
    number: 2,
    id: "jetskis",
    title: "Jetski Options & Fleet",
    shortTitle: "Jetskis",
    description: "Seadoo/Yamaha models & safari rates",
  },
  {
    number: 3,
    id: "pricing",
    title: "Pricing & Inclusions",
    shortTitle: "Pricing",
    description: "Safety gear, fuel, marshal & insurance",
  },
  {
    number: 4,
    id: "itinerary",
    title: "Safari Course Itinerary",
    shortTitle: "Course",
    description: "Island stops & open-water route",
  },
  {
    number: 5,
    id: "availability",
    title: "Availability & Departures",
    shortTitle: "Schedule",
    description: "Tide windows & operating hours",
  },
  {
    number: 6,
    id: "photos",
    title: "Tour Photos",
    shortTitle: "Photos",
    description: "Jetski fleet & scenic action photos",
  },
  {
    number: 7,
    id: "review",
    title: "Review & Publish",
    shortTitle: "Review",
    description: "Verify safari specs & publish",
  },
];

const INITIAL_JETSKI_BASIC: BasicInfoFormData = {
  name: "Phuket Coastal Jetski Safari Adventure",
  slug: "phuket-coastal-jetski-safari-adventure",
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

const INITIAL_JETSKI_VARIANTS: JetskiVariantItem[] = [
  {
    id: "jetski-1",
    name: "Single Rider Jet Ski (1 Person)",
    model: "Yamaha VX Cruiser / Sea-Doo GTI 130",
    durationMinutes: 180,
    maxRiders: 1,
    sellingPrice: 5900,
    netPrice: 4800,
    isActive: true,
  },
  {
    id: "jetski-2",
    name: "Double Rider Jet Ski (2 Persons / 1 Ski)",
    model: "Yamaha VX Cruiser HO / Sea-Doo GTX",
    durationMinutes: 180,
    maxRiders: 2,
    sellingPrice: 6900,
    netPrice: 5600,
    isActive: true,
  },
  {
    id: "jetski-3",
    name: "Full-Day Extended Island Safari (2 Persons)",
    model: "Yamaha FX SVHO Supercharged",
    durationMinutes: 300,
    maxRiders: 2,
    sellingPrice: 10500,
    netPrice: 8500,
    isActive: true,
  },
];

const INITIAL_JETSKI_PRICING: PricingFormData = {
  currency: "THB",
  basePrice: 5900,
  discountedPrice: null,
  taxRate: 7,
  pricingTiers: [
    { tierName: "Single Rider Jetski", price: 5900, description: "Solo driver on 1 jetski" },
    { tierName: "Double Rider Jetski", price: 6900, description: "1 driver + 1 passenger sharing 1 jetski" },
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
    "Hotel pickup & drop-off van transfer in designated areas",
    "Bottled drinking water and fresh fruit refreshments",
    "Comprehensive watersports accident insurance",
  ],
  excluded: [
    "National marine park fees (if island landing applicable)",
    "Personal beach expenses and crew gratuities",
    "Action camera rental / photo package (optional add-on)",
  ],
};

const INITIAL_JETSKI_AVAILABILITY: AvailabilityFormData = {
  scheduleDetails: {
    isDaily: true,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    timeSlots: ["09:00 AM", "01:30 PM"],
    operatingHours: "08:30 - 17:30",
  },
  capacity: 12,
  specificDates: [],
};

const INITIAL_JETSKI_MEDIA: MediaFormData = {
  featuredImage: undefined,
  images: [],
};

export interface CreateJetskiViewProps {
  tourId?: string;
  isEditMode?: boolean;
}

export function CreateJetskiView({ tourId, isEditMode = false }: CreateJetskiViewProps = {}) {
  const router = useRouter();

  const { data: tourDetailResponse } = useGetAdminServiceByIdQuery(tourId || "", {
    skip: !tourId,
  });

  const [currentStep, setCurrentStep] = React.useState<number>(1);
  const [highestStepReached, setHighestStepReached] = React.useState<number>(1);
  const [completedSteps, setCompletedSteps] = React.useState<number[]>([]);

  const [basicInfo, setBasicInfo] = React.useState<BasicInfoFormData>(INITIAL_JETSKI_BASIC);
  const [jetskis, setJetskis] = React.useState<JetskiVariantItem[]>(INITIAL_JETSKI_VARIANTS);
  const [pricing, setPricing] = React.useState<PricingFormData>(INITIAL_JETSKI_PRICING);
  const [itinerary, setItinerary] = React.useState<TourItineraryItem[]>([]);
  const [availability, setAvailability] = React.useState<AvailabilityFormData>(INITIAL_JETSKI_AVAILABILITY);
  const [media, setMedia] = React.useState<MediaFormData>(INITIAL_JETSKI_MEDIA);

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
          tour.packages.map((pkg: any) => ({
            id: pkg.id,
            name: pkg.name,
            model: pkg.description || pkg.boatSize || "Yamaha Waverunner",
            durationMinutes: pkg.durationMinutes || 180,
            maxRiders: pkg.maxCapacity || 1,
            sellingPrice: pkg.sellingPrice || 0,
            netPrice: pkg.netPrice || 0,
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
          return { isValid: false, reason: "Jetski tour title is required (min 3 chars)." };
        }
        if (!basicInfo.destination) {
          return { isValid: false, reason: "Destination is required." };
        }
        return { isValid: true };
      }
      case 2: {
        const active = jetskis.filter((j) => j.isActive);
        if (active.length === 0) {
          return { isValid: false, reason: "At least one active jetski package option is required." };
        }
        const invalid = active.find((j) => !j.name.trim() || j.sellingPrice <= 0);
        if (invalid) {
          return { isValid: false, reason: "All jetski options must have a valid title and selling price (> 0)." };
        }
        return { isValid: true };
      }
      case 3:
      case 4:
        return { isValid: true };
      case 5: {
        if (!availability.capacity || availability.capacity < 1) {
          return { isValid: false, reason: "Max jetski fleet capacity must be at least 1." };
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
  }, [currentStep, basicInfo, jetskis, pricing, itinerary, availability, media]);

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
    const next = Math.min(JETSKI_WIZARD_STEPS.length, currentStep + 1);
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
      const lowestPrice = jetskis.length > 0 ? Math.min(...jetskis.map((j) => j.sellingPrice)) : pricing.basePrice;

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
        operator: "Sunrise Jetski Safari",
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
          description: j.model,
          boatSize: j.model,
          durationMinutes: j.durationMinutes,
          minPax: 1,
          maxCapacity: j.maxRiders,
          sellingPrice: j.sellingPrice,
          netPrice: j.netPrice,
          currency: pricing.currency || "THB",
          isActive: j.isActive,
          sortOrder: idx,
        })),
        timeSlots: (availability.scheduleDetails.timeSlots || ["09:00 AM", "01:30 PM"]).map((time, idx) => ({
          name: `Safari Session ${idx + 1}`,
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
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/admin/tours/create"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#74818A] hover:text-[#176779] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Tour Type Selection</span>
            </Link>
            <span className="text-slate-300">|</span>
            <Link
              href="/dashboard/admin/tours"
              className="text-xs font-semibold text-[#74818A] hover:text-[#176779] transition-colors"
            >
              Tours Management
            </Link>
          </div>

          <span className="rounded-full bg-sky-50 text-sky-800 px-3 py-1 text-xs font-bold flex items-center gap-1.5">
            <Waves className="h-3.5 w-3.5" />
            <span>Jetski Safari Creator</span>
          </span>
        </div>

        <div className="border-b border-[#E5EAED] pb-3">
          <h1 className="font-outfit text-2xl sm:text-3xl font-bold tracking-tight text-[#18282A]">
            Create Jetski Safari Package
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#74818A]">
            Configure jet ski models, rider capacities (single/double), guided safari routes, safety inclusions, and pricing.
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
          <ErrorAlert title="Unable to Save Jetski Package" description={submitError} />
        )}

        {/* Main Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
          <div className="lg:col-span-7 xl:col-span-7 space-y-6">
            {currentStep === 1 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Info className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">1. Jetski Safari Information</h2>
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
                    <Waves className="h-4 w-4 text-[#176779]" />
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      2. Jetski Fleet Options &amp; Rates
                    </h2>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const newId = `jetski-${Date.now()}`;
                      setJetskis((prev) => [
                        ...prev,
                        {
                          id: newId,
                          name: "Custom Jet Ski Option",
                          model: "Yamaha Waverunner",
                          durationMinutes: 120,
                          maxRiders: 2,
                          sellingPrice: 4500,
                          netPrice: 3600,
                          isActive: true,
                        },
                      ]);
                    }}
                    className="text-xs h-8 text-[#176779] border-[#176779]/30 hover:bg-[#E8F8F5]"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add Jetski Option
                  </Button>
                </div>

                <div className="space-y-3">
                  {jetskis.map((j, idx) => (
                    <div
                      key={j.id}
                      className="p-4 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-[#18282A]">Option #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setJetskis((prev) => prev.filter((item) => item.id !== j.id))}
                          className="text-xs text-rose-600 hover:bg-rose-50 h-7 px-2"
                        >
                          <Trash2 className="h-3 w-3 mr-1" /> Remove
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Package Option Name
                          </label>
                          <Input
                            value={j.name}
                            onChange={(e) => {
                              const val = e.target.value;
                              setJetskis((prev) =>
                                prev.map((item) => (item.id === j.id ? { ...item, name: val } : item))
                              );
                            }}
                            placeholder="e.g. Single Rider Jet Ski"
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Jet Ski Model / Specs
                          </label>
                          <Input
                            value={j.model}
                            onChange={(e) => {
                              const val = e.target.value;
                              setJetskis((prev) =>
                                prev.map((item) => (item.id === j.id ? { ...item, model: val } : item))
                              );
                            }}
                            placeholder="e.g. Yamaha VX Cruiser 1050cc"
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Selling Price (THB)
                          </label>
                          <Input
                            type="number"
                            value={j.sellingPrice}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setJetskis((prev) =>
                                prev.map((item) => (item.id === j.id ? { ...item, sellingPrice: val } : item))
                              );
                            }}
                            className="h-8 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                            Rider Capacity (Max Riders per Ski)
                          </label>
                          <Input
                            type="number"
                            min={1}
                            max={3}
                            value={j.maxRiders}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setJetskis((prev) =>
                                prev.map((item) => (item.id === j.id ? { ...item, maxRiders: val } : item))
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
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">3. Pricing, Fuel &amp; Inclusions</h2>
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
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">4. Safari Course &amp; Island Stops</h2>
                </div>
                <ItineraryTab itinerary={itinerary} onChange={setItinerary} />
              </div>
            )}

            {currentStep === 5 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <Calendar className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">5. Availability &amp; Departure Waves</h2>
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
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">6. Photos &amp; Action Gallery</h2>
                </div>
                <MediaTab
                  data={media}
                  onChange={(updates) => setMedia((prev) => ({ ...prev, ...updates }))}
                />
              </div>
            )}

            {currentStep === 7 && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4" data-testid="jetski-review-step">
                <div className="flex items-center gap-2 border-b border-[#EEF2F3] pb-3">
                  <CheckCircle2 className="h-4 w-4 text-[#176779]" />
                  <h2 className="font-outfit text-base font-bold text-[#18282A]">7. Review &amp; Summary</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#F8FAFB] p-4 rounded-xl space-y-1">
                    <span className="text-[#74818A] block">Jetski Safari Title</span>
                    <span className="font-bold text-[#18282A] text-sm">{basicInfo.name}</span>
                    <span className="text-[#74818A] block">{basicInfo.destination} • {basicInfo.departurePoint}</span>
                  </div>
                  <div className="bg-[#F8FAFB] p-4 rounded-xl space-y-1">
                    <span className="text-[#74818A] block">Jetski Options Configured</span>
                    <span className="font-bold text-[#176779] text-sm">{jetskis.length} Jet Ski Packages</span>
                    <span className="text-[#74818A] block">Starting at THB {Math.min(...jetskis.map((j) => j.sellingPrice)).toLocaleString()} / ski</span>
                  </div>
                </div>
              </div>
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
              onCancel={() => router.push("/dashboard/admin/tours")}
            />
          </div>

          {/* Right Column: Live Customer Preview */}
          <div className="hidden lg:block lg:col-span-5 xl:col-span-5 sticky top-36">
            <JetskiLivePreview
              basicInfo={basicInfo}
              pricing={pricing}
              jetskis={jetskis}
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
