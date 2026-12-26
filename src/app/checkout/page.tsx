"use client";

import { CheckoutFlexiblePaymentSection } from "@/features/checkout/components/checkout-flexible-payment-section";

import * as React from "react";
import { useState, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  CreditCard,
  Building,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  Coins,
  Anchor,
  Sparkles,
  Info,
  HeartHandshake,
  Navigation,
  ExternalLink,
} from "lucide-react";
import { TransferSnapshotCard } from "@/components/TransferSnapshotCard";
import { useAppSelector } from "@/store/hooks";
import {
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsAuthInitialized,
} from "@/features/auth/slices/auth-slice";
import { useGetTourByIdQuery } from "@/features/tours/api/tours-api";
import { resolveTourDuration } from "@/features/tours/utils/format-tour-duration";
import { formatDurationFromMinutes } from "@/features/tours/utils/duration-converter";
import { resolveCanonicalTourType } from "@/features/tours/utils/tour-type-resolver";
import type {
  CatamaranConfig,
  JetskiInsuranceConfig,
} from "@/features/admin/types/product-builder";
import {
  CatamaranConfigurator,
  buildDefaultCatamaranSelection,
  type CatamaranSelectionState,
} from "@/features/tours/components/catamaran-configurator";
import type { CatamaranLivePricingBreakdown } from "@/features/tours/utils/catamaran-pricing";
import { formatDepartureTime, formatSessionName } from "@/features/tours/utils/format-session-time";
import {
  extractTourPackagePricing,
  extractTourPackagePickup,
  isTourPackageService,
  calculateTourPackagePreview,
} from "@/features/tours/utils/tour-package-pricing";
import { TourPackageCheckoutPanel } from "@/features/checkout/components/tour-package-checkout-panel";
import {
  useCreateCustomerBookingMutation,
  useCreateGuestBookingMutation,
  useCreateCustomerPaymentMutation,
  useCreateStripeSessionMutation,
  useCreateCustomerOmiseChargeMutation,
} from "@/features/customer/api/customer-api";
import {
  useCreateAgentBookingMutation,
  useCreateAgentCustomerMutation,
  useCreateAgentPaymentMutation,
  useCreateAgentStripeSessionMutation,
  useCreatePublicOmiseChargeMutation,
  useGetAgentCustomersQuery,
  useGetAgentPricingLimitsQuery,
} from "@/features/agent/api/agent-api";
import { OmiseCardForm, type OmiseCardFormRef } from "@/components/payment/omise-card-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SingleDatePicker } from "@/components/ui/single-date-picker";
import { Textarea } from "@/components/ui/textarea";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  extractAtvPickupAreas,
  getAtvPickupTimesForArea,
  isValidAtvPickupSelection,
} from "@/lib/atv-pickup";
import { Checkbox } from "@/components/ui/checkbox";
import { formatPrice } from "@/lib/utils";
import { getClientReferralCode } from "@/lib/affiliate/referral-cookie";
import { useAffiliateReferral } from "@/features/affiliate/hooks/use-affiliate-referral";

type PaymentMethodType =
  | "OMISE"
  | "STRIPE"
  | "BANK_TRANSFER"
  | "CASH"
  | "CREDIT_CARD_LINK"
  | "WISE"
  | "REVOLUT"
  | "CRYPTO"
  | "PAYPAL";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tourId = searchParams.get("tourId") || "";
  const { isValidReferral, referralCode: verifiedRefCode, isValidating: isReferralValidating } = useAffiliateReferral();
  const referralCode = verifiedRefCode || getClientReferralCode(searchParams.get("ref"));

  const currentUser = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isAuthInitialized = useAppSelector(selectIsAuthInitialized);
  const isAgent = currentUser?.role === "agent";

  // Route guard: Guest Checkout is strictly exclusive to valid affiliate referral customers.
  // Regular visitors without an approved affiliate referral must sign in first.
  React.useEffect(() => {
    if (!isAuthInitialized || isReferralValidating) return;
    if (!isAuthenticated && !isValidReferral) {
      const currentUrl = `/checkout?tourId=${encodeURIComponent(tourId)}`;
      router.replace(`/sign-in?redirect=${encodeURIComponent(currentUrl)}`);
    }
  }, [isAuthInitialized, isReferralValidating, isAuthenticated, isValidReferral, tourId, router]);

  // Tour data query
  const {
    data: tour,
    isLoading: isTourLoading,
    isError: isTourError,
  } = useGetTourByIdQuery(tourId, {
    skip: !tourId,
    refetchOnMountOrArgChange: true,
  });

  // Customer Booking & payment mutations
  const [createCustomerBooking, { isLoading: isCustomerBookingLoading }] =
    useCreateCustomerBookingMutation();
  const [createGuestBooking, { isLoading: isGuestBookingLoading }] =
    useCreateGuestBookingMutation();
  const [createCustomerStripeSession, { isLoading: isCustomerStripeLoading }] =
    useCreateStripeSessionMutation();
  const [createCustomerOmiseCharge, { isLoading: isCustomerOmiseLoading }] =
    useCreateCustomerOmiseChargeMutation();
  const [createPublicOmiseCharge, { isLoading: isPublicOmiseLoading }] =
    useCreatePublicOmiseChargeMutation();
  const [createCustomerManualPayment, { isLoading: isCustomerManualPaymentLoading }] =
    useCreateCustomerPaymentMutation();

  // Agent Booking & payment mutations
  const [createAgentCustomer, { isLoading: isCreatingAgentCustomer }] =
    useCreateAgentCustomerMutation();
  const [createAgentBooking, { isLoading: isAgentBookingLoading }] =
    useCreateAgentBookingMutation();
  const [createAgentStripeSession, { isLoading: isAgentStripeLoading }] =
    useCreateAgentStripeSessionMutation();
  const [createAgentManualPayment, { isLoading: isAgentManualPaymentLoading }] =
    useCreateAgentPaymentMutation();

  const { data: agentCustomersRes } = useGetAgentCustomersQuery(
    { limit: 50 },
    { skip: !isAgent },
  );
  const { data: agentPricingLimitsRes } = useGetAgentPricingLimitsQuery(
    { serviceId: tourId || undefined },
    { skip: !isAgent || !tourId },
  );

  // Booking details form state
  const tomorrow = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  }, []);

  const [travelDate, setTravelDate] = useState(tomorrow);
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);

  // Package & Charter Tour states (Authoritative canonical tour type first)
  const canonicalTourType = resolveCanonicalTourType(tour);
  const isGeneralTour = canonicalTourType === "GENERAL";
  const tourMetadata = (tour?.metadata || {}) as Record<string, unknown>;
  const editorType = String(tour?.editorType || tourMetadata.editorType || "").toUpperCase();
  const operator = String(tour?.operator || tourMetadata.operator || "").toUpperCase();

  const isExplicitNonElephantEditor =
    editorType === "JETSKI" ||
    editorType === "ATV" ||
    editorType === "BUGGY" ||
    editorType === "AQUATHRILL";

  const isElephantTour = Boolean(
    !isGeneralTour &&
      !isExplicitNonElephantEditor &&
      (canonicalTourType === "SANCTUARY" ||
        editorType === "SIREY_ELEPHANTS" ||
        operator.includes("ELEPHANT") ||
        (tour?.pricingType === "PER_PERSON" && tour?.packages && tour.packages.length > 0))
  );
  const isPackageTour = Boolean(
    !isGeneralTour &&
    !isElephantTour &&
    (canonicalTourType === "JETSKI" ||
      canonicalTourType === "AQUATHRILL" ||
      canonicalTourType === "ATV" ||
      canonicalTourType === "BUGGY" ||
      editorType === "JETSKI" ||
      editorType === "ATV" ||
      editorType === "BUGGY" ||
      editorType === "AQUATHRILL" ||
      tour?.pricingType === "PER_PACKAGE" ||
      (tour?.packages && tour.packages.length > 0))
  );
  const hasJetskiPackageSignal = Boolean(
    !isGeneralTour &&
    tour?.packages?.some((p) =>
      /jet\s*ski|jetski|sea-?doo|yamaha/i.test(
        `${p.name || ""} ${(p as { boatType?: string }).boatType || ""}`
      )
    )
  );
  const isAtvTour = Boolean(!isGeneralTour && isPackageTour && (editorType === "ATV" || /\batv\b/i.test(tour?.title || "")));
  const atvPricingConfig = (
    (tour as {
      metadata?: {
        atvPricingConfig?: {
          atvCharterPrice?: number;
          adultPrice?: number;
          childPrice?: number;
          durationOptions?: Array<{
            id: string;
            durationValue: number;
            durationUnit: "MINUTES" | "HOURS";
            label?: string;
            driverPrice: number;
            passengerPrice: number;
            routeDescription?: string;
            isActive: boolean;
          }>;
        };
      };
    } | undefined)?.metadata?.atvPricingConfig ?? null
  );
  const activeAtvDurations = (atvPricingConfig?.durationOptions || []).filter((o) => o.isActive);
  const [selectedAtvDurationId, setSelectedAtvDurationId] = useState<string>(
    () => searchParams.get("durationOptionId") || ""
  );
  const selectedAtvDuration =
    activeAtvDurations.find((o) => o.id === selectedAtvDurationId) || activeAtvDurations[0] || null;
  const isAtvWithPricing = Boolean(
    isAtvTour &&
      atvPricingConfig &&
      (activeAtvDurations.length > 0 ||
        (atvPricingConfig.atvCharterPrice ?? 0) > 0 ||
        (atvPricingConfig.adultPrice ?? 0) > 0 ||
        (atvPricingConfig.childPrice ?? 0) > 0)
  );
  const [atvQuantity, setAtvQuantity] = useState<number>(1);
  const [atvAdults, setAtvAdults] = useState<number>(1);
  const [atvChildren, setAtvChildren] = useState<number>(0);
  const atvPickupAreas = useMemo(
    () => extractAtvPickupAreas(tour?.metadata as Record<string, unknown> | undefined),
    [tour?.metadata]
  );
  const hasAtvPickupSchedule = isAtvTour && atvPickupAreas.length > 0;
  const [selectedAtvPickupArea, setSelectedAtvPickupArea] = useState<string>("");
  const [selectedAtvPickupTime, setSelectedAtvPickupTime] = useState<string>("");
  const availableAtvPickupTimes = useMemo(
    () => getAtvPickupTimesForArea(atvPickupAreas, selectedAtvPickupArea),
    [atvPickupAreas, selectedAtvPickupArea]
  );
  const isBuggyTour = Boolean(!isGeneralTour && isPackageTour && (editorType === "BUGGY" || /\bbuggy\b/i.test(tour?.title || "")));
  const buggyPricingConfig = (
    (tour as {
      metadata?: {
        buggyPricingConfig?: {
          riderPrice?: number;
          adultPassengerPrice?: number;
          childPassengerPrice?: number;
          durationOptions?: Array<{
            id: string;
            durationValue: number;
            durationUnit: "MINUTES" | "HOURS";
            label?: string;
            driverPrice: number;
            passengerPrice: number;
            routeDescription?: string;
            isActive: boolean;
          }>;
        };
      };
    } | undefined)?.metadata?.buggyPricingConfig ?? null
  );
  const activeBuggyDurations = (buggyPricingConfig?.durationOptions || []).filter((o) => o.isActive);
  const [selectedBuggyDurationId, setSelectedBuggyDurationId] = useState<string>(
    () => searchParams.get("durationOptionId") || ""
  );
  const selectedBuggyDuration =
    activeBuggyDurations.find((o) => o.id === selectedBuggyDurationId) ||
    activeBuggyDurations[0] ||
    null;
  const hasActivePricedBuggyPackages = Boolean(
    isBuggyTour &&
      Array.isArray(tour?.packages) &&
      tour.packages.some(
        (p) => p && p.isActive !== false && Number.isFinite(Number(p.sellingPrice)) && Number(p.sellingPrice) > 0
      )
  );
  const isBuggyWithPricing = Boolean(
    isBuggyTour &&
      !hasActivePricedBuggyPackages &&
      buggyPricingConfig &&
      (activeBuggyDurations.length > 0 ||
        (buggyPricingConfig.riderPrice ?? 0) > 0 ||
        (buggyPricingConfig.adultPassengerPrice ?? 0) > 0 ||
        (buggyPricingConfig.childPassengerPrice ?? 0) > 0)
  );
  const [buggyQuantity, setBuggyQuantity] = useState<number>(1);
  const [buggyRiders, setBuggyRiders] = useState<number>(0);
  const [buggyAdultPassengers, setBuggyAdultPassengers] = useState<number>(1);
  const [buggyChildPassengers, setBuggyChildPassengers] = useState<number>(0);

  const sireyElephantsConfig = (
    (tour as {
      metadata?: {
        sireyElephantsConfig?: {
          programs?: Array<{
            id: string;
            name: string;
            description?: string;
            duration: string;
            availability?: string;
            adultSellingPrice: number;
            childSellingPrice: number;
          }>;
          photography?: {
            enabled: boolean;
            startingPrice?: number;
            price?: number;
          };
        };
      };
    } | undefined)?.metadata?.sireyElephantsConfig ?? null
  );
  const isSireyDynamicCheckout = Boolean(
    editorType === "SIREY_ELEPHANTS" &&
      Array.isArray(sireyElephantsConfig?.programs) &&
      sireyElephantsConfig.programs.length > 0
  );
  const [selectedSireyProgramId, setSelectedSireyProgramId] = useState<string>("");
  const [includePhotography, setIncludePhotography] = useState<boolean>(false);

  const aquaThrillConfig = (
    (tour as {
      metadata?: {
        aquaThrillConfig?: {
          currency?: string;
          durations?: Array<{
            id: string;
            label: string;
            durationMinutes: number;
            transferMode: "SELF_TRANSFER" | "HOTEL_TRANSFER";
            isActive: boolean;
          }>;
          boats?: Array<{
            id: string;
            durationId: string;
            boatModel: string;
            boatLengthFt: number;
            minPax: number;
            maxPassengers: number;
            maxWeightKg: number;
            sellingPrice: number;
            discountedPrice?: number | null;
            vatApplicable?: boolean;
            isActive: boolean;
          }>;
          transferRules?: Array<{
            id: string;
            label: string;
            chargeType: "COMPLIMENTARY" | "PER_PERSON" | "PER_VEHICLE";
            amount: number;
            areas: string[];
            applicableDurationIds?: string[];
          }>;
          includedServices?: string[];
          policies?: {
            weatherDisclaimer?: string;
          };
        };
      };
    } | undefined)?.metadata?.aquaThrillConfig ?? null
  );
  const isAquaThrillDynamicCheckout = Boolean(
    editorType === "AQUATHRILL" &&
      Array.isArray(aquaThrillConfig?.durations) &&
      aquaThrillConfig.durations.some((d) => d.isActive) &&
      Array.isArray(aquaThrillConfig?.boats) &&
      aquaThrillConfig.boats.some((b) => b.isActive)
  );
  const [selectedAquaDurationId, setSelectedAquaDurationId] = useState<string>("");
  const [selectedAquaBoatId, setSelectedAquaBoatId] = useState<string>("");
  const [selectedAquaPickupArea, setSelectedAquaPickupArea] = useState<string>("");

  const catamaranConfig = (
    (tour as { metadata?: { catamaranConfig?: CatamaranConfig } } | undefined)?.metadata
      ?.catamaranConfig ?? null
  );
  const isCatamaranDynamicCheckout = Boolean(
    editorType === "CATAMARAN" &&
      Array.isArray(catamaranConfig?.programs) &&
      catamaranConfig.programs.some((p) => p.isActive !== false)
  );
  const [catamaranSelection, setCatamaranSelection] = useState<CatamaranSelectionState | null>(null);
  const [catamaranBreakdown, setCatamaranBreakdown] =
    useState<CatamaranLivePricingBreakdown | null>(null);
  const jetskiInsuranceConfig = (
    (tour as { metadata?: { jetskiInsuranceConfig?: JetskiInsuranceConfig } } | undefined)
      ?.metadata?.jetskiInsuranceConfig ?? null
  );
  const isJetskiInsuranceSelectable = Boolean(
    editorType === "JETSKI" && jetskiInsuranceConfig?.enabled
  );
  const resolvedJetskiInsuranceBasis =
    jetskiInsuranceConfig?.pricingBasis === "PER_BOOKING" ? "PER_BOOKING" : "PER_JETSKI";
  const [includeJetskiInsurance, setIncludeJetskiInsurance] = useState(false);

  React.useEffect(() => {
    if (!isCatamaranDynamicCheckout || !catamaranConfig) return;
    setCatamaranSelection((prev) => {
      if (prev) return prev;
      const base = buildDefaultCatamaranSelection(catamaranConfig);
      const qProg = searchParams.get("programId");
      const qDest = searchParams.get("destinationId");
      const qSched = searchParams.get("departureSchedule");
      const qDate = searchParams.get("travelDate");
      const qGuests = searchParams.get("guests");
      const qFoods = searchParams.get("foodIds");
      const qSvcs = searchParams.get("serviceIds");
      return {
        ...base,
        ...(qProg ? { programId: qProg } : {}),
        ...(qDest ? { destinationId: qDest } : {}),
        ...(qSched ? { departureSchedule: qSched } : {}),
        ...(qDate ? { travelDate: qDate } : {}),
        ...(qGuests && Number(qGuests) > 0 ? { guests: Number(qGuests) } : {}),
        ...(qFoods ? { foodMenuOptionIds: qFoods.split(",").filter(Boolean) } : {}),
        ...(qSvcs
          ? {
              optionalServiceSelections: qSvcs
                .split(",")
                .filter(Boolean)
                .map((entry) => {
                  const [id, qty] = entry.split(":");
                  return { id, quantity: Math.max(1, Number(qty) || 1) };
                }),
            }
          : {}),
      };
    });
  }, [isCatamaranDynamicCheckout, catamaranConfig, searchParams]);
  const isAquaThrillTour = Boolean(
    !isGeneralTour &&
      (canonicalTourType === "AQUATHRILL" ||
        editorType === "AQUATHRILL" ||
        operator.includes("AQUATHRILL") ||
        tour?.categoryName?.toLowerCase().includes("speedboat") ||
        tour?.packages?.some((p) => p.name.toLowerCase().includes("aquathrill")))
  );
  const isJetskiTour = Boolean(
    !isGeneralTour &&
    isPackageTour &&
    !isAquaThrillTour &&
    !isBuggyTour &&
    !isAtvTour &&
    editorType !== "AQUATHRILL" &&
    (canonicalTourType === "JETSKI" ||
      editorType === "JETSKI" ||
      operator.includes("JETSKI") ||
      operator.includes("JET_SKI") ||
      operator.includes("SUNRISE") ||
      hasJetskiPackageSignal)
  );
  const [selectedPackageId, setSelectedPackageId] = useState<string>("");
  const [packageQuantity, setPackageQuantity] = useState<number>(1);
  const [selectedJetskiModels, setSelectedJetskiModels] = useState<
    Record<string, { quantity: number; riders: number }>
  >({});
  const effectivePackageQuantity = isJetskiTour ? packageQuantity : 1;
  const [selectedTimeSlotId, setSelectedTimeSlotId] = useState<string>("");
  const [selectedPickupZoneId, setSelectedPickupZoneId] = useState<string>("");
  const [isPrivateTransfer, setIsPrivateTransfer] = useState(false);
  const [noTransferNeeded, setNoTransferNeeded] = useState(false);
  const [includeLanguageGuide, setIncludeLanguageGuide] = useState(false);
  const [selectedTourPackagePickupLocation, setSelectedTourPackagePickupLocation] = useState("");
  const [selectedTourPackagePickupTime, setSelectedTourPackagePickupTime] = useState("");

  const tourPackagePricingConfig = useMemo(
    () => extractTourPackagePricing(tour?.metadata),
    [tour?.metadata]
  );
  const tourPackagePickupConfig = useMemo(
    () => extractTourPackagePickup(tour?.metadata),
    [tour?.metadata]
  );
  const isTourPackageDynamicCheckout = Boolean(
    !isAquaThrillDynamicCheckout &&
      !isSireyDynamicCheckout &&
      !isAtvWithPricing &&
      !isJetskiTour &&
      isTourPackageService(tour?.editorType, tour?.metadata) &&
      tourPackagePricingConfig
  );

  // Mandatory Hotel Information (Split into Hotel Name & Room Number)
  const [hotelName, setHotelName] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [pickupPoint, setPickupPoint] = useState("");

  // Auto-select first active package, timeslot, and pickup zone when tour loads
  React.useEffect(() => {
    if (tour?.packages && tour.packages.length > 0 && !selectedPackageId) {
      const firstActive = tour.packages.find((p) => p.isActive) || tour.packages[0];
      if (firstActive) {
        setSelectedPackageId(firstActive.id);
        const initialRiders = Math.max(firstActive.minPax ?? 1, 1);
        setSelectedJetskiModels((prev) =>
          Object.keys(prev).length === 0 ? { [firstActive.id]: { quantity: 1, riders: initialRiders } } : prev
        );
      }
    }
    if (tour?.timeSlots && tour.timeSlots.length > 0 && !selectedTimeSlotId) {
      const firstActive = tour.timeSlots.find((s) => s.isActive) || tour.timeSlots[0];
      if (firstActive) setSelectedTimeSlotId(firstActive.id);
    }
    if (tour?.pickupZones && tour.pickupZones.length > 0 && !selectedPickupZoneId) {
      const firstActive = tour.pickupZones.find((z) => z.isActive) || tour.pickupZones[0];
      if (firstActive) setSelectedPickupZoneId(firstActive.id);
    }
  }, [tour, selectedPackageId, selectedTimeSlotId, selectedPickupZoneId]);

  // Mandatory Lead Traveler Contact Details
  const [fullName, setFullName] = useState(!isAgent ? (currentUser?.name || "") : "");
  const [email, setEmail] = useState(!isAgent ? (currentUser?.email || "") : "");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  // Field-level error validation state
  const [formErrors, setFormErrors] = useState<{
    fullName?: string;
    email?: string;
    phone?: string;
    hotelName?: string;
    roomNumber?: string;
    pickupPoint?: string;
    travelDate?: string;
    passengers?: string;
  }>({});

  // Agent Custom Rate state
  const [useAgentRate, setUseAgentRate] = useState(false);
  const [agentProposedPrice, setAgentProposedPrice] = useState("");

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>("OMISE");
  const [flexibleTxReference, setFlexibleTxReference] = useState("");
  const [flexibleReceiptUrl, setFlexibleReceiptUrl] = useState("");
  const omiseCardFormRef = React.useRef<OmiseCardFormRef>(null);
  const [transferReference, setTransferReference] = useState("");
  const [receiptNote, setReceiptNote] = useState("");

  // Submission & feedback states
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [manualSuccessBookingId, setManualSuccessBookingId] = useState<string | null>(null);
  const [awaitingApprovalBookingId, setAwaitingApprovalBookingId] = useState<string | null>(null);

  // Sync user info if loaded after mount (only for customer)
  React.useEffect(() => {
    let timer: NodeJS.Timeout;
    if (currentUser && !isAgent) {
      timer = setTimeout(() => {
        if (!fullName && currentUser.name) setFullName(currentUser.name);
        if (!email && currentUser.email) setEmail(currentUser.email);
      }, 0);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [currentUser, fullName, email, isAgent]);

  // Unit & Package pricing calculations
  const currency = tour?.price?.currency || (tour?.packages?.[0]?.currency) || "THB";
  const unitAdultPrice = tour?.price?.amount ?? 0;

  const tiers = tour?.pricingTiers ?? [];
  const childTier = tiers.find((t) => /child/i.test(t.tierName));
  const infantTier = tiers.find((t) => /infant/i.test(t.tierName));

  const selectedPackage = useMemo(() => {
    if (!tour?.packages || tour.packages.length === 0) return null;
    return tour.packages.find((p) => p.id === selectedPackageId) || tour.packages[0] || null;
  }, [tour?.packages, selectedPackageId]);

  // Program rate resolution for elephant sanctuary or per-person package
  const elephantAdultPrice = selectedPackage ? selectedPackage.sellingPrice : unitAdultPrice;
  const elephantChildPrice = useMemo(() => {
    if (!isElephantTour) return 0;
    // Check if metadata.programs defines specific adult/child rates
    const metaPrograms = (tourMetadata?.programs as Array<{ id?: string; name?: string; adultPrice?: number; childPrice?: number }>) || [];
    const metaProg = metaPrograms.find(
      (p) => (p.id && p.id === selectedPackage?.id) || (p.name && p.name === selectedPackage?.name)
    );
    if (metaProg && typeof metaProg.childPrice === "number") {
      return metaProg.childPrice;
    }
    // Fallbacks for known Sanctuary programs
    if (selectedPackage?.name?.includes("Program 1") || selectedPackage?.name?.toLowerCase().includes("feed and care") || selectedPackage?.name?.toLowerCase().includes("feed, care")) {
      return 900;
    }
    if (selectedPackage?.name?.includes("Program 2") || selectedPackage?.name?.toLowerCase().includes("bathe")) {
      return 2500;
    }
    return selectedPackage ? Math.min(selectedPackage.sellingPrice, 2500) : 900;
  }, [isElephantTour, selectedPackage, tourMetadata]);

  const effectiveAdultPrice = isElephantTour ? elephantAdultPrice : unitAdultPrice;
  const effectiveChildPrice = isElephantTour
    ? elephantChildPrice
    : childTier && childTier.price >= 0
    ? childTier.price
    : Math.round(unitAdultPrice * 0.7 * 100) / 100;
  const effectiveInfantPrice =
    infantTier && infantTier.price >= 0 ? infantTier.price : 0;

  // Package limits & clamping
  const minPax = selectedPackage?.minPax ?? 1;
  const maxPax = (selectedPackage?.maxCapacity ?? 8) * effectivePackageQuantity;

  // Clamp passengers when selectedPackage or packageQuantity changes for PER_PACKAGE tours
  React.useEffect(() => {
    if (isPackageTour && selectedPackage) {
      const min = selectedPackage.minPax ?? 1;
      const max = (selectedPackage.maxCapacity ?? 8) * effectivePackageQuantity;
      setAdults((prev) => {
        if (prev < min) return min;
        if (prev > max) return max;
        return prev;
      });
      setSelectedJetskiModels((prev) => {
        const cur = prev[selectedPackage.id];
        if (!cur) return prev;
        if (cur.riders < min) {
          return { ...prev, [selectedPackage.id]: { ...cur, riders: min } };
        }
        return prev;
      });
      setChildren(0);
      setInfants(0);
    }
  }, [isPackageTour, selectedPackage, effectivePackageQuantity]);

  const selectedTimeSlot = useMemo(() => {
    if (!tour?.timeSlots) return null;
    return tour.timeSlots.find((s) => s.id === selectedTimeSlotId) || null;
  }, [tour?.timeSlots, selectedTimeSlotId]);

  const isAfternoonSession = useMemo(() => {
    if (!selectedTimeSlot) return false;
    const name = (selectedTimeSlot.name || "").toLowerCase();
    const rawTime = (selectedTimeSlot.departureTime || "").trim().toUpperCase();

    // 1. Explicit session name takes highest priority
    if (name.includes("morning")) return false;
    if (name.includes("afternoon") || name.includes("sunset")) return true;

    // 2. Explicit AM/PM marker in departureTime
    if (/\bAM\b/.test(rawTime)) return false;
    if (/\bPM\b/.test(rawTime)) return true;

    // 3. Parse numeric 24-hour hour (never use lexicographical string comparison like "6:30" >= "12:00")
    const hourMatch = rawTime.match(/^(\d{1,2})/);
    if (hourMatch) {
      const hour = parseInt(hourMatch[1], 10);
      return hour >= 12;
    }

    return false;
  }, [selectedTimeSlot]);

  const selectedZone = useMemo(() => {
    if (!tour?.pickupZones) return null;
    return tour.pickupZones.find((z) => z.id === selectedPickupZoneId) || null;
  }, [tour?.pickupZones, selectedPickupZoneId]);

  const isNoTransferSupportedPackage = Boolean(
    isAquaThrillTour ||
      isJetskiTour ||
      isAtvTour ||
      isBuggyTour ||
      isSireyDynamicCheckout ||
      editorType === "SIREY_ELEPHANTS" ||
      isGeneralTour ||
      isTourPackageDynamicCheckout ||
      editorType === "TOUR_PACKAGE"
  );

  const packageTransferSettings = useMemo(() => {
    if (!isNoTransferSupportedPackage) {
      return { allowNoTransferNeeded: false };
    }
    const raw = (tour?.metadata as Record<string, any> | undefined)?.transferSettings;
    if (!raw || typeof raw !== "object") {
      return { allowNoTransferNeeded: false };
    }
    return {
      allowNoTransferNeeded: Boolean(raw.allowNoTransferNeeded),
    };
  }, [isNoTransferSupportedPackage, tour?.metadata]);

  // Calculate dynamic pickup time based on selected departure session
  const pickupTimeDisplay = useMemo(() => {
    if (!selectedZone) return "Scheduled upon booking confirmation";
    if (isAfternoonSession && selectedZone.afternoonPickupTime) {
      return selectedZone.afternoonPickupTime;
    }
    if (!isAfternoonSession && selectedZone.morningPickupTime) {
      return selectedZone.morningPickupTime;
    }
    return selectedZone.morningPickupTime || selectedZone.afternoonPickupTime || "Scheduled upon booking";
  }, [selectedZone, isAfternoonSession]);

  const pierArrivalCutoffDisplay = useMemo(() => {
    if (isAfternoonSession) {
      return selectedZone?.afternoonPierArrival || "12:30 PM";
    }
    return selectedZone?.morningPierArrival || "08:30 AM";
  }, [selectedZone, isAfternoonSession]);

  const selectedMultiModels = useMemo(() => {
    if ((!isJetskiTour && !isAquaThrillTour) || !tour?.packages) return [];
    return tour.packages
      .filter((p) => Boolean(selectedJetskiModels[p.id]))
      .map((p) => {
        const entry = selectedJetskiModels[p.id];
        const qty = Math.max(1, Math.min(20, entry.quantity));
        const maxRiders = (p.maxCapacity || (isAquaThrillTour ? 8 : 2)) * qty;
        const riders = Math.max(1, Math.min(maxRiders, entry.riders));
        return {
          packageId: p.id,
          name: p.name,
          unitPrice: p.sellingPrice,
          currency: p.currency || currency,
          quantity: qty,
          riders,
          maxCapacity: p.maxCapacity || (isAquaThrillTour ? 8 : 2),
          subtotal: Math.round(p.sellingPrice * qty * 100) / 100,
        };
      });
  }, [isJetskiTour, isAquaThrillTour, tour?.packages, selectedJetskiModels, currency]);

  const isMultiModelSelection = (isJetskiTour || isAquaThrillTour) && selectedMultiModels.length > 1;
  const totalMultiQuantity = useMemo(
    () => selectedMultiModels.reduce((sum, m) => sum + m.quantity, 0),
    [selectedMultiModels]
  );
  const totalMultiRiders = useMemo(
    () => selectedMultiModels.reduce((sum, m) => sum + m.riders, 0),
    [selectedMultiModels]
  );
  const multiModelSubtotal = useMemo(
    () => Math.round(selectedMultiModels.reduce((sum, m) => sum + m.subtotal, 0) * 100) / 100,
    [selectedMultiModels]
  );

  const pickupSurcharge = useMemo(() => {
    if (noTransferNeeded) return 0;
    if (!selectedZone) return 0;
    if (selectedZone.transferType === "PRIVATE") {
      return Number(selectedZone.privateTransferCharge ?? 0);
    }
    if (isPrivateTransfer) {
      return selectedZone.hasPrivateTransfer ? (selectedZone.privateTransferCharge ?? 1600) : 0;
    }
    if (selectedZone.transferType === "FREE") {
      return 0;
    }
    if (selectedZone.surchargeUnit === "PER_PERSON") {
      const paxCount =
        (isJetskiTour || isAquaThrillTour) && selectedMultiModels.length > 0
          ? totalMultiRiders
          : adults + children + infants;
      return selectedZone.surchargeAmount * paxCount;
    }
    return selectedZone.surchargeAmount;
  }, [noTransferNeeded, selectedZone, isPrivateTransfer, isJetskiTour, isAquaThrillTour, selectedMultiModels.length, totalMultiRiders, adults, children, infants]);

  const toggleJetskiModel = (pkgId: string) => {
    setSelectedPackageId(pkgId);
    setSelectedJetskiModels((prev) => {
      // For single-package speedboats (where user clicks another card to switch package)
      if (isAquaThrillTour) {
        const pkg = tour?.packages?.find((p) => p.id === pkgId);
        const initialRiders = Math.max(pkg?.minPax ?? 1, 1);
        return { [pkgId]: { quantity: 1, riders: initialRiders } };
      }

      const exists = Boolean(prev[pkgId]);
      if (exists) {
        const keys = Object.keys(prev);
        if (keys.length <= 1) return prev; // keep at least 1 selected
        const next = { ...prev };
        delete next[pkgId];
        const firstRemaining = Object.keys(next)[0];
        if (firstRemaining) setSelectedPackageId(firstRemaining);
        return next;
      }
      const pkg = tour?.packages?.find((p) => p.id === pkgId);
      const initialRiders = Math.max(pkg?.minPax ?? 1, 1);
      return { ...prev, [pkgId]: { quantity: 1, riders: initialRiders } };
    });
  };

  const updateJetskiModelEntry = (
    pkgId: string,
    maxPerUnit: number,
    updater: (cur: { quantity: number; riders: number }) => { quantity: number; riders: number }
  ) => {
    setSelectedJetskiModels((prev) => {
      const pkg = tour?.packages?.find((p) => p.id === pkgId);
      const minPax = pkg?.minPax ?? 1;
      const cur = prev[pkgId] || { quantity: 1, riders: Math.max(minPax, 1) };
      const raw = updater(cur);
      const quantity = Math.max(1, Math.min(20, raw.quantity));
      const minRiders = Math.max(1, minPax);
      const riders = Math.max(minRiders, Math.min(maxPerUnit * quantity, raw.riders));
      return { ...prev, [pkgId]: { quantity, riders } };
    });
  };

  const tourPackagePreview = useMemo(() => {
    if (!isTourPackageDynamicCheckout || !tourPackagePricingConfig) return null;
    const rawTaxRate = (tour?.metadata as Record<string, unknown> | undefined)?.taxRate;
    const taxRate = typeof rawTaxRate === "number" && Number.isFinite(rawTaxRate) ? rawTaxRate : 0;
    return calculateTourPackagePreview(tourPackagePricingConfig, {
      adults,
      children,
      infants,
      includeLanguageGuide,
      isPrivateTransfer: noTransferNeeded ? false : isPrivateTransfer,
      pickupConfig: tourPackagePickupConfig,
      taxRate,
      currency: tour?.price?.currency || "THB",
    });
  }, [
    isCatamaranDynamicCheckout,
    catamaranBreakdown,
    isTourPackageDynamicCheckout,
    tourPackagePricingConfig,
    tourPackagePickupConfig,
    tour?.metadata,
    tour?.price?.currency,
    adults,
    children,
    infants,
    includeLanguageGuide,
    isPrivateTransfer,
    noTransferNeeded,
  ]);

  const totalCalculatedPrice = useMemo(() => {
    if (isCatamaranDynamicCheckout && catamaranBreakdown) {
      return catamaranBreakdown.total;
    }
    if (isTourPackageDynamicCheckout && tourPackagePreview) {
      return tourPackagePreview.finalTotal;
    }
    if (hasActivePricedBuggyPackages && tour?.packages) {
      const activePkg =
        tour.packages.find((p) => p.id === selectedPackageId && p.isActive !== false) ||
        tour.packages.find((p) => p.isActive !== false && Number(p.sellingPrice) > 0);
      const unitPrice = Number(activePkg?.sellingPrice ?? 0);
      const rPrice = Math.max(0, Number(buggyPricingConfig?.riderPrice ?? 0) || 0);
      const aPrice = Math.max(0, Number(buggyPricingConfig?.adultPassengerPrice ?? 0) || 0);
      const cPrice = Math.max(0, Number(buggyPricingConfig?.childPassengerPrice ?? 0) || 0);
      const buggyCombined =
        buggyQuantity * unitPrice +
        buggyRiders * rPrice +
        buggyAdultPassengers * aPrice +
        buggyChildPassengers * cPrice;
      return Math.round((buggyCombined + pickupSurcharge) * 100) / 100;
    }
    if (isBuggyWithPricing && buggyPricingConfig) {
      if (selectedBuggyDuration) {
        const riderPrice = Number(selectedBuggyDuration.driverPrice ?? 0);
        const passengerPrice = Number(selectedBuggyDuration.passengerPrice ?? 0);
        const buggyTotal = buggyRiders * riderPrice + buggyAdultPassengers * passengerPrice;
        return Math.round((buggyTotal + pickupSurcharge) * 100) / 100;
      }
      const riderPrice = Number(buggyPricingConfig.riderPrice ?? 0);
      const adultPassengerPrice = Number(buggyPricingConfig.adultPassengerPrice ?? 0);
      const childPassengerPrice = Number(buggyPricingConfig.childPassengerPrice ?? 0);
      const buggyTotal =
        buggyRiders * riderPrice +
        buggyAdultPassengers * adultPassengerPrice +
        buggyChildPassengers * childPassengerPrice;
      return Math.round((buggyTotal + pickupSurcharge) * 100) / 100;
    }
    if (isAtvWithPricing && atvPricingConfig) {
      if (selectedAtvDuration) {
        const riderPrice = Number(selectedAtvDuration.driverPrice ?? 0);
        const passengerPrice = Number(selectedAtvDuration.passengerPrice ?? 0);
        const atvTotal = atvQuantity * riderPrice + atvAdults * passengerPrice;
        return Math.round((atvTotal + pickupSurcharge) * 100) / 100;
      }
      const atvCharterPrice = Number(atvPricingConfig.atvCharterPrice ?? 0);
      const adultPrice = Number(atvPricingConfig.adultPrice ?? 0);
      const childPrice = Number(atvPricingConfig.childPrice ?? 0);
      const atvTotal =
        atvQuantity * atvCharterPrice +
        atvAdults * adultPrice +
        atvChildren * childPrice;
      return Math.round((atvTotal + pickupSurcharge) * 100) / 100;
    }
    if ((isJetskiTour || isAquaThrillTour) && selectedMultiModels.length > 0) {
      const totalJetskiUnits = selectedMultiModels.reduce((sum, m) => sum + Math.max(1, m.quantity), 0);
      const insuranceCharge =
        isJetskiInsuranceSelectable && jetskiInsuranceConfig && includeJetskiInsurance
          ? resolvedJetskiInsuranceBasis === "PER_JETSKI"
            ? jetskiInsuranceConfig.price * totalJetskiUnits
            : jetskiInsuranceConfig.price
          : 0;
      return Math.round((multiModelSubtotal + pickupSurcharge + insuranceCharge) * 100) / 100;
    }
    if (isPackageTour && selectedPackage) {
      const insuranceCharge =
        isJetskiInsuranceSelectable && jetskiInsuranceConfig && includeJetskiInsurance
          ? resolvedJetskiInsuranceBasis === "PER_JETSKI"
            ? jetskiInsuranceConfig.price * effectivePackageQuantity
            : jetskiInsuranceConfig.price
          : 0;
      return Math.round((selectedPackage.sellingPrice * effectivePackageQuantity + pickupSurcharge + insuranceCharge) * 100) / 100;
    }
    return (
      Math.round(
        (adults * effectiveAdultPrice +
          children * effectiveChildPrice +
          infants * effectiveInfantPrice +
          pickupSurcharge) *
          100
      ) / 100
    );
  }, [
    isCatamaranDynamicCheckout,
    catamaranBreakdown,
    isTourPackageDynamicCheckout,
    tourPackagePreview,
    isJetskiTour,
    jetskiInsuranceConfig,
    includeJetskiInsurance,
    isAquaThrillTour,
    selectedMultiModels.length,
    multiModelSubtotal,
    isBuggyWithPricing,
    buggyPricingConfig,
    buggyRiders,
    buggyAdultPassengers,
    buggyChildPassengers,
    isAtvWithPricing,
    atvPricingConfig,
    atvQuantity,
    atvAdults,
    atvChildren,
    isPackageTour,
    selectedPackage,
    effectivePackageQuantity,
    pickupSurcharge,
    adults,
    children,
    infants,
    effectiveAdultPrice,
    effectiveChildPrice,
    effectiveInfantPrice,
  ]);

  // Agent pricing limit logic
  const pricingLimit = agentPricingLimitsRes?.data;
  const maxDiscountPercentage = pricingLimit?.maxDiscountPercentage ?? 0;

  const minAutoApprovePrice = useMemo(() => {
    if (totalCalculatedPrice <= 0) return totalCalculatedPrice;
    return (
      Math.round(totalCalculatedPrice * (1 - maxDiscountPercentage / 100) * 100) / 100
    );
  }, [maxDiscountPercentage, totalCalculatedPrice]);

  const effectiveAgentPrice = useMemo(() => {
    if (!isAgent || !useAgentRate || !agentProposedPrice.trim()) {
      return totalCalculatedPrice;
    }
    const parsed = Number(agentProposedPrice);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : totalCalculatedPrice;
  }, [isAgent, useAgentRate, agentProposedPrice, totalCalculatedPrice]);

  const willRequirePriceApproval =
    isAgent &&
    useAgentRate &&
    effectiveAgentPrice < totalCalculatedPrice &&
    effectiveAgentPrice < minAutoApprovePrice;

  const effectiveFinalPrice = isAgent && useAgentRate ? effectiveAgentPrice : totalCalculatedPrice;

  const isBusy =
    isSubmitting ||
    isCustomerBookingLoading ||
    isGuestBookingLoading ||
    isCustomerStripeLoading ||
    isCustomerManualPaymentLoading ||
    isCreatingAgentCustomer ||
    isAgentBookingLoading ||
    isAgentStripeLoading ||
    isAgentManualPaymentLoading;

  // Validation function for checkout fields
  const validateForm = () => {
    const errors: typeof formErrors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedHotel = hotelName.trim();
    const trimmedRoom = roomNumber.trim();

    if (!travelDate) {
      errors.travelDate = "Please select a valid travel date.";
    }

    if (!trimmedName) {
      errors.fullName = isAgent
        ? "Please enter the client's full name."
        : "Please enter your full name.";
    } else if (trimmedName.length < 2) {
      errors.fullName = "Full name must be at least 2 characters.";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail) {
      errors.email = "Please enter a valid email address.";
    } else if (!emailRegex.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address (e.g. name@example.com).";
    }

    // Phone is mandatory for lead traveler
    const phoneDigits = trimmedPhone.replace(/\D/g, "");
    if (!trimmedPhone) {
      errors.phone = "Please enter a phone number or WhatsApp contact.";
    } else if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      errors.phone = "Please enter a valid phone number (7-15 digits).";
    }

    // Hotel information is mandatory unless customer selected No Transfer Needed
    if (!noTransferNeeded) {
      if (!trimmedHotel) {
        errors.hotelName = "Hotel Name is required for pickup coordination.";
      }
      if (!trimmedRoom) {
        errors.roomNumber = "Room Number is required for tour driver pickup.";
      }
      const hasConfiguredPickupZones = Boolean(tour?.pickupZones && tour.pickupZones.length > 0);
      if (!hasConfiguredPickupZones && !pickupPoint.trim()) {
        errors.pickupPoint = "Pickup Point / Location is required for driver pickup.";
      }
    }

    // Capacity validation for PER_PACKAGE tours
    if (isPackageTour && selectedPackage && !isBuggyTour && !isAtvTour) {
      const min = selectedPackage.minPax ?? 1;
      const max = (selectedPackage.maxCapacity ?? 8) * effectivePackageQuantity;
      if (adults < min || adults > max) {
        errors.passengers = `Passenger count must be between ${min} and ${max} for ${selectedPackage.name}.`;
      }
    }

    // Capacity validation for Buggy tours
    if (isBuggyTour) {
      const maxPerBuggy = Math.max(1, Number(selectedPackage?.maxCapacity ?? 2));
      const totalBuggyOccupants = buggyRiders + buggyAdultPassengers + buggyChildPassengers;
      const maxBuggyCapacity = buggyQuantity * maxPerBuggy;
      if (totalBuggyOccupants < 1) {
        errors.passengers = "Please select at least 1 occupant (rider or passenger).";
      } else if (totalBuggyOccupants > maxBuggyCapacity) {
        errors.passengers = `Total occupants (${totalBuggyOccupants}) exceed maximum vehicle capacity of ${maxBuggyCapacity} for ${buggyQuantity} buggy unit(s).`;
      }
    }

    setFormErrors(errors);
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) {
      return;
    }
    setErrorMsg(null);

    if (!tourId) {
      setErrorMsg("Please select a tour to book.");
      return;
    }

    if (isTourPackageDynamicCheckout && tourPackagePreview?.guestLimitError) {
      setErrorMsg(tourPackagePreview.guestLimitError);
      return;
    }

    const validationErrors = validateForm();
    const errorKeys = Object.keys(validationErrors);
    if (errorKeys.length > 0) {
      const fieldLabels: Record<string, string> = {
        travelDate: "Travel Date",
        fullName: "Lead Traveler Name",
        email: "Email Address",
        phone: "Phone Number",
        hotelName: "Hotel Name",
        roomNumber: "Room Number",
        pickupPoint: "Pickup Point / Location",
        passengers: "Passengers",
      };
      const missingFields = errorKeys.map((key) => fieldLabels[key] || key);
      setErrorMsg(
        `Please complete all mandatory fields marked with an asterisk (*): ${missingFields.join(", ")}.`
      );
      return;
    }

    if (
      isAtvWithPricing &&
      (atvPricingConfig?.durationOptions?.length ?? 0) > 0 &&
      (activeAtvDurations.length === 0 ||
        !selectedAtvDuration ||
        !activeAtvDurations.some((o) => o.id === selectedAtvDuration.id))
    ) {
      setErrorMsg("Please select a valid active ATV duration option before confirming.");
      return;
    }

    if (
      !noTransferNeeded &&
      hasAtvPickupSchedule &&
      (!selectedAtvPickupArea ||
        !selectedAtvPickupTime ||
        !isValidAtvPickupSelection(atvPickupAreas, selectedAtvPickupArea, selectedAtvPickupTime))
    ) {
      setErrorMsg("Please select a valid ATV pickup area and pickup time before confirming.");
      return;
    }

    setIsSubmitting(true);

    try {
      let createdBookingId = "";
      let requiresApproval = false;

      const origin = typeof window !== "undefined" ? window.location.origin : "";
      
      // Combine validated hotel name, room number, and optional pickup point safely into pickupLocation
      const trimmedPickupPoint = pickupPoint.trim();
      const basePickupLocation = trimmedPickupPoint
        ? `${hotelName.trim()}, Room ${roomNumber.trim()} (${trimmedPickupPoint})`
        : `${hotelName.trim()}, Room ${roomNumber.trim()}`;
      const pickupLocationCombined =
        !noTransferNeeded && isTourPackageDynamicCheckout && selectedTourPackagePickupLocation
          ? `${selectedTourPackagePickupLocation} — ${basePickupLocation}`
          : basePickupLocation;
      const tourPackageDepartureTime =
        !noTransferNeeded && isTourPackageDynamicCheckout && selectedTourPackagePickupTime
          ? selectedTourPackagePickupTime
          : undefined;
      
      const contactSummary = `Contact: ${fullName.trim()} (${email.trim()}${phone.trim() ? `, ${phone.trim()}` : ""})`;
      const combinedNotes = notes.trim()
        ? `${contactSummary} | Notes: ${notes.trim()}`
        : contactSummary;

      if (isAgent) {
        // Step A: Resolve or create customer account for the client
        const custRes = await createAgentCustomer({
          name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
        }).unwrap();

        const resolvedCustomerId = custRes.data.id;

        // Step B: Create agent booking
        const agentBookingRes = await createAgentBooking({
          customerId: resolvedCustomerId,
          serviceId: tour!.id,
          packageId: isPackageTour
            ? ((isJetskiTour || isAquaThrillTour) && selectedMultiModels[0] ? selectedMultiModels[0].packageId : selectedPackageId || undefined)
            : undefined,
          packageQuantity: (isJetskiTour || isAquaThrillTour)
            ? totalMultiQuantity
            : isBuggyTour
            ? buggyQuantity
            : isAtvTour
            ? atvQuantity
            : undefined,
          ...(isAtvTour && selectedAtvDuration?.id
            ? {
                durationOptionId: selectedAtvDuration.id,
                riderQuantity: atvQuantity,
                passengerQuantity: atvAdults,
                children: 0,
                ...(!noTransferNeeded && hasAtvPickupSchedule && selectedAtvPickupArea && selectedAtvPickupTime
                  ? {
                      pickupArea: selectedAtvPickupArea,
                      departureTime: selectedAtvPickupTime,
                    }
                  : {}),
              }
            : {}),
          packageItems:
            (isJetskiTour || isAquaThrillTour) && selectedMultiModels.length > 0
              ? selectedMultiModels.map((m) => ({
                  packageId: m.packageId,
                  quantity: m.quantity,
                  riders: m.riders,
                }))
              : undefined,
          timeSlotId: selectedTimeSlotId || undefined,
          pickupZoneId: noTransferNeeded ? undefined : (selectedPickupZoneId || undefined),
          pickupLocation: noTransferNeeded ? undefined : pickupLocationCombined,
          ...(tourPackageDepartureTime ? { departureTime: tourPackageDepartureTime } : {}),
          isPrivateTransfer: noTransferNeeded
            ? false
            : Boolean(selectedZone?.transferType === "PRIVATE" || isPrivateTransfer),
          transferMode: noTransferNeeded
            ? ("NO_TRANSFER" as const)
            : selectedZone?.transferType === "PRIVATE" || isPrivateTransfer
              ? ("PRIVATE_TRANSFER" as const)
              : ("STANDARD_PICKUP" as const),
          ...(isTourPackageDynamicCheckout ? { includeLanguageGuide } : {}),
          ...(isJetskiInsuranceSelectable
            ? { includeJetskiInsurance }
            : {}),
          ...(isCatamaranDynamicCheckout && catamaranSelection
            ? {
                packageId: catamaranSelection.programId,
                destinationId: catamaranSelection.destinationId,
                departureSchedule: catamaranSelection.departureSchedule,
                travelDate: catamaranSelection.travelDate,
                adults: catamaranSelection.guests,
                children: 0,
                infants: 0,
                foodMenuOptionIds: catamaranSelection.foodMenuOptionIds,
                optionalServiceSelections: catamaranSelection.optionalServiceSelections,
              }
            : {}),
          travelDate,
          adults: isBuggyTour ? (buggyRiders + buggyAdultPassengers) : adults,
          children: isBuggyTour ? buggyChildPassengers : children,
          infants,
          riders: isBuggyTour ? buggyRiders : undefined,
          passengers: isBuggyTour ? buggyAdultPassengers : undefined,
          ...(isBuggyWithPricing && selectedBuggyDuration
            ? {
                durationOptionId: selectedBuggyDuration.id,
                riderQuantity: buggyRiders,
                passengerQuantity: buggyAdultPassengers,
              }
            : {}),
          proposedPrice: effectiveAgentPrice,
          notes: combinedNotes,
        }).unwrap();

        createdBookingId = agentBookingRes.data?.id;
        requiresApproval = Boolean(
          agentBookingRes.data?.requiresApproval ||
          agentBookingRes.data?.status === "AWAITING_APPROVAL"
        );

        if (!createdBookingId) {
          throw new Error("Failed to receive agent booking confirmation from server.");
        }

        if (requiresApproval) {
          setAwaitingApprovalBookingId(createdBookingId);
          return;
        }

        // Step C: Initiate agent payment via Omise Card (only when OMISE is selected)
        if (paymentMethod !== "OMISE") {
          window.location.href = `${origin}/checkout/success?bookingId=${createdBookingId}`;
          return;
        }
        if (!omiseCardFormRef.current) {
          throw new Error("Credit card form is not initialized.");
        }
        const omiseCardToken = await omiseCardFormRef.current.tokenize();
        if (paymentMethod !== "OMISE" || !omiseCardToken) {
          await createCustomerManualPayment({
            bookingId: createdBookingId,
            method: paymentMethod,
            reference: flexibleTxReference.trim() || undefined,
            receiptUrl: flexibleReceiptUrl.trim() || undefined,
          }).unwrap();
          window.location.href = `${origin}/checkout/success?bookingId=${createdBookingId}`;
          return;
        }

        const returnUrl = `${origin}/checkout/omise-return?bookingId=${createdBookingId}`;

        const omiseRes = await createCustomerOmiseCharge({
          bookingId: createdBookingId,
          token: omiseCardToken,
          returnUrl,
        }).unwrap();

        if (omiseRes.data?.requiresAction && omiseRes.data?.authorizeUri) {
          window.location.href = omiseRes.data.authorizeUri;
          return;
        }

        if (omiseRes.data?.status === "VERIFIED") {
          window.location.href = `${origin}/checkout/omise-return?bookingId=${createdBookingId}&paymentId=${omiseRes.data.paymentId}&status=verified`;
          return;
        }

        throw new Error(omiseRes.message || "Payment authorization could not be completed.");
      } else if (!isAuthenticated) {
        // Anonymous Guest Booking Flow
        let omiseCardToken: string | undefined;
        if (paymentMethod === "OMISE") {
          if (!omiseCardFormRef.current) {
            throw new Error("Credit card form is not initialized.");
          }
          omiseCardToken = await omiseCardFormRef.current.tokenize();
        }

        const guestRes = await createGuestBooking({
          customer: {
            name: fullName.trim(),
            email: email.trim(),
            phone: phone.trim() || null,
          },
          serviceId: tour!.id,
          packageId: isPackageTour
            ? ((isJetskiTour || isAquaThrillTour) && selectedMultiModels[0] ? selectedMultiModels[0].packageId : selectedPackageId || undefined)
            : undefined,
          packageQuantity: (isJetskiTour || isAquaThrillTour)
            ? totalMultiQuantity
            : isBuggyTour
            ? buggyQuantity
            : isAtvTour
            ? atvQuantity
            : undefined,
          ...(isAtvTour && selectedAtvDuration?.id
            ? {
                durationOptionId: selectedAtvDuration.id,
                riderQuantity: atvQuantity,
                passengerQuantity: atvAdults,
                children: 0,
                ...(!noTransferNeeded && hasAtvPickupSchedule && selectedAtvPickupArea && selectedAtvPickupTime
                  ? {
                      pickupArea: selectedAtvPickupArea,
                      departureTime: selectedAtvPickupTime,
                    }
                  : {}),
              }
            : {}),
          packageItems:
            (isJetskiTour || isAquaThrillTour) && selectedMultiModels.length > 0
              ? selectedMultiModels.map((m) => ({
                  packageId: m.packageId,
                  quantity: m.quantity,
                  riders: m.riders,
                }))
              : undefined,
          timeSlotId: selectedTimeSlotId || undefined,
          pickupZoneId: noTransferNeeded ? undefined : (selectedPickupZoneId || undefined),
          pickupLocation: noTransferNeeded ? undefined : pickupLocationCombined,
          ...(tourPackageDepartureTime ? { departureTime: tourPackageDepartureTime } : {}),
          isPrivateTransfer: noTransferNeeded
            ? false
            : Boolean(selectedZone?.transferType === "PRIVATE" || isPrivateTransfer),
          transferMode: noTransferNeeded
            ? ("NO_TRANSFER" as const)
            : selectedZone?.transferType === "PRIVATE" || isPrivateTransfer
              ? ("PRIVATE_TRANSFER" as const)
              : ("STANDARD_PICKUP" as const),
          ...(isTourPackageDynamicCheckout ? { includeLanguageGuide } : {}),
          ...(isJetskiInsuranceSelectable
            ? { includeJetskiInsurance }
            : {}),
          ...(isCatamaranDynamicCheckout && catamaranSelection
            ? {
                packageId: catamaranSelection.programId,
                destinationId: catamaranSelection.destinationId,
                departureSchedule: catamaranSelection.departureSchedule,
                travelDate: catamaranSelection.travelDate,
                adults: catamaranSelection.guests,
                children: 0,
                infants: 0,
                foodMenuOptionIds: catamaranSelection.foodMenuOptionIds,
                optionalServiceSelections: catamaranSelection.optionalServiceSelections,
              }
            : {}),
          travelDate,
          adults: isBuggyTour ? (buggyRiders + buggyAdultPassengers) : adults,
          children: isBuggyTour ? buggyChildPassengers : children,
          infants,
          riders: isBuggyTour ? buggyRiders : undefined,
          passengers: isBuggyTour ? buggyAdultPassengers : undefined,
          ...(isBuggyWithPricing && selectedBuggyDuration
            ? {
                durationOptionId: selectedBuggyDuration.id,
                riderQuantity: buggyRiders,
                passengerQuantity: buggyAdultPassengers,
              }
            : {}),
          notes: combinedNotes,
          referralCode,
        }).unwrap();

        const guestData = guestRes.data;
        createdBookingId = guestData?.booking?.id;
        const paymentToken = guestData?.paymentLink?.token;

        if (!createdBookingId || !paymentToken) {
          throw new Error("Failed to receive guest reservation from server.");
        }

        if (paymentMethod !== "OMISE" || !omiseCardToken) {
          window.location.href = `${origin}/checkout/success`;
          return;
        }

        const returnUrl = `${origin}/pay/${paymentToken}?status=omise-return`;

        const omiseRes = await createPublicOmiseCharge({
          token: paymentToken,
          cardToken: omiseCardToken,
          returnUrl,
        }).unwrap();

        if (omiseRes.data?.requiresAction && omiseRes.data?.authorizeUri) {
          window.location.href = omiseRes.data.authorizeUri;
          return;
        }

        if (omiseRes.data?.status === "VERIFIED") {
          window.location.href = `${origin}/pay/${paymentToken}?status=omise-return&paymentId=${omiseRes.data.paymentId}`;
          return;
        }

        throw new Error(omiseRes.message || "Payment authorization could not be completed.");
      } else {
        // Authenticated Customer Booking Flow
        let omiseCardToken: string | undefined;
        if (paymentMethod === "OMISE") {
          if (!omiseCardFormRef.current) {
            throw new Error("Credit card form is not initialized.");
          }
          omiseCardToken = await omiseCardFormRef.current.tokenize();
        }

        const bookingRes = await createCustomerBooking({
          customerId: currentUser!.id,
          serviceId: tour!.id,
          packageId: isPackageTour
            ? ((isJetskiTour || isAquaThrillTour) && selectedMultiModels[0] ? selectedMultiModels[0].packageId : selectedPackageId || undefined)
            : undefined,
          packageQuantity: (isJetskiTour || isAquaThrillTour)
            ? totalMultiQuantity
            : isBuggyTour
            ? buggyQuantity
            : isAtvTour
            ? atvQuantity
            : undefined,
          ...(isAtvTour && selectedAtvDuration?.id
            ? {
                durationOptionId: selectedAtvDuration.id,
                riderQuantity: atvQuantity,
                passengerQuantity: atvAdults,
                children: 0,
                ...(!noTransferNeeded && hasAtvPickupSchedule && selectedAtvPickupArea && selectedAtvPickupTime
                  ? {
                      pickupArea: selectedAtvPickupArea,
                      departureTime: selectedAtvPickupTime,
                    }
                  : {}),
              }
            : {}),
          packageItems:
            (isJetskiTour || isAquaThrillTour) && selectedMultiModels.length > 0
              ? selectedMultiModels.map((m) => ({
                  packageId: m.packageId,
                  quantity: m.quantity,
                  riders: m.riders,
                }))
              : undefined,
          timeSlotId: selectedTimeSlotId || undefined,
          pickupZoneId: noTransferNeeded ? undefined : (selectedPickupZoneId || undefined),
          pickupLocation: noTransferNeeded ? undefined : pickupLocationCombined,
          ...(tourPackageDepartureTime ? { departureTime: tourPackageDepartureTime } : {}),
          isPrivateTransfer: noTransferNeeded
            ? false
            : Boolean(selectedZone?.transferType === "PRIVATE" || isPrivateTransfer),
          transferMode: noTransferNeeded
            ? ("NO_TRANSFER" as const)
            : selectedZone?.transferType === "PRIVATE" || isPrivateTransfer
              ? ("PRIVATE_TRANSFER" as const)
              : ("STANDARD_PICKUP" as const),
          ...(isTourPackageDynamicCheckout ? { includeLanguageGuide } : {}),
          ...(isJetskiInsuranceSelectable
            ? { includeJetskiInsurance }
            : {}),
          ...(isCatamaranDynamicCheckout && catamaranSelection
            ? {
                packageId: catamaranSelection.programId,
                destinationId: catamaranSelection.destinationId,
                departureSchedule: catamaranSelection.departureSchedule,
                travelDate: catamaranSelection.travelDate,
                adults: catamaranSelection.guests,
                children: 0,
                infants: 0,
                foodMenuOptionIds: catamaranSelection.foodMenuOptionIds,
                optionalServiceSelections: catamaranSelection.optionalServiceSelections,
              }
            : {}),
          travelDate,
          adults: isBuggyTour ? (buggyRiders + buggyAdultPassengers) : adults,
          children: isBuggyTour ? buggyChildPassengers : children,
          infants,
          riders: isBuggyTour ? buggyRiders : undefined,
          passengers: isBuggyTour ? buggyAdultPassengers : undefined,
          ...(isBuggyWithPricing && selectedBuggyDuration
            ? {
                durationOptionId: selectedBuggyDuration.id,
                riderQuantity: buggyRiders,
                passengerQuantity: buggyAdultPassengers,
              }
            : {}),
          notes: combinedNotes,
          referralCode,
        }).unwrap();

        createdBookingId = bookingRes.data?.id;
        if (!createdBookingId) {
          throw new Error("Failed to receive booking confirmation from server.");
        }

        if (paymentMethod !== "OMISE" || !omiseCardToken) {
          await createCustomerManualPayment({
            bookingId: createdBookingId,
            method: paymentMethod,
            reference: flexibleTxReference.trim() || undefined,
            receiptUrl: flexibleReceiptUrl.trim() || undefined,
          }).unwrap();
          window.location.href = `${origin}/checkout/success?bookingId=${createdBookingId}`;
          return;
        }

        const returnUrl = `${origin}/checkout/omise-return?bookingId=${createdBookingId}`;

        const omiseRes = await createCustomerOmiseCharge({
          bookingId: createdBookingId,
          token: omiseCardToken,
          returnUrl,
        }).unwrap();

        if (omiseRes.data?.requiresAction && omiseRes.data?.authorizeUri) {
          window.location.href = omiseRes.data.authorizeUri;
          return;
        }

        if (omiseRes.data?.status === "VERIFIED") {
          window.location.href = `${origin}/checkout/omise-return?bookingId=${createdBookingId}&paymentId=${omiseRes.data.paymentId}&status=verified`;
          return;
        }

        throw new Error(omiseRes.message || "Payment authorization could not be completed.");
      }
    } catch (err: unknown) {
      const errorObj = err as { data?: { message?: string }; message?: string };
      const message =
        errorObj?.data?.message ||
        errorObj?.message ||
        "An unexpected error occurred while processing your booking. Please try again.";
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthInitialized || isTourLoading) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
        <div className="flex flex-col items-center justify-center space-y-4 py-16" data-testid="checkout-loading">
          <Loader2 className="h-8 w-8 animate-spin text-[#176779]" />
          <p className="text-sm font-medium text-[#74818A]">Loading tour checkout details...</p>
        </div>
      </div>
    );
  }

  if (isTourError || !tour) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-md rounded-2xl border border-[#E5EAED] bg-white p-8 text-center" data-testid="checkout-tour-error">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
          <h2 className="mt-3 font-outfit text-xl font-bold text-[#18282A]">Tour Not Found</h2>
          <p className="mt-2 text-xs text-[#74818A]">
            The tour you selected is not available or has expired. Please select a tour from our catalog.
          </p>
          <div className="mt-6">
            <Link href="/tours">
              <Button className="bg-[#176779] text-xs font-semibold text-white hover:bg-[#135664]">
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Browse All Tours
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Price Approval required screen (Agents only)
  if (awaitingApprovalBookingId) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
        <div
          className="mx-auto max-w-md rounded-2xl border border-[#E5EAED] bg-white p-8 text-center shadow-xs"
          data-testid="awaiting-approval-success"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-purple-50 border border-purple-200">
            <ShieldCheck className="h-8 w-8 text-purple-600" />
          </div>
          <h2 className="mt-4 font-outfit text-2xl font-bold text-[#18282A]">
            Submitted for Price Review
          </h2>
          <p className="mt-2 text-xs text-[#74818A] leading-relaxed">
            Your custom partner rate request has been submitted to management for price approval. You will be notified once reviewed.
          </p>
          <div className="mt-6 space-y-3">
            <Link href="/dashboard/agent/bookings" className="block">
              <Button className="w-full bg-[#176779] text-xs font-semibold text-white hover:bg-[#135664]">
                Go to Agency Bookings
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Manual payment submitted success state (fallback/historical)
  if (manualSuccessBookingId) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-md rounded-2xl border border-[#E5EAED] bg-white p-8 text-center shadow-xs" data-testid="manual-payment-success">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          </div>
          <h2 className="mt-4 font-outfit text-2xl font-bold text-[#18282A]">Booking Request Submitted</h2>
          <p className="mt-2 text-xs text-[#74818A] leading-relaxed">
            Your tour reservation has been received. Your payment record is now awaiting verification by our reservations team.
          </p>
          {noTransferNeeded && (
            <div className="mt-4 text-left">
              <TransferSnapshotCard
                snapshot={{
                  transferMode: "NO_TRANSFER",
                  appliedTransferPrice: 0,
                  currency,
                  meetingPoint: null,
                }}
              />
            </div>
          )}
          <div className="mt-6 space-y-3">
            <Link
              href={isAgent ? "/dashboard/agent/bookings" : `/dashboard/bookings/${manualSuccessBookingId}`}
              className="block"
            >
              <Button className="w-full bg-[#176779] text-xs font-semibold text-white hover:bg-[#135664]">
                {isAgent ? "View Agency Bookings" : "View Booking Details"}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const NO_TRANSFER_DROPDOWN_VALUE = "__NO_TRANSFER__";

  const handleSelectNoTransfer = () => {
    setNoTransferNeeded(true);
    setSelectedPickupZoneId("");
    setSelectedAtvPickupArea("");
    setSelectedAtvPickupTime("");
    setSelectedTourPackagePickupLocation("");
    setSelectedTourPackagePickupTime("");
    setSelectedAquaPickupArea("");
    setIsPrivateTransfer(false);
    setFormErrors((prev) => ({
      ...prev,
      hotelName: undefined,
      roomNumber: undefined,
      pickupPoint: undefined,
    }));
  };

  // Predefined pickup zone options for CustomSelect with search (active zones only)
  const activePickupZoneOptions = (tour.pickupZones || [])
    .filter((z) => z.isActive !== false)
    .map((z) => {
      const zoneTime =
        (isAfternoonSession ? z.afternoonPickupTime : z.morningPickupTime) ||
        z.morningPickupTime ||
        z.afternoonPickupTime ||
        "";
      const timePart = zoneTime ? ` · ${zoneTime}` : "";
      let label = "";
      if (z.transferType === "PRIVATE") {
        const privPrice = Number(z.privateTransferCharge ?? 0);
        label = `Private Transfer from ${z.zoneName}${timePart} (+THB ${privPrice.toLocaleString()})`;
      } else if (z.transferType === "FREE" || z.surchargeAmount === 0) {
        label = `Free Transfer from ${z.zoneName}${timePart}`;
      } else if (z.surchargeUnit === "PER_PERSON") {
        label = `Paid Transfer from ${z.zoneName}${timePart} (+THB ${z.surchargeAmount.toLocaleString()} / Person)`;
      } else {
        label = `Paid Transfer from ${z.zoneName}${timePart} (+THB ${z.surchargeAmount.toLocaleString()} / Van)`;
      }

      return {
        value: z.id,
        label,
      };
    });

  const pickupZoneOptions = [
    ...(packageTransferSettings.allowNoTransferNeeded
      ? [{ value: NO_TRANSFER_DROPDOWN_VALUE, label: "No Transfer Required" }]
      : []),
    ...activePickupZoneOptions,
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFB] py-8 sm:py-12" data-testid="checkout-page">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Breadcrumb / Back button */}
        <div className="mb-6">
          <Link
            href={`/tours/${tour.slug || tour.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#74818A] hover:text-[#176779] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Tour Details</span>
          </Link>
        </div>

        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF7F5] px-2.5 py-0.5 text-[11px] font-bold text-[#176779]">
              <Sparkles className="h-3 w-3" />
              <span>Instant Confirmation</span>
            </span>
          </div>
          <h1 className="font-outfit text-2xl font-bold tracking-tight text-[#18282A] sm:text-3xl">
            Confirm &amp; Book Tour
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#74818A]">
            Review your trip itinerary, specify pickup details, and complete your reservation securely.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left Column: Form Sections */}
          <div className="space-y-6 lg:col-span-7">
            {/* Elephant Sanctuary Program Selection */}
            {isElephantTour && tour?.packages && tour.packages.length > 0 && (
              <>
                <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs" data-testid="elephant-program-selection-card">
                  <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                    <h2 className="font-outfit text-base font-bold text-[#18282A] flex items-center gap-2">
                      <HeartHandshake className="h-4 w-4 text-[#176779]" />
                      <span>Sanctuary Program Selection</span>
                    </h2>
                    <span className="text-[11px] font-semibold text-[#176779] bg-[#E8F8F5] px-2 py-0.5 rounded-full">
                      Ethical Non-Riding
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#74818A]">
                    Choose your sanctuary program. Each program features feeding &amp; vitamin balls; Program 2 adds natural beach bathing &amp; Thai buffet.
                  </p>

                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {tour.packages.map((pkg) => {
                      const isSelected = selectedPackage?.id === pkg.id;
                      const isProg1 = pkg.name.toLowerCase().includes("feed and care");
                      return (
                        <div
                          key={pkg.id}
                          onClick={() => setSelectedPackageId(pkg.id)}
                          className={`rounded-xl border p-4 cursor-pointer transition-all ${
                            isSelected
                              ? "border-[#176779] bg-[#E8F8F5]/30 ring-1 ring-[#176779]"
                              : "border-[#E5EAED] bg-white hover:border-slate-300"
                          }`}
                          data-testid={`program-option-${pkg.id}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-xs font-bold text-[#18282A] block">{pkg.name}</span>
                              <span className="text-[11px] text-[#74818A] flex items-center gap-2 mt-1">
                                <span>Duration: {formatDurationFromMinutes(pkg.durationMinutes)}</span>
                                <span>•</span>
                                <span>{isProg1 ? "Transfer Excluded" : "Free Central Transfer"}</span>
                              </span>
                              <span className="text-[10px] text-slate-500 block mt-1">
                                Adult: {formatPrice(pkg.sellingPrice, currency)} | Child: {formatPrice(isProg1 ? 900 : 2500, currency)}
                              </span>
                            </div>
                            <span className="text-xs font-bold text-[#176779]">
                              {formatPrice(pkg.sellingPrice, pkg.currency || currency)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Sanctuary Passenger Selection Card (Placed immediately below Sanctuary Program Selection) */}
                <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs" data-testid="sanctuary-passengers-card">
                  <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                    <h2 className="font-outfit text-base font-bold text-[#18282A] flex items-center gap-2">
                      <Users className="h-4 w-4 text-[#176779]" />
                      <span>Passengers</span>
                    </h2>
                    <span className="text-xs text-[#74818A]">
                      {adults + children + infants} guest{adults + children + infants > 1 ? "s" : ""} selected
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-3 text-center">
                        <span className="text-[11px] font-semibold text-[#74818A] block">Adults (12+)</span>
                        <span className="text-xs text-[#176779] font-bold block mb-2">
                          {formatPrice(effectiveAdultPrice, currency)}
                        </span>
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setAdults((a) => Math.max(1, a - 1))}
                            className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                            data-testid="adults-decrement"
                          >
                            -
                          </button>
                          <span className="text-sm font-bold text-[#18282A] min-w-[20px]" data-testid="adults-count">
                            {adults}
                          </span>
                          <button
                            type="button"
                            onClick={() => setAdults((a) => a + 1)}
                            className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                            data-testid="adults-increment"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-3 text-center">
                        <span className="text-[11px] font-semibold text-[#74818A] block">Children (4–11)</span>
                        <span className="text-xs text-[#176779] font-bold block mb-2">
                          {formatPrice(effectiveChildPrice, currency)}
                        </span>
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setChildren((c) => Math.max(0, c - 1))}
                            className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                            data-testid="children-decrement"
                          >
                            -
                          </button>
                          <span className="text-sm font-bold text-[#18282A] min-w-[20px]" data-testid="children-count">
                            {children}
                          </span>
                          <button
                            type="button"
                            onClick={() => setChildren((c) => c + 1)}
                            className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                            data-testid="children-increment"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-3 text-center">
                        <span className="text-[11px] font-semibold text-[#74818A] block">Infants (0–3)</span>
                        <span className="text-xs text-[#0E7A67] font-bold block mb-2">
                          {effectiveInfantPrice === 0 ? "Free" : formatPrice(effectiveInfantPrice, currency)}
                        </span>
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInfants((i) => Math.max(0, i - 1))}
                            className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                            data-testid="infants-decrement"
                          >
                            -
                          </button>
                          <span className="text-sm font-bold text-[#18282A] min-w-[20px]" data-testid="infants-count">
                            {infants}
                          </span>
                          <button
                            type="button"
                            onClick={() => setInfants((i) => i + 1)}
                            className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                            data-testid="infants-increment"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Package / Vehicle Model Selection Card */}
            {isPackageTour && !(isAtvWithPricing && activeAtvDurations.length > 0) && tour?.packages && tour.packages.length > 0 && (() => {
              const isJetski = isJetskiTour;
              const isAqua = isAquaThrillTour;
              const isBuggy = isBuggyTour;
              const isAtv = isAtvTour;
              const supportsMultiModel = isJetski || isAqua;

              // Determine contextual title, badge, and description
              const sectionTitle = isBuggy
                ? "Buggy Model & Package Selection"
                : isAtv
                ? "ATV Model & Package Selection"
                : isJetski
                ? "Jet Ski Model & Safari Package"
                : "Speedboat Variant & Charter Duration";

              const badgeText = isBuggy
                ? "Per Buggy"
                : isAtv
                ? "Per ATV"
                : isJetski
                ? "Per Jet Ski"
                : "Private Boat";

              const descriptionText = isBuggy
                ? "Select your preferred Buggy model and trail package. Price is per vehicle (up to 2 occupants per buggy)."
                : isAtv
                ? "Select your preferred ATV model and trail package. Price is per vehicle."
                : isJetski
                ? "Select your preferred Jet Ski model and safari duration. Price is per vehicle (up to 2 riders per ski)."
                : "Select your preferred private speedboat size and charter duration. You can book multiple speedboats for your group.";

              return (
                <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs" data-testid="package-selection-card">
                  <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                    <h2 className="font-outfit text-base font-bold text-[#18282A] flex items-center gap-2">
                      <Anchor className="h-4 w-4 text-[#176779]" />
                      <span>{sectionTitle}</span>
                    </h2>
                    <span className="text-[11px] font-semibold text-[#176779] bg-[#E8F8F5] px-2 py-0.5 rounded-full">
                      {badgeText}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#74818A]">
                    {descriptionText}
                  </p>

                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {tour.packages.map((pkg) => {
                      const multiEntry = selectedJetskiModels[pkg.id];
                      const isSelected = supportsMultiModel ? Boolean(multiEntry) : selectedPackage?.id === pkg.id;
                      const entryQty = multiEntry?.quantity ?? 1;
                      const entryRiders = multiEntry?.riders ?? 1;
                      const defaultCapacity = isAqua ? 8 : 2;
                      const entryMaxRiders = (pkg.maxCapacity || defaultCapacity) * entryQty;

                      const minRiders = Math.max(pkg.minPax ?? 1, 1);

                      return (
                        <div
                          key={pkg.id}
                          onClick={() => (supportsMultiModel ? toggleJetskiModel(pkg.id) : setSelectedPackageId(pkg.id))}
                          data-testid={`package-card-${pkg.id}`}
                          className={`rounded-xl border p-4 cursor-pointer transition-all ${
                            isSelected
                              ? "border-[#176779] bg-[#E8F8F5]/30 ring-1 ring-[#176779]"
                              : "border-[#E5EAED] bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-[#18282A] block">{pkg.name}</span>
                              <span className="text-[11px] text-[#74818A] flex flex-wrap items-center gap-1.5 mt-1">
                                {!isJetski && (
                                  <>
                                    <span>Duration: {formatDurationFromMinutes(pkg.durationMinutes)}</span>
                                    <span>•</span>
                                  </>
                                )}
                                <span>
                                  {isBuggy
                                    ? `Occupant Capacity: Up to ${pkg.maxCapacity || 2} Occupants`
                                    : isAtv
                                    ? `Passenger Capacity: Up to ${pkg.maxCapacity || 2} Passengers`
                                    : `Passenger Capacity: Up to ${pkg.maxCapacity || defaultCapacity} ${isJetski ? "Riders" : "Passengers"}`}
                                </span>
                                {isJetski && pkg.maxWeightKg != null && pkg.maxWeightKg > 0 && (
                                  <>
                                    <span>•</span>
                                    <span data-testid={`checkout-package-weight-${pkg.id}`}>
                                      Maximum Weight: {pkg.maxWeightKg} kg
                                    </span>
                                  </>
                                )}
                              </span>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-xs font-bold text-[#176779] block">
                                {formatPrice(pkg.sellingPrice, pkg.currency || currency)}
                              </span>
                              {supportsMultiModel && (
                                <span className={`text-[10px] font-semibold ${isSelected ? "text-[#176779]" : "text-[#8A9A9C]"}`}>
                                  {isSelected ? "Selected" : "+ Add"}
                                </span>
                              )}
                            </div>
                          </div>

                          {supportsMultiModel && isSelected && (
                            <div
                              className="mt-3 pt-3 border-t border-[#176779]/20 space-y-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-medium text-[#18282A] min-w-0">
                                  {isJetski ? "Number of Jet Skis" : "Number of Speedboats"}
                                </span>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateJetskiModelEntry(pkg.id, pkg.maxCapacity || defaultCapacity, (c) => ({
                                        ...c,
                                        quantity: c.quantity - 1,
                                      }))
                                    }
                                    disabled={entryQty <= 1}
                                    className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-[#18282A] disabled:opacity-40 cursor-pointer"
                                    data-testid={selectedMultiModels.length === 1 ? "jetski-quantity-decrement" : `model-qty-dec-${pkg.id}`}
                                    aria-label={`Decrease quantity for ${pkg.name}`}
                                  >
                                    -
                                  </button>
                                  <span
                                    className="font-bold min-w-[20px] text-center"
                                    data-testid={selectedMultiModels.length === 1 ? "jetski-quantity-count" : `model-qty-${pkg.id}`}
                                  >
                                    {entryQty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateJetskiModelEntry(pkg.id, pkg.maxCapacity || defaultCapacity, (c) => ({
                                        ...c,
                                        quantity: c.quantity + 1,
                                      }))
                                    }
                                    disabled={entryQty >= 20}
                                    className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-[#18282A] disabled:opacity-40 cursor-pointer"
                                    data-testid={selectedMultiModels.length === 1 ? "jetski-quantity-increment" : `model-qty-inc-${pkg.id}`}
                                    aria-label={`Increase quantity for ${pkg.name}`}
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="min-w-0">
                                  <span className="font-medium text-[#18282A] block">
                                    {isJetski ? "Number of Riders" : "Number of Passengers"}
                                  </span>
                                  <span className="text-[10px] text-[#74818A] block">
                                    Maximum capacity: {entryMaxRiders} {isJetski ? "rider" : "passenger"}{entryMaxRiders > 1 ? "s" : ""}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateJetskiModelEntry(pkg.id, pkg.maxCapacity || defaultCapacity, (c) => ({
                                        ...c,
                                        riders: c.riders - 1,
                                      }))
                                    }
                                    disabled={entryRiders <= minRiders}
                                    className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-[#18282A] disabled:opacity-40 cursor-pointer"
                                    data-testid={selectedMultiModels.length === 1 ? "passengers-decrement" : `model-riders-dec-${pkg.id}`}
                                    aria-label={`Decrease passengers for ${pkg.name}`}
                                  >
                                    -
                                  </button>
                                  <span
                                    className="font-bold min-w-[20px] text-center"
                                    data-testid={selectedMultiModels.length === 1 ? "passengers-count" : `model-riders-${pkg.id}`}
                                  >
                                    {entryRiders}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateJetskiModelEntry(pkg.id, pkg.maxCapacity || defaultCapacity, (c) => ({
                                        ...c,
                                        riders: c.riders + 1,
                                      }))
                                    }
                                    disabled={entryRiders >= entryMaxRiders}
                                    className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-[#18282A] disabled:opacity-40 cursor-pointer"
                                    data-testid={selectedMultiModels.length === 1 ? "passengers-increment" : `model-riders-inc-${pkg.id}`}
                                    aria-label={`Increase passengers for ${pkg.name}`}
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Read-only Combined Totals Summary for Jet Ski & AquaThrill */}
                  {supportsMultiModel && selectedMultiModels.length > 0 && (
                    <div
                      className="mt-4 pt-3 border-t border-[#EEF2F3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C6C6E]"
                      data-testid={isJetski ? "jetski-combined-totals" : "aquathrill-combined-totals"}
                    >
                      <span>
                        Selected: <strong className="text-[#18282A]">{totalMultiQuantity} {isJetski ? "Jet Ski" : "Speedboat"}{totalMultiQuantity > 1 ? "s" : ""}</strong> •{" "}
                        <strong className="text-[#18282A]">{totalMultiRiders} {isJetski ? "Rider" : "Passenger"}{totalMultiRiders > 1 ? "s" : ""}</strong>
                      </span>
                      <span className="font-bold text-[#176779]" data-testid="package-subtotal-price">
                        {formatPrice(multiModelSubtotal, currency)}
                      </span>
                    </div>
                  )}

                  {/* Passenger Count Selection for Single-Package Non-JetSki Non-Aqua Non-Buggy Non-ATV Tours */}
                  {!supportsMultiModel && !isBuggy && !isAtv && (
                  <div className="mt-4 pt-4 border-t border-[#EEF2F3]">
                    <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                          <span className="text-sm font-semibold text-[#18282A] block">
                            Number of Passengers
                          </span>
                          <span className="text-xs text-[#74818A] block mt-0.5">
                            Maximum {maxPax} passengers for this boat
                            {selectedPackage ? ` (${selectedPackage.name})` : ""}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setAdults((a) => Math.max(minPax, a - 1));
                              if (formErrors.passengers) {
                                setFormErrors((prev) => ({ ...prev, passengers: undefined }));
                              }
                            }}
                            disabled={adults <= minPax}
                            className="h-9 w-9 rounded-xl border border-[#E5EAED] bg-white font-bold text-sm text-[#18282A] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center transition-colors shadow-2xs"
                            data-testid="passengers-decrement"
                            aria-label="Decrease passenger count"
                          >
                            -
                          </button>
                          <span
                            className="text-base font-bold text-[#18282A] min-w-[32px] text-center"
                            data-testid="passengers-count"
                          >
                            {adults}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setAdults((a) => Math.min(maxPax, a + 1));
                              if (formErrors.passengers) {
                                setFormErrors((prev) => ({ ...prev, passengers: undefined }));
                              }
                            }}
                            disabled={adults >= maxPax}
                            className="h-9 w-9 rounded-xl border border-[#E5EAED] bg-white font-bold text-sm text-[#18282A] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center transition-colors shadow-2xs"
                            data-testid="passengers-increment"
                            aria-label="Increase passenger count"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      {formErrors.passengers && (
                        <p className="mt-2 text-[11px] font-medium text-rose-600">{formErrors.passengers}</p>
                      )}
                      <p className="text-[11px] text-[#0E7A67] font-medium mt-3 pt-2.5 border-t border-[#EEF2F3] flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Private charter pricing includes the entire boat for your party. Passenger count is for safety and vessel capacity.
                        </span>
                      </p>
                    </div>
                  </div>
                  )}
                </div>
              );
            })()}

            {/* AquaThrill Unified Builder Dynamic Checkout Card */}
            {isTourPackageDynamicCheckout && tourPackagePricingConfig && tourPackagePreview && (
              <TourPackageCheckoutPanel
                pricing={tourPackagePricingConfig}
                pickup={tourPackagePickupConfig}
                preview={tourPackagePreview}
                adults={adults}
                childrenCount={children}
                infants={infants}
                onAdultsChange={setAdults}
                onChildrenChange={setChildren}
                onInfantsChange={setInfants}
                includeLanguageGuide={includeLanguageGuide}
                onIncludeLanguageGuideChange={setIncludeLanguageGuide}
                selectedPickupLocation={selectedTourPackagePickupLocation}
                selectedPickupTime={selectedTourPackagePickupTime}
                onSelectPickup={(loc, time) => {
                  setSelectedTourPackagePickupLocation(loc);
                  setSelectedTourPackagePickupTime(time);
                }}
                isPrivateTransfer={isPrivateTransfer}
                onPrivateTransferChange={setIsPrivateTransfer}
                allowNoTransferNeeded={packageTransferSettings.allowNoTransferNeeded}
                noTransferNeeded={noTransferNeeded}
                onNoTransferNeededChange={(checked) => {
                  if (checked) {
                    handleSelectNoTransfer();
                  } else {
                    setNoTransferNeeded(false);
                  }
                }}
              />
            )}

            {isJetskiInsuranceSelectable && jetskiInsuranceConfig && (
              <div
                data-testid="checkout-jetski-insurance-card"
                className="rounded-2xl border border-[#DCE6E9] bg-[#F8FAFB] p-5 space-y-2.5"
              >
                <label className="flex items-start justify-between gap-3 cursor-pointer">
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={includeJetskiInsurance}
                      onChange={(e) => setIncludeJetskiInsurance(e.target.checked)}
                      data-testid="checkout-jetski-insurance-checkbox"
                      className="mt-1 h-4 w-4 rounded border-slate-300"
                    />
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-[#18282A]">
                        Jet Ski Damage Insurance (Optional)
                      </p>
                      <p className="text-xs text-[#74818A]">
                        Damage coverage up to{" "}
                        <strong>
                          {jetskiInsuranceConfig.currency || "THB"}{" "}
                          {Number(jetskiInsuranceConfig.maxCoverage ?? 50000).toLocaleString()}
                        </strong>{" "}
                        for accidental Jet Ski damage during your tour.
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-[#176779]">
                    +{jetskiInsuranceConfig.currency || "THB"}{" "}
                    {Number(jetskiInsuranceConfig.price ?? 1000).toLocaleString()}
                    {resolvedJetskiInsuranceBasis === "PER_JETSKI" ? " / Jet Ski" : ""}
                  </span>
                </label>
              </div>
            )}

            {isCatamaranDynamicCheckout && catamaranConfig && catamaranSelection && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs">
                <CatamaranConfigurator
                  config={catamaranConfig}
                  value={catamaranSelection}
                  onChange={setCatamaranSelection}
                  currency={tour?.price?.currency || "THB"}
                  onPricingChange={setCatamaranBreakdown}
                />
              </div>
            )}

            {isAquaThrillDynamicCheckout && aquaThrillConfig && (() => {
              const activeDurations = (aquaThrillConfig.durations ?? []).filter((d) => d.isActive);
              const activeDuration =
                activeDurations.find((d) => d.id === selectedAquaDurationId) || activeDurations[0];
              const compatibleBoats = (aquaThrillConfig.boats ?? []).filter(
                (b) => b.isActive && b.durationId === activeDuration?.id
              );
              const activeBoat =
                compatibleBoats.find((b) => b.id === selectedAquaBoatId) || compatibleBoats[0];
              const maxPax = Math.max(1, activeBoat?.maxPassengers ?? 2);
              const clampedPax = Math.max(1, Math.min(maxPax, adults || 1));
              const selling = Number(activeBoat?.sellingPrice ?? 0);
              const discounted =
                activeBoat?.discountedPrice != null &&
                activeBoat.discountedPrice >= 0 &&
                activeBoat.discountedPrice < selling
                  ? Number(activeBoat.discountedPrice)
                  : null;
              const effectiveBoatPrice = discounted ?? selling;

              const supportsHotelTransfer = activeDuration?.transferMode === "HOTEL_TRANSFER";
              const applicableRules = (aquaThrillConfig.transferRules ?? []).filter(
                (r) =>
                  !r.applicableDurationIds?.length ||
                  (activeDuration && r.applicableDurationIds.includes(activeDuration.id))
              );
              const matchedRule = supportsHotelTransfer && selectedAquaPickupArea
                ? applicableRules.find((r) =>
                    r.areas.some(
                      (a) => a.toLowerCase() === selectedAquaPickupArea.toLowerCase()
                    )
                  )
                : undefined;
              const transferSurcharge = !matchedRule
                ? 0
                : matchedRule.chargeType === "PER_PERSON"
                  ? matchedRule.amount * clampedPax
                  : matchedRule.chargeType === "PER_VEHICLE"
                    ? matchedRule.amount
                    : 0;
              const cur = aquaThrillConfig.currency || "THB";
              const totalEstimate = effectiveBoatPrice + transferSurcharge;

              return (
                <div
                  className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-5"
                  data-testid="aquathrill-checkout-section"
                >
                  <div>
                    <h2 className="text-lg font-bold text-[#18282A]">
                      Select Duration, Boat &amp; Transfer
                    </h2>
                    <p className="text-xs text-[#74818A]">
                      Choose your preferred duration and compatible mini speedboat model.
                    </p>
                  </div>

                  {/* Duration Selector */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-[#18282A]">Duration</label>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {activeDurations.map((dur) => {
                        const isSelected = dur.id === activeDuration?.id;
                        return (
                          <button
                            key={dur.id}
                            type="button"
                            onClick={() => {
                              setSelectedAquaDurationId(dur.id);
                              const firstCompat = (aquaThrillConfig.boats ?? []).find(
                                (b) => b.isActive && b.durationId === dur.id
                              );
                              if (firstCompat) {
                                setSelectedAquaBoatId(firstCompat.id);
                                setSelectedPackageId(firstCompat.id);
                                if (adults > firstCompat.maxPassengers) {
                                  setAdults(firstCompat.maxPassengers);
                                }
                              }
                              if (dur.transferMode === "SELF_TRANSFER") {
                                setSelectedAquaPickupArea("");
                              }
                            }}
                            className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                              isSelected
                                ? "border-[#176779] bg-[#E8F6F8] text-[#125261] font-semibold"
                                : "border-[#E5EAED] hover:border-[#176779]/50"
                            }`}
                          >
                            <div>{dur.label}</div>
                            <div className="text-[11px] text-[#74818A] mt-0.5">
                              {dur.transferMode === "SELF_TRANSFER"
                                ? "Self-transfer to the pier"
                                : "Hotel transfers available"}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Compatible Boat Selector */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-[#18282A]">
                      Compatible Boat Model
                    </label>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {compatibleBoats.map((boat) => {
                        const isSelected = boat.id === activeBoat?.id;
                        const bPrice =
                          boat.discountedPrice != null && boat.discountedPrice < boat.sellingPrice
                            ? boat.discountedPrice
                            : boat.sellingPrice;
                        return (
                          <button
                            key={boat.id}
                            type="button"
                            onClick={() => {
                              setSelectedAquaBoatId(boat.id);
                              setSelectedPackageId(boat.id);
                              if (adults > boat.maxPassengers) {
                                setAdults(boat.maxPassengers);
                              }
                            }}
                            className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                              isSelected
                                ? "border-[#176779] bg-[#E8F6F8] text-[#125261]"
                                : "border-[#E5EAED] hover:border-[#176779]/50"
                            }`}
                          >
                            <div className="font-bold">
                              {boat.boatModel} ({boat.boatLengthFt} FT)
                            </div>
                            <div className="text-[11px] text-[#74818A]">
                              1–{boat.maxPassengers} passengers · Max {boat.maxWeightKg} KG
                            </div>
                            <div className="mt-1 font-bold text-[#176779]">
                              {cur} {bPrice.toLocaleString()}
                              {boat.discountedPrice != null &&
                                boat.discountedPrice < boat.sellingPrice && (
                                  <span className="ml-1.5 line-through text-[#94A3B8] font-normal">
                                    {cur} {boat.sellingPrice.toLocaleString()}
                                  </span>
                                )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Passenger Count */}
                  <div className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#FAFCFD] p-3">
                    <div>
                      <div className="text-xs font-semibold text-[#18282A]">Passengers</div>
                      <div className="text-[11px] text-[#74818A]">
                        Maximum {maxPax} passenger(s) for {activeBoat?.boatModel}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAdults(Math.max(1, clampedPax - 1))}
                        className="h-8 w-8 rounded-lg border border-[#CBD5E1] bg-white text-sm font-bold"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{clampedPax}</span>
                      <button
                        type="button"
                        onClick={() => setAdults(Math.min(maxPax, clampedPax + 1))}
                        className="h-8 w-8 rounded-lg border border-[#CBD5E1] bg-white text-sm font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Transfer Selection */}
                  {supportsHotelTransfer ? (
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-[#18282A]">
                        Pickup Area / Transfer Option
                      </label>
                      <CustomSelect
                        size="sm"
                        searchable
                        searchPlaceholder="Search pickup area..."
                        value={noTransferNeeded ? NO_TRANSFER_DROPDOWN_VALUE : selectedAquaPickupArea}
                        onChange={(nextVal) => {
                          const val = String(nextVal);
                          if (val === NO_TRANSFER_DROPDOWN_VALUE) {
                            handleSelectNoTransfer();
                          } else {
                            setNoTransferNeeded(false);
                            setSelectedAquaPickupArea(val);
                          }
                        }}
                        options={[
                          ...(packageTransferSettings.allowNoTransferNeeded
                            ? [{ value: NO_TRANSFER_DROPDOWN_VALUE, label: "No Transfer Required" }]
                            : [{ value: "", label: "Self-transfer to the pier (THB 0)" }]),
                          ...applicableRules.flatMap((rule) =>
                            rule.areas.map((area) => ({
                              value: area,
                              label:
                                rule.chargeType === "COMPLIMENTARY"
                                  ? `Free Transfer from ${area}`
                                  : rule.chargeType === "PER_PERSON"
                                    ? `Paid Transfer from ${area} (+${cur} ${rule.amount.toLocaleString()} / Person)`
                                    : `Paid Transfer from ${area} (+${cur} ${rule.amount.toLocaleString()} / Vehicle)`,
                            }))
                          ),
                        ]}
                        triggerClassName="h-10 w-full rounded-xl border border-[#CBD5E1] bg-white text-xs"
                        data-testid="aqua-pickup-area-select"
                      />
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      Transfer: <strong>Self-transfer to the pier</strong> (hotel pickup is not
                      included for this duration).
                    </div>
                  )}

                  {/* Price Preview (Selling Price only — Net Price never exposed) */}
                  <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>
                        {activeBoat?.boatModel} ({activeDuration?.label})
                      </span>
                      <span className="font-semibold">
                        {cur} {effectiveBoatPrice.toLocaleString()}
                      </span>
                    </div>
                    {transferSurcharge > 0 && (
                      <div className="flex justify-between">
                        <span>Transfer Surcharge ({selectedAquaPickupArea})</span>
                        <span className="font-semibold">
                          {cur} {transferSurcharge.toLocaleString()}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#E5EAED] pt-1.5 font-bold text-[#176779]">
                      <span>Estimated Subtotal (excl. VAT if applicable)</span>
                      <span>
                        {cur} {totalEstimate.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {aquaThrillConfig.policies?.weatherDisclaimer && (
                    <p className="text-[11px] text-[#74818A] italic">
                      {aquaThrillConfig.policies.weatherDisclaimer}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Sirey Elephants Dynamic Checkout Card */}
            {isSireyDynamicCheckout && sireyElephantsConfig?.programs && (() => {
              const programs = sireyElephantsConfig.programs;
              const activeProgram =
                programs.find((p) => p.id === selectedSireyProgramId) || programs[0];
              const adultPrice = Number(activeProgram?.adultSellingPrice ?? 0);
              const childPrice = Number(activeProgram?.childSellingPrice ?? 0);
              const photoEnabled = Boolean(sireyElephantsConfig.photography?.enabled);
              const photoPrice = Number(
                sireyElephantsConfig.photography?.price ??
                  sireyElephantsConfig.photography?.startingPrice ??
                  300
              );
              const sireyTotal =
                adults * adultPrice +
                children * childPrice +
                (photoEnabled && includePhotography ? photoPrice : 0);

              return (
                <div
                  className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4"
                  data-testid="sirey-checkout-section"
                >
                  <div className="border-b border-[#EEF2F3] pb-3">
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      Select Elephant Program
                    </h2>
                    <p className="text-xs text-[#74818A] mt-0.5">
                      Choose your preferred sanctuary experience. Infants (0–3 years) are free of charge.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {programs.map((prog) => {
                      const isSelected = activeProgram?.id === prog.id;
                      return (
                        <button
                          key={prog.id}
                          type="button"
                          onClick={() => {
                            setSelectedSireyProgramId(prog.id);
                            setSelectedPackageId(prog.id);
                          }}
                          data-testid={`sirey-checkout-program-${prog.id}`}
                          className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                            isSelected
                              ? "border-[#176779] bg-[#E8F8F5] ring-1 ring-[#176779]"
                              : "border-[#E5EAED] bg-[#F8FAFC] hover:border-[#CBD5E1]"
                          }`}
                        >
                          <div className="font-bold text-xs text-[#18282A]">{prog.name}</div>
                          <div className="text-[11px] text-[#74818A] mt-0.5">{prog.duration}</div>
                          {prog.description && (
                            <p className="text-[11px] text-[#475569] mt-1 line-clamp-2">
                              {prog.description}
                            </p>
                          )}
                          <div className="text-[11px] font-semibold text-[#176779] mt-2">
                            Adult: {formatPrice(prog.adultSellingPrice, currency)} · Child (4–11):{" "}
                            {formatPrice(prog.childSellingPrice, currency)}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {photoEnabled && (
                    <label
                      data-testid="sirey-checkout-photography-toggle"
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3.5 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={includePhotography}
                          onChange={(e) => setIncludePhotography(e.target.checked)}
                          className="h-4 w-4 rounded border-[#CBD5E1] accent-[#176779]"
                        />
                        <div>
                          <span className="text-xs font-bold text-[#18282A] block">
                            Optional Professional Photography Service
                          </span>
                          <span className="text-[11px] text-[#74818A]">
                            Add professional sanctuary photography to your booking
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#176779] shrink-0">
                        +{formatPrice(photoPrice, currency)}
                      </span>
                    </label>
                  )}

                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E5EAED] p-3 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>Adults ({adults} × {formatPrice(adultPrice, currency)})</span>
                      <span className="font-semibold">{formatPrice(adults * adultPrice, currency)}</span>
                    </div>
                    {children > 0 && (
                      <div className="flex justify-between">
                        <span>Children ({children} × {formatPrice(childPrice, currency)})</span>
                        <span className="font-semibold">{formatPrice(children * childPrice, currency)}</span>
                      </div>
                    )}
                    {infants > 0 && (
                      <div className="flex justify-between">
                        <span>Infants ({infants} · 0–3 yrs)</span>
                        <span className="font-semibold text-emerald-700">Free</span>
                      </div>
                    )}
                    {photoEnabled && includePhotography && (
                      <div className="flex justify-between">
                        <span>Optional Photography Service</span>
                        <span className="font-semibold">{formatPrice(photoPrice, currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#E5EAED] pt-1.5 font-bold text-[#176779]">
                      <span>Estimated Total (verified by server)</span>
                      <span data-testid="sirey-estimated-total">{formatPrice(sireyTotal, currency)}</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* ATV Dedicated Checkout Card */}
            {isAtvWithPricing && atvPricingConfig && (() => {
              const activePkg =
                tour?.packages?.find((p) => p.id === selectedPackageId) ||
                tour?.packages?.find((p) => p.isActive) ||
                tour?.packages?.[0];
              const maxPerAtv = Math.max(1, Number(activePkg?.maxCapacity ?? 2));
              const maxPassengers = atvQuantity * maxPerAtv;

              // New Duration-Based Rider / Passenger Flow (no Children, no separate ATV package selector)
              if (activeAtvDurations.length > 0) {
                const riderPrice = Number(selectedAtvDuration?.driverPrice ?? 0);
                const passengerPrice = Number(selectedAtvDuration?.passengerPrice ?? 0);
                const isOverCapacity = atvAdults > maxPassengers;
                const atvTotal = atvQuantity * riderPrice + atvAdults * passengerPrice;
                const selectedDurationLabel = selectedAtvDuration
                  ? selectedAtvDuration.label ||
                    `${selectedAtvDuration.durationValue} ${
                      selectedAtvDuration.durationUnit === "MINUTES" ? "Minutes" : "Hours"
                    }`
                  : "";

                return (
                  <div
                    className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-5"
                    data-testid="atv-checkout-section"
                  >
                    {/* Section A — Select ATV Duration */}
                    <div className="space-y-3 border-b border-[#EEF2F3] pb-5">
                      <div>
                        <h2 className="font-outfit text-base font-bold text-[#18282A]">
                          Select ATV Duration
                        </h2>
                        <p className="text-xs text-[#74818A] mt-0.5">
                          Choose one duration option for your ATV experience.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {activeAtvDurations.map((opt) => {
                          const isSelected = selectedAtvDuration?.id === opt.id;
                          const label =
                            opt.label ||
                            `${opt.durationValue} ${
                              opt.durationUnit === "MINUTES" ? "Minutes" : "Hours"
                            }`;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`atv-duration-option-${opt.id}`}
                              onClick={() => setSelectedAtvDurationId(opt.id)}
                              className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                                isSelected
                                  ? "border-[#176779] bg-[#F2F9FA] ring-1 ring-[#176779]/20"
                                  : "border-[#E5EAED] bg-white hover:border-[#C5D1D6]"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold text-[#18282A]">{label}</span>
                                <span className="text-xs font-bold text-[#176779]">
                                  Rider {formatPrice(opt.driverPrice, currency)}
                                </span>
                              </div>
                              <div className="text-xs text-[#484848] mt-1">
                                Passenger: <strong className="text-[#18282A]">{formatPrice(opt.passengerPrice, currency)}</strong>
                              </div>
                              {opt.routeDescription && (
                                <div className="text-[11px] text-[#74818A] mt-1">
                                  {opt.routeDescription}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Section B — Select Riders & Passengers */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="font-outfit text-base font-bold text-[#18282A]">
                            Select Riders &amp; Passengers
                          </h2>
                          <p className="text-xs text-[#74818A] mt-0.5">
                            Select the number of Riders and optional Passengers.
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#176779] bg-[#E8F6F8] px-2.5 py-1 rounded-full">
                          {atvQuantity} Rider{atvQuantity > 1 ? "s" : ""} · {atvAdults} Passenger{atvAdults === 1 ? "" : "s"}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[
                          {
                            label: "Rider Quantity",
                            sub: `${formatPrice(riderPrice, currency)} / Rider`,
                            value: atvQuantity,
                            min: 1,
                            max: 20,
                            testId: "atv-rider",
                            onChange: (next: number) => {
                              setAtvQuantity(next);
                              setPackageQuantity(next);
                              if (atvAdults > next * maxPerAtv) {
                                setAtvAdults(next * maxPerAtv);
                              }
                            },
                          },
                          {
                            label: "Passenger Quantity",
                            sub: `${formatPrice(passengerPrice, currency)} / Passenger`,
                            value: atvAdults,
                            min: 0,
                            max: maxPassengers,
                            testId: "atv-passenger",
                            onChange: (next: number) => {
                              setAtvAdults(next);
                              setAtvChildren(0);
                              setChildren(0);
                              setAdults(Math.max(1, next));
                            },
                          },
                        ].map((row) => (
                          <div
                            key={row.testId}
                            className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3.5"
                          >
                            <div>
                              <span className="text-xs font-bold text-[#18282A] block">{row.label}</span>
                              <span className="text-[11px] text-[#74818A]">{row.sub}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={row.value <= row.min}
                                onClick={() => row.onChange(Math.max(row.min, row.value - 1))}
                                data-testid={`${row.testId}-dec`}
                                className="h-8 w-8 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                              >
                                -
                              </button>
                              <span
                                className="text-sm font-bold text-[#18282A] min-w-[24px] text-center"
                                data-testid={`${row.testId}-count`}
                              >
                                {row.value}
                              </span>
                              <button
                                type="button"
                                disabled={row.value >= row.max}
                                onClick={() => row.onChange(Math.min(row.max, row.value + 1))}
                                data-testid={`${row.testId}-inc`}
                                className="h-8 w-8 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {isOverCapacity && (
                        <p className="text-xs font-semibold text-rose-600" data-testid="atv-capacity-error">
                          Maximum {maxPassengers} passengers allowed for {atvQuantity} Rider(s).
                        </p>
                      )}
                    </div>

                    {/* Section C — Booking Summary */}
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E5EAED] p-4 text-xs space-y-1.5" data-testid="atv-booking-summary">
                      {selectedDurationLabel && (
                        <div className="flex justify-between">
                          <span className="text-[#74818A]">Selected Duration</span>
                          <span className="font-semibold text-[#18282A]">{selectedDurationLabel}</span>
                        </div>
                      )}
                      {selectedAtvDuration?.routeDescription && (
                        <div className="flex justify-between gap-4">
                          <span className="text-[#74818A] shrink-0">Route / Experience</span>
                          <span className="font-medium text-[#18282A] text-right">{selectedAtvDuration.routeDescription}</span>
                        </div>
                      )}
                      <div className="flex justify-between border-t border-[#E5EAED] pt-1.5">
                        <span>Riders ({atvQuantity} × {formatPrice(riderPrice, currency)})</span>
                        <span className="font-semibold">{formatPrice(atvQuantity * riderPrice, currency)}</span>
                      </div>
                      {atvAdults > 0 && (
                        <div className="flex justify-between">
                          <span>Passengers ({atvAdults} × {formatPrice(passengerPrice, currency)})</span>
                          <span className="font-semibold">{formatPrice(atvAdults * passengerPrice, currency)}</span>
                        </div>
                      )}
                      <div className="flex justify-between border-t border-[#E5EAED] pt-2 text-sm font-bold text-[#176779]">
                        <span>Total</span>
                        <span data-testid="atv-estimated-total">{formatPrice(atvTotal, currency)}</span>
                      </div>
                    </div>
                  </div>
                );
              }

              // Legacy ATV fallback (packages without durationOptions)
              const totalPassengers = atvAdults + atvChildren;
              const isOverCapacity = totalPassengers > maxPassengers;
              const atvCharterPrice = Number(atvPricingConfig.atvCharterPrice ?? 0);
              const adultPrice = Number(atvPricingConfig.adultPrice ?? 0);
              const childPrice = Number(atvPricingConfig.childPrice ?? 0);
              const atvTotal =
                atvQuantity * atvCharterPrice +
                atvAdults * adultPrice +
                atvChildren * childPrice;

              return (
                <div
                  className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4"
                  data-testid="atv-checkout-section"
                >
                  {activeAtvDurations.length > 0 && (
                    <div className="space-y-2 pb-2 border-b border-[#EEF2F3]">
                      <div className="text-xs font-bold text-[#18282A]">
                        Select ATV Duration &amp; Route
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {activeAtvDurations.map((opt) => {
                          const isSelected = selectedAtvDuration?.id === opt.id;
                          const label =
                            opt.label ||
                            `${opt.durationValue} ${
                              opt.durationUnit === "MINUTES" ? "Minutes" : "Hours"
                            }`;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setSelectedAtvDurationId(opt.id)}
                              className={`rounded-xl border p-3 text-left transition-colors ${
                                isSelected
                                  ? "border-[#176779] bg-[#F2F9FA]"
                                  : "border-[#E5EAED] bg-white hover:border-[#C5D1D6]"
                              }`}
                            >
                              <div className="text-xs font-bold text-[#18282A]">{label}</div>
                              <div className="text-[11px] text-[#484848] mt-0.5">
                                Driver: {formatPrice(opt.driverPrice, currency)} • Passenger:{" "}
                                {formatPrice(opt.passengerPrice, currency)}
                              </div>
                              {opt.routeDescription && (
                                <div className="text-[11px] text-[#74818A] mt-0.5">
                                  {opt.routeDescription}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                    <div>
                      <h2 className="font-outfit text-base font-bold text-[#18282A]">
                        ATV Configuration &amp; Guests
                      </h2>
                      {activePkg && (
                        <p className="text-xs text-[#74818A] mt-0.5">
                          {activePkg.name} • {formatDurationFromMinutes(activePkg.durationMinutes)} • Max {maxPerAtv} Passengers per ATV
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#176779] bg-[#E8F6F8] px-2.5 py-1 rounded-full">
                      {totalPassengers} / {maxPassengers} guests
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      {
                        label: "ATV Quantity",
                        sub: `${formatPrice(atvCharterPrice, currency)} / ATV`,
                        value: atvQuantity,
                        min: 1,
                        max: 20,
                        testId: "atv-qty",
                        onChange: (next: number) => {
                          setAtvQuantity(next);
                          setPackageQuantity(next);
                        },
                      },
                      {
                        label: "Adult Quantity",
                        sub: `${formatPrice(adultPrice, currency)} / Adult`,
                        value: atvAdults,
                        min: 0,
                        max: Math.max(0, maxPassengers - atvChildren),
                        testId: "atv-adults",
                        onChange: (next: number) => {
                          setAtvAdults(next);
                          setAdults(Math.max(1, next));
                        },
                      },
                      {
                        label: "Child Quantity",
                        sub: `${formatPrice(childPrice, currency)} / Child`,
                        value: atvChildren,
                        min: 0,
                        max: Math.max(0, maxPassengers - atvAdults),
                        testId: "atv-children",
                        onChange: (next: number) => {
                          setAtvChildren(next);
                          setChildren(next);
                        },
                      },
                    ].map((row) => (
                      <div
                        key={row.testId}
                        className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3"
                      >
                        <div>
                          <span className="text-xs font-bold text-[#18282A] block">{row.label}</span>
                          <span className="text-[11px] text-[#74818A]">{row.sub}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={row.value <= row.min}
                            onClick={() => row.onChange(Math.max(row.min, row.value - 1))}
                            data-testid={`${row.testId}-dec`}
                            className="h-8 w-8 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                          >
                            -
                          </button>
                          <span
                            className="text-sm font-bold text-[#18282A] min-w-[24px] text-center"
                            data-testid={`${row.testId}-count`}
                          >
                            {row.value}
                          </span>
                          <button
                            type="button"
                            disabled={row.value >= row.max}
                            onClick={() => row.onChange(Math.min(row.max, row.value + 1))}
                            data-testid={`${row.testId}-inc`}
                            className="h-8 w-8 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {isOverCapacity && (
                    <p className="text-xs font-semibold text-rose-600" data-testid="atv-capacity-error">
                      Maximum {maxPassengers} passengers allowed for {atvQuantity} ATV unit(s) (max {maxPerAtv} per ATV).
                    </p>
                  )}

                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E5EAED] p-3 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>ATV Charter ({atvQuantity} × {formatPrice(atvCharterPrice, currency)})</span>
                      <span className="font-semibold">{formatPrice(atvQuantity * atvCharterPrice, currency)}</span>
                    </div>
                    {atvAdults > 0 && (
                      <div className="flex justify-between">
                        <span>Adults ({atvAdults} × {formatPrice(adultPrice, currency)})</span>
                        <span className="font-semibold">{formatPrice(atvAdults * adultPrice, currency)}</span>
                      </div>
                    )}
                    {atvChildren > 0 && (
                      <div className="flex justify-between">
                        <span>Children ({atvChildren} × {formatPrice(childPrice, currency)})</span>
                        <span className="font-semibold">{formatPrice(atvChildren * childPrice, currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#E5EAED] pt-1.5 font-bold text-[#176779]">
                      <span>Estimated ATV Total (verified by server)</span>
                      <span data-testid="atv-estimated-total">{formatPrice(atvTotal, currency)}</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Buggy Configuration & Occupants Checkout Card */}
            {(hasActivePricedBuggyPackages || (isBuggyWithPricing && buggyPricingConfig)) && (() => {
              const activePkg =
                tour?.packages?.find((p) => p.id === selectedPackageId && p.isActive !== false) ||
                tour?.packages?.find((p) => p.isActive !== false && Number(p.sellingPrice) > 0) ||
                tour?.packages?.[0];
              const maxPerBuggy = Math.max(1, Number(activePkg?.maxCapacity ?? 2));
              const maxPassengersPerBuggy = Math.max(1, maxPerBuggy - 1);
              const maxPassengers = buggyQuantity * maxPassengersPerBuggy;
              const maxOccupants = buggyQuantity * maxPerBuggy;
              const totalOccupants = buggyRiders + buggyAdultPassengers + buggyChildPassengers;
              const buggyUnitPrice = Number(activePkg?.sellingPrice ?? 0);
              const riderPrice = Math.max(
                0,
                Number(
                  !hasActivePricedBuggyPackages && selectedBuggyDuration
                    ? selectedBuggyDuration.driverPrice
                    : (buggyPricingConfig?.riderPrice ?? 0)
                ) || 0
              );
              const adultPassengerPrice = Math.max(
                0,
                Number(
                  !hasActivePricedBuggyPackages && selectedBuggyDuration
                    ? selectedBuggyDuration.passengerPrice
                    : (buggyPricingConfig?.adultPassengerPrice ?? 0)
                ) || 0
              );
              const childPassengerPrice = Math.max(
                0,
                Number(
                  !hasActivePricedBuggyPackages && selectedBuggyDuration
                    ? 0
                    : (buggyPricingConfig?.childPassengerPrice ?? 0)
                ) || 0
              );
              const buggyTotal =
                (hasActivePricedBuggyPackages ? buggyQuantity * buggyUnitPrice : 0) +
                buggyRiders * riderPrice +
                buggyAdultPassengers * adultPassengerPrice +
                buggyChildPassengers * childPassengerPrice;

              return (
                <div
                  className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-4"
                  data-testid="buggy-checkout-section"
                >
                  <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                    <div>
                      <h2 className="font-outfit text-base font-bold text-[#18282A]">
                        Buggy Configuration &amp; Occupants
                      </h2>
                      {activePkg && (
                        <p className="text-xs text-[#74818A] mt-0.5">
                          {activePkg.name} • Max {maxPerBuggy} per Buggy
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#176779] bg-[#E8F6F8] px-2.5 py-1 rounded-full">
                      {totalOccupants} / {maxOccupants} seats
                    </span>
                  </div>

                  {!hasActivePricedBuggyPackages && activeBuggyDurations.length > 0 && (
                    <div className="space-y-2" data-testid="buggy-checkout-duration-options">
                      <label className="block text-xs font-semibold text-[#18282A]">
                        Select Duration
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {activeBuggyDurations.map((opt) => {
                          const isSelected = selectedBuggyDuration?.id === opt.id;
                          const label =
                            opt.label ||
                            `${opt.durationValue} ${
                              opt.durationUnit === "HOURS"
                                ? opt.durationValue === 1
                                  ? "Hour"
                                  : "Hours"
                                : "Minutes"
                            }`;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`buggy-checkout-duration-${opt.id}`}
                              aria-pressed={isSelected}
                              onClick={() => setSelectedBuggyDurationId(opt.id)}
                              className={`text-left rounded-xl border px-3 py-2.5 transition-all cursor-pointer ${
                                isSelected
                                  ? "border-[#176779] bg-[#F2F9FA] ring-1 ring-[#176779]/25"
                                  : "border-[#E5EAED] bg-[#F8FAFB] hover:border-[#176779] hover:bg-white"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#18282A]">{label}</span>
                                <span className="text-xs font-bold text-[#176779]">
                                  {formatPrice(opt.driverPrice, currency)}
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-[#74818A]">
                                <span className="truncate">
                                  {opt.routeDescription || "Buggy Experience"}
                                </span>
                                <span className="shrink-0">
                                  Pass: {formatPrice(opt.passengerPrice, currency)}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        label: "Number of Buggies",
                        sub: hasActivePricedBuggyPackages
                          ? `${formatPrice(buggyUnitPrice, currency)} / Buggy · Max ${maxPerBuggy} per Buggy`
                          : `Max ${maxPerBuggy} occupants per Buggy`,
                        value: buggyQuantity,
                        min: 1,
                        max: 20,
                        testId: "buggy-qty",
                        onChange: (next: number) => {
                          setBuggyQuantity(next);
                          setPackageQuantity(next);
                          const nextMaxOcc = next * maxPerBuggy;
                          const clampedRiders = Math.min(buggyRiders, next, nextMaxOcc);
                          const remAfterRiders = Math.max(0, nextMaxOcc - clampedRiders);
                          const clampedAdults = Math.min(buggyAdultPassengers, remAfterRiders);
                          const remAfterAdults = Math.max(0, remAfterRiders - clampedAdults);
                          const clampedChildren = Math.min(buggyChildPassengers, remAfterAdults);
                          if (clampedRiders !== buggyRiders) setBuggyRiders(clampedRiders);
                          if (clampedAdults !== buggyAdultPassengers) {
                            setBuggyAdultPassengers(clampedAdults);
                            setAdults(Math.max(1, clampedAdults));
                          }
                          if (clampedChildren !== buggyChildPassengers) {
                            setBuggyChildPassengers(clampedChildren);
                            setChildren(clampedChildren);
                          }
                        },
                      },
                      {
                        label: "Number of Riders",
                        sub:
                          riderPrice > 0
                            ? `${formatPrice(riderPrice, currency)} / Rider (max ${buggyQuantity})`
                            : `Max ${buggyQuantity} Rider${buggyQuantity === 1 ? "" : "s"} (optional)`,
                        value: buggyRiders,
                        min: 0,
                        max: Math.min(
                          buggyQuantity,
                          Math.max(0, maxOccupants - buggyAdultPassengers - buggyChildPassengers)
                        ),
                        testId: "buggy-riders",
                        onChange: setBuggyRiders,
                      },
                      {
                        label: "Number of Adult Passengers",
                        sub:
                          adultPassengerPrice > 0
                            ? `${formatPrice(adultPassengerPrice, currency)} / Adult Passenger`
                            : `Max ${maxOccupants} total occupants`,
                        value: buggyAdultPassengers,
                        min: 0,
                        max: Math.max(0, maxOccupants - buggyRiders - buggyChildPassengers),
                        testId: "buggy-adult-passengers",
                        onChange: (next: number) => {
                          setBuggyAdultPassengers(next);
                          setAdults(Math.max(1, next));
                        },
                      },
                      {
                        label: "Number of Child Passengers",
                        sub:
                          childPassengerPrice > 0
                            ? `${formatPrice(childPassengerPrice, currency)} / Child Passenger`
                            : `Max ${maxOccupants} total occupants`,
                        value: buggyChildPassengers,
                        min: 0,
                        max: Math.max(0, maxOccupants - buggyRiders - buggyAdultPassengers),
                        testId: "buggy-child-passengers",
                        onChange: (next: number) => {
                          setBuggyChildPassengers(next);
                          setChildren(next);
                        },
                      },
                    ].map((row) => (
                      <div
                        key={row.testId}
                        className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3"
                      >
                        <div>
                          <span className="text-xs font-bold text-[#18282A] block">{row.label}</span>
                          <span className="text-[11px] text-[#74818A]">{row.sub}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={row.value <= row.min}
                            onClick={() => row.onChange(Math.max(row.min, row.value - 1))}
                            data-testid={`${row.testId}-dec`}
                            className="h-8 w-8 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                          >
                            -
                          </button>
                          <span
                            className="text-sm font-bold text-[#18282A] min-w-[24px] text-center"
                            data-testid={`${row.testId}-count`}
                          >
                            {row.value}
                          </span>
                          <button
                            type="button"
                            disabled={row.value >= row.max}
                            onClick={() => row.onChange(Math.min(row.max, row.value + 1))}
                            data-testid={`${row.testId}-inc`}
                            className="h-8 w-8 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {totalOccupants < 1 && (
                    <p className="text-xs font-semibold text-rose-600" data-testid="buggy-capacity-error">
                      Please select at least 1 occupant (rider or passenger).
                    </p>
                  )}

                  {totalOccupants > maxOccupants && (
                    <p className="text-xs font-semibold text-rose-600" data-testid="buggy-capacity-error">
                      Maximum {maxOccupants} occupants allowed across {buggyQuantity} Buggy unit(s) (max {maxPerBuggy} per Buggy).
                    </p>
                  )}

                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E5EAED] p-3 text-xs space-y-1">
                    {buggyRiders > 0 && (
                      <div className="flex justify-between">
                        <span>Riders ({buggyRiders} × {formatPrice(riderPrice, currency)})</span>
                        <span className="font-semibold">{formatPrice(buggyRiders * riderPrice, currency)}</span>
                      </div>
                    )}
                    {buggyAdultPassengers > 0 && (
                      <div className="flex justify-between">
                        <span>Adult Passengers ({buggyAdultPassengers} × {formatPrice(adultPassengerPrice, currency)})</span>
                        <span className="font-semibold">{formatPrice(buggyAdultPassengers * adultPassengerPrice, currency)}</span>
                      </div>
                    )}
                    {buggyChildPassengers > 0 && (
                      <div className="flex justify-between">
                        <span>Child Passengers ({buggyChildPassengers} × {formatPrice(childPassengerPrice, currency)})</span>
                        <span className="font-semibold">{formatPrice(buggyChildPassengers * childPassengerPrice, currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#E5EAED] pt-1.5 font-bold text-[#176779]">
                      <span>Estimated Buggy Total (verified by server)</span>
                      <span data-testid="buggy-estimated-total">{formatPrice(buggyTotal, currency)}</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* ATV Hotel Pickup Area & Pickup Time Selection (replaces generic Departure Session for ATV) */}
            {hasAtvPickupSchedule && (
              <div
                className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-5"
                data-testid="atv-pickup-schedule-card"
              >
                <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                  <h2 className="font-outfit text-base font-bold text-[#18282A] flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#176779]" />
                    <span>Hotel Pickup Area &amp; Pickup Time</span>
                  </h2>
                </div>

                {/* Step 1: Select Pickup Area (with No Transfer Required as first option when enabled) */}
                <div>
                  <label className="block text-xs font-semibold text-[#18282A] mb-1.5">
                    Hotel Pickup Area / Zone *
                  </label>
                  <CustomSelect<string>
                    value={noTransferNeeded ? NO_TRANSFER_DROPDOWN_VALUE : selectedAtvPickupArea}
                    onChange={(nextArea) => {
                      if (nextArea === NO_TRANSFER_DROPDOWN_VALUE) {
                        handleSelectNoTransfer();
                        return;
                      }
                      setNoTransferNeeded(false);
                      setSelectedAtvPickupArea(nextArea);
                      const nextTimes = getAtvPickupTimesForArea(atvPickupAreas, nextArea);
                      if (!nextTimes.includes(selectedAtvPickupTime)) {
                        setSelectedAtvPickupTime("");
                      }
                    }}
                    options={[
                      ...(packageTransferSettings.allowNoTransferNeeded
                        ? [{ value: NO_TRANSFER_DROPDOWN_VALUE, label: "No Transfer Required" }]
                        : []),
                      ...atvPickupAreas.map((item) => ({
                        value: item.area,
                        label:
                          item.times && item.times.length > 0
                            ? `${item.area} · ${item.times.join(" / ")}`
                            : item.area,
                      })),
                    ]}
                    searchable={true}
                    searchPlaceholder="Search pickup area..."
                    placeholder="-- Select Pickup Area / Zone --"
                    data-testid="atv-pickup-area-select"
                  />
                </div>

                {/* Step 2: Select Pickup Time (dynamic per area) */}
                {!noTransferNeeded && selectedAtvPickupArea && availableAtvPickupTimes.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#EEF2F3]">
                    <label className="block text-xs font-semibold text-[#18282A]">
                      Select Pickup Time ({selectedAtvPickupArea}) *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {availableAtvPickupTimes.map((time, idx) => {
                        const isSelected = selectedAtvPickupTime === time;
                        return (
                          <button
                            key={time}
                            type="button"
                            aria-pressed={isSelected}
                            data-testid={`atv-pickup-time-${idx}`}
                            onClick={() => setSelectedAtvPickupTime(time)}
                            className={`rounded-xl border px-3.5 py-3 text-center text-xs font-bold transition-all cursor-pointer ${
                              isSelected
                                ? "border-[#176779] bg-[#F2F9FA] text-[#176779] ring-1 ring-[#176779]/25"
                                : "border-[#E5EAED] bg-white text-[#18282A] hover:border-[#C5D1D6]"
                            }`}
                          >
                            {time}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Departure Session & Hotel Pickup Transfer (non-ATV or ATV without atvPickupSchedule) */}
            {!hasAtvPickupSchedule &&
              ((tour?.timeSlots && tour.timeSlots.length > 0) ||
                (tour?.pickupZones && tour.pickupZones.length > 0) ||
                (!isTourPackageDynamicCheckout &&
                  !isAquaThrillDynamicCheckout &&
                  packageTransferSettings.allowNoTransferNeeded)) && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs" data-testid="session-pickup-card">
                <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                  <h2 className="font-outfit text-base font-bold text-[#18282A] flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#176779]" />
                    <span>Departure Session &amp; Hotel Transfer</span>
                  </h2>
                </div>

                <div className="mt-4 space-y-5">
                  {/* Departure Session Picker */}
                  {tour?.timeSlots && tour.timeSlots.length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-[#18282A] mb-1.5">
                        Select Departure Session *
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {tour.timeSlots.map((slot) => {
                          const isSelected = selectedTimeSlotId === slot.id;
                          const sessionName = formatSessionName(slot.name);
                          const displayTime = formatDepartureTime(slot.departureTime);
                          return (
                            <div
                              key={slot.id}
                              onClick={() => setSelectedTimeSlotId(slot.id)}
                              className={`rounded-xl border p-3.5 cursor-pointer transition-all ${
                                isSelected
                                  ? "border-[#176779] bg-[#E8F8F5]/30 ring-1 ring-[#176779]"
                                  : "border-[#E5EAED] bg-white hover:border-slate-300"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-[#18282A]">{sessionName}</span>
                                <span className="text-xs font-mono font-bold text-[#176779] bg-white px-2 py-0.5 rounded-md border border-[#E5EAED]">
                                  {displayTime}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Pickup Area Dropdown (with No Transfer Required as first option when enabled) */}
                  {pickupZoneOptions.length > 0 && !isTourPackageDynamicCheckout && (
                    <div className="pt-2 border-t border-[#EEF2F3] space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-semibold text-[#18282A]">
                            Hotel Pickup Area / Zone *
                          </label>
                          {(noTransferNeeded || selectedPickupZoneId) && (
                            <button
                              type="button"
                              onClick={() => {
                                setNoTransferNeeded(false);
                                setSelectedPickupZoneId("");
                                setIsPrivateTransfer(false);
                              }}
                              data-testid="clear-pickup-zone-btn"
                              className="text-[11px] font-medium text-[#176779] underline underline-offset-2 hover:text-[#114F5D] cursor-pointer"
                            >
                              Clear selection
                            </button>
                          )}
                        </div>
                        <CustomSelect<string>
                          value={noTransferNeeded ? NO_TRANSFER_DROPDOWN_VALUE : selectedPickupZoneId}
                          onChange={(val) => {
                            if (val === NO_TRANSFER_DROPDOWN_VALUE) {
                              handleSelectNoTransfer();
                            } else {
                              setNoTransferNeeded(false);
                              setSelectedPickupZoneId(val);
                              const nextZone = tour?.pickupZones?.find((z) => z.id === val);
                              if (!nextZone?.hasPrivateTransfer && nextZone?.transferType !== "PRIVATE") {
                                setIsPrivateTransfer(false);
                              }
                            }
                          }}
                          options={pickupZoneOptions}
                          searchable={true}
                          searchPlaceholder="Search pickup area (e.g. Patong, Kata, Laguna, Maikhao)..."
                          placeholder="-- Select Pickup Area / Zone --"
                          data-testid="select-pickup-zone-dropdown"
                        />
                      </div>

                      {/* Dynamic Pickup Schedule Details */}
                      {!noTransferNeeded && selectedZone && (
                        <div className="rounded-xl bg-[#F8FAFB] border border-[#E5EAED] p-4 text-xs space-y-2 text-slate-700">
                          <div className="flex items-center justify-between pb-1.5 border-b border-[#EEF2F3]">
                            <span className="font-medium text-[#74818A]">Scheduled Pickup Time:</span>
                            <span className="font-bold text-[#176779] font-mono text-xs">
                              {pickupTimeDisplay}
                            </span>
                          </div>
                          <div className="flex items-center justify-between pb-1.5 border-b border-[#EEF2F3]">
                            <span className="font-medium text-[#74818A]">Pier Arrival Deadline:</span>
                            <span className="font-bold text-amber-800 font-mono text-xs">
                              {pierArrivalCutoffDisplay}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-[#74818A]">
                              {selectedZone.transferType === "PRIVATE"
                                ? "Private Transfer Charge:"
                                : "Standard Transfer Charge:"}
                            </span>
                            <span className="font-bold text-[#18282A]">
                              {selectedZone.transferType === "PRIVATE"
                                ? `THB ${Number(selectedZone.privateTransferCharge ?? 0).toLocaleString()} / Car`
                                : selectedZone.transferType === "FREE" || selectedZone.surchargeAmount === 0
                                  ? "FREE Included"
                                  : selectedZone.surchargeUnit === "PER_PERSON"
                                    ? `THB ${selectedZone.surchargeAmount.toLocaleString()} / Person`
                                    : `THB ${selectedZone.surchargeAmount.toLocaleString()} / Van`}
                            </span>
                          </div>

                          {/* Private Transfer Upgrade (only when zone is not already PRIVATE-only) */}
                          {selectedZone.transferType !== "PRIVATE" && selectedZone.hasPrivateTransfer && (
                            <div className="pt-2.5 border-t border-[#EEF2F3] mt-2">
                              <div className="flex items-center gap-2">
                                <Checkbox
                                  id="isPrivateTransferCheckbox"
                                  checked={isPrivateTransfer}
                                  onCheckedChange={(checked) => setIsPrivateTransfer(Boolean(checked))}
                                />
                                <label
                                  htmlFor="isPrivateTransferCheckbox"
                                  className="font-semibold text-xs text-[#18282A] cursor-pointer"
                                >
                                  Upgrade to Private Car Transfer (+{selectedZone.privateTransferCharge ?? 1600} THB / Car)
                                </label>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Mandatory Hotel Information (hidden when No Transfer Required is selected) */}
                      {!noTransferNeeded && (
                      <div className="pt-2 border-t border-[#EEF2F3] space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-bold uppercase tracking-wider text-[#176779]">
                            Hotel Pickup Information *
                          </label>
                          <span className="text-[11px] text-[#74818A]">Driver needs exact room details</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="sm:col-span-2">
                            <label htmlFor="hotelName" className="block text-xs font-semibold text-[#18282A] mb-1">
                              Hotel Name *
                            </label>
                            <Input
                              id="hotelName"
                              value={hotelName}
                              onChange={(e) => {
                                setHotelName(e.target.value);
                                if (formErrors.hotelName) {
                                  setFormErrors((prev) => ({ ...prev, hotelName: undefined }));
                                }
                              }}
                              placeholder="e.g. Grand Mercure Phuket Patong"
                              className="h-10 text-xs bg-white"
                              error={Boolean(formErrors.hotelName)}
                              data-testid="checkout-hotel-name-input"
                            />
                            {formErrors.hotelName && (
                              <p className="mt-1 text-[11px] font-medium text-rose-600">{formErrors.hotelName}</p>
                            )}
                          </div>

                          <div>
                            <label htmlFor="roomNumber" className="block text-xs font-semibold text-[#18282A] mb-1">
                              Room Number *
                            </label>
                            <Input
                              id="roomNumber"
                              value={roomNumber}
                              onChange={(e) => {
                                setRoomNumber(e.target.value);
                                if (formErrors.roomNumber) {
                                  setFormErrors((prev) => ({ ...prev, roomNumber: undefined }));
                                }
                              }}
                              placeholder="e.g. Room 402"
                              className="h-10 text-xs bg-white"
                              error={Boolean(formErrors.roomNumber)}
                              data-testid="checkout-room-number-input"
                            />
                            {formErrors.roomNumber && (
                              <p className="mt-1 text-[11px] font-medium text-rose-600">{formErrors.roomNumber}</p>
                            )}
                          </div>
                        </div>
                      </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Hotel Pickup Information for Standard / General Tours without Departure Session & Hotel Transfer pickup section */}
            {!noTransferNeeded && !(pickupZoneOptions.length > 0 && !isTourPackageDynamicCheckout) && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs" data-testid="standard-hotel-pickup-card">
                <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                  <h2 className="font-outfit text-base font-bold text-[#18282A] flex items-center gap-2">
                    <Building className="h-4 w-4 text-[#176779]" />
                    <span>Hotel Pickup Information</span>
                  </h2>
                  <span className="text-[11px] text-[#74818A]">Required for driver pickup coordination</span>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label htmlFor="hotelName" className="block text-xs font-semibold text-[#18282A] mb-1">
                        Hotel Name *
                      </label>
                      <Input
                        id="hotelName"
                        value={hotelName}
                        onChange={(e) => {
                          setHotelName(e.target.value);
                          if (formErrors.hotelName) {
                            setFormErrors((prev) => ({ ...prev, hotelName: undefined }));
                          }
                        }}
                        placeholder="e.g. Grand Mercure Phuket Patong"
                        className="h-10 text-xs bg-white"
                        error={Boolean(formErrors.hotelName)}
                        data-testid="checkout-hotel-name-input"
                      />
                      {formErrors.hotelName && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{formErrors.hotelName}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="roomNumber" className="block text-xs font-semibold text-[#18282A] mb-1">
                        Room Number *
                      </label>
                      <Input
                        id="roomNumber"
                        value={roomNumber}
                        onChange={(e) => {
                          setRoomNumber(e.target.value);
                          if (formErrors.roomNumber) {
                            setFormErrors((prev) => ({ ...prev, roomNumber: undefined }));
                          }
                        }}
                        placeholder="e.g. Room 402"
                        className="h-10 text-xs bg-white"
                        error={Boolean(formErrors.roomNumber)}
                        data-testid="checkout-room-number-input"
                      />
                      {formErrors.roomNumber && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{formErrors.roomNumber}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="pickupPoint" className="block text-xs font-semibold text-[#18282A] mb-1">
                      Pickup Point / Location *
                    </label>
                    <Input
                      id="pickupPoint"
                      value={pickupPoint}
                      onChange={(e) => {
                        setPickupPoint(e.target.value);
                        if (formErrors.pickupPoint) {
                          setFormErrors((prev) => ({ ...prev, pickupPoint: undefined }));
                        }
                      }}
                      placeholder="e.g. Main Lobby, Patong Beach, or nearest meeting point"
                      className="h-10 text-xs bg-white"
                      error={Boolean(formErrors.pickupPoint)}
                      data-testid="checkout-pickup-point-input"
                    />
                    {formErrors.pickupPoint && (
                      <p className="mt-1 text-[11px] font-medium text-rose-600">{formErrors.pickupPoint}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Travel Date Card */}
            <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs">
              <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                <h2 className="font-outfit text-base font-bold text-[#18282A] flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#176779]" />
                  <span>Travel Date</span>
                </h2>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="travelDate" className="block text-xs font-semibold text-[#18282A] mb-1.5">
                    Selected Travel Date *
                  </label>
                  <SingleDatePicker
                    id="travelDate"
                    value={travelDate}
                    minDate={tomorrow}
                    onChange={(date) => {
                      setTravelDate(date);
                      if (formErrors.travelDate) {
                        setFormErrors((prev) => ({ ...prev, travelDate: undefined }));
                      }
                    }}
                    placeholder="Select travel date"
                    error={Boolean(formErrors.travelDate)}
                    data-testid="checkout-date-input"
                  />
                  {formErrors.travelDate && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600">{formErrors.travelDate}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Passengers Selection Card (Standard / Non-Package Tours without Dedicated Builder Panel, excluding Sanctuary tours where it appears under Program Selection) */}
            {!isPackageTour && !isElephantTour && !isTourPackageDynamicCheckout && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs" data-testid="standard-passengers-card">
                <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                  <h2 className="font-outfit text-base font-bold text-[#18282A] flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#176779]" />
                    <span>Passengers</span>
                  </h2>
                  <span className="text-xs text-[#74818A]">
                    {adults + children + infants} guest{adults + children + infants > 1 ? "s" : ""} selected
                  </span>
                </div>

                <div className="mt-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-3 text-center">
                      <span className="text-[11px] font-semibold text-[#74818A] block">Adults (12+)</span>
                      <span className="text-xs text-[#176779] font-bold block mb-2">
                        {formatPrice(effectiveAdultPrice, currency)}
                      </span>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAdults((a) => Math.max(1, a - 1))}
                          className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                          data-testid="adults-decrement"
                        >
                          -
                        </button>
                        <span className="text-sm font-bold text-[#18282A] min-w-[20px]" data-testid="adults-count">
                          {adults}
                        </span>
                        <button
                          type="button"
                          onClick={() => setAdults((a) => a + 1)}
                          className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                          data-testid="adults-increment"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-3 text-center">
                      <span className="text-[11px] font-semibold text-[#74818A] block">Children (4-11)</span>
                      <span className="text-xs text-[#176779] font-bold block mb-2">
                        {formatPrice(effectiveChildPrice, currency)}
                      </span>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setChildren((c) => Math.max(0, c - 1))}
                          className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                          data-testid="children-decrement"
                        >
                          -
                        </button>
                        <span className="text-sm font-bold text-[#18282A] min-w-[20px]" data-testid="children-count">
                          {children}
                        </span>
                        <button
                          type="button"
                          onClick={() => setChildren((c) => c + 1)}
                          className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                          data-testid="children-increment"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-3 text-center">
                      <span className="text-[11px] font-semibold text-[#74818A] block">Infants (0-3)</span>
                      <span className="text-xs text-[#0E7A67] font-bold block mb-2">
                        {effectiveInfantPrice === 0 ? "Free" : formatPrice(effectiveInfantPrice, currency)}
                      </span>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setInfants((i) => Math.max(0, i - 1))}
                          className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                          data-testid="infants-decrement"
                        >
                          -
                        </button>
                        <span className="text-sm font-bold text-[#18282A] min-w-[20px]" data-testid="infants-count">
                          {infants}
                        </span>
                        <button
                          type="button"
                          onClick={() => setInfants((i) => i + 1)}
                          className="h-7 w-7 rounded-lg border border-[#E5EAED] bg-white font-bold text-xs text-[#18282A] hover:bg-slate-100 cursor-pointer"
                          data-testid="infants-increment"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Mandatory Lead Traveler Contact Details Card */}
            <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#EEF2F3] pb-3">
                <h2 className="font-outfit text-base font-bold text-[#18282A] flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#176779]" />
                  <span>
                    {isAgent
                      ? "2. Customer / Lead Traveler Details (Agency Client)"
                      : !isAuthenticated
                      ? "2. Traveler Contact Details (Guest Checkout)"
                      : "2. Lead Traveler Contact Details"}
                  </span>
                </h2>
                {!isAuthenticated && (
                  <div className="text-xs text-[#74818A]">
                    Already have an account?{" "}
                    <Link
                      href={`/sign-in?redirect=${encodeURIComponent(`/checkout?tourId=${tourId}`)}`}
                      className="font-semibold text-[#176779] hover:underline"
                    >
                      Sign In
                    </Link>
                  </div>
                )}
              </div>

              {!isAuthenticated && (
                <div className="mt-3 rounded-xl bg-[#EBF7F5] border border-[#BCE8E0] p-3.5 text-xs text-[#135664]">
                  <p className="font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-[#176779]" />
                    <span>Booking as a Guest — Fast, Easy &amp; Secure</span>
                  </p>
                  <p className="mt-1 text-[11px] text-[#4A6468]">
                    No password required. Booking confirmation voucher and pickup instructions will be delivered immediately to your email.
                  </p>
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="fullName" className="block text-xs font-semibold text-[#18282A] mb-1.5">
                    {isAgent ? "Client Full Name *" : "Full Name *"}
                  </label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (formErrors.fullName) {
                        setFormErrors((prev) => ({ ...prev, fullName: undefined }));
                      }
                    }}
                    required
                    placeholder="e.g. John Doe"
                    className="h-10 text-xs border-[#E5EAED] rounded-xl focus-visible:ring-1 focus-visible:ring-[#176779]"
                    error={Boolean(formErrors.fullName)}
                    data-testid="checkout-name-input"
                  />
                  {formErrors.fullName && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600">{formErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-[#18282A] mb-1.5">
                    {isAgent ? "Client Email Address *" : "Email Address *"}
                  </label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formErrors.email) {
                        setFormErrors((prev) => ({ ...prev, email: undefined }));
                      }
                    }}
                    required
                    placeholder="john@example.com"
                    className="h-10 text-xs border-[#E5EAED] rounded-xl focus-visible:ring-1 focus-visible:ring-[#176779]"
                    error={Boolean(formErrors.email)}
                    data-testid="checkout-email-input"
                  />
                  {formErrors.email && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600">{formErrors.email}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="phone" className="block text-xs font-semibold text-[#18282A] mb-1.5">
                    {isAgent ? "Client Phone / WhatsApp *" : "Phone Number / WhatsApp *"}
                  </label>
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (formErrors.phone) {
                        setFormErrors((prev) => ({ ...prev, phone: undefined }));
                      }
                    }}
                    required
                    placeholder="+66 81 234 5678"
                    className="h-10 text-xs border-[#E5EAED] rounded-xl focus-visible:ring-1 focus-visible:ring-[#176779]"
                    error={Boolean(formErrors.phone)}
                    data-testid="checkout-phone-input"
                  />
                  {formErrors.phone && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600">{formErrors.phone}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="notes" className="block text-xs font-semibold text-[#18282A] mb-1.5">
                    Additional Requests (Optional)
                  </label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    placeholder="Any dietary requirements, flight details, extra luggage, or other special requests..."
                    data-testid="checkout-notes-input"
                  />
                </div>
              </div>
            </div>

            {/* Agent Partner Pricing Card (Only shown for logged-in agency partners) */}
            {isAgent && (
              <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-outfit text-base font-bold text-[#18282A] flex items-center gap-2">
                    <Coins className="h-4 w-4 text-[#176779]" />
                    <span>Partner Pricing &amp; Custom Discount</span>
                  </h2>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="agentCustomRateCheckbox"
                      checked={useAgentRate}
                      onCheckedChange={(checked) => {
                        setUseAgentRate(Boolean(checked));
                        if (checked && !agentProposedPrice) {
                          setAgentProposedPrice(String(totalCalculatedPrice));
                        }
                      }}
                      data-testid="agent-toggle-custom-rate"
                    />
                    <label
                      htmlFor="agentCustomRateCheckbox"
                      className="text-xs font-medium text-[#18282A] cursor-pointer"
                    >
                      Propose Partner Rate
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                  <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3">
                    <span className="text-[11px] text-[#74818A] block">Retail Amount</span>
                    <span className="mt-0.5 font-outfit text-base font-bold text-[#18282A] block">
                      {formatPrice(totalCalculatedPrice, currency)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3">
                    <span className="text-[11px] text-[#74818A] block">Instant Floor</span>
                    <span className="mt-0.5 font-outfit text-base font-bold text-emerald-700 block">
                      {formatPrice(minAutoApprovePrice, currency)}
                    </span>
                    <span className="text-[10px] text-[#74818A]">
                      {maxDiscountPercentage > 0
                        ? `Up to ${maxDiscountPercentage}% discount`
                        : "Standard rate"}
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3">
                    <span className="text-[11px] text-[#74818A] block">Approval Status</span>
                    {willRequirePriceApproval ? (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-purple-700">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Requires Review
                      </span>
                    ) : (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Instant Confirm
                      </span>
                    )}
                  </div>
                </div>

                {useAgentRate && (
                  <div>
                    <label
                      htmlFor="agentProposedPrice"
                      className="block text-xs font-semibold text-[#18282A] mb-1"
                    >
                      Proposed Final Price ({currency}) *
                    </label>
                    <Input
                      id="agentProposedPrice"
                      type="number"
                      step="0.01"
                      min="1"
                      value={agentProposedPrice}
                      onChange={(e) => setAgentProposedPrice(e.target.value)}
                      className="h-9 text-xs border-[#E5EAED] rounded-xl"
                      data-testid="agent-proposed-price-input"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Payment Method Selection Card — Omise Credit/Debit Card ONLY for Customers */}
            <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-2xs">
              <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
                <h2 className="font-outfit text-base font-bold text-[#18282A] flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#176779]" />
                  <span>3. Payment Method Selection</span>
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#74818A]">
                  <Lock className="h-3.5 w-3.5 text-emerald-600" />
                  <span>256-Bit SSL Encrypted</span>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {/* Card 1: Omise Credit/Debit Card */}
                <div
                  onClick={() => setPaymentMethod("OMISE")}
                  className={`cursor-pointer rounded-xl border p-4.5 transition-colors ${
                    paymentMethod === "OMISE"
                      ? "border-[#176779] bg-[#F3F9FA] shadow-xs ring-1 ring-[#176779]/20"
                      : "border-[#E5EAED] bg-white hover:border-[#C5D1D6]"
                  }`}
                  data-testid="payment-method-omise"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                        paymentMethod === "OMISE"
                          ? "border-[#176779] bg-[#176779]"
                          : "border-[#C5D1D6] bg-white"
                      }`}
                    >
                      {paymentMethod === "OMISE" && (
                        <div className="h-1.5 w-1.5 rounded-full bg-white" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-[#176779]" />
                          <span className="text-xs font-bold text-[#18282A]">Credit / Debit Card (Omise)</span>
                        </div>
                        <span className="rounded bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                          Instant Confirmation
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#74818A]">
                        Pay securely with your Visa, Mastercard, American Express, or UnionPay. Card data is tokenized securely by Omise.
                      </p>
                    </div>
                  </div>

                  {paymentMethod === "OMISE" && (
                    <div
                      className="mt-4 pt-3 border-t border-[#E5EAED]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <OmiseCardForm ref={omiseCardFormRef} disabled={isSubmitting} />
                    </div>
                  )}
                </div>

                {/* Card 2 & Card 3: Secure Credit Card Link + Wise Revolut or Crypto Transfer */}
                <CheckoutFlexiblePaymentSection
                  selectedMethod={paymentMethod}
                  onSelectMethod={(m) => setPaymentMethod(m as PaymentMethodType)}
                  totalAmount={effectiveFinalPrice}
                  currency={currency}
                  transactionReference={flexibleTxReference}
                  onTransactionReferenceChange={setFlexibleTxReference}
                  receiptUrl={flexibleReceiptUrl}
                  onReceiptUrlChange={setFlexibleReceiptUrl}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Booking Summary */}
          <div
            className="space-y-6 lg:col-span-5 lg:sticky lg:top-24 lg:self-start"
            data-testid="checkout-booking-summary-sticky"
          >
            <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-xs lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
              <h3 className="font-outfit text-base font-bold text-[#18282A] border-b border-[#EEF2F3] pb-3">
                Booking Summary
              </h3>

              {/* Tour Snapshot */}
              <div className="mt-4 flex gap-3.5">
                {tour.featuredImage || tour.images?.[0] ? (
                  <div className="relative h-18 w-22 shrink-0 overflow-hidden rounded-xl border border-[#EEF2F3]">
                    <Image
                      src={tour.featuredImage || tour.images[0]}
                      alt={tour.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                ) : null}
                <div className="min-w-0 flex-1">
                  <h4 className="font-outfit text-sm font-bold text-[#18282A] line-clamp-2">
                    {tour.title}
                  </h4>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#74818A]">
                    {tour.destination && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#176779]" />
                        <span>{tour.destination}</span>
                      </span>
                    )}
                    {(() => {
                      const durationLabel = resolveTourDuration(tour);
                      if (!durationLabel) return null;
                      return (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-[#176779]" />
                          <span>{durationLabel}</span>
                        </span>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Selected Options Summary Pill */}
              <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1.5 text-slate-700">
                <div className="flex items-center justify-between">
                  <span className="text-[#74818A]">Date:</span>
                  <span className="font-semibold text-[#18282A] font-mono">{travelDate}</span>
                </div>
                {selectedTimeSlot && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#74818A]">Departure:</span>
                    <span className="font-semibold text-[#18282A]">
                      {selectedTimeSlot.name} ({selectedTimeSlot.departureTime})
                    </span>
                  </div>
                )}
                {noTransferNeeded ? (
                  <div className="flex items-center justify-between" data-testid="summary-no-transfer">
                    <span className="text-[#74818A]">Transfer:</span>
                    <span className="font-semibold text-[#176779]">No Transfer Required</span>
                  </div>
                ) : (
                  <>
                    {selectedZone && (
                      <div className="flex items-center justify-between">
                        <span className="text-[#74818A]">Pickup Zone:</span>
                        <span className="font-semibold text-[#18282A] text-right truncate max-w-[200px]" title={selectedZone.zoneName}>
                          {selectedZone.zoneName}
                        </span>
                      </div>
                    )}
                    {selectedZone && (
                      <div className="flex items-center justify-between">
                        <span className="text-[#74818A]">Driver Pickup Time:</span>
                        <span className="font-bold text-[#176779] font-mono">
                          {pickupTimeDisplay}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Line items pricing breakdown */}
              <div className="mt-5 space-y-2.5 border-t border-[#EEF2F3] pt-4 text-xs">
                {(isJetskiTour || isAquaThrillTour) && selectedMultiModels.length > 0 ? (
                  <>
                    <div className="space-y-1.5" data-testid="multi-model-summary">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#74818A] block">
                        Selected {isJetskiTour ? "Jet Ski" : "Speedboat"} Models ({totalMultiQuantity} total • {totalMultiRiders} {isJetskiTour ? "riders" : "passengers"})
                      </span>
                      {selectedMultiModels.map((m) => (
                        <div key={m.packageId} className="flex items-start justify-between gap-2 text-[#74818A]">
                          <span className="min-w-0">
                            {m.name} — {m.quantity} × {formatPrice(m.unitPrice, m.currency)}
                            <span className="block text-[10px] text-[#8A9A9C]">
                              {m.riders} {isJetskiTour ? "rider" : "passenger"}{m.riders > 1 ? "s" : ""}
                            </span>
                          </span>
                          <span className="font-medium text-[#18282A] shrink-0">
                            {formatPrice(m.subtotal, m.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                    {pickupSurcharge > 0 && (
                      <div className="flex items-center justify-between text-[#74818A]">
                        <span>
                          {isPrivateTransfer ? "Private Transfer Option" : `Transfer Surcharge (${selectedZone?.zoneName})`}
                        </span>
                        <span className="font-medium text-[#18282A]">
                          +{formatPrice(pickupSurcharge, currency)}
                        </span>
                      </div>
                    )}
                  </>
                ) : (hasActivePricedBuggyPackages || (isBuggyWithPricing && buggyPricingConfig)) ? (
                  <>
                    <div className="space-y-1.5" data-testid="buggy-price-breakdown">
                      <div className="flex items-center justify-between text-[#74818A]">
                        <span>
                          {selectedPackage?.name || "Buggy Model"} ({buggyQuantity} {buggyQuantity > 1 ? "Buggies" : "Buggy"}
                          {hasActivePricedBuggyPackages && selectedPackage
                            ? ` × ${formatPrice(Number(selectedPackage.sellingPrice ?? 0), currency)}`
                            : ""}
                          )
                        </span>
                        <span className="font-medium text-[#18282A]">
                          {hasActivePricedBuggyPackages && selectedPackage
                            ? formatPrice(buggyQuantity * Number(selectedPackage.sellingPrice ?? 0), currency)
                            : `${buggyQuantity} unit${buggyQuantity > 1 ? "s" : ""}`}
                        </span>
                      </div>
                      {buggyRiders > 0 && (
                        <div className="flex items-center justify-between text-[#74818A]">
                          <span>
                            Riders ({buggyRiders} × {formatPrice(Number(buggyPricingConfig?.riderPrice ?? 0), currency)})
                          </span>
                          <span className="font-medium text-[#18282A]">
                            {formatPrice(buggyRiders * Number(buggyPricingConfig?.riderPrice ?? 0), currency)}
                          </span>
                        </div>
                      )}
                      {buggyAdultPassengers > 0 && (
                        <div className="flex items-center justify-between text-[#74818A]">
                          <span>
                            Adult Passengers ({buggyAdultPassengers} × {formatPrice(Number(buggyPricingConfig?.adultPassengerPrice ?? 0), currency)})
                          </span>
                          <span className="font-medium text-[#18282A]">
                            {formatPrice(buggyAdultPassengers * Number(buggyPricingConfig?.adultPassengerPrice ?? 0), currency)}
                          </span>
                        </div>
                      )}
                      {buggyChildPassengers > 0 && (
                        <div className="flex items-center justify-between text-[#74818A]">
                          <span>
                            Child Passengers ({buggyChildPassengers} × {formatPrice(Number(buggyPricingConfig?.childPassengerPrice ?? 0), currency)})
                          </span>
                          <span className="font-medium text-[#18282A]">
                            {formatPrice(buggyChildPassengers * Number(buggyPricingConfig?.childPassengerPrice ?? 0), currency)}
                          </span>
                        </div>
                      )}
                      {pickupSurcharge > 0 && (
                        <div className="flex items-center justify-between text-[#74818A]">
                          <span>
                            {isPrivateTransfer ? "Private Transfer Option" : `Transfer Surcharge (${selectedZone?.zoneName})`}
                          </span>
                          <span className="font-medium text-[#18282A]">
                            +{formatPrice(pickupSurcharge, currency)}
                          </span>
                        </div>
                      )}
                    </div>
                  </>
                ) : isPackageTour && selectedPackage ? (
                  <>
                    <div className="flex items-center justify-between text-[#74818A]">
                      <span>
                        {isJetskiTour && effectivePackageQuantity > 1
                          ? `${selectedPackage.name} (${effectivePackageQuantity} × ${formatPrice(selectedPackage.sellingPrice, currency)})`
                          : selectedPackage.name}
                      </span>
                      <span className="font-medium text-[#18282A]" data-testid="package-subtotal-price">
                        {formatPrice(selectedPackage.sellingPrice * effectivePackageQuantity, currency)}
                      </span>
                    </div>
                    {pickupSurcharge > 0 && (
                      <div className="flex items-center justify-between text-[#74818A]">
                        <span>
                          {isPrivateTransfer ? "Private Transfer Option" : `Transfer Surcharge (${selectedZone?.zoneName})`}
                        </span>
                        <span className="font-medium text-[#18282A]">
                          +{formatPrice(pickupSurcharge, currency)}
                        </span>
                      </div>
                    )}
                  </>
                ) : isTourPackageDynamicCheckout && tourPackagePreview ? (
                  <>
                    <div className="flex items-center justify-between text-[#74818A]">
                      <span>
                        Adult ({tourPackagePreview.adultQuantity} ×{" "}
                        {formatPrice(tourPackagePreview.adultUnitPrice, tourPackagePreview.currency)})
                      </span>
                      <span className="font-medium text-[#18282A]">
                        {formatPrice(tourPackagePreview.adultSubtotal, tourPackagePreview.currency)}
                      </span>
                    </div>

                    {tourPackagePreview.hasAdultDiscount && tourPackagePreview.discountAmount > 0 && (
                      <div className="flex items-center justify-between text-[#0E7A67]">
                        <span>Adult Discount</span>
                        <span className="font-medium">
                          -{formatPrice(tourPackagePreview.discountAmount, tourPackagePreview.currency)}
                        </span>
                      </div>
                    )}

                    {tourPackagePreview.childQuantity > 0 && (
                      <div className="flex items-center justify-between text-[#74818A]">
                        <span>
                          Child ({tourPackagePreview.childQuantity} ×{" "}
                          {formatPrice(tourPackagePreview.childUnitPrice, tourPackagePreview.currency)})
                        </span>
                        <span className="font-medium text-[#18282A]">
                          {formatPrice(tourPackagePreview.childSubtotal, tourPackagePreview.currency)}
                        </span>
                      </div>
                    )}

                    {tourPackagePreview.infantQuantity > 0 && (
                      <div className="flex items-center justify-between text-[#74818A]">
                        <span>
                          Infant ({tourPackagePreview.infantQuantity} ×{" "}
                          {tourPackagePreview.freeInfant
                            ? "Free"
                            : formatPrice(tourPackagePreview.infantUnitPrice, tourPackagePreview.currency)})
                        </span>
                        <span
                          className={
                            tourPackagePreview.freeInfant
                              ? "font-medium text-[#0E7A67]"
                              : "font-medium text-[#18282A]"
                          }
                        >
                          {tourPackagePreview.freeInfant
                            ? "Free"
                            : formatPrice(tourPackagePreview.infantSubtotal, tourPackagePreview.currency)}
                        </span>
                      </div>
                    )}

                    {tourPackagePreview.languageGuideSelected && tourPackagePreview.languageGuidePrice > 0 && (
                      <div className="flex items-center justify-between text-[#74818A]">
                        <span>Language Guide Add-on</span>
                        <span className="font-medium text-[#18282A]">
                          +{formatPrice(tourPackagePreview.languageGuidePrice, tourPackagePreview.currency)}
                        </span>
                      </div>
                    )}

                    {tourPackagePreview.isPrivateTransfer && tourPackagePreview.privateTransferCharge > 0 && (
                      <div className="flex items-center justify-between text-[#74818A]">
                        <span>
                          Private Transfer
                          {tourPackagePreview.privateTransferVans > 1
                            ? ` (${tourPackagePreview.privateTransferVans} vans)`
                            : ""}
                        </span>
                        <span className="font-medium text-[#18282A]">
                          +{formatPrice(tourPackagePreview.privateTransferCharge, tourPackagePreview.currency)}
                        </span>
                      </div>
                    )}

                    {tourPackagePreview.taxAmount > 0 && (
                      <div className="flex items-center justify-between text-[#74818A]">
                        <span>VAT ({tourPackagePreview.taxRate}%)</span>
                        <span className="font-medium text-[#18282A]">
                          +{formatPrice(tourPackagePreview.taxAmount, tourPackagePreview.currency)}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-[#74818A]">
                      <span>
                        Adult ({adults} × {formatPrice(effectiveAdultPrice, currency)})
                      </span>
                      <span className="font-medium text-[#18282A]">
                        {formatPrice(adults * effectiveAdultPrice, currency)}
                      </span>
                    </div>

                    {children > 0 && (
                      <div className="flex items-center justify-between text-[#74818A]">
                        <span>
                          Child ({children} × {formatPrice(effectiveChildPrice, currency)})
                        </span>
                        <span className="font-medium text-[#18282A]">
                          {formatPrice(children * effectiveChildPrice, currency)}
                        </span>
                      </div>
                    )}

                    {infants > 0 && (
                      <div className="flex items-center justify-between text-[#74818A]">
                        <span>Infant ({infants} × Free)</span>
                        <span className="font-medium text-[#0E7A67]">Free</span>
                      </div>
                    )}

                    {pickupSurcharge > 0 && (
                      <div className="flex items-center justify-between text-[#74818A]">
                        <span>Pickup Surcharge</span>
                        <span className="font-medium text-[#18282A]">
                          +{formatPrice(pickupSurcharge, currency)}
                        </span>
                      </div>
                    )}
                  </>
                )}

                <div className="flex items-center justify-between text-[#74818A]">
                  <span>National Park Fees &amp; Taxes</span>
                  <span className="font-medium text-[#0E7A67]">Included</span>
                </div>

                <div className="flex items-baseline justify-between border-t border-[#EEF2F3] pt-3">
                  <div>
                    <span className="text-sm font-bold text-[#18282A] block">Total Amount</span>
                    <span className="text-[10px] text-[#74818A]">
                      {isAgent && useAgentRate
                        ? "Partner proposed pricing applied"
                        : "Verified & calculated by server"}
                    </span>
                  </div>
                  <span className="text-2xl font-bold text-[#176779]" data-testid="checkout-total-price">
                    {formatPrice(effectiveFinalPrice, currency)}
                  </span>
                </div>
              </div>

              {/* Error Alert */}
              {errorMsg && (
                <div
                  className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 border border-rose-200"
                  role="alert"
                  data-testid="checkout-error-alert"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Submit CTA */}
              <Button
                type="submit"
                disabled={isBusy}
                className="mt-5 w-full h-11 rounded-full bg-[#176779] hover:bg-[#135664] text-white font-semibold text-sm shadow-xs transition-colors cursor-pointer"
                data-testid="checkout-submit-btn"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    <span>Processing Reservation...</span>
                  </>
                ) : willRequirePriceApproval ? (
                  <span>Submit for Price Approval</span>
                ) : paymentMethod === "CREDIT_CARD_LINK" ? (
                  <span>Confirm Booking &amp; Request Deposit Link</span>
                ) : paymentMethod === "WISE" ||
                  paymentMethod === "REVOLUT" ||
                  paymentMethod === "CRYPTO" ? (
                  <span>Submit Transfer &amp; Confirm Booking</span>
                ) : (
                  <span>Pay with Card (Omise)</span>
                )}
              </Button>

              <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-[#74818A]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>SSL Encrypted • Trusted Phuket Travel Agency</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
          <div className="flex flex-col items-center justify-center space-y-4 py-16">
            <Loader2 className="h-8 w-8 animate-spin text-[#176779]" />
            <p className="text-sm font-medium text-[#74818A]">Loading checkout...</p>
          </div>
        </div>
      }
    >
      <CheckoutContent />
    </React.Suspense>
  );
}
